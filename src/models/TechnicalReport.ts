import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class TechnicalReport extends Model {
  public id!: number;
  public ticket_id!: number;
  public tds_in!: number;
  public tds_out!: number;
  public error_cause!: string;
  public handling_detail!: string;
  public image_original_status!: string; 
  public image_damage_location!: string;
  public image_report_final!: string;
  public readonly created_at!: Date; 
  public used_parts_json!: any;
  public service_fee!: number;
  public total_parts_fee!: number;
}

TechnicalReport.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    ticket_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tds_in: { type: DataTypes.INTEGER, allowNull: true },
    tds_out: { type: DataTypes.INTEGER, allowNull: true },
    error_cause: { type: DataTypes.TEXT, allowNull: true },
    handling_detail: { type: DataTypes.TEXT, allowNull: true },
    image_original_status: { type: DataTypes.TEXT, allowNull: true },
    image_damage_location: { type: DataTypes.TEXT, allowNull: true },
    image_report_final: { type: DataTypes.TEXT, allowNull: true },
    service_fee: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    total_parts_fee: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
     used_parts_json: { type: DataTypes.JSON, allowNull: true },
    // THÊM ĐOẠN NÀY ĐỂ ĐỒNG BỘ VỚI DB
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'ticket_technical_reports',
    timestamps: true, // Sequelize sẽ tự quản lý created_at
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default TechnicalReport;