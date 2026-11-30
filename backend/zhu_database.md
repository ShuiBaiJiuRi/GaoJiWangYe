# zhu_database.md — 数据库操作记录（追加写入，禁止覆盖已有内容）
# 要求：仅凭此文件即可在新机器上完整重建数据库

## 2026-11-30 建库（由 /api/db-test 连接成功时自动执行）

```sql
CREATE DATABASE IF NOT EXISTS zhu_greenapple DEFAULT CHARACTER SET utf8mb4;
```
