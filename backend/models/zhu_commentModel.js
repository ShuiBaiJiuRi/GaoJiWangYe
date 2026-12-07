/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  评论与收藏数据模型：评论分页(JOIN 用户名)/发表评论/收藏切换/收藏列表(JOIN 剧目卡片)
*/
const zhu_pool = require('./zhu_pool');

// 剧评分页列表：JOIN zhu_user 取用户名，按评论时间倒序
async function zhu_list_comments(zhu_drama_id, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  const [zhu_rows] = await zhu_pool.query(
    'SELECT c.id, c.zhu_content, c.zhu_created_at, c.zhu_user_id, u.zhu_username FROM zhu_comment c JOIN zhu_user u ON c.zhu_user_id = u.id WHERE c.zhu_drama_id = ? ORDER BY c.zhu_created_at DESC, c.id DESC LIMIT ? OFFSET ?',
    [zhu_drama_id, zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_total FROM zhu_comment WHERE zhu_drama_id = ?',
    [zhu_drama_id]
  );
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 发表评论：返回 insert 结果（含 insertId）
async function zhu_add_comment(zhu_drama_id, zhu_user_id, zhu_content) {
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_comment (zhu_drama_id, zhu_user_id, zhu_content) VALUES (?, ?, ?)',
    [zhu_drama_id, zhu_user_id, zhu_content]
  );
  return zhu_result;
}

// 删除自己的评论：仅允许删除 zhu_user_id 匹配的评论，返回影响行数
async function zhu_delete_comment(zhu_comment_id, zhu_user_id) {
  const [zhu_result] = await zhu_pool.query(
    'DELETE FROM zhu_comment WHERE id = ? AND zhu_user_id = ?',
    [zhu_comment_id, zhu_user_id]
  );
  return zhu_result.affectedRows;
}

// 收藏切换：已收藏则删除、未收藏则插入；返回当前收藏态与该剧收藏总数
async function zhu_toggle_favorite(zhu_user_id, zhu_drama_id) {
  const [zhu_exist_rows] = await zhu_pool.query(
    'SELECT id FROM zhu_favorite WHERE zhu_user_id = ? AND zhu_drama_id = ?',
    [zhu_user_id, zhu_drama_id]
  );
  const zhu_exists = zhu_exist_rows.length > 0;
  if (zhu_exists) {
    await zhu_pool.query(
      'DELETE FROM zhu_favorite WHERE zhu_user_id = ? AND zhu_drama_id = ?',
      [zhu_user_id, zhu_drama_id]
    );
  } else {
    await zhu_pool.query(
      'INSERT INTO zhu_favorite (zhu_user_id, zhu_drama_id) VALUES (?, ?)',
      [zhu_user_id, zhu_drama_id]
    );
  }
  const [zhu_count_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_count FROM zhu_favorite WHERE zhu_drama_id = ?',
    [zhu_drama_id]
  );
  return { zhu_favorited: !zhu_exists, zhu_favorite_count: zhu_count_rows[0].zhu_count };
}

// 我的收藏列表：JOIN zhu_drama 取剧目卡片字段，按收藏时间倒序
async function zhu_list_favorites(zhu_user_id) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_episode_count, d.zhu_views FROM zhu_favorite f JOIN zhu_drama d ON f.zhu_drama_id = d.id WHERE f.zhu_user_id = ? ORDER BY f.zhu_created_at DESC, f.id DESC',
    [zhu_user_id]
  );
  return zhu_rows;
}

// 全站最新评论：JOIN 用户与剧目，供社区页展示（含剧名/封面/用户名/内容/时间）
async function zhu_list_latest_comments(zhu_limit) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT c.id, c.zhu_content, c.zhu_created_at, c.zhu_drama_id, u.zhu_username, d.zhu_title, d.zhu_cover FROM zhu_comment c JOIN zhu_user u ON c.zhu_user_id = u.id JOIN zhu_drama d ON c.zhu_drama_id = d.id ORDER BY c.zhu_created_at DESC, c.id DESC LIMIT ?',
    [zhu_limit]
  );
  return zhu_rows;
}

module.exports = {
  zhu_list_comments,
  zhu_add_comment,
  zhu_delete_comment,
  zhu_toggle_favorite,
  zhu_list_favorites,
  zhu_list_latest_comments
};
