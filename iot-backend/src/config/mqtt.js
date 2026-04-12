const mqtt = require('mqtt');

require('dotenv').config();

const mqttClient = mqtt.connect(process.env.MQTT_BROKER, {
    username: process.env.MQTT_USER,
    password: process.env.MQTT_PASSWORD
});

mqttClient.on('connect', () => {
    console.log("Da ket noi thanh cong toi MQTT Broker.");
    mqttClient.subscribe('iot/ningyao/ack');
    mqttClient.subscribe('iot/ningyao/control');
});

mqttClient.on('error', (err) => {
    console.error("Loi ket noi MQTT:", err.message);
});

module.exports = mqttClient;
