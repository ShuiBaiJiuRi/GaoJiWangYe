/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  分类列表页逻辑：
  1. 分类筛选 tab（/api/category/list → 「全部」+ 8 个分类；初始分类读 URL ?category_id=，
     tab 点击局部刷新列表并 history.replaceState 更新地址栏，不刷新页面）
  2. 剧目卡片网格（/api/drama/list?category_id=&page=&size=12 → zhu_render_drama_card 四列网格）
  3. 分页（.zhu_pagination 上一页/页码/下一页，按 data.total 计算，点击局部刷新并滚回列表顶部）
*/
(function () {
  /* ---------- 页面状态 ---------- */
  var zhu_state = { zhu_category_id: 0, zhu_page: 1, zhu_size: 18, zhu_total: 0 };
  var zhu_categories = []; // 分类列表（名称映射与 tab 渲染用）
  var zhu_req_seq = 0;     // 请求序号（只认最新一次请求的响应，防竞态）

  /* ---------- 初始分类读 URL ?category_id= ---------- */
  var zhu_params = new URLSearchParams(location.search);
  var zhu_url_cid = parseInt(zhu_params.get('category_id'), 10);
  if (!isNaN(zhu_url_cid) && zhu_url_cid > 0) zhu_state.zhu_category_id = zhu_url_cid;

  /* ---------- 通用状态 HTML ---------- */
  function zhu_loading_html(zhu_text) {
    return '<div class="zhu_loading">' + zhu_text + '</div>';
  }
  function zhu_empty_html(zhu_text) {
    return '<div class="zhu_empty">' + zhu_text + '</div>';
  }

  /* ==================== 1. 分类筛选 tab ==================== */
  function zhu_load_categories() {
    return zhu_fetch('/api/category/list').then(function (zhu_resp) {
      console.log('[列表页] 分类数据：', zhu_resp);
      var zhu_loading = document.getElementById('zhu_tabs_loading');
      if (zhu_loading) zhu_loading.remove();
      var zhu_tabs = document.getElementById('zhu_list_tabs');
      if (zhu_resp.code === 0 && zhu_resp.data && zhu_resp.data.list && zhu_resp.data.list.length) {
        zhu_categories = zhu_resp.data.list.slice(0, 8);
        // URL 传入的分类不存在时回落「全部」
        var zhu_exists = zhu_categories.some(function (zhu_cat) {
          return zhu_cat.id === zhu_state.zhu_category_id;
        });
        if (zhu_state.zhu_category_id > 0 && !zhu_exists) zhu_state.zhu_category_id = 0;
        // 追加分类 tab（「全部」已静态存在）
        var zhu_html = '';
        zhu_categories.forEach(function (zhu_cat) {
          zhu_html += '<button class="zhu_tab" data-zhu-cid="' + zhu_cat.id + '">' + zhu_cat.zhu_name + '</button>';
        });
        zhu_tabs.insertAdjacentHTML('beforeend', zhu_html);
      } else {
        // 分类加载失败：回落「全部」，页面仍可用
        zhu_state.zhu_category_id = 0;
        zhu_tabs.insertAdjacentHTML('beforeend',
          '<span class="zhu_tabs_loading">分类加载失败，仅展示全部剧目</span>');
      }
      zhu_sync_tab_active();
    });
  }

  /* 同步 tab active 态 */
  function zhu_sync_tab_active() {
    document.querySelectorAll('#zhu_list_tabs .zhu_tab').forEach(function (zhu_tab) {
      var zhu_cid = Number(zhu_tab.getAttribute('data-zhu-cid'));
      if (zhu_cid === zhu_state.zhu_category_id) zhu_tab.classList.add('zhu_active');
      else zhu_tab.classList.remove('zhu_active');
    });
  }

  /* 当前分类名（tab 切换后标题同步用） */
  function zhu_current_cat_name() {
    if (zhu_state.zhu_category_id === 0) return '全部';
    var zhu_name = '';
    zhu_categories.forEach(function (zhu_cat) {
      if (zhu_cat.id === zhu_state.zhu_category_id) zhu_name = zhu_cat.zhu_name;
    });
    return zhu_name || '全部';
  }

  /* tab 点击（事件委托）：切换分类 → 更新地址栏（不刷新）→ 局部刷新列表 */
  function zhu_bind_tabs() {
    document.getElementById('zhu_list_tabs').addEventListener('click', function (zhu_e) {
      var zhu_tab = zhu_e.target.closest('.zhu_tab');
      if (!zhu_tab) return;
      var zhu_cid = Number(zhu_tab.getAttribute('data-zhu-cid'));
      if (zhu_cid === zhu_state.zhu_category_id) return; // 已选中
      zhu_state.zhu_category_id = zhu_cid;
      zhu_state.zhu_page = 1; // 切分类回第一页
      zhu_sync_tab_active();
      zhu_update_url();
      zhu_load_list();
    });
  }

  /* 地址栏同步（history.replaceState 不触发刷新） */
  function zhu_update_url() {
    var zhu_url = new URL(location.href);
    if (zhu_state.zhu_category_id > 0) zhu_url.searchParams.set('category_id', zhu_state.zhu_category_id);
    else zhu_url.searchParams.delete('category_id');
    history.replaceState(null, '', zhu_url);
  }

  /* ==================== 2. 剧目卡片网格 ==================== */
  function zhu_load_list() {
    var zhu_grid = document.getElementById('zhu_list_grid');
    var zhu_seq = ++zhu_req_seq;
    zhu_grid.innerHTML = zhu_loading_html('正在加载剧目…');
    document.getElementById('zhu_list_pagination').innerHTML = '';
    document.getElementById('zhu_list_cat_name').textContent = zhu_current_cat_name();

    var zhu_path = '/api/drama/list?page=' + zhu_state.zhu_page + '&size=' + zhu_state.zhu_size;
    if (zhu_state.zhu_category_id > 0) zhu_path += '&category_id=' + zhu_state.zhu_category_id;
    zhu_fetch(zhu_path).then(function (zhu_resp) {
      console.log('[列表页] 剧目列表（分类=' + zhu_state.zhu_category_id + '，页=' + zhu_state.zhu_page + '）：', zhu_resp);
      if (zhu_seq !== zhu_req_seq) return; // 过期响应丢弃
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_grid.innerHTML = zhu_empty_html('剧目加载失败，请稍后重试');
        return;
      }
      zhu_state.zhu_total = Number(zhu_resp.data.total) || 0;
      document.getElementById('zhu_list_count').innerHTML = '共 <b>' + zhu_state.zhu_total + '</b> 部';
      if (!zhu_resp.data.list.length) {
        zhu_grid.innerHTML = zhu_empty_html('该分类暂无剧目，去别的分类逛逛吧');
        return;
      }
      var zhu_html = '';
      zhu_resp.data.list.forEach(function (zhu_item) {
        zhu_html += zhu_render_drama_card(zhu_item);
      });
      zhu_grid.innerHTML = zhu_html;
      zhu_render_pagination();
    });
  }

  /* ==================== 3. 分页 ==================== */
  /* 页码窗口：总页数 ≤7 全显；否则首尾页 + 当前页附近 + 省略号 */
  function zhu_page_window(zhu_pages) {
    var zhu_items = [];
    if (zhu_pages <= 7) {
      for (var i = 1; i <= zhu_pages; i++) zhu_items.push(i);
      return zhu_items;
    }
    zhu_items.push(1);
    if (zhu_state.zhu_page > 3) zhu_items.push('…');
    var zhu_start = Math.max(2, zhu_state.zhu_page - 1);
    var zhu_end = Math.min(zhu_pages - 1, zhu_state.zhu_page + 1);
    for (var j = zhu_start; j <= zhu_end; j++) zhu_items.push(j);
    if (zhu_state.zhu_page < zhu_pages - 2) zhu_items.push('…');
    zhu_items.push(zhu_pages);
    return zhu_items;
  }

  function zhu_render_pagination() {
    var zhu_pages = Math.ceil(zhu_state.zhu_total / zhu_state.zhu_size);
    var zhu_box = document.getElementById('zhu_list_pagination');
    if (zhu_pages <= 1) {
      zhu_box.innerHTML = '';
      zhu_box.style.display = 'none';
      return;
    }
    zhu_box.style.display = 'flex';
    var zhu_html = '<button data-zhu-page="prev"' + (zhu_state.zhu_page === 1 ? ' disabled' : '') + '>上一页</button>';
    zhu_page_window(zhu_pages).forEach(function (zhu_p) {
      if (zhu_p === '…') {
        zhu_html += '<button disabled>…</button>';
      } else {
        zhu_html += '<button data-zhu-page="' + zhu_p + '"' +
          (zhu_p === zhu_state.zhu_page ? ' class="zhu_active"' : '') + '>' + zhu_p + '</button>';
      }
    });
    zhu_html += '<span class="zhu_page_info">' + zhu_state.zhu_page + ' / ' + zhu_pages + ' 页</span>';
    zhu_html += '<button data-zhu-page="next"' + (zhu_state.zhu_page === zhu_pages ? ' disabled' : '') + '>下一页</button>';
    zhu_box.innerHTML = zhu_html;
  }

  /* 翻页点击（事件委托）：局部刷新列表 + 滚回列表顶部 */
  function zhu_bind_pagination() {
    document.getElementById('zhu_list_pagination').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('button[data-zhu-page]');
      if (!zhu_btn || zhu_btn.disabled) return;
      var zhu_pages = Math.ceil(zhu_state.zhu_total / zhu_state.zhu_size);
      var zhu_act = zhu_btn.getAttribute('data-zhu-page');
      var zhu_target = zhu_act === 'prev' ? zhu_state.zhu_page - 1
        : zhu_act === 'next' ? zhu_state.zhu_page + 1 : Number(zhu_act);
      if (isNaN(zhu_target) || zhu_target < 1 || zhu_target > zhu_pages || zhu_target === zhu_state.zhu_page) return;
      zhu_state.zhu_page = zhu_target;
      zhu_load_list();
      zhu_scroll_to_list_top();
    });
  }

  /* 滚回列表顶部（sticky 页头下方留白） */
  function zhu_scroll_to_list_top() {
    var zhu_el = document.getElementById('zhu_list_result');
    if (!zhu_el) return;
    var zhu_top = zhu_el.getBoundingClientRect().top + window.pageYOffset - 84;
    window.scrollTo({ top: zhu_top < 0 ? 0 : zhu_top, behavior: 'smooth' });
  }

  /* ==================== 启动 ==================== */
  zhu_render_header('list');
  zhu_render_footer();
  zhu_init_backtop();
  zhu_bind_tabs();
  zhu_bind_pagination();
  // 分类先就位（tab 渲染与标题分类名依赖），再加载剧目列表
  zhu_load_categories().then(zhu_load_list);
})();
