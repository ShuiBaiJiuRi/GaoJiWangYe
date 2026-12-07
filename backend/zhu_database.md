# zhu_database.md — 数据库操作记录（追加写入，禁止覆盖已有内容）
# 要求：仅凭此文件即可在新机器上完整重建数据库

## 2026-11-30 建库（由 /api/db-test 连接成功时自动执行）

```sql
CREATE DATABASE IF NOT EXISTS zhu_greenapple DEFAULT CHARACTER SET utf8mb4;
```

## 2026-12-04 建表与测试数据（青苹果短剧，可重复执行：先 DROP 再建）

```sql
CREATE DATABASE IF NOT EXISTS zhu_greenapple DEFAULT CHARACTER SET utf8mb4;
USE zhu_greenapple;
DROP TABLE IF EXISTS zhu_category;
CREATE TABLE zhu_category (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_name VARCHAR(32) NOT NULL COMMENT '分类名称',
  zhu_sort INT DEFAULT 0 COMMENT '排序值，越小越靠前',
  PRIMARY KEY (id),
  UNIQUE KEY zhu_uk_category_name (zhu_name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '短剧分类表';
DROP TABLE IF EXISTS zhu_drama;
CREATE TABLE zhu_drama (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_title VARCHAR(128) NOT NULL COMMENT '剧名',
  zhu_cover VARCHAR(255) NOT NULL COMMENT '封面图相对路径（frontend/images 下）',
  zhu_category_id INT NOT NULL COMMENT '分类 id（关联 zhu_category.id）',
  zhu_tags VARCHAR(128) DEFAULT '' COMMENT '标签，英文逗号分隔',
  zhu_desc TEXT COMMENT '简介',
  zhu_episode_count INT DEFAULT 15 COMMENT '总集数',
  zhu_status TINYINT DEFAULT 1 COMMENT '状态：1 连载 / 2 完结',
  zhu_views INT DEFAULT 0 COMMENT '播放量',
  zhu_likes INT DEFAULT 0 COMMENT '点赞数',
  zhu_created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY zhu_idx_drama_category (zhu_category_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '短剧表';
DROP TABLE IF EXISTS zhu_episode;
CREATE TABLE zhu_episode (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_drama_id INT NOT NULL COMMENT '所属剧 id（关联 zhu_drama.id）',
  zhu_ep_no INT NOT NULL COMMENT '集数序号',
  zhu_duration VARCHAR(16) DEFAULT '01:30' COMMENT '单集时长',
  zhu_is_free TINYINT DEFAULT 1 COMMENT '是否免费：1 免费 / 0 锁定',
  PRIMARY KEY (id),
  UNIQUE KEY zhu_uk_episode_drama_no (zhu_drama_id, zhu_ep_no)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '短剧剧集表';
DROP TABLE IF EXISTS zhu_user;
CREATE TABLE zhu_user (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_username VARCHAR(32) NOT NULL COMMENT '用户名',
  zhu_password VARCHAR(100) NOT NULL COMMENT '密码（bcrypt 哈希）',
  zhu_email VARCHAR(64) DEFAULT '' COMMENT '邮箱',
  zhu_is_admin TINYINT DEFAULT 0 COMMENT '是否管理员：1 是 / 0 否',
  zhu_created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (id),
  UNIQUE KEY zhu_uk_user_username (zhu_username)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '用户表';
DROP TABLE IF EXISTS zhu_comment;
CREATE TABLE zhu_comment (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_drama_id INT NOT NULL COMMENT '剧 id（关联 zhu_drama.id）',
  zhu_user_id INT NOT NULL COMMENT '用户 id（关联 zhu_user.id）',
  zhu_content VARCHAR(500) NOT NULL COMMENT '评论内容',
  zhu_created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (id),
  KEY zhu_idx_comment_drama (zhu_drama_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '剧评表';
DROP TABLE IF EXISTS zhu_favorite;
CREATE TABLE zhu_favorite (
  id INT NOT NULL AUTO_INCREMENT COMMENT '主键',
  zhu_user_id INT NOT NULL COMMENT '用户 id（关联 zhu_user.id）',
  zhu_drama_id INT NOT NULL COMMENT '剧 id（关联 zhu_drama.id）',
  zhu_created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (id),
  UNIQUE KEY zhu_uk_favorite_user_drama (zhu_user_id, zhu_drama_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '收藏表';
INSERT INTO zhu_category (id, zhu_name, zhu_sort) VALUES
(1, '年代', 1),
(2, '都市', 2),
(3, '逆袭', 3),
(4, '玄幻', 4),
(5, '甜宠', 5),
(6, '家庭', 6),
(7, '古装', 7),
(8, '悬疑', 8);
INSERT INTO zhu_drama (id, zhu_title, zhu_cover, zhu_category_id, zhu_tags, zhu_desc, zhu_episode_count, zhu_status, zhu_views, zhu_likes, zhu_created_at) VALUES
(1, '重生1977：我在长白山赶山打猎', 'images/greenapple_hero.jpg', 1, '年代,命运翻盘,大男主,乡村', '重生回到1977年的长白山脚下，猎户之子苏铁背着老枪进山赶山。凭前世记忆避开雪崩、挖到百年参王，他带着全村做起了山货生意，日子越过越红火，一代山神的名号也从此传开。', 15, 2, 451000, 33000, NOW() - INTERVAL 6 DAY),
(2, '隐婚后我成了豪门团宠', 'images/fruit_apple.jpg', 5, '都市,甜宠,命运翻盘', '为了给弟弟凑手术费，林小夏和豪门继承人顾宴辰悄悄领证，约定一年后好聚好散。谁知隐婚的事被顾家老夫人察觉，她被接进老宅成了全家捧在手心的团宠，连高冷的顾先生也渐渐当了真。', 80, 1, 1280000, 96000, NOW() - INTERVAL 5 DAY),
(3, '赘婿逆袭十年', 'images/digital_headphones.jpg', 3, '都市,逆袭,大男主', '入赘林家三年，陈默受尽白眼，却在今夜亮明神秘投资人的身份。十年布局浮出水面，昔日看不起他的人排着队上门求合作，这一次他要把欠他的统统拿回来。', 60, 1, 890000, 52000, NOW() - INTERVAL 5 DAY),
(4, '山村小子进城记', 'images/digital_speaker.jpg', 1, '年代,家庭,励志', '1984年，山村青年赵铁柱背着蛇皮袋进城讨生活。从工地小工到个体户，再成为第一批万元户，他凭一股不服输的劲头在城里扎下根，又把乡亲们一个个带出了大山。', 36, 2, 320000, 21000, NOW() - INTERVAL 4 DAY),
(5, '神秘老板娘', 'images/fashion_backpack.jpg', 8, '悬疑,都市,大女主', '巷子深处新开的饭馆里，老板娘江离从不提自己的来历。熟客们渐渐发现，凡是吃过她那碗阳春面的人，心结都会慢慢解开。直到一个雨夜，警察走进了小店。', 24, 1, 750000, 44000, NOW() - INTERVAL 4 DAY),
(6, '玄门小师妹下山', 'images/fashion_sneakers.jpg', 4, '玄幻,大女主,命运翻盘', '玄门小师妹云穗被师父赶下山历练，一手符咒一手手机闯进红尘。降妖除魔之余，还要应付三位师兄的轮番寻找。山下世界很大，麻烦很多，但小师妹从不认怂。', 100, 1, 2100000, 150000, NOW() - INTERVAL 3 DAY),
(7, '农门长嫂有空间', 'images/beauty_skincare.jpg', 6, '年代,家庭,穿越', '农学硕士一朝穿越，成了山村里拖着三个弟妹的苦命长嫂。随身空间囤粮种田两不误，她用一双巧手撑起破败的家，把弟妹拉扯成人，还顺手捡了个落魄书生当相公。', 45, 2, 640000, 38000, NOW() - INTERVAL 3 DAY),
(8, '校花的高冷保镖', 'images/beverage_coffee.jpg', 3, '都市,逆袭,甜宠', '退役兵王叶辰受老战友临终所托，回国保护沈家校花沈清欢。白天他是低调的转学生，夜里是暗巷中的影子。追光灯下，高冷保镖的心一点点被融化。', 50, 1, 980000, 67000, NOW() - INTERVAL 2 DAY),
(9, '甜心房东与小租客', 'images/drink_bottle.jpg', 5, '都市,甜宠,搞笑', '房租减半、水电全包，房东苏甜甜的规矩只有一个：租客得陪她拍短视频营业。失业的江野为了省钱咬牙签约，一段鸡飞狗跳又暖心的合租日常就此开始。', 30, 1, 450000, 29000, NOW() - INTERVAL 1 DAY),
(10, '太子的现代生活', 'images/fruit_apple.jpg', 7, '古装,穿越,搞笑', '大胤太子南巡遇刺落水，睁眼已是千年之后的现代都市。没有圣旨没有太监，只有一部手机和好心的奶茶店店员。太子殿下学扫码、考驾照、送外卖，把现代生活过成了大型社死现场。', 40, 2, 560000, 35000, NOW());
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (1, 1, '01:30', 1),
  (1, 2, '01:30', 1),
  (1, 3, '01:30', 1),
  (1, 4, '01:30', 1),
  (1, 5, '01:30', 1),
  (1, 6, '01:30', 0),
  (1, 7, '01:30', 0),
  (1, 8, '01:30', 0),
  (1, 9, '01:30', 0),
  (1, 10, '01:30', 0),
  (1, 11, '01:30', 0),
  (1, 12, '01:30', 0),
  (1, 13, '01:30', 0),
  (1, 14, '01:30', 0),
  (1, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (2, 1, '01:30', 1),
  (2, 2, '01:30', 1),
  (2, 3, '01:30', 1),
  (2, 4, '01:30', 1),
  (2, 5, '01:30', 1),
  (2, 6, '01:30', 0),
  (2, 7, '01:30', 0),
  (2, 8, '01:30', 0),
  (2, 9, '01:30', 0),
  (2, 10, '01:30', 0),
  (2, 11, '01:30', 0),
  (2, 12, '01:30', 0),
  (2, 13, '01:30', 0),
  (2, 14, '01:30', 0),
  (2, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (3, 1, '01:30', 1),
  (3, 2, '01:30', 1),
  (3, 3, '01:30', 1),
  (3, 4, '01:30', 1),
  (3, 5, '01:30', 1),
  (3, 6, '01:30', 0),
  (3, 7, '01:30', 0),
  (3, 8, '01:30', 0),
  (3, 9, '01:30', 0),
  (3, 10, '01:30', 0),
  (3, 11, '01:30', 0),
  (3, 12, '01:30', 0),
  (3, 13, '01:30', 0),
  (3, 14, '01:30', 0),
  (3, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (4, 1, '01:30', 1),
  (4, 2, '01:30', 1),
  (4, 3, '01:30', 1),
  (4, 4, '01:30', 1),
  (4, 5, '01:30', 1),
  (4, 6, '01:30', 0),
  (4, 7, '01:30', 0),
  (4, 8, '01:30', 0),
  (4, 9, '01:30', 0),
  (4, 10, '01:30', 0),
  (4, 11, '01:30', 0),
  (4, 12, '01:30', 0),
  (4, 13, '01:30', 0),
  (4, 14, '01:30', 0),
  (4, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (5, 1, '01:30', 1),
  (5, 2, '01:30', 1),
  (5, 3, '01:30', 1),
  (5, 4, '01:30', 1),
  (5, 5, '01:30', 1),
  (5, 6, '01:30', 0),
  (5, 7, '01:30', 0),
  (5, 8, '01:30', 0),
  (5, 9, '01:30', 0),
  (5, 10, '01:30', 0),
  (5, 11, '01:30', 0),
  (5, 12, '01:30', 0),
  (5, 13, '01:30', 0),
  (5, 14, '01:30', 0),
  (5, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (6, 1, '01:30', 1),
  (6, 2, '01:30', 1),
  (6, 3, '01:30', 1),
  (6, 4, '01:30', 1),
  (6, 5, '01:30', 1),
  (6, 6, '01:30', 0),
  (6, 7, '01:30', 0),
  (6, 8, '01:30', 0),
  (6, 9, '01:30', 0),
  (6, 10, '01:30', 0),
  (6, 11, '01:30', 0),
  (6, 12, '01:30', 0),
  (6, 13, '01:30', 0),
  (6, 14, '01:30', 0),
  (6, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (7, 1, '01:30', 1),
  (7, 2, '01:30', 1),
  (7, 3, '01:30', 1),
  (7, 4, '01:30', 1),
  (7, 5, '01:30', 1),
  (7, 6, '01:30', 0),
  (7, 7, '01:30', 0),
  (7, 8, '01:30', 0),
  (7, 9, '01:30', 0),
  (7, 10, '01:30', 0),
  (7, 11, '01:30', 0),
  (7, 12, '01:30', 0),
  (7, 13, '01:30', 0),
  (7, 14, '01:30', 0),
  (7, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (8, 1, '01:30', 1),
  (8, 2, '01:30', 1),
  (8, 3, '01:30', 1),
  (8, 4, '01:30', 1),
  (8, 5, '01:30', 1),
  (8, 6, '01:30', 0),
  (8, 7, '01:30', 0),
  (8, 8, '01:30', 0),
  (8, 9, '01:30', 0),
  (8, 10, '01:30', 0),
  (8, 11, '01:30', 0),
  (8, 12, '01:30', 0),
  (8, 13, '01:30', 0),
  (8, 14, '01:30', 0),
  (8, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (9, 1, '01:30', 1),
  (9, 2, '01:30', 1),
  (9, 3, '01:30', 1),
  (9, 4, '01:30', 1),
  (9, 5, '01:30', 1),
  (9, 6, '01:30', 0),
  (9, 7, '01:30', 0),
  (9, 8, '01:30', 0),
  (9, 9, '01:30', 0),
  (9, 10, '01:30', 0),
  (9, 11, '01:30', 0),
  (9, 12, '01:30', 0),
  (9, 13, '01:30', 0),
  (9, 14, '01:30', 0),
  (9, 15, '01:30', 0);
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free) VALUES
  (10, 1, '01:30', 1),
  (10, 2, '01:30', 1),
  (10, 3, '01:30', 1),
  (10, 4, '01:30', 1),
  (10, 5, '01:30', 1),
  (10, 6, '01:30', 0),
  (10, 7, '01:30', 0),
  (10, 8, '01:30', 0),
  (10, 9, '01:30', 0),
  (10, 10, '01:30', 0),
  (10, 11, '01:30', 0),
  (10, 12, '01:30', 0),
  (10, 13, '01:30', 0),
  (10, 14, '01:30', 0),
  (10, 15, '01:30', 0);
INSERT INTO zhu_user (id, zhu_username, zhu_password, zhu_email, zhu_is_admin, zhu_created_at) VALUES
(1, 'admin', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'admin@example.com', 1, NOW() - INTERVAL 6 DAY),
(2, 'zhuboxu', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'zhuboxu@example.com', 0, NOW() - INTERVAL 5 DAY),
(3, 'xiaowang', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'xiaowang@example.com', 0, NOW() - INTERVAL 4 DAY),
(4, 'lisi', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'lisi@example.com', 0, NOW() - INTERVAL 3 DAY),
(5, 'wangwu', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'wangwu@example.com', 0, NOW() - INTERVAL 3 DAY),
(6, 'zhaoliu', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'zhaoliu@example.com', 0, NOW() - INTERVAL 2 DAY),
(7, 'qianqi', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'qianqi@example.com', 0, NOW() - INTERVAL 1 DAY),
(8, 'xiaomei', '$2b$10$xfIPkYtJ9Zbic3JNG7icP.p0OfnrjiJ82kTs.EZnwgPNYlqcjIQGq', 'xiaomei@example.com', 0, NOW());
INSERT INTO zhu_comment (zhu_drama_id, zhu_user_id, zhu_content, zhu_created_at) VALUES
(1, 3, '这剧追得停不下来，男主太帅了！', NOW() - INTERVAL 6 DAY),
(2, 4, '熬夜追平最新集，团宠剧情太甜了，女主可爱到犯规。', NOW() - INTERVAL 5 DAY),
(6, 5, '小师妹又飒又萌，特效也在线，强烈安利！', NOW() - INTERVAL 5 DAY),
(5, 2, '老板娘身份成谜，每集结尾都留钩子，编剧牛。', NOW() - INTERVAL 4 DAY),
(8, 6, '保镖打戏干脆利落，感情线也不拖沓，好评。', NOW() - INTERVAL 3 DAY),
(3, 7, '赘婿翻身看得真解气，就是更新太慢，等不及。', NOW() - INTERVAL 3 DAY),
(9, 8, '房东姐姐好温柔，日常轻喜剧，妥妥的下饭神剧。', NOW() - INTERVAL 2 DAY),
(7, 3, '空间种田设定太香了，长嫂一个人撑起全家。', NOW() - INTERVAL 2 DAY),
(1, 1, '年代感做得很足，道具和场景都用心了。', NOW() - INTERVAL 1 DAY),
(10, 4, '太子学用手机那几集笑死我了，欢乐下饭。', NOW() - INTERVAL 1 DAY),
(4, 5, '进城打拼的剧情很真实，励志不狗血。', NOW() - INTERVAL 12 HOUR),
(6, 8, '一口气追平，坐等更新！', NOW() - INTERVAL 6 HOUR);
INSERT INTO zhu_favorite (zhu_user_id, zhu_drama_id, zhu_created_at) VALUES
(2, 1, NOW() - INTERVAL 6 DAY),
(2, 6, NOW() - INTERVAL 5 DAY),
(3, 2, NOW() - INTERVAL 5 DAY),
(4, 6, NOW() - INTERVAL 4 DAY),
(5, 5, NOW() - INTERVAL 4 DAY),
(5, 8, NOW() - INTERVAL 3 DAY),
(6, 3, NOW() - INTERVAL 3 DAY),
(7, 8, NOW() - INTERVAL 2 DAY),
(8, 9, NOW() - INTERVAL 1 DAY),
(8, 10, NOW());
```

