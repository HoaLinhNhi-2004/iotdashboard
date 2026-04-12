const express = require('express');
const router = express.Router();
const { getSensorHistory } = require('../controllers/sensorController');
router.get('/', getSensorHistory);
module.exports = router;
