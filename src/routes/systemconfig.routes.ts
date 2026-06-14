import { Router } from 'express';
import { getAllConfigs, updateConfig } from '../controllers/systemconfig.controller'; 
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// Lấy tất cả cấu hình
router.get('/',verifyToken(['admin','technician']), getAllConfigs);

// Cập nhật một cấu hình cụ thể
router.put('/:key',verifyToken(['admin']), updateConfig);

export default router;