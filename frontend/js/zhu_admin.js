/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  后台管理页逻辑（admin.html）：
  鉴权 → 侧边栏面板切换 → 数据总览（本地 ECharts 柱状图/折线图）→
  剧目 / 分类 / 用户 / 评论 四大管理面板（列表 + 分页 + 模态新增编辑 + 删除确认）
  所有接口经 zhu_common.js 的 zhu_fetch 调用（自动带 Bearer token，401 统一跳登录页）
*/

/* ==================== 0. 通用工具 ==================== */
// NodeList / 数组统一遍历
function zhu_each(zhu_list, zhu_fn) {
  return Array.prototype.forEach.call(zhu_list || [], zhu_fn);
}
// HTML 转义（表格/模态渲染用户数据前统一转义，防注入）
function zhu_esc(zhu_str) {
  return String(zhu_str === null || zhu_str === undefined ? '' : zhu_str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
// 取整数（非法返回默认值）
function zhu_to_int(zhu_raw, zhu_default) {
  var zhu_n = parseInt(zhu_raw, 10);
  return Number.isInteger(zhu_n) ? zhu_n : zhu_default;
}
// 401 统一提示（zhu_fetch 收到 401 时已记录回跳地址并跳登录页，这里补一条 toast）
function zhu_handle_401(zhu_res) {
  if (zhu_res && zhu_res.code === 401) {
    zhu_toast(zhu_res.msg || '请先登录');
    console.error('[admin] 接口返回 401：', zhu_res.msg);
    return true;
  }
  return false;
}
// 统一响应处理：成功返回 data，失败 toast 后端 msg 并输出控制台
function zhu_check_data(zhu_res, zhu_tip) {
  if (zhu_handle_401(zhu_res)) return null;
  if (!zhu_res || zhu_res.code !== 0 || !zhu_res.data) {
    var zhu_msg = (zhu_res && zhu_res.msg) || zhu_tip || '请求失败';
    zhu_toast(zhu_msg);
    console.error('[admin]', zhu_tip || '接口异常：', zhu_res);
    return null;
  }
  return zhu_res.data;
}
// 模态显隐
function zhu_show_modal(zhu_id) { document.getElementById(zhu_id).classList.add('zhu_show'); }
function zhu_hide_modal(zhu_id) { document.getElementById(zhu_id).classList.remove('zhu_show'); }
// 绑定模态关闭（× / 取消按钮 data-zhu-close + 点击遮罩空白处）
function zhu_bind_modal(zhu_id) {
  var zhu_mask = document.getElementById(zhu_id);
  if (!zhu_mask) return;
  zhu_mask.addEventListener('click', function (zhu_e) {
    if (zhu_e.target === zhu_mask) zhu_hide_modal(zhu_id);
  });
  zhu_each(zhu_mask.querySelectorAll('[data-zhu-close]'), function (zhu_el) {
    zhu_el.addEventListener('click', function () { zhu_hide_modal(zhu_id); });
  });
}

/* ==================== 1. 全局状态 ==================== */
var zhu_admin_state = {
  zhu_panel: 'stat',                                        // 当前面板
  zhu_drama: { kw: '', page: 1, size: 8, total: 0 },        // 剧目分页状态
  zhu_user: { page: 1, size: 8, total: 0 },                // 用户分页状态
  zhu_comment: { kw: '', page: 1, size: 8, total: 0 },     // 评论分页状态
  zhu_categories: [],                                       // 分类下拉数据（GET /api/category/list）
  zhu_drama_rows: {},                                       // 剧目行缓存 id → row
  zhu_category_rows: {},                                    // 分类行缓存
  zhu_user_rows: {},                                        // 用户行缓存
  zhu_comment_rows: {},                                     // 评论行缓存
  zhu_drama_editing: null,                                  // 剧目编辑中行
  zhu_category_editing: null,                              // 分类编辑中行
  zhu_user_editing: null,                                  // 用户编辑中行
  zhu_comment_editing: null                                // 评论编辑中行
};
var zhu_chart_category = null; // 各分类剧目数柱状图实例
var zhu_chart_trend = null;    // 近 7 天趋势折线图实例

// 面板标题（顶栏展示）
var zhu_panel_titles = {
  stat: '数据总览',
  drama: '剧目管理',
  category: '分类管理',
  user: '用户管理',
  comment: '评论管理'
};

/* ==================== 2. 面板切换 ==================== */
function zhu_switch_panel(zhu_key) {
  if (!zhu_panel_titles[zhu_key]) return;
  zhu_admin_state.zhu_panel = zhu_key;
  // 侧边菜单高亮
  zhu_each(document.querySelectorAll('.zhu_admin_menu a[data-zhu-panel]'), function (zhu_a) {
    zhu_a.classList.toggle('zhu_active', zhu_a.getAttribute('data-zhu-panel') === zhu_key);
  });
  // 内容区面板切换显示
  zhu_each(document.querySelectorAll('.zhu_panel'), function (zhu_sec) {
    zhu_sec.classList.toggle('zhu_active', zhu_sec.id === 'zhu_panel_' + zhu_key);
  });
  document.getElementById('zhu_topbar_title').textContent = zhu_panel_titles[zhu_key];
  // 每次切换到面板即拉取最新数据
  if (zhu_key === 'stat') zhu_load_stat();
  else if (zhu_key === 'drama') zhu_load_drama_list();
  else if (zhu_key === 'category') zhu_load_category_list();
  else if (zhu_key === 'user') zhu_load_user_list();
  else if (zhu_key === 'comment') zhu_load_comment_list();
}

/* ==================== 3. 数据总览（统计卡 + ECharts） ==================== */
function zhu_load_stat() {
  zhu_fetch('/api/admin/stat/overview').then(function (zhu_res) {
    var zhu_loading = document.getElementById('zhu_stat_loading');
    if (zhu_loading) zhu_loading.style.display = 'none';
    var zhu_data = zhu_check_data(zhu_res, '获取统计数据失败');
    if (!zhu_data) return;
    var zhu_totals = zhu_data.zhu_totals || {};
    document.getElementById('zhu_stat_drama').textContent = zhu_totals.zhu_drama_count || 0;
    document.getElementById('zhu_stat_user').textContent = zhu_totals.zhu_user_count || 0;
    document.getElementById('zhu_stat_comment').textContent = zhu_totals.zhu_comment_count || 0;
    document.getElementById('zhu_stat_favorite').textContent = zhu_totals.zhu_favorite_count || 0;
    // 总播放量用 zhu_format_count 格式化（≥1万 → x.x万）
    document.getElementById('zhu_stat_views').textContent = zhu_format_count(zhu_totals.zhu_view_total || 0);
    zhu_render_category_chart(zhu_data.zhu_category_stats || []);
    zhu_render_trend_chart(zhu_data.zhu_user_last7 || [], zhu_data.zhu_comment_last7 || []);
  });
}

// 柱状图：各分类剧目数（绿色渐变 bar）
function zhu_render_category_chart(zhu_rows) {
  var zhu_el = document.getElementById('zhu_chart_category');
  if (!zhu_el) return;
  if (typeof echarts === 'undefined') { zhu_el.textContent = '图表库加载失败'; return; }
  if (!zhu_chart_category) zhu_chart_category = echarts.init(zhu_el);
  var zhu_names = zhu_rows.map(function (zhu_r) { return zhu_r.zhu_name; });
  var zhu_counts = zhu_rows.map(function (zhu_r) { return Number(zhu_r.zhu_count) || 0; });
  zhu_chart_category.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 16, top: 28, bottom: 30 },
    xAxis: {
      type: 'category',
      data: zhu_names,
      axisLabel: { color: 'rgba(255,255,255,.6)', interval: 0, rotate: zhu_names.length > 8 ? 32 : 0 },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.18)' } },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      name: '剧目数',
      nameTextStyle: { color: '#6b7683' },
      axisLabel: { color: 'rgba(255,255,255,.6)' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }
    },
    series: [{
      name: '剧目数',
      type: 'bar',
      barMaxWidth: 34,
      itemStyle: {
        borderRadius: [4, 4, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#ff9500' },
          { offset: 1, color: '#e08600' }
        ])
      },
      data: zhu_counts
    }]
  });
  zhu_chart_category.resize();
}

