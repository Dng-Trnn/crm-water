import { Request, Response } from 'express';
import { Op } from 'sequelize';
import sequelize from '../config/database';
import { Ticket } from '../models/Ticket';
import { TicketPartsRequisition } from '../models/TicketPartsRequisition';
import { WarehouseLog } from '../models/WarehouseLog';
import { WarehouseStock } from '../models/WarehouseStock';
import { StockTransfer } from '../models/StockTransfer';
import { User } from '../models/User';
import { Notification } from '../models/Notification';
import { TechnicianInventory } from '../models/TechnicianInventory'; 
import { Region } from '../models';
// API KTV yêu cầu linh kiện
export const requestParts = async (req: Request, res: Response) => {
    try {
        const { ticketId, parts } = req.body; 
        const user = (req as any).user; 

        const ticket = await Ticket.findByPk(ticketId);
        if (!ticket) return res.status(404).json({ message: "Không tìm thấy ticket." });
        if (ticket.assigned_to !== user.id) return res.status(403).json({ message: "Không có quyền." });

        const requisitionData = await Promise.all(parts.map(async (p: any) => {
            const stock = await WarehouseStock.findByPk(p.partId);
            
            return {
                ticket_id: ticketId,
                part_id: p.partId,
                part_name: stock ? stock.part_name : 'N/A',
                quantity_requested: p.quantity,
                status: 'Chờ duyệt',
                region_id: user.region_id ,
                transfer_from_user_id: user.id, 
                invoice_amount: 0,
                reimbursement_status: 'Chưa hoàn',
                created_at: new Date()
            };
        }));

        await TicketPartsRequisition.bulkCreate(requisitionData);
        await ticket.update({ status: 'Chờ cấp đồ' });

        return res.status(200).json({ message: "Yêu cầu đã gửi thành công." });
    } catch (error: any) {
        console.error("LỖI CHI TIẾT TẠI SERVER:", error);
        return res.status(500).json({ error: error.message });
    }
};
// API xác nhận xuất kho
export const confirmWarehouseIssue = async (req: Request, res: Response) => {
    const t = await sequelize.transaction();
    try {
        const { ticketId, warehouseLogData } = req.body; 
        const warehouseStaff = (req as any).user; // Thủ kho có region_id

        for (const item of warehouseLogData) {
            // 1. Trừ kho CÓ ĐIỀU KIỆN region_id
            const updated = await WarehouseStock.decrement('quantity_in_stock', {
                by: item.quantity,
                where: { 
                    id: item.part_id,
                    region_id: warehouseStaff.region_id // CHẶN: Thủ kho chỉ trừ kho khu vực mình
                },
                transaction: t
            });

            if (!updated) throw new Error(`Linh kiện ${item.part_name} không tồn tại hoặc không thuộc khu vực của bạn.`);

             // 2. Ghi log xuất kho vào bảng logs
            await WarehouseLog.create({
                part_id: item.part_id,
                type: 'Xuất kho KTV',
                quantity: item.quantity,
                ticket_id: ticketId,
                created_by: warehouseStaff.id
            }, { transaction: t });

            // 3. Update trạng thái requisition thành 'Đã nhận'
            await TicketPartsRequisition.update(
                { status: 'Đã nhận' },
                { where: { ticket_id: ticketId, part_name: item.part_name }, transaction: t }
            );
        }

        await Ticket.update({ status: 'Đang xử lý' }, { where: { id: ticketId }, transaction: t });
        await t.commit();
        return res.status(200).json({ message: "Xuất kho khu vực thành công." });
    } catch (error: any) {
        await t.rollback();
        return res.status(500).json({ error: error.message });
    }
};
// API thu hồi vật tư - không dùng
export const confirmReturnParts = async (req: Request, res: Response) => {
    const t = await sequelize.transaction();
    try {
        const { ticketId, returnItems } = req.body; 
        // returnItems: [{part_id, part_name, quantity_return}, ...]
        const staffId = (req as any).user.id; // ID Thủ kho xác nhận

        for (const item of returnItems) {
            // 1. Cộng lại vào kho tổng
            await WarehouseStock.increment('quantity_in_stock', {
                by: item.quantity_return,
                where: { id: item.part_id },
                transaction: t
            });

            // 2. Ghi log nhập lại kho
            await WarehouseLog.create({
                part_id: item.part_id,
                type: 'Nhập lại từ KTV',
                quantity: item.quantity_return,
                ticket_id: ticketId,
                created_by: staffId
            }, { transaction: t });

            // 3. Đóng dấu đã hoàn thành trả đồ trong Requisition
            await TicketPartsRequisition.update(
                { is_returned_confirmed: 1 },
                { 
                    where: { ticket_id: ticketId, part_name: item.part_name },
                    transaction: t 
                }
            );
        }

        // 4. Chuyển trạng thái Ticket sang 'Hoàn thành' hoàn toàn (nếu trước đó để 'Chờ trả đồ')
        await Ticket.update(
            { status: 'Hoàn thành' },
            { where: { id: ticketId }, transaction: t }
        );

        await t.commit();
        return res.status(200).json({ message: "Xác nhận trả đồ thành công. Kho đã được cập nhật." });

    } catch (error: any) {
        await t.rollback();
        return res.status(500).json({ error: error.message });
    }
};
// API điều chuyển linh kiện - không dùng
export const transferStockRequest = async (req: Request, res: Response) => {
    try {
        const { part_id, quantity, to_region_id } = req.body;
        const from_region_id = (req as any).user.region_id;
        const user = (req as any).user;
        // Tạo bản ghi vào bảng stock_transfers (bảng này bạn cần tạo thêm)
        // Việc này báo hiệu cho Admin Kho hoặc Thủ kho vùng khác biết cần gửi hàng
        await StockTransfer.create({
            part_id,
            quantity,
            from_region_id,
            to_region_id,
            status: 'Đang xử lý',
            created_by: user.id
        });

        return res.status(200).json({ message: "Đã tạo lệnh điều chuyển hàng giữa các khu vực." });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API tra cứu danh sach linh kiện theo khu vực
export const getStockByTicket = async (req: Request, res: Response) => {
    try {
        const { ticketId } = req.body;
        const user = (req as any).user;

        if (!user || !user.region_id) {
            return res.status(403).json({ message: "Kỹ thuật viên chưa được gán vào khu vực nào." });
        }

        const ticket = await Ticket.findByPk(ticketId);
        if (!ticket) return res.status(404).json({ message: "Không tìm thấy ticket" });

        const stock = await WarehouseStock.findAll({
            where: { region_id: user.region_id } 
        });

        // Ẩn số lượng tồn kho nếu người dùng là technician
        const responseData = user.role === 'technician' 
            ? stock.map(({ id, part_name, selling_price }) => ({ id, part_name, selling_price })) 
            : stock;

        return res.status(200).json(responseData);
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API danh sách chờ duyệt
export const getPendingRequisitions = async (req: Request, res: Response) => {
    try {
        const warehouseStaff = (req as any).user;

        const pendingRequests = await TicketPartsRequisition.findAll({
            where: { 
                status: 'Chờ duyệt',
                region_id: warehouseStaff.region_id // Lọc theo khu vực của thủ kho
            },
            include: [{
                model: Ticket,
                as:'Ticket',
                attributes: ['id', 'ticket_code']
            }],
            order: [['created_at', 'DESC']]
        });

        return res.status(200).json(pendingRequests);
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API danh sách linh kiện
export const getWarehouseStock = async (req: Request, res: Response) => {
    try {
        // Lấy thông tin Thủ kho từ token (đã qua middleware xác thực)
        const user = (req as any).user; 

        const stocks = await WarehouseStock.findAll({
            where: { region_id: user.region_id },
            attributes: [
                'id',
                'part_name', 
                'quantity_in_stock', 
                'price', 
                'warranty_months',
                'selling_price', 
                'is_active', 
                'created_at'
            ] // Chỉ lấy các cột cần thiết, bỏ id và region_id
        });
        
        return res.status(200).json(stocks);
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API duyệt cấp đồ
export const approveAndIssueRequisition = async (req: Request, res: Response) => {
    const t = await sequelize.transaction();
    const { ticketId, parts, ticket_code } = req.body;
    const warehouseStaff = (req as any).user;
    const io = (req as any).io;
    let ktvId = req.body.ktvId;
    try {
        const ticket = await Ticket.findByPk(ticketId, { transaction: t });
        if (!ticket || !ticket.assigned_to) {
            throw new Error("Không tìm thấy sự vụ hoặc KTV chưa được phân công.");
        }
        ktvId = ticket.assigned_to;
        for (const item of parts) {
            console.log("DEBUG Item nhận được:", item);
            // 1. Trừ kho bằng update với literal để đảm bảo an toàn
            const stockId = item.part_id; 
            const [affectedRows] = await WarehouseStock.update(
                { quantity_in_stock: sequelize.literal(`quantity_in_stock - ${item.quantity}`) },
                {
                    where: { 
                        id: stockId, // Đã có giá trị 2, không còn là undefined
                        region_id: warehouseStaff.region_id,
                        quantity_in_stock: { [Op.gte]: item.quantity }
                    },
                    transaction: t
                }
            );
            if (affectedRows === 0) {
                throw new Error(`Linh kiện:  ${item.part_name} cho mã sự vụ ${ticket_code || ticketId} hiện đang tạm hết yêu cầu bổ sung`);
            }
            //Cộng vào kho của KTV (technician_inventory)
            const [ktvStock, created] = await TechnicianInventory.findOrCreate({
                where: { 
                    technician_id: ktvId, 
                    part_id: item.part_id 
                },
                defaults: { 
                    quantity: item.quantity 
                },
                transaction: t
            });

            if (!created) {
                await ktvStock.increment('quantity', { by: item.quantity, transaction: t });
            }
            // 2. Ghi log xuất kho
            await WarehouseLog.create({
                part_id: item.part_id,
                type: 'Xuất kho KTV',
                quantity: item.quantity,
                ticket_id: ticketId,
                created_by: warehouseStaff.id
            }, { transaction: t });
            // 3. Update trạng thái yêu cầu
            await TicketPartsRequisition.update(
                { status: 'Đã nhận' },
                { where: { ticket_id: ticketId, part_name: item.part_name }, transaction: t }
            );
        }
        // 4. Update trạng thái Ticket tổng
        await Ticket.update({ status: 'Đang xử lý' }, { where: { id: ticketId }, transaction: t });
        // 5. Lưu thông báo THÀNH CÔNG vào DB
        const successMsg = `Linh kiện cho sự vụ ${ticket_code || ticketId} đã được xuất kho. Vui lòng đến nhận hàng.`;
        await Notification.create({
            user_id: ktvId,
            message: successMsg,
            type: 'success',
            is_read: false
        }, { transaction: t });
        await t.commit();
        if (io) {
            io.to(`ktv_${ktvId}`).emit('new_notification', { type: 'success', message: successMsg });
        }
        return res.status(200).json({ message: "Duyệt và xuất kho thành công." });
    } catch (error: any) {
        if (t) await t.rollback();   
        console.error("LỖI XUẤT KHO:", error.message);
        let ktvMsg = error.message;
        // Chỉ cố lưu DB nếu có ktvId
        if (ktvId) {
            ktvMsg = `Linh kiện cho sự vụ ${ticket_code || ticketId} hiện đang tạm hết. Vui lòng chờ 1-2 ngày để kho hoàn tất thủ tục nhập bổ sung.`;
            try {
                await Notification.create({
                    user_id: ktvId,
                    message: ktvMsg,
                    type: 'error',
                    is_read: false
                });
            } catch (dbErr) {
                console.error("Lỗi khi ghi log thông báo lỗi vào DB:", dbErr);
            }
        }
        if (io && ktvId) {
            io.to(`ktv_${ktvId}`).emit('new_notification', { type: 'error', message: ktvMsg });
        }
        return res.status(500).json({ error: error.message });
    }
};
// API tạo linh kiện mới
export const addNewStock = async (req: Request, res: Response) => {
    try {
        const { part_name, quantity_in_stock, price, warranty_months, selling_price } = req.body;
        const user = (req as any).user; // Lấy thông tin người tạo từ middleware auth

        if (!part_name || quantity_in_stock === undefined) {
            return res.status(400).json({ message: "Thiếu thông tin linh kiện bắt buộc." });
        }

        // Tạo linh kiện mới
        const newStock = await WarehouseStock.create({
            part_name,
            quantity_in_stock,
            price: price || 0,
            warranty_months: warranty_months || 0,
            selling_price: selling_price || 0,
            is_active: true,
            region_id: user.region_id // Tự động gán linh kiện vào khu vực của thủ kho
        });

        return res.status(201).json({ 
            message: "Thêm linh kiện mới thành công.", 
            data: newStock 
        });
    } catch (error: any) {
        console.error("LỖI KHI THÊM LINH KIỆN:", error);
        return res.status(500).json({ error: error.message });
    }
};
//API bổ sung linh kiện
export const updateStockQuantity = async (req: Request, res: Response) => {
    try {
        const { id, quantity_to_add } = req.body;
        const user = (req as any).user; 

        // 1. Kiểm tra ID
        if (!id) return res.status(400).json({ message: "Thiếu ID linh kiện." });
        
        // 2. Kiểm tra User từ Token
        if (!user || !user.region_id) {
            return res.status(401).json({ message: "Không xác định được khu vực của người dùng." });
        }

        const stock = await WarehouseStock.findOne({
            where: {
                id: id,
                region_id: user.region_id
            }
        });

        if (!stock) return res.status(404).json({ message: "Không tìm thấy linh kiện." });

        // Dùng .increment() để an toàn và chuẩn SQL nhất
        await stock.increment('quantity_in_stock', { by: Number(quantity_to_add) });
        
        return res.json({ message: "Cập nhật thành công!" });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
// API lịch sử xuất kho
export const getWarehouseHistory = async (req: Request, res: Response) => {
    try {
        const user = (req as any).user; 

        const logs = await WarehouseLog.findAll({
            where: { type: 'Xuất kho KTV' },
            include: [
    { 
        model: WarehouseStock, 
        as: 'stock_item', 
        attributes: ['part_name'], 
        where: { region_id: user.region_id } 
    },
    { 
        model: Ticket, 
        as: 'ticket', 
        attributes: ['ticket_code', 'assigned_to'], 
        include: [
            { 
                model: User, 
                as: 'technician', 
                attributes: ['full_name'] 
            }
        ]
    }
],
            order: [['created_at', 'DESC']],
            limit: 50
        });

        return res.status(200).json(logs);
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
};
//API danh sách linh kiện bên admin
export const getAllParts = async (req: Request, res: Response) => {
    try {
        const { region_id } = req.query;
        const user = (req as any).user; 
        
        const whereClause: any = { is_active: 1 };
        if (user.role !== 'admin' && user.region_id) {
            whereClause.region_id = user.region_id;
        } else if (region_id) {
            whereClause.region_id = region_id;
        }

        const parts = await WarehouseStock.findAll({
            where: whereClause,
            include: [{ model: Region, as: 'region' }], // Nạp thông tin khu vực để hiện tên
            order: [['region_id', 'ASC'], ['part_name', 'ASC']]
        });

        return res.json({ success: true, data: parts });
    } catch (error: any) {
        return res.status(500).json({ message: "Lỗi hệ thống", error: error.message });
    }
};

