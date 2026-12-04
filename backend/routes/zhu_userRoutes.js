/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  路由层：注册/登录/个人中心（profile 需 token 鉴权，挂载前缀 /api）
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_user_controller = require('../controllers/zhu_userController');
const { zhu_require_auth } = require('../middleware/zhu_auth');

zhu_router.post('/user/register', zhu_user_controller.zhu_register);
zhu_router.post('/user/login', zhu_user_controller.zhu_login);
zhu_router.get('/user/profile', zhu_require_auth, zhu_user_controller.zhu_profile);

module.exports = zhu_router;