// 折线图：近 7 天新增用户 / 新增评论（双 series，x=zhu_date）
function zhu_render_trend_chart(zhu_user_rows, zhu_comment_rows) {
  var zhu_el = document.getElementById('zhu_chart_trend');
  if (!zhu_el) return;
  if (typeof echarts === 'undefined') { zhu_el.textContent = '图表库加载失败'; return; }
  if (!zhu_chart_trend) zhu_chart_trend = echarts.init(zhu_el);
  // 两组数据日期一致（后端补全近 7 天），取用户组日期为 x 轴；按日期对齐取值
  var zhu_dates = zhu_user_rows.map(function (zhu_r) { return zhu_r.zhu_date; });
  var zhu_user_map = {};
  var zhu_comment_map = {};
  zhu_user_rows.forEach(function (zhu_r) { zhu_user_map[zhu_r.zhu_date] = Number(zhu_r.zhu_count) || 0; });
  zhu_comment_rows.forEach(function (zhu_r) { zhu_comment_map[zhu_r.zhu_date] = Number(zhu_r.zhu_count) || 0; });
  var zhu_user_counts = zhu_dates.map(function (zhu_d) { return zhu_user_map[zhu_d] || 0; });
  var zhu_comment_counts = zhu_dates.map(function (zhu_d) { return zhu_comment_map[zhu_d] || 0; });
  zhu_chart_trend.setOption({
    color: ['#ff9500', '#ffffff'],
    tooltip: { trigger: 'axis' },
    legend: { data: ['新增用户', '新增评论'], textStyle: { color: 'rgba(255,255,255,.6)' }, top: 0 },
    grid: { left: 40, right: 16, top: 36, bottom: 30 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: zhu_dates,
      axisLabel: { color: 'rgba(255,255,255,.6)' },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.18)' } },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: 'rgba(255,255,255,.6)' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }
    },
    series: [
      {
        name: '新增用户',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2.5 },
        areaStyle: { opacity: .12 },
        data: zhu_user_counts
      },
      {
        name: '新增评论',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2.5 },
        areaStyle: { opacity: .1 },
        data: zhu_comment_counts
      }
    ]
  });
  zhu_chart_trend.resize();
}

