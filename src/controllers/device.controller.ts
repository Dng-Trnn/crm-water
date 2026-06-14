import { Request, Response } from 'express';
import { Device } from '../models/Device'; 
import { Op } from 'sequelize';

// 1. Lấy tất cả máy (Sắp xếp máy mới lên đầu)
export const getAllDevices = async (req: Request, res: Response) => {
    try {
        const devices = await Device.findAll({
            order: [['id', 'DESC']] 
        });
        return res.status(200).json(devices);
    } catch (error) {
        console.error("Lỗi lấy danh mục máy:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi lấy danh sách máy" });
    }
};
export const getDeviceById = async (req: Request, res: Response) => {
    try {
        const deviceId = parseInt(req.params.id as string);

        if (isNaN(deviceId)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }

        const device = await Device.findByPk(deviceId);

        if (!device) {
            return res.status(404).json({ message: "Không tìm thấy dữ liệu máy này" });
        }

        return res.status(200).json(device);
    } catch (error) {
        console.error("Lỗi lấy chi tiết máy:", error);
        return res.status(500).json({ message: "Lỗi hệ thống khi lấy thông tin máy" });
    }
};

// 2. Thêm máy mới (Bổ sung image_url)
export const createDevice = async (req: Request, res: Response) => {
    try {
        const { device_name, model, warranty_months, image_url } = req.body;
        
        if (!device_name) {
            return res.status(400).json({ message: "Tên máy không được để trống" });
        }

        const newDevice = await Device.create({ 
            device_name, 
            model, 
            warranty_months,
            image_url // Thêm ở đây
        });

        return res.status(201).json(newDevice);
    } catch (error) {
        console.error("Lỗi thêm máy:", error);
        return res.status(500).json({ message: "Lỗi khi tạo máy mới" });
    }
};

// 3. Cập nhật thông tin máy (Bổ sung image_url)
export const updateDevice = async (req: Request, res: Response) => {
    try {
        const deviceId = parseInt(req.params.id as string);
        const { device_name, model, warranty_months, image_url } = req.body;

        if (isNaN(deviceId)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }

        const device = await Device.findByPk(deviceId);
        if (!device) {
            return res.status(404).json({ message: "Không tìm thấy máy này" });
        }

        await device.update({ 
            device_name, 
            model, 
            warranty_months,
            image_url // Thêm ở đây
        });
        
        return res.status(200).json({ 
            message: "Cập nhật thành công", 
            device 
        });
    } catch (error) {
        console.error("Lỗi sửa máy:", error);
        return res.status(500).json({ message: "Lỗi khi cập nhật máy" });
    }
};

// 4. Xóa máy (Giữ nguyên logic cũ)
export const deleteDevice = async (req: Request, res: Response) => {
    try {
        const deviceId = parseInt(req.params.id as string);
        if (isNaN(deviceId)) return res.status(400).json({ message: "ID không hợp lệ" });

        const device = await Device.findByPk(deviceId);
        if (!device) return res.status(404).json({ message: "Không tìm thấy máy" });

        await device.destroy();
        return res.status(200).json({ message: "Đã xóa máy khỏi danh mục" });
    } catch (error: any) {
        // Trả về lỗi chi tiết hơn nếu máy đang bị ràng buộc khóa ngoại (Foreign Key)
        return res.status(500).json({ 
            message: "Không thể xóa máy này vì đã có khách hàng lắp đặt máy này",
            error: error.message 
        });
    }
};

// 5. Tìm kiếm (Giữ nguyên)
export const searchDevices = async (req: Request, res: Response) => {
    try {
        const { q } = req.query;
        if (!q) return getAllDevices(req, res);

        const devices = await Device.findAll({
            where: {
                [Op.or]: [
                    { device_name: { [Op.like]: `%${q}%` } },
                    { model: { [Op.like]: `%${q}%` } }
                ]
            }
        });
        return res.status(200).json(devices);
    } catch (error) {
        return res.status(500).json({ message: "Lỗi khi tìm kiếm" });
    }
};
