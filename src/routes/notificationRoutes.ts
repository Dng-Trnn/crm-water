import { Router } from 'express';
import { getNotifications } from '../controllers/notification.controller';
import { verifyToken } from '../middleware/auth.middleware';
const router = Router();

// Định nghĩa endpoint để KTV lấy thông báo của mình
router.get('/', verifyToken(['technician']), getNotifications);

export default router;