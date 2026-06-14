import { Request, Response } from 'express';
import { Customer, Device, CustomerDevice } from '../models';
import { Op } from 'sequelize';
import dayjs from 'dayjs';

// 1. Tạo mới (Xử lý cả khách hàng và thiết bị)
export const createInstallation = async (req: Request, res: Response) => {
    try {
        const { 
            full_name, email, phone, phone_2, phone_3, address, 
            lat_location, lng_location, 
            device_id, serial_number, install_date 
        } = req.body;
        if (!phone || phone.trim() === "") {
            return res.status(400).json({ message: "Bắt buộc phải nhập Số điện thoại chính." });
        }
        const vnf_regex = /^(03|05|07|08|09|01[2|6|8|9])+([0-9]{8})\b$/;
        if (!vnf_regex.test(phone.trim())) {
            return res.status(400).json({ message: "Số điện thoại chính không đúng định dạng (phải gồm 10 số, đầu số VN)." });
        }

        // Tùy chọn: Nếu có nhập SĐT phụ (phone_2, phone_3) thì kiểm tra luôn định dạng
        if (phone_2 && phone_2.trim() !== "" && !vnf_regex.test(phone_2.trim())) {
            return res.status(400).json({ message: "Số điện thoại phụ 1 không đúng định dạng." });
        }
        if (phone_3 && phone_3.trim() !== "" && !vnf_regex.test(phone_3.trim())) {
            return res.status(400).json({ message: "Số điện thoại phụ 2 không đúng định dạng." });
        }
        // 1. Tìm hoặc tạo mới khách hàng
        const [customer] = await Customer.findOrCreate({
            where: { phone: phone.trim() },
            defaults: { 
                full_name, 
                email, 
                phone_2: phone_2 ? phone_2.trim() : null, 
                phone_3: phone_3 ? phone_3.trim() : null, 
                address, 
                lat_location, 
                lng_location 
            }
        });

        // 2. Lấy thông tin máy gốc để tính bảo hành
        const catalog = await Device.findByPk(device_id);
        if (!catalog) return res.status(404).json({ message: "Không tìm thấy loại máy này trong danh mục" });

        // 3. Tính toán ngày hết hạn bảo hành
        const months = catalog.getDataValue('warranty_months') || 12;
        const expiryDate = dayjs(install_date).add(months, 'month').format('YYYY-MM-DD');
        const isExpired = dayjs().isAfter(expiryDate);
        const initialStatus = isExpired ? 'expired' : 'active';
        // 4. Tạo bản ghi máy cụ thể (Sử dụng installation_date mới)
        const newInstall = await CustomerDevice.create({
            customer_id: customer.id,
            device_id,
            serial_number,
            installation_date: install_date, // Map giá trị từ frontend vào property mới
            expiry_date: expiryDate,
            status: initialStatus
        });

        res.status(201).json({ 
            message: "Ghi nhận lắp đặt thành công", 
            customer_name: customer.full_name,
            data: newInstall 
        });
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi Server", error: error.message });
    }
};

// 2. Lấy danh sách khách hàng (Có GPS để hiện lên Map)
export const getAllCustomers = async (req: Request, res: Response) => {
    try {
        const customers = await Customer.findAll({
            attributes: ['id', 'full_name','email', 'phone', 'address', 'lat_location', 'lng_location'],
            order: [['id', 'DESC']] 
        });
        res.status(200).json(customers);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi lấy danh sách khách hàng", error: error.message });
    }
};

// 3. Tìm kiếm khách hàng theo SĐT
export const searchCustomers = async (req: Request, res: Response) => {
    try {
        const keyword = req.query.q as string; 
        if (!keyword) return res.status(400).json({ message: "Vui lòng nhập số điện thoại hoặc tên" });

        const customers = await Customer.findAll({
            where: {
                [Op.or]: [
                    { phone: { [Op.like]: `%${keyword}%` } },
                    { phone_2: { [Op.like]: `%${keyword}%` } },
                    { phone_3: { [Op.like]: `%${keyword}%` } },
                    { full_name: { [Op.like]: `%${keyword}%` } }
                ]
            },
            limit: 10 // Giới hạn để tối ưu tốc độ tìm kiếm
        });
        res.status(200).json(customers);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi tìm kiếm", error: error.message });
    }
};

// 4. Xem chi tiết 1 khách hàng và các máy họ đã lắp
export const getCustomerDetailWithDevices = async (req: Request, res: Response) => {
    try {
        const idStr = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const id = parseInt(idStr); 

        if (isNaN(id)) return res.status(400).json({ message: "ID không hợp lệ" });

        const customerDetail = await Customer.findByPk(id, {
            include: [{
                model: CustomerDevice,
                as: 'installations',
                // Cập nhật attributes theo tên mới: installation_date
                attributes: ['id', 'customer_id', 'device_id', 'serial_number', 'installation_date', 'expiry_date', 'status'],
                include: [{
                    model: Device,
                    as: 'device_info',
                    attributes: ['device_name', 'model', 'warranty_months']
                }]
            }]
        });

        if (!customerDetail) return res.status(404).json({ message: "Không tìm thấy khách hàng" });

        res.status(200).json(customerDetail);
    } catch (error: any) {
        console.error("Lỗi Controller:", error);
        res.status(500).json({ message: "Lỗi lấy chi tiết máy", error: error.message });
    }
};