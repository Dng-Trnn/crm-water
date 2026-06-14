
const locationStore = new Map(); // Lưu { ktvId: { lat, lng, timestamp } }

export const updateLiveLocation = (ktvId: number, lat: number, lng: number) => {
    locationStore.set(ktvId, { lat, lng, timestamp: Date.now() });
    console.log("Đã cập nhật vào Cache cho KTV:", ktvId);
};

export const getLiveLocation = (ktvId: number) => {
    const data = locationStore.get(ktvId);
    // Nếu quá 5 phút không cập nhật, coi như mất kết nối (return null)
    if (data && Date.now() - data.timestamp < 300000) {
        return data;
    }
    return null;
};