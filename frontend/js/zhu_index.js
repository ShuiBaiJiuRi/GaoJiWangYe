/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  首页逻辑（接口数据驱动渲染）：
  1. hero 轮播（/api/drama/rank?type=hot&size=4，自动 3.5s 切换、指示点呼吸、左右箭头、hover 暂停）
  2. 热播推荐（/api/drama/list?page=1&size=8 → 8 张剧目卡片）
  3. 榜单选项卡（/api/drama/rank?type=hot|new|finish&size=10 → 榜单行）
  4. 分类快捷入口（/api/category/list → 8 个分类 chips）
*/
(function () {
  // 分类 id → 分类名映射（榜单接口不返回分类名，轮播分类标签从此映射取）
  var zhu_category_map = {};
  // 榜单数据缓存（tab 切换过的不重复请求）
  var zhu_rank_cache = {};

  /* ---------- 通用：加载中 / 暂无数据 HTML ---------- */
  function zhu_loading_html(zhu_text) {
    return '<div class="zhu_loading">' + zhu_text + '</div>';
  }
  function zhu_empty_html(zhu_text) {
    return '<div class="zhu_empty">' + zhu_text + '</div>';
  }

  /* ==================== 1. hero 轮播 ==================== */
  var zhu_carousel_index = 0;    // 当前 slide 下标
  var zhu_carousel_count = 0;    // slide 总数
  var zhu_carousel_timer = null; // 自动播放定时器

  // 切换到第 i 张（slide 与指示点同步 zhu_active）
  function zhu_carousel_go(i) {
    var zhu_slides = document.querySelectorAll('#zhu_carousel .zhu_carousel_slide');
    var zhu_dots = document.querySelectorAll('#zhu_carousel .zhu_carousel_dots span');
    if (!zhu_slides.length) return;
    zhu_slides[zhu_carousel_index].classList.remove('zhu_active');
    if (zhu_dots[zhu_carousel_index]) zhu_dots[zhu_carousel_index].classList.remove('zhu_active');
    zhu_carousel_index = (i + zhu_carousel_count) % zhu_carousel_count;
    zhu_slides[zhu_carousel_index].classList.add('zhu_active');
    if (zhu_dots[zhu_carousel_index]) zhu_dots[zhu_carousel_index].classList.add('zhu_active');
  }

  function zhu_carousel_next() { zhu_carousel_go(zhu_carousel_index + 1); }
  function zhu_carousel_prev() { zhu_carousel_go(zhu_carousel_index - 1); }

  // 自动播放（3.5s 一张）
  function zhu_carousel_start() {
    zhu_carousel_stop();
    if (zhu_carousel_count > 1) {
      zhu_carousel_timer = setInterval(zhu_carousel_next, 3500);
    }
  }
  function zhu_carousel_stop() {
    if (zhu_carousel_timer) {
      clearInterval(zhu_carousel_timer);
      zhu_carousel_timer = null;
    }
  }
  // 手动切换后重置计时，避免立刻再跳一张
  function zhu_carousel_restart() {
    zhu_carousel_stop();
    zhu_carousel_start();
  }

  // 请求轮播数据并渲染
  function zhu_load_carousel() {
    var zhu_box = document.getElementById('zhu_carousel');
    if (!zhu_box) return;
    zhu_fetch('/api/drama/rank?type=hot&size=4').then(function (zhu_resp) {
      console.log('[首页] 轮播数据：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list || !zhu_resp.data.list.length) {
        zhu_box.innerHTML = zhu_empty_html('暂无轮播数据');
        return;
      }
      zhu_render_carousel(zhu_box, zhu_resp.data.list);
    });
  }

  // 生成 slides + 箭头 + 指示点，并绑定事件
  function zhu_render_carousel(zhu_box, zhu_list) {
    var zhu_slides_html = '';
    var zhu_dots_html = '';
    zhu_list.forEach(function (zhu_item, i) {
      zhu_slides_html +=
        '<div class="zhu_carousel_slide' + (i === 0 ? ' zhu_active' : '') + '">' +
          '<img class="zhu_carousel_img" src="' + zhu_item.zhu_cover + '" alt="' + zhu_item.zhu_title + '">' +
          '<div class="zhu_carousel_mask"></div>' +
          '<div class="zhu_carousel_info">' +
            '<span class="zhu_tag_chip">' + (zhu_category_map[zhu_item.zhu_category_id] || '热播短剧') + '</span>' +
            '<h2 class="zhu_carousel_title">' + zhu_item.zhu_title + '</h2>' +
            '<p class="zhu_carousel_meta"><i class="zhu_icon zhu_icon_eye"></i>' +
              zhu_format_count(zhu_item.zhu_views) + ' 次播放</p>' +
            '<a class="zhu_btn" href="detail.html?id=' + zhu_item.id + '">' +
              '<i class="zhu_icon zhu_icon_play"></i>立即观看</a>' +
          '</div>' +
        '</div>';
      zhu_dots_html += '<span' + (i === 0 ? ' class="zhu_active"' : '') +
        ' data-zhu-index="' + i + '" title="第 ' + (i + 1) + ' 张"></span>';
    });

    zhu_box.innerHTML = zhu_slides_html +
      '<button class="zhu_carousel_arrow zhu_carousel_arrow_left" title="上一张">' +
        '<i class="zhu_icon zhu_icon_arrow"></i></button>' +
      '<button class="zhu_carousel_arrow zhu_carousel_arrow_right" title="下一张">' +
        '<i class="zhu_icon zhu_icon_arrow"></i></button>' +
      '<div class="zhu_carousel_dots">' + zhu_dots_html + '</div>';

    zhu_carousel_count = zhu_list.length;
    zhu_carousel_index = 0;

    // 左右箭头
    zhu_box.querySelector('.zhu_carousel_arrow_left').addEventListener('click', function () {
      zhu_carousel_prev();
      zhu_carousel_restart();
    });
    zhu_box.querySelector('.zhu_carousel_arrow_right').addEventListener('click', function () {
      zhu_carousel_next();
      zhu_carousel_restart();
    });

    // 指示点点击
    zhu_box.querySelectorAll('.zhu_carousel_dots span').forEach(function (zhu_dot) {
      zhu_dot.addEventListener('click', function () {
        zhu_carousel_go(Number(zhu_dot.getAttribute('data-zhu-index')));
        zhu_carousel_restart();
      });
    });

    // hover 暂停 / 移出恢复
    zhu_box.addEventListener('mouseenter', zhu_carousel_stop);
    zhu_box.addEventListener('mouseleave', zhu_carousel_start);

    zhu_carousel_start();
  }

  /* ==================== 2. 热播推荐 ==================== */
  function zhu_load_hot() {
    var zhu_grid = document.getElementById('zhu_hot_grid');
    if (!zhu_grid) return;
    zhu_grid.innerHTML = zhu_loading_html('正在加载热播剧目…');
    zhu_fetch('/api/drama/list?page=1&size=8').then(function (zhu_resp) {
      console.log('[首页] 热播推荐数据：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list || !zhu_resp.data.list.length) {
        zhu_grid.innerHTML = zhu_empty_html('暂无剧目数据');
        return;
      }
      var zhu_html = '';
      zhu_resp.data.list.forEach(function (zhu_item) {
        zhu_html += zhu_render_drama_card(zhu_item);
      });
      zhu_grid.innerHTML = zhu_html;
    });
  }

  /* ==================== 3. 榜单选项卡 ==================== */
  function zhu_load_rank(zhu_type) {
    var zhu_grid = document.getElementById('zhu_rank_grid');
    if (!zhu_grid) return;
    // 命中缓存直接渲染
    if (zhu_rank_cache[zhu_type]) {
      zhu_render_rank(zhu_grid, zhu_rank_cache[zhu_type]);
      return;
    }
    zhu_grid.innerHTML = zhu_loading_html('正在加载榜单…');
    zhu_fetch('/api/drama/rank?type=' + zhu_type + '&size=10').then(function (zhu_resp) {
      console.log('[首页] 榜单（' + zhu_type + '）数据：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_grid.innerHTML = zhu_empty_html('榜单加载失败，请稍后重试');
        return;
      }
      if (!zhu_resp.data.list.length) {
        zhu_grid.innerHTML = zhu_empty_html('暂无上榜剧目');
        return;
      }
      zhu_rank_cache[zhu_type] = zhu_resp.data.list;
      zhu_render_rank(zhu_grid, zhu_resp.data.list);
    });
  }

  // 榜单行：序号（前三名特殊配色）+ 标题 + 播放量，整行链到详情页
  function zhu_render_rank(zhu_grid, zhu_list) {
    var zhu_html = '';
    zhu_list.forEach(function (zhu_item, i) {
      zhu_html +=
        '<a class="zhu_rank_item" href="detail.html?id=' + zhu_item.id + '">' +
          '<span class="zhu_rank_no' + (i < 3 ? ' zhu_rank_no_' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
          '<span class="zhu_rank_title">' + zhu_item.zhu_title + '</span>' +
          '<span class="zhu_rank_views"><i class="zhu_icon zhu_icon_eye"></i>' +
            zhu_format_count(zhu_item.zhu_views) + '</span>' +
        '</a>';
    });
    zhu_grid.innerHTML = zhu_html;
  }

  // tab 点击切换（事件委托）
  function zhu_bind_rank_tabs() {
    var zhu_tabs = document.getElementById('zhu_rank_tabs');
    if (!zhu_tabs) return;
    zhu_tabs.addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_tab');
      if (!zhu_btn || zhu_btn.classList.contains('zhu_active')) return;
      zhu_tabs.querySelectorAll('.zhu_tab').forEach(function (zhu_tab) {
        zhu_tab.classList.remove('zhu_active');
      });
      zhu_btn.classList.add('zhu_active');
      zhu_load_rank(zhu_btn.getAttribute('data-zhu-type'));
    });
  }

  /* ==================== 4. 分类快捷入口 ==================== */
  function zhu_load_categories() {
    var zhu_chip_box = document.getElementById('zhu_cat_chips');
    if (!zhu_chip_box) return;
    zhu_chip_box.innerHTML = zhu_loading_html('正在加载分类…');
    return zhu_fetch('/api/category/list').then(function (zhu_resp) {
      console.log('[首页] 分类数据：', zhu_resp);
      if (zhu_resp.code === 0 && zhu_resp.data && zhu_resp.data.list && zhu_resp.data.list.length) {
        // 记录 id → 名称映射（轮播用），最多渲染 8 个 chips
        var zhu_html = '';
        zhu_resp.data.list.slice(0, 8).forEach(function (zhu_cat) {
          zhu_category_map[zhu_cat.id] = zhu_cat.zhu_name;
          zhu_html += '<a class="zhu_cat_chip" href="list.html?category_id=' + zhu_cat.id + '">' +
            '<i class="zhu_icon zhu_icon_category"></i>' + zhu_cat.zhu_name + '</a>';
        });
        zhu_chip_box.innerHTML = zhu_html;
      } else {
        zhu_chip_box.innerHTML = zhu_empty_html('分类加载失败，请稍后重试');
      }
    });
  }

  /* ==================== 启动 ==================== */
  // 分类先加载（轮播的分类标签依赖映射），其余并行
  zhu_load_categories().then(zhu_load_carousel);
  zhu_load_hot();
  zhu_load_rank('hot');
  zhu_bind_rank_tabs();

  // 公共层：页头（当前页 index）、页脚、返回顶部
  zhu_render_header('index');
  zhu_render_footer();
  zhu_init_backtop();
})();
