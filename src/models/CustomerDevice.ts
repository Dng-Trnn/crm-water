import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class CustomerDevice extends Model {
    public id!: number;
    public customer_id!: number;
    public device_id!: number;
    public serial_number?: string;
    public installation_date!: string;
    public expiry_date!: string;
    public status!: string;
}

CustomerDevice.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    customer_id: { type: DataTypes.INTEGER, allowNull: false },
    device_id: { type: DataTypes.INTEGER, allowNull: false },
    serial_number: { type: DataTypes.STRING(100) },
    installation_date: { type: DataTypes.DATEONLY },
    expiry_date: { type: DataTypes.DATEONLY },
    status: {
    type: DataTypes.ENUM('active', 'expired', 'broken'),
    get() {
        const expiry = new Date(this.getDataValue('expiry_date'));
        if (new Date() > expiry && this.getDataValue('status') !== 'broken') {
            return 'expired';
        }
        return this.getDataValue('status');
    }
}
}, { 
    sequelize, 
    modelName: 'customer_device', 
    tableName: 'customer_devices', 
    underscored: true, 
    timestamps: false 
});