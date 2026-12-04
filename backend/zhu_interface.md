# zhu_interface.md — 接口记录（追加写入，禁止覆盖已有内容）

## 1. POST /api/db-test（数据库连接测试）
- 修改时间：2026-11-30
- 请求参数（JSON body）：
  { "zhu_user": "root", "zhu_pass": "Zbx20051001", "zhu_host": "localhost" }
- 成功响应示例：
  {
    "code": 0,
    "msg": "数据库连接成功",
    "data": {
      "zhu_version": "8.0.30",
      "zhu_database": "zhu_greenapple",
      "zhu_databases": ["mysql", "zhu_greenapple"]
    }
  }
- 失败响应示例（密码错误）：
  {
    "code": 1,
    "msg": "用户名或密码错误（MySQL 拒绝访问）",
    "data": { "zhu_error_code": "ER_ACCESS_DENIED_ERROR" }
  }
- 失败响应示例（凭据为空）：
  { "code": 2, "msg": "用户名和密码不能为空", "data": null }

## 2. GET /api/category/list
- 修改时间：2026-12-04
- 请求参数：无
- 请求示例：curl http://localhost:8206/api/category/list
- 成功响应示例（8 个分类按 zhu_sort 升序）：
  {
    "code": 0,
    "msg": "获取分类列表成功",
    "data": {
      "list": [
        { "id": 1, "zhu_name": "年代", "zhu_sort": 1 },
        { "id": 2, "zhu_name": "都市", "zhu_sort": 2 },
        { "id": 3, "zhu_name": "逆袭", "zhu_sort": 3 },
        { "id": 4, "zhu_name": "玄幻", "zhu_sort": 4 },
        { "id": 5, "zhu_name": "甜宠", "zhu_sort": 5 },
        { "id": 6, "zhu_name": "家庭", "zhu_sort": 6 },
        { "id": 7, "zhu_name": "古装", "zhu_sort": 7 },
        { "id": 8, "zhu_name": "悬疑", "zhu_sort": 8 }
      ]
    }
  }

## 3. GET /api/drama/list
- 修改时间：2026-12-04
- 请求参数（URL query）：category_id（可选，分类 id）、page（默认 1，≥1）、size（默认 8，钳制 1-50）
- 请求示例：curl "http://localhost:8206/api/drama/list?category_id=3&page=1&size=3"
- 成功响应示例（LEFT JOIN 分类取 zhu_category_name；列表按上架时间倒序）：
  {
    "code": 0,
    "msg": "获取剧目列表成功",
    "data": {
      "list": [
        {
          "id": 8,
          "zhu_title": "校花的高冷保镖",
          "zhu_cover": "images/beverage_coffee.jpg",
          "zhu_category_id": 3,
          "zhu_tags": "都市,逆袭,甜宠",
          "zhu_desc": "退役兵王叶辰受老战友临终所托，回国保护沈家校花沈清欢……",
          "zhu_episode_count": 50,
          "zhu_status": 1,
          "zhu_views": 980000,
          "zhu_likes": 67000,
          "zhu_created_at": "2026-12-02 14:33:26",
          "zhu_category_name": "逆袭"
        },
        {
          "id": 3,
          "zhu_title": "赘婿逆袭十年",
          "zhu_cover": "images/digital_headphones.jpg",
          "zhu_category_id": 3,
          "zhu_tags": "都市,逆袭,大男主",
          "zhu_desc": "入赘林家三年，陈默受尽白眼，却在今夜亮明神秘投资人的身份……",
          "zhu_episode_count": 60,
          "zhu_status": 1,
          "zhu_views": 890000,
          "zhu_likes": 52000,
          "zhu_created_at": "2026-11-29 14:33:26",
          "zhu_category_name": "逆袭"
        }
      ],
      "total": 2,
      "page": 1,
      "size": 3
    }
  }

## 4. GET /api/drama/detail
- 修改时间：2026-12-04
- 请求参数（URL query）：id（必填，剧目 id）
- 请求示例：curl "http://localhost:8206/api/drama/detail?id=1"
- 成功响应示例（zhu_episode_list 实际返回全部 15 集，此处节选前 2 集）：
  {
    "code": 0,
    "msg": "获取剧目详情成功",
    "data": {
      "id": 1,
      "zhu_title": "重生1977：我在长白山赶山打猎",
      "zhu_cover": "images/greenapple_hero.jpg",
      "zhu_category_id": 1,
      "zhu_tags": "年代,命运翻盘,大男主,乡村",
      "zhu_desc": "重生回到1977年的长白山脚下，猎户之子苏铁背着老枪进山赶山……",
      "zhu_episode_count": 15,
      "zhu_status": 2,
      "zhu_views": 451000,
      "zhu_likes": 33000,
      "zhu_created_at": "2026-11-28 14:33:26",
      "zhu_category_name": "年代",
      "zhu_episode_list": [
        { "id": 1, "zhu_drama_id": 1, "zhu_ep_no": 1, "zhu_duration": "01:30", "zhu_is_free": 1 },
        { "id": 2, "zhu_drama_id": 1, "zhu_ep_no": 2, "zhu_duration": "01:30", "zhu_is_free": 1 }
      ],
      "zhu_comment_count": 2,
      "zhu_favorite_count": 1,
      "zhu_related": [
        {
          "id": 4,
          "zhu_title": "山村小子进城记",
          "zhu_cover": "images/digital_speaker.jpg",
          "zhu_category_id": 1,
          "zhu_episode_count": 36,
          "zhu_status": 2,
          "zhu_views": 320000,
          "zhu_likes": 21000
        }
      ]
    }
  }
