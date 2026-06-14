import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class TechnicianInventory extends Model {
  public id!: number;
  public technician_id!: number;
  public part_id!: number;
  public quantity!: number;
}


  TechnicianInventory.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    technician_id: { type: DataTypes.INTEGER, allowNull: false },
    part_id: { type: DataTypes.INTEGER, allowNull: false },
    quantity: { type: DataTypes.INTEGER, defaultValue: 0 }
  }, {
    sequelize,
    modelName: 'TechnicianInventory',
    tableName: 'technician_inventory',
    timestamps: false
  });
