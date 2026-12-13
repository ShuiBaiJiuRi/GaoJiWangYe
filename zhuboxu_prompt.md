# zhuboxu_prompt.md — 开发指令记录（追加写入，禁止覆盖已有内容）

## 记录 1
- 时间：2026-11-30
- 大模型：GLM-5.3
- 提示词全文：

大作业1阶段任务：创建目录，创建规则，初始化项目，链接数据库和查看结果（网页）supbase方向的同学需要安装mcp和链接数据库（见群里视频），在iconfont目录选择图标并下载到frontend目录下的fonts目录，寻找合适的图片并下载到frontend目录的images目录下，注意图片名不要带汉字，尽量有意义。选题就是我之前做的那个青苹果

## 记录 2
- 时间：2026-12-04
- 大模型：GLM-5.3
- 提示词全文：

完成项目的规划，生成规划文档，我的项目名称是红苹果的模仿与制作，命名为青苹果项目，根据评分标准规划项目开发文档。网站参考：https://hongguoduanju.com/，把「图片-需要替换」文件夹这些截图中出现的这种图标能替换的都替换掉即可。严格根据指导书完成开发。LLM 调用示例：POST https://api.siliconflow.cn/v1/chat/completions，模型 deepseek-ai/DeepSeek-V4-Flash，Bearer Key 由本人配置到 backend/.env。github仓库地址：https://github.com/ShuiBaiJiuRi/zhuboxu206.git

## 记录 3
- 时间：2026-12-04
- 大模型：GLM-5.3
- 提示词全文：

你在为"青苹果短剧"项目（模仿红果短剧 https://hongguoduanju.com/ 的 PC 端短剧平台，深色 UI + 绿色主调，原生 HTML/CSS/JS 禁任何第三方库/CDN）开发前端公共层并改版首页。项目路径：E:\GaoJiwangyesheji\24001010206-朱泊旭-青苹果（Windows）。只改 frontend/ 目录。交付物 1：重写 frontend/css/zhu_style.css —— 全站设计系统（深色底 #0d1117/#12161d，主色绿 #7be07b/#4caf50/渐变 #a5e887→#2e9e4f；reset、滚动条、.zhu_container 1200px；吸顶页头 .zhu_header 半透明+blur+分隔线，.zhu_logo/.zhu_nav/.zhu_search_box/.zhu_header_user；组件 .zhu_btn 主/次、.zhu_tag_chip、.zhu_card 3:4 封面 hover 上浮+缩放、.zhu_badge 连载/完结角标、.zhu_section_title 绿竖条+更多、.zhu_grid_4、.zhu_tab、.zhu_pagination、.zhu_empty、.zhu_toast 动画进出、.zhu_loading zhu_spin、.zhu_backtop 滚出显示；动画 zhu_spin/zhu_breathe/zhu_fade_in；页脚 .zhu_footer 两栏+版权行；首页专属 .zhu_carousel 380px 轮播+渐变遮罩+箭头+呼吸指示点、.zhu_rank_item 前三名特殊配色、分类 chips）。交付物 2：新建 frontend/js/zhu_common.js —— zhu_fetch（自动 Bearer token、POST 默认 JSON 头、console.log '[接口]'、401 存 zhu_redirect_after_login 跳 login.html）、zhu_get_token/zhu_is_logged_in/zhu_get_username、zhu_render_header（logo+导航 index/list/rank/aifind+搜索框→search.html?kw=、登录态用户区）、zhu_render_footer（admin.html/database.html/GitHub 链接+© 2026 zhuboxu 24001010206）、zhu_logout、zhu_toast、zhu_format_count（万格式化）、zhu_init_backtop（400px 显示 smooth 回顶）、zhu_render_drama_card（封面+角标+播放量+标题+3 标签+查看更多全 N 集→detail.html?id=）。交付物 3：重写 frontend/index.html + 新建 frontend/js/zhu_index.js —— hero 轮播调 /api/drama/rank?type=hot&size=4（自动 3.5s、hover 暂停）、热播推荐调 /api/drama/list?page=1&size=8 渲染 8 卡、榜单三 tab 热播/上新/完结各调 /api/drama/rank 渲染榜单行、分类入口调 /api/category/list 渲染 8 chips 链 list.html?category_id=x；加载中 .zhu_loading、数据 console.log；脚本顺序 zhu_main.js→zhu_common.js→zhu_index.js，末尾调 zhu_render_header('index')/zhu_render_footer()/zhu_init_backtop()。自查：backend 下 node server.js 后 curl http://localhost:8206/index.html 200；检查引用路径存在；无 CDN/外链资源；测完停服务。命名一律 zhu_ 前缀，文件头注释：姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3。

