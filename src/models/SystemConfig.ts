import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class SystemConfig extends Model {
  public id!: number;
  public key!: string;
  public value!: string;
  public description!: string;
  public readonly updated_at!: Date;
}

SystemConfig.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    key: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    value: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.STRING(255), allowNull: true },
    updated_at: { 
        type: DataTypes.DATE, 
        defaultValue: DataTypes.NOW 
    }
  },
  {
    sequelize,
    modelName: 'SystemConfig',
    tableName: 'SystemConfigs',
    timestamps: false, 
    underscored: true
  }
);