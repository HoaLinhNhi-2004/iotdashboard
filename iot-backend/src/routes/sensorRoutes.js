const express = require('express');
const router = express.Router();
const { getSensorHistory } = require('../controllers/sensorController');

// Lấy lịch sử cảm biến (Đã bao gồm tìm kiếm, phân trang, lọc thời gian)
router.get('/', getSensorHistory);

module.exports = router;