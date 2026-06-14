import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

// Đọc thông tin từ file .env
dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'crm', // Tên database bạn tạo ở Bước 1
  process.env.DB_USER || 'root',          // Thường là root
  process.env.DB_PASS || '',              // Mật khẩu MySQL của bạn
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: 'mysql',
    logging: false, // Tắt log SQL để màn hình terminal gọn sạch

    timezone: '+07:00', 
    // Dòng này giúp Sequelize hiểu cách xử lý ngày tháng theo múi giờ bạn đã chọn
    dialectOptions: {
      useUTC: false, // Không dùng UTC
      dateStrings: true,
      typeCast: true
    }
  }
);

export default sequelize;