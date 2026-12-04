/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  榜单页逻辑：
  1. 三个 tab：热播榜(hot) / 上新榜(new) / 完结榜(finish)，各调 /api/drama/rank?type=&size=10
  2. 榜单行：大序号（1-3 名火苗图标 zhu_icon_fire + 金色系强调）+ 60x80 封面缩略图 +
     标题（链 detail.html?id=）+ 分类 chip + 右侧 zhu_icon_eye + 播放量（zhu_format_count）
  3. tab 切换缓存已加载数据（zhu_rank_cache，切回不重复请求）
  4. 分类名来自 /api/category/list 的 id → 名称映射（榜单接口仅返回 zhu_category_id）
*/
(function () {
  var zhu_rank_cache = {};   // 榜单数据缓存（type → list）
  var zhu_category_map = {}; // 分类 id → 分类名（榜单行分类 chip 用）
  var zhu_req_seq = 0;      // 请求序号（只认最新一次请求的响应，防竞态）

  /* ---------- 通用状态 HTML ---------- */
  function zhu_loading_html(zhu_text) {
    return '<div class="zhu_loading">' + zhu_text + '</div>';
  }
  function zhu_empty_html(zhu_text) {
    return '<div class="zhu_empty">' + zhu_text + '</div>';
  }

  /* ==================== 1. 分类映射（chips 用） ==================== */
  function zhu_load_categories() {
    return zhu_fetch('/api/category/list').then(function (zhu_resp) {
      console.log('[榜单页] 分类数据：', zhu_resp);
      if (zhu_resp.code === 0 && zhu_resp.data && zhu_resp.data.list) {
        zhu_resp.data.list.forEach(function (zhu_cat) {
          zhu_category_map[zhu_cat.id] = zhu_cat.zhu_name;
        });
      }
    });
  }

  /* ==================== 2. 榜单加载（带缓存） ==================== */
  function zhu_load_rank(zhu_type) {
    var zhu_box = document.getElementById('zhu_rank_rows');
    /* 命中缓存直接渲染，不重复请求 */
    if (zhu_rank_cache[zhu_type]) {
      zhu_render_rows(zhu_rank_cache[zhu_type]);
      return;
    }
    var zhu_seq = ++zhu_req_seq;
    zhu_box.innerHTML = zhu_loading_html('正在加载榜单…');
    zhu_fetch('/api/drama/rank?type=' + zhu_type + '&size=10').then(function (zhu_resp) {
      console.log('[榜单页] 榜单（' + zhu_type + '）数据：', zhu_resp);
      if (zhu_seq !== zhu_req_seq) return; // 过期响应丢弃
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_box.innerHTML = zhu_empty_html('榜单加载失败，请稍后重试');
        return;
      }
      if (!zhu_resp.data.list.length) {
        zhu_box.innerHTML = zhu_empty_html('暂无上榜剧目');
        return;
      }
      zhu_rank_cache[zhu_type] = zhu_resp.data.list; // 成功才入缓存
      zhu_render_rows(zhu_resp.data.list);
    });
  }

  /* ==================== 3. 榜单行渲染 ==================== */
  function zhu_render_rows(zhu_list) {
    var zhu_html = '';
    zhu_list.forEach(function (zhu_item, i) {
      var zhu_top3 = i < 3; // 1-3 名：火苗图标 + 金色系强调
      var zhu_no_html = (zhu_top3 ? '<i class="zhu_icon zhu_icon_fire"></i>' : '') +
        '<em>' + (i + 1) + '</em>';
      var zhu_cat = zhu_category_map[zhu_item.zhu_category_id] || '短剧';
      zhu_html +=
        '<a class="zhu_rank_row" href="detail.html?id=' + zhu_item.id + '">' +
          '<span class="zhu_rank_row_no' + (zhu_top3 ? ' zhu_rank_row_no_top' : '') + '">' +
            zhu_no_html +
          '</span>' +
          '<img class="zhu_rank_row_cover" src="' + (zhu_item.zhu_cover || '') +
            '" alt="' + zhu_item.zhu_title + '" loading="lazy">' +
          '<span class="zhu_rank_row_info">' +
            '<span class="zhu_rank_row_title">' + zhu_item.zhu_title + '</span>' +
            '<span class="zhu_rank_row_meta"><span class="zhu_tag_chip">' + zhu_cat + '</span></span>' +
          '</span>' +
          '<span class="zhu_rank_row_views"><i class="zhu_icon zhu_icon_eye"></i>' +
            zhu_format_count(zhu_item.zhu_views) +
          '</span>' +
        '</a>';
    });
    document.getElementById('zhu_rank_rows').innerHTML = zhu_html;
  }

  /* ==================== 4. tab 切换（事件委托） ==================== */
  function zhu_bind_tabs() {
    document.getElementById('zhu_rank_tabs').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_tab');
      if (!zhu_btn || zhu_btn.classList.contains('zhu_active')) return;
      document.querySelectorAll('#zhu_rank_tabs .zhu_tab').forEach(function (zhu_tab) {
        zhu_tab.classList.remove('zhu_active');
      });
      zhu_btn.classList.add('zhu_active');
      zhu_load_rank(zhu_btn.getAttribute('data-zhu-type'));
    });
  }

  /* ==================== 启动 ==================== */
  zhu_render_header('rank');
  zhu_render_footer();
  zhu_init_backtop();
  zhu_bind_tabs();
  // 分类先就位（榜单行分类 chip 依赖映射），再加载默认热播榜
  zhu_load_categories().then(function () { zhu_load_rank('hot'); });
})();
