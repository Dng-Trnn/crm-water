import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class StockTransfer extends Model {
    public id!: number;
    public part_id!: number;
    public quantity!: number;
    public from_region_id!: number;
    public to_region_id!: number;
    public status!: string;
    public created_by!: number; // Đừng quên cột này trong Model nếu trong DB có
    public readonly created_at!: Date;
    public readonly updated_at!: Date;
}

StockTransfer.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    part_id: { type: DataTypes.INTEGER, allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    from_region_id: { type: DataTypes.INTEGER, allowNull: false },
    to_region_id: { type: DataTypes.INTEGER, allowNull: false },
    status: { 
        type: DataTypes.ENUM('Đang xử lý', 'Đang vận chuyển', 'Hoàn tất', 'Hủy'), 
        defaultValue: 'Đang xử lý' 
    },
    created_by: { type: DataTypes.INTEGER, allowNull: false }
}, { 
    sequelize, 
    modelName: 'stock_transfer',
    tableName: 'stock_transfers', // Quan trọng: Khớp với tên bảng trong DB
    timestamps: true,             // Bật tính năng tự quản lý thời gian
    createdAt: 'created_at',      // Map với cột trong DB
    updatedAt: 'updated_at'       // Map với cột trong DB
});