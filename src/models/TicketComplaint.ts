import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class TicketComplaint extends Model {
  public id!: number;
  public ticket_id!: number;
  public created_by!: number;
  public reason!: string;
  public status!: 'Pending' | 'Approved' | 'Rejected';
  public admin_note?: string;
  public complaint_type!: 'Chủ quan' | 'Khách quan' | 'None' | null;
}

TicketComplaint.init({
    id: { 
    type: DataTypes.INTEGER, 
    autoIncrement: true, 
    primaryKey: true 
  },
  ticket_id: { type: DataTypes.INTEGER, allowNull: false },
  created_by: { type: DataTypes.INTEGER, allowNull: false },
  reason: { type: DataTypes.TEXT, allowNull: false },
  status: { 
    type: DataTypes.ENUM('Pending', 'Approved', 'Rejected'), 
    defaultValue: 'Pending' 
  },
  admin_note: { type: DataTypes.TEXT },
  complaint_type: {
      type: DataTypes.ENUM('Chủ quan', 'Khách quan', 'None'),
      defaultValue: 'None',
      allowNull: true
    },
}, {
  sequelize,
  tableName: 'ticket_complaints',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

