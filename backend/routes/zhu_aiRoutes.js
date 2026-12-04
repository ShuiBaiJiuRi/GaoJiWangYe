/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  AI 路由：POST /api/ai/recommend（无需登录，公开调用）
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_ai_controller = require('../controllers/zhu_aiController');

zhu_router.post('/ai/recommend', zhu_ai_controller.zhu_ai_recommend);

module.exports = zhu_router;
