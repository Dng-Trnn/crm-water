import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class Customer extends Model {
    public id!: number;
    public full_name!: string;
    public email!: string; // Quan trọng để gửi mã xác thực OTP
    public phone!: string;
    public phone_2?: string;
    public phone_3?: string;
    public address!: string;
    public lat_location?: number;
    public lng_location?: number;
    public readonly created_at!: Date;
}

Customer.init({
    id: { 
        type: DataTypes.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
    },
    full_name: { 
        type: DataTypes.STRING(100), 
        allowNull: false 
    },
    email: { 
        type: DataTypes.STRING(100), 
        allowNull: false,
        validate: { isEmail: true } // Kiểm tra định dạng email khi nhập
    },
    phone: { 
        type: DataTypes.STRING(15), 
        unique: true, 
        allowNull: false 
    },
    phone_2: { 
        type: DataTypes.STRING(15),
        allowNull: true 
    },
    phone_3: { 
        type: DataTypes.STRING(15),
        allowNull: true 
    },
    address: { 
        type: DataTypes.TEXT, 
        allowNull: false 
    },
    lat_location: { 
        type: DataTypes.DECIMAL(10, 8),
        allowNull: true,
        get() { // Getter để Sequelize trả về số thực (number) thay vì chuỗi (string)
            const value = this.getDataValue('lat_location');
            return value === null ? null : parseFloat(value);
        }
    },
    lng_location: { 
        type: DataTypes.DECIMAL(11, 8),
        allowNull: true,
        get() {
            const value = this.getDataValue('lng_location');
            return value === null ? null : parseFloat(value);
        }
    }
}, { 
    sequelize, 
    modelName: 'customer',
    tableName: 'customers',
    timestamps: true,   
    updatedAt: false,    
    createdAt: 'created_at', 
    underscored: true   
});