/* ==================== 4. 通用分页渲染 ==================== */
/*
  zhu_render_pager(页码容器id, 信息spanid, 当前页, 总条数, 每页大小, 翻页回调)
  结构：上一页 + 页码窗口（最多 7 个）+ 下一页；按钮样式复用 zhu_style.css 的 .zhu_pagination
*/
function zhu_render_pager(zhu_pager_id, zhu_info_id, zhu_page, zhu_total, zhu_size, zhu_on_page) {
  var zhu_pager = document.getElementById(zhu_pager_id);
  var zhu_info = document.getElementById(zhu_info_id);
  var zhu_pages = Math.max(1, Math.ceil((zhu_total || 0) / (zhu_size || 8)));
  zhu_page = Math.min(Math.max(1, zhu_page), zhu_pages);
  if (zhu_info) zhu_info.textContent = '共 ' + (zhu_total || 0) + ' 条 · ' + zhu_pages + ' 页';
  if (!zhu_pager) return;
  var zhu_html = '<button' + (zhu_page <= 1 ? ' disabled' : '') + ' data-zhu-page="' + (zhu_page - 1) + '">上一页</button>';
  var zhu_start = Math.max(1, Math.min(zhu_page - 3, zhu_pages - 6));
  var zhu_end = Math.min(zhu_pages, zhu_start + 6);
  for (var zhu_i = zhu_start; zhu_i <= zhu_end; zhu_i++) {
    zhu_html += '<button class="' + (zhu_i === zhu_page ? 'zhu_active' : '') + '" data-zhu-page="' + zhu_i + '">' + zhu_i + '</button>';
  }
  zhu_html += '<button' + (zhu_page >= zhu_pages ? ' disabled' : '') + ' data-zhu-page="' + (zhu_page + 1) + '">下一页</button>';
  zhu_pager.innerHTML = zhu_html;
  // 事件委托：点击页码按钮换页并重载列表
  zhu_pager.onclick = function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('button[data-zhu-page]');
    if (!zhu_btn || zhu_btn.disabled) return;
    var zhu_next = zhu_to_int(zhu_btn.getAttribute('data-zhu-page'), 0);
    if (zhu_next >= 1 && zhu_next <= zhu_pages && zhu_next !== zhu_page) zhu_on_page(zhu_next);
  };
}

/* ==================== 5. 分类下拉数据（剧目表单复用，GET /api/category/list） ==================== */
function zhu_fill_category_options() {
  var zhu_sel = document.getElementById('zhu_drama_form_category');
  if (!zhu_sel) return;
  var zhu_html = '<option value="">请选择分类</option>';
  zhu_each(zhu_admin_state.zhu_categories, function (zhu_c) {
    zhu_html += '<option value="' + zhu_c.id + '">' + zhu_esc(zhu_c.zhu_name) + '</option>';
  });
  zhu_sel.innerHTML = zhu_html;
}
function zhu_load_category_options() {
  return zhu_fetch('/api/category/list').then(function (zhu_res) {
    if (zhu_res && zhu_res.code === 0 && zhu_res.data && zhu_res.data.list) {
      zhu_admin_state.zhu_categories = zhu_res.data.list || [];
    } else {
      console.error('[admin] 获取分类下拉数据失败：', zhu_res);
    }
    zhu_fill_category_options();
  });
}

/* ==================== 6. 剧目管理 ==================== */
function zhu_load_drama_list() {
  var zhu_s = zhu_admin_state.zhu_drama;
  var zhu_tbody = document.getElementById('zhu_drama_tbody');
  zhu_tbody.innerHTML = '<tr><td colspan="10"><div class="zhu_loading">正在加载剧目列表…</div></td></tr>';
  var zhu_url = '/api/admin/drama/list?kw=' + encodeURIComponent(zhu_s.kw) + '&page=' + zhu_s.page + '&size=' + zhu_s.size;
  zhu_fetch(zhu_url).then(function (zhu_res) {
    var zhu_data = zhu_check_data(zhu_res, '获取剧目列表失败');
    if (!zhu_data) {
      zhu_tbody.innerHTML = '<tr><td colspan="10"><div class="zhu_empty">暂无数据</div></td></tr>';
      return;
    }
    var zhu_list = zhu_data.list || [];
    zhu_s.total = zhu_data.total || 0;
    zhu_admin_state.zhu_drama_rows = {};
    if (!zhu_list.length) {
      zhu_tbody.innerHTML = '<tr><td colspan="10"><div class="zhu_empty">暂无剧目数据</div></td></tr>';
    } else {
      var zhu_html = '';
      zhu_list.forEach(function (zhu_item) {
        zhu_admin_state.zhu_drama_rows[zhu_item.id] = zhu_item; // 缓存行数据供编辑用
        var zhu_is_finish = Number(zhu_item.zhu_status) === 2;
        zhu_html += '<tr>' +
          '<td>' + zhu_item.id + '</td>' +
          '<td><img class="zhu_admin_cover" src="' + zhu_esc(zhu_item.zhu_cover || 'images/zhu_no_cover.svg') + '" alt="封面" loading="lazy"></td>' +
          '<td class="zhu_cell_ellipsis" title="' + zhu_esc(zhu_item.zhu_title) + '">' + zhu_esc(zhu_item.zhu_title) + '</td>' +
          '<td>' + zhu_esc(zhu_item.zhu_category_name || '-') + '</td>' +
          '<td class="zhu_cell_ellipsis" title="' + zhu_esc(zhu_item.zhu_tags || '') + '">' + zhu_esc(zhu_item.zhu_tags || '-') + '</td>' +
          '<td>' + (zhu_item.zhu_episode_count || 0) + '</td>' +
          '<td><span class="zhu_admin_badge ' + (zhu_is_finish ? 'zhu_admin_badge_finish' : 'zhu_admin_badge_serial') + '">' +
            (zhu_is_finish ? '完结' : '连载') + '</span></td>' +
          '<td>' + zhu_format_count(zhu_item.zhu_views) + '</td>' +
          '<td class="zhu_cell_time">' + zhu_esc(zhu_item.zhu_created_at || '-') + '</td>' +
          '<td class="zhu_cell_act">' +
            '<button class="zhu_row_act" data-zhu-act="edit" data-zhu-id="' + zhu_item.id + '" type="button">编辑</button>' +
            '<button class="zhu_row_act zhu_act_del" data-zhu-act="del" data-zhu-id="' + zhu_item.id + '" type="button">删除</button>' +
          '</td>' +
        '</tr>';
      });
      zhu_tbody.innerHTML = zhu_html;
    }
    zhu_render_pager('zhu_drama_pager', 'zhu_drama_pager_info', zhu_s.page, zhu_s.total, zhu_s.size, function (zhu_p) {
      zhu_s.page = zhu_p;
      zhu_load_drama_list();
    });
  });
}

