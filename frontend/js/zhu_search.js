/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  搜索页逻辑：
  1. 读 URL ?kw= 初始化搜索词，页头下方大标题「"kw" 的搜索结果」+ 命中数
  2. 结果网格调 /api/drama/search?kw=&page=&size=12 + 分页（局部刷新 + 滚回结果顶部）
  3. 搜索历史：localStorage 键 zhu_search_history（数组，最多 10 条、去重、新的在前），
     页内搜索框提交新 kw 时写入并刷新结果；历史渲染成 chips（点击即搜）+「清空历史」按钮
  4. kw 为空显示引导空态；无结果显示 .zhu_empty + 热播推荐（/api/drama/rank?type=hot&size=8）
*/
(function () {
  var ZHU_HISTORY_KEY = 'zhu_search_history'; // localStorage 历史键名
  var zhu_state = { zhu_kw: '', zhu_page: 1, zhu_size: 12, zhu_total: 0 };
  var zhu_req_seq = 0;     // 请求序号（只认最新一次请求的响应，防竞态）
  var zhu_hot_cache = null; // 热播推荐缓存（无结果时展示，避免重复请求）

  /* ---------- 初始 kw 读 URL ---------- */
  var zhu_params = new URLSearchParams(location.search);
  zhu_state.zhu_kw = (zhu_params.get('kw') || '').trim();

  /* ---------- HTML 转义（kw 来自 URL/输入框，插入标题与 chips 前转义） ---------- */
  function zhu_escape_html(zhu_s) {
    return String(zhu_s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 通用状态 HTML ---------- */
  function zhu_loading_html(zhu_text) {
    return '<div class="zhu_loading">' + zhu_text + '</div>';
  }
  function zhu_empty_html(zhu_text) {
    return '<div class="zhu_empty">' + zhu_text + '</div>';
  }

  /* ==================== 1. 搜索历史（localStorage） ==================== */
  function zhu_get_history() {
    try {
      var zhu_val = JSON.parse(localStorage.getItem(ZHU_HISTORY_KEY));
      return Array.isArray(zhu_val) ? zhu_val : [];
    } catch (zhu_e) {
      console.error('[搜索页] 历史记录解析失败：', zhu_e);
      return [];
    }
  }

  /* 去重后新词插到最前，最多保留 10 条 */
  function zhu_save_history(zhu_kw) {
    var zhu_list = zhu_get_history().filter(function (zhu_k) { return zhu_k !== zhu_kw; });
    zhu_list.unshift(zhu_kw);
    localStorage.setItem(ZHU_HISTORY_KEY, JSON.stringify(zhu_list.slice(0, 10)));
  }

  function zhu_clear_history() {
    localStorage.removeItem(ZHU_HISTORY_KEY);
    zhu_render_history();
    zhu_toast('搜索历史已清空');
  }

  /* 历史渲染成 chips（点击即搜该词） */
  function zhu_render_history() {
    var zhu_box = document.getElementById('zhu_search_history');
    var zhu_chips = document.getElementById('zhu_search_history_chips');
    var zhu_list = zhu_get_history();
    if (!zhu_list.length) {
      zhu_box.style.display = 'none';
      zhu_chips.innerHTML = '';
      return;
    }
    zhu_box.style.display = 'flex';
    var zhu_html = '';
    zhu_list.forEach(function (zhu_kw) {
      zhu_html += '<button class="zhu_search_history_chip" data-zhu-kw="' +
        zhu_escape_html(zhu_kw) + '">' + zhu_escape_html(zhu_kw) + '</button>';
    });
    zhu_chips.innerHTML = zhu_html;
  }

  /* ==================== 2. 搜索框与历史交互 ==================== */
  /* 提交新 kw：写入历史 → 同步两个搜索框 → 更新地址栏 → 刷新结果与历史 chips */
  function zhu_submit_kw(zhu_kw) {
    zhu_kw = (zhu_kw || '').trim();
    if (!zhu_kw) {
      zhu_toast('请输入搜索关键词');
      return;
    }
    zhu_state.zhu_kw = zhu_kw;
    document.getElementById('zhu_search_kw').value = zhu_kw;
    var zhu_header_kw = document.getElementById('zhu_header_kw');
    if (zhu_header_kw) zhu_header_kw.value = zhu_kw; // 页头搜索框同步展示当前词
    zhu_save_history(zhu_kw);
    zhu_render_history();
    zhu_state.zhu_page = 1; // 新搜索回第一页
    zhu_update_url();
    zhu_load_result();
  }

  /* 地址栏同步（history.replaceState 不触发刷新） */
  function zhu_update_url() {
    var zhu_url = new URL(location.href);
    if (zhu_state.zhu_kw) zhu_url.searchParams.set('kw', zhu_state.zhu_kw);
    else zhu_url.searchParams.delete('kw');
    history.replaceState(null, '', zhu_url);
  }

  /* 搜索框/历史 chips/清空按钮事件绑定 */
  function zhu_bind_search_box() {
    var zhu_input = document.getElementById('zhu_search_kw');
    document.getElementById('zhu_search_btn').addEventListener('click', function () {
      zhu_submit_kw(zhu_input.value);
    });
    zhu_input.addEventListener('keydown', function (zhu_e) {
      if (zhu_e.key === 'Enter') zhu_submit_kw(zhu_input.value);
    });
    // 历史 chips 点击即搜（事件委托）
    document.getElementById('zhu_search_history_chips').addEventListener('click', function (zhu_e) {
      var zhu_chip = zhu_e.target.closest('.zhu_search_history_chip');
      if (!zhu_chip) return;
      zhu_submit_kw(zhu_chip.getAttribute('data-zhu-kw'));
    });
    // 清空历史
    document.getElementById('zhu_search_history_clear').addEventListener('click', zhu_clear_history);
  }

  /* ==================== 3. 搜索结果 ==================== */
  function zhu_load_result() {
    var zhu_grid = document.getElementById('zhu_search_grid');
    var zhu_title = document.getElementById('zhu_search_result_title');
    var zhu_pagination = document.getElementById('zhu_search_pagination');
    var zhu_hot_section = document.getElementById('zhu_search_hot');

    /* kw 为空：引导空态（不发搜索请求） */
    if (!zhu_state.zhu_kw) {
      zhu_title.style.display = 'none';
      zhu_pagination.innerHTML = '';
      zhu_hot_section.style.display = 'none';
      document.title = '搜索 - 青苹果短剧';
      zhu_grid.innerHTML =
        '<div class="zhu_search_guide">' +
          '<i class="zhu_icon zhu_icon_search"></i>' +
          '<h3>输入关键词，开启找剧之旅</h3>' +
          '<p>支持按剧名、标签、简介模糊搜索，试试「逆袭」「甜宠」「赘婿」</p>' +
        '</div>';
      return;
    }

    var zhu_seq = ++zhu_req_seq;
    zhu_title.style.display = '';
    zhu_pagination.innerHTML = '';
    zhu_hot_section.style.display = 'none';
    zhu_grid.innerHTML = zhu_loading_html('正在搜索「' + zhu_escape_html(zhu_state.zhu_kw) + '」…');
    zhu_title.innerHTML = '「' + zhu_escape_html(zhu_state.zhu_kw) + '」的搜索结果';
    document.title = '「' + zhu_state.zhu_kw + '」的搜索结果 - 青苹果短剧';

    zhu_fetch('/api/drama/search?kw=' + encodeURIComponent(zhu_state.zhu_kw) +
      '&page=' + zhu_state.zhu_page + '&size=' + zhu_state.zhu_size).then(function (zhu_resp) {
      console.log('[搜索页] 搜索数据（kw=' + zhu_state.zhu_kw + '，页=' + zhu_state.zhu_page + '）：', zhu_resp);
      if (zhu_seq !== zhu_req_seq) return; // 过期响应丢弃
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_grid.innerHTML = zhu_empty_html('搜索失败，请稍后重试');
        return;
      }
      zhu_state.zhu_total = Number(zhu_resp.data.total) || 0;
      zhu_title.innerHTML = '「' + zhu_escape_html(zhu_state.zhu_kw) + '」的搜索结果' +
        '<span class="zhu_search_hit">共 ' + zhu_state.zhu_total + ' 部</span>';
      if (!zhu_resp.data.list.length) {
        /* 无结果：空态 + 热播推荐 */
        zhu_grid.innerHTML = zhu_empty_html('未找到与「' + zhu_escape_html(zhu_state.zhu_kw) + '」相关的剧目');
        zhu_load_hot();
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

  /* ==================== 4. 热播推荐（无结果时） ==================== */
  function zhu_load_hot() {
    document.getElementById('zhu_search_hot').style.display = '';
    if (zhu_hot_cache) {
      zhu_render_hot();
      return;
    }
    document.getElementById('zhu_search_hot_grid').innerHTML =
      zhu_loading_html('正在加载热播推荐…');
    zhu_fetch('/api/drama/rank?type=hot&size=8').then(function (zhu_resp) {
      console.log('[搜索页] 热播推荐数据：', zhu_resp);
      if (zhu_resp.code === 0 && zhu_resp.data && zhu_resp.data.list && zhu_resp.data.list.length) {
        zhu_hot_cache = zhu_resp.data.list;
        zhu_render_hot();
      } else {
        document.getElementById('zhu_search_hot_grid').innerHTML =
          zhu_empty_html('热播推荐加载失败，请稍后重试');
      }
    });
  }

  function zhu_render_hot() {
    var zhu_html = '';
    zhu_hot_cache.forEach(function (zhu_item) {
      zhu_html += zhu_render_drama_card(zhu_item);
    });
    document.getElementById('zhu_search_hot_grid').innerHTML = zhu_html;
  }

  /* ==================== 5. 分页 ==================== */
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
    var zhu_box = document.getElementById('zhu_search_pagination');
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

  /* 翻页点击（事件委托）：局部刷新结果 + 滚回结果顶部 */
  function zhu_bind_pagination() {
    document.getElementById('zhu_search_pagination').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('button[data-zhu-page]');
      if (!zhu_btn || zhu_btn.disabled) return;
      var zhu_pages = Math.ceil(zhu_state.zhu_total / zhu_state.zhu_size);
      var zhu_act = zhu_btn.getAttribute('data-zhu-page');
      var zhu_target = zhu_act === 'prev' ? zhu_state.zhu_page - 1
        : zhu_act === 'next' ? zhu_state.zhu_page + 1 : Number(zhu_act);
      if (isNaN(zhu_target) || zhu_target < 1 || zhu_target > zhu_pages || zhu_target === zhu_state.zhu_page) return;
      zhu_state.zhu_page = zhu_target;
      zhu_load_result();
      zhu_scroll_to_result_top();
    });
  }

  /* 滚回结果区顶部（sticky 页头下方留白） */
  function zhu_scroll_to_result_top() {
    var zhu_el = document.getElementById('zhu_search_result');
    if (!zhu_el) return;
    var zhu_top = zhu_el.getBoundingClientRect().top + window.pageYOffset - 84;
    window.scrollTo({ top: zhu_top < 0 ? 0 : zhu_top, behavior: 'smooth' });
  }

  /* ==================== 启动 ==================== */
  zhu_render_header('index'); // 搜索页无独立导航项，高亮首页
  zhu_render_footer();
  zhu_init_backtop();
  zhu_bind_search_box();
  zhu_bind_pagination();
  // 初始 kw：填入页内/页头搜索框并记入历史
  if (zhu_state.zhu_kw) {
    document.getElementById('zhu_search_kw').value = zhu_state.zhu_kw;
    var zhu_header_kw = document.getElementById('zhu_header_kw');
    if (zhu_header_kw) zhu_header_kw.value = zhu_state.zhu_kw;
    zhu_save_history(zhu_state.zhu_kw);
  }
  zhu_render_history();
  zhu_load_result();
})();
