const actionService = require('../services/actionService');

const getActionHistory = async (req, res) => {
    try {
        const result = await actionService.getActionHistory(req.query);
        res.set('x-total-count', result.totalCount);
        res.json(result.data);
    }
    catch (err) {
        console.error('Loi controller hanh dong:', err.message);
        res.status(500).send('Loi Server!');
    }
};

const controlDevice = async (req, res) => {
    try {
        const io = req.app.get('io');
        const result = await actionService.controlDevice({ ...req.body, io });
        res.json({ message: result.message });
    }
    catch (err) {
        console.error('Loi gui lenh control:', err.message);
        res.status(500).send('Loi Server!');
    }
};

module.exports = { getActionHistory, controlDevice };
