const pool = require('../config/db');

const formatSensorRecord = (sensor) => ({
    id: sensor.id,
    code: sensor.code,
    sensorType: sensor.sensor_type,
    value: sensor.value,
    time: sensor.time
});

const getSensorHistory = async (query = {}) => {
    const { _start, _end, _sort, _order, q, sensorType, time, time_gte, time_lte } = query;
    const queryParams = [];
    const whereClauses = [];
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
        whereClauses.push(`
            to_char(
                timezone('Asia/Ho_Chi_Minh', time AT TIME ZONE 'UTC'),
                'HH24:MI:SS - DD/MM/YYYY'
            ) ILIKE $${paramIndex}
        `);
        queryParams.push(`%${time.trim()}%`);
        paramIndex++;
    }

    if (time_gte) {
        whereClauses.push(`timezone('Asia/Ho_Chi_Minh', time AT TIME ZONE 'UTC') >= $${paramIndex}`);
        queryParams.push(time_gte);
        paramIndex++;
    }

    if (time_lte) {
        whereClauses.push(`timezone('Asia/Ho_Chi_Minh', time AT TIME ZONE 'UTC') <= $${paramIndex}`);
        queryParams.push(time_lte);
        paramIndex++;
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const countQuery = `SELECT COUNT(*) FROM sensor_history ${whereString}`;
    const countResult = await pool.query(countQuery, queryParams);
    const totalCount = Number(countResult.rows[0].count);

    let orderString = 'ORDER BY time DESC';
    if (_sort && _order) {
        const sortField = _sort === 'sensorType' ? 'sensor_type' : _sort;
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
            code,
            sensor_type,
            value,
            time AT TIME ZONE 'UTC' AS time
        FROM sensor_history
        ${whereString}
        ${orderString}
        ${limitString}
    `;
    const sensorResult = await pool.query(finalQuery, queryParams);

    return {
        totalCount,
        data: sensorResult.rows.map(formatSensorRecord)
    };
};

module.exports = { getSensorHistory };
