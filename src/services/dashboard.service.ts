import { Ticket } from '../models/Ticket';
import { User } from '../models/User';
import { TicketComplaint } from '../models';
import { Region } from '../models';
import { Op, fn, col, Sequelize } from 'sequelize';

export const getDashboardStats = async (startDate: string, endDate: string, technicianId?: string) => {
  // 1. Thống kê số ca tổng, ca lặp, ca hoàn thành

  const stats = await Ticket.findAll({
  attributes: [
    [fn('DATE', col('created_at')), 'date'], // Thống kê theo ngày tạo để lấy tổng quan tháng
    [fn('COUNT', col('id')), 'total_tickets'], // Tổng số ca đã tạo
    
    // Đếm tất cả ca lặp (is_repeat_flag = 1)
    [fn('SUM', Sequelize.literal('CASE WHEN is_repeat_flag = 1 THEN 1 ELSE 0 END')), 'repeat_tickets'],
    
    // Đếm tất cả ca đã hoàn thành (status = 'Hoàn thành')
    [fn('SUM', Sequelize.literal("CASE WHEN status = 'Hoàn thành' THEN 1 ELSE 0 END")), 'completed_tickets']
  ],
  where: {
    created_at: { [Op.between]: [startDate, endDate] }
  },
  group: [fn('DATE', col('created_at'))],
  raw: true
});

const totalComplaints = await TicketComplaint.count({
  where: {
    created_at: { [Op.between]: [startDate, endDate] }
  }
});
const kpiWhereClause: any = {
    status: 'Hoàn thành',
    completed_at: { [Op.between]: [startDate, endDate] },
    assigned_to: { [Op.ne]: null }
  };

  // Nếu người dùng chọn nhân viên cụ thể, lọc theo ID đó
  if (technicianId && technicianId !== 'all') {
    kpiWhereClause.assigned_to = technicianId;
  }
// 2. Thống kê KPI nhân viên
const kpiStats = await Ticket.findAll({
  attributes: [
    'assigned_to',
    [fn('COUNT', col('ticket.id')), 'total_completed'],
    // Tính trung bình violation_score cho các ca đã hoàn thành
    [fn('AVG', col('violation_score')), 'avg_violation_score'],
    [fn('SUM', Sequelize.literal('CASE WHEN is_sla_violated = 0 THEN 1 ELSE 0 END')), 'on_time_tickets']
  ],
  where: kpiWhereClause,
  include: [{ 
    model: User, 
    as: 'technician',
    attributes: ['full_name', 'region_id'],
    include: [{ 
      model: Region, 
      as: 'region',   
      attributes: ['region_name'] 
    }]
  }],
  
  group: [
  'Ticket.assigned_to',        
  'technician.full_name',      
  'technician.region_id',     
  'technician->region.region_name' 
],
subQuery: false,
  raw: true,
 
});
    //console.log("Dữ liệu thô từ DB:", JSON.stringify(stats, null, 2));
  return { stats, kpiStats , totalComplaints};
  
};