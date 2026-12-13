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

## 7.1 POST /api/drama/unlike
- 修改时间：2026-12-07
- 用途：取消点赞（前端再次点击已点亮的点赞按钮时调用），zhu_likes 减 1，最低为 0
- 请求参数（JSON body）：{ "id": 1 }
- 请求示例：curl -X POST -H "Content-Type: application/json" -d "{\"id\":1}" http://localhost:8206/api/drama/unlike
- 成功响应示例（返回最新点赞数）：
  { "code": 0, "msg": "已取消点赞", "data": { "zhu_likes": 186002 } }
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

## 12.1 POST /api/comment/del（需 token）

- 修改时间：2026-12-07
- 用途：删除评论（仅能删除本人发表的评论，后端按 token 中的用户 id 校验归属）
- 请求头：Authorization: Bearer {token}
- 请求参数（JSON body）：{ "id": 19 }
- 请求示例：curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer xxx" -d "{\"id\":19}" http://localhost:8206/api/comment/del
- 成功响应示例：
  { "code": 0, "msg": "评论已删除", "data": { "id": 19 } }
- 失败响应示例（评论不存在或非本人评论）：
  { "code": 1, "msg": "评论不存在或只能删除自己的评论", "data": null }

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

## 15. GET /api/admin/drama/list（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：kw（可选，LIKE 匹配 zhu_title/zhu_tags）、page（默认 1，≥1）、size（默认 8，钳制 1-50）
- 请求示例：curl -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/drama/list?page=1&size=2"
- 成功响应示例（LEFT JOIN zhu_category 取 zhu_category_name，按上架时间倒序；实测节选，共 10 条）：
  {
    "code": 0,
    "msg": "获取剧目列表成功",
    "data": {
      "list": [
        {
          "id": 10,
          "zhu_title": "太子的现代生活",
          "zhu_cover": "images/fruit_apple.jpg",
          "zhu_category_id": 7,
          "zhu_tags": "古装,穿越,搞笑",
          "zhu_desc": "大胤太子南巡遇刺落水，睁眼已是千年之后的现代都市。没有圣旨没有太监，只有一部手机和好心的奶茶店店员。太子殿下学扫码、考驾照、送外卖，把现代生活过成了大型社死现场。",
          "zhu_episode_count": 40,
          "zhu_status": 2,
          "zhu_views": 560000,
          "zhu_likes": 35000,
          "zhu_created_at": "2026-12-04 14:33:26",
          "zhu_category_name": "古装"
        }
      ],
      "total": 10
    }
  }
- 失败响应示例（未登录 / token 无效，实测）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }
- 失败响应示例（已登录但非管理员，实测）：
  { "code": 401, "msg": "无管理员权限", "data": null }

## 16. POST /api/admin/drama/add（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_title（必填 1-128 字）、zhu_category_id（必填，需为已存在分类 id）、zhu_cover（可选，默认 images/greenapple_hero.jpg）、zhu_tags / zhu_desc（可选）、zhu_episode_count（可选，默认 15）、zhu_status（可选，1 连载 / 2 完结，默认 1）、zhu_views / zhu_likes（可选，默认 0）
- 请求示例：curl -X POST -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"zhu_title\":\"接口测试剧\",\"zhu_category_id\":1,\"zhu_tags\":\"测试\",\"zhu_desc\":\"临时测试剧目\",\"zhu_episode_count\":10,\"zhu_status\":1}" http://localhost:8206/api/admin/drama/add
- 成功响应示例（实测）：
  { "code": 0, "msg": "新增剧目成功", "data": { "id": 13 } }
