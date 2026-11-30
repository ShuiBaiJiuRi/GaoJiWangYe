# 青苹果优选商城（高级网页设计大作业）

- 学号：24001010206
- 姓名：zhuboxu
- 项目类别：模仿（生鲜电商优选商城，参考盒马/京东生鲜风格）
- 选题来源：本人此前课程项目「青苹果优选商城」

## 项目结构
- frontend/：原生 HTML/CSS/JS 前端（css/、js/、fonts/、images/）
- backend/：Node.js + Express（RESTful + MVC），端口 3206，接口前缀 /api/
- 数据库：MySQL（库名 zhu_greenapple，凭据见 backend/.env，不入 git）

## 运行方式
1. 双击根目录 run.bat；或
2. 命令行执行：cd backend && node server.js，然后访问 http://localhost:3206

## 阶段进度
- [x] 阶段1：创建目录、规则，初始化项目，数据库连接测试页（database.html），
  fonts/ 自定义 iconfont 图标集，images/ 本地图片素材
- [ ] 后续阶段：栏目列表页、详情页（URL 传参）、登录注册、后台管理等
