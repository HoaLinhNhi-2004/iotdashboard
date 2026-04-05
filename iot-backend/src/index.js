const express = require('express');
const cors = require('cors');
const http = require('http');
require('dotenv').config();

// IMPORT THÊM POOL DB VÀ MQTT CLIENT
const pool = require('./config/db');
const mqttClient = require('./config/mqtt');

// Nhập các mảnh ghép từ các thư mục khác
const sensorRoutes = require('./routes/sensorRoutes');
const actionRoutes = require('./routes/actionRoutes');
const initSocket = require('./sockets/io');

const app = express();
const server = http.createServer(app);

// Kích hoạt WebSocket và lấy biến io ra để sử dụng
const io = initSocket(server);

// ==========================================
// BỘ NÃO LẮNG NGHE MẠCH ESP & CẬP NHẬT DATABASE
// ==========================================
mqttClient.on('message', async (topic, message) => {
    // Nếu tin nhắn đến từ kênh phản hồi (ACK)
    if (topic === 'iot/ningyao/ack') {
        try {
            const payload = message.toString();
            console.log(`📥 Mạch ESP báo về: ${payload}`);

            // 1. Tách lấy tên thiết bị (Ví dụ: "Smart Fan:ON" -> "Smart Fan")
            const deviceName = payload.split(':')[0].trim();

            // 2. Cập nhật Database: Tìm dòng Waiting mới nhất của thiết bị này và đổi thành Success
            const updateQuery = `
                UPDATE action_history 
                SET status = 'Success' 
                WHERE id = (
                    SELECT id FROM action_history 
                    WHERE device_name = $1 AND status = 'Waiting' 
                    ORDER BY time DESC LIMIT 1
                ) RETURNING *;
            `;
            const result = await pool.query(updateQuery, [deviceName]);

            // 3. Nếu cập nhật thành công, báo cho Web biết để tắt vòng xoay Waiting
            if (result.rowCount > 0 && io) {
                console.log(`✅ Đã cập nhật Success cho thiết bị: ${deviceName}`);
                io.emit('new_action_data', { deviceName: deviceName, actionType: 'Success' });
            }
        } catch (error) {
            console.error("❌ Lỗi khi cập nhật Database:", error);
        }
    }
});

// Middleware
app.use(cors({ exposedHeaders: ['x-total-count'] })); // Cho phép Frontend đọc tổng số dòng
app.use(express.json());

// Gắn Routes (Định tuyến API)
app.use('/api/sensors', sensorRoutes);
app.use('/api/actions', actionRoutes);

// Khởi động Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server Backend (MVC + WebSocket) đang chạy tại http://localhost:${PORT}`);
});