- 失败响应示例（剧名超限 / 分类无效或不存在）：
  { "code": 1, "msg": "剧名需为 1-128 字", "data": null }
  { "code": 1, "msg": "请选择有效分类", "data": null }
  { "code": 1, "msg": "分类不存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 17. PUT /api/admin/drama/update（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：id（必填，剧目 id）+ 以下字段均可选（传了才改，至少传一个）：zhu_title（1-128 字）、zhu_cover（非空）、zhu_category_id（需为已存在分类）、zhu_tags、zhu_desc、zhu_episode_count、zhu_status（1 连载 / 2 完结）、zhu_views、zhu_likes
- 请求示例：curl -X PUT -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"id\":13,\"zhu_title\":\"接口测试剧-改\",\"zhu_tags\":\"测试,更新\"}" http://localhost:8206/api/admin/drama/update
- 成功响应示例（实测）：
  { "code": 0, "msg": "更新剧目成功", "data": { "id": 13 } }
- 失败响应示例：
  { "code": 1, "msg": "剧目不存在", "data": null }
  { "code": 1, "msg": "请至少提供要修改的字段", "data": null }
  { "code": 1, "msg": "zhu_status 需为 1（连载）或 2（完结）", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 18. DELETE /api/admin/drama/del（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：id（必填，剧目 id）
- 请求示例：curl -X DELETE -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/drama/del?id=13"
- 成功响应示例（实测；事务内级联删除该剧目的剧集、评论、收藏）：
  { "code": 0, "msg": "删除剧目成功（剧集/评论/收藏已级联删除）", "data": { "id": 13 } }
- 失败响应示例（id 缺失或剧目不存在）：
  { "code": 1, "msg": "剧目不存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 19. GET /api/admin/category/list（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：kw（可选，LIKE 匹配 zhu_name）
- 请求示例：curl -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/category/list"
- 成功响应示例（按 zhu_sort 升序；实测节选，共 8 个分类）：
  {
    "code": 0,
    "msg": "获取分类列表成功",
    "data": {
      "list": [
        { "id": 1, "zhu_name": "年代", "zhu_sort": 1 },
        { "id": 2, "zhu_name": "都市", "zhu_sort": 2 },
        { "id": 3, "zhu_name": "逆袭", "zhu_sort": 3 }
      ],
      "total": 8
    }
  }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 20. POST /api/admin/category/add（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_name（必填 1-32 字，表上建有唯一索引）、zhu_sort（可选，默认 0）
- 请求示例：curl -X POST -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"zhu_name\":\"接口测试分类\",\"zhu_sort\":99}" http://localhost:8206/api/admin/category/add
- 成功响应示例（实测）：
  { "code": 0, "msg": "新增分类成功", "data": { "id": 10, "zhu_name": "接口测试分类" } }
- 失败响应示例（名称超限 / 重名触发唯一索引）：
  { "code": 1, "msg": "分类名称需为 1-32 字", "data": null }
  { "code": 1, "msg": "分类名称已存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 21. PUT /api/admin/category/update（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：id（必填，分类 id）+ 可选 zhu_name（1-32 字）、zhu_sort（至少传一个）
- 请求示例：curl -X PUT -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"id\":10,\"zhu_name\":\"接口测试分类-改\",\"zhu_sort\":98}" http://localhost:8206/api/admin/category/update
- 成功响应示例（实测）：
  { "code": 0, "msg": "更新分类成功", "data": { "id": 10 } }
- 失败响应示例：
  { "code": 1, "msg": "分类不存在", "data": null }
  { "code": 1, "msg": "请至少提供要修改的字段", "data": null }
  { "code": 1, "msg": "分类名称已存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 22. DELETE /api/admin/category/del（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：id（必填，分类 id）
- 请求示例：curl -X DELETE -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/category/del?id=10"
- 成功响应示例（实测；分类下仍有剧目时拒绝删除，防止剧目失去归属）：
  { "code": 0, "msg": "删除分类成功", "data": { "id": 10 } }
- 失败响应示例（分类下仍有剧目）：
  { "code": 1, "msg": "该分类下仍有 2 部剧目，无法删除", "data": null }
- 失败响应示例（id 缺失或分类不存在）：
  { "code": 1, "msg": "分类不存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 23. GET /api/admin/user/list（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：kw（可选，LIKE 匹配 zhu_username/zhu_email）、page（默认 1）、size（默认 8，钳制 1-50）
- 请求示例：curl -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/user/list?page=1&size=2"
- 成功响应示例（查询不含 zhu_password 字段，按注册时间倒序；实测）：
  {
    "code": 0,
    "msg": "获取用户列表成功",
    "data": {
      "list": [
        { "id": 8, "zhu_username": "xiaomei", "zhu_email": "xiaomei@example.com", "zhu_is_admin": 0, "zhu_created_at": "2026-12-04 14:33:26" },
        { "id": 7, "zhu_username": "qianqi", "zhu_email": "qianqi@example.com", "zhu_is_admin": 0, "zhu_created_at": "2026-12-03 14:33:26" }
      ],
      "total": 8
    }
  }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 24. POST /api/admin/user/add（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_username（必填，3-20 位字母/数字/下划线）、zhu_password（必填，≥6 位，bcrypt 哈希存储）、zhu_email（必填，标准邮箱格式）、zhu_is_admin（可选，0 普通用户 / 1 管理员，默认 0）
- 请求示例：curl -X POST -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"zhu_username\":\"glm_adm_test\",\"zhu_password\":\"Aa123456\",\"zhu_email\":\"admtest@example.com\",\"zhu_is_admin\":0}" http://localhost:8206/api/admin/user/add
- 成功响应示例（实测）：
  { "code": 0, "msg": "新增用户成功", "data": { "id": 11, "zhu_username": "glm_adm_test", "zhu_is_admin": 0 } }
- 失败响应示例（格式校验 / 重名）：
  { "code": 1, "msg": "用户名需为 3-20 位字母、数字或下划线", "data": null }
  { "code": 1, "msg": "密码至少 6 位", "data": null }
  { "code": 1, "msg": "邮箱格式不正确", "data": null }
  { "code": 1, "msg": "用户名已存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 25. PUT /api/admin/user/update（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：id（必填，用户 id）+ 可选 zhu_email（邮箱格式）、zhu_is_admin（0/1）、zhu_password（≥6 位；不传或传空串表示不改密码，传了则 bcrypt 哈希后重置）
- 请求示例：curl -X PUT -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"id\":11,\"zhu_email\":\"admtest2@example.com\",\"zhu_is_admin\":1,\"zhu_password\":\"Bb123456\"}" http://localhost:8206/api/admin/user/update
- 成功响应示例（实测）：
  { "code": 0, "msg": "更新用户成功", "data": { "id": 11 } }
- 失败响应示例：
  { "code": 1, "msg": "用户不存在", "data": null }
  { "code": 1, "msg": "请至少提供要修改的字段", "data": null }
  { "code": 1, "msg": "zhu_is_admin 需为 0 或 1", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 26. DELETE /api/admin/user/del（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：id（必填，用户 id）
- 请求示例：curl -X DELETE -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/user/del?id=11"
- 成功响应示例（实测）：
  { "code": 0, "msg": "删除用户成功", "data": { "id": 11 } }
- 失败响应示例（删除当前登录管理员自己，实测）：
  { "code": 1, "msg": "不能删除当前登录的管理员自己", "data": null }
- 失败响应示例（id 缺失或用户不存在）：
  { "code": 1, "msg": "用户不存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 27. GET /api/admin/comment/list（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：kw（可选，LIKE 匹配 zhu_content）、page（默认 1）、size（默认 8，钳制 1-50）
- 请求示例：curl -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/comment/list?page=1&size=2"
- 成功响应示例（JOIN zhu_user 取用户名、JOIN zhu_drama 取剧名，按评论时间倒序；实测节选，共 13 条）：
  {
    "code": 0,
    "msg": "获取评论列表成功",
    "data": {
      "list": [
        {
          "id": 13,
          "zhu_drama_id": 1,
          "zhu_user_id": 1,
          "zhu_content": "接口联调测试：长白山赶山题材太带感了，追剧！",
          "zhu_created_at": "2026-12-04 14:43:30",
          "zhu_username": "admin",
          "zhu_drama_title": "重生1977：我在长白山赶山打猎"
        },
        {
          "id": 12,
          "zhu_drama_id": 6,
          "zhu_user_id": 8,
          "zhu_content": "一口气追平，坐等更新！",
          "zhu_created_at": "2026-12-04 08:33:26",
          "zhu_username": "xiaomei",
          "zhu_drama_title": "玄门小师妹下山"
        }
      ],
      "total": 13
    }
  }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 28. POST /api/admin/comment/add（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_drama_id（必填，需为已存在剧目）、zhu_user_id（必填，需为已存在用户）、zhu_content（必填 1-500 字）
- 请求示例：curl -X POST -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"zhu_drama_id\":1,\"zhu_user_id\":11,\"zhu_content\":\"接口测试评论：管理员新增\"}" http://localhost:8206/api/admin/comment/add
- 成功响应示例（实测）：
  { "code": 0, "msg": "新增评论成功", "data": { "id": 15 } }
- 失败响应示例（剧目 / 用户不存在、内容超限）：
  { "code": 1, "msg": "剧目不存在", "data": null }
  { "code": 1, "msg": "用户不存在", "data": null }
  { "code": 1, "msg": "评论内容需为 1-500 字", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 29. PUT /api/admin/comment/update（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（JSON body）：id（必填，评论 id）、zhu_content（必填 1-500 字，仅修改内容字段）
- 请求示例：curl -X PUT -H "Authorization: Bearer <管理员token>" -H "Content-Type: application/json" -d "{\"id\":15,\"zhu_content\":\"接口测试评论：管理员修改后\"}" http://localhost:8206/api/admin/comment/update
- 成功响应示例（实测）：
  { "code": 0, "msg": "更新评论成功", "data": { "id": 15 } }
- 失败响应示例：
  { "code": 1, "msg": "评论不存在", "data": null }
  { "code": 1, "msg": "评论内容需为 1-500 字", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 30. DELETE /api/admin/comment/del（需管理员 token）
- 修改时间：2026-12-04
- 请求参数（URL query）：id（必填，评论 id）
- 请求示例：curl -X DELETE -H "Authorization: Bearer <管理员token>" "http://localhost:8206/api/admin/comment/del?id=15"
- 成功响应示例（实测）：
  { "code": 0, "msg": "删除评论成功", "data": { "id": 15 } }
- 失败响应示例（id 缺失或评论不存在）：
  { "code": 1, "msg": "评论不存在", "data": null }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 31. GET /api/admin/stat/overview（需管理员 token）
- 修改时间：2026-12-04
- 请求参数：无；请求头 Authorization: Bearer <管理员token>
- 请求示例：curl -H "Authorization: Bearer <管理员token>" http://localhost:8206/api/admin/stat/overview
- 成功响应示例（平台总量 + 分类分布 + 近 7 天用户/评论趋势；zhu_user_last7 / zhu_comment_last7 缺失日期自动补 0；实测节选）：
  {
    "code": 0,
    "msg": "获取统计总览成功",
    "data": {
      "zhu_totals": {
        "zhu_drama_count": 10,
        "zhu_user_count": 8,
        "zhu_comment_count": 13,
        "zhu_favorite_count": 11,
        "zhu_view_total": 8421000
      },
      "zhu_category_stats": [
        { "zhu_name": "年代", "zhu_count": 2 },
        { "zhu_name": "都市", "zhu_count": 0 },
        { "zhu_name": "逆袭", "zhu_count": 2 }
      ],
      "zhu_user_last7": [
        { "zhu_date": "2026-12-03", "zhu_count": 1 },
        { "zhu_date": "2026-12-04", "zhu_count": 1 }
      ],
      "zhu_comment_last7": [
        { "zhu_date": "2026-12-03", "zhu_count": 2 },
        { "zhu_date": "2026-12-04", "zhu_count": 3 }
      ]
    }
  }
- 失败响应示例（未登录）：
  { "code": 401, "msg": "未登录或登录已过期", "data": null }

## 32. POST /api/ai/recommend（无需登录，公开调用）
- 修改时间：2026-12-04
- 请求参数（JSON body）：zhu_query（必填，1-100 字，描述想看的短剧类型）
- 请求示例：curl -X POST -H "Content-Type: application/json" -d "{\"zhu_query\":\"想看逆袭打脸的爽剧\"}" http://localhost:8206/api/ai/recommend
- 说明：取播放量前 20 剧目作为候选池（简介截前 80 字）发送给 SiliconFlow 大模型（deepseek-ai/DeepSeek-V4-Flash，Key 配置于 backend/.env 的 SILICONFLOW_API_KEY），要求其只输出 JSON；后端只保留候选池内的合法推荐项（最多 3 部），再从数据库补全封面/分类名/播放量/总集数；AI 请求超时 20 秒
- 成功响应示例（Key 已配置时，data 节选）：
  {
    "code": 0,
    "msg": "AI 推荐成功",
    "data": {
      "zhu_answer": "为你推荐两部逆袭打脸爽剧……",
      "zhu_recommend": [
        {
          "id": 6,
          "zhu_title": "玄门小师妹下山",
          "zhu_reason": "玄门下山+扮猪吃虎，爽点密集",
          "zhu_cover": "images/fashion_sneakers.jpg",
          "zhu_category_name": "玄幻",
          "zhu_views": 2100000,
          "zhu_episode_count": 100
        }
      ]
    }
  }
- 失败响应示例（Key 未配置，实测降级）：
  { "code": 1, "msg": "AI 服务暂未配置：请在 backend/.env 中设置 SILICONFLOW_API_KEY", "data": null }
- 失败响应示例（zhu_query 为空或超 100 字）：
  { "code": 1, "msg": "请描述你想看的短剧类型", "data": null }
- 失败响应示例（AI 调用异常 / 超时 / 返回非法 JSON 统一兜底）：
  { "code": 1, "msg": "AI 服务暂不可用，请稍后再试", "data": null }

---

## 变更记录 1（2026-12-05 11:30，大模型 DeepSeek-V4.1-Flash）

- 接口路径：GET /api/drama/rank
- HTTP 方法：GET
- 变更内容：响应 list 每项新增 `zhu_tags` 字段（原 SELECT 未取该列，首页栏目卡片标签行渲染为空）
- 请求参数（不变，示例）：GET /api/drama/rank?type=hot&size=2
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "获取榜单成功",
    "data": {
      "list": [
        {
          "id": 6,
          "zhu_title": "玄门小师妹下山",
          "zhu_cover": "images/fashion_sneakers.jpg",
          "zhu_tags": "玄幻,大女主,命运翻盘",
          "zhu_category_id": 4,
          "zhu_episode_count": 100,
          "zhu_status": 1,
          "zhu_views": 2100000,
          "zhu_likes": 150000
        }
      ]
    }
  }
- 修改时间：2026-12-05 11:30

---

## 变更记录 2（2026-12-07，大模型 DeepSeek-V4.1-Flash）

- 接口路径：GET /api/comment/latest
- HTTP 方法：GET
- 变更内容：新增「全站最新评论」接口，供社区页 community.html 展示最新动态
- 请求参数（含示例）：
  - limit：可选，返回条数，默认 12，钳制 1-50
  - 示例：GET /api/comment/latest?limit=3
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "获取最新评论成功",
    "data": {
      "list": [
        {
          "id": 13,
          "zhu_content": "接口联调测试：长白山赶山题材太带感了，追剧！",
          "zhu_created_at": "2026-12-04 14:43:30",
          "zhu_drama_id": 1,
          "zhu_username": "admin",
          "zhu_title": "重生1977：我在长白山赶山打猎",
          "zhu_cover": "images/greenapple_hero.jpg"
        }
      ]
    }
  }
- 修改时间：2026-12-07

## 变更记录 3（2026-12-07，大模型 DeepSeek-V4.1-Flash）

- 接口路径：GET /api/drama/rank
- HTTP 方法：GET
- 变更内容：响应 list 每项新增 `zhu_desc`（简介）与 `zhu_favorite_count`（收藏数），
  供榜单页新布局展示简介与收藏/点赞数据；SQL 三处 SELECT 同步调整
- 请求参数（含示例）：GET /api/drama/rank?type=hot&size=2
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "获取榜单成功",
    "data": {
      "list": [
        {
          "id": 6,
          "zhu_title": "玄门小师妹下山",
          "zhu_cover": "images/fashion_sneakers.jpg",
          "zhu_tags": "玄幻,大女主,命运翻盘",
          "zhu_desc": "玄门小师妹云穗被师父赶下山历练……",
          "zhu_category_id": 4,
          "zhu_episode_count": 100,
          "zhu_status": 1,
          "zhu_views": 2100000,
          "zhu_likes": 150000,
          "zhu_favorite_count": 2
        }
      ]
    }
  }
- 修改时间：2026-12-07

## 变更记录 4（2026-12-07，大模型 DeepSeek-V4.1-Flash）

- 接口路径：GET /api/drama/list
- HTTP 方法：GET
- 变更内容：新增可选参数 `drama_type`（real 真人剧 / comic 漫剧 / ai AI剧，其他值视为不过滤），
  可与 `category_id` 叠加过滤；响应每项新增 `zhu_type` 字段
- 请求参数（含示例）：GET /api/drama/list?drama_type=comic&page=1&size=6
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "获取剧目列表成功",
    "data": {
      "list": [
        {
          "id": 6,
          "zhu_title": "玄门小师妹下山",
          "zhu_cover": "images/fashion_sneakers.jpg",
          "zhu_category_id": 4,
          "zhu_type": "comic",
          "zhu_tags": "玄幻,大女主,命运翻盘",
          "zhu_episode_count": 100,
          "zhu_status": 1,
          "zhu_views": 2100000,
          "zhu_likes": 150000
        }
      ],
      "total": 3,
      "page": 1,
      "size": 6
    }
  }
- 修改时间：2026-12-07

## 变更记录 5（2026-12-07，大模型 DeepSeek-V4.1-Flash）

- 接口路径：GET /api/drama/rank
- HTTP 方法：GET
- 变更内容：新增可选参数 `drama_type`（real/comic/ai，其他值视为不过滤），
  用于榜单页「全部 / 漫剧 / 真人剧 / AI剧」类型 tab；响应每项新增 `zhu_type` 字段
- 请求参数（含示例）：GET /api/drama/rank?type=hot&drama_type=real&size=10
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "获取榜单成功",
    "data": {
      "list": [
        {
          "id": 1,
          "zhu_title": "重生1977：我在长白山赶山打猎",
          "zhu_cover": "images/greenapple_hero.jpg",
          "zhu_type": "real",
          "zhu_tags": "年代,逆袭,热血",
          "zhu_category_id": 1,
          "zhu_episode_count": 80,
          "zhu_status": 1,
          "zhu_views": 3200000,
          "zhu_likes": 210000,
          "zhu_favorite_count": 1
        }
      ]
    }
  }
- 修改时间：2026-12-07

### 变更记录（2026-12-07）：/api/ai/recommend 增加本地兜底

- 接口路径：POST /api/ai/recommend（路径与请求参数不变）
- 规则：未配置 SILICONFLOW_API_KEY，或 SiliconFlow 调用超时/报错/返回为空时，自动改用本地关键词匹配
  （类型词：真人/漫剧/AI；分类名；剧目标签），响应格式与远程一致，code 仍为 0，前端无需改动
- 请求参数（含示例）：
  { "zhu_query": "想看悬疑烧脑的短剧" }
- 响应格式（含 JSON 示例，实测）：
  {
    "code": 0,
    "msg": "AI 推荐成功",
    "data": {
      "zhu_answer": "根据你说的「悬疑」，为你挑出这几部：",
      "zhu_recommend": [
        {
          "id": 35,
          "zhu_title": "大宋小仵作",
          "zhu_reason": "「悬疑」题材",
          "zhu_cover": "images/zhu_cover_35.svg",
          "zhu_category_name": "悬疑",
          "zhu_views": 2040000,
          "zhu_episode_count": 70
        }
      ]
    }
  }
- 修改时间：2026-12-07

## 2026-12-13 修改：剧目封面路径改为选填
- 接口：POST /api/admin/drama/add、PUT /api/admin/drama/update
- 变更：`zhu_cover` 由必填改为选填；传空字符串或不传时，新增默认写入 `images/zhu_no_cover.svg`，修改时同样回退为默认图。
- 响应格式不变：`{ "code": 0, "msg": "新增剧目成功", "data": { "id": 56 } }`
