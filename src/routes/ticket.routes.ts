import { Router } from 'express';
import { 
    getTicketInitData, 
    createTicket, 
    getTicketDetail, 
    getMyJobs, 
    submitTechnicalReport,
    acceptTicket,    
    setAppointment,   
    sendCompletionOTP, 
    checkIn,           
    markCalled, 
    calculateFeeController,
    requestReopenTicket, 
    approveReopenTicket,
    getMaterialHistory,
    getComplaints, cskhRequestComplaint, searchTicketsByPhone, getTickets, rejectComplaint
} from '../controllers/ticket.controller'; 
import { verifyToken } from '../middleware/auth.middleware';

const router = Router();

//  DÀNH CHO ADMIN / ĐIỀU PHỐI (Dispatcher) 

// 1. Nhập SĐT để lấy data khách + Gợi ý KTV gần nhất (SLA Tool)
router.get('/init-data', verifyToken(['admin', 'dispatcher']), getTicketInitData);

// 2. Tạo sự vụ mới
router.post('/create', verifyToken(['admin', 'dispatcher']), createTicket);

// 3. Xem danh sách tất cả sự vụ (Lọc, giám sát)
router.get('/detail/:id', verifyToken(['admin', 'dispatcher']), getTicketDetail);

router.get('/', verifyToken(['admin', 'dispatcher']), getTickets);
// ==========================================
// --- DÀNH CHO KỸ THUẬT VIÊN (Technician) ---
// ==========================================

// 1. Lấy danh sách việc được giao (Job List)
router.get('/my-jobs', verifyToken(['technician']), getMyJobs);

// 2. Tiếp nhận ca (Xác nhận đã xem - Chốt mốc Viewed)
router.post('/accept', verifyToken(['technician']), acceptTicket);

// 3. Hẹn lịch khách hàng (Ghi nhận mốc Contacted)
router.post('/set-appointment', verifyToken(['technician']), setAppointment);

// 4. Check-in tại nhà khách 
router.post('/check-in', verifyToken(['technician']), checkIn);


// 6. Gửi OTP hoàn thành cho khách qua Email
router.post('/send-otp', verifyToken(['technician']), sendCompletionOTP);

// 7. Nhập mã OTP + Chỉ số TDS để kết thúc ca
router.post('/submit-report', verifyToken(['technician']), submitTechnicalReport);

// ghi nhận cuộc gọi
router.post('/mark-called', verifyToken(['technician']), markCalled);

router.post('/calculate-fee', verifyToken(['technician']), calculateFeeController);

// Endpoint cho KTV/CSKH gửi yêu cầu
router.post('/request-reopen', verifyToken(['admin', 'dispatcher', 'technician']), requestReopenTicket);

// Endpoint cho Admin phê duyệt (Hiển thị ở danh sách khiếu nại
router.patch('/approve-reopen/:id', verifyToken(['admin']), approveReopenTicket);

router.get('/complaints', verifyToken(['admin', 'dispatcher']), getComplaints);

router.post('/create-complaint', verifyToken(['dispatcher', 'admin']), cskhRequestComplaint);

router.get('/search-by-phone/:phone', verifyToken(['admin', 'dispatcher']), searchTicketsByPhone);

router.patch('/complaints/:id/reject',verifyToken(['admin']), rejectComplaint);

router.get('/material-history/:technicianId',verifyToken(['technician']), getMaterialHistory);
export default router;