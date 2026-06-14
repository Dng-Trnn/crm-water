import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class WarehouseStock extends Model {
  public id!: number;
  public part_name!: string;
  public quantity_in_stock!: number;
  public price!: number;
  public selling_price!: number;
  public region_id!: number; 
  public warranty_months!: number;
}

WarehouseStock.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    part_name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    quantity_in_stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    price: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    selling_price: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    warranty_months: { type: DataTypes.INTEGER, defaultValue: 0 },
    region_id: { type: DataTypes.INTEGER, allowNull: false }
  },
  {
    sequelize,
    tableName: 'warehouse_stock',
    timestamps: false, 
  }
);

export default WarehouseStock;