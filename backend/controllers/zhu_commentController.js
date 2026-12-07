/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  控制器层：评论列表/发表评论 + 收藏切换/收藏列表（鉴权后从 req.zhu_user 取用户）
*/
const zhu_comment_model = require('../models/zhu_commentModel');
const { zhu_ok, zhu_err } = require('../zhu_response');

// 分页参数解析：page 默认 1 且 ≥1；size 默认 zhu_default_size，钳制在 1-50
function zhu_parse_page(zhu_query, zhu_default_size) {
  let zhu_page = parseInt(zhu_query.page, 10);
  if (!Number.isInteger(zhu_page) || zhu_page < 1) zhu_page = 1;
  let zhu_size = parseInt(zhu_query.size, 10);
  if (!Number.isInteger(zhu_size) || zhu_size < 1) zhu_size = zhu_default_size;
  if (zhu_size > 50) zhu_size = 50;
  return { zhu_page: zhu_page, zhu_size: zhu_size };
}

// 剧目 id 解析：正整数返回其值，否则返回 0（视为剧目不存在）
function zhu_parse_drama_id(zhu_raw) {
  const zhu_id = parseInt(zhu_raw, 10);
  return Number.isInteger(zhu_id) && zhu_id >= 1 ? zhu_id : 0;
}

async function zhu_comment_list(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query, 10);
  const zhu_drama_id = zhu_parse_drama_id(zhu_req.query.drama_id);
  if (zhu_drama_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_result = await zhu_comment_model.zhu_list_comments(zhu_drama_id, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '获取评论列表成功', { list: zhu_result.list, total: zhu_result.total });
  } catch (zhu_error) {
    console.error('[comment/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_comment_add(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_drama_id = zhu_parse_drama_id(zhu_body.zhu_drama_id);
  const zhu_content = String(zhu_body.zhu_content || '').trim();
  if (zhu_drama_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');
  if (!zhu_content || zhu_content.length > 500) {
    return zhu_err(zhu_res, 1, '评论内容需为 1-500 字');
  }
  try {
    const zhu_result = await zhu_comment_model.zhu_add_comment(zhu_drama_id, zhu_req.zhu_user.id, zhu_content);
    zhu_ok(zhu_res, '发表评论成功', { id: zhu_result.insertId });
  } catch (zhu_error) {
    console.error('[comment/add] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// 删除自己的评论：鉴权后校验评论归属，非本人评论不可删除
async function zhu_comment_del(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_comment_id = parseInt(zhu_body.id, 10);
  if (!Number.isInteger(zhu_comment_id) || zhu_comment_id < 1) {
    return zhu_err(zhu_res, 1, '评论不存在');
  }
  try {
    const zhu_affected = await zhu_comment_model.zhu_delete_comment(zhu_comment_id, zhu_req.zhu_user.id);
    if (!zhu_affected) return zhu_err(zhu_res, 1, '评论不存在或只能删除自己的评论');
    zhu_ok(zhu_res, '评论已删除', { id: zhu_comment_id });
  } catch (zhu_error) {
    console.error('[comment/del] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_favorite_toggle(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_drama_id = zhu_parse_drama_id(zhu_body.zhu_drama_id);
  if (zhu_drama_id === 0) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_result = await zhu_comment_model.zhu_toggle_favorite(zhu_req.zhu_user.id, zhu_drama_id);
    zhu_ok(zhu_res, zhu_result.zhu_favorited ? '收藏成功' : '已取消收藏', zhu_result);
  } catch (zhu_error) {
    console.error('[favorite/toggle] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_favorite_list(zhu_req, zhu_res) {
  try {
    const zhu_list = await zhu_comment_model.zhu_list_favorites(zhu_req.zhu_user.id);
    zhu_ok(zhu_res, '获取收藏列表成功', { list: zhu_list });
  } catch (zhu_error) {
    console.error('[favorite/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// 社区页：全站最新评论（limit 默认 12，钳制 1-50）
async function zhu_comment_latest(zhu_req, zhu_res) {
  let zhu_limit = parseInt(zhu_req.query.limit, 10);
  if (!Number.isInteger(zhu_limit) || zhu_limit < 1) zhu_limit = 12;
  if (zhu_limit > 50) zhu_limit = 50;
  try {
    const zhu_list = await zhu_comment_model.zhu_list_latest_comments(zhu_limit);
    zhu_ok(zhu_res, '获取最新评论成功', { list: zhu_list });
  } catch (zhu_error) {
    console.error('[comment/latest] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

module.exports = { zhu_comment_list, zhu_comment_add, zhu_comment_del, zhu_favorite_toggle, zhu_favorite_list, zhu_comment_latest };
