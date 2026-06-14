// utils/sendEmail.ts
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // App Password của Gmail
  },
});

export const sendAppointmentEmail = async (email: string, customerName: string, appointmentTime: Date) => {
  await transporter.sendMail({
    from: `"Support Team" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Thông báo lịch hẹn dịch vụ',
    html: `<h3>Xin chào ${customerName},</h3>
           <p>Lịch hẹn sửa chữa của bạn đã được xác nhận.</p>
           <p><b>Thời gian:</b> ${new Date(appointmentTime).toLocaleString('vi-VN')}</p>
           <p>Cảm ơn bạn!</p>`
  });
};