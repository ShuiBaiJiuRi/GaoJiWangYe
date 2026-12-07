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
