import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class Region extends Model {
  public id!: number;
  public region_name!: string;
}

Region.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    region_name: { type: DataTypes.STRING(100), allowNull: false }
  },
  {
    sequelize,
    modelName: 'Region',
    tableName: 'regions',
    timestamps: false,
    underscored: true
  }
);