/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  后台管理控制器：剧目/分类/用户/评论 增删改查 + 统计总览（参数校验 + try-catch）
*/
const zhu_bcrypt = require('bcryptjs');
const zhu_admin_model = require('../models/zhu_adminModel');
const zhu_user_model = require('../models/zhu_userModel');
const { zhu_ok, zhu_err } = require('../zhu_response');

const zhu_username_reg = /^[A-Za-z0-9_]{3,20}$/;
const zhu_email_reg = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// 分页参数：page 默认 1 且 ≥1；size 默认 8，钳制 1-50
function zhu_parse_page(zhu_query) {
  let zhu_page = parseInt(zhu_query.page, 10);
  if (!Number.isInteger(zhu_page) || zhu_page < 1) zhu_page = 1;
  let zhu_size = parseInt(zhu_query.size, 10);
  if (!Number.isInteger(zhu_size) || zhu_size < 1) zhu_size = 8;
  if (zhu_size > 50) zhu_size = 50;
  return { zhu_page: zhu_page, zhu_size: zhu_size };
}

// 正整数 id 解析：非法返回 0
function zhu_parse_id(zhu_raw) {
  const zhu_id = parseInt(zhu_raw, 10);
  return Number.isInteger(zhu_id) && zhu_id >= 1 ? zhu_id : 0;
}

// 非负整数解析：非法返回默认值
function zhu_parse_int_default(zhu_raw, zhu_default) {
  const zhu_value = parseInt(zhu_raw, 10);
  return Number.isInteger(zhu_value) && zhu_value >= 0 ? zhu_value : zhu_default;
}

// ==================== 剧目 ====================

