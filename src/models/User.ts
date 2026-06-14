import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class User extends Model {
  public id!: number;
  public username!: string;
  public password!: string;
  public full_name!: string;
  public address!: string | null;
  public role!: 'admin' | 'dispatcher' | 'technician' | 'warehouse';
  public phone!: string;
  public last_lat!: number | null;
  public last_lng!: number | null;
  public last_location_update!: Date | null;
  public email!: string | null;
  public current_load!: number;
  public max_load!: number;
  public is_active!: number;
  public readonly created_at!: Date;
  public region_id!: number; 
}

User.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false },
    full_name: { type: DataTypes.STRING(100), allowNull: false },
    address: { type: DataTypes.STRING(255), allowNull: true },
    role: { type: DataTypes.ENUM('admin', 'dispatcher', 'technician', 'warehouse'), allowNull: false },
    phone: { type: DataTypes.STRING(15), allowNull: true },
    last_lat: { type: DataTypes.DECIMAL(10, 8), allowNull: true },
    last_lng: { type: DataTypes.DECIMAL(11, 8), allowNull: true },
    last_location_update: { type: DataTypes.DATE, allowNull: true },
    email: { type: DataTypes.STRING(100), allowNull: true },
    max_load: { type: DataTypes.INTEGER, defaultValue: 5 },
    current_load: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.TINYINT, defaultValue: 1 },
    region_id: { type: DataTypes.INTEGER, allowNull: false }
  },
  {
    sequelize,
    tableName: 'users',
    modelName: 'User', 
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true 
  }
);

