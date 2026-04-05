const socketIo = require('socket.io');
const mqttClient = require('../config/mqtt');
const pool = require('../config/db');

const TOPIC_SENSOR = 'iot/ningyao/sensor';
const TOPIC_CONTROL = 'iot/ningyao/control';

const initSocket = (server) => {
    // Khởi tạo trạm phát WebSocket
    const io = socketIo(server, {
        cors: { origin: "*", methods: ["GET", "POST"] }
    });

    io.on('connection', (socket) => {
        console.log(`⚡ Client Web đã kết nối WebSocket: ${socket.id}`);
        socket.on('disconnect', () => {
            console.log(`❌ Client Web đã ngắt kết nối: ${socket.id}`);
        });
    });

    // Đăng ký theo dõi kênh MQTT khi kết nối thành công
    mqttClient.on('connect', () => {
        mqttClient.subscribe(TOPIC_SENSOR);
        mqttClient.subscribe(TOPIC_CONTROL);
    });

    // Lắng nghe dữ liệu từ mạch ESP gửi lên
    mqttClient.on('message', async (topic, message) => {
        // --- 1. DỮ LIỆU CẢM BIẾN ---
        if (topic === TOPIC_SENSOR) {
            try {
                const data = JSON.parse(message.toString());
                const randomCode = 'SH-' + Math.floor(10000 + Math.random() * 90000);

                // Lưu vào DB
                if (data.temperature !== undefined) await pool.query("INSERT INTO sensor_history (code, sensor_type, value) VALUES ($1, $2, $3)", [randomCode, 'Temperature', `${data.temperature} °C`]);
                if (data.humidity !== undefined) await pool.query("INSERT INTO sensor_history (code, sensor_type, value) VALUES ($1, $2, $3)", [randomCode, 'Humidity', `${data.humidity} %`]);
                if (data.light_sensor !== undefined) await pool.query("INSERT INTO sensor_history (code, sensor_type, value) VALUES ($1, $2, $3)", [randomCode, 'Light', `${data.light_sensor} Lux`]);

                // Phát tín hiệu Real-time cho Frontend biểu diễn lên Biểu đồ
                io.emit('new_sensor_data', {
                    code: randomCode,
                    temperature: data.temperature,
                    humidity: data.humidity,
                    light: data.light_sensor,
                    time: new Date().toISOString()
                });
            } catch (error) { console.error("Lỗi Socket Sensor:", error.message); }
        }
        // --- 2. LỆNH ĐIỀU KHIỂN ---
        else if (topic === TOPIC_CONTROL) {
            try {
                const data = JSON.parse(message.toString());
                await pool.query(
                    "INSERT INTO action_history (device_name, action_type, status, time) VALUES ($1, $2, $3, CURRENT_TIMESTAMP AT TIME ZONE 'UTC')",
                    [data.device, data.action, "Success"]
                );

                // Phát tín hiệu Real-time để cập nhật công tắc
                io.emit('new_action_data', { deviceName: data.device, actionType: data.action });
            } catch (error) { console.error("Lỗi Socket Action:", error.message); }
        }
    });

    return io;
};

module.exports = initSocket;
