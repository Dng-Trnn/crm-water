import { SystemConfig } from '../models'; // Import model bạn đã tạo

export const getSlaLimit = async (key: string): Promise<number> => {
    try {
        const config = await SystemConfig.findOne({ where: { key } });
        // Nếu không tìm thấy trong DB, trả về giá trị mặc định là 60
        return config ? parseInt(config.value, 10) : 60;
    } catch {
        return 60;
    }
};