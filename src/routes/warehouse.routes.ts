import { Router } from 'express';
import { 
    requestParts, 
    confirmWarehouseIssue, 
    confirmReturnParts, 
    transferStockRequest, 
    getStockByTicket, 
    getPendingRequisitions, 
    getWarehouseStock, 
    approveAndIssueRequisition,
    addNewStock, 
    updateStockQuantity, 
    getWarehouseHistory, 
    getAllParts
} from '../controllers/warehouse.controller';
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

// --- QUYỀN XEM & YÊU CẦU (KTV, Điều phối, Thủ kho, Admin) ---
router.post('/request', verifyToken(['technician']), requestParts); // Bước 4
router.post('/confirm',verifyToken(['admin', 'warehouse']), confirmWarehouseIssue); // Bước 5
router.post('/confirm-return', verifyToken(['admin', 'warehouse_staff']), confirmReturnParts);
router.get('/parts', verifyToken(['admin']),  getAllParts);
// --- Nhóm cho Kỹ thuật viên (Technician) ---
router.post('/parts/request', verifyToken(['technician']), requestParts);

// --- Nhóm cho Thủ kho (Warehouse) ---
// Duyệt xuất kho
router.post('/issue', verifyToken(['admin', 'warehouse']), confirmWarehouseIssue);
// Nhập lại đồ từ KTV
router.post('/return', verifyToken(['admin', 'warehouse']), confirmReturnParts);
// Tạo lệnh điều chuyển vùng
router.post('/transfer', verifyToken(['admin', 'warehouse']), transferStockRequest);

router.post('/stock-by-ticket', verifyToken(['technician', 'warehouse']), getStockByTicket);

// Chỉ cho phép role 'warehouse' truy cập
router.get('/pending-requisitions', verifyToken(['warehouse']), getPendingRequisitions);

router.get('/stock', verifyToken(['warehouse']), getWarehouseStock);

router.post('/approve-and-issue',verifyToken(['warehouse']), approveAndIssueRequisition);

router.post('/stock/add', verifyToken(['warehouse']), addNewStock);

router.put('/stock/update', verifyToken(['warehouse']), updateStockQuantity);

router.get('/history', verifyToken(['warehouse']), getWarehouseHistory);


export default router;