import { Request, Response } from 'express';
import { SystemConfig } from '../models';

export const getAllConfigs = async (req: Request, res: Response) => {
    try {
        const configs = await SystemConfig.findAll();
        res.json(configs);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const updateConfig = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        const { value } = req.body;
        
        const config = await SystemConfig.findOne({ where: { key } });
        if (!config) return res.status(404).json({ message: "Không tìm thấy cấu hình này!" });
        
        await config.update({ value });
        res.json({ message: "Cập nhật thành công!", config });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};