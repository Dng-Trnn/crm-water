import { Router } from 'express';
import { 
    getAllCustomers, 
    searchCustomers, 
    getCustomerDetailWithDevices,
    createInstallation 
} from '../controllers/customer.controller';
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// Lấy danh sách (GET /api/customers)
router.get('/', verifyToken(['admin', 'dispatcher', 'technician']), getAllCustomers);

// Tìm kiếm (GET /api/customers/search)
router.get('/search', verifyToken(['admin', 'dispatcher', 'technician']), searchCustomers);

// Tạo mới (POST /api/customers) -> ĐÂY LÀ DÒNG FIX LỖI CANNOT POST
router.post('/', verifyToken(['admin', 'dispatcher']), createInstallation);

// Xem chi tiết (GET /api/customers/:id) -> Nên để ở dưới cùng để tránh bị trùng với /search
router.get('/:id', verifyToken(['admin', 'dispatcher', 'technician']), getCustomerDetailWithDevices);

export default router;