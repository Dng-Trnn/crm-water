process.env.TZ = 'Asia/Ho_Chi_Minh';
import express from 'express';
import http from 'http'; // 1. Thêm import http
import { Server } from 'socket.io'; // 2. Thêm import Socket.io
import cors from 'cors';
import sequelize from './config/database';
import authRoutes from './routes/auth.routes';
import customerRoutes from './routes/customer.routes';
import deviceRoutes from './routes/device.routes';
import ticketRoutes from './routes/ticket.routes';
import utilsRouter from './routes/utils.router';
import warehouseRouter from './routes/warehouse.routes';
import systemConfigRoutes from './routes/systemconfig.routes';
import notificationRoutes from './routes/notificationRoutes';
import userRoutes from './routes/user.routes';
import inventoryRoutes from './routes/inventory.routes';
import regionRoutes from './routes/regionRoutes';
import reportRoutes from './routes/report.routes';
const app = express();
const server = http.createServer(app); // 3. Tạo server từ app
const io = new Server(server, { cors: { origin: "*" } }); // 4. Khởi tạo Socket.io

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 5. Gắn io vào request để controller dùng được
app.use((req, res, next) => {
    (req as any).io = io;
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/warehouse', warehouseRouter);
app.use('/api/configs', systemConfigRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users',userRoutes);
app.use('/api/utils', utilsRouter);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/regions', regionRoutes);
app.use('/api/reports', reportRoutes);
// 6. Xử lý Socket Connection
io.on('connection', (socket) => {
    socket.on('join', (room) => {
        socket.join(room);
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ MySQL Connected: Đã kết nối Database thành công!');
        
        // 7. Dùng server.listen thay vì app.listen
        server.listen(PORT, () => {
            console.log(`🚀 Server is running on: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('❌ Lỗi kết nối Database:', error);
    }
};

startServer();