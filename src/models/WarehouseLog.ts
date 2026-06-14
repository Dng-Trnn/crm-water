import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class WarehouseLog extends Model {
  public id!: number;
  public part_id!: number;
  public type!: 'Nhập kho' | 'Xuất kho KTV' | 'KTV trả đồ';
  public quantity!: number;
  public ticket_id?: number;
  public created_by!: number;
}

WarehouseLog.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  part_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { 
    type: DataTypes.ENUM('Nhập kho', 'Xuất kho KTV', 'KTV trả đồ'), 
    allowNull: false 
  },
  quantity: { type: DataTypes.INTEGER, allowNull: false },
  ticket_id: { type: DataTypes.INTEGER, allowNull: true },
  created_by: { type: DataTypes.INTEGER, allowNull: false }
}, { 
  sequelize, 
  tableName: 'warehouse_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});