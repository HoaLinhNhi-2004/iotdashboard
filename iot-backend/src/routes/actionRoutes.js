const express = require('express');
const router = express.Router();
const { getActionHistory, controlDevice } = require('../controllers/actionController');

router.get('/', getActionHistory);

router.post('/control', controlDevice);

module.exports = router;