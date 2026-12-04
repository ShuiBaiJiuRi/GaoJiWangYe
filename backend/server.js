/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  服务器入口：Express + CORS + 静态托管 frontend/，端口 8206，接口前缀 /api/
*/
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const zhu_db_routes = require('./routes/zhu_dbRoutes');
const zhu_drama_routes = require('./routes/zhu_dramaRoutes');
const zhu_user_routes = require('./routes/zhu_userRoutes');
const zhu_comment_routes = require('./routes/zhu_commentRoutes');
const zhu_admin_routes = require('./routes/zhu_adminRoutes');
const zhu_ai_routes = require('./routes/zhu_aiRoutes');

const zhu_app = express();
zhu_app.use(cors());
zhu_app.use(express.json());
zhu_app.use(express.urlencoded({ extended: true }));

// API 路由（统一 /api 前缀）
zhu_app.use('/api', zhu_db_routes);

// 短剧前台接口：分类/剧目列表/详情/搜索/榜单/点赞
zhu_app.use('/api', zhu_drama_routes);

// 用户接口：注册/登录/个人中心（token 鉴权）
zhu_app.use('/api', zhu_user_routes);

// 评论与收藏接口：列表/发表/收藏切换/收藏列表（token 鉴权）
zhu_app.use('/api', zhu_comment_routes);

// 后台管理接口：剧目/分类/用户/评论 CRUD + 统计总览（管理员 token 鉴权）
zhu_app.use('/api', zhu_admin_routes);

// AI 找剧接口：SiliconFlow 大模型推荐
zhu_app.use('/api', zhu_ai_routes);

// 静态托管前端目录
zhu_app.use(express.static(path.join(__dirname, '..', 'frontend')));

const zhu_port = process.env.ZHU_PORT || 8206;
zhu_app.listen(zhu_port, () => {
  console.log('[青苹果短剧] 后端服务已启动：http://localhost:' + zhu_port);
});
