import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class Notification extends Model {
    public id!: number;
    public user_id!: number;      // ID của KTV nhận thông báo
    public message!: string;      // Nội dung thông báo
    public type!: 'success' | 'error'; // Loại thông báo (để hiện màu icon)
    public is_read!: boolean;     // Trạng thái đã đọc hay chưa
    public readonly created_at!: Date;
}

Notification.init({
    id: { 
        type: DataTypes.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
    },
    user_id: { 
        type: DataTypes.INTEGER, 
        allowNull: false // Bắt buộc phải có người nhận
    },
    message: { 
        type: DataTypes.TEXT, // Dùng TEXT để chứa được thông báo dài
        allowNull: false 
    },
    type: { 
    type: DataTypes.STRING(50), // Đổi thành 50 cho khớp với DB của bạn
    defaultValue: 'success',
    field: 'type' // Ép buộc Sequelize dùng chính xác tên cột 'type' trong DB
},
    is_read: { 
        type: DataTypes.BOOLEAN, 
        defaultValue: false 
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, { 
    sequelize, 
    modelName: 'notification', 
    tableName: 'notifications', 
    underscored: true,
    timestamps: false 
});