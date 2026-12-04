/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  后台管理路由：zhu_router.use(zhu_require_admin) 一次性拦截，16 条 CRUD + 1 条统计
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_admin_controller = require('../controllers/zhu_adminController');
const { zhu_require_admin } = require('../middleware/zhu_auth');

// 全部管理接口统一走管理员鉴权：未登录/非管理员一律 code 401
// （按 /admin 前缀拦截，避免波及同挂 /api 下的其他公开路由，如 /api/ai/*）
zhu_router.use('/admin', zhu_require_admin);

// ---- 剧目 ----
zhu_router.get('/admin/drama/list', zhu_admin_controller.zhu_admin_drama_list);
zhu_router.post('/admin/drama/add', zhu_admin_controller.zhu_admin_drama_add);
zhu_router.put('/admin/drama/update', zhu_admin_controller.zhu_admin_drama_update);
zhu_router.delete('/admin/drama/del', zhu_admin_controller.zhu_admin_drama_del);

// ---- 分类 ----
zhu_router.get('/admin/category/list', zhu_admin_controller.zhu_admin_category_list);
zhu_router.post('/admin/category/add', zhu_admin_controller.zhu_admin_category_add);
zhu_router.put('/admin/category/update', zhu_admin_controller.zhu_admin_category_update);
zhu_router.delete('/admin/category/del', zhu_admin_controller.zhu_admin_category_del);

// ---- 用户 ----
zhu_router.get('/admin/user/list', zhu_admin_controller.zhu_admin_user_list);
zhu_router.post('/admin/user/add', zhu_admin_controller.zhu_admin_user_add);
zhu_router.put('/admin/user/update', zhu_admin_controller.zhu_admin_user_update);
zhu_router.delete('/admin/user/del', zhu_admin_controller.zhu_admin_user_del);

// ---- 评论 ----
zhu_router.get('/admin/comment/list', zhu_admin_controller.zhu_admin_comment_list);
zhu_router.post('/admin/comment/add', zhu_admin_controller.zhu_admin_comment_add);
zhu_router.put('/admin/comment/update', zhu_admin_controller.zhu_admin_comment_update);
zhu_router.delete('/admin/comment/del', zhu_admin_controller.zhu_admin_comment_del);

// ---- 统计总览 ----
zhu_router.get('/admin/stat/overview', zhu_admin_controller.zhu_admin_stat_overview);

module.exports = zhu_router;