// 打开剧目模态：zhu_row 为空 → 新增；否则编辑（预填行数据）
function zhu_open_drama_modal(zhu_row) {
  var zhu_is_edit = !!zhu_row;
  zhu_admin_state.zhu_drama_editing = zhu_row || null;
  document.getElementById('zhu_drama_modal_title').textContent = zhu_is_edit ? '编辑剧目（ID ' + zhu_row.id + '）' : '新增剧目';
  document.getElementById('zhu_drama_form_title').value = zhu_is_edit ? (zhu_row.zhu_title || '') : '';
  document.getElementById('zhu_drama_form_cover').value = zhu_is_edit ? (zhu_row.zhu_cover || '') : '';
  zhu_update_cover_preview();
  document.getElementById('zhu_drama_form_category').value = zhu_is_edit ? String(zhu_row.zhu_category_id || '') : '';
  document.getElementById('zhu_drama_form_tags').value = zhu_is_edit ? (zhu_row.zhu_tags || '') : '';
  document.getElementById('zhu_drama_form_desc').value = zhu_is_edit ? (zhu_row.zhu_desc || '') : '';
  document.getElementById('zhu_drama_form_episode').value = zhu_is_edit ? (zhu_row.zhu_episode_count || 0) : 15;
  document.getElementById('zhu_drama_form_status').value = zhu_is_edit ? String(zhu_row.zhu_status || 1) : '1';
  document.getElementById('zhu_drama_form_views').value = zhu_is_edit ? (zhu_row.zhu_views || 0) : 0;
  zhu_show_modal('zhu_drama_modal');
}

// 封面路径输入 → 预览图实时更新
function zhu_update_cover_preview() {
  var zhu_path = document.getElementById('zhu_drama_form_cover').value.trim();
  var zhu_img = document.getElementById('zhu_drama_cover_preview');
  if (zhu_path) {
    zhu_img.src = zhu_path;
    zhu_img.style.display = 'block';
    zhu_img.style.opacity = '1';
  } else {
    // 留空：预览“暂无封面”默认图
    zhu_img.src = 'images/zhu_no_cover.svg';
    zhu_img.style.display = 'block';
    zhu_img.style.opacity = '.75';
  }
}

function zhu_delete_drama(zhu_id) {
  var zhu_row = zhu_admin_state.zhu_drama_rows[zhu_id] || {};
  if (!confirm('确认删除剧目「' + (zhu_row.zhu_title || zhu_id) + '」？其剧集、评论、收藏将一并删除')) return;
  zhu_fetch('/api/admin/drama/del?id=' + zhu_id, { method: 'DELETE' }).then(function (zhu_res) {
    if (zhu_handle_401(zhu_res)) return;
    zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
    if (zhu_res && zhu_res.code === 0) zhu_load_drama_list();
  });
}

/* ==================== 7. 分类管理 ==================== */
function zhu_load_category_list() {
  var zhu_tbody = document.getElementById('zhu_category_tbody');
  zhu_tbody.innerHTML = '<tr><td colspan="4"><div class="zhu_loading">正在加载分类列表…</div></td></tr>';
  zhu_fetch('/api/admin/category/list').then(function (zhu_res) {
    var zhu_data = zhu_check_data(zhu_res, '获取分类列表失败');
    if (!zhu_data) {
      zhu_tbody.innerHTML = '<tr><td colspan="4"><div class="zhu_empty">暂无数据</div></td></tr>';
      return;
    }
    var zhu_list = zhu_data.list || [];
    zhu_admin_state.zhu_category_rows = {};
    if (!zhu_list.length) {
      zhu_tbody.innerHTML = '<tr><td colspan="4"><div class="zhu_empty">暂无分类数据</div></td></tr>';
      return;
    }
    var zhu_html = '';
    zhu_list.forEach(function (zhu_item) {
      zhu_admin_state.zhu_category_rows[zhu_item.id] = zhu_item;
      zhu_html += '<tr>' +
        '<td>' + zhu_item.id + '</td>' +
        '<td>' + zhu_esc(zhu_item.zhu_name) + '</td>' +
        '<td>' + (zhu_item.zhu_sort || 0) + '</td>' +
        '<td class="zhu_cell_act">' +
          '<button class="zhu_row_act" data-zhu-act="edit" data-zhu-id="' + zhu_item.id + '" type="button">编辑</button>' +
          '<button class="zhu_row_act zhu_act_del" data-zhu-act="del" data-zhu-id="' + zhu_item.id + '" type="button">删除</button>' +
        '</td>' +
      '</tr>';
    });
    zhu_tbody.innerHTML = zhu_html;
  });
}

