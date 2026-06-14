import { Router } from 'express';
import { 
    getAllDevices,
    getDeviceById, // 1. Thêm import này
    createDevice,
    updateDevice,
    deleteDevice,
    searchDevices
} from '../controllers/device.controller';
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// --- QUYỀN XEM ---
router.get('/search', verifyToken(['admin', 'dispatcher', 'technician']), searchDevices);
router.get('/', verifyToken(['admin', 'dispatcher', 'technician']), getAllDevices);

// 2. THÊM DÒNG NÀY: Lấy chi tiết 1 máy để đổ vào form Edit
router.get('/:id', verifyToken(['admin', 'dispatcher', 'technician']), getDeviceById);


// --- QUYỀN QUẢN TRỊ ---
router.post('/', verifyToken(['admin']), createDevice);
router.put('/:id', verifyToken(['admin']), updateDevice);
router.delete('/:id', verifyToken(['admin']), deleteDevice);

export default router;