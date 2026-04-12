const pool = require('../config/db');
const mqttClient = require('../config/mqtt');

const ACTION_TIMEOUT_MS = Number(process.env.ACTION_TIMEOUT_MS || 5000);
const ACTION_ACK_TOPICS = new Set(['iot/ningyao/ack', 'iot/ningyao/control']);
const DEVICE_NAMES = ['Smart Fan', 'LED Light', 'Water Pump'];

const formatActionRecord = (action) => ({
    id: action.id,
    deviceName: action.device_name,
    actionType: action.action_type,
    status: action.status,
    time: action.time
});

const emitActionUpdate = (io, actionRecord) => {
    if (!io || !actionRecord) {
        return;
    }

    io.emit('new_action_data', formatActionRecord(actionRecord));
};

const normalizeDeviceName = (value = '') => {
    const normalizedValue = value.trim().toLowerCase();
    return DEVICE_NAMES.find((deviceName) => deviceName.toLowerCase() === normalizedValue) || null;
};

const parseAckPayload = (topic, rawPayload) => {
    const payload = rawPayload.trim();

    if (!payload) {
        return null;
    }

    try {
        const jsonPayload = JSON.parse(payload);

        if (topic === 'iot/ningyao/control' && jsonPayload.device && jsonPayload.action && !jsonPayload.status && !jsonPayload.result) {
            return null;
        }

        const deviceName = normalizeDeviceName(
            jsonPayload.deviceName ||
            jsonPayload.device ||
            jsonPayload.name
        );

        if (!deviceName) {
            return null;
        }

        const statusValue = String(
            jsonPayload.status ||
            jsonPayload.result ||
            jsonPayload.state ||
            jsonPayload.success
        ).toLowerCase();

        const status = ['failed', 'error', 'false', '0'].includes(statusValue) ? 'Failed' : 'Success';
        return { deviceName, status };
    }
    catch {
        const matchedDevice = DEVICE_NAMES.find((deviceName) => payload.toLowerCase().includes(deviceName.toLowerCase()));

        if (!matchedDevice) {
            return null;
        }

        const lowerPayload = payload.toLowerCase();
        const status = lowerPayload.includes('failed') || lowerPayload.includes('error')
            ? 'Failed'
            : 'Success';

        return { deviceName: matchedDevice, status };
    }
};

const getActionHistory = async (query = {}) => {
    const { _start, _end, _sort, _order, q, deviceName, actionType, status, time } = query;
    const queryParams = [];
    const whereClauses = [];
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

    if (time) {
        whereClauses.push(`
            to_char(
                timezone('Asia/Ho_Chi_Minh', time AT TIME ZONE 'UTC'),
                'HH24:MI:SS - DD/MM/YYYY'
            ) ILIKE $${paramIndex}
        `);
        queryParams.push(`%${time.trim()}%`);
        paramIndex++;
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const countQuery = `SELECT COUNT(*) FROM action_history ${whereString}`;
    const countResult = await pool.query(countQuery, queryParams);
    const totalCount = Number(countResult.rows[0].count);

    let orderString = 'ORDER BY time DESC';
    if (_sort && _order) {
        const sortField = _sort === 'deviceName' ? 'device_name' : (_sort === 'actionType' ? 'action_type' : _sort);
        const validOrders = ['ASC', 'DESC'];
        const safeOrder = validOrders.includes(_order.toUpperCase()) ? _order.toUpperCase() : 'DESC';
        orderString = `ORDER BY ${sortField} ${safeOrder}`;
    }

    let limitString = '';
    if (_start !== undefined && _end !== undefined) {
        limitString = `LIMIT ${parseInt(_end, 10) - parseInt(_start, 10)} OFFSET ${parseInt(_start, 10)}`;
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
    const actionResult = await pool.query(finalQuery, queryParams);

    return {
        totalCount,
        data: actionResult.rows.map(formatActionRecord)
    };
};

const markActionFailedIfPending = async (actionId, io) => {
    const timeoutResult = await pool.query(`
        UPDATE action_history
        SET status = 'Failed'
        WHERE id = $1 AND status = 'Waiting'
        RETURNING id, device_name, action_type, status, time AT TIME ZONE 'UTC' AS time
    `, [actionId]);
    const failedAction = timeoutResult.rows[0];

    emitActionUpdate(io, failedAction);
    return failedAction ? formatActionRecord(failedAction) : null;
};

const controlDevice = async ({ deviceName, actionType, io }) => {
    const insertQuery = `
        INSERT INTO action_history (device_name, action_type, status, time)
        VALUES ($1, $2, 'Waiting', CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
        RETURNING id, device_name, action_type, status, time AT TIME ZONE 'UTC' AS time
    `;
    const insertResult = await pool.query(insertQuery, [deviceName, actionType]);
    const actionRecord = insertResult.rows[0];
    const payload = JSON.stringify({ device: deviceName, action: actionType });

    mqttClient.publish('iot/ningyao/control', payload);
    emitActionUpdate(io, actionRecord);

    setTimeout(async () => {
        try {
            await markActionFailedIfPending(actionRecord.id, io);
        }
        catch (timeoutError) {
            console.error('Action timeout update failed:', timeoutError.message);
        }
    }, ACTION_TIMEOUT_MS);

    console.log(`Da ghi log Waiting va gui MQTT: ${payload}`);

    return {
        message: 'Da gui lenh, dang cho mach xac nhan!',
        action: formatActionRecord(actionRecord)
    };
};

const handleActionAck = async ({ topic, message, io }) => {
    if (!ACTION_ACK_TOPICS.has(topic)) {
        return null;
    }

    const payload = message.toString();
    const ackData = parseAckPayload(topic, payload);

    if (!ackData) {
        return null;
    }

    console.log(`Nhan ACK tu ${topic}: ${payload}`);

    const updateQuery = `
        UPDATE action_history
        SET status = $2
        WHERE id = (
            SELECT id
            FROM action_history
            WHERE device_name = $1 AND status = 'Waiting'
            ORDER BY time DESC
            LIMIT 1
        )
        RETURNING id, device_name, action_type, status, time AT TIME ZONE 'UTC' AS time;
    `;
    const result = await pool.query(updateQuery, [ackData.deviceName, ackData.status]);
    const updatedAction = result.rows[0];

    emitActionUpdate(io, updatedAction);
    return updatedAction ? formatActionRecord(updatedAction) : null;
};

const registerActionAckHandler = (io) => {
    mqttClient.on('message', async (topic, message) => {
        try {
            await handleActionAck({ topic, message, io });
        }
        catch (error) {
            console.error('Loi khi cap nhat action tu ACK:', error.message);
        }
    });
};

module.exports = {
    getActionHistory,
    controlDevice,
    handleActionAck,
    registerActionAckHandler
};