function zhu_open_category_modal(zhu_row) {
  var zhu_is_edit = !!zhu_row;
  zhu_admin_state.zhu_category_editing = zhu_row || null;
  document.getElementById('zhu_category_modal_title').textContent = zhu_is_edit ? '编辑分类（ID ' + zhu_row.id + '）' : '新增分类';
  document.getElementById('zhu_category_form_name').value = zhu_is_edit ? (zhu_row.zhu_name || '') : '';
  document.getElementById('zhu_category_form_sort').value = zhu_is_edit ? (zhu_row.zhu_sort || 0) : 0;
  zhu_show_modal('zhu_category_modal');
}

function zhu_delete_category(zhu_id) {
  var zhu_row = zhu_admin_state.zhu_category_rows[zhu_id] || {};
  if (!confirm('确认删除分类「' + (zhu_row.zhu_name || zhu_id) + '」？')) return;
  zhu_fetch('/api/admin/category/del?id=' + zhu_id, { method: 'DELETE' }).then(function (zhu_res) {
    if (zhu_handle_401(zhu_res)) return;
    // 删除被拒（分类下有剧目）时 toast 直接展示后端 msg
    zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
    if (zhu_res && zhu_res.code === 0) {
      zhu_load_category_list();
      zhu_load_category_options(); // 同步刷新剧目表单分类下拉
    }
  });
}

/* ==================== 8. 用户管理 ==================== */
function zhu_load_user_list() {
  var zhu_s = zhu_admin_state.zhu_user;
  var zhu_tbody = document.getElementById('zhu_user_tbody');
  zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_loading">正在加载用户列表…</div></td></tr>';
  var zhu_url = '/api/admin/user/list?page=' + zhu_s.page + '&size=' + zhu_s.size;
  zhu_fetch(zhu_url).then(function (zhu_res) {
    var zhu_data = zhu_check_data(zhu_res, '获取用户列表失败');
    if (!zhu_data) {
      zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_empty">暂无数据</div></td></tr>';
      return;
    }
    var zhu_list = zhu_data.list || [];
    zhu_s.total = zhu_data.total || 0;
    zhu_admin_state.zhu_user_rows = {};
    if (!zhu_list.length) {
      zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_empty">暂无用户数据</div></td></tr>';
    } else {
      var zhu_html = '';
      zhu_list.forEach(function (zhu_item) {
        zhu_admin_state.zhu_user_rows[zhu_item.id] = zhu_item;
        var zhu_is_admin = Number(zhu_item.zhu_is_admin) === 1;
        zhu_html += '<tr>' +
          '<td>' + zhu_item.id + '</td>' +
          '<td>' + zhu_esc(zhu_item.zhu_username) + '</td>' +
          '<td class="zhu_cell_ellipsis" title="' + zhu_esc(zhu_item.zhu_email) + '">' + zhu_esc(zhu_item.zhu_email || '-') + '</td>' +
          '<td><span class="zhu_admin_badge ' + (zhu_is_admin ? 'zhu_admin_badge_admin' : 'zhu_admin_badge_normal') + '">' +
            (zhu_is_admin ? '管理员' : '普通用户') + '</span></td>' +
          '<td class="zhu_cell_time">' + zhu_esc(zhu_item.zhu_created_at || '-') + '</td>' +
          '<td class="zhu_cell_act">' +
            '<button class="zhu_row_act" data-zhu-act="edit" data-zhu-id="' + zhu_item.id + '" type="button">编辑</button>' +
            '<button class="zhu_row_act zhu_act_del" data-zhu-act="del" data-zhu-id="' + zhu_item.id + '" type="button">删除</button>' +
          '</td>' +
        '</tr>';
      });
      zhu_tbody.innerHTML = zhu_html;
    }
    zhu_render_pager('zhu_user_pager', 'zhu_user_pager_info', zhu_s.page, zhu_s.total, zhu_s.size, function (zhu_p) {
      zhu_s.page = zhu_p;
      zhu_load_user_list();
    });
  });
}

function zhu_open_user_edit_modal(zhu_row) {
  zhu_admin_state.zhu_user_editing = zhu_row;
  document.getElementById('zhu_user_edit_modal_title').textContent = '编辑用户（ID ' + zhu_row.id + '）';
  document.getElementById('zhu_user_edit_username').textContent = zhu_row.zhu_username || '-';
  document.getElementById('zhu_user_edit_email').value = zhu_row.zhu_email || '';
  document.getElementById('zhu_user_edit_password').value = ''; // 新密码留空 = 不修改
  document.getElementById('zhu_user_edit_is_admin').checked = Number(zhu_row.zhu_is_admin) === 1;
  zhu_show_modal('zhu_user_edit_modal');
}

