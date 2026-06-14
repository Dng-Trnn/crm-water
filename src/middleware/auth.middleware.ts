import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models';
export const verifyToken = (roles: string[]) => {
  return async (req: any, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(403).json({ message: "Bạn cần đăng nhập!" });

    try {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'SECRET');
      
      // Query lại user từ DB để lấy region_id mới nhất
      const user = await User.findByPk(decoded.id);
      
      if (!user) return res.status(404).json({ message: "Người dùng không tồn tại!" });
      if (!roles.includes(user.getDataValue('role'))) {
        return res.status(403).json({ message: "Bạn không có quyền vào đây!" });
      }

      // Gán toàn bộ object user (đã có region_id mới nhất) vào req.user
      req.user = user.toJSON(); 
      next();
    } catch (err) {
      res.status(401).json({ message: "Token hết hạn hoặc không hợp lệ!" });
    }
  };
};