import { Request, Response } from 'express';
import { Notification } from '../models/Notification';

export const getNotifications = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const notifications = await Notification.findAll({
            where: { user_id: userId },
            order: [['created_at', 'DESC']],
            limit: 20
        });

        // Định dạng ngày tháng trước khi gửi
        const formattedNotifications = notifications.map(noti => {
            const n = noti.toJSON();
            return {
                ...n,
                // Định dạng theo kiểu Việt Nam: 25/05/2026 12:45
                display_time: new Date(n.created_at).toLocaleString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })
            };
        });

        res.status(200).json(formattedNotifications);
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi lấy thông báo", error });
    }
};