async function zhu_admin_drama_list(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query);
  const zhu_kw = String(zhu_req.query.kw || '').trim();
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_list_dramas(zhu_kw, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '获取剧目列表成功', { list: zhu_result.list, total: zhu_result.total });
  } catch (zhu_error) {
    console.error('[admin/drama/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_drama_add(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_title = String(zhu_body.zhu_title || '').trim();
  const zhu_category_id = zhu_parse_id(zhu_body.zhu_category_id);
  if (!zhu_title || zhu_title.length > 128) {
    return zhu_err(zhu_res, 1, '剧名需为 1-128 字');
  }
  if (zhu_category_id === 0) {
    return zhu_err(zhu_res, 1, '请选择有效分类');
  }
  try {
    const zhu_category_ok = await zhu_admin_model.zhu_admin_category_exists(zhu_category_id);
    if (!zhu_category_ok) return zhu_err(zhu_res, 1, '分类不存在');
    const zhu_fields = {
      zhu_title: zhu_title,
      zhu_cover: String(zhu_body.zhu_cover || 'images/greenapple_hero.jpg').trim(),
      zhu_category_id: zhu_category_id,
      zhu_tags: String(zhu_body.zhu_tags || '').trim(),
      zhu_desc: String(zhu_body.zhu_desc || '').trim(),
      zhu_episode_count: zhu_parse_int_default(zhu_body.zhu_episode_count, 15),
      zhu_status: Number(zhu_body.zhu_status) === 2 ? 2 : 1,
      zhu_views: zhu_parse_int_default(zhu_body.zhu_views, 0),
      zhu_likes: zhu_parse_int_default(zhu_body.zhu_likes, 0)
    };
    const zhu_result = await zhu_admin_model.zhu_admin_add_drama(zhu_fields);
    zhu_ok(zhu_res, '新增剧目成功', { id: zhu_result.insertId });
  } catch (zhu_error) {
    console.error('[admin/drama/add] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_drama_update(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = zhu_parse_id(zhu_body.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');

  const zhu_fields = {};
  if (zhu_body.zhu_title !== undefined) {
    const zhu_title = String(zhu_body.zhu_title || '').trim();
    if (!zhu_title || zhu_title.length > 128) return zhu_err(zhu_res, 1, '剧名需为 1-128 字');
    zhu_fields.zhu_title = zhu_title;
  }
  if (zhu_body.zhu_cover !== undefined) {
    const zhu_cover = String(zhu_body.zhu_cover || '').trim();
    if (!zhu_cover) return zhu_err(zhu_res, 1, '封面路径不能为空');
    zhu_fields.zhu_cover = zhu_cover;
  }
  if (zhu_body.zhu_category_id !== undefined) {
    const zhu_category_id = zhu_parse_id(zhu_body.zhu_category_id);
    if (zhu_category_id === 0) return zhu_err(zhu_res, 1, '请选择有效分类');
    zhu_fields.zhu_category_id = zhu_category_id;
  }
  if (zhu_body.zhu_tags !== undefined) zhu_fields.zhu_tags = String(zhu_body.zhu_tags || '').trim();
  if (zhu_body.zhu_desc !== undefined) zhu_fields.zhu_desc = String(zhu_body.zhu_desc || '').trim();
  if (zhu_body.zhu_episode_count !== undefined) {
    zhu_fields.zhu_episode_count = zhu_parse_int_default(zhu_body.zhu_episode_count, 15);
  }
  if (zhu_body.zhu_status !== undefined) {
    const zhu_status = parseInt(zhu_body.zhu_status, 10);
    if (zhu_status !== 1 && zhu_status !== 2) return zhu_err(zhu_res, 1, 'zhu_status 需为 1（连载）或 2（完结）');
    zhu_fields.zhu_status = zhu_status;
  }
  if (zhu_body.zhu_views !== undefined) zhu_fields.zhu_views = zhu_parse_int_default(zhu_body.zhu_views, 0);
  if (zhu_body.zhu_likes !== undefined) zhu_fields.zhu_likes = zhu_parse_int_default(zhu_body.zhu_likes, 0);

  if (Object.keys(zhu_fields).length === 0) {
    return zhu_err(zhu_res, 1, '请至少提供要修改的字段');
  }
  try {
    if (zhu_fields.zhu_category_id !== undefined) {
      const zhu_category_ok = await zhu_admin_model.zhu_admin_category_exists(zhu_fields.zhu_category_id);
      if (!zhu_category_ok) return zhu_err(zhu_res, 1, '分类不存在');
    }
    const zhu_result = await zhu_admin_model.zhu_admin_update_drama(zhu_id, zhu_fields);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '剧目不存在');
    zhu_ok(zhu_res, '更新剧目成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/drama/update] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_drama_del(zhu_req, zhu_res) {
  const zhu_id = zhu_parse_id(zhu_req.query.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_deleted = await zhu_admin_model.zhu_admin_del_drama(zhu_id);
    if (!zhu_deleted) return zhu_err(zhu_res, 1, '剧目不存在');
    zhu_ok(zhu_res, '删除剧目成功（剧集/评论/收藏已级联删除）', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/drama/del] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// ==================== 分类 ====================

async function zhu_admin_category_list(zhu_req, zhu_res) {
  const zhu_kw = String(zhu_req.query.kw || '').trim();
  try {
    const zhu_list = await zhu_admin_model.zhu_admin_list_categories(zhu_kw);
    zhu_ok(zhu_res, '获取分类列表成功', { list: zhu_list, total: zhu_list.length });
  } catch (zhu_error) {
    console.error('[admin/category/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_category_add(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_name = String(zhu_body.zhu_name || '').trim();
  if (!zhu_name || zhu_name.length > 32) {
    return zhu_err(zhu_res, 1, '分类名称需为 1-32 字');
  }
  try {
    const zhu_sort = zhu_parse_int_default(zhu_body.zhu_sort, 0);
    const zhu_result = await zhu_admin_model.zhu_admin_add_category(zhu_name, zhu_sort);
    zhu_ok(zhu_res, '新增分类成功', { id: zhu_result.insertId, zhu_name: zhu_name });
  } catch (zhu_error) {
    // zhu_name 建有唯一索引：重复插入视为业务错误而非服务器错误
    if (zhu_error && zhu_error.code === 'ER_DUP_ENTRY') {
      return zhu_err(zhu_res, 1, '分类名称已存在');
    }
    console.error('[admin/category/add] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_category_update(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = zhu_parse_id(zhu_body.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '分类不存在');

  const zhu_fields = {};
  if (zhu_body.zhu_name !== undefined) {
    const zhu_name = String(zhu_body.zhu_name || '').trim();
    if (!zhu_name || zhu_name.length > 32) return zhu_err(zhu_res, 1, '分类名称需为 1-32 字');
    zhu_fields.zhu_name = zhu_name;
  }
  if (zhu_body.zhu_sort !== undefined) zhu_fields.zhu_sort = zhu_parse_int_default(zhu_body.zhu_sort, 0);

  if (Object.keys(zhu_fields).length === 0) {
    return zhu_err(zhu_res, 1, '请至少提供要修改的字段');
  }
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_update_category(zhu_id, zhu_fields);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '分类不存在');
    zhu_ok(zhu_res, '更新分类成功', { id: zhu_id });
  } catch (zhu_error) {
    if (zhu_error && zhu_error.code === 'ER_DUP_ENTRY') {
      return zhu_err(zhu_res, 1, '分类名称已存在');
    }
    console.error('[admin/category/update] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_category_del(zhu_req, zhu_res) {
  const zhu_id = zhu_parse_id(zhu_req.query.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '分类不存在');
  try {
    const zhu_count = await zhu_admin_model.zhu_admin_count_dramas_in_category(zhu_id);
    if (zhu_count > 0) {
      return zhu_err(zhu_res, 1, '该分类下仍有 ' + zhu_count + ' 部剧目，无法删除');
    }
    const zhu_result = await zhu_admin_model.zhu_admin_del_category(zhu_id);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '分类不存在');
    zhu_ok(zhu_res, '删除分类成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/category/del] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// ==================== 用户 ====================

async function zhu_admin_user_list(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query);
  const zhu_kw = String(zhu_req.query.kw || '').trim();
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_list_users(zhu_kw, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '获取用户列表成功', { list: zhu_result.list, total: zhu_result.total });
  } catch (zhu_error) {
    console.error('[admin/user/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_user_add(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_username = String(zhu_body.zhu_username || '').trim();
  const zhu_password = zhu_body.zhu_password || '';
  const zhu_email = String(zhu_body.zhu_email || '').trim();
  const zhu_is_admin = Number(zhu_body.zhu_is_admin) === 1 ? 1 : 0;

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
    const zhu_result = await zhu_admin_model.zhu_admin_add_user(zhu_username, zhu_password_hash, zhu_email, zhu_is_admin);
    zhu_ok(zhu_res, '新增用户成功', { id: zhu_result.insertId, zhu_username: zhu_username, zhu_is_admin: zhu_is_admin });
  } catch (zhu_error) {
    console.error('[admin/user/add] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_user_update(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = zhu_parse_id(zhu_body.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '用户不存在');

  const zhu_fields = {};
  if (zhu_body.zhu_email !== undefined) {
    const zhu_email = String(zhu_body.zhu_email || '').trim();
    if (!zhu_email_reg.test(zhu_email)) return zhu_err(zhu_res, 1, '邮箱格式不正确');
    zhu_fields.zhu_email = zhu_email;
  }
  if (zhu_body.zhu_is_admin !== undefined) {
    const zhu_is_admin = parseInt(zhu_body.zhu_is_admin, 10);
    if (zhu_is_admin !== 0 && zhu_is_admin !== 1) return zhu_err(zhu_res, 1, 'zhu_is_admin 需为 0 或 1');
    zhu_fields.zhu_is_admin = zhu_is_admin;
  }
  if (zhu_body.zhu_password !== undefined && zhu_body.zhu_password !== '') {
    const zhu_password = String(zhu_body.zhu_password);
    if (zhu_password.length < 6) return zhu_err(zhu_res, 1, '密码至少 6 位');
    zhu_fields.zhu_password = zhu_bcrypt.hashSync(zhu_password, 10);
  }

  if (Object.keys(zhu_fields).length === 0) {
    return zhu_err(zhu_res, 1, '请至少提供要修改的字段');
  }
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_update_user(zhu_id, zhu_fields);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '用户不存在');
    zhu_ok(zhu_res, '更新用户成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/user/update] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_user_del(zhu_req, zhu_res) {
  const zhu_id = zhu_parse_id(zhu_req.query.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '用户不存在');
  // 不能删除当前登录的管理员自己（id 从 token 取）
  if (zhu_id === zhu_req.zhu_user.id) {
    return zhu_err(zhu_res, 1, '不能删除当前登录的管理员自己');
  }
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_del_user(zhu_id);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '用户不存在');
    zhu_ok(zhu_res, '删除用户成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/user/del] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// ==================== 评论 ====================

async function zhu_admin_comment_list(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query);
  const zhu_kw = String(zhu_req.query.kw || '').trim();
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_list_comments(zhu_kw, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '获取评论列表成功', { list: zhu_result.list, total: zhu_result.total });
  } catch (zhu_error) {
    console.error('[admin/comment/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_comment_add(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_drama_id = zhu_parse_id(zhu_body.zhu_drama_id);
  const zhu_user_id = zhu_parse_id(zhu_body.zhu_user_id);
  const zhu_content = String(zhu_body.zhu_content || '').trim();
  if (zhu_drama_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');
  if (zhu_user_id === 0) return zhu_err(zhu_res, 1, '用户不存在');
  if (!zhu_content || zhu_content.length > 500) {
    return zhu_err(zhu_res, 1, '评论内容需为 1-500 字');
  }
  try {
    const zhu_drama_ok = await zhu_admin_model.zhu_admin_drama_exists(zhu_drama_id);
    if (!zhu_drama_ok) return zhu_err(zhu_res, 1, '剧目不存在');
    const zhu_user_ok = await zhu_admin_model.zhu_admin_user_exists(zhu_user_id);
    if (!zhu_user_ok) return zhu_err(zhu_res, 1, '用户不存在');
    const zhu_result = await zhu_admin_model.zhu_admin_add_comment(zhu_drama_id, zhu_user_id, zhu_content);
    zhu_ok(zhu_res, '新增评论成功', { id: zhu_result.insertId });
  } catch (zhu_error) {
    console.error('[admin/comment/add] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_comment_update(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = zhu_parse_id(zhu_body.id);
  const zhu_content = String(zhu_body.zhu_content || '').trim();
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '评论不存在');
  if (!zhu_content || zhu_content.length > 500) {
    return zhu_err(zhu_res, 1, '评论内容需为 1-500 字');
  }
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_update_comment(zhu_id, zhu_content);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '评论不存在');
    zhu_ok(zhu_res, '更新评论成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/comment/update] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_admin_comment_del(zhu_req, zhu_res) {
  const zhu_id = zhu_parse_id(zhu_req.query.id);
  if (zhu_id === 0) return zhu_err(zhu_res, 1, '评论不存在');
  try {
    const zhu_result = await zhu_admin_model.zhu_admin_del_comment(zhu_id);
    if (zhu_result.affectedRows === 0) return zhu_err(zhu_res, 1, '评论不存在');
    zhu_ok(zhu_res, '删除评论成功', { id: zhu_id });
  } catch (zhu_error) {
    console.error('[admin/comment/del] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// ==================== 统计总览 ====================

async function zhu_admin_stat_overview(zhu_req, zhu_res) {
  try {
    const zhu_data = await zhu_admin_model.zhu_admin_stat_overview();
    zhu_ok(zhu_res, '获取统计总览成功', zhu_data);
  } catch (zhu_error) {
    console.error('[admin/stat/overview] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

module.exports = {
  zhu_admin_drama_list,
  zhu_admin_drama_add,
  zhu_admin_drama_update,
  zhu_admin_drama_del,
  zhu_admin_category_list,
  zhu_admin_category_add,
  zhu_admin_category_update,
  zhu_admin_category_del,
  zhu_admin_user_list,
  zhu_admin_user_add,
  zhu_admin_user_update,
  zhu_admin_user_del,
  zhu_admin_comment_list,
  zhu_admin_comment_add,
  zhu_admin_comment_update,
  zhu_admin_comment_del,
  zhu_admin_stat_overview
};
