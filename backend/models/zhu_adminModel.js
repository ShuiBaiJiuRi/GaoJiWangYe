/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  后台管理数据模型：剧目/分类/用户/评论 CRUD + 平台统计（SQL 全部 ? 参数化）
*/
const zhu_pool = require('./zhu_pool');

// 动态 SET 子句：由白名单字段拼装，值一律走 ? 占位
function zhu_build_set(zhu_fields) {
  const zhu_sets = [];
  const zhu_values = [];
  for (const [zhu_key, zhu_value] of Object.entries(zhu_fields)) {
    zhu_sets.push('`' + zhu_key + '` = ?');
    zhu_values.push(zhu_value);
  }
  return { zhu_set_sql: zhu_sets.join(', '), zhu_values: zhu_values };
}

// ==================== 剧目 ====================

// 剧目分页列表：kw 匹配 zhu_title/zhu_tags，JOIN 分类取名称
async function zhu_admin_list_dramas(zhu_kw, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  const zhu_base_sql = 'SELECT d.id, d.zhu_title, d.zhu_cover, d.zhu_category_id, d.zhu_tags, d.zhu_desc, d.zhu_episode_count, d.zhu_status, d.zhu_views, d.zhu_likes, d.zhu_created_at, c.zhu_name AS zhu_category_name FROM zhu_drama d LEFT JOIN zhu_category c ON d.zhu_category_id = c.id';
  if (zhu_kw) {
    const zhu_kw_like = '%' + zhu_kw + '%';
    const [zhu_rows] = await zhu_pool.query(
      zhu_base_sql + ' WHERE d.zhu_title LIKE ? OR d.zhu_tags LIKE ? ORDER BY d.zhu_created_at DESC, d.id DESC LIMIT ? OFFSET ?',
      [zhu_kw_like, zhu_kw_like, zhu_size, zhu_offset]
    );
    const [zhu_count_rows] = await zhu_pool.query(
      'SELECT COUNT(*) AS zhu_total FROM zhu_drama WHERE zhu_title LIKE ? OR zhu_tags LIKE ?',
      [zhu_kw_like, zhu_kw_like]
    );
    return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
  }
  const [zhu_rows] = await zhu_pool.query(
    zhu_base_sql + ' ORDER BY d.zhu_created_at DESC, d.id DESC LIMIT ? OFFSET ?',
    [zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_total FROM zhu_drama');
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 新增剧目：fields 为白名单键值对象，返回 insert 结果
async function zhu_admin_add_drama(zhu_fields) {
  const zhu_built = zhu_build_set(zhu_fields);
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_drama SET ' + zhu_built.zhu_set_sql,
    zhu_built.zhu_values
  );
  return zhu_result;
}

// 更新剧目：返回 update 结果（affectedRows=0 表示剧目不存在）
async function zhu_admin_update_drama(zhu_id, zhu_fields) {
  const zhu_built = zhu_build_set(zhu_fields);
  const [zhu_result] = await zhu_pool.query(
    'UPDATE zhu_drama SET ' + zhu_built.zhu_set_sql + ' WHERE id = ?',
    zhu_built.zhu_values.concat([zhu_id])
  );
  return zhu_result;
}

// 删除剧目：事务内级联删除剧集/评论/收藏；剧目不存在返回 null
async function zhu_admin_del_drama(zhu_id) {
  const zhu_conn = await zhu_pool.getConnection();
  try {
    await zhu_conn.beginTransaction();
    const [zhu_result] = await zhu_conn.query('DELETE FROM zhu_drama WHERE id = ?', [zhu_id]);
    if (zhu_result.affectedRows === 0) {
      await zhu_conn.rollback();
      return null;
    }
    await zhu_conn.query('DELETE FROM zhu_episode WHERE zhu_drama_id = ?', [zhu_id]);
    await zhu_conn.query('DELETE FROM zhu_comment WHERE zhu_drama_id = ?', [zhu_id]);
    await zhu_conn.query('DELETE FROM zhu_favorite WHERE zhu_drama_id = ?', [zhu_id]);
    await zhu_conn.commit();
    return true;
  } catch (zhu_error) {
    await zhu_conn.rollback();
    throw zhu_error;
  } finally {
    zhu_conn.release();
  }
}

// ==================== 分类 ====================

// 分类列表：kw 匹配 zhu_name，按 zhu_sort 升序
async function zhu_admin_list_categories(zhu_kw) {
  if (zhu_kw) {
    const [zhu_rows] = await zhu_pool.query(
      'SELECT id, zhu_name, zhu_sort FROM zhu_category WHERE zhu_name LIKE ? ORDER BY zhu_sort ASC, id ASC',
      ['%' + zhu_kw + '%']
    );
    return zhu_rows;
  }
  const [zhu_rows] = await zhu_pool.query(
    'SELECT id, zhu_name, zhu_sort FROM zhu_category ORDER BY zhu_sort ASC, id ASC'
  );
  return zhu_rows;
}

// 分类 id 是否存在
async function zhu_admin_category_exists(zhu_id) {
  const [zhu_rows] = await zhu_pool.query('SELECT id FROM zhu_category WHERE id = ?', [zhu_id]);
  return zhu_rows.length > 0;
}

// 新增分类：返回 insert 结果
async function zhu_admin_add_category(zhu_name, zhu_sort) {
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_category (zhu_name, zhu_sort) VALUES (?, ?)',
    [zhu_name, zhu_sort]
  );
  return zhu_result;
}

// 更新分类：返回 update 结果
async function zhu_admin_update_category(zhu_id, zhu_fields) {
  const zhu_built = zhu_build_set(zhu_fields);
  const [zhu_result] = await zhu_pool.query(
    'UPDATE zhu_category SET ' + zhu_built.zhu_set_sql + ' WHERE id = ?',
    zhu_built.zhu_values.concat([zhu_id])
  );
  return zhu_result;
}

// 统计分类下剧目数（删除前的守卫条件）
async function zhu_admin_count_dramas_in_category(zhu_id) {
  const [zhu_rows] = await zhu_pool.query(
    'SELECT COUNT(*) AS zhu_count FROM zhu_drama WHERE zhu_category_id = ?',
    [zhu_id]
  );
  return zhu_rows[0].zhu_count;
}

// 删除分类：返回 update 结果（affectedRows=0 表示分类不存在）
async function zhu_admin_del_category(zhu_id) {
  const [zhu_result] = await zhu_pool.query('DELETE FROM zhu_category WHERE id = ?', [zhu_id]);
  return zhu_result;
}

// ==================== 用户 ====================

// 用户分页列表：kw 匹配 zhu_username/zhu_email，绝不下发 zhu_password 字段
async function zhu_admin_list_users(zhu_kw, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  const zhu_base_sql = 'SELECT id, zhu_username, zhu_email, zhu_is_admin, zhu_created_at FROM zhu_user';
  if (zhu_kw) {
    const zhu_kw_like = '%' + zhu_kw + '%';
    const [zhu_rows] = await zhu_pool.query(
      zhu_base_sql + ' WHERE zhu_username LIKE ? OR zhu_email LIKE ? ORDER BY zhu_created_at DESC, id DESC LIMIT ? OFFSET ?',
      [zhu_kw_like, zhu_kw_like, zhu_size, zhu_offset]
    );
    const [zhu_count_rows] = await zhu_pool.query(
      'SELECT COUNT(*) AS zhu_total FROM zhu_user WHERE zhu_username LIKE ? OR zhu_email LIKE ?',
      [zhu_kw_like, zhu_kw_like]
    );
    return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
  }
  const [zhu_rows] = await zhu_pool.query(
    zhu_base_sql + ' ORDER BY zhu_created_at DESC, id DESC LIMIT ? OFFSET ?',
    [zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_total FROM zhu_user');
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 用户 id 是否存在
async function zhu_admin_user_exists(zhu_id) {
  const [zhu_rows] = await zhu_pool.query('SELECT id FROM zhu_user WHERE id = ?', [zhu_id]);
  return zhu_rows.length > 0;
}

// 新增用户：密码传 bcrypt 哈希，返回 insert 结果
async function zhu_admin_add_user(zhu_username, zhu_password_hash, zhu_email, zhu_is_admin) {
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_user (zhu_username, zhu_password, zhu_email, zhu_is_admin) VALUES (?, ?, ?, ?)',
    [zhu_username, zhu_password_hash, zhu_email, zhu_is_admin]
  );
  return zhu_result;
}

// 更新用户：可选 zhu_email/zhu_is_admin/zhu_password（传了才改），返回 update 结果
async function zhu_admin_update_user(zhu_id, zhu_fields) {
  const zhu_built = zhu_build_set(zhu_fields);
  const [zhu_result] = await zhu_pool.query(
    'UPDATE zhu_user SET ' + zhu_built.zhu_set_sql + ' WHERE id = ?',
    zhu_built.zhu_values.concat([zhu_id])
  );
  return zhu_result;
}

// 删除用户：返回 delete 结果
async function zhu_admin_del_user(zhu_id) {
  const [zhu_result] = await zhu_pool.query('DELETE FROM zhu_user WHERE id = ?', [zhu_id]);
  return zhu_result;
}

// ==================== 评论 ====================

// 评论分页列表：kw 匹配 zhu_content，JOIN 用户名 + 剧名
async function zhu_admin_list_comments(zhu_kw, zhu_page, zhu_size) {
  const zhu_offset = (zhu_page - 1) * zhu_size;
  const zhu_base_sql = 'SELECT cm.id, cm.zhu_drama_id, cm.zhu_user_id, cm.zhu_content, cm.zhu_created_at, u.zhu_username, d.zhu_title AS zhu_drama_title FROM zhu_comment cm JOIN zhu_user u ON cm.zhu_user_id = u.id JOIN zhu_drama d ON cm.zhu_drama_id = d.id';
  if (zhu_kw) {
    const zhu_kw_like = '%' + zhu_kw + '%';
    const [zhu_rows] = await zhu_pool.query(
      zhu_base_sql + ' WHERE cm.zhu_content LIKE ? ORDER BY cm.zhu_created_at DESC, cm.id DESC LIMIT ? OFFSET ?',
      [zhu_kw_like, zhu_size, zhu_offset]
    );
    const [zhu_count_rows] = await zhu_pool.query(
      'SELECT COUNT(*) AS zhu_total FROM zhu_comment WHERE zhu_content LIKE ?',
      [zhu_kw_like]
    );
    return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
  }
  const [zhu_rows] = await zhu_pool.query(
    zhu_base_sql + ' ORDER BY cm.zhu_created_at DESC, cm.id DESC LIMIT ? OFFSET ?',
    [zhu_size, zhu_offset]
  );
  const [zhu_count_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_total FROM zhu_comment');
  return { list: zhu_rows, total: zhu_count_rows[0].zhu_total };
}

// 剧目 id 是否存在（评论新增时校验）
async function zhu_admin_drama_exists(zhu_id) {
  const [zhu_rows] = await zhu_pool.query('SELECT id FROM zhu_drama WHERE id = ?', [zhu_id]);
  return zhu_rows.length > 0;
}

// 新增评论：返回 insert 结果
async function zhu_admin_add_comment(zhu_drama_id, zhu_user_id, zhu_content) {
  const [zhu_result] = await zhu_pool.query(
    'INSERT INTO zhu_comment (zhu_drama_id, zhu_user_id, zhu_content) VALUES (?, ?, ?)',
    [zhu_drama_id, zhu_user_id, zhu_content]
  );
  return zhu_result;
}

// 更新评论（只改 zhu_content）：返回 update 结果
async function zhu_admin_update_comment(zhu_id, zhu_content) {
  const [zhu_result] = await zhu_pool.query(
    'UPDATE zhu_comment SET zhu_content = ? WHERE id = ?',
    [zhu_content, zhu_id]
  );
  return zhu_result;
}

// 删除评论：返回 delete 结果
async function zhu_admin_del_comment(zhu_id) {
  const [zhu_result] = await zhu_pool.query('DELETE FROM zhu_comment WHERE id = ?', [zhu_id]);
  return zhu_result;
}

// ==================== 平台统计 ====================

// 近 7 天补全：查询结果按日期建 map，缺的天数补 0（JS 侧补全）
function zhu_fill_last7(zhu_rows) {
  const zhu_map = {};
  for (const zhu_row of zhu_rows) {
    zhu_map[String(zhu_row.zhu_date)] = Number(zhu_row.zhu_count);
  }
  const zhu_list = [];
  const zhu_now = new Date();
  for (let zhu_i = 6; zhu_i >= 0; zhu_i--) {
    const zhu_day = new Date(zhu_now.getFullYear(), zhu_now.getMonth(), zhu_now.getDate() - zhu_i);
    const zhu_date = zhu_day.getFullYear() + '-' +
      String(zhu_day.getMonth() + 1).padStart(2, '0') + '-' +
      String(zhu_day.getDate()).padStart(2, '0');
    zhu_list.push({ zhu_date: zhu_date, zhu_count: zhu_map[zhu_date] || 0 });
  }
  return zhu_list;
}

// 平台统计总览：总量 + 分类分布 + 近 7 天用户/评论趋势
async function zhu_admin_stat_overview() {
  const [zhu_drama_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_count, COALESCE(SUM(zhu_views), 0) AS zhu_view_total FROM zhu_drama');
  const [zhu_user_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_count FROM zhu_user');
  const [zhu_comment_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_count FROM zhu_comment');
  const [zhu_favorite_rows] = await zhu_pool.query('SELECT COUNT(*) AS zhu_count FROM zhu_favorite');
  const [zhu_category_stats] = await zhu_pool.query(
    'SELECT c.zhu_name, COUNT(d.id) AS zhu_count FROM zhu_category c LEFT JOIN zhu_drama d ON d.zhu_category_id = c.id GROUP BY c.id, c.zhu_name ORDER BY c.zhu_sort ASC, c.id ASC'
  );
  const [zhu_user_last7_rows] = await zhu_pool.query(
    'SELECT DATE(zhu_created_at) AS zhu_date, COUNT(*) AS zhu_count FROM zhu_user WHERE zhu_created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(zhu_created_at)'
  );
  const [zhu_comment_last7_rows] = await zhu_pool.query(
    'SELECT DATE(zhu_created_at) AS zhu_date, COUNT(*) AS zhu_count FROM zhu_comment WHERE zhu_created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(zhu_created_at)'
  );

  return {
    zhu_totals: {
      zhu_drama_count: zhu_drama_rows[0].zhu_count,
      zhu_user_count: zhu_user_rows[0].zhu_count,
      zhu_comment_count: zhu_comment_rows[0].zhu_count,
      zhu_favorite_count: zhu_favorite_rows[0].zhu_count,
      zhu_view_total: Number(zhu_drama_rows[0].zhu_view_total)
    },
    zhu_category_stats: zhu_category_stats,
    zhu_user_last7: zhu_fill_last7(zhu_user_last7_rows),
    zhu_comment_last7: zhu_fill_last7(zhu_comment_last7_rows)
  };
}

module.exports = {
  zhu_admin_list_dramas,
  zhu_admin_add_drama,
  zhu_admin_update_drama,
  zhu_admin_del_drama,
  zhu_admin_list_categories,
  zhu_admin_category_exists,
  zhu_admin_add_category,
  zhu_admin_update_category,
  zhu_admin_count_dramas_in_category,
  zhu_admin_del_category,
  zhu_admin_list_users,
  zhu_admin_user_exists,
  zhu_admin_add_user,
  zhu_admin_update_user,
  zhu_admin_del_user,
  zhu_admin_list_comments,
  zhu_admin_drama_exists,
  zhu_admin_add_comment,
  zhu_admin_update_comment,
  zhu_admin_del_comment,
  zhu_admin_stat_overview
};
