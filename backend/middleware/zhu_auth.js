/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  token 鉴权中间件：内存 Map 维护 token → 用户信息，兼容 "Bearer xxx" 头
*/
const crypto = require('crypto');
const { zhu_err } = require('../zhu_response');

// 内存 token 表：token → { id, zhu_username, zhu_is_admin }
const zhu_token_map = new Map();

// 为登录用户签发随机 token 并存入内存表
function zhu_create_token(zhu_user_row) {
  const zhu_token = crypto.randomBytes(24).toString('hex');
  zhu_token_map.set(zhu_token, {
    id: zhu_user_row.id,
    zhu_username: zhu_user_row.zhu_username,
    zhu_is_admin: zhu_user_row.zhu_is_admin
  });
  return zhu_token;
}

function zhu_get_user_by_token(zhu_token) {
  if (!zhu_token) return null;
  const zhu_user = zhu_token_map.get(zhu_token);
  return zhu_user || null;
}

// 解析 Authorization 请求头：兼容 "Bearer xxx" 与裸 token 两种写法
function zhu_parse_token(zhu_req) {
  let zhu_auth = (zhu_req.headers.authorization || '').trim();
  if (zhu_auth.toLowerCase().startsWith('bearer ')) {
    zhu_auth = zhu_auth.slice(7).trim();
  }
  return zhu_auth;
}

// 登录态校验：无效 token 一律 401
function zhu_require_auth(zhu_req, zhu_res, zhu_next) {
  const zhu_user = zhu_get_user_by_token(zhu_parse_token(zhu_req));
  if (!zhu_user) return zhu_err(zhu_res, 401, '未登录或登录已过期');
  zhu_req.zhu_user = zhu_user;
  zhu_next();
}

// 管理员校验：先登录，再校验 zhu_is_admin=1
function zhu_require_admin(zhu_req, zhu_res, zhu_next) {
  const zhu_user = zhu_get_user_by_token(zhu_parse_token(zhu_req));
  if (!zhu_user) return zhu_err(zhu_res, 401, '未登录或登录已过期');
  if (Number(zhu_user.zhu_is_admin) !== 1) return zhu_err(zhu_res, 401, '无管理员权限');
  zhu_req.zhu_user = zhu_user;
  zhu_next();
}

module.exports = { zhu_create_token, zhu_get_user_by_token, zhu_require_auth, zhu_require_admin };
