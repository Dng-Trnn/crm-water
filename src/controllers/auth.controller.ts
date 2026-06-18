import { Request, Response } from 'express';
import bcrypt from 'bcryptjs'; 
import jwt from 'jsonwebtoken';  
import { User } from '../models/User';

export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        // 1. Tìm user theo username và đảm bảo tài khoản đang hoạt động
        const user = await User.findOne({ 
            where: { 
                username: username.toString().trim(),
                is_active: 1 
            } 
        });

        // Nếu không tìm thấy user
        if (!user) {
            return res.status(401).json({ message: "Tên đăng nhập hoặc mật khẩu không đúng!" });
        }

        // 2. SO SÁNH MẬT KHẨU BẰNG BCRYPTJS
        // Tiến hành băm mật khẩu trần vừa gõ và đối chiếu với chuỗi băm trong DB
        const isMatch = await bcrypt.compare(password.toString().trim(), user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Tên đăng nhập hoặc mật khẩu không đúng!" });
        }

        // 3. ĐĂNG NHẬP THÀNH CÔNG (Giữ nguyên logic tạo token cũ của bạn)
        // Ví dụ minh họa luồng trả về tương ứng với file Login.jsx ở Frontend:
        const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'secret_key', { expiresIn: '1d' });

        return res.status(200).json({
            token,
            role: user.role,
            full_name: user.full_name,
            user_id: user.id
        });

    } catch (error: any) {
        return res.status(500).json({ message: "Lỗi hệ thống khi đăng nhập", error: error.message });
    }
};