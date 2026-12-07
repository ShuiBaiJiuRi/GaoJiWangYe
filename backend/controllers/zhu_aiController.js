/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  AI 找剧控制器：取播放量前 20 剧目 → 调 SiliconFlow 大模型 → 解析 JSON 推荐 → 库内补全字段
  未配置 SILICONFLOW_API_KEY 或远程调用失败时，走本地关键词匹配兜底，保证功能始终可用
*/
const zhu_pool = require('../models/zhu_pool');
const { zhu_ok, zhu_err } = require('../zhu_response');

const ZHU_SILICONFLOW_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const ZHU_SILICONFLOW_MODEL = 'deepseek-ai/DeepSeek-V4-Flash';

// 播放量前 20 剧目：送入大模型的候选池（简介截前 80 字）
async function zhu_ai_top_dramas() {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_tags, LEFT(d.zhu_desc, 80) AS zhu_desc, c.zhu_name AS zhu_category_name, d.zhu_views FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id ORDER BY d.zhu_views DESC, d.id ASC LIMIT 20',
    []
  );
  return zhu_rows;
}

// 按推荐 id 列表从库补全展示字段（封面/分类名/播放量/总集数）
async function zhu_ai_fill_dramas(zhu_ids) {
  if (zhu_ids.length === 0) return [];
  const zhu_placeholders = zhu_ids.map(() => '?').join(', ');
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_views, d.zhu_episode_count, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id WHERE d.id IN (' + zhu_placeholders + ')',
    zhu_ids
  );
  const zhu_map = {};
  for (const zhu_row of zhu_rows) zhu_map[zhu_row.id] = zhu_row;
  return zhu_ids.map((zhu_id) => zhu_map[zhu_id]).filter((zhu_row) => zhu_row);
}

// 去掉 ```json 围栏后解析 AI 返回文本；失败返回 null
function zhu_parse_ai_json(zhu_content) {
  let zhu_text = String(zhu_content || '').trim();
  if (zhu_text.startsWith('```')) {
    zhu_text = zhu_text.replace(/^```[a-zA-Z]*\s*/, '').replace(/```\s*$/, '').trim();
  }
  try {
    return JSON.parse(zhu_text);
  } catch (zhu_error) {
    return null;
  }
}

