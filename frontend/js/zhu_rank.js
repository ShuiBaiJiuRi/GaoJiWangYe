/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  榜单页逻辑（照搬红果短剧 PC 端榜单）：
  1. 两行筛选：类型（全部/漫剧/真人剧/AI剧 → drama_type）+ 榜单（7 个）
  2. 榜单映射：热播榜→hot / 飙升榜→new / 预约榜→new / 新剧榜→new
     / 热搜榜→hot / 必看榜→finish / 收藏榜→hot + 前端按 zhu_favorite_count 降序
  3. 数据：GET /api/drama/rank?type=&drama_type=&size=50，渲染榜单行：
     名次徽章 + 竖版海报 + 标题/完结状态/评分/收藏/点赞 + tags + 三行简介
     + 「播放正片」+ 集数 1..13 + 下拉箭头（展开 14..30 集）
  4. 切 tab 同步面包屑、大标题《青苹果XX榜》、地址栏 ?tab=&drama_type=
*/
(function () {
  var zhu_type_names = { '': '全部', comic: '漫剧', real: '真人剧', ai: 'AI剧' };
  // api：后端支持的榜单类型；sort：需要前端二次排序的字段
  var zhu_tab_map = {
    hot: { zhu_name: '热播榜', zhu_api: 'hot' },
    rising: { zhu_name: '飙升榜', zhu_api: 'new' },
    booking: { zhu_name: '预约榜', zhu_api: 'new' },
    new: { zhu_name: '新剧榜', zhu_api: 'new' },
    search: { zhu_name: '热搜榜', zhu_api: 'hot' },
    must: { zhu_name: '必看榜', zhu_api: 'finish' },
    favorite: { zhu_name: '收藏榜', zhu_api: 'hot', zhu_sort: 'favorite' }
  };

  var zhu_state = { zhu_tab: 'hot', zhu_type: '' };
  var zhu_req_seq = 0;

  function zhu_el(zhu_id) { return document.getElementById(zhu_id); }

  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s).replace(/[&<>"']/g, function (zhu_c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[zhu_c];
    });
  }

  /* ==================== 1. 读取 URL 初始状态 ==================== */
  var zhu_params = new URLSearchParams(location.search);
  var zhu_url_tab = zhu_params.get('tab');
  if (zhu_url_tab && zhu_tab_map[zhu_url_tab]) zhu_state.zhu_tab = zhu_url_tab;
  var zhu_url_type = zhu_params.get('drama_type');
  if (zhu_url_type !== null && zhu_type_names.hasOwnProperty(zhu_url_type)) zhu_state.zhu_type = zhu_url_type;

  /* ==================== 2. tab 同步与绑定 ==================== */
  function zhu_sync_tabs() {
    document.querySelectorAll('#zhu_rank_type_row .zhu_rank_type').forEach(function (zhu_btn) {
      zhu_btn.classList.toggle('zhu_active', zhu_btn.getAttribute('data-zhu-type') === zhu_state.zhu_type);
    });
    document.querySelectorAll('#zhu_rank_tab_row .zhu_rank_tab').forEach(function (zhu_btn) {
      zhu_btn.classList.toggle('zhu_active', zhu_btn.getAttribute('data-zhu-tab') === zhu_state.zhu_tab);
    });
    var zhu_tab_name = zhu_tab_map[zhu_state.zhu_tab].zhu_name;
    zhu_el('zhu_rank_crumb_type').textContent = zhu_type_names[zhu_state.zhu_type];
    zhu_el('zhu_rank_crumb_tab').textContent = zhu_tab_name;
    zhu_el('zhu_rank_main_title').textContent = '《青苹果' + zhu_tab_name + '》';
    var zhu_now = new Date();
    zhu_el('zhu_rank_date').textContent = (zhu_now.getMonth() + 1) + '月' +
      (zhu_now.getDate() < 10 ? '0' : '') + zhu_now.getDate() + '日已更新';
  }

  function zhu_update_url() {
    var zhu_url = new URL(location.href);
    zhu_url.searchParams.set('tab', zhu_state.zhu_tab);
    if (zhu_state.zhu_type) zhu_url.searchParams.set('drama_type', zhu_state.zhu_type);
    else zhu_url.searchParams.delete('drama_type');
    history.replaceState(null, '', zhu_url);
  }

  function zhu_bind_tabs() {
    zhu_el('zhu_rank_type_row').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_rank_type');
      if (!zhu_btn) return;
      var zhu_type = zhu_btn.getAttribute('data-zhu-type');
      if (zhu_type === zhu_state.zhu_type) return;
      zhu_state.zhu_type = zhu_type;
      zhu_sync_tabs();
      zhu_update_url();
      zhu_load_rank();
    });
    zhu_el('zhu_rank_tab_row').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_rank_tab');
      if (!zhu_btn) return;
      var zhu_tab = zhu_btn.getAttribute('data-zhu-tab');
      if (zhu_tab === zhu_state.zhu_tab) return;
      zhu_state.zhu_tab = zhu_tab;
      zhu_sync_tabs();
      zhu_update_url();
      zhu_load_rank();
    });
  }

  /* ==================== 3. 榜单行渲染 ==================== */
  // 综合评分：按点赞/播放比例折算 8.5~9.9，纯展示
  function zhu_score(zhu_item) {
    var zhu_views = Number(zhu_item.zhu_views) || 0;
    var zhu_likes = Number(zhu_item.zhu_likes) || 0;
    var zhu_ratio = zhu_views > 0 ? Math.min(14, (zhu_likes / zhu_views) * 100) : 0;
    return (8.5 + zhu_ratio / 10).toFixed(1);
  }

  // 集数按钮：最多生成到 30 集（模拟后端剧集数量）
  function zhu_ep_btn_html(zhu_id, zhu_ep_no, zhu_extra) {
    return '<a class="zhu_rank_ep' + (zhu_extra ? ' zhu_rank_ep_extra' : '') +
      '" href="detail.html?id=' + zhu_id + '&ep=' + zhu_ep_no + '">' + zhu_ep_no + '</a>';
  }

  function zhu_render_row(zhu_item, zhu_index) {
    var zhu_ep_count = Math.min(30, Number(zhu_item.zhu_episode_count) || 0);
    var zhu_tags = String(zhu_item.zhu_tags || '').split(/[,，、]/).filter(function (zhu_t) { return zhu_t.trim(); });
    var zhu_tag_html = '';
    zhu_tags.slice(0, 4).forEach(function (zhu_t) {
      zhu_tag_html += '<span class="zhu_rank_tag">' + zhu_escape_html(zhu_t.trim()) + '</span>';
    });

    // 前 13 集常显；14..30 收起，下拉箭头展开
    var zhu_ep_html = '';
    var zhu_ep_more_html = '';
    for (var zhu_no = 1; zhu_no <= zhu_ep_count; zhu_no++) {
      if (zhu_no <= 13) zhu_ep_html += zhu_ep_btn_html(zhu_item.id, zhu_no, false);
      else zhu_ep_more_html += zhu_ep_btn_html(zhu_item.id, zhu_no, true);
    }

    var zhu_no_class = zhu_index === 0 ? ' zhu_top1' : zhu_index === 1 ? ' zhu_top2' : zhu_index === 2 ? ' zhu_top3' : '';

    return '<article class="zhu_rank_row" data-zhu-index="' + zhu_index + '">' +
      '<div class="zhu_rank_no' + zhu_no_class + '">' + (zhu_index + 1) + '</div>' +
      '<img class="zhu_rank_poster" src="' + (zhu_item.zhu_cover || '') + '" alt="' +
        zhu_escape_html(zhu_item.zhu_title) + '" loading="lazy">' +
      '<div class="zhu_rank_body">' +
        '<div class="zhu_rank_title_row">' +
          '<h3 class="zhu_rank_title">' + zhu_escape_html(zhu_item.zhu_title) + '</h3>' +
          '<span class="zhu_rank_flag">' + (Number(zhu_item.zhu_status) === 2 ? '完结' : '热播') + '</span>' +
          '<span class="zhu_rank_score">' + zhu_score(zhu_item) + '分</span>' +
          '<span class="zhu_rank_metric"><i class="zhu_icon zhu_icon_star"></i>' +
            zhu_format_count(zhu_item.zhu_favorite_count) + '收藏</span>' +
          '<span class="zhu_rank_metric"><i class="zhu_icon zhu_icon_heart"></i>' +
            zhu_format_count(zhu_item.zhu_likes) + '点赞</span>' +
          '<span class="zhu_rank_metric"><i class="zhu_icon zhu_icon_eye"></i>' +
            zhu_format_count(zhu_item.zhu_views) + '热度</span>' +
        '</div>' +
        '<div class="zhu_rank_tags">' + zhu_tag_html + '</div>' +
        '<p class="zhu_rank_desc">' + zhu_escape_html(zhu_item.zhu_desc || '暂无简介') + '</p>' +
        '<div class="zhu_rank_foot">' +
          '<a class="zhu_rank_play" href="detail.html?id=' + zhu_item.id + '">' +
            '<i class="zhu_icon zhu_icon_play"></i>播放正片</a>' +
          '<div class="zhu_rank_eps">' + zhu_ep_html + '</div>' +
          '<button class="zhu_rank_expand" type="button" title="展开更多集数">' +
            '<i class="zhu_icon zhu_icon_arrow"></i></button>' +
        '</div>' +
        (zhu_ep_more_html ? '<div class="zhu_rank_eps_more">' + zhu_ep_more_html + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  function zhu_load_rank() {
    var zhu_seq = ++zhu_req_seq;
    var zhu_list = zhu_el('zhu_rank_list');
    zhu_list.innerHTML = '<div class="zhu_loading">正在加载榜单…</div>';

    var zhu_tab = zhu_tab_map[zhu_state.zhu_tab];
    var zhu_path = '/api/drama/rank?type=' + zhu_tab.zhu_api + '&size=50';
    if (zhu_state.zhu_type) zhu_path += '&drama_type=' + zhu_state.zhu_type;

    zhu_fetch(zhu_path).then(function (zhu_resp) {
      console.log('[榜单] 数据（tab=' + zhu_state.zhu_tab + '，类型=' + (zhu_state.zhu_type || '全部') + '）：', zhu_resp);
      if (zhu_seq !== zhu_req_seq) return;
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_list.innerHTML = '<div class="zhu_empty">榜单加载失败，请稍后重试</div>';
        return;
      }
      var zhu_rows = zhu_resp.data.list.slice();
      if (zhu_tab.zhu_sort === 'favorite') {
        zhu_rows.sort(function (zhu_a, zhu_b) {
          return (Number(zhu_b.zhu_favorite_count) || 0) - (Number(zhu_a.zhu_favorite_count) || 0);
        });
      }
      if (!zhu_rows.length) {
        zhu_list.innerHTML = '<div class="zhu_empty">该榜单暂无剧目，换个类型看看吧</div>';
        return;
      }
      var zhu_html = '';
      zhu_rows.forEach(function (zhu_item, zhu_index) {
        zhu_html += zhu_render_row(zhu_item, zhu_index);
      });
      zhu_list.innerHTML = zhu_html;
    });
  }

  /* 展开 / 收起更多集数（事件委托） */
  function zhu_bind_expand() {
    zhu_el('zhu_rank_list').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_rank_expand');
      if (!zhu_btn) return;
      var zhu_row = zhu_btn.closest('.zhu_rank_row');
      if (!zhu_row) return;
      zhu_row.classList.toggle('zhu_open');
      zhu_btn.classList.toggle('zhu_open');
    });
  }

  /* ==================== 启动 ==================== */
  zhu_render_header('rank');
  zhu_render_footer();
  zhu_init_backtop();
  zhu_sync_tabs();
  zhu_update_url();
  zhu_bind_tabs();
  zhu_bind_expand();
  zhu_load_rank();
})();
