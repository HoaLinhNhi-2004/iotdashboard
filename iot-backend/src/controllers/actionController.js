const pool = require('../config/db');
const mqttClient = require('../config/mqtt');

// API: Lấy danh sách Lịch sử hành động
const getActionHistory = async (req, res) => {
    try {
        const { _start, _end, _sort, _order, q, deviceName, actionType, status } = req.query;

        let queryParams = [];
        let whereClauses = [];
        let paramIndex = 1;

        if (q) {
            whereClauses.push(`(device_name ILIKE $${paramIndex} OR action_type ILIKE $${paramIndex})`);
            queryParams.push(`%${q}%`);
            paramIndex++;
        }
        if (deviceName) {
            whereClauses.push(`device_name = $${paramIndex}`);
            queryParams.push(deviceName);
            paramIndex++;
        }
        if (actionType) {
            whereClauses.push(`action_type = $${paramIndex}`);
            queryParams.push(actionType);
            paramIndex++;
        }
        if (status) {
            whereClauses.push(`status = $${paramIndex}`);
            queryParams.push(status);
            paramIndex++;
        }

        const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

        const countQuery = `SELECT COUNT(*) FROM action_history ${whereString}`;
        const countResult = await pool.query(countQuery, queryParams);
        const totalCount = countResult.rows[0].count;

        let orderString = 'ORDER BY time DESC';
        if (_sort && _order) {
            const sortField = _sort === 'deviceName' ? 'device_name' : (_sort === 'actionType' ? 'action_type' : _sort);
            const validOrders = ['ASC', 'DESC'];
            const safeOrder = validOrders.includes(_order.toUpperCase()) ? _order.toUpperCase() : 'DESC';
            orderString = `ORDER BY ${sortField} ${safeOrder}`;
        }

        let limitString = '';
        if (_start !== undefined && _end !== undefined) {
            limitString = `LIMIT ${parseInt(_end) - parseInt(_start)} OFFSET ${parseInt(_start)}`;
        }

        const finalQuery = `
            SELECT
                id,
                device_name,
                action_type,
                status,
                time AT TIME ZONE 'UTC' AS time
            FROM action_history
            ${whereString}
            ${orderString}
            ${limitString}
        `;
        const allActions = await pool.query(finalQuery, queryParams);

        const formattedActions = allActions.rows.map(action => ({
            id: action.id,
            deviceName: action.device_name,
            actionType: action.action_type,
            status: action.status,
            time: action.time
        }));

        res.set('x-total-count', totalCount);
        res.json(formattedActions);
    } catch (err) {
        console.error("Lỗi Controller Hành động:", err.message);
        res.status(500).send("Lỗi Server!");
    }
};

// ==========================================
// ĐÃ SỬA: LƯU TRẠNG THÁI WAITING VÀO DATABASE
// ==========================================
const controlDevice = async (req, res) => {
    try {
        const { deviceName, actionType } = req.body;

        // 1. Ghi vào Database: Trạng thái là "Waiting"
        const insertQuery = `
            INSERT INTO action_history (device_name, action_type, status, time)
            VALUES ($1, $2, 'Waiting', CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
        `;
        await pool.query(insertQuery, [deviceName, actionType]);

        // 2. Phát lệnh qua MQTT
        const payload = JSON.stringify({ device: deviceName, action: actionType });
        mqttClient.publish('iot/ningyao/control', payload);
        console.log(`📤 Đã ghi log Waiting & gửi MQTT: ${payload}`);

        // Trả về báo cho Frontend biết để hiển thị vòng xoay
        res.json({ message: "Đã gửi lệnh, đang chờ mạch xác nhận!" });
    } catch (err) {
        console.error("Lỗi Gửi lệnh Control:", err.message);
        res.status(500).send("Lỗi Server!");
    }
};

module.exports = { getActionHistory, controlDevice };
