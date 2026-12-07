/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  路由层：评论/收藏（发表评论、收藏切换、收藏列表需 token 鉴权，挂载前缀 /api）
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_comment_controller = require('../controllers/zhu_commentController');
const { zhu_require_auth } = require('../middleware/zhu_auth');

zhu_router.get('/comment/list', zhu_comment_controller.zhu_comment_list);
zhu_router.get('/comment/latest', zhu_comment_controller.zhu_comment_latest);
zhu_router.post('/comment/add', zhu_require_auth, zhu_comment_controller.zhu_comment_add);
zhu_router.post('/comment/del', zhu_require_auth, zhu_comment_controller.zhu_comment_del);
zhu_router.post('/favorite/toggle', zhu_require_auth, zhu_comment_controller.zhu_favorite_toggle);
zhu_router.get('/favorite/list', zhu_require_auth, zhu_comment_controller.zhu_favorite_list);

module.exports = zhu_router;