### 测试账号

- 所有测试用户密码均为 `Aa123456`（bcrypt 加密存储）。
- 管理员账号：`admin` / `Aa123456`（`zhu_is_admin=1`）。

## 2026-12-07 剧目类型字段（真人剧 / 漫剧 / AI剧，服务首页四栏目、分类页类型 tab 与榜单类型筛选）

```sql
USE zhu_greenapple;
ALTER TABLE zhu_drama
  ADD COLUMN zhu_type VARCHAR(10) NOT NULL DEFAULT 'real'
  COMMENT '剧目类型：real 真人剧 / comic 漫剧 / ai AI剧' AFTER zhu_category_id;

UPDATE zhu_drama SET zhu_type = 'real'  WHERE id IN (1, 2, 3, 4, 8);
UPDATE zhu_drama SET zhu_type = 'comic' WHERE id IN (6, 7, 10);
UPDATE zhu_drama SET zhu_type = 'ai'    WHERE id IN (5, 9);
```

执行结果（SELECT id, zhu_title, zhu_type FROM zhu_drama ORDER BY id）：

```sql
-- 1 重生1977：我在长白山赶山打猎  real
-- 2 隐婚后我成了豪门团宠        real
-- 3 赘婿逆袭十年                real
-- 4 山村小子进城记              real
-- 5 神秘老板娘                  ai
-- 6 玄门小师妹下山              comic
-- 7 农门长嫂有空间              comic
-- 8 校花的高冷保镖              real
-- 9 甜心房东与小租客            ai
-- 10 太子的现代生活             comic
```

