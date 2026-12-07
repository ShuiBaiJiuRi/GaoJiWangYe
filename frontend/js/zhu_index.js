/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  首页逻辑（照搬参考站结构：hero 轮播 + 四大热播栏目）：
  1. hero 轮播（/api/drama/list?page=1&size=4 → 大卡样式：剧名 + 标签 chips +
     「第1集 | 整剧简介：…」+ 查看更多按钮；自动 3.5s 切换、左右箭头、指示点、hover 暂停）
  2. 热播短剧（/api/drama/rank?type=hot&size=10 → 10 张剧目卡片，全部类型）
  3. 热播真人剧（drama_type=real → 10 张剧目卡片）
  4. 热播漫剧（drama_type=comic → 10 张剧目卡片）
  5. 热播AI剧（drama_type=ai → 10 张剧目卡片）
*/
(function () {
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

  // 请求轮播数据并渲染（list 接口返回 zhu_tags / zhu_desc，供大卡标签与整剧简介使用）
  function zhu_load_carousel() {
    var zhu_box = document.getElementById('zhu_carousel');
    if (!zhu_box) return;
    zhu_fetch('/api/drama/list?page=1&size=4').then(function (zhu_resp) {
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
      // 标签 chips：zhu_tags 逗号分隔，最多 4 个
      var zhu_chips_html = '';
      (zhu_item.zhu_tags || '')
        .split(',')
        .filter(function (zhu_t) { return zhu_t.trim() !== ''; })
        .slice(0, 4)
        .forEach(function (zhu_t) {
          zhu_chips_html += '<span class="zhu_tag_chip">' + zhu_t.trim() + '</span>';
        });
      // 整剧简介：截断约 30 字
      var zhu_desc_text = (zhu_item.zhu_desc || '').trim().slice(0, 30) || '暂无简介';
      zhu_slides_html +=
        '<div class="zhu_carousel_slide' + (i === 0 ? ' zhu_active' : '') + '">' +
          '<img class="zhu_carousel_img" src="' + zhu_item.zhu_cover + '" alt="' + zhu_item.zhu_title + '">' +
          '<div class="zhu_carousel_mask"></div>' +
          '<div class="zhu_carousel_info">' +
            '<h3 class="zhu_carousel_title">' + zhu_item.zhu_title + '</h3>' +
            '<div class="zhu_carousel_chips">' + zhu_chips_html + '</div>' +
            '<div class="zhu_carousel_desc">第1集 | 整剧简介：' + zhu_desc_text + '…</div>' +
            '<a class="zhu_carousel_btn" href="detail.html?id=' + zhu_item.id + '">' +
              '<i class="zhu_icon zhu_icon_play"></i>查看更多 · 全 ' +
              (zhu_item.zhu_episode_count || 0) + ' 集' +
              '<span class="zhu_carousel_btn_arrow">›</span></a>' +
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

    // 点击轮播图（图片 / 信息区）进入对应短剧详情；「查看更多」按钮本身是链接，不重复处理
    zhu_box.querySelectorAll('.zhu_carousel_slide').forEach(function (zhu_slide, zhu_i) {
      zhu_slide.addEventListener('click', function (zhu_e) {
        if (zhu_e.target.closest('.zhu_carousel_btn')) return;
        location.href = 'detail.html?id=' + zhu_list[zhu_i].id;
      });
    });

    // hover 暂停 / 移出恢复
    zhu_box.addEventListener('mouseenter', zhu_carousel_stop);
    zhu_box.addEventListener('mouseleave', zhu_carousel_start);

    zhu_carousel_start();
  }

  /* ==================== 2. 四个热播栏目（rank 接口 + 剧目卡片） ==================== */
  // zhu_type：hot / new / finish；zhu_drama_type：real / comic / ai（空则不过滤）
  function zhu_load_rank_grid(zhu_type, zhu_drama_type, zhu_grid_id) {
    var zhu_grid = document.getElementById(zhu_grid_id);
    if (!zhu_grid) return;
    zhu_grid.innerHTML = zhu_loading_html('正在加载短剧…');
    var zhu_path = '/api/drama/rank?type=' + zhu_type + '&size=10';
    if (zhu_drama_type) zhu_path += '&drama_type=' + zhu_drama_type;
    zhu_fetch(zhu_path).then(function (zhu_resp) {
      console.log('[首页] 榜单（' + zhu_type + '/' + (zhu_drama_type || '全部') + '）数据：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_grid.innerHTML = zhu_empty_html('栏目加载失败，请稍后重试');
        return;
      }
      if (!zhu_resp.data.list.length) {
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

  /* ==================== 启动 ==================== */
  zhu_load_carousel();
  zhu_load_rank_grid('hot', '', 'zhu_hot_grid');
  zhu_load_rank_grid('hot', 'real', 'zhu_real_grid');
  zhu_load_rank_grid('hot', 'comic', 'zhu_comic_grid');
  zhu_load_rank_grid('hot', 'ai', 'zhu_ai_grid');

  // 公共层：页头（当前页 index）、页脚、返回顶部
  zhu_render_header('index');
  zhu_render_footer();
  zhu_init_backtop();
})();
