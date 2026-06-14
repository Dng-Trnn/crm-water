import { SystemConfig, WarehouseStock } from '../models';

export const calculateFeeService = async (
    installationDate: Date,
    deviceExpiryDate: Date,
    partId: number,
    partQty: number
) => {
    // 1. Phí dịch vụ mặc định
    const config = await SystemConfig.findOne({ where: { key: 'service_fee_default' } });
    const baseServiceFee = config ? parseFloat(config.value) : 100000;

    // 2. Lấy thông tin linh kiện
    const part = await WarehouseStock.findByPk(partId);
    if (!part) throw new Error("Không tìm thấy linh kiện");

    const today = new Date();
    
    // 3. XÁC ĐỊNH TRẠNG THÁI BẢO HÀNH
    const isDeviceUnderWarranty = new Date(deviceExpiryDate) > today;
    
    // Bảo hành linh kiện thường tính từ ngày thay thế (tức là từ hôm nay)
    // Nếu bạn muốn bảo hành theo ngày lắp máy, hãy dùng installationDate như code cũ
    const partExpiryDate = new Date(); 
    partExpiryDate.setMonth(partExpiryDate.getMonth() + (part.warranty_months || 0));
    const isPartUnderWarranty = partExpiryDate > today;

    let service_fee = 0;
    let parts_fee = 0;

    // LOGIC TÍNH PHÍ MỚI:
    // - Phí dịch vụ: Nếu máy hết bảo hành -> Thu phí.
    // - Phí linh kiện: Nếu linh kiện hết bảo hành -> Thu phí.
    
    if (!isDeviceUnderWarranty) {
        service_fee = baseServiceFee;
    }

    if (!isPartUnderWarranty) {
        parts_fee = Number(part.selling_price) * partQty;
    }

    return { 
        service_fee, 
        parts_fee, 
        total: service_fee + parts_fee 
    };
};
export const calculateServiceFee = async (deviceExpiryDate: Date) => {
    const isDeviceUnderWarranty = new Date(deviceExpiryDate) > new Date();
    
    if (!isDeviceUnderWarranty) {
        const config = await SystemConfig.findOne({ where: { key: 'service_fee_default' } });
        return config ? parseFloat(config.value) : 100000;
    }
    return 0; // Còn bảo hành thì miễn phí công thợ
};
export const calculatePartFee = async (partId: number, partQty: number, warrantyMonths: number) => {
    const part = await WarehouseStock.findByPk(partId);
    if (!part) throw new Error("Không tìm thấy linh kiện");

    // Bảo hành linh kiện tính từ lúc thay thế
    const partExpiryDate = new Date();
    partExpiryDate.setMonth(partExpiryDate.getMonth() + (warrantyMonths || 0));
    
    const isPartUnderWarranty = partExpiryDate > new Date();
    
    return isPartUnderWarranty ? 0 : Number(part.selling_price) * partQty;
};