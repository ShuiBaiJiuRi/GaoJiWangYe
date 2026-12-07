/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  榜单页逻辑（照搬红果短剧 PC 端榜单）：
  1. 三个参数 tab：热播榜(hot) / 上新榜(new) / 完结榜(finish)，各调 /api/drama/rank?type=&size=10
  2. 榜单行：大竖版海报 + 左上名次徽章（前三名金银铜）+ 标题与热度 + 分类/标签 chips +
     收藏/点赞数 + 2 行简介 + 「播放正片」+ 集数快捷键（1..10）
  3. tab 切换缓存已加载数据（zhu_rank_cache，切回不重复请求）
  4. 分类名来自 /api/category/list 的 id → 名称映射（榜单接口仅返回 zhu_category_id）
*/
(function () {
  var zhu_rank_cache = {};   // 榜单数据缓存（type → list）
  var zhu_category_map = {}; // 分类 id → 分类名（榜单行分类 chip 用）
  var zhu_req_seq = 0;      // 请求序号（只认最新一次请求的响应，防竞态）

  /* ---------- 通用工具 ---------- */
  function zhu_loading_html(zhu_text) {
    return '<div class="zhu_loading">' + zhu_text + '</div>';
  }
  function zhu_empty_html(zhu_text) {
    return '<div class="zhu_empty">' + zhu_text + '</div>';
  }
  // HTML 转义（剧名/简介/标签插入前统一转义）
  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s).replace(/[&<>"']/g, function (zhu_c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[zhu_c];
    });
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
    zhu_list.forEach(function (zhu_item, zhu_i) {
      var zhu_no = zhu_i + 1;
      // 前三名：金 / 银 / 铜徽章
      var zhu_badge_cls = zhu_no === 1 ? ' zhu_rank_badge_top1'
        : zhu_no === 2 ? ' zhu_rank_badge_top2'
        : zhu_no === 3 ? ' zhu_rank_badge_top3' : '';

      // chips：分类 + 标签（最多 3 个）+ 完结标记
      var zhu_chips = '<span class="zhu_tag_chip">' +
        zhu_escape_html(zhu_category_map[zhu_item.zhu_category_id] || '短剧') + '</span>';
      (zhu_item.zhu_tags || '').split(',').forEach(function (zhu_t) {
        zhu_t = zhu_t.trim();
        if (zhu_t) zhu_chips += '<span class="zhu_tag_chip">' + zhu_escape_html(zhu_t) + '</span>';
      });
      if (Number(zhu_item.zhu_status) === 2) {
        zhu_chips += '<span class="zhu_tag_chip">完结</span>';
      }

      // 集数快捷键 1..10（链到详情页）
      var zhu_ep_max = Math.min(Number(zhu_item.zhu_episode_count) || 0, 10);
      var zhu_eps = '';
      for (var zhu_e = 1; zhu_e <= zhu_ep_max; zhu_e++) {
        zhu_eps += '<span class="zhu_rank_ep">' + zhu_e + '</span>';
      }

      zhu_html +=
        '<a class="zhu_rank_row" href="detail.html?id=' + zhu_item.id + '">' +
          '<span class="zhu_rank_poster_wrap">' +
            '<img class="zhu_rank_poster" src="' + (zhu_item.zhu_cover || '') +
              '" alt="' + zhu_escape_html(zhu_item.zhu_title) + '" loading="lazy">' +
            '<span class="zhu_rank_badge' + zhu_badge_cls + '">' + zhu_no + '</span>' +
          '</span>' +
          '<span class="zhu_rank_row_main">' +
            '<span class="zhu_rank_row_head">' +
              '<h3 class="zhu_rank_row_title">' + zhu_escape_html(zhu_item.zhu_title) + '</h3>' +
              '<span class="zhu_rank_row_heat"><i class="zhu_icon zhu_icon_fire"></i>热度 ' +
                zhu_format_count(zhu_item.zhu_views) + '</span>' +
            '</span>' +
            '<span class="zhu_rank_row_chips">' + zhu_chips + '</span>' +
            '<span class="zhu_rank_row_stats">' +
              '<span><i class="zhu_icon zhu_icon_star"></i>收藏 ' +
                zhu_format_count(zhu_item.zhu_favorite_count) + '</span>' +
              '<span><i class="zhu_icon zhu_icon_heart"></i>点赞 ' +
                zhu_format_count(zhu_item.zhu_likes) + '</span>' +
            '</span>' +
            '<p class="zhu_rank_row_desc">' +
              zhu_escape_html(zhu_item.zhu_desc || '暂无剧情简介') + '</p>' +
            '<span class="zhu_rank_row_foot">' +
              '<span class="zhu_rank_eps">' + zhu_eps + '</span>' +
              '<span class="zhu_rank_play"><i class="zhu_icon zhu_icon_play"></i>播放正片</span>' +
            '</span>' +
          '</span>' +
        '</a>';
    });
    document.getElementById('zhu_rank_rows').innerHTML = zhu_html;
  }

  /* ==================== 4. tab 切换（事件委托） ==================== */
  function zhu_bind_tabs() {
    document.getElementById('zhu_rank_tabs').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_rank_pill');
      if (!zhu_btn || zhu_btn.classList.contains('zhu_active')) return;
      document.querySelectorAll('#zhu_rank_tabs .zhu_rank_pill').forEach(function (zhu_tab) {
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
