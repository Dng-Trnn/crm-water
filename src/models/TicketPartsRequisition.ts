import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class TicketPartsRequisition extends Model {
  public id!: number;
  public ticket_id!: number;
  public part_id!: number;
  public part_name!: string;
  public quantity_requested!: number;
  public quantity_used!: number;
  public quantity_returned!: number;
  public is_returned_confirmed!: boolean;
  public status!: 'Chờ duyệt' | 'Đã duyệt' | 'Đã nhận' | 'Từ chối';
  public invoice_amount!: number;
  public invoice_image_url!: string;
  public reimbursement_status!: 'Chưa hoàn' | 'Đã hoàn';
  public readonly created_at!: Date;
  public region_id!: number; 

}

TicketPartsRequisition.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  ticket_id: { type: DataTypes.INTEGER, allowNull: false },
  part_id: { type: DataTypes.INTEGER, allowNull: true },
  part_name: { type: DataTypes.STRING(100), allowNull: false },
  quantity_requested: { type: DataTypes.INTEGER, defaultValue: 0 },
  quantity_used: { type: DataTypes.INTEGER, defaultValue: 0 },
  quantity_returned: { type: DataTypes.INTEGER, defaultValue: 0 },
  is_returned_confirmed: { type: DataTypes.BOOLEAN, defaultValue: false },
  region_id: { type: DataTypes.INTEGER, allowNull: false },
  // Bổ sung các cột quan trọng theo cấu trúc DB của bạn
  status: { 
    type: DataTypes.ENUM('Chờ duyệt', 'Đã duyệt', 'Đã nhận', 'Từ chối'), 
    defaultValue: 'Chờ duyệt' 
  },
  invoice_amount: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
  invoice_image_url: { type: DataTypes.STRING(255), allowNull: true },
  reimbursement_status: { 
    type: DataTypes.ENUM('Chưa hoàn', 'Đã hoàn'), 
    defaultValue: 'Chưa hoàn' 
  },
 
    
  
}, { 
  sequelize, 
  tableName: 'ticket_parts_requisition',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false // Chỉ dùng created_at theo yêu cầu của bạn
});