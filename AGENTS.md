# agents.md（项目开发规则）

- 项目：青苹果短剧（学号 24001010206，姓名 朱泊旭）

## 项目结构与技术栈
- 前端：frontend/ 目录
  - 原生 HTML、CSS、JavaScript；禁止 Vue/React/jQuery/Bootstrap/任何 UI 库、
    CSS 框架、CDN 在线引入
  - 允许使用：ECharts、Swiper、animate.css、本地 iconfont 字体文件及配套 CSS
  - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
    fonts/ 存放 iconfont 图标文件（如果有）
- 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
  所有接口以 /api/ 为前缀，端口固定为 8206，
  并以 express.static 托管 frontend/ 目录
  后端支持所有跨域访问。
- 后端依赖安装：优先 cnpm i 包名；失败或超时则使用
  npm i 包名 --registry=https://registry.npmmirror.com
- 数据库：MySQL（用户名 root，密码不得写入本文件，仅存放于 backend/.env）
- 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、
  DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；
  .env 同时加入 .gitignore
- 根据后端的要求自行建立和修改数据库表，每张表建立后，
  插入至少 8 条有真实业务意义的测试数据

## 大作业硬性要求（摘自《高级网页设计-大作业-2026》任务书）
- 页面不少于 8 页（后台管理页不计入），必含：首页（一级）、
  栏目/列表页（二级）、内容/详情页（三级，URL 传参按 id 加载）、
  登录、注册、个人设置/我的；至少 1 页模仿已有实现
- 图片、图标、字体全部本地化；自定义 iconfont 图标在页面中使用不少于 3 处
- 主数据由 JSON/数据库驱动，前端接口不少于 5 个，
  必须包含：列表、详情、搜索
- JS 效果不少于 6 个（轮播图、tab、onscroll、本地存储、表单校验、
  搜索过滤中至少用到 3 种）；动画不少于 3 处（canvas、transition、
  animation 至少用 2 种技术）
- 后台管理：登录注册、不少于 3 个实体的增删改查+搜索+分页+仪表盘、
  未登录拦截
- 选题：模仿红果短剧 https://hongguoduanju.com/，产品命名「青苹果短剧」，参考截图见本地「图片-需要替换」目录（仅报告参考用，不入库），截图中图标全部用本地自绘 SVG 替换

## 命名与注释
- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
  一律以 zhu_ 开头
- 每个文件头部包含注释块：
  姓名：朱泊旭 | 学号：24001010206 |
  时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}

## 记录文件（一律追加写入，禁止覆盖已有内容）
- zhuboxu_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
  追加记录：时间 | 提示词全文 | 大模型名称
- backend/zhu_interface.md：每次创建或修改接口后，追加：
  接口路径 | HTTP 方法 | 请求参数（含示例）|
  响应格式（含 JSON 示例）| 修改时间
- backend/zhu_database.md：每次建表、改表或插入数据后，
  按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
  要求仅凭此文件即可在新机器上完整重建数据库
- 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，
  code=0 表示成功，非 0 表示失败

## 前端约定
- 服务器返回的数据和错误信息输出到浏览器控制台（console.log /
  console.error）；
- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
  文件名包含 detail 的页面除外