function zhu_delete_user(zhu_id) {
  var zhu_row = zhu_admin_state.zhu_user_rows[zhu_id] || {};
  if (!confirm('确认删除用户「' + (zhu_row.zhu_username || zhu_id) + '」？')) return;
  zhu_fetch('/api/admin/user/del?id=' + zhu_id, { method: 'DELETE' }).then(function (zhu_res) {
    if (zhu_handle_401(zhu_res)) return;
    // 后端禁止删除自己等业务失败：toast 展示后端 msg
    zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
    if (zhu_res && zhu_res.code === 0) zhu_load_user_list();
  });
}

/* ==================== 9. 评论管理 ==================== */
function zhu_load_comment_list() {
  var zhu_s = zhu_admin_state.zhu_comment;
  var zhu_tbody = document.getElementById('zhu_comment_tbody');
  zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_loading">正在加载评论列表…</div></td></tr>';
  var zhu_url = '/api/admin/comment/list?kw=' + encodeURIComponent(zhu_s.kw) + '&page=' + zhu_s.page + '&size=' + zhu_s.size;
  zhu_fetch(zhu_url).then(function (zhu_res) {
    var zhu_data = zhu_check_data(zhu_res, '获取评论列表失败');
    if (!zhu_data) {
      zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_empty">暂无数据</div></td></tr>';
      return;
    }
    var zhu_list = zhu_data.list || [];
    zhu_s.total = zhu_data.total || 0;
    zhu_admin_state.zhu_comment_rows = {};
    if (!zhu_list.length) {
      zhu_tbody.innerHTML = '<tr><td colspan="6"><div class="zhu_empty">暂无评论数据</div></td></tr>';
    } else {
      var zhu_html = '';
      zhu_list.forEach(function (zhu_item) {
        zhu_admin_state.zhu_comment_rows[zhu_item.id] = zhu_item;
        zhu_html += '<tr>' +
          '<td>' + zhu_item.id + '</td>' +
          '<td class="zhu_cell_ellipsis" title="' + zhu_esc(zhu_item.zhu_drama_title) + '">' + zhu_esc(zhu_item.zhu_drama_title || '-') + '</td>' +
          '<td>' + zhu_esc(zhu_item.zhu_username || '-') + '</td>' +
          '<td class="zhu_cell_comment" title="' + zhu_esc(zhu_item.zhu_content) + '">' + zhu_esc(zhu_item.zhu_content || '') + '</td>' +
          '<td class="zhu_cell_time">' + zhu_esc(zhu_item.zhu_created_at || '-') + '</td>' +
          '<td class="zhu_cell_act">' +
            '<button class="zhu_row_act" data-zhu-act="edit" data-zhu-id="' + zhu_item.id + '" type="button">编辑</button>' +
            '<button class="zhu_row_act zhu_act_del" data-zhu-act="del" data-zhu-id="' + zhu_item.id + '" type="button">删除</button>' +
          '</td>' +
        '</tr>';
      });
      zhu_tbody.innerHTML = zhu_html;
    }
    zhu_render_pager('zhu_comment_pager', 'zhu_comment_pager_info', zhu_s.page, zhu_s.total, zhu_s.size, function (zhu_p) {
      zhu_s.page = zhu_p;
      zhu_load_comment_list();
    });
  });
}

function zhu_open_comment_edit_modal(zhu_row) {
  zhu_admin_state.zhu_comment_editing = zhu_row;
  document.getElementById('zhu_comment_edit_modal_title').textContent = '编辑评论（ID ' + zhu_row.id + '）';
  document.getElementById('zhu_comment_edit_content').value = zhu_row.zhu_content || '';
  zhu_show_modal('zhu_comment_edit_modal');
}

function zhu_delete_comment(zhu_id) {
  if (!confirm('确认删除该条评论？')) return;
  zhu_fetch('/api/admin/comment/del?id=' + zhu_id, { method: 'DELETE' }).then(function (zhu_res) {
    if (zhu_handle_401(zhu_res)) return;
    zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
    if (zhu_res && zhu_res.code === 0) zhu_load_comment_list();
  });
}

