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