- 失败响应示例（id 缺失或剧目不存在）：
  { "code": 1, "msg": "剧目不存在", "data": null }

## 5. GET /api/drama/search
- 修改时间：2026-12-04
- 请求参数（URL query）：kw（关键词，LIKE 匹配 zhu_title/zhu_tags/zhu_desc；为空返回空列表）、page（默认 1）、size（默认 8，钳制 1-50）
- 请求示例：curl "http://localhost:8206/api/drama/search?kw=%E9%80%86%E8%A2%AD&page=1"（即 kw=逆袭）
- 成功响应示例：
  {
    "code": 0,
    "msg": "搜索成功",
    "data": {
      "list": [
        {
          "id": 8,
          "zhu_title": "校花的高冷保镖",
          "zhu_cover": "images/beverage_coffee.jpg",
          "zhu_category_id": 3,
          "zhu_tags": "都市,逆袭,甜宠",
          "zhu_desc": "退役兵王叶辰受老战友临终所托……",
          "zhu_episode_count": 50,
          "zhu_status": 1,
          "zhu_views": 980000,
          "zhu_likes": 67000,
          "zhu_created_at": "2026-12-02 14:33:26",
          "zhu_category_name": "逆袭"
        },
        {
          "id": 3,
          "zhu_title": "赘婿逆袭十年",
          "zhu_cover": "images/digital_headphones.jpg",
          "zhu_category_id": 3,
          "zhu_tags": "都市,逆袭,大男主",
          "zhu_desc": "入赘林家三年，陈默受尽白眼……",
          "zhu_episode_count": 60,
          "zhu_status": 1,
          "zhu_views": 890000,
          "zhu_likes": 52000,
          "zhu_created_at": "2026-11-29 14:33:26",
          "zhu_category_name": "逆袭"
        }
      ],
      "total": 2,
      "page": 1,
      "size": 8
    }
  }
- kw 为空时响应示例：
  { "code": 0, "msg": "搜索关键词为空", "data": { "list": [], "total": 0, "page": 1, "size": 8 } }

## 6. GET /api/drama/rank
- 修改时间：2026-12-04
- 请求参数（URL query）：type=hot|new|finish（默认 hot；hot=按 zhu_views 降序，new=按 zhu_created_at 降序，finish=完结 zhu_status=2 且按 zhu_views 降序）、size（默认 10，钳制 1-50）
- 请求示例：curl "http://localhost:8206/api/drama/rank?type=hot&size=10"
- 成功响应示例（实际返回 10 条，此处节选前 2 条）：
  {
    "code": 0,
    "msg": "获取榜单成功",
    "data": {
      "list": [
        {
          "id": 6,
          "zhu_title": "玄门小师妹下山",
          "zhu_cover": "images/fashion_sneakers.jpg",
          "zhu_category_id": 4,
          "zhu_episode_count": 100,
          "zhu_status": 1,
          "zhu_views": 2100000,
          "zhu_likes": 150000
        },
        {
          "id": 2,
          "zhu_title": "隐婚后我成了豪门团宠",
          "zhu_cover": "images/fruit_apple.jpg",
          "zhu_category_id": 5,
          "zhu_episode_count": 80,
          "zhu_status": 1,
          "zhu_views": 1280000,
          "zhu_likes": 96000
        }
      ]
    }
  }
- 失败响应示例（type 非法）：
  { "code": 1, "msg": "榜单类型无效（仅支持 hot/new/finish）", "data": null }

## 7. POST /api/drama/like
- 修改时间：2026-12-04
- 请求参数（JSON body）：{ "id": 1 }
- 请求示例：curl -X POST -H "Content-Type: application/json" -d "{\"id\":1}" http://localhost:8206/api/drama/like
- 成功响应示例：
  { "code": 0, "msg": "点赞成功", "data": { "zhu_likes": 33001 } }
- 失败响应示例（id 缺失或剧目不存在）：
  { "code": 1, "msg": "剧目不存在", "data": null }

## 8. POST /api/user/register
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_username（3-20 位字母/数字/下划线）、zhu_password（≥6 位）、zhu_email（标准邮箱格式）
- 请求示例：curl -X POST -H "Content-Type: application/json" -d "{\"zhu_username\":\"glm_test206\",\"zhu_password\":\"Aa123456\",\"zhu_email\":\"glm206@example.com\"}" http://localhost:8206/api/user/register
- 成功响应示例：
  { "code": 0, "msg": "注册成功", "data": { "id": 9, "zhu_username": "glm_test206" } }
