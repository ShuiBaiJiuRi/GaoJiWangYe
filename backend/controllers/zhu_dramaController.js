/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  控制器层：分类/剧目列表/详情/搜索/榜单/点赞（参数解析、默认值、边界钳制）
*/
const zhu_drama_model = require('../models/zhu_dramaModel');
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

async function zhu_category_list(zhu_req, zhu_res) {
  try {
    const zhu_list = await zhu_drama_model.zhu_list_categories();
    zhu_ok(zhu_res, '获取分类列表成功', { list: zhu_list });
  } catch (zhu_error) {
    console.error('[category/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// 剧目类型参数解析：real 真人剧 / comic 漫剧 / ai AI剧；其他（含 short）视为不过滤
function zhu_parse_drama_type(zhu_value) {
  const zhu_type = String(zhu_value || '').trim();
  return ['real', 'comic', 'ai'].indexOf(zhu_type) > -1 ? zhu_type : '';
}

async function zhu_drama_list(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query, 8);
  let zhu_category_id = parseInt(zhu_req.query.category_id, 10);
  if (!Number.isInteger(zhu_category_id) || zhu_category_id < 1) zhu_category_id = 0;
  const zhu_drama_type = zhu_parse_drama_type(zhu_req.query.drama_type);
  try {
    const zhu_result = await zhu_drama_model.zhu_list_dramas(zhu_category_id, zhu_drama_type, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '获取剧目列表成功', {
      list: zhu_result.list,
      total: zhu_result.total,
      page: zhu_parsed.zhu_page,
      size: zhu_parsed.zhu_size
    });
  } catch (zhu_error) {
    console.error('[drama/list] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_drama_detail(zhu_req, zhu_res) {
  const zhu_id = parseInt(zhu_req.query.id, 10);
  if (!Number.isInteger(zhu_id) || zhu_id < 1) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_detail = await zhu_drama_model.zhu_get_drama_detail(zhu_id);
    if (!zhu_detail) return zhu_err(zhu_res, 1, '剧目不存在');
    zhu_ok(zhu_res, '获取剧目详情成功', zhu_detail);
  } catch (zhu_error) {
    console.error('[drama/detail] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_drama_search(zhu_req, zhu_res) {
  const zhu_parsed = zhu_parse_page(zhu_req.query, 8);
  const zhu_kw = String(zhu_req.query.kw || '').trim();
  if (!zhu_kw) {
    return zhu_ok(zhu_res, '搜索关键词为空', {
      list: [],
      total: 0,
      page: zhu_parsed.zhu_page,
      size: zhu_parsed.zhu_size
    });
  }
  try {
    const zhu_result = await zhu_drama_model.zhu_search_dramas(zhu_kw, zhu_parsed.zhu_page, zhu_parsed.zhu_size);
    zhu_ok(zhu_res, '搜索成功', {
      list: zhu_result.list,
      total: zhu_result.total,
      page: zhu_parsed.zhu_page,
      size: zhu_parsed.zhu_size
    });
  } catch (zhu_error) {
    console.error('[drama/search] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_drama_rank(zhu_req, zhu_res) {
  const zhu_type = zhu_req.query.type || 'hot';
  if (['hot', 'new', 'finish'].indexOf(zhu_type) === -1) {
    return zhu_err(zhu_res, 1, '榜单类型无效（仅支持 hot/new/finish）');
  }
  let zhu_size = parseInt(zhu_req.query.size, 10);
  if (!Number.isInteger(zhu_size) || zhu_size < 1) zhu_size = 10;
  if (zhu_size > 50) zhu_size = 50;
  const zhu_drama_type = zhu_parse_drama_type(zhu_req.query.drama_type);
  try {
    const zhu_list = await zhu_drama_model.zhu_rank_dramas(zhu_type, zhu_size, zhu_drama_type);
    zhu_ok(zhu_res, '获取榜单成功', { list: zhu_list });
  } catch (zhu_error) {
    console.error('[drama/rank] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

async function zhu_drama_like(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = parseInt(zhu_body.id, 10);
  if (!Number.isInteger(zhu_id) || zhu_id < 1) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_likes = await zhu_drama_model.zhu_like_drama(zhu_id);
    if (zhu_likes === null) return zhu_err(zhu_res, 1, '剧目不存在');
    zhu_ok(zhu_res, '点赞成功', { zhu_likes: zhu_likes });
  } catch (zhu_error) {
    console.error('[drama/like] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

// 取消点赞：likes-1，返回最新点赞数（供前端再次点击点赞按钮时调用）
async function zhu_drama_unlike(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_id = parseInt(zhu_body.id, 10);
  if (!Number.isInteger(zhu_id) || zhu_id < 1) return zhu_err(zhu_res, 1, '剧目不存在');
  try {
    const zhu_likes = await zhu_drama_model.zhu_unlike_drama(zhu_id);
    if (zhu_likes === null) return zhu_err(zhu_res, 1, '剧目不存在');
    zhu_ok(zhu_res, '已取消点赞', { zhu_likes: zhu_likes });
  } catch (zhu_error) {
    console.error('[drama/unlike] 服务器错误：', zhu_error);
    zhu_err(zhu_res, 1, '服务器内部错误');
  }
}

module.exports = {
  zhu_category_list,
  zhu_drama_list,
  zhu_drama_detail,
  zhu_drama_search,
  zhu_drama_rank,
  zhu_drama_like,
  zhu_drama_unlike
};
