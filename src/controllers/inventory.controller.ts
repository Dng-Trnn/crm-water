import { Request, Response } from 'express';
import { TechnicianInventory } from '../models/TechnicianInventory';
import { WarehouseStock } from '../models/WarehouseStock';
import { Op } from 'sequelize';
// API xem kho linh kiện KTV
export const getMyInventory = async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;
        if (!user || !user.id) {
            return res.status(401).json({ message: "Không tìm thấy thông tin xác thực." });
        }
        
        const myParts = await TechnicianInventory.findAll({
            where: { 
                technician_id: user.id,
                quantity: { [Op.gt]: 0 } 
            },
            include: [{
                model: WarehouseStock,
                as: 'part_info', 
                attributes: ['part_name', 'selling_price', 'warranty_months']
            }]
        });

        return res.status(200).json(myParts);
    } catch (error: any) {
        console.error("Lỗi lấy kho KTV:", error);
        return res.status(500).json({ message: "Lỗi hệ thống: " + error.message });
    }
};