import { Request, Response } from 'express';
import  {User}  from '../models/User';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export const login = async (req: Request, res: Response) => {
  //console.log(">>> Body nhận được:", req.body);
  const { username, password } = req.body;
  try {
    // console.log("Kiểu dữ liệu của username:", typeof username);
    // console.log("Giá trị thực tế:", `|${username}|`);
    const user: any = await User.findOne({ where: { username } });
    if (!user) return res.status(404).json({ message: "Tài khoản không tồn tại" });
// Sửa tạm thời để test:
if (password !== user.password) { 
    return res.status(401).json({ message: "Mật khẩu không đúng" });
}
    // Kiểm tra mật khẩu (Sẽ dùng bcrypt.compare nếu đã mã hóa)
//     const isMatch = await bcrypt.compare(password, user.password);
// if (!isMatch) {
//   return res.status(401).json({ message: "Mật khẩu không đúng" });
// }

    // Tạo mã Token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'SECRET',
      { expiresIn: '1d' }
    );

    res.json({ token, role: user.role, full_name: user.full_name });
  } catch (error: any) {
    console.error("Lỗi chi tiết tại Terminal:", error); 
    res.status(500).json({ 
        message: "Lỗi Server rồi Dũng ơi!", 
        detail: error.message // Dòng này sẽ trả về lỗi thật qua Thunder Client
    });
}
};