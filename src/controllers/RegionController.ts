import { Request, Response } from 'express';
import { Region } from '../models';

export const getAllRegions = async (req: Request, res: Response) => {
    try {
        const regions = await Region.findAll({
            attributes: ['id', 'region_name'], 
            order: [['region_name', 'ASC']]
        });
        res.status(200).json(regions);
    } catch (error: any) {
        res.status(500).json({ message: "Không thể lấy danh sách khu vực", error: error.message });
    }
};

// Tạo mới
export const createRegion = async (req: Request, res: Response) => {
    try {
        const { region_name } = req.body;
        
        if (!region_name) {
            return res.status(400).json({ message: "Tên khu vực là bắt buộc" });
        }

        const newRegion = await Region.create({ region_name });
        res.status(201).json(newRegion);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi khi tạo khu vực", error: error.message });
    }
};
//sửa
export const updateRegion = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const { region_name } = req.body;

        if (!region_name || region_name.trim() === "") {
            return res.status(400).json({ message: "Tên khu vực không được để trống" });
        }

        // Tìm vùng xem có tồn tại không
        const region = await Region.findByPk(id);
        if (!region) {
            return res.status(404).json({ message: "Không tìm thấy khu vực để cập nhật" });
        }

        // Tiến hành cập nhật
        region.region_name = region_name.trim();
        await region.save();
        res.status(200).json(region);
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi khi cập nhật khu vực", error: error.message });
    }
};
// Xóa
export const deleteRegion = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        
        const region = await Region.findByPk(id);
        if (!region) {
            return res.status(404).json({ message: "Không tìm thấy khu vực để xóa" });
        }

        await region.destroy();
        res.status(200).json({ message: "Xóa khu vực thành công" });
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi khi xóa khu vực", error: error.message });
    }
};