// 本地兜底：按「类型词 + 分类名 + 标签」给全部剧目打分，取前 3（无需外部 API）
async function zhu_ai_local_recommend(zhu_query) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_tags, d.zhu_type, d.zhu_views, d.zhu_cover, d.zhu_episode_count, c.zhu_name AS zhu_category_name ' +
    'FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id ORDER BY d.zhu_views DESC, d.id ASC',
    []
  );

  const zhu_q = zhu_query.toLowerCase();
  // 类型关键词 → 库内 zhu_type
  const zhu_type_rules = [
    { zhu_words: ['真人'], zhu_type: 'real', zhu_label: '真人剧' },
    { zhu_words: ['漫剧', '动漫', '漫画'], zhu_type: 'comic', zhu_label: '漫剧' },
    { zhu_words: ['ai', '智能'], zhu_type: 'ai', zhu_label: 'AI剧' }
  ];

  const zhu_hit_words = [];
  const zhu_scored = zhu_rows.map((zhu_row) => {
    let zhu_score = 0;
    const zhu_reasons = [];

    zhu_type_rules.forEach((zhu_rule) => {
      const zhu_hit = zhu_rule.zhu_words.some((zhu_word) => zhu_q.includes(zhu_word));
      if (zhu_hit && zhu_row.zhu_type === zhu_rule.zhu_type) {
        zhu_score += 3;
        zhu_reasons.push('属于' + zhu_rule.zhu_label);
        if (zhu_hit_words.indexOf(zhu_rule.zhu_label) === -1) zhu_hit_words.push(zhu_rule.zhu_label);
      }
    });

    if (zhu_row.zhu_category_name && zhu_q.includes(String(zhu_row.zhu_category_name).toLowerCase())) {
      zhu_score += 5;
      zhu_reasons.push('「' + zhu_row.zhu_category_name + '」题材');
      if (zhu_hit_words.indexOf(zhu_row.zhu_category_name) === -1) zhu_hit_words.push(zhu_row.zhu_category_name);
    }

    String(zhu_row.zhu_tags || '').split(',').forEach((zhu_tag) => {
      const zhu_t = zhu_tag.trim().toLowerCase();
      if (zhu_t.length >= 2 && zhu_q.includes(zhu_t)) {
        zhu_score += 2;
        zhu_reasons.push('含「' + zhu_tag.trim() + '」标签');
        if (zhu_hit_words.indexOf(zhu_tag.trim()) === -1) zhu_hit_words.push(zhu_tag.trim());
      }
    });

    return {
      zhu_id: zhu_row.id,
      zhu_title: zhu_row.zhu_title,
      zhu_score: zhu_score,
      zhu_reason: zhu_reasons[0] || '近期高人气短剧',
      zhu_cover: zhu_row.zhu_cover,
      zhu_category_name: zhu_row.zhu_category_name,
      zhu_views: zhu_row.zhu_views,
      zhu_episode_count: zhu_row.zhu_episode_count
    };
  });

  // 有关键词命中：按分数取前 3；否则退回播放量前 3
  const zhu_matched = zhu_scored.filter((zhu_item) => zhu_item.zhu_score > 0)
    .sort((zhu_a, zhu_b) => zhu_b.zhu_score - zhu_a.zhu_score || zhu_b.zhu_views - zhu_a.zhu_views)
    .slice(0, 3);
  const zhu_picked = zhu_matched.length ? zhu_matched : zhu_scored.slice(0, 3);

  const zhu_answer = zhu_hit_words.length
    ? '根据你说的「' + zhu_hit_words.slice(0, 3).join('、') + '」，为你挑出这几部：'
    : '没太抓准你的偏好，先看看这几部高人气短剧：';

  return {
    zhu_answer: zhu_answer,
    zhu_recommend: zhu_picked.map((zhu_item) => ({
      id: zhu_item.zhu_id,
      zhu_title: zhu_item.zhu_title,
      zhu_reason: zhu_item.zhu_reason,
      zhu_cover: zhu_item.zhu_cover || '',
      zhu_category_name: zhu_item.zhu_category_name || '',
      zhu_views: zhu_item.zhu_views || 0,
      zhu_episode_count: zhu_item.zhu_episode_count || 0
    }))
  };
}

