const { Pool } = require('pg');
require('dotenv').config(); // Đọc dữ liệu từ két sắt .env

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
});

pool.on('connect', () => {
    console.log("🐘 Đã kết nối thành công tới Database PostgreSQL!");
});

pool.on('error', (err) => {
    console.error("🔴 Lỗi kết nối Database:", err.message);
});

module.exports = pool;