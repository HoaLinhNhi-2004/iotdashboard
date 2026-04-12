const socketIo = require('socket.io');
const mqttClient = require('../config/mqtt');
const pool = require('../config/db');

const TOPIC_SENSOR = 'iot/ningyao/sensor';

const initSocket = (server) => {
    const io = socketIo(server, {
        cors: { origin: "*", methods: ["GET", "POST"] }
    });

    io.on('connection', (socket) => {
        console.log(`Client connected to WebSocket: ${socket.id}`);
        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });

    mqttClient.on('connect', () => {
        mqttClient.subscribe(TOPIC_SENSOR);
    });

    mqttClient.on('message', async (topic, message) => {
        if (topic !== TOPIC_SENSOR) {
            return;
        }

        try {
            const data = JSON.parse(message.toString());
            const randomCode = 'SH-' + Math.floor(10000 + Math.random() * 90000);
            const insertSensorQuery =
                "INSERT INTO sensor_history (code, sensor_type, value, time) VALUES ($1, $2, $3, CURRENT_TIMESTAMP AT TIME ZONE 'UTC')";

            if (data.temperature !== undefined) {
                await pool.query(insertSensorQuery, [randomCode, 'Temperature', `${data.temperature} °C`]);
            }
            if (data.humidity !== undefined) {
                await pool.query(insertSensorQuery, [randomCode, 'Humidity', `${data.humidity} %`]);
            }
            if (data.light_sensor !== undefined) {
                await pool.query(insertSensorQuery, [randomCode, 'Light', `${data.light_sensor} Lux`]);
            }

            io.emit('new_sensor_data', {
                code: randomCode,
                temperature: data.temperature,
                humidity: data.humidity,
                light: data.light_sensor,
                time: new Date().toISOString()
            });
        }
        catch (error) {
            console.error("Sensor socket error:", error.message);
        }
    });

    return io;
};

module.exports = initSocket;
