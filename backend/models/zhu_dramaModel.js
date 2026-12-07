/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  短剧数据模型：分类列表/剧目分页/详情(含剧集+评论数+收藏数+相关推荐)/搜索/榜单/点赞
*/
const zhu_pool = require('./zhu_pool');

// 分类列表（按 zhu_sort 升序）
async function zhu_list_categories() {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT id, zhu_name, zhu_sort FROM zhu_category ORDER BY zhu_sort ASC, id ASC'
  );
  return zhu_rows;
}

// 剧目分页列表：LEFT JOIN zhu_category 取 zhu_category_name；zhu_category_id>0 时按分类过滤
async function zhu_list_dramas(zhu_category_id, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  if (zhu_category_id > 0) {
    const [zhu_rows] = await zhu_pool.query(
      'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_category_id, d.zhu_tags, d.zhu_desc, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, d.zhu_created_at, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id WHERE d.zhu_category_id = ? ORDER BY d.zhu_created_at DESC, d.id DESC LIMIT ? OFFSET ?',
      [zhu_category_id, zhu_size, zhu_offset]
    );
    const [zhu_count_rows] = await zhu_pool.query(
      'SELECT COUNT(*) AS zhu_total FROM zhu_drama WHERE zhu_category_id = ?',
      [zhu_category_id]
    );
    return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
  }
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_category_id, d.zhu_tags, d.zhu_desc, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, d.zhu_created_at, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id ORDER BY d.zhu_created_at DESC, d.id DESC LIMIT ? OFFSET ?',
    [zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_total FROM zhu_drama'
  );
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 剧目详情：剧集按 zhu_ep_no 升序，附评论数/收藏数/同分类相关推荐（前 4 条排除自身）
async function zhu_get_drama_detail(zhu_id) {
  const [zhu_drama_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_category_id, d.zhu_tags, d.zhu_desc, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, d.zhu_created_at, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id WHERE d.id = ?',
    [zhu_id]
  );
  if (zhu_drama_rows.length === 0) return null;
  const zhu_drama = zhu_drama_rows[0];

  const [zhu_episode_list] = await zhu_pool.query(
    'SELECT id, zhu_drama_id, zhu_ep_no, zhu_duration, zhu_is_free FROM zhu_episode WHERE zhu_drama_id = ? ORDER BY zhu_ep_no ASC',
    [zhu_id]
  );
  const [zhu_comment_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_count FROM zhu_comment WHERE zhu_drama_id = ?',
    [zhu_id]
  );
  const [zhu_favorite_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_count FROM zhu_favorite WHERE zhu_drama_id = ?',
    [zhu_id]
  );
  const [zhu_related] = await zhu_pool.query(
    'SELECT id, zhu_title, zhu_cover, zhu_category_id, zhu_episode_count, zhu_status, zhu_views, zhu_likes FROM zhu_drama WHERE zhu_category_id = ? AND id <> ? ORDER BY zhu_views DESC, id ASC LIMIT 4',
    [zhu_drama.zhu_category_id, zhu_id]
  );

  zhu_drama.zhu_episode_list = zhu_episode_list;
  zhu_drama.zhu_comment_count = zhu_comment_rows[0].zhu_count;
  zhu_drama.zhu_favorite_count = zhu_favorite_rows[0].zhu_count;
  zhu_drama.zhu_related = zhu_related;
  return zhu_drama;
}

// 关键词搜索：LIKE 匹配 zhu_title / zhu_tags / zhu_desc
async function zhu_search_dramas(zhu_kw, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  const zhu_kw_like = '%' + zhu_kw + '%';
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_category_id, d.zhu_tags, d.zhu_desc, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, d.zhu_created_at, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id WHERE d.zhu_title LIKE ? OR d.zhu_tags LIKE ? OR d.zhu_desc LIKE ? ORDER BY d.zhu_views DESC, d.id ASC LIMIT ? OFFSET ?',
    [zhu_kw_like, zhu_kw_like, zhu_kw_like, zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_total FROM zhu_drama WHERE zhu_title LIKE ? OR zhu_tags LIKE ? OR zhu_desc LIKE ?',
    [zhu_kw_like, zhu_kw_like, zhu_kw_like]
  );
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 榜单：hot=播放量降序 / new=创建时间降序 / finish=完结(zhu_status=2)按播放量降序
async function zhu_rank_dramas(zhu_type, zhu_size) {
  let zhu_rows = [];
  if (zhu_type === 'hot') {
    [zhu_rows] = await zhu_pool.query(
      'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_tags, d.zhu_desc, d.zhu_category_id, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, (SELECT COUNT(*) FROM zhu_favorite f WHERE f.zhu_drama_id = d.id) AS zhu_favorite_count FROM zhu_drama d ORDER BY d.zhu_views DESC, d.id ASC LIMIT ?',
      [zhu_size]
    );
  } else if (zhu_type === 'new') {
    [zhu_rows] = await zhu_pool.query(
      'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_tags, d.zhu_desc, d.zhu_category_id, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, (SELECT COUNT(*) FROM zhu_favorite f WHERE f.zhu_drama_id = d.id) AS zhu_favorite_count FROM zhu_drama d ORDER BY d.zhu_created_at DESC, d.id DESC LIMIT ?',
      [zhu_size]
    );
  } else if (zhu_type === 'finish') {
    [zhu_rows] = await zhu_pool.query(
      'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_tags, d.zhu_desc, d.zhu_category_id, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, (SELECT COUNT(*) FROM zhu_favorite f WHERE f.zhu_drama_id = d.id) AS zhu_favorite_count FROM zhu_drama d WHERE d.zhu_status = 2 ORDER BY d.zhu_views DESC, d.id ASC LIMIT ?',
      [zhu_size]
    );
  }
  return zhu_rows;
}

// 点赞：zhu_likes+1 并返回新值；剧目不存在返回 null
async function zhu_like_drama(zhu_id) {
  const [zhu_update_result] = await zhu_pool.query(
    'UPDATE zhu_drama SET zhu_likes = zhu_likes + 1 WHERE id = ?',
    [zhu_id]
  );
  if (zhu_update_result.affectedRows === 0) return null;
  const [zhu_rows] = await zhu_pool.query(
    'SELECT zhu_likes FROM zhu_drama WHERE id = ?',
    [zhu_id]
  );
  return zhu_rows.length > 0 ? zhu_rows[0].zhu_likes : null;
}

module.exports = {
  zhu_list_categories,
  zhu_list_dramas,
  zhu_get_drama_detail,
  zhu_search_dramas,
  zhu_rank_dramas,
  zhu_like_drama
};