## 2026-12-07 分类扩充至 24 个（照搬红果短剧）+ 剧目扩充至 41 部 + 新剧剧集

说明：另生成了 31 张竖版 SVG 封面文件 `frontend/images/zhu_cover_11.svg` ~ `zhu_cover_41.svg`（600×800，渐变底 + 剧名 + 类型 + 标签 + 全 N 集），随前端代码提交，不在 SQL 内。

```sql
USE zhu_greenapple;

-- 1. 分类：先改临时名绕过唯一键 zhu_uk_category_name，再改为正式名并补插 9~24
UPDATE zhu_category SET zhu_name = CONCAT('zhu_tmp_', id);

UPDATE zhu_category SET zhu_name = '爱情', zhu_sort = 1  WHERE id = 1;
UPDATE zhu_category SET zhu_name = '年代', zhu_sort = 2  WHERE id = 2;
UPDATE zhu_category SET zhu_name = '传奇', zhu_sort = 3  WHERE id = 3;
UPDATE zhu_category SET zhu_name = '成长', zhu_sort = 4  WHERE id = 4;
UPDATE zhu_category SET zhu_name = '家庭', zhu_sort = 5  WHERE id = 5;
UPDATE zhu_category SET zhu_name = '家族', zhu_sort = 6  WHERE id = 6;
UPDATE zhu_category SET zhu_name = '萌宝', zhu_sort = 7  WHERE id = 7;
UPDATE zhu_category SET zhu_name = '悬疑', zhu_sort = 8  WHERE id = 8;

INSERT INTO zhu_category (id, zhu_name, zhu_sort) VALUES
(9,  '惊悚', 9),
(10, '恐怖', 10),
(11, '志怪', 11),
(12, '古装', 12),
(13, '玄幻', 13),
(14, '奇幻', 14),
(15, '都市', 15),
(16, '青春', 16),
(17, '喜剧', 17),
(18, '科幻', 18),
(19, '灾难', 19),
(20, '战争', 20),
(21, '综艺', 21),
(22, '剧情', 22),
(23, '动作', 23),
(24, '冒险', 24);

-- 2. 原有 10 部剧重新归类
UPDATE zhu_drama SET zhu_category_id = 2  WHERE id = 1;   -- 重生1977 → 年代
UPDATE zhu_drama SET zhu_category_id = 1  WHERE id = 2;   -- 隐婚后我成了豪门团宠 → 爱情
UPDATE zhu_drama SET zhu_category_id = 15 WHERE id = 3;   -- 赘婿逆袭十年 → 都市
UPDATE zhu_drama SET zhu_category_id = 4  WHERE id = 4;   -- 山村小子进城记 → 成长
UPDATE zhu_drama SET zhu_category_id = 8  WHERE id = 5;   -- 神秘老板娘 → 悬疑
UPDATE zhu_drama SET zhu_category_id = 13 WHERE id = 6;   -- 玄门小师妹下山 → 玄幻
UPDATE zhu_drama SET zhu_category_id = 5  WHERE id = 7;   -- 农门长嫂有空间 → 家庭
UPDATE zhu_drama SET zhu_category_id = 16 WHERE id = 8;   -- 校花的高冷保镖 → 青春
UPDATE zhu_drama SET zhu_category_id = 1  WHERE id = 9;   -- 甜心房东与小租客 → 爱情
UPDATE zhu_drama SET zhu_category_id = 12 WHERE id = 10;  -- 太子的现代生活 → 古装

-- 3. 新增 31 部剧（id 11~41，封面为本地 SVG）
INSERT INTO zhu_drama
(id, zhu_title, zhu_cover, zhu_category_id, zhu_type, zhu_tags, zhu_desc, zhu_episode_count, zhu_status, zhu_views, zhu_likes, zhu_created_at) VALUES
(11, '闪婚后傅总宠上天', 'images/zhu_cover_11.svg', 1, 'real', '先婚后爱,甜宠,豪门', '一场意外闪婚，外卖女孩苏念嫁给了神秘富豪傅沉舟。婚后她才发现，这个冷面总裁不仅会做饭，还会在她被欺负时第一时间出现。', 85, 1, 2850000, 186000, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(12, '八零小福宝', 'images/zhu_cover_12.svg', 7, 'real', '萌宝,年代,团宠', '八零年代，被遗弃的小福宝被退伍军人一家收养。她带着前世记忆，帮养父母做小生意、躲灾祸，成了全家人的心头宝。', 72, 1, 1960000, 142000, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(13, '长嫂如母', 'images/zhu_cover_13.svg', 5, 'real', '家庭,年代,亲情', '丈夫意外离世后，年轻的长嫂独自撑起破碎的家，供小叔子读书、给小姑子置办嫁妆，用十年时间把一家人重新聚在一起。', 60, 2, 1320000, 96000, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(14, '穿书后我成了反派白月光', 'images/zhu_cover_14.svg', 14, 'comic', '穿书,逆袭,脑洞', '林晚穿进一本虐文，成了活不过三章的反派白月光。为了活下去，她疯狂改写剧情，却把冷血男主养成了黏人忠犬。', 90, 1, 2410000, 168000, DATE_SUB(NOW(), INTERVAL 8 DAY)),
(15, '我在末世开超市', 'images/zhu_cover_15.svg', 18, 'comic', '末世,经营,爽文', '末世降临，别人抢物资，陈默却觉醒了超市系统。货架上每天刷新物资，他用一包泡面换来了整个基地的尊重。', 66, 2, 1780000, 121000, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(16, '戏精王妃要休夫', 'images/zhu_cover_16.svg', 12, 'real', '古装,喜剧,打脸', '相府嫡女被迫嫁给纨绔王爷，大婚当夜她就递上休书。两人从互相拆台到并肩破局，把一桩桩宫廷阴谋演成了喜剧。', 78, 1, 2120000, 154000, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(17, '午夜直播间', 'images/zhu_cover_17.svg', 9, 'ai', '惊悚,悬疑,反转', '午夜十二点，一档无人观看的直播间突然涌入十万观众。主播每完成一个任务，就会有人离奇失踪，而规则正一条条指向她自己。', 40, 2, 980000, 73000, DATE_SUB(NOW(), INTERVAL 14 DAY)),
(18, '我的AI女友会读心', 'images/zhu_cover_18.svg', 18, 'ai', 'AI,甜宠,科幻', '程序员周然买回一台新款陪伴机器人，却发现她能听见自己的心声。一个不会说谎的AI，和一个习惯隐藏心事的年轻人，开始了一段奇妙同居。', 52, 1, 1650000, 118000, DATE_SUB(NOW(), INTERVAL 16 DAY)),
(19, '重启1998', 'images/zhu_cover_19.svg', 2, 'real', '年代,创业,逆袭', '中年破产的周海一觉醒来回到1998年。靠着记忆里的时代红利，他从街边小摊做起，弥补遗憾，也重新遇见了年轻时的爱人。', 88, 1, 3050000, 208000, DATE_SUB(NOW(), INTERVAL 18 DAY)),
(20, '战神归来护崽', 'images/zhu_cover_20.svg', 23, 'real', '战神,萌宝,热血', '退役兵王顾北归乡，只想守着女儿过平静日子。可当孩子被欺负、家人被威胁，他不得不再度出手，揭开当年那场任务的真相。', 70, 2, 2680000, 176000, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(21, '小镇悬案录', 'images/zhu_cover_21.svg', 8, 'ai', '悬疑,推理,单元剧', '返乡警校生与老刑警搭档，在小镇接连破获看似无关的怪案。每个案子背后，都藏着二十年前那场大火的碎片。', 36, 2, 860000, 64000, DATE_SUB(NOW(), INTERVAL 22 DAY)),
(22, '狐妖大人的契约妻', 'images/zhu_cover_22.svg', 11, 'comic', '志怪,古装,虐恋', '为救病重母亲，少女阿萤与深山狐妖签下三年契约。她以为自己只是筹码，却不知狐妖等这一纸婚约，已经等了六百年。', 64, 1, 1540000, 109000, DATE_SUB(NOW(), INTERVAL 24 DAY)),
(23, '废柴逆袭成球王', 'images/zhu_cover_23.svg', 16, 'real', '青春,热血,逆袭', '被校队除名的少年意外获得一位老教练的点拨，从替补席一路踢进职业联赛。他用一粒粒进球，回应所有看轻他的人。', 58, 2, 1280000, 92000, DATE_SUB(NOW(), INTERVAL 26 DAY)),
(24, '全家穿越去逃荒', 'images/zhu_cover_24.svg', 19, 'comic', '穿越,灾荒,种田', '一家五口连人带房穿越到灾荒年代。别人逃荒要饭，他们靠着现代农机和种田经验，硬是把荒村经营成了富庶粮仓。', 75, 1, 1890000, 131000, DATE_SUB(NOW(), INTERVAL 28 DAY)),
(25, '和顶流隐婚的日子', 'images/zhu_cover_25.svg', 15, 'real', '都市,娱乐圈,隐婚', '籍籍无名的小编导与顶流影帝被迫隐婚。白天在片场互相嫌弃，晚上回家却要面对同一张餐桌和一屋子的秘密。', 82, 1, 2360000, 165000, DATE_SUB(NOW(), INTERVAL 30 DAY)),
(26, '九零后妈的幸福生活', 'images/zhu_cover_26.svg', 5, 'real', '家庭,年代,温情', '九零年代，年轻姑娘嫁给带着两个孩子的鳏夫。她用耐心和烟火气，一点点融化继子女的防备，也把日子过成了邻里羡慕的模样。', 56, 2, 1150000, 84000, DATE_SUB(NOW(), INTERVAL 32 DAY)),
(27, '我在古代开外卖', 'images/zhu_cover_27.svg', 17, 'comic', '古装,喜剧,美食', '穿越到古代的小厨师开起了全城第一家外卖铺。从街边小摊到皇宫御膳，他用一道道家常菜搅动了整个京城。', 48, 1, 1420000, 101000, DATE_SUB(NOW(), INTERVAL 34 DAY)),
(28, '深海救援', 'images/zhu_cover_28.svg', 19, 'ai', '灾难,救援,群像', '深海钻井平台突发事故，一支临时组建的救援队潜入海底。面对不断坍塌的结构和有限的氧气，每个人都在做最后的抉择。', 32, 2, 760000, 57000, DATE_SUB(NOW(), INTERVAL 36 DAY)),
(29, '烈焰军校', 'images/zhu_cover_29.svg', 20, 'real', '战争,热血,成长', '战火中的军校里，一群少年从互相看不顺眼到并肩作战。他们在一次次演习与实战中，成长为真正的军人。', 68, 1, 1720000, 124000, DATE_SUB(NOW(), INTERVAL 38 DAY)),
(30, '超能少女守护计划', 'images/zhu_cover_30.svg', 18, 'comic', '超能力,校园,守护', '普通高中生突然觉醒念动力，被神秘组织盯上。她一边隐藏身份参加考试，一边和同伴守护着这座看似平静的城市。', 62, 1, 1580000, 113000, DATE_SUB(NOW(), INTERVAL 40 DAY)),
(31, '婚姻的裂缝', 'images/zhu_cover_31.svg', 22, 'real', '剧情,婚姻,现实', '一对结婚十年的夫妻，在一次意外后开始重新审视彼此。柴米油盐下的裂痕、沉默与误解，被一点点摊开在阳光下。', 44, 2, 990000, 71000, DATE_SUB(NOW(), INTERVAL 42 DAY)),
(32, '极限追凶', 'images/zhu_cover_32.svg', 23, 'real', '动作,警匪,追凶', '刑警队长追查一桩连环案，线索却指向多年前的旧案。真凶始终走在前面，而他能依靠的，只有一枚被遗忘的指纹。', 54, 1, 1340000, 97000, DATE_SUB(NOW(), INTERVAL 44 DAY)),
(33, '荒岛求生100天', 'images/zhu_cover_33.svg', 24, 'ai', '冒险,求生,成长', '一场海难后，六个陌生人被困荒岛。他们必须学会取火、捕鱼、搭建庇护所，也要面对彼此之间逐渐失控的信任危机。', 38, 2, 880000, 66000, DATE_SUB(NOW(), INTERVAL 46 DAY)),
(34, '我的姐姐是顶流', 'images/zhu_cover_34.svg', 16, 'real', '青春,校园,亲情', '普通高中生突然发现，新转来的同桌竟是隐姓埋名体验生活的顶流姐姐。从此，他的校园生活被粉丝、狗仔和一场场乌龙填满。', 50, 1, 1210000, 88000, DATE_SUB(NOW(), INTERVAL 48 DAY)),
(35, '大宋小仵作', 'images/zhu_cover_35.svg', 8, 'comic', '古装,探案,悬疑', '大宋年间，天赋异禀的小仵作与冷面捕头联手，从一具无名尸查起，牵出震动朝野的连环奇案。', 70, 1, 2040000, 148000, DATE_SUB(NOW(), INTERVAL 50 DAY)),
(36, '甜蜜合租日记', 'images/zhu_cover_36.svg', 1, 'real', '爱情,都市,合租', '两个生活习惯完全相反的年轻人被迫合租。一个爱熬夜，一个早睡早起；一个厨房杀手，一个美食博主，争吵中慢慢住进了彼此心里。', 46, 2, 1080000, 79000, DATE_SUB(NOW(), INTERVAL 52 DAY)),
(37, '重返十八岁', 'images/zhu_cover_37.svg', 16, 'real', '青春,重生,校园', '三十八岁的职场人重回高三教室。这一次，他不想再错过高考，也不想再错过那个坐在窗边的女孩。', 64, 1, 1950000, 139000, DATE_SUB(NOW(), INTERVAL 54 DAY)),
(38, '传奇掌柜', 'images/zhu_cover_38.svg', 3, 'comic', '传奇,经商,逆袭', '清末小镇，一个跑堂伙计靠着诚信和胆识，从一间破旧杂货铺做到南北通商的大掌柜，也见证了一个时代的兴衰。', 58, 2, 1460000, 105000, DATE_SUB(NOW(), INTERVAL 56 DAY)),
(39, '豪门家族的秘密', 'images/zhu_cover_39.svg', 6, 'real', '家族,豪门,权谋', '一场遗产争夺，让分散多年的家族成员重新聚首。老宅里藏着的秘密，足以颠覆每个人对上一辈的全部认知。', 76, 1, 1860000, 132000, DATE_SUB(NOW(), INTERVAL 58 DAY)),
(40, '恐怖游轮之夜', 'images/zhu_cover_40.svg', 10, 'ai', '恐怖,密闭空间,反转', '一艘深夜起航的游轮驶入浓雾，乘客开始一个接一个消失。想要活下去，就必须先弄清楚这艘船真正的目的地。', 34, 2, 720000, 53000, DATE_SUB(NOW(), INTERVAL 60 DAY)),
(41, '爆笑综艺局', 'images/zhu_cover_41.svg', 21, 'real', '综艺,喜剧,群像', '一档濒临停播的综艺节目，来了一群不按套路出牌的新人。他们用最离谱的方式救活了节目，也闹出了一连串笑话。', 30, 1, 680000, 49000, DATE_SUB(NOW(), INTERVAL 62 DAY));

-- 4. 新剧各插 15 集（时长 01:30，前 5 集免费）
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free)
SELECT d.id, t.n, '01:30', IF(t.n <= 5, 1, 0)
FROM zhu_drama d
JOIN (
  SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
  UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10
  UNION ALL SELECT 11 UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15
) t
WHERE d.id BETWEEN 11 AND 41;
```

