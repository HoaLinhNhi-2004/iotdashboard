const pool = require('../config/db');

// API: Lấy danh sách lịch sử cảm biến
const getSensorHistory = async (req, res) => {
    try {
        const { _start, _end, _sort, _order, q, sensorType, time, time_gte, time_lte } = req.query;

        let queryParams = [];
        let whereClauses = [];
        let paramIndex = 1;

        if (q) {
            whereClauses.push(`(code ILIKE $${paramIndex} OR value ILIKE $${paramIndex})`);
            queryParams.push(`%${q}%`);
            paramIndex++;
        }
        if (sensorType) {
            whereClauses.push(`sensor_type = $${paramIndex}`);
            queryParams.push(sensorType);
            paramIndex++;
        }
        if (time) {
            const timeFormatted = time.replace('T', ' ');
            whereClauses.push(`time::text ILIKE $${paramIndex}`);
            queryParams.push(`%${timeFormatted}%`);
            paramIndex++;
        }
        if (time_gte) {
            whereClauses.push(`time >= $${paramIndex}`);
            queryParams.push(time_gte);
            paramIndex++;
        }
        if (time_lte) {
            whereClauses.push(`time <= $${paramIndex}`);
            queryParams.push(time_lte);
            paramIndex++;
        }

        const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

        const countQuery = `SELECT COUNT(*) FROM sensor_history ${whereString}`;
        const countResult = await pool.query(countQuery, queryParams);
        const totalCount = countResult.rows[0].count;

        let orderString = 'ORDER BY time DESC';
        if (_sort && _order) {
            const sortField = _sort === 'sensorType' ? 'sensor_type' : _sort;
            const validOrders = ['ASC', 'DESC'];
            const safeOrder = validOrders.includes(_order.toUpperCase()) ? _order.toUpperCase() : 'DESC';
            orderString = `ORDER BY ${sortField} ${safeOrder}`;
        }

        let limitString = '';
        if (_start !== undefined && _end !== undefined) {
            limitString = `LIMIT ${parseInt(_end) - parseInt(_start)} OFFSET ${parseInt(_start)}`;
        }

        const finalQuery = `SELECT * FROM sensor_history ${whereString} ${orderString} ${limitString}`;
        const allSensors = await pool.query(finalQuery, queryParams);

        const formattedSensors = allSensors.rows.map(sensor => ({
            id: sensor.id,
            code: sensor.code,
            sensorType: sensor.sensor_type,
            value: sensor.value,
            time: sensor.time
        }));

        res.set('x-total-count', totalCount);
        res.json(formattedSensors);
    } catch (err) {
        console.error("Lỗi Controller Cảm biến:", err.message);
        res.status(500).send("Lỗi Server!");
    }
};

module.exports = { getSensorHistory };