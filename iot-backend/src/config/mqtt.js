const mqtt = require('mqtt');
require('dotenv').config();

const mqttClient = mqtt.connect(process.env.MQTT_BROKER, {
    username: process.env.MQTT_USER,
    password: process.env.MQTT_PASSWORD
});

mqttClient.on('connect', () => {
    console.log("🟢 Đã kết nối thành công tới trạm MQTT Broker!");

    // THÊM DÒNG NÀY: Báo cho Broker biết tôi muốn nghe kênh phản hồi từ mạch ESP
    mqttClient.subscribe('iot/ningyao/ack');
});

mqttClient.on('error', (err) => {
    console.error("🔴 Lỗi kết nối MQTT:", err.message);
});

module.exports = mqttClient;