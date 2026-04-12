const sensorService = require('../services/sensorService');

const getSensorHistory = async (req, res) => {
    try {
        const result = await sensorService.getSensorHistory(req.query);
        res.set('x-total-count', result.totalCount);
        res.json(result.data);
    }
    catch (err) {
        console.error('Loi controller cam bien:', err.message);
        res.status(500).send('Loi Server!');
    }
};

module.exports = { getSensorHistory };
