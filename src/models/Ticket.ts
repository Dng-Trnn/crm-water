import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { Customer } from './Customer';

export class Ticket extends Model {
  public id!: number;
  public ticket_code!: string;
  public customer_id!: number;
  public customer_device_id!: number;
  public issue_summary!: string;
  public description!: string;
  public appointment_time!: Date;
  public parent_ticket_id!: number | null;
  public is_repeat_flag!: number;
  public is_unlocked!: number;
  public priority!: 'Thường' | 'Gấp' | 'Cực gấp';
  public assigned_to!: number | null;
  public created_by!: number;
  public service_amount!: number;
  public actual_salary!: number;
  public otp_verify!: string | null;
  public readonly created_at!: Date;
  public viewed_at!: Date | null;
  public contacted_at!: Date; 
  public overdue_reason!: string;
  public completed_at!: Date | null;
  public status!: 'Chờ điều phối' | 'Đang xử lý' | 'Ca lặp' | 'Chờ cấp đồ' | 'Chờ trả đồ' | 'Hoàn thành' | 'Hủy' | 'Ca khó' | 'Khách hẹn lại'; // Thêm status mới
  public arrival_time!: Date | null;       
  public pause_at!: Date | null;          
  public is_emergency!: number;           
  public reassigned_from_id!: number | null; // Lưu ID thợ cũ để đối soát
  public readonly customer?: Customer;
  public is_sla_violated!: boolean;      
  public violation_score!: number;
  public complaint_type!: 'Chủ quan' | 'Khách quan' | 'None' | null;
  public penalty_level!: 'Nhẹ' | 'Nặng' | 'None' | null;
}

Ticket.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    ticket_code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    customer_id: { type: DataTypes.INTEGER, allowNull: false },
    customer_device_id: { type: DataTypes.INTEGER, allowNull: false },
    issue_summary: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    appointment_time: { type: DataTypes.DATE, allowNull: true },
    parent_ticket_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tickets', key: 'id' }
    },
    is_repeat_flag: { type: DataTypes.TINYINT, defaultValue: 0 },
    is_unlocked: { type: DataTypes.TINYINT, defaultValue: 0 },
    status: {
      // Thêm 'Ca khó' và 'Khách hẹn lại' vào ENUM
      type: DataTypes.ENUM('Chờ điều phối', 'Đang xử lý', 'Ca lặp', 'Chờ cấp đồ', 'Chờ trả đồ', 'Hoàn thành', 'Hủy', 'Ca khó', 'Khách hẹn lại'),
      defaultValue: 'Chờ điều phối',
    },
    arrival_time: { type: DataTypes.DATE, allowNull: true },
    pause_at: { type: DataTypes.DATE, allowNull: true },
    is_emergency: { type: DataTypes.TINYINT, defaultValue: 0 },
    reassigned_from_id: { type: DataTypes.INTEGER, allowNull: true },
    priority: { type: DataTypes.ENUM('Thường', 'Gấp', 'Cực gấp'), defaultValue: 'Thường' },
    assigned_to: { type: DataTypes.INTEGER, allowNull: true },
    created_by: { type: DataTypes.INTEGER, allowNull: false },
    service_amount: { 
      type: DataTypes.DECIMAL(15, 2), 
      defaultValue: 0,
      get() { // Getter để lấy số thực
        const value = this.getDataValue('service_amount');
        return value === null ? null : parseFloat(value);
      }
    },
    actual_salary: { 
      type: DataTypes.DECIMAL(15, 2), 
      defaultValue: 0,
      get() {
        const value = this.getDataValue('actual_salary');
        return value === null ? null : parseFloat(value);
      }
      
    },
    is_sla_violated: { 
      type: DataTypes.BOOLEAN, 
      defaultValue: false,
      allowNull: false 
    },
    violation_score: { 
      type: DataTypes.INTEGER, 
      defaultValue: 0,
      allowNull: false 
    },
    otp_verify: { type: DataTypes.STRING(6), allowNull: true },
    viewed_at: { type: DataTypes.DATE, allowNull: true },
    completed_at: { type: DataTypes.DATE, allowNull: true },
    contacted_at: { type: DataTypes.DATE, allowNull: true },
    overdue_reason: { type: DataTypes.TEXT, allowNull: true},
    complaint_type: {
      type: DataTypes.ENUM('Chủ quan', 'Khách quan', 'None'),
      defaultValue: 'None',
      allowNull: true
    },
    penalty_level: {
      type: DataTypes.ENUM('Nhẹ', 'Nặng', 'None'),
      defaultValue: 'None',
      allowNull: true
    },
  },
  {
    sequelize,
    modelName: 'ticket', // Thêm cái này cho chuẩn Sequelize
    tableName: 'tickets',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true // Để nó tự hiểu và map với các cột có gạch dưới
  }
);

