import { Request, Response } from 'express';
import { Customer, CustomerDevice, User, Ticket, Device,TechnicalReport, SystemConfig,TechnicianInventory, WarehouseLog, TicketPartsRequisition, WarehouseStock} from '../models';
import { calculateDistance, generateTicketCode } from '../utils/ticketHelper';
import { getSlaLimit } from '../utils/slaHelper';
import { calculateFeeService, calculateServiceFee,calculatePartFee   } from '../services/warranty.service';
import { Op } from 'sequelize';
import sequelize from '../config/database';
import nodemailer  from 'nodemailer';
import { sendAppointmentEmail } from '../utils/sendEmail';
import {TicketComplaint} from '../models/TicketComplaint';
import moment from 'moment';
// --- API: NHẬP SĐT VÀ LẤY DỮ LIỆU KHỞI TẠO --- (xong)
export const getTicketInitData = async (req: Request, res: Response) => {
    try {
        const { phone } = req.query;

        if (!phone) return res.status(400).json({ message: "Thiếu số điện thoại" });

        //Tìm khách và danh sách máy
        const customer = await Customer.findOne({
            where: {
                [Op.or]: [
                    { phone: phone.toString() },
                    { phone_2: phone.toString() },
                    { phone_3: phone.toString() }
                ]
            },
            include: [{ 
                model: CustomerDevice, 
                as: 'installations', 
                include: [{ model: Device, as: 'device_info' }] 
            }]
        });

        if (!customer) return res.status(404).json({ message: "Khách mới" });
        // đếm xem KTV có bao nhiêu việc chưa xong
        const ticketCounts = await Ticket.findAll({
            attributes: ['assigned_to', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            where: { 
                status: { [Op.notIn]: ['Hoàn thành', 'Hủy'] },
                assigned_to: { [Op.ne]: null }
            },
            group: ['assigned_to'],
            raw: true
        }) as any[];


        const loadMap = ticketCounts.reduce((acc, curr) => {
            acc[curr.assigned_to] = curr.count;
            return acc;
        }, {});

        // 3. Lấy thông tin KTV
        const ktvs = await User.findAll({ 
            where: { role: 'technician', is_active: 1 },
            attributes: ['id', 'full_name', 'last_lat', 'last_lng', 'max_load'] 
        });
        
        const suggestedKtvs = ktvs.map((ktv) => {
            const currentLoad = loadMap[ktv.id] || 0;
            const maxLoad = ktv.max_load || 10;
            let distance = 999;
            if (customer.lat_location && customer.lng_location && ktv.last_lat && ktv.last_lng) {
                distance = calculateDistance(
                    Number(customer.lat_location), Number(customer.lng_location),
                    Number(ktv.last_lat), Number(ktv.last_lng)
                );
            }

            return {
                id: ktv.id,
                full_name: ktv.full_name,
                distance: parseFloat(distance.toFixed(2)),
                current_load: currentLoad,
                max_load: maxLoad,
                load: `${currentLoad}/${maxLoad}`,
                // Default max_load là 10 nếu null
                can_assign: currentLoad < maxLoad,
                raw_distance: distance // Dùng để sort
            };
        });

        // 4. Sắp xếp: Ưu tiên thợ CÒN LOAD và GẦN NHẤT
        suggestedKtvs.sort((a, b) => {
            if (a.can_assign === b.can_assign) {
                return a.raw_distance - b.raw_distance;
            }
            return a.can_assign ? -1 : 1; // Thợ còn chỗ đứng trước
        });

        return res.json({ 
            customer, 
            suggestedKtvs: suggestedKtvs.slice(0, 10) // Chỉ trả về top 10 thợ phù hợp nhất
        });

    } catch (error: any) {
        console.error("LỖI TẠI GET_TICKET_INIT_DATA:");
        console.error(error); 
        return res.status(500).json({ 
            message: "Lỗi lấy dữ liệu khởi tạo", 
            detail: error.message 
        });
    }
};
// --- API: LƯU SỰ VỤ MỚI --- (xong)
export const createTicket = async (req: Request, res: Response) => {
    try {
        const { customer_id, customer_device_id, issue_summary, description, assigned_to, priority, is_emergency } = req.body;

        if (!customer_id || !customer_device_id) {
            return res.status(400).json({ message: "Thiếu thông tin khách hàng hoặc thiết bị!" });
        }
        
        const created_by = (req as any).user.id;
        const ticket_code = await generateTicketCode();

        // LOGIC CA LẶP
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentTicket = await Ticket.findOne({
            where: {
                customer_device_id,
                status: 'Hoàn thành',
                completed_at: { [Op.gte]: thirtyDaysAgo }
            }
        });

        const is_repeat_flag = recentTicket ? 1 : 0;
        const finalPriority = is_repeat_flag ? 'Cực gấp' : (priority || 'Thường');
        const status = is_repeat_flag ? 'Ca lặp' : 'Chờ điều phối';

        // 6. KIỂM TRA & CẬP NHẬT TẢI TRỌNG KTV
        if (assigned_to) {
            const ktv = await User.findByPk(assigned_to);
            if (!ktv) return res.status(404).json({ message: "Không tìm thấy kỹ thuật viên!" });

            // Kiểm tra giới hạn
            if (ktv.current_load >= ktv.max_load) {
                return res.status(400).json({ 
                    message: `KTV ${ktv.full_name} đã đạt giới hạn công việc (${ktv.current_load}/${ktv.max_load})!` 
                });
            }
            // Tăng tải trọng
            await User.increment('current_load', { by: 1, where: { id: assigned_to } });
        }
        // 5. TẠO TICKET
        const newTicket = await Ticket.create({
            ticket_code,
            customer_id,
            customer_device_id,
            issue_summary,
            description,
            priority: finalPriority,
            is_emergency: is_emergency || 0,
            is_repeat_flag,
            status,
            assigned_to: assigned_to || null,
            created_by,
        });

        return res.status(201).json({
            message: "Khởi tạo sự vụ thành công!",
            ticket: newTicket
        });

    } catch (error: any) {
        console.log("----- LỖI CHI TIẾT -----");
    console.error(error);
        return res.status(500).json({ message: "Lỗi khởi tạo sự vụ", error: error.message });
    }
};
// API: XÁC NHẬN ĐÃ XEM CỦA KTV (xong)
export const acceptTicket = async (req: Request, res: Response) => {
    try {
        const { ticketId } = req.body;
        const userId = (req as any).user.id; 
        const ticket = await Ticket.findByPk(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: "Sự vụ không tồn tại." });
        }
        // 2. Chốt chặn: Chỉ người được giao mới được tiếp nhận
        if (ticket.assigned_to !== userId) {
            return res.status(403).json({ message: "Sự vụ này không được gán cho bạn." });
        }
        // 3. Chốt chặn: Nếu đã tiếp nhận rồi thì không cho bấm lại (tránh ghi đè viewed_at)
        if (ticket.viewed_at) {
            return res.status(400).json({ message: "Sự vụ này đã được tiếp nhận trước đó." });
        }
        // Lấy ngưỡng SLA từ DB
        const slaLimit = await getSlaLimit('SLA_ACCEPT_LIMIT');
        const now = new Date();
        const diffInMinutes = (now.getTime() - new Date(ticket.created_at).getTime()) / (1000 * 60);
        
        // Nếu quá  sla mới tiếp nhận: Cảnh báo + cộng 1 điểm vi phạm
        const isSlaViolated = diffInMinutes > slaLimit;
        
        // 4. CẬP NHẬT TRẠNG THÁI "THÉP"
        await ticket.update({
            viewed_at: now,
            status: 'Đang xử lý',
            is_sla_violated: isSlaViolated || ticket.is_sla_violated,
            
        });

        return res.status(200).json({
            message: isSlaViolated ? `Đã tiếp nhận (Quá hạn ${slaLimit}p, bị trừ 1 điểm KPI).` : "Tiếp nhận thành công.",
            viewed_at: now
        });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
//  API: KTV Bấm gọi khách để chốt hẹn lịch (xong)
export const setAppointment = async (req: Request, res: Response) => {
    try {
        const { ticketId, appointment_time } = req.body;
        const userId = (req as any).user.id;
        const appointmentDate = new Date(appointment_time);
        const now = new Date();

        if (appointmentDate <= now) {
            return res.status(400).json({ message: "Thời gian hẹn phải là thời điểm ở tương lai." });
        }
        const ticket = await Ticket.findByPk(ticketId, {
            include: [{ model: Customer, as: 'customer' }] 
        });
        if (ticket && appointmentDate <= new Date(ticket.created_at)) {
            return res.status(400).json({ message: "Thời gian hẹn không thể trước thời điểm tạo sự vụ." });
        }
        if (!ticket || ticket.assigned_to !== userId) {
            return res.status(403).json({ message: "Không có quyền xử lý sự vụ này." });
        }
        // 2. Chốt chặn: Phải bấm tiếp nhận ở Bước 2 trước thì mới được hẹn lịch
        if (!ticket.viewed_at) {
            return res.status(400).json({ message: "Bạn phải bấm Tiếp nhận trước khi hẹn lịch khách." });
        }
        // Kiểm tra SLA tại thời điểm liên hệ (contacted_at)
        const slaLimit = await getSlaLimit('SLA_ACCEPT_LIMIT');
        //const now = new Date();
        const diffInMinutes = (now.getTime() - new Date(ticket.created_at).getTime()) / (1000 * 60);
        
        // Logic: Nếu quá sla và chưa từng bị cộng điểm ở bước accept, thì cộng 1 điểm
        const isLate = diffInMinutes > slaLimit;
        

        // 3. Cập nhật mốc liên hệ và giờ hẹn
        await ticket.update({
            //contacted_at: now,
            appointment_time: new Date(appointment_time), // Thời gian khách đồng ý
            status: 'Đang xử lý',
            is_sla_violated: ticket.is_sla_violated || isLate,
            
        });
            if (ticket.customer && ticket.customer.email) {
            try {
                sendAppointmentEmail(
                    ticket.customer.email, 
                    ticket.customer.full_name, 
                    new Date(appointment_time)
                );
            } catch (mailError) {
                console.error("Gửi email thất bại:", mailError);
                // Vẫn trả về 200 vì lịch hẹn đã lưu thành công
            }
        }
        return res.status(200).json({
            message: isLate ? "Đã lưu lịch hẹn (Cảnh báo: Đã vi phạm SLA trước đó)." : "Đã lưu lịch hẹn thành công.",
            appointment_time: ticket.appointment_time
        });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API: CHECK IN NHA KH (xong)
export const checkIn = async (req: Request, res: Response) => {
    try {
        const { ticket_id } = req.body;
        const ktv_id = (req as any).user.id;

        const ticket = await Ticket.findByPk(ticket_id);
        if (!ticket) return res.status(404).json({ message: "Sự vụ không tồn tại." });
        
        await ticket.update({
            arrival_time: new Date(),
            status: 'Đang xử lý',
            is_unlocked: 1 
        });

        return res.status(200).json({ message: "Đã ghi nhận thời gian đến nhà khách." });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
export const submitTechnicalReport = async (req: Request, res: Response) => {
    const { 
        ticket_id, otpInput, tds_in, tds_out, error_cause, handling_detail, 
        image_original_status, image_damage_location, image_report_final, 
        partsUsed, // Dữ liệu linh kiện dùng
        final_service_fee, final_parts_fee, // Nhận kết quả phí đã tính từ FE hoặc Service
    } = req.body;
    // Kiểm tra các trường văn bản cốt lõi
    if (!error_cause || error_cause.trim().length < 5) {
        return res.status(400).json({ message: "Bắt buộc nhập Nguyên nhân hỏng (tối thiểu 5 ký tự)." });
    }
    if (!handling_detail || handling_detail.trim().length < 10) {
        return res.status(400).json({ message: "Bắt buộc nhập Chi tiết kết quả xử lý (tối thiểu 10 ký tự)." });
    }
    // Kiểm tra bắt buộc có hình ảnh nghiệm thu hiện trường
    if (!image_original_status || image_original_status.trim() === "") {
        return res.status(400).json({ message: "Bắt buộc phải chụp ảnh hiện trạng máy trước khi sửa!" });
    }

    if (!image_report_final || image_report_final.trim() === "") {
        return res.status(400).json({ message: "Bắt buộc phải chụp ảnh nghiệm thu máy sau khi hoàn thành!" });
    }
    const sortedParts = partsUsed ? [...partsUsed].sort((a, b) => a.part_id - b.part_id) : [];

    const t = await sequelize.transaction();
    try {
        // 1. Khóa ticket an toàn
        const ticket = await Ticket.findByPk(ticket_id, {
            transaction: t,
            lock: t.LOCK.UPDATE, 
            include: [{ model: CustomerDevice, as: 'device', required: true }]
        });

        if (!ticket) throw new Error("Sự vụ không tồn tại.");
        if (ticket.otp_verify !== otpInput) throw new Error("Mã OTP không hợp lệ.");

        // 2. Chỉ TRỪ KHO và TẠO LOG (Không tính phí ở đây nữa)
        for (const item of sortedParts) {
            await TechnicianInventory.decrement('quantity', {
                by: item.quantity,
                where: { technician_id: ticket.assigned_to, part_id: item.part_id },
                transaction: t
            });

            await WarehouseLog.create({
                part_id: item.part_id, 
                type: 'Xuất kho KTV', 
                quantity: item.quantity,
                ticket_id: ticket.id, 
                created_by: ticket.assigned_to
            }, { transaction: t });
            const requisition = await TicketPartsRequisition.findOne({
                where: { ticket_id: ticket.id, part_id: item.part_id },
                transaction: t
            });
            if (requisition) {
                // Cập nhật quantity_used
                await requisition.update({
                    quantity_used: (requisition.quantity_used || 0) + item.quantity
                }, { transaction: t });
            }
            }
        const partsWithPrices = await Promise.all(sortedParts.map(async (item) => {
            const stock = await WarehouseStock.findByPk(item.part_id);
            return {
                ...item,
                part_name: stock ? stock.part_name : "Linh kiện không xác định",
                price: stock ? Number(stock.selling_price) : 0
            };
        }));
        // 3. Lưu báo cáo (Dùng giá trị phí đã được tính toán từ trước)
        await TechnicalReport.upsert({
            ticket_id: ticket.id, tds_in, tds_out, error_cause, handling_detail,
            image_original_status, image_damage_location, image_report_final,
            service_fee: parseFloat(final_service_fee) || 0, 
            total_parts_fee: parseFloat(final_parts_fee) || 0,
            used_parts_json: partsWithPrices
        }, { transaction: t });

        // 4. Tính SLA và Hoàn thành
        await finishTicketLogic(ticket, t);
        
        await ticket.update({ otp_verify: null }, { transaction: t });

        await t.commit(); 
        return res.status(200).json({ message: "Báo cáo thành công!" });
    } catch (error: any) {
        if (t) await t.rollback();
        console.error("LỖI SUBMIT:", error);
        return res.status(500).json({ error: error.message });
    }
};
const finishTicketLogic = async (ticket: any, t: any) => {
    // 1. Lấy Config
    const configs = await SystemConfig.findAll({ 
        where: { 
            key: ['SLA_FINISH_NORMAL', 'SLA_FINISH_COMPLEX', 'KPI_MAX', 'KPI_NORMAL', 'KPI_PENALTY_CALL', 'COMPLAINT_SUBJECTIVE_RATE'] 
        },
        transaction: t 
    });
    
    const getCfg = (key: string, defaultVal: number) => 
        Number(configs.find(c => c.key === key)?.value || defaultVal);

    const sla1Day = getCfg('SLA_FINISH_NORMAL', 1);
    const slaLimit = getCfg('SLA_FINISH_COMPLEX', 2);
    const kpiMax = getCfg('KPI_MAX', 100);
    const kpiNormal = getCfg('KPI_NORMAL', 50);
    const penaltyCall = getCfg('KPI_PENALTY_CALL', 10);
    const subjectivePenalty = getCfg('COMPLAINT_SUBJECTIVE_RATE', 20); 

    // 2. Tính toán Deadline và BaseScore
    const now = new Date();
    const apptTime = new Date(ticket.appointment_time);
    
    const deadline1Day = new Date(apptTime.getTime() + sla1Day * 24 * 60 * 60 * 1000);
    const deadlineLimit = new Date(apptTime.getTime() + slaLimit * 24 * 60 * 60 * 1000);

    let baseScore = 0;
    let isCurrentStepViolated = false;

    if (now <= deadline1Day) {
        baseScore = kpiMax;
    } else if (now <= deadlineLimit) {
        baseScore = kpiNormal;
    } else {
        baseScore = 0;
        isCurrentStepViolated = true; // Lỗi SLA ca hiện tại
    }

 // 3. Logic trừ điểm: Tính TỔNG PHẠT trước
    let totalPenalty = 0;

    // A. Phạt tích lũy từ bước Accept/Appointment (Đã lưu trong violation_score của ticket hiện tại)
    if (Number(ticket.is_sla_violated) === 1) {
        totalPenalty += penaltyCall;
    }
    
    // B. Phạt SLA hiện tại
    if (isCurrentStepViolated) {
        totalPenalty += penaltyCall;
    }

    // C. Phạt ca lặp (Chủ quan + SLA cũ)
    if (ticket.parent_ticket_id) {
        const parentTicket = await Ticket.findByPk(ticket.parent_ticket_id, { transaction: t });
        
        if (ticket.complaint_type === 'Chủ quan') {
            totalPenalty += subjectivePenalty;
        }

        if (parentTicket && Number(parentTicket.is_sla_violated) === 1) {
            totalPenalty += penaltyCall;
        }
    }

    // 4. Tính điểm cuối cùng: baseScore - Tổng phạt
    // Nếu baseScore đã bằng 0 thì Math.max sẽ trả về 0, đúng ý bạn là không âm
    let finalScore = Math.max(0, baseScore - totalPenalty);

    // 4. Cập nhật trạng thái
    await ticket.update({
        status: 'Hoàn thành',
        completed_at: now,
        is_sla_violated: (Number(ticket.is_sla_violated) === 1 || isCurrentStepViolated) ? 1 : 0,
        violation_score: finalScore 
    }, { transaction: t });

    // 5. Reset KPI ca cũ (Chỉ dành cho ca lặp)
    if (ticket.parent_ticket_id) {
        await Ticket.update(
            { violation_score: 0 }, 
            { where: { id: ticket.parent_ticket_id }, transaction: t }
        );
    }

    // 6. Giảm tải công việc
    if (ticket.assigned_to) {
        await User.decrement('current_load', { 
            by: 1, 
            where: { id: ticket.assigned_to }, 
            transaction: t 
        });
    }
};
export const calculateFeeController = async (req: Request, res: Response) => {
    try {
        const { parts, device } = req.body;

        if (!parts || !Array.isArray(parts) || !device) {
            return res.status(400).json({ message: "Thiếu thông tin linh kiện hoặc thiết bị." });
        }

        let total_service_fee = await calculateServiceFee(device.expiry_date);
        let total_parts_fee = 0;

       // 2. Tính phí linh kiện (Nếu có)
        if (parts && Array.isArray(parts) && parts.length > 0) {
            for (const item of parts) {
                const partFee = await calculatePartFee(item.part_id, item.quantity, item.warranty_months || 0);
                total_parts_fee += partFee;
            }
        }

        return res.status(200).json({
            service_fee: total_service_fee,
            parts_fee: total_parts_fee,
            total: total_service_fee + total_parts_fee
        });
    } catch (error: any) {
        console.error("LỖI TÍNH PHÍ:", error);
        return res.status(500).json({ message: error.message });
    }
};

// --- API: GỬI OTP QUA EMAIL --- (xong)
export const sendCompletionOTP = async (req: Request, res: Response) => {
    try {
        const { ticketId } = req.body;

        // Lấy thông tin ticket kèm email khách hàng
        const ticket = await Ticket.findByPk(ticketId, {
            include: [{ model: Customer, as: 'customer' }]
        }) as any;

        if (!ticket || !ticket.customer?.email) {
            return res.status(404).json({ message: "Không tìm thấy thông tin khách hàng hoặc email." });
        }

        // Tạo mã OTP 6 số ngẫu nhiên
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

        // Lưu OTP vào DB (Sử dụng cột otp_verify ông đã có trong Model Ticket)
        await ticket.update({ otp_verify: otpCode });

        // Cấu hình gửi Mail (Dùng biến môi trường để bảo mật)
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        await transporter.sendMail({
            from: '"TDS Water Care" <noreply@tds.com>',
            to: ticket.customer.email,
            subject: `[TDS] Xác nhận hoàn thành dịch vụ - ${ticket.ticket_code}`,
            html: `
                <div style="font-family: sans-serif; padding: 20px;">
                    <h2>Xác nhận hoàn thành dịch vụ</h2>
                    <p>Chào bạn, kỹ thuật viên đã báo cáo hoàn thành công việc.</p>
                    <p>Vui lòng cung cấp mã OTP sau cho kỹ thuật viên nếu bạn đã hài lòng với dịch vụ:</p>
                    <h1 style="color: #2563eb; letter-spacing: 5px;">${otpCode}</h1>
                    <p>Số tiền thanh toán dự kiến: <b>${new Intl.NumberFormat('vi-VN').format(ticket.service_amount)} VNĐ</b></p>
                </div>
            `
        });

        return res.status(200).json({ message: "Mã xác nhận đã được gửi đến khách hàng." });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// --- API: Xem chi tiết sự vụ --- (Xong)
export const getTicketDetail = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const ticketId = Number(id);

        if (isNaN(ticketId)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }

        const ticket = await Ticket.findByPk(ticketId, {
            include: [
                { 
                    model: Customer, 
                    as: 'customer' 
                },
                { 
                    model: CustomerDevice, 
                    as: 'device', // Khớp với Ticket.belongsTo(CustomerDevice, { as: 'device' })
                    include: [{ model: Device, as: 'device_info' }] 
                },
                { 
                    model: TechnicalReport, 
                    as: 'technical_report' 
                },
                { 
                    model: TicketPartsRequisition, 
                    as: 'parts_requested' // Khớp với Ticket.hasMany(TicketPartsRequisition, { as: 'parts_requested' })
                },
                {
                    model: TicketComplaint,
                    as: 'complaints', 
                    include: [{ model: User, as: 'creator', attributes: ['full_name'] }]
                },
                { model: User, as: 'technician', attributes: ['full_name'] },
                { model: User, as: 'creator', attributes: ['full_name'] }
            ]
        });

        if (!ticket) {
            return res.status(404).json({ message: "Không tìm thấy sự vụ" });
        }

        return res.json(ticket);
    } catch (error: any) {
        console.error("LỖI SQL:", error.message);
        return res.status(500).json({ message: "Lỗi hệ thống", error: error.message });
    }
};
//---API lấy danh sách sự vụ 
export const getTickets = async (req: Request, res: Response) => {
    try {
        const tickets = await Ticket.findAll({
            // Sắp xếp: Ca mới nhất đẩy lên đầu bảng
            order: [['created_at', 'DESC']],
            
            // Chỉ lấy các trường cốt lõi của bảng tickets để tăng tốc độ truy vấn
            attributes: [
                'id',                  // ID tự tăng hệ thống
                'ticket_code',         // Mã sự vụ định dạng chuỗi (Ví dụ: SV2026xxxx)
                'issue_summary',       // Mô tả ngắn sự vụ (Tiêu đề lỗi)
                'description',         // Mô tả chi tiết sự vụ
                'status',              // Trạng thái sự vụ (Enum chữ tiếng Việt có dấu)
                'created_at'           // Thời gian tạo ca
            ],
            
            include: [
                // 1. Lấy thông tin khách hàng: Tên, liên hệ (SĐT), địa chỉ
                { 
                    model: Customer, 
                    as: 'customer', 
                    attributes: ['full_name', 'phone', 'address'] 
                },
                
                // 2. Lấy thông tin Kỹ thuật viên được giao xử lý (assigned_to)
                { 
                    model: User, 
                    as: 'technician', 
                    attributes: ['full_name'] 
                },
                
                // 3. Lấy thông tin Điều phối viên / Người tạo ca (created_by)
                {
                    model: User,
                    as: 'creator', 
                    attributes: ['full_name']
                },
                
                // 4. Lấy thông tin sản phẩm máy lọc (Đi từ CustomerDevice -> Device)
                {
                    model: CustomerDevice,
                    as: 'device', // Ứng với customer_device_id
                    attributes: ['id', 'serial_number'],
                    include: [
                        { 
                            model: Device, 
                            as: 'device_info', // Định nghĩa trong mối quan hệ danh mục máy gốc
                            attributes: ['device_name'] // Tên sản phẩm cụ thể
                        }
                    ]
                }
            ]
        });

        // Trả về dữ liệu mảng sạch sẽ cho Frontend
        return res.status(200).json(tickets);
    } catch (error: any) {
        console.error("Lỗi lấy danh sách sự vụ:", error);
        return res.status(500).json({ 
            message: "Lỗi máy chủ khi lấy danh sách sự vụ", 
            error: error.message 
        });
    }
};
// --- API: LẤY CÔNG VIỆC CỦA THỢ --- (xong)
export const getMyJobs = async (req: Request, res: Response) => {
    try {
        const ktvId = (req as any).user.id; 

        const jobs = await Ticket.findAll({
            where: { 
                assigned_to: ktvId, 
                //status: { [Op.notIn]: ['Hoàn thành', 'Hủy'] } 
            },
            include: [
                { 
                    model: Customer, 
                    as: 'customer', 
                    attributes: ['full_name', 'phone', 'address'] 
                },
                { 
                    model: CustomerDevice, 
                    as: 'device', // Alias từ models/index.ts
                    attributes: ['installation_date', 'expiry_date', 'serial_number'], // Lấy S/N từ đây
                    include: [{
                        model: Device, 
                        as: 'device_info', // Alias từ models/index.ts
                        attributes: ['device_name', 'model'] // Lấy tên máy & model
                    }]
                }
            ],
            order: [['created_at', 'DESC']]
        });
        
        return res.status(200).json(jobs);
    } catch (error: any) {
        console.error("Lỗi Controller:", error);
        return res.status(500).json({ message: "Lỗi hệ thống: " + error.message });
    }
};
// --- API: Ghi nhận cuộc gọi --- (xong)
export const markCalled = async (req: Request, res: Response) => {
    try {
        const { ticketId } = req.body;
        
        // Sử dụng new Date() trực tiếp để lấy thời gian của server
        const now = new Date(); 
        
        await Ticket.update(
            { contacted_at: now }, // Sequelize sẽ tự chuyển sang định dạng DB (ISO String)
            { where: { id: ticketId } }
        );
        
        return res.status(200).json({ message: "Đã ghi nhận cuộc gọi.", contacted_at: now });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};

// --- API: GỬI YÊU CẦU MỞ LẠI CA (KTV) ---
export const requestReopenTicket = async (req: Request, res: Response) => {
    try {
        const { ticketId, reason } = req.body;
        const userId = (req as any).user.id; 

        if (!reason) return res.status(400).json({ message: "Vui lòng nhập lý do giải trình" });

        // 1. Tìm ca sự vụ cũ
        const oldTicket = await Ticket.findByPk(ticketId);
        if (!oldTicket) return res.status(404).json({ message: "Không tìm thấy ca sự vụ gốc" });

        // 🛑 BỘ LỌC 1: Chặn tuyệt đối nếu ca này bản thân nó đã là ca lặp
        const isRepeat = 
            oldTicket.parent_ticket_id !== null || 
            oldTicket.is_repeat_flag === 1 || 
            oldTicket.status === 'Ca lặp';

        if (isRepeat) {
            return res.status(400).json({ 
                message: "Không thể gửi yêu cầu! Ca sự vụ này đã là ca lặp (ca sửa chữa lại). Hệ thống chỉ cho phép giải trình mở lại từ ca gốc ban đầu." 
            });
        }

        // 🛑 BỘ LỌC 2: Kiểm tra lịch sử yêu cầu trước đó của ca gốc này
        const existingRequest = await TicketComplaint.findOne({ 
            where: { ticket_id: ticketId } // Quét trên toàn bộ lịch sử để đồng bộ luật "1 ca - 1 lần xử lý"
        });

        if (existingRequest) {
            let statusMessage = "";
            switch (existingRequest.status) {
                case 'Pending':
                    statusMessage = "Yêu cầu cho ca này đang đợi Admin phê duyệt, không thể gửi thêm.";
                    break;
                case 'Approved':
                    statusMessage = "Ca này đã được Admin chấp thuận mở lại/sinh ca lặp trước đó.";
                    break;
                case 'Rejected':
                    statusMessage = "Yêu cầu giải trình cho ca này trước đây đã bị Admin từ chối.";
                    break;
                default:
                    statusMessage = "Ca này đã tồn tại lịch sử gửi yêu cầu giải trình.";
            }

            return res.status(400).json({ 
                message: `Không thể tạo yêu cầu! ${statusMessage}` 
            });
        }

        // 2. Lấy cấu hình thời gian tối đa từ SystemConfig (mặc định 15 ngày)
        const config = await SystemConfig.findOne({ where: { key: 'MAX_REOPEN_DAYS' } });
        const maxDays = config ? parseInt(config.value) : 15;

        // 3. Kiểm tra điều kiện thời hạn (Ví dụ: 15 ngày)
        const daysSinceCompleted = moment().diff(moment(oldTicket.completed_at), 'days');
        if (daysSinceCompleted > maxDays) {
            return res.status(400).json({ 
                message: `Ca sự vụ đã quá hạn ${maxDays} ngày để yêu cầu mở lại.` 
            });
        }

        // 4. Tạo bản ghi khiếu nại/yêu cầu giải trình mới
        const complaint = await TicketComplaint.create({
            ticket_id: ticketId,
            created_by: userId,
            reason: reason,
            status: 'Pending',
            complaint_type: 'Khách quan'
        });
        await oldTicket.update({
            complaint_type: 'Khách quan'
        });
        return res.json({ 
            message: "Gửi yêu cầu giải trình thành công, vui lòng đợi Admin phê duyệt",
            complaint 
        });

    } catch (error: any) {
        console.error("LỖI TẠI REQUEST_REOPEN_TICKET:", error);
        return res.status(500).json({ message: "Lỗi gửi yêu cầu", detail: error.message });
    }
};

// --- API: ADMIN PHÊ DUYỆT VÀ TẠO CA LẶP ---
export const approveReopenTicket = async (req: Request, res: Response) => {
    // Bắt đầu một transaction để đảm bảo an toàn dữ liệu
    const transaction = await sequelize.transaction();

    try {
        const id = Number(req.params.id);
        const adminId = (req as any).user.id;

        // 1. Tìm thông tin khiếu nại
        const complaint = await TicketComplaint.findByPk(id, { transaction });
        if (!complaint || complaint.status !== 'Pending') {
            await transaction.rollback();
            return res.status(400).json({ message: "Yêu cầu không hợp lệ hoặc đã được xử lý" });
        }
        // 2. Tìm ca gốc
        const oldTicket = await Ticket.findByPk(complaint.ticket_id, { transaction });
        if (!oldTicket) {
            await transaction.rollback();
            return res.status(404).json({ message: "Không tìm thấy dữ liệu ca gốc" });
        }
        // Lấy cấu hình tỷ lệ trừ điểm Chủ quan
       const configs = await SystemConfig.findAll({ transaction });
const getVal = (key: string) => Number(configs.find(c => c.key === key)?.value || 0);

let penaltyFromOldTicket = 0;

// 1. Phạt lỗi Chủ quan
if (complaint.complaint_type === 'Chủ quan') {
    penaltyFromOldTicket += getVal('COMPLAINT_SUBJECTIVE_RATE');
}

// 2. Phạt lỗi SLA ca trước (nếu có)
if (oldTicket.is_sla_violated) {
    penaltyFromOldTicket += getVal('KPI_PENALTY_CALL');
}
        // 3. Thực hiện nhân bản ca (Sử dụng timestamp để tránh trùng ticket_code)
        const timestamp = Date.now();
        const newTicket = await Ticket.create({
            ticket_code: `${oldTicket.ticket_code}-L`,
            customer_id: oldTicket.customer_id,
            customer_device_id: oldTicket.customer_device_id,
            issue_summary: `[CA LẶP] ${oldTicket.issue_summary}`,
            description: `Mở lại từ ca ${oldTicket.ticket_code}. Lý do: ${complaint.reason}`,
            parent_ticket_id: oldTicket.id,
            complaint_type: complaint.complaint_type, // Lưu lại loại lỗi để tính toán khi hoàn thành
            violation_score: penaltyFromOldTicket,
            is_repeat_flag: 1,
            status: 'Chờ điều phối',
            priority: 'Gấp', 
            assigned_to: oldTicket.assigned_to,
            created_by: adminId
        }, { transaction });

        // 4. Cập nhật khiếu nại
        complaint.status = 'Approved';
        await complaint.save({ transaction });

        // Hoàn tất giao dịch
        await transaction.commit();

        return res.json({ 
            message: "Đã phê duyệt, tạo ca lặp và reset KPI ca cũ thành công", 
            newTicketCode: newTicket.ticket_code 
        });

    } catch (error: any) {
        // Nếu có lỗi, hủy bỏ mọi thay đổi
        await transaction.rollback();
        console.error("LỖI TẠI APPROVE_REOPEN_TICKET:", error);
        return res.status(500).json({ message: "Lỗi phê duyệt ca", detail: error.message });
    }
};

// --- API: ADMIN TỪ CHỐI KHIẾU NẠI ---
export const rejectComplaint = async (req: Request, res: Response) => {
    try {

        const id = Number(req.params.id);

        // 1. Tìm khiếu nại
        const complaint = await TicketComplaint.findByPk(id);
        if (!complaint) {
            console.log(`Không tìm thấy khiếu nại với ID: ${id}`);
            return res.status(404).json({ message: "Không tìm thấy khiếu nại" });
        }

        // 2. Chỉ cho phép từ chối khi trạng thái đang là 'Pending'
        if (complaint.status !== 'Pending') {
            return res.status(400).json({ message: "Khiếu nại này đã được xử lý, không thể từ chối" });
        }

        // 3. Cập nhật trạng thái
        complaint.status = 'Rejected';
        await complaint.save();

        return res.json({ message: "Đã từ chối khiếu nại thành công" });

    } catch (error: any) {
        console.error("LỖI TẠI REJECT_COMPLAINT:", error);
        return res.status(500).json({ message: "Lỗi từ chối khiếu nại", detail: error.message });
    }
};
// --- API: LẤY DANH SÁCH KHIẾU NẠI --
export const getComplaints = async (req: Request, res: Response) => {
    try {
        const complaints = await TicketComplaint.findAll({
            where: { status: 'Pending' },
            include: [
                {
                    model: Ticket,
                    as: 'ticket',
                    include: [
                        { model: Customer, as: 'customer' },
                        { model: CustomerDevice, as: 'device', include: [{ model: Device, as: 'device_info' }] },
                        { model: TechnicalReport, as: 'technical_report' }, 

                    ]
                },
                {
                    model: User,
                    as: 'creator',
                    attributes: ['id', 'full_name', 'role']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        return res.json({ success: true, data: complaints });
    } catch (error: any) {
        
    }
};

// --- API: CSKH TẠO KHIẾU NẠI  ---
export const cskhRequestComplaint = async (req: Request, res: Response) => {
    try {
        const { ticketId, reason, complaintType } = req.body; 
        const userId = (req as any).user.id;

        // Kiểm tra dữ liệu đầu vào cơ bản
        if (!ticketId || !reason) {
            return res.status(400).json({ message: "Thiếu thông tin mã ca hoặc lý do khiếu nại" });
        }

        // Lấy cấu hình thời gian giới hạn mở lại ca
        const config = await SystemConfig.findOne({ where: { key: 'MAX_REOPEN_DAYS' } });
        const maxDays = config ? parseInt(config.value) : 15;

        // 1. Kiểm tra sự tồn tại của ca sự vụ
        const oldTicket = await Ticket.findByPk(ticketId);
        if (!oldTicket) {
            return res.status(404).json({ message: "Không tìm thấy ca sự vụ trên hệ thống" });
        }

        // 🛑 BỘ LỌC 1: Kiểm tra xem ca này bản thân nó có phải là ca lặp (xử lý lại) hay không
        if (oldTicket.ticket_code && oldTicket.ticket_code.trim().toUpperCase().endsWith('-L')) {
            return res.status(400).json({ 
                message: "Không thể khiếu nại! Đây đã là ca lặp (ca sửa chữa lại). Hệ thống chỉ cho phép khiếu nại duy nhất 1 lần từ ca gốc." 
            });
        }

        // Kiểm tra thời hạn khiếu nại kể từ ngày hoàn thành
        const daysSinceCompleted = moment().diff(moment(oldTicket.completed_at), 'days');
        if (daysSinceCompleted > maxDays) {
            return res.status(400).json({ 
                message: `Ca sự vụ đã quá hạn ${maxDays} ngày để yêu cầu mở lại.` 
            });
        }

        // 🛑 BỘ LỌC 2: Kiểm tra lịch sử khiếu nại toàn diện của ca gốc này
        const existingComplaint = await TicketComplaint.findOne({
            where: { ticket_id: ticketId } 
        });

        if (existingComplaint) {
            let statusMessage = "";
            switch (existingComplaint.status) {
                case 'Pending':
                    statusMessage = "Ca này đang có một yêu cầu khiếu nại đang CHỜ DUYỆT.";
                    break;
                case 'Approved':
                    statusMessage = "Ca này ĐÃ ĐƯỢC DUYỆT khiếu nại và đã phát sinh ca lặp.";
                    break;
                case 'Rejected':
                    statusMessage = "Ca này TRƯỚC ĐÂY ĐÃ BỊ TỪ CHỐI khiếu nại bởi Admin.";
                    break;
                default:
                    statusMessage = "Ca này đã tồn tại lịch sử khiếu nại trên hệ thống.";
            }

            return res.status(400).json({ 
                message: `Không thể tạo yêu cầu! ${statusMessage} Quy định: Mỗi ca sự vụ chỉ được phép xử lý khiếu nại 1 lần.` 
            });
        }
        
        // 3. Tiến hành tạo bản ghi khiếu nại mới nếu vượt qua toàn bộ các lớp phòng thủ
        const complaint = await TicketComplaint.create({
            ticket_id: ticketId,
            created_by: userId,
            reason: reason,
            complaint_type: complaintType, 
            status: 'Pending'
        });

        return res.status(201).json({ 
            success: true,
            message: "Đã gửi yêu cầu khiếu nại tới Admin phê duyệt",
            data: complaint 
        });

    } catch (error: any) {
        console.error("LỖI TẠI CSKH_REQUEST_COMPLAINT:", error);
        return res.status(500).json({ message: "Lỗi tạo khiếu nại", detail: error.message });
    }
};
export const searchTicketsByPhone = async (req: Request, res: Response) => {
    try {
        const { phone } = req.params;

        const tickets = await Ticket.findAll({
            include: [
                {
                    model: Customer,
                    as: 'customer',
                    where: { phone: { [Op.like]: `%${phone}%` } } // Tìm kiếm gần đúng
                },
                { 
                    model: CustomerDevice, 
                    as: 'device', 
                    include: [{ model: Device, as: 'device_info' }] 
                }
            ],
            order: [['created_at', 'DESC']],
            limit: 5 // Chỉ lấy 5 ca gần nhất để tránh lag
        });

        return res.json({ success: true, data: tickets });
    } catch (error: any) {
        return res.status(500).json({ message: "Lỗi tìm kiếm", error: error.message });
    }
};

export const getMaterialHistory = async (req: Request, res: Response) => {
    try {
        const { technicianId } = req.params;

        const tickets = await Ticket.findAll({
            where: {
                assigned_to: technicianId,
                status: 'Hoàn thành' // Chỉ lấy ca đã xong để đảm bảo linh kiện đã được chốt
            },
            attributes: ['ticket_code', 'completed_at'],
            include: [{
                model: TechnicalReport, 
                as: 'technical_report', 
                attributes: ['used_parts_json'],
                required: true // Chỉ lấy những Ticket nào CÓ báo cáo kỹ thuật
            }],
            order: [['completed_at', 'DESC']], // Ca mới nhất lên đầu
            raw: true,
            nest: true 
        });

        const materialHistory: any[] = [];

        tickets.forEach((ticket: any) => {
            const report = ticket.technical_report;
            
            // Kiểm tra và xử lý dữ liệu JSON linh kiện
            if (report && report.used_parts_json) {
                let parts = [];
                try {
                    parts = typeof report.used_parts_json === 'string' 
                        ? JSON.parse(report.used_parts_json) 
                        : report.used_parts_json;
                } catch (e) {
                    return; // Bỏ qua nếu lỗi định dạng JSON
                }

                if (Array.isArray(parts) && parts.length > 0) {
                    parts.forEach((part: any) => {
                        materialHistory.push({
                            ticket_code: ticket.ticket_code,
                            completed_at: ticket.completed_at,
                            part_name: part.part_name || 'Linh kiện',
                            quantity: part.quantity || 0,
                            price: part.price || 0,
                            total: (part.quantity || 0) * (part.price || 0)
                        });
                    });
                }
            }
        });

        return res.status(200).json({
            success: true,
            count: materialHistory.length,
            data: materialHistory
        });

    } catch (error: any) {
        return res.status(500).json({ 
            success: false, 
            message: "Lỗi: " + error.message 
        });
    }
};

