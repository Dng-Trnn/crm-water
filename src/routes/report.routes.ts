import { Router } from 'express';
import {getStats} from '../controllers/dashboard.controller';
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// Endpoint lấy dữ liệu cho Dashboard
// Yêu cầu token để đảm bảo chỉ Admin/Manager mới xem được
router.get('/dashboard-stats',  verifyToken(['admin']), getStats);

export default router;