- 失败响应示例：
  { "code": 1, "msg": "用户名已存在", "data": null }
  { "code": 1, "msg": "用户名需为 3-20 位字母、数字或下划线", "data": null }
  { "code": 1, "msg": "密码至少 6 位", "data": null }
  { "code": 1, "msg": "邮箱格式不正确", "data": null }

## 9. POST /api/user/login
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_username、zhu_password（明文提交，服务端 bcrypt.compareSync 校验，成功签发随机 hex token）
- 请求示例：curl -X POST -H "Content-Type: application/json" -d "{\"zhu_username\":\"admin\",\"zhu_password\":\"Aa123456\"}" http://localhost:8206/api/user/login
- 成功响应示例：
  {
    "code": 0,
    "msg": "登录成功",
    "data": {
      "token": "5c464fb3dd1a75a788092964c698f7937157eb4c8c557fae",
      "zhu_user": {
        "id": 1,
        "zhu_username": "admin",
        "zhu_email": "admin@example.com",
        "zhu_is_admin": 1
      }
    }
  }
- 失败响应示例：
  { "code": 1, "msg": "用户名或密码错误", "data": null }

## 10. GET /api/user/profile（需 token）
- 修改时间：2026-12-04
- 请求参数：无；请求头 Authorization: Bearer <登录返回的 token>
- 请求示例：curl -H "Authorization: Bearer 5c464fb3dd1a75a788092964c698f7937157eb4c8c557fae" http://localhost:8206/api/user/profile
- 成功响应示例：
  {
    "code": 0,
    "msg": "获取个人信息成功",
    "data": {
      "id": 1,
      "zhu_username": "admin",
      "zhu_email": "admin@example.com",
      "zhu_is_admin": 1,
      "zhu_created_at": "2026-11-28 14:33:26",
      "zhu_favorite_count": 0
    }
  }
- 失败响应示例（未带或 token 无效）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 11. GET /api/comment/list
- 修改时间：2026-12-04
- 请求参数（URL query）：drama_id（必填）、page（默认 1）、size（默认 10，钳制 1-50）
- 请求示例：curl "http://localhost:8206/api/comment/list?drama_id=1&page=1&size=5"
- 成功响应示例（JOIN zhu_user 取用户名，按评论时间倒序）：
  {
    "code": 0,
    "msg": "获取评论列表成功",
    "data": {
      "list": [
        {
          "id": 13,
          "zhu_content": "接口联调测试：长白山赶山题材太带感了，追剧！",
          "zhu_created_at": "2026-12-04 14:43:30",
          "zhu_user_id": 1,
          "zhu_username": "admin"
        },
        {
          "id": 9,
          "zhu_content": "年代感做得很足，道具和场景都用心了。",
          "zhu_created_at": "2026-12-03 14:33:26",
          "zhu_user_id": 1,
          "zhu_username": "admin"
        }
      ],
      "total": 3
    }
  }
- 失败响应示例（drama_id 缺失或非法）：
  { "code": 1, "msg": "剧目不存在", "data": null }

## 12. POST /api/comment/add（需 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_drama_id、zhu_content（1-500 字）
- 请求示例：curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d "{\"zhu_drama_id\":1,\"zhu_content\":\"这剧太上头了！\"}" http://localhost:8206/api/comment/add
- 成功响应示例：
  { "code": 0, "msg": "发表评论成功", "data": { "id": 13 } }
- 失败响应示例（内容为空或超 500 字）：
  { "code": 1, "msg": "评论内容需为 1-500 字", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 13. POST /api/favorite/toggle（需 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_drama_id（已收藏则删除、未收藏则插入）
- 请求示例：curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d "{\"zhu_drama_id\":2}" http://localhost:8206/api/favorite/toggle
- 成功响应示例（收藏）：
  { "code": 0, "msg": "收藏成功", "data": { "zhu_favorited": true, "zhu_favorite_count": 2 } }
- 成功响应示例（再次请求即取消收藏）：
  { "code": 0, "msg": "已取消收藏", "data": { "zhu_favorited": false, "zhu_favorite_count": 1 } }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 14. GET /api/favorite/list（需 token）
- 修改时间：2026-12-04
- 请求参数：无；请求头 Authorization: Bearer <token>
- 请求示例：curl -H "Authorization: Bearer <token>" http://localhost:8206/api/favorite/list
- 成功响应示例（JOIN zhu_drama 取剧目卡片字段，按收藏时间倒序）：
  {
    "code": 0,
    "msg": "获取收藏列表成功",
    "data": {
      "list": [
        {
          "id": 2,
          "zhu_title": "隐婚后我成了豪门团宠",
          "zhu_cover": "images/fruit_apple.jpg",
          "zhu_episode_count": 80,
          "zhu_views": 1280000
        }
      ]
    }
  }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }
