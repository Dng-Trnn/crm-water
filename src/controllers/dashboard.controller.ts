import { Request, Response } from 'express';
import * as DashboardService from '../services/dashboard.service';

export const getStats = async (req: Request, res: Response) => {
  try {
    const { start, end } = req.query as { start: string, end: string };
    
    // Validate đầu vào
    if (!start || !end) return res.status(400).json({ message: "Thiếu khoảng thời gian" });

    const data = await DashboardService.getDashboardStats(start, end);
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server", error });
  }
};