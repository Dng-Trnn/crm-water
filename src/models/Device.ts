import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class Device extends Model {
    public id!: number;
    public device_name!: string;
    public model?: string;
    public warranty_months!: number;
    public image_url?: string; // Thêm cột này
    public readonly created_at!: Date; // Thêm cột này
}

Device.init({
    id: { 
        type: DataTypes.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
    },
    device_name: { 
        type: DataTypes.STRING(255), 
        allowNull: false 
    },
    model: { 
        type: DataTypes.STRING(100) 
    },
    warranty_months: { 
        type: DataTypes.INTEGER, 
        defaultValue: 12 
    },
    image_url: { 
        type: DataTypes.STRING(255) 
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW // SQL tự điền khi tạo mới
    }
}, { 
    sequelize, 
    modelName: 'device', 
    tableName: 'devices', 
    underscored: true,
    timestamps: false // Tắt vì Dũng không dùng updated_at
});