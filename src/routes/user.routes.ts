import { Router } from 'express';
import { 
    getAllUsers, createUser, updateUser
} from '../controllers/user.controller';
import { verifyToken } from '../middleware/auth.middleware';
const router = Router();

// --- API Quản lý nhân sự (Cần quyền Admin) ---

// Lấy danh sách tất cả nhân viên (kèm tìm kiếm/lọc nếu cần)
router.get('/', verifyToken(['admin']), getAllUsers);

// Thêm mới một nhân viên
router.post('/', verifyToken(['admin']), createUser);

// Cập nhật thông tin hành chính nhân viên
router.put('/:id', verifyToken(['admin']), updateUser);




export default router;