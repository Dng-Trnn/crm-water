import { Ticket } from '../models/Ticket';
import { Op } from 'sequelize';

// 1. Tính khoảng cách giữa 2 tọa độ (m)
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

// 2. Sinh mã Ticket SV-YYYYMMDD-XXX
export const generateTicketCode = async () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `SV-${today}-`;
    const lastTicket = await Ticket.findOne({
        where: { ticket_code: { [Op.like]: `${prefix}%` } },
        order: [['ticket_code', 'DESC']],
    });
    let nextNum = 1;
    if (lastTicket) {
        nextNum = parseInt(lastTicket.ticket_code.split('-')[2]) + 1;
    }
    return `${prefix}${nextNum.toString().padStart(3, '0')}`;
};

// 3. Lấy vị trí địa lý từ IP (dùng Node 18+ built-in fetch, không cần axios)
export const getLocationByIp = async (
    clientIp: string
): Promise<{ lat: number; lng: number; city: string } | null> => {
    try {
        // Kiểm tra xem có phải đang chạy test ở môi trường Local/máy cá nhân không
        const isLocal =
            clientIp === '::1' ||
            clientIp === '127.0.0.1' ||
            clientIp.startsWith('::ffff:127.') ||
            clientIp.startsWith('192.168.') ||  // Mạng LAN Wifi nội bộ
            clientIp.startsWith('10.');

        // CODE TRÊN MÁY: Trả về luôn tọa độ Hà Nội để chụp ảnh chuẩn 100%
        if (isLocal) {
            return {
                lat: 21.0285,
                lng: 105.8542,
                city: 'Hà Nội'
            };
        }

        // --- LUỒNG CHẠY THẬT KHI DEPLOY (PRODUCTION) ---
        // Khi chạy thật, dùng IP thực tế của khách hàng để gửi lên API quốc tế
        const res = await fetch(
            `http://ip-api.com/json/${clientIp}?fields=status,lat,lon,city`,
            { signal: AbortSignal.timeout(5000) }
        );
        const data = await res.json() as any;

        if (data.status === 'success') {
            // Mẹo phòng hờ: Nếu API quốc tế đoán nhầm IP Việt Nam thành HCM, bạn có thể bọc logic xử lý tại đây
            return { lat: data.lat, lng: data.lon, city: data.city };
        }
        return null;
    } catch (error) {
        console.error("Lỗi định vị IP:", error);
        return null;
    }
};