执行结果：分类 24 个、剧目 41 部、剧集 615 条。

## 2026-12-07 补齐单剧分类（每个分类至少 2 部，新增 id 42~55）

说明：统计各分类剧目数后，为仅 1 部剧的 14 个分类（传奇/成长/家族/萌宝/惊悚/恐怖/志怪/玄幻/奇幻/喜剧/战争/综艺/剧情/冒险）各补 1 部，并生成对应封面 `frontend/images/zhu_cover_42.svg` ~ `zhu_cover_55.svg`。

```sql
USE zhu_greenapple;

INSERT INTO zhu_drama
(id, zhu_title, zhu_cover, zhu_category_id, zhu_type, zhu_tags, zhu_desc, zhu_episode_count, zhu_status, zhu_views, zhu_likes, zhu_created_at) VALUES
(42, '百年药香', 'images/zhu_cover_42.svg', 3, 'real', '传奇,家国,年代', '清末药铺学徒沈怀仁守着祖传的一张药方，从被人欺压的小伙计做到南北闻名的药商。乱世之中，他护住的不只是生意，还有一城人的性命。', 62, 1, 1680000, 121000, DATE_SUB(NOW(), INTERVAL 13 DAY)),
(43, '实习生进化论', 'images/zhu_cover_43.svg', 4, 'real', '成长,职场,励志', '名校毕业的实习生第一天就被安排做最琐碎的活。她把每一次被否定都记在本子上，一年后，那些本子成了她升职的最好证明。', 54, 1, 1420000, 98000, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(44, '四房人家', 'images/zhu_cover_44.svg', 6, 'real', '家族,豪门,群像', '老爷子一纸遗嘱，让分散在四方的四房人家重新聚到老宅。表面和睦的饭桌下，藏着各自几十年的委屈与算计。', 74, 2, 1760000, 126000, DATE_SUB(NOW(), INTERVAL 11 DAY)),
(45, '我家萌宝是锦鲤', 'images/zhu_cover_45.svg', 7, 'real', '萌宝,福气,甜宠', '单亲妈妈捡回一个奶声奶气的小男孩，从此好运接连不断。她以为是运气，直到发现孩子总能提前说出将要发生的事。', 68, 1, 2010000, 147000, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(46, '第七位乘客', 'images/zhu_cover_46.svg', 9, 'ai', '惊悚,悬疑,密室', '末班地铁只有六名乘客，广播却报出七个到站名字。每过一站，就少一个人，而剩下的人开始怀疑自己是否真的存在。', 30, 2, 920000, 68000, DATE_SUB(NOW(), INTERVAL 9 DAY)),
(47, '旧楼404', 'images/zhu_cover_47.svg', 10, 'ai', '恐怖,灵异,反转', '刚搬进旧楼的女孩发现，走廊尽头那扇门每晚都会自己打开。邻居说那间屋子空了很多年，可她的快递却总被送进404。', 28, 2, 780000, 58000, DATE_SUB(NOW(), INTERVAL 8 DAY)),
(48, '山神庙的守夜人', 'images/zhu_cover_48.svg', 11, 'comic', '志怪,民俗,悬疑', '深山小村有座荒废的山神庙，每逢雨夜总有人听见钟声。回乡守夜的年轻人发现，敲钟的并不是人。', 44, 1, 1130000, 82000, DATE_SUB(NOW(), INTERVAL 7 DAY)),
(49, '灵根觉醒', 'images/zhu_cover_49.svg', 13, 'comic', '玄幻,修仙,热血', '被判定为废灵根的少年，在一次雷劫中觉醒了失传千年的上古灵根。宗门争抢、秘境开启，他的修行之路才刚刚开始。', 80, 1, 2240000, 159000, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(50, '我的影子会说话', 'images/zhu_cover_50.svg', 14, 'comic', '奇幻,校园,轻喜', '转学第一天，男生发现自己的影子会开口吐槽。更离谱的是，这个影子知道所有人的秘密，包括隔壁班女孩的心事。', 50, 1, 1390000, 99000, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(51, '相亲三十六计', 'images/zhu_cover_51.svg', 17, 'real', '喜剧,都市,爱情', '被家里催婚的两个人被迫连续相亲，为了摆脱对方各出奇招。三十六计用尽之后，他们才发现最难对付的其实是自己的心。', 46, 2, 1260000, 91000, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(52, '雪线之上', 'images/zhu_cover_52.svg', 20, 'real', '战争,热血,牺牲', '雪线哨所里，一支运输小队要在暴风雪中把物资送到前线。他们在缺氧与严寒中前行，也在一次次抉择中明白了坚守的意义。', 56, 1, 1580000, 114000, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(53, '整活吧！兄弟', 'images/zhu_cover_53.svg', 21, 'real', '综艺,爆笑,真人秀', '六个性格迥异的年轻人被困在一座民宿里，每天接受一个离谱任务。没有剧本，只有不断失控的场面和笑到停不下来的夜晚。', 26, 1, 640000, 47000, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(54, '父亲的旧船票', 'images/zhu_cover_54.svg', 22, 'real', '剧情,亲情,现实', '整理父亲遗物时，女儿发现一张泛黄的船票。顺着这张票，她走进父亲从未提起的年轻时代，也重新认识了这个沉默了一辈子的男人。', 42, 2, 970000, 72000, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(55, '秘境寻踪', 'images/zhu_cover_55.svg', 24, 'ai', '冒险,探秘,奇幻', '一张残缺的地图把三个陌生人带到无人踏足的雨林深处。他们要找的不只是传说中的遗迹，还有各自失踪多年的亲人。', 36, 1, 1050000, 79000, NOW());

-- 新剧各插 15 集（时长 01:30，前 5 集免费）
INSERT INTO zhu_episode (zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free)
SELECT d.id, t.n, '01:30', IF(t.n <= 5, 1, 0)
FROM zhu_drama d
JOIN (
  SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
  UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10
  UNION ALL SELECT 11 UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15
) t
WHERE d.id BETWEEN 42 AND 55;

-- 复核：每个分类的剧目数（均 >= 2）
SELECT c.id, c.zhu_name, COUNT(d.id) AS n
FROM zhu_category c LEFT JOIN zhu_drama d ON d.zhu_category_id = c.id
GROUP BY c.id, c.zhu_name ORDER BY c.zhu_sort;
```

执行结果：分类 24 个（每类 ≥ 2 部）、剧目 55 部、剧集 825 条。
