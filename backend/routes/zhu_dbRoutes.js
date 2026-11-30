/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  路由层：数据库连接测试 POST /api/db-test
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_db_controller = require('../controllers/zhu_dbController');

zhu_router.post('/db-test', zhu_db_controller.zhu_test_db);

module.exports = zhu_router;
