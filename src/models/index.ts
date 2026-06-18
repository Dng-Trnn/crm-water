
import sequelize from '../config/database';
import { User } from './User';
import { Ticket } from './Ticket';
import { Customer } from './Customer';
import { Device } from './Device';
import { CustomerDevice } from './CustomerDevice';
import { TechnicalReport } from './TechnicalReport';
// --- MỚI: Import thêm các Model về Kho ---
import { WarehouseStock } from './WarehouseStock';
import { TicketPartsRequisition } from './TicketPartsRequisition';
import { WarehouseLog } from './WarehouseLog';
import { StockTransfer } from './StockTransfer';
import { SystemConfig } from './SystemConfig';
import { TechnicianInventory } from './TechnicianInventory';
import {TicketComplaint} from './TicketComplaint';
import { Region } from './Region';
// --- THIẾT LẬP QUAN HỆ ---

// Một User thuộc về một Region

User.belongsTo(Region, { foreignKey: 'region_id', as: 'region' }); 
Region.hasMany(User, { foreignKey: 'region_id', as: 'users' });

// 1. Khách hàng - Thiết bị lắp đặt
Customer.hasMany(CustomerDevice, { foreignKey: 'customer_id', as: 'installations' });
CustomerDevice.belongsTo(Customer, { foreignKey: 'customer_id', as: 'owner' });

// 2. Danh mục máy - Thiết bị lắp đặt
Device.hasMany(CustomerDevice, { foreignKey: 'device_id', as: 'sold_units' });
CustomerDevice.belongsTo(Device, { foreignKey: 'device_id', as: 'device_info' });

// 3. Sự vụ (Ticket) quan hệ với Khách hàng & Thiết bị
Ticket.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });
Ticket.belongsTo(CustomerDevice, { foreignKey: 'customer_device_id', as: 'device' });

// 4. Sự vụ quan hệ với User (KTV & CSKH)
Ticket.belongsTo(User, { foreignKey: 'assigned_to', as: 'technician' });
Ticket.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

// 5. Sự vụ - Báo cáo kỹ thuật
Ticket.hasOne(TechnicalReport, { foreignKey: 'ticket_id', as: 'technical_report' });
TechnicalReport.belongsTo(Ticket, { foreignKey: 'ticket_id', as: 'ticket' });

// --- 6. MỚI: QUAN HỆ KHO VÀ VẬT TƯ ---

// Một Ticket có thể xin nhiều linh kiện
Ticket.hasMany(TicketPartsRequisition, { foreignKey: 'ticket_id', as: 'parts_requested' });
TicketPartsRequisition.belongsTo(Ticket, { foreignKey: 'ticket_id', as: 'Ticket' });

// Một linh kiện trong kho có nhiều nhật ký (nhập/xuất)
WarehouseStock.hasMany(WarehouseLog, { foreignKey: 'part_id', as: 'logs' });
WarehouseLog.belongsTo(WarehouseStock, { foreignKey: 'part_id', as: 'stock_item' });

// Nhật ký kho có thể liên kết với Ticket (để biết xuất cho ca nào)
Ticket.hasMany(WarehouseLog, { foreignKey: 'ticket_id', as: 'warehouse_logs' });
WarehouseLog.belongsTo(Ticket, { foreignKey: 'ticket_id' });

// Nhật ký kho liên kết với người thực hiện (KTV/Thủ kho)
User.hasMany(WarehouseLog, { foreignKey: 'created_by', as: 'actions' });
WarehouseLog.belongsTo(User, { foreignKey: 'created_by', as: 'performer' });

TechnicianInventory.belongsTo(User, { foreignKey: 'technician_id', as: 'technician' });
TechnicianInventory.belongsTo(WarehouseStock, { foreignKey: 'part_id', as: 'part_info' });

// Quan hệ giữa Khiếu nại và Ticket
TicketComplaint.belongsTo(Ticket, { foreignKey: 'ticket_id', as: 'ticket' });
Ticket.hasMany(TicketComplaint, { foreignKey: 'ticket_id',  as:'complaints' });

// Quan hệ giữa Khiếu nại và Người tạo (KTV/CSKH)
TicketComplaint.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
User.hasMany(TicketComplaint, { foreignKey: 'created_by', as: 'complaints_created' });

Region.hasMany(WarehouseStock, { foreignKey: 'region_id', as: 'warehouse_stocks' });
WarehouseStock.belongsTo(Region, { foreignKey: 'region_id', as: 'region' });


export {
  sequelize,
  User,
  Ticket,
  Customer,
  Device,
  CustomerDevice,
  TechnicalReport,
  WarehouseStock,
  TicketPartsRequisition,
  WarehouseLog,
  SystemConfig,
  StockTransfer,
  TechnicianInventory,
  TicketComplaint, 
  Region
};