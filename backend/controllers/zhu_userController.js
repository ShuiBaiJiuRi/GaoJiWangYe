/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  控制器层：注册（正则校验+唯一性+bcrypt 入库）/登录（compareSync+token 签发）/个人中心
*/
const zhu_bcrypt = require('bcryptjs');
const zhu_user_model = require('../models/zhu_userModel');
const { zhu_create_token } = require('../middleware/zhu_auth');
const { zhu_ok, zhu_err } = require('../zhu_response');

const zhu_username_reg = /^[A-Za-z0-9_]{3,20}$/;
const zhu_email_reg = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

async function zhu_register(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_username = String(zhu_body.zhu_username || '').trim();
  const zhu_password = zhu_body.zhu_password || '';
  const zhu_email = String(zhu_body.zhu_email || '').trim();

  if (!zhu_username_reg.test(zhu_username)) {
    return zhu_err(zhu_res, 1, '用户名需为 3-20 位字母、数字或下划线');
  }
  if (typeof zhu_password !== 'string' || zhu_password.length < 6) {
    return zhu_err(zhu_res, 1, '密码至少 6 位');
  }
  if (!zhu_email_reg.test(zhu_email)) {
    return zhu_err(zhu_res, 1, '邮箱格式不正确');
  }

  try {
    const zhu_exists = await zhu_user_model.zhu_find_user_by_name(zhu_username);
    if (zhu_exists) return zhu_err(zhu_res, 1, '用户名已存在');

    const zhu_password_hash = zhu_bcrypt.hashSync(zhu_password, 10);
    const zhu_result = await zhu_user_model.zhu_create_user(zhu_username, zhu_password_hash, zhu_email);
    zhu_ok(zhu_res, '注册成功', { id: zhu_result.insertId, zhu_username: zhu_username });
  } catch (zhu_error) {
    console.error('[user/register] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_login(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_username = String(zhu_body.zhu_username || '').trim();
  const zhu_password = zhu_body.zhu_password || '';
  if (!zhu_username || !zhu_password) {
    return zhu_err(zhu_res, 1, '用户名和密码不能为空');
  }

  try {
    const zhu_user_row = await zhu_user_model.zhu_find_user_by_name(zhu_username);
    if (!zhu_user_row || !zhu_bcrypt.compareSync(zhu_password, zhu_user_row.zhu_password)) {
      return zhu_err(zhu_res, 1, '用户名或密码错误');
    }
    const zhu_token = zhu_create_token(zhu_user_row);
    zhu_ok(zhu_res, '登录成功', {
      token: zhu_token,
      zhu_user: {
        id: zhu_user_row.id,
        zhu_username: zhu_user_row.zhu_username,
        zhu_email: zhu_user_row.zhu_email,
        zhu_is_admin: zhu_user_row.zhu_is_admin
      }
    });
  } catch (zhu_error) {
    console.error('[user/login] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_profile(zhu_req, zhu_res) {
  try {
    const zhu_profile = await zhu_user_model.zhu_get_user_profile(zhu_req.zhu_user.id);
    if (!zhu_profile) return zhu_err(zhu_res, 401, '未登录或登录已过期');
    zhu_ok(zhu_res, '获取个人信息成功', zhu_profile);
  } catch (zhu_error) {
    console.error('[user/profile] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

module.exports = { zhu_register, zhu_login, zhu_profile };