async function zhu_ai_recommend(zhu_req, zhu_res) {
  const zhu_body = zhu_req.body || {};
  const zhu_query = String(zhu_body.zhu_query || '').trim();
  if (!zhu_query || zhu_query.length > 100) {
    return zhu_err(zhu_res, 1, '请描述你想看的短剧类型');
  }

  const zhu_api_key = process.env.SILICONFLOW_API_KEY;
  // 未配置 Key：直接走本地关键词匹配，保证功能可用
  if (!zhu_api_key) {
    console.log('[ai/recommend] 未配置 SILICONFLOW_API_KEY，使用本地匹配兜底');
    try {
      const zhu_local = await zhu_ai_local_recommend(zhu_query);
      return zhu_ok(zhu_res, 'AI 推荐成功', zhu_local);
    } catch (zhu_error) {
      console.error('[ai/recommend] 本地匹配失败：', zhu_error);
      return zhu_err(zhu_res, 1, 'AI 服务暂不可用，请稍后再试');
    }
  }

  try {
    // 候选池：播放量前 20
    const zhu_top = await zhu_ai_top_dramas();
    const zhu_top_ids = zhu_top.map((zhu_row) => zhu_row.id);

    const zhu_system = '你是青苹果短剧平台的推荐助手，只能从给定剧目列表中推荐最多 3 部，必须严格只输出 JSON，格式 {"zhu_answer":"一句总结","zhu_recommend":[{"id":1,"zhu_title":"剧名","zhu_reason":"推荐理由"}]}，不要输出任何多余文字';
    const zhu_user_content = '用户需求：' + zhu_query + '\n可选剧目列表：' + JSON.stringify(zhu_top);

    // 20 秒超时中断
    const zhu_abort = new AbortController();
    const zhu_timer = setTimeout(() => zhu_abort.abort(), 20000);
    let zhu_response;
    try {
      zhu_response = await fetch(ZHU_SILICONFLOW_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + zhu_api_key
        },
        body: JSON.stringify({
          model: ZHU_SILICONFLOW_MODEL,
          temperature: 0.6,
          max_tokens: 800,
          messages: [
            { role: 'system', content: zhu_system },
            { role: 'user', content: zhu_user_content }
          ]
        }),
        signal: zhu_abort.signal
      });
    } finally {
      clearTimeout(zhu_timer);
    }

    if (!zhu_response.ok) {
      console.error('[ai/recommend] SiliconFlow 响应异常，HTTP 状态：', zhu_response.status);
      throw new Error('SiliconFlow HTTP ' + zhu_response.status);
    }

    const zhu_result = await zhu_response.json();
    const zhu_content = zhu_result.choices && zhu_result.choices[0] && zhu_result.choices[0].message
      ? zhu_result.choices[0].message.content
      : '';
    if (!zhu_content) {
      throw new Error('SiliconFlow 返回内容为空');
    }

    // 解析 JSON：失败或 recommend 非法 → 兜底返回原始文本
    const zhu_parsed = zhu_parse_ai_json(zhu_content);
    let zhu_answer = zhu_content;
    let zhu_recommend_raw = [];
    if (zhu_parsed && typeof zhu_parsed === 'object' && Array.isArray(zhu_parsed.zhu_recommend)) {
      if (typeof zhu_parsed.zhu_answer === 'string' && zhu_parsed.zhu_answer) {
        zhu_answer = zhu_parsed.zhu_answer;
      }
      zhu_recommend_raw = zhu_parsed.zhu_recommend;
    }

    // 只保留候选池内的合法推荐项（最多 3 部）
    const zhu_seen = {};
    const zhu_valid_items = [];
    for (const zhu_item of zhu_recommend_raw) {
      const zhu_id = parseInt(zhu_item && zhu_item.id, 10);
      if (Number.isInteger(zhu_id) && zhu_top_ids.includes(zhu_id) && !zhu_seen[zhu_id]) {
        zhu_seen[zhu_id] = true;
        zhu_valid_items.push({
          id: zhu_id,
          zhu_title: String(zhu_item.zhu_title || ''),
          zhu_reason: String(zhu_item.zhu_reason || '')
        });
        if (zhu_valid_items.length >= 3) break;
      }
    }

    // 从库补全封面/分类名/播放量/总集数
    const zhu_fill_rows = await zhu_ai_fill_dramas(zhu_valid_items.map((zhu_item) => zhu_item.id));
    const zhu_fill_map = {};
    for (const zhu_row of zhu_fill_rows) zhu_fill_map[zhu_row.id] = zhu_row;
    const zhu_recommend = zhu_valid_items.map((zhu_item) => {
      const zhu_fill = zhu_fill_map[zhu_item.id] || {};
      return {
        id: zhu_item.id,
        zhu_title: zhu_item.zhu_title || zhu_fill.zhu_title || '',
        zhu_reason: zhu_item.zhu_reason,
        zhu_cover: zhu_fill.zhu_cover || '',
        zhu_category_name: zhu_fill.zhu_category_name || '',
        zhu_views: zhu_fill.zhu_views || 0,
        zhu_episode_count: zhu_fill.zhu_episode_count || 0
      };
    });

    zhu_ok(zhu_res, 'AI 推荐成功', { zhu_answer: zhu_answer, zhu_recommend: zhu_recommend });
  } catch (zhu_error) {
    // 远程调用异常 / 超时：改用本地关键词匹配兜底，保证前端始终有结果
    console.error('[ai/recommend] AI 调用失败，改用本地匹配：', zhu_error);
    try {
      const zhu_local = await zhu_ai_local_recommend(zhu_query);
      return zhu_ok(zhu_res, 'AI 推荐成功', zhu_local);
    } catch (zhu_local_error) {
      console.error('[ai/recommend] 本地匹配失败：', zhu_local_error);
      return zhu_err(zhu_res, 1, 'AI 服务暂不可用，请稍后再试');
    }
  }
}

module.exports = { zhu_ai_recommend };
