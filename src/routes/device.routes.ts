import { Router } from 'express';
import { 
    getAllDevices,
    createDevice,
    updateDevice,
    deleteDevice,
    searchDevices
} from '../controllers/device.controller';
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// --- QUYỀN XEM ---
router.get('/search', verifyToken(['admin']), searchDevices);
router.get('/', verifyToken(['admin']), getAllDevices);

// --- QUYỀN QUẢN TRỊ ---
router.post('/', verifyToken(['admin']), createDevice);
router.put('/:id', verifyToken(['admin']), updateDevice);
router.delete('/:id', verifyToken(['admin']), deleteDevice);

export default router;