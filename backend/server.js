/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  服务器入口：Express + CORS + 静态托管 frontend/，端口 3206，接口前缀 /api/
*/
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const zhu_db_routes = require('./routes/zhu_dbRoutes');

const zhu_app = express();
zhu_app.use(cors());
zhu_app.use(express.json());
zhu_app.use(express.urlencoded({ extended: true }));

// API 路由（统一 /api 前缀）
zhu_app.use('/api', zhu_db_routes);

// 静态托管前端目录
zhu_app.use(express.static(path.join(__dirname, '..', 'frontend')));

const zhu_port = process.env.ZHU_PORT || 3206;
zhu_app.listen(zhu_port, () => {
  console.log('[青苹果优选商城] 后端服务已启动：http://localhost:' + zhu_port);
});
