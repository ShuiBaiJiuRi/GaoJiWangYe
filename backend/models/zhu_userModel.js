/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  用户数据模型：注册入库 / 按用户名查找 / 个人中心（含收藏数）
*/
const zhu_pool = require('./zhu_pool');

// 注册入库：返回 insert 结果（含 insertId）
async function zhu_create_user(zhu_username, zhu_password_hash, zhu_email) {
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_user (zhu_username, zhu_password, zhu_email) VALUES (?, ?, ?)',
    [zhu_username, zhu_password_hash, zhu_email]
  );
  return zhu_result;
}

// 按用户名查找（登录/唯一性校验），不存在返回 null
async function zhu_find_user_by_name(zhu_username) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT id, zhu_username, zhu_password, zhu_email, zhu_is_admin, zhu_created_at FROM zhu_user WHERE zhu_username = ?',
    [zhu_username]
  );
  return zhu_rows.length > 0 ? zhu_rows[0] : null;
}

// 个人中心：基本信息 + 收藏数，用户不存在返回 null
async function zhu_get_user_profile(zhu_user_id) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT id, zhu_username, zhu_email, zhu_is_admin, zhu_created_at FROM zhu_user WHERE id = ?',
    [zhu_user_id]
  );
  if (zhu_rows.length === 0) return null;
  const [zhu_favorite_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_count FROM zhu_favorite WHERE zhu_user_id = ?',
    [zhu_user_id]
  );
  const zhu_profile = zhu_rows[0];
  zhu_profile.zhu_favorite_count = zhu_favorite_rows[0].zhu_count;
  return zhu_profile;
}

module.exports = { zhu_create_user, zhu_find_user_by_name, zhu_get_user_profile };