/* ==================== 10. 事件绑定 ==================== */
function zhu_bind_admin_events() {
  // ---- 剧目：搜索 / 新增 / 行操作 / 表单提交 ----
  document.getElementById('zhu_drama_search_btn').addEventListener('click', function () {
    zhu_admin_state.zhu_drama.kw = document.getElementById('zhu_drama_kw').value.trim();
    zhu_admin_state.zhu_drama.page = 1;
    zhu_load_drama_list();
  });
  document.getElementById('zhu_drama_kw').addEventListener('keydown', function (zhu_e) {
    if (zhu_e.key === 'Enter') document.getElementById('zhu_drama_search_btn').click();
  });
  document.getElementById('zhu_drama_add_btn').addEventListener('click', function () { zhu_open_drama_modal(null); });
  document.getElementById('zhu_drama_tbody').addEventListener('click', function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('button[data-zhu-act]');
    if (!zhu_btn) return;
    var zhu_id = zhu_to_int(zhu_btn.getAttribute('data-zhu-id'), 0);
    if (zhu_btn.getAttribute('data-zhu-act') === 'edit') zhu_open_drama_modal(zhu_admin_state.zhu_drama_rows[zhu_id]);
    else zhu_delete_drama(zhu_id);
  });
  document.getElementById('zhu_drama_form_cover').addEventListener('input', zhu_update_cover_preview);
  document.getElementById('zhu_drama_form_submit').addEventListener('click', function () {
    // 必填校验：剧名 / 分类（封面路径选填，留空由后端使用默认图）
    var zhu_title = document.getElementById('zhu_drama_form_title').value.trim();
    var zhu_cover = document.getElementById('zhu_drama_form_cover').value.trim();
    var zhu_category_id = zhu_to_int(document.getElementById('zhu_drama_form_category').value, 0);
    if (!zhu_title) { zhu_toast('请填写剧名'); return; }
    if (!zhu_category_id) { zhu_toast('请选择分类'); return; }
    var zhu_body = {
      zhu_title: zhu_title,
      zhu_cover: zhu_cover,
      zhu_category_id: zhu_category_id,
      zhu_tags: document.getElementById('zhu_drama_form_tags').value.trim(),
      zhu_desc: document.getElementById('zhu_drama_form_desc').value.trim(),
      zhu_episode_count: zhu_to_int(document.getElementById('zhu_drama_form_episode').value, 15),
      zhu_status: zhu_to_int(document.getElementById('zhu_drama_form_status').value, 1),
      zhu_views: zhu_to_int(document.getElementById('zhu_drama_form_views').value, 0)
    };
    var zhu_editing = zhu_admin_state.zhu_drama_editing;
    var zhu_promise;
    if (zhu_editing) {
      zhu_body.id = zhu_editing.id;
      zhu_promise = zhu_fetch('/api/admin/drama/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(zhu_body)
      });
    } else {
      zhu_promise = zhu_fetch('/api/admin/drama/add', { method: 'POST', body: JSON.stringify(zhu_body) });
    }
    zhu_promise.then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_drama_modal');
        zhu_load_drama_list();
      }
    });
  });

  // ---- 分类：新增 / 行操作 / 表单提交 ----
  document.getElementById('zhu_category_add_btn').addEventListener('click', function () { zhu_open_category_modal(null); });
  document.getElementById('zhu_category_tbody').addEventListener('click', function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('button[data-zhu-act]');
    if (!zhu_btn) return;
    var zhu_id = zhu_to_int(zhu_btn.getAttribute('data-zhu-id'), 0);
    if (zhu_btn.getAttribute('data-zhu-act') === 'edit') zhu_open_category_modal(zhu_admin_state.zhu_category_rows[zhu_id]);
    else zhu_delete_category(zhu_id);
  });
  document.getElementById('zhu_category_form_submit').addEventListener('click', function () {
    var zhu_name = document.getElementById('zhu_category_form_name').value.trim();
    if (!zhu_name) { zhu_toast('请填写分类名称'); return; }
    var zhu_body = {
      zhu_name: zhu_name,
      zhu_sort: zhu_to_int(document.getElementById('zhu_category_form_sort').value, 0)
    };
    var zhu_editing = zhu_admin_state.zhu_category_editing;
    var zhu_promise;
    if (zhu_editing) {
      zhu_body.id = zhu_editing.id;
      zhu_promise = zhu_fetch('/api/admin/category/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(zhu_body)
      });
    } else {
      zhu_promise = zhu_fetch('/api/admin/category/add', { method: 'POST', body: JSON.stringify(zhu_body) });
    }
    zhu_promise.then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_category_modal');
        zhu_load_category_list();
        zhu_load_category_options();
      }
    });
  });

  // ---- 用户：新增 / 编辑 / 行操作 ----
  document.getElementById('zhu_user_add_btn').addEventListener('click', function () {
    document.getElementById('zhu_user_add_username').value = '';
    document.getElementById('zhu_user_add_password').value = '';
    document.getElementById('zhu_user_add_email').value = '';
    document.getElementById('zhu_user_add_is_admin').checked = false;
    zhu_show_modal('zhu_user_add_modal');
  });
  document.getElementById('zhu_user_tbody').addEventListener('click', function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('button[data-zhu-act]');
    if (!zhu_btn) return;
    var zhu_id = zhu_to_int(zhu_btn.getAttribute('data-zhu-id'), 0);
    if (zhu_btn.getAttribute('data-zhu-act') === 'edit') zhu_open_user_edit_modal(zhu_admin_state.zhu_user_rows[zhu_id]);
    else zhu_delete_user(zhu_id);
  });
  document.getElementById('zhu_user_add_submit').addEventListener('click', function () {
    var zhu_username = document.getElementById('zhu_user_add_username').value.trim();
    var zhu_password = document.getElementById('zhu_user_add_password').value;
    var zhu_email = document.getElementById('zhu_user_add_email').value.trim();
    if (!zhu_username) { zhu_toast('请填写用户名'); return; }
    if (zhu_password.length < 6) { zhu_toast('密码至少 6 位'); return; }
    if (!zhu_email) { zhu_toast('请填写邮箱'); return; }
    var zhu_body = {
      zhu_username: zhu_username,
      zhu_password: zhu_password,
      zhu_email: zhu_email,
      zhu_is_admin: document.getElementById('zhu_user_add_is_admin').checked ? 1 : 0
    };
    zhu_fetch('/api/admin/user/add', { method: 'POST', body: JSON.stringify(zhu_body) }).then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_user_add_modal');
        zhu_load_user_list();
      }
    });
  });
  document.getElementById('zhu_user_edit_submit').addEventListener('click', function () {
    var zhu_editing = zhu_admin_state.zhu_user_editing;
    if (!zhu_editing) return;
    var zhu_email = document.getElementById('zhu_user_edit_email').value.trim();
    var zhu_password = document.getElementById('zhu_user_edit_password').value;
    if (!zhu_email) { zhu_toast('请填写邮箱'); return; }
    if (zhu_password && zhu_password.length < 6) { zhu_toast('新密码至少 6 位'); return; }
    var zhu_body = {
      id: zhu_editing.id,
      zhu_email: zhu_email,
      zhu_is_admin: document.getElementById('zhu_user_edit_is_admin').checked ? 1 : 0
    };
    if (zhu_password) zhu_body.zhu_password = zhu_password; // 留空则不修改
    zhu_fetch('/api/admin/user/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(zhu_body)
    }).then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_user_edit_modal');
        zhu_load_user_list();
      }
    });
  });

  // ---- 评论：搜索 / 新增 / 行操作 ----
  document.getElementById('zhu_comment_search_btn').addEventListener('click', function () {
    zhu_admin_state.zhu_comment.kw = document.getElementById('zhu_comment_kw').value.trim();
    zhu_admin_state.zhu_comment.page = 1;
    zhu_load_comment_list();
  });
  document.getElementById('zhu_comment_kw').addEventListener('keydown', function (zhu_e) {
    if (zhu_e.key === 'Enter') document.getElementById('zhu_comment_search_btn').click();
  });
  document.getElementById('zhu_comment_add_btn').addEventListener('click', function () {
    document.getElementById('zhu_comment_add_drama_id').value = '';
    document.getElementById('zhu_comment_add_user_id').value = '';
    document.getElementById('zhu_comment_add_content').value = '';
    zhu_show_modal('zhu_comment_add_modal');
  });
  document.getElementById('zhu_comment_tbody').addEventListener('click', function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('button[data-zhu-act]');
    if (!zhu_btn) return;
    var zhu_id = zhu_to_int(zhu_btn.getAttribute('data-zhu-id'), 0);
    if (zhu_btn.getAttribute('data-zhu-act') === 'edit') zhu_open_comment_edit_modal(zhu_admin_state.zhu_comment_rows[zhu_id]);
    else zhu_delete_comment(zhu_id);
  });
  document.getElementById('zhu_comment_add_submit').addEventListener('click', function () {
    var zhu_drama_id = zhu_to_int(document.getElementById('zhu_comment_add_drama_id').value, 0);
    var zhu_user_id = zhu_to_int(document.getElementById('zhu_comment_add_user_id').value, 0);
    var zhu_content = document.getElementById('zhu_comment_add_content').value.trim();
    if (!zhu_drama_id) { zhu_toast('请填写剧目 ID'); return; }
    if (!zhu_user_id) { zhu_toast('请填写用户 ID'); return; }
    if (!zhu_content) { zhu_toast('请填写评论内容'); return; }
    var zhu_body = { zhu_drama_id: zhu_drama_id, zhu_user_id: zhu_user_id, zhu_content: zhu_content };
    zhu_fetch('/api/admin/comment/add', { method: 'POST', body: JSON.stringify(zhu_body) }).then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_comment_add_modal');
        zhu_load_comment_list();
      }
    });
  });
  document.getElementById('zhu_comment_edit_submit').addEventListener('click', function () {
    var zhu_editing = zhu_admin_state.zhu_comment_editing;
    if (!zhu_editing) return;
    var zhu_content = document.getElementById('zhu_comment_edit_content').value.trim();
    if (!zhu_content) { zhu_toast('请填写评论内容'); return; }
    zhu_fetch('/api/admin/comment/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: zhu_editing.id, zhu_content: zhu_content })
    }).then(function (zhu_res) {
      if (zhu_handle_401(zhu_res)) return;
      zhu_toast((zhu_res && zhu_res.msg) || '操作失败');
      if (zhu_res && zhu_res.code === 0) {
        zhu_hide_modal('zhu_comment_edit_modal');
        zhu_load_comment_list();
      }
    });
  });

  // ---- 模态关闭绑定 ----
  ['zhu_drama_modal', 'zhu_category_modal', 'zhu_user_add_modal', 'zhu_user_edit_modal',
   'zhu_comment_add_modal', 'zhu_comment_edit_modal'].forEach(zhu_bind_modal);

  // ---- 图表窗口自适应 ----
  window.addEventListener('resize', function () {
    if (zhu_chart_category) zhu_chart_category.resize();
    if (zhu_chart_trend) zhu_chart_trend.resize();
  });
}

/* ==================== 11. 入口：鉴权 + 初始化 ==================== */
function zhu_admin_init() {
  // 顶栏：当前管理员名（localStorage zhu_username）+ 退出登录
  document.getElementById('zhu_admin_name').textContent = zhu_get_username() || '管理员';
  document.getElementById('zhu_admin_logout_btn').addEventListener('click', zhu_logout);
  // 侧边菜单：点击切换面板
  zhu_each(document.querySelectorAll('.zhu_admin_menu a[data-zhu-panel]'), function (zhu_a) {
    zhu_a.addEventListener('click', function (zhu_e) {
      zhu_e.preventDefault();
      zhu_switch_panel(zhu_a.getAttribute('data-zhu-panel'));
    });
  });
  zhu_bind_admin_events();
  zhu_load_category_options(); // 剧目表单分类下拉数据（提前缓存）
  zhu_switch_panel('stat');     // 默认面板：数据总览
}

// 页面加载：未登录直接跳登录页（接口 401 由 zhu_fetch 统一拦截）
if (!zhu_is_logged_in()) {
  location.href = 'login.html';
} else {
  zhu_admin_init();
}
