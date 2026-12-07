/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  路由层：分类/剧目列表/详情/搜索/榜单/点赞（挂载前缀 /api）
*/
const express = require('express');
const zhu_router = express.Router();
const zhu_drama_controller = require('../controllers/zhu_dramaController');

zhu_router.get('/category/list', zhu_drama_controller.zhu_category_list);
zhu_router.get('/drama/list', zhu_drama_controller.zhu_drama_list);
zhu_router.get('/drama/detail', zhu_drama_controller.zhu_drama_detail);
zhu_router.get('/drama/search', zhu_drama_controller.zhu_drama_search);
zhu_router.get('/drama/rank', zhu_drama_controller.zhu_drama_rank);
zhu_router.post('/drama/like', zhu_drama_controller.zhu_drama_like);
zhu_router.post('/drama/unlike', zhu_drama_controller.zhu_drama_unlike);

module.exports = zhu_router;