## 记录 4
- 时间：2026-12-05
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

所有布局排版你就直接抄就行了，这个只是一个作业项目，你直接完全照搬，改我让你改的地方就行了，就是那些图标，其他全部照抄

## 记录 5
- 时间：2026-12-05
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

继续


## 记录 6
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

你看看你这做的和人家一点都不像，还少了首页和社区，你直接照抄就行，然后把UI什么的改一下就行，要符合指导书要求

## 记录 7
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

首先，推荐页面是刷视频的那种，如图一，其次，首页分为热播短剧，热播真人据，热播漫剧和热播AI剧，分类页面改为如图二，社区里的点开如图三，榜单直接做成如图4的样子

（附 4 张参考截图：推荐页竖屏刷剧、分类页类型 tab + 题材 chips + 六列海报、社区瀑布流 + 居中弹层、榜单红色横幅 + 两行 tab + 榜单行）

## 记录 8
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

首先分类还是太少了，直接照抄他的分类，然后剧的数量太少了，你直接多编几个，最后，推荐页面，增加如图二的按钮，点击后能上下切换短剧，也可以用鼠标滚轮切换

（附 2 张参考截图：红果短剧分类页的题材分类、推荐页右侧的上下切换按钮）

## 记录 9
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

首先，推荐页面切换短剧时增加动画，这个切换太生硬了，其次，去掉首页中的这两个东西，最后，每个分类都至少有两个

（附 1 张截图：首页中「推荐 · 竖屏刷剧」与「青苹果社区」两个入口横幅）

## 记录 10
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

把这个图标换的好看一点

（附 1 张截图：页面左上角的青苹果播放图标）

## 记录 11
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

把鼠标悬停在分类和榜单上时会有这个效果，做出来，告诉我我的账号和密码方便测试登录功能

（附 2 张截图：悬停「分类」出现真人剧/漫剧/AI剧/漫画下拉面板、悬停「榜单」出现全部/漫剧/真人剧/AI剧下拉面板）

## 记录 12
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

这个整不了吗

（附 1 张截图：AI 找剧页提示「AI 服务暂未配置：请在 backend/.env 中设置 SILICONFLOW_API_KEY」）

## 记录 13
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

收藏点赞前后的区别变化不大

（附 2 张截图：收藏星标点击前后的对比，数字由 0 变 1，但图标样式几乎无变化）

## 记录 14
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

首先点赞过后再点取消不了，其次这个首页的图片点击后要能进入对应的短剧

（附 1 张截图：首页 hero 轮播「整活吧！兄弟」）

## 记录 15
- 时间：2026-12-07
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

评论，用户要能删除自己的评论。
登陆界面改为记住密码，不是记住用户，用户点击记住密码登陆后再次登录时，输入完用户名后自动填上对应密码

## 记录 16
- 时间：2026-12-10
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

根据指导书内容填写报告，使用已有格式，不确定的地方标红，截图自己截

（附 1 个附件：高级网页设计I 三级项目报告2026.doc）

## 记录 17
- 时间：2026-12-10
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

做一个启动脚本，我每次想启动项目的时候点击就行

## 记录 18
- 时间：2026-12-10
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

E:\GaoJiwangyesheji\24001010206-朱泊旭-青苹果
把启动脚本放到这个文件夹里，告诉我咋启动

## 记录 19
- 时间：2026-12-10
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

启动失败怎么办？卡在这里不动

（附 1 张截图：run.bat 窗口提示“不是内部或外部命令”，中文乱码、命令被拆行执行）

## 记录 21
- 时间：2026-12-13 13:35
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

改一下吧，点击后出现一个弹窗，内容为“敬请期待”，要有关闭选项。
然后，在我的演示阶段，我管理员后台在后台管理时有时候增加剧目需要封面路径，这个一定要有吗，没有就默认使用一张写有“暂无封面”的图片当作封面，把这个图中的封面路径改为非必须的

（附 1 张截图：后台新增剧目表单的封面路径字段）
- 产出与修改：导航“下载”改为弹出“敬请期待”弹窗（含关闭按钮、遮罩点击、Esc 关闭）；新增默认封面 zhu_no_cover.svg；后台新增/修改剧目的封面路径改为选填，留空自动使用默认图。

## 记录 22
- 时间：2026-12-13 22:05
- 大模型：DeepSeek-V4.1-Flash
- 提示词全文：

需要，需要你把提交物除了7都做好放入 "E:\GaoJiwangyesheji\24001010206-朱泊旭-青苹果\大作业提交物" 这个文件夹里
- 产出与修改：补齐第 8 项报告（按“学号-姓名”命名），恢复根目录 README/AGENTS，重新打包源码 zip，并提交推送 GitHub。
