import { Request, Response } from 'express';
import { User, Region } from '../models';
import { Op } from 'sequelize';
import axios from 'axios';
import bcrypt from 'bcryptjs';

export const getAllUsers = async (req: Request, res: Response) => {
    try {
        const { search } = req.query;
        const whereClause: any = { is_active: 1 };

        if (search) {
            whereClause[Op.or] = [
                { full_name: { [Op.like]: `%${search}%` } },
                { phone: { [Op.like]: `%${search}%` } }
            ];
        }

        const users = await User.findAll({ 
            attributes: { exclude: ['password'] },
            where: whereClause,
            include: [{ model: Region, as: 'region', attributes: ['region_name'] }],
             order: [['created_at', 'DESC']]
        });
        res.status(200).json(users);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi hệ thống", error: error.message });
    }
};

export const createUser = async (req: Request, res: Response) => {
    try {
        const userData = { ...req.body }; // Tạo một bản sao để tránh đột biến req.body trực tiếp

        // 🌟 KIỂM TRA & MÃ HÓA MẬT KHẨU KHI TẠO MỚI
        if (userData.password) {
            const salt = await bcrypt.genSalt(10);
            userData.password = await bcrypt.hash(userData.password.toString().trim(), salt);
        } else {
            return res.status(400).json({ message: "Mật khẩu là bắt buộc khi tạo tài khoản!" });
        }
        
        // 1. Xử lý tọa độ (giữ nguyên logic của bạn)
        if (userData.address && (!userData.last_lat || !userData.last_lng)) {
            try {
                const geo = await axios.get(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(userData.address)}&format=json&limit=1`);
                if (geo.data.length > 0) {
                    userData.last_lat = geo.data[0].lat;
                    userData.last_lng = geo.data[0].lon;
                }
            } catch (err) { console.error("Geocoding failed"); }
        }

        // 2. Tạo User mới xuống DB với mật khẩu đã băm
        const newUser = await User.create(userData);
        
        // Lấy kèm theo Region để trả về đồng bộ với Frontend
        const userWithRegion = await User.findByPk(newUser.id, {
            include: [{ 
                model: Region, 
                as: 'region', 
                attributes: ['region_name'] 
            }],
            attributes: { exclude: ['password'] } // Giấu mật khẩu đã băm, không trả về client
        });
        
        res.status(201).json(userWithRegion);
    } catch (error: any) {
        // Kiểm tra nếu trùng username (Unique constraint) để báo lỗi thân thiện thay vì crash sập nguồn
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Tên đăng nhập đã tồn tại trên hệ thống!" });
        }
        res.status(500).json({ message: "Lỗi thêm nhân viên", error: error.message });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Cập nhật
        await User.update(updateData, { where: { id: id } });

        // Lấy lại dữ liệu
        const updatedUser = await User.findOne({
            where: { id: id },
            include: [{ 
                model: Region, 
                as: 'region', 
                attributes: ['region_name'] 
            }],
            attributes: { exclude: ['password'] }
        });

        if (!updatedUser) return res.status(404).json({ message: "Không tìm thấy" });
        
        res.status(200).json(updatedUser);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi", error: error.message });
    }
};