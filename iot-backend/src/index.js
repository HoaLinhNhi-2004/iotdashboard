const express = require('express');
const cors = require('cors');
const http = require('http');

require('dotenv').config();

const sensorRoutes = require('./routes/sensorRoutes');
const actionRoutes = require('./routes/actionRoutes');
const initSocket = require('./sockets/io');
const { registerActionAckHandler } = require('./services/actionService');

const app = express();
const server = http.createServer(app);
const io = initSocket(server);

app.set('io', io);
registerActionAckHandler(io);

app.use(cors({ exposedHeaders: ['x-total-count'] }));
app.use(express.json());
app.use('/api/sensors', sensorRoutes);
app.use('/api/actions', actionRoutes);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server Backend (MVC + WebSocket) dang chay tai http://localhost:${PORT}`);
});
