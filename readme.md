# 青苹果短剧（高级网页设计 I 三级项目）

- 学号：24001010206
- 姓名：朱泊旭
- 项目类型：模仿（参考红果短剧 PC 端 https://hongguoduanju.com/）
- 技术路线：路径 A（原生前端 + Node.js/Express + 真实 MySQL 数据库）

## 一、项目概况

「青苹果短剧」是一个仿红果短剧的 PC 端短剧平台，采用深色 UI + 青苹果绿主调，实现了短剧浏览、分类筛选、榜单、竖屏刷剧、社区互动、搜索、AI 找剧、登录注册、个人中心与后台管理等功能。

- 前台页面 11 个：首页、分类、榜单、推荐（竖屏刷剧）、社区、详情、搜索、AI 找剧、登录、注册、个人中心
- 后台页面 1 个：admin.html（仪表盘 + 6 个实体的增删改查、搜索、分页）
- 数据规模：24 个分类、54 部短剧、810 条剧集，另有用户、评论、收藏测试数据
- 接口数量：34 个（前台 17 个、后台 17 个），统一返回 `{ code, msg, data }`

## 二、技术架构

| 层次 | 技术选型 |
| --- | --- |
| 前端 | 原生 HTML5 + CSS3 + JavaScript（ES5/ES6），无任何第三方框架、无 CDN，图标与图片全部本地化 |
| 后端 | Node.js + Express，RESTful + MVC 分层（routes / controllers / models），端口 8206，接口前缀 `/api/` |
| 数据库 | MySQL 8.0，库名 `zhu_greenapple`，共 6 张表：分类、剧目、剧集、用户、评论、收藏 |
| 静态托管 | Express `express.static` 托管 `frontend/` 目录，支持跨域 |
| AI 能力 | Trae IDE + DeepSeek-V4.1-Flash 辅助开发；AI 找剧接口优先调用大模型，未配置 Key 时本地关键词匹配兜底 |

前端目录：`frontend/`（`css/`、`js/`、`fonts/`、`images/`）；后端目录：`backend/`（`routes/`、`controllers/`、`models/`、`middleware/`）。

## 三、本地运行步骤

1. 安装环境：Node.js 18+、MySQL 8.0。
2. 初始化数据库：用 Navicat 或命令行执行 `24001010206-朱泊旭.sql`，会自动创建库 `zhu_greenapple`、6 张表及测试数据。
3. 配置数据库连接：将 `backend/.env.example` 复制为 `backend/.env`，填写
   ```
   DB_USER=root
   DB_PASSWORD=你的密码
   DB_HOST=localhost
   DB_NAME=zhu_greenapple
   ```
4. 启动项目（二选一）：
   - 双击根目录 `run.bat`，脚本会自动安装依赖并启动，约 3 秒后打开浏览器；
   - 或命令行执行：
     ```
     cd backend
     npm install
     node server.js
     ```
5. 浏览器访问：http://localhost:8206

### 测试账号

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 普通用户 | zhuboxu | Aa123456 |
| 管理员 | admin | Aa123456 |

## 四、目录结构（节选）

```
24001010206-朱泊旭-青苹果/
├─ frontend/                 前端页面与静态资源
│  ├─ css/  js/  fonts/  images/
│  ├─ index.html  list.html  detail.html  rank.html  recommend.html
│  ├─ community.html  search.html  aifind.html  login.html  register.html  profile.html
│  └─ admin.html             后台管理页
├─ backend/                  后端源码（node_modules 不入包）
│  ├─ routes/  controllers/  models/  middleware/
│  ├─ server.js  zhu_init_db.js  package.json  .env
├─ README.md                 项目说明
├─ AGENTS.md                 项目开发规则（agents.md）
├─ run.bat                   一键启动脚本
├─ 24001010206-朱泊旭-prompt.md      提示词记录
├─ 24001010206-朱泊旭-interface.md   接口文档
├─ 24001010206-朱泊旭-database.md    数据库文档
└─ 24001010206-朱泊旭.sql            数据库导出文件
```

## 五、提交文档

- 提示词记录：`24001010206-朱泊旭-prompt.md`
- 接口文档：`24001010206-朱泊旭-interface.md`
- 数据库文档：`24001010206-朱泊旭-database.md`
- 数据库导出：`24001010206-朱泊旭.sql`

## 六、发布链接

- GitHub 公开仓库：https://github.com/ShuiBaiJiuRi/GaoJiWangYe
- 说明：项目采用 Git 发布，未单独部署公网服务器；本地运行地址为 http://localhost:8206
