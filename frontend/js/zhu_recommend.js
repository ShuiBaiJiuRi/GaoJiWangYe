/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  推荐页逻辑（竖屏刷视频，复用详情页播放器与侧栏结构）：
  1. 推荐流：GET /api/drama/rank?type=hot&size=10 取 id 列表，舞台右侧上/下箭头循环切换；
     切换时 GET /api/drama/detail?id= 拉取详情并整体重渲染（暂停当前播放、重置进度）
  2. 模拟播放器（setInterval 推进秒数，倍速影响步进）：播放/暂停、下一集、时间戳、
     进度条点击跳转、弹幕开关、倍速循环 1.0/1.25/1.5、静音、requestFullscreen 全屏
  3. 互动栏：收藏（toggle 接口，未登录跳登录）、评论（切到侧栏评论 tab）、
     点赞（like 接口，localStorage 键 zhu_likes 记已点赞剧目 id 数组防重复）
  4. 剧信息（分类/播放量/完结连载徽章/标签最多 4 个/简介展开收起）
  5. 选集（每 15 集一组范围 tab + 每行 5 个方块；免费集切换当前集并重置进度，锁定集 toast）
  6. 相关推荐（zhu_render_drama_card 渲一行 3 个）
  7. 侧栏「视频 | 评论」tab：评论 tab 调 /api/comment/list?drama_id=&page=1&size=20
  8. 观看历史：localStorage 键 zhu_watch_history（按 id 去重、新的在前、最多 20 条）
*/
(function () {
  /* ==================== 0. 状态与工具 ==================== */
  var zhu_drama = null;            // 详情数据
  var zhu_ep_list = [];             // 剧集列表
  var zhu_ep_index = 0;            // 当前集下标
  var zhu_ep_group = 0;            // 当前选集分组（每 15 集一组）
  var zhu_playing = false;         // 模拟播放中
  var zhu_cur = 0;                 // 当前播放秒（浮点）
  var zhu_total = 90;              // 当前集总秒数
  var zhu_rate = 1.0;              // 倍速
  var zhu_rate_i = 0;              // 倍速下标（1.0 / 1.25 / 1.5 循环）
  var zhu_rates = [1.0, 1.25, 1.5];
  var zhu_muted = false;           // 静音
  var zhu_timer = null;            // 播放定时器
  var zhu_hide_timer = null;       // 控制条 3s 隐藏定时器
  var zhu_desc_expanded = false;   // 简介是否展开
  var zhu_favorited = false;       // 当前收藏态（点击 toggle 后更新）
  var zhu_feed_ids = [];           // 推荐流剧目 id 列表
  var zhu_feed_index = 0;          // 当前在推荐流中的下标
  var zhu_feed_dir = 1;            // 最近一次切换方向：1 下一条 / -1 上一条（决定入场动画方向）
  var zhu_side_tab = 'video';      // 侧栏 tab：video / comment
  var zhu_comment_loaded_id = 0;   // 侧栏评论已加载的剧目 id（切换剧目需重载）

  // 已点赞剧目 id 数组（localStorage 键 zhu_likes，防重复点赞）
  var zhu_liked_arr = [];
  try {
    zhu_liked_arr = JSON.parse(localStorage.getItem('zhu_likes') || '[]');
    if (!Array.isArray(zhu_liked_arr)) zhu_liked_arr = [];
  } catch (e) { zhu_liked_arr = []; }

  var zhu_el = function (zhu_id) { return document.getElementById(zhu_id); };

  // HTML 转义（用户输入内容插 HTML 前统一转义）
  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s).replace(/[&<>"']/g, function (zhu_c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[zhu_c];
    });
  }

  function zhu_pad2(zhu_n) { return (zhu_n < 10 ? '0' : '') + zhu_n; }

  // 秒 → mm:ss
  function zhu_fmt_sec(zhu_s) {
    zhu_s = Math.max(0, Math.floor(zhu_s));
    return zhu_pad2(Math.floor(zhu_s / 60)) + ':' + zhu_pad2(zhu_s % 60);
  }

  // 时长 "01:30" → 90 秒（异常回退 90）
  function zhu_parse_duration(zhu_str) {
    var zhu_parts = String(zhu_str || '').split(':');
    var zhu_sec = 0;
    if (zhu_parts.length >= 2) {
      zhu_sec = Number(zhu_parts[0]) * 60 + Number(zhu_parts[1]);
    } else {
      zhu_sec = Number(zhu_parts[0]) || 0;
    }
    return zhu_sec > 0 ? zhu_sec : 90;
  }

  // 相对时间：刚刚 / N分钟前 / N小时前 / N天前 / 超过 30 天显示日期
  function zhu_relative_time(zhu_time) {
    var zhu_date = new Date(String(zhu_time || '').replace(/-/g, '/'));
    if (isNaN(zhu_date.getTime())) return '';
    var zhu_diff = Date.now() - zhu_date.getTime();
    if (zhu_diff < 60 * 1000) return '刚刚';
    if (zhu_diff < 60 * 60 * 1000) return Math.floor(zhu_diff / 60000) + '分钟前';
    if (zhu_diff < 24 * 60 * 60 * 1000) return Math.floor(zhu_diff / 3600000) + '小时前';
    if (zhu_diff < 30 * 24 * 60 * 60 * 1000) return Math.floor(zhu_diff / 86400000) + '天前';
    return zhu_date.getFullYear() + '-' + zhu_pad2(zhu_date.getMonth() + 1) + '-' + zhu_pad2(zhu_date.getDate());
  }

  /* ==================== 1. 模拟播放器 ==================== */
  function zhu_update_time() {
    zhu_el('zhu_time').textContent = zhu_fmt_sec(zhu_cur) + '/' + zhu_fmt_sec(zhu_total);
  }

  function zhu_update_progress() {
    var zhu_ratio = zhu_total ? Math.min(100, (zhu_cur / zhu_total) * 100) : 0;
    zhu_el('zhu_progress_fill').style.width = zhu_ratio + '%';
  }

  // 播放/暂停按钮图标切换 + 中央大按钮显隐（播放中隐藏、暂停显示）
  function zhu_set_play_icon() {
    zhu_el('zhu_btn_play').innerHTML = '<i class="zhu_icon ' +
      (zhu_playing ? 'zhu_icon_pause' : 'zhu_icon_play') + '"></i>';
    zhu_el('zhu_btn_play').title = zhu_playing ? '暂停' : '播放';
    zhu_el('zhu_player_big').style.display = zhu_playing ? 'none' : 'flex';
  }

  function zhu_start() {
    if (zhu_cur >= zhu_total) zhu_cur = 0; // 播完再点 → 从头播
    zhu_playing = true;
    zhu_set_play_icon();
    zhu_show_bar();
    if (zhu_timer) clearInterval(zhu_timer);
    zhu_timer = setInterval(zhu_tick, 1000);
  }

  function zhu_pause() {
    zhu_playing = false;
    zhu_set_play_icon();
    zhu_show_bar();
    if (zhu_timer) { clearInterval(zhu_timer); zhu_timer = null; }
  }

  function zhu_toggle_play() { if (zhu_playing) { zhu_pause(); } else { zhu_start(); } }

  // 每秒推进：步进 = 倍速；到末尾自动暂停
  function zhu_tick() {
    zhu_cur += zhu_rate;
    if (zhu_cur >= zhu_total) {
      zhu_cur = zhu_total;
      zhu_update_time();
      zhu_update_progress();
      zhu_pause();
      return;
    }
    zhu_update_time();
    zhu_update_progress();
  }

  // 控制条显示；播放中无操作 3s 隐藏，暂停时常显
  function zhu_show_bar() {
    var zhu_bar = zhu_el('zhu_player_bar');
    zhu_bar.classList.remove('zhu_bar_hide');
    if (zhu_hide_timer) clearTimeout(zhu_hide_timer);
    if (zhu_playing) {
      zhu_hide_timer = setTimeout(function () {
        if (zhu_playing) zhu_bar.classList.add('zhu_bar_hide');
      }, 3000);
    }
  }

  // 切换当前集：角标「第 N 集」+ 重置模拟进度 + 选集高亮
  function zhu_set_episode(zhu_idx) {
    zhu_ep_index = zhu_idx;
    var zhu_ep = zhu_ep_list[zhu_idx];
    zhu_el('zhu_player_ep').textContent = '第 ' + zhu_ep.zhu_ep_no + ' 集';
    var zhu_stage_line = zhu_el('zhu_stage_ep_line');
    if (zhu_stage_line) zhu_stage_line.textContent = '第 ' + zhu_ep.zhu_ep_no + ' 集';
    zhu_total = zhu_parse_duration(zhu_ep.zhu_duration);
    zhu_cur = 0;
    zhu_update_time();
    zhu_update_progress();
    var zhu_group = Math.floor(zhu_idx / 15);
    if (zhu_group !== zhu_ep_group) {
      zhu_ep_group = zhu_group;
      zhu_render_ep_tabs();
    }
    zhu_render_ep_grid();
  }

  // 下一集：免费则切换，锁定 toast，最后一集 toast
  function zhu_next_episode() {
    if (zhu_ep_index + 1 >= zhu_ep_list.length) {
      zhu_toast('已经是最后一集了');
      return;
    }
    var zhu_ep = zhu_ep_list[zhu_ep_index + 1];
    if (Number(zhu_ep.zhu_is_free) !== 1) {
      zhu_toast('会员专享剧集，敬请期待');
      return;
    }
    zhu_set_episode(zhu_ep_index + 1);
  }

  // 播放器事件绑定
  function zhu_bind_player() {
    var zhu_player = zhu_el('zhu_player');

    // 中央大按钮：开始播放
    zhu_el('zhu_player_big').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_start();
    });

    // 点击播放器主体：切换播放/暂停
    zhu_player.addEventListener('click', function () {
      zhu_toggle_play();
    });

    // 鼠标活动：控制条显示 + 重置 3s 隐藏计时
    zhu_player.addEventListener('mousemove', zhu_show_bar);

    // 播放/暂停
    zhu_el('zhu_btn_play').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_toggle_play();
    });

    // 下一集
    zhu_el('zhu_btn_next').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_next_episode();
    });

    // 进度条点击跳转（按点击位置比例换算秒数）
    zhu_el('zhu_progress').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      var zhu_rect = this.getBoundingClientRect();
      var zhu_ratio = zhu_rect.width ? (zhu_e.clientX - zhu_rect.left) / zhu_rect.width : 0;
      zhu_ratio = Math.max(0, Math.min(1, zhu_ratio));
      zhu_cur = zhu_ratio * zhu_total;
      zhu_update_time();
      zhu_update_progress();
    });

    // 弹幕开关（自绘「弹」字小方块 + 开关色）
    zhu_el('zhu_btn_danmaku').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      this.classList.toggle('zhu_on');
      zhu_toast(this.classList.contains('zhu_on') ? '弹幕已开启' : '弹幕已关闭');
    });

    // 倍速：点击循环 1.0x → 1.25x → 1.5x
    zhu_el('zhu_btn_rate').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_rate_i = (zhu_rate_i + 1) % zhu_rates.length;
      zhu_rate = zhu_rates[zhu_rate_i];
      this.textContent = zhu_rate.toFixed(2).replace(/0$/, '') + 'x';
      zhu_toast('已切换为 ' + zhu_rate + 'x 倍速');
    });

    // 静音切换
    zhu_el('zhu_btn_mute').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_muted = !zhu_muted;
      this.innerHTML = '<i class="zhu_icon ' +
        (zhu_muted ? 'zhu_icon_volume_mute' : 'zhu_icon_volume') + '"></i>';
      this.title = zhu_muted ? '取消静音' : '静音';
    });

    // 全屏：requestFullscreen 到播放器容器，fullscreenchange 监听退出
    zhu_el('zhu_btn_full').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (zhu_player.requestFullscreen) {
        zhu_player.requestFullscreen();
      }
    });
    document.addEventListener('fullscreenchange', zhu_show_bar);
  }

  /* ==================== 2. 详情加载与各区块渲染 ==================== */
  function zhu_show_empty() {
    zhu_el('zhu_detail_loading').style.display = 'none';
    zhu_el('zhu_detail_empty').style.display = 'block';
  }

  // 剧信息区（舞台左下浮层 + 右侧栏）
  function zhu_render_info() {
    var zhu_d = zhu_drama;
    document.title = zhu_d.zhu_title + ' - 青苹果短剧';
    zhu_el('zhu_info_title').textContent = zhu_d.zhu_title;
    zhu_el('zhu_info_category').textContent = zhu_d.zhu_category_name || '短剧';
    zhu_el('zhu_info_status_txt').textContent = Number(zhu_d.zhu_status) === 2 ? '完结' : '连载';
    // 侧栏：小海报 + 剧名 + 分类/播放量 chips
    zhu_el('zhu_side_poster').src = zhu_d.zhu_cover || '';
    zhu_el('zhu_side_poster').alt = zhu_d.zhu_title;
    zhu_el('zhu_side_title').textContent = zhu_d.zhu_title;
    zhu_el('zhu_side_chips').innerHTML =
      '<span class="zhu_tag_chip">' + zhu_escape_html(zhu_d.zhu_category_name || '短剧') + '</span>' +
      '<span class="zhu_tag_chip"><i class="zhu_icon zhu_icon_eye" style="width:12px;height:12px;margin-right:4px;"></i>' +
        zhu_format_count(zhu_d.zhu_views) + '</span>' +
      '<span class="zhu_tag_chip">' + (Number(zhu_d.zhu_status) === 2 ? '完结' : '连载') + '</span>';
    // 标签拆分，最多 4 个
    var zhu_tags = (zhu_d.zhu_tags || '').split(',')
      .map(function (zhu_t) { return zhu_t.trim(); })
      .filter(function (zhu_t) { return zhu_t !== ''; })
      .slice(0, 4);
    var zhu_tags_html = '';
    zhu_tags.forEach(function (zhu_t) {
      zhu_tags_html += '<span class="zhu_tag_chip">' + zhu_escape_html(zhu_t) + '</span>';
    });
    zhu_el('zhu_info_tags').innerHTML = zhu_tags_html;
    zhu_el('zhu_info_desc').textContent = zhu_d.zhu_desc || '暂无剧情简介';
    var zhu_count = zhu_d.zhu_episode_count || zhu_ep_list.length;
    zhu_el('zhu_ep_total').textContent = '共 ' + zhu_count + ' 集';
    zhu_el('zhu_info_ep_count').textContent = zhu_count;
  }

  // 简介「展开/收起」
  function zhu_bind_desc_toggle() {
    zhu_el('zhu_info_toggle').addEventListener('click', function () {
      zhu_desc_expanded = !zhu_desc_expanded;
      zhu_el('zhu_info_desc').classList.toggle('zhu_clamp', !zhu_desc_expanded);
      this.textContent = zhu_desc_expanded ? '收起' : '展开';
    });
  }

  // 选集：范围 tab（每 15 集一组，只渲染存在的组）
  function zhu_render_ep_tabs() {
    var zhu_group_count = Math.ceil(zhu_ep_list.length / 15) || 1;
    var zhu_html = '';
    for (var zhu_g = 0; zhu_g < zhu_group_count; zhu_g++) {
      var zhu_start = zhu_g * 15 + 1;
      var zhu_end = Math.min((zhu_g + 1) * 15, zhu_ep_list.length);
      zhu_html += '<button class="zhu_ep_tab' + (zhu_g === zhu_ep_group ? ' zhu_active' : '') +
        '" data-zhu-group="' + zhu_g + '" type="button">' + zhu_start + '-' + zhu_end + '</button>';
    }
    zhu_el('zhu_ep_tabs').innerHTML = zhu_html;
  }

  // 选集：当前组集数网格（每行 5 个）
  function zhu_render_ep_grid() {
    var zhu_from = zhu_ep_group * 15;
    var zhu_to = Math.min(zhu_from + 15, zhu_ep_list.length);
    var zhu_html = '';
    for (var zhu_i = zhu_from; zhu_i < zhu_to; zhu_i++) {
      var zhu_ep = zhu_ep_list[zhu_i];
      var zhu_free = Number(zhu_ep.zhu_is_free) === 1;
      zhu_html += '<button class="zhu_ep_item' +
        (zhu_i === zhu_ep_index ? ' zhu_cur' : '') +
        (zhu_free ? '' : ' zhu_locked') +
        '" data-zhu-idx="' + zhu_i + '" type="button" title="第 ' + zhu_ep.zhu_ep_no + ' 集' +
        (zhu_free ? '' : '（会员专享）') + '">' +
        '<span>' + zhu_ep.zhu_ep_no + '</span>' +
        (zhu_free ? '' : '<i class="zhu_icon zhu_icon_lock"></i>') +
        '</button>';
    }
    zhu_el('zhu_ep_grid').innerHTML = zhu_html;
  }

  // 选集事件（tab 切换 / 集数点击）
  function zhu_bind_episodes() {
    zhu_el('zhu_ep_tabs').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_ep_tab');
      if (!zhu_btn) return;
      var zhu_g = Number(zhu_btn.getAttribute('data-zhu-group'));
      if (zhu_g === zhu_ep_group) return;
      zhu_ep_group = zhu_g;
      zhu_render_ep_tabs();
      zhu_render_ep_grid();
    });

    zhu_el('zhu_ep_grid').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_ep_item');
      if (!zhu_btn) return;
      var zhu_idx = Number(zhu_btn.getAttribute('data-zhu-idx'));
      var zhu_ep = zhu_ep_list[zhu_idx];
      if (Number(zhu_ep.zhu_is_free) !== 1) {
        zhu_toast('会员专享剧集，敬请期待');
        return;
      }
      if (zhu_idx === zhu_ep_index) return;
      zhu_set_episode(zhu_idx);
    });
  }

  // 相关推荐：复用公共卡片渲染，一行 4 个
  function zhu_render_related() {
    var zhu_rel = zhu_drama.zhu_related || [];
    if (zhu_rel.length) {
      var zhu_html = '';
      zhu_rel.forEach(function (zhu_item) {
        zhu_html += zhu_render_drama_card(zhu_item);
      });
      zhu_el('zhu_related_grid').innerHTML = zhu_html;
      return;
    }
    // 同题材暂无相关剧 → 用热播榜补位（排除当前剧，取前 3）
    zhu_el('zhu_related_grid').innerHTML = '<div class="zhu_loading">加载中…</div>';
    var zhu_cur_id = Number(zhu_drama.id);
    zhu_fetch('/api/drama/rank?type=hot&size=6').then(function (zhu_resp) {
      if (!zhu_drama || Number(zhu_drama.id) !== zhu_cur_id) return;
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_el('zhu_related_grid').innerHTML = '<div class="zhu_empty">暂无相关推荐</div>';
        return;
      }
      var zhu_list = zhu_resp.data.list.filter(function (zhu_item) {
        return Number(zhu_item.id) !== zhu_cur_id;
      }).slice(0, 3);
      if (!zhu_list.length) {
        zhu_el('zhu_related_grid').innerHTML = '<div class="zhu_empty">暂无相关推荐</div>';
        return;
      }
      var zhu_card_html = '';
      zhu_list.forEach(function (zhu_item) {
        zhu_card_html += zhu_render_drama_card(zhu_item);
      });
      zhu_el('zhu_related_grid').innerHTML = zhu_card_html;
    });
  }

  // 全部渲染入口
  function zhu_render_all() {
    zhu_ep_list = zhu_drama.zhu_episode_list || [];

    // 切剧后先暂停，重置简介展开态与收藏态
    zhu_pause();
    zhu_desc_expanded = false;
    zhu_favorited = false;
    zhu_el('zhu_info_desc').classList.add('zhu_clamp');
    zhu_el('zhu_info_toggle').textContent = '展开';
    zhu_el('zhu_act_fav').classList.remove('zhu_on');

    // 初始集 = 第一个免费集（无免费集则第 1 集）
    var zhu_init_idx = 0;
    for (var zhu_i = 0; zhu_i < zhu_ep_list.length; zhu_i++) {
      if (Number(zhu_ep_list[zhu_i].zhu_is_free) === 1) { zhu_init_idx = zhu_i; break; }
    }

    // 播放器：封面背景 + 初始集
    zhu_el('zhu_player_bg').src = zhu_drama.zhu_cover || '';
    zhu_el('zhu_player_bg').alt = zhu_drama.zhu_title;
    zhu_ep_group = Math.floor(zhu_init_idx / 15);
    zhu_render_ep_tabs();
    zhu_set_episode(zhu_init_idx);
    zhu_set_play_icon();

    zhu_render_info();
    zhu_render_related();
    zhu_render_actions();
    zhu_save_history();
    // 评论 tab 正在展示时，切剧后同步重新加载
    if (zhu_side_tab === 'comment') zhu_load_side_comments();

    // 切剧入场动画：按切换方向让海报与信息浮层滑入淡入
    var zhu_stage = zhu_el('zhu_player');
    zhu_stage.classList.remove('zhu_feed_anim_down', 'zhu_feed_anim_up');
    void zhu_stage.offsetWidth; // 强制重排，保证下次切换时动画能重新触发
    zhu_stage.classList.add(zhu_feed_dir > 0 ? 'zhu_feed_anim_down' : 'zhu_feed_anim_up');

    zhu_el('zhu_detail_loading').style.display = 'none';
    zhu_el('zhu_detail_body').style.display = 'block';
  }

  /* ==================== 3. 互动栏（收藏 / 评论 / 点赞） ==================== */
  function zhu_render_actions() {
    zhu_el('zhu_fav_num').textContent = zhu_format_count(zhu_drama.zhu_favorite_count);
    zhu_el('zhu_comment_num').textContent = zhu_format_count(zhu_drama.zhu_comment_count);
    zhu_el('zhu_like_num').textContent = zhu_format_count(zhu_drama.zhu_likes);
    // 该剧已在本地点赞记录中 → 初始点亮（切剧需先重置）
    zhu_el('zhu_act_like').classList.remove('zhu_on');
    if (zhu_liked_arr.indexOf(Number(zhu_drama.id)) > -1) {
      zhu_el('zhu_act_like').classList.add('zhu_on');
    }
  }

  // 互动按钮点亮时的弹跳反馈（重新触发动画需先移除类并强制重排）
  function zhu_pop_action(zhu_id) {
    var zhu_btn = zhu_el(zhu_id);
    if (!zhu_btn) return;
    zhu_btn.classList.remove('zhu_pop');
    void zhu_btn.offsetWidth;
    zhu_btn.classList.add('zhu_pop');
    setTimeout(function () { zhu_btn.classList.remove('zhu_pop'); }, 460);
  }

  function zhu_bind_actions() {
    // 收藏：未登录跳登录页；已登录调 toggle 更新数字与高亮态
    zhu_el('zhu_act_fav').addEventListener('click', function () {
      if (!zhu_is_logged_in()) {
        localStorage.setItem('zhu_redirect_after_login', location.href);
        location.href = 'login.html';
        return;
      }
      zhu_fetch('/api/favorite/toggle', {
        method: 'POST',
        body: JSON.stringify({ zhu_drama_id: zhu_drama.id })
      }).then(function (zhu_resp) {
        console.log('[详情] 收藏结果：', zhu_resp);
        if (zhu_resp.code === 0 && zhu_resp.data) {
          zhu_favorited = !!zhu_resp.data.zhu_favorited;
          zhu_el('zhu_fav_num').textContent = zhu_format_count(zhu_resp.data.zhu_favorite_count);
          zhu_el('zhu_act_fav').classList.toggle('zhu_on', zhu_favorited);
          if (zhu_favorited) zhu_pop_action('zhu_act_fav');
          zhu_toast(zhu_resp.msg || (zhu_favorited ? '收藏成功' : '已取消收藏'));
        } else {
          zhu_toast(zhu_resp.msg || '操作失败，请稍后重试');
        }
      });
    });

    // 评论：切到侧栏「评论」tab
    zhu_el('zhu_act_comment').addEventListener('click', function () {
      zhu_switch_side_tab('comment');
    });

    // 点赞：localStorage 键 zhu_likes 记录已点赞剧目 id，防重复
    zhu_el('zhu_act_like').addEventListener('click', function () {
      var zhu_drama_id = Number(zhu_drama.id);
      var zhu_is_liked = zhu_liked_arr.indexOf(zhu_drama_id) > -1;
      // 已点赞 → 取消点赞；未点赞 → 点赞
      zhu_fetch(zhu_is_liked ? '/api/drama/unlike' : '/api/drama/like', {
        method: 'POST',
        body: JSON.stringify({ id: zhu_drama.id })
      }).then(function (zhu_resp) {
        console.log('[推荐] 点赞/取消结果：', zhu_resp);
        if (zhu_resp.code === 0 && zhu_resp.data) {
          zhu_el('zhu_like_num').textContent = zhu_format_count(zhu_resp.data.zhu_likes);
          if (zhu_is_liked) {
            zhu_el('zhu_act_like').classList.remove('zhu_on');
            zhu_liked_arr = zhu_liked_arr.filter(function (zhu_v) { return zhu_v !== zhu_drama_id; });
            zhu_toast('已取消点赞');
          } else {
            zhu_el('zhu_act_like').classList.add('zhu_on');
            zhu_pop_action('zhu_act_like');
            zhu_liked_arr.push(zhu_drama_id);
            zhu_toast('点赞成功');
          }
          localStorage.setItem('zhu_likes', JSON.stringify(zhu_liked_arr));
        } else {
          zhu_toast(zhu_resp.msg || '操作失败，请稍后重试');
        }
      });
    });
  }

  /* ==================== 4. 侧栏评论区 ==================== */
  // 侧栏评论项 HTML：圆形首字头像 + 用户名 + 相对时间 + 内容（本人评论显示「删除」）
  function zhu_render_side_comment_item(zhu_item) {
    var zhu_name = zhu_item.zhu_username || '匿名用户';
    var zhu_can_del = zhu_is_logged_in() && zhu_item.id && zhu_name === (zhu_get_username() || '');
    return '<div class="zhu_side_comment_item">' +
      '<span class="zhu_side_comment_avatar">' + zhu_escape_html(zhu_name.charAt(0).toUpperCase()) + '</span>' +
      '<div class="zhu_side_comment_main">' +
        '<div class="zhu_side_comment_head">' +
          '<span class="zhu_side_comment_user">' + zhu_escape_html(zhu_name) + '</span>' +
          '<span class="zhu_side_comment_time">' + zhu_escape_html(zhu_relative_time(zhu_item.zhu_created_at)) + '</span>' +
          (zhu_can_del ? '<button class="zhu_side_comment_del" type="button" data-zhu-del="' + zhu_item.id + '">删除</button>' : '') +
        '</div>' +
        '<p class="zhu_side_comment_text">' + zhu_escape_html(zhu_item.zhu_content) + '</p>' +
      '</div>' +
    '</div>';
  }

  // 删除自己的评论（侧栏）
  function zhu_delete_side_comment(zhu_id, zhu_btn) {
    if (!zhu_id) return;
    if (!window.confirm('确定删除这条评论吗？')) return;
    zhu_fetch('/api/comment/del', {
      method: 'POST',
      body: JSON.stringify({ id: zhu_id })
    }).then(function (zhu_resp) {
      console.log('[推荐] 删除评论结果：', zhu_resp);
      if (zhu_resp.code !== 0) {
        zhu_toast(zhu_resp.msg || '删除失败，请稍后重试');
        return;
      }
      var zhu_item = zhu_btn.closest('.zhu_side_comment_item');
      if (zhu_item) zhu_item.remove();
      if (!zhu_el('zhu_side_comments').querySelector('.zhu_side_comment_item')) {
        zhu_el('zhu_side_comments').innerHTML = '<div class="zhu_empty">还没有评论，快去详情页抢沙发吧</div>';
      }
      zhu_toast('评论已删除');
    });
  }

  function zhu_bind_side_comment_del() {
    zhu_el('zhu_side_comments').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_side_comment_del');
      if (!zhu_btn) return;
      zhu_delete_side_comment(Number(zhu_btn.getAttribute('data-zhu-del')), zhu_btn);
    });
  }

  // 侧栏评论列表：GET /api/comment/list?drama_id=&page=1&size=20
  function zhu_load_side_comments() {
    var zhu_box = zhu_el('zhu_side_comments');
    zhu_box.innerHTML = '<div class="zhu_loading">正在加载评论…</div>';
    zhu_comment_loaded_id = Number(zhu_drama.id);
    zhu_fetch('/api/comment/list?drama_id=' + zhu_drama.id + '&page=1&size=20').then(function (zhu_resp) {
      console.log('[推荐] 侧栏评论数据：', zhu_resp);
      if (zhu_comment_loaded_id !== Number(zhu_drama.id)) return; // 已切换剧目，丢弃过期响应
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_box.innerHTML = '<div class="zhu_empty">评论加载失败，请稍后重试</div>';
        return;
      }
      if (!zhu_resp.data.list.length) {
        zhu_box.innerHTML = '<div class="zhu_empty">还没有评论，快去详情页抢沙发吧</div>';
        return;
      }
      var zhu_html = '';
      zhu_resp.data.list.forEach(function (zhu_item) {
        zhu_html += zhu_render_side_comment_item(zhu_item);
      });
      zhu_box.innerHTML = zhu_html;
    });
  }

  // 侧栏 tab 切换：视频 / 评论
  function zhu_switch_side_tab(zhu_tab) {
    zhu_side_tab = zhu_tab;
    zhu_el('zhu_tab_video').classList.toggle('zhu_active', zhu_tab === 'video');
    zhu_el('zhu_tab_comment').classList.toggle('zhu_active', zhu_tab === 'comment');
    zhu_el('zhu_side_video').style.display = zhu_tab === 'video' ? 'block' : 'none';
    zhu_el('zhu_side_comments').classList.toggle('zhu_show', zhu_tab === 'comment');
    if (zhu_tab === 'comment') zhu_load_side_comments();
  }

  /* ==================== 5. 观看历史（localStorage 键 zhu_watch_history） ==================== */
  function zhu_save_history() {
    var zhu_history = [];
    try {
      zhu_history = JSON.parse(localStorage.getItem('zhu_watch_history') || '[]');
      if (!Array.isArray(zhu_history)) zhu_history = [];
    } catch (e) { zhu_history = []; }
    // 按 id 去重（移除旧记录），新的在前，最多 20 条
    zhu_history = zhu_history.filter(function (zhu_it) {
      return zhu_it && Number(zhu_it.id) !== Number(zhu_drama.id);
    });
    zhu_history.unshift({
      id: zhu_drama.id,
      zhu_title: zhu_drama.zhu_title,
      zhu_cover: zhu_drama.zhu_cover,
      zhu_view_at: Date.now()
    });
    try {
      localStorage.setItem('zhu_watch_history', JSON.stringify(zhu_history.slice(0, 20)));
    } catch (e) { console.error('[详情] 观看历史写入失败：', e); }
  }

  /* ==================== 6. 启动（推荐流） ==================== */
  // 加载当前推荐位的剧目详情（推荐流仅存 id，详情单独拉取）
  function zhu_load_feed_drama() {
    var zhu_pid = zhu_feed_ids[zhu_feed_index];
    if (!zhu_pid) { zhu_show_empty(); return; }
    zhu_fetch('/api/drama/detail?id=' + zhu_pid).then(function (zhu_resp) {
      console.log('[推荐] 详情数据（id=' + zhu_pid + '）：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.id) {
        zhu_toast('该剧加载失败，已跳到下一条');
        zhu_switch_feed(1);
        return;
      }
      zhu_drama = zhu_resp.data;
      zhu_render_all();
    });
  }

  // 上一条 / 下一条（循环）
  function zhu_switch_feed(zhu_step) {
    if (!zhu_feed_ids.length) return;
    zhu_feed_dir = zhu_step > 0 ? 1 : -1;
    zhu_feed_index = (zhu_feed_index + zhu_step + zhu_feed_ids.length) % zhu_feed_ids.length;
    zhu_load_feed_drama();
  }

  function zhu_bind_feed_nav() {
    zhu_el('zhu_feed_prev').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_switch_feed(-1);
    });
    zhu_el('zhu_feed_next').addEventListener('click', function (zhu_e) {
      zhu_e.stopPropagation();
      zhu_switch_feed(1);
    });
  }

  // 鼠标滚轮切换：在舞台上滚动向下=下一条、向上=上一条（650ms 节流）
  var zhu_wheel_lock = false;
  function zhu_bind_feed_wheel() {
    var zhu_stage = zhu_el('zhu_player');
    if (!zhu_stage) return;
    zhu_stage.addEventListener('wheel', function (zhu_e) {
      if (!zhu_feed_ids.length || Math.abs(zhu_e.deltaY) < 6) return;
      zhu_e.preventDefault();
      if (zhu_wheel_lock) return;
      zhu_wheel_lock = true;
      zhu_switch_feed(zhu_e.deltaY > 0 ? 1 : -1);
      setTimeout(function () { zhu_wheel_lock = false; }, 650);
    }, { passive: false });
  }

  function zhu_boot() {
    zhu_el('zhu_detail_loading').textContent = '正在加载推荐内容…';
    zhu_fetch('/api/drama/rank?type=hot&size=10').then(function (zhu_resp) {
      console.log('[推荐] 推荐流数据：', zhu_resp);
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list || !zhu_resp.data.list.length) {
        zhu_show_empty();
        return;
      }
      zhu_feed_ids = zhu_resp.data.list.map(function (zhu_item) { return Number(zhu_item.id); });
      // 支持 ?id= 从指定剧目开始（详情页/榜单跳入）
      var zhu_param = Number(new URLSearchParams(location.search).get('id'));
      var zhu_pos = zhu_feed_ids.indexOf(zhu_param);
      zhu_feed_index = zhu_pos > -1 ? zhu_pos : 0;
      zhu_load_feed_drama();
    });
  }

  // 侧栏「视频 | 评论」tab + 关闭 + 查看更多
  function zhu_bind_detail_tabs() {
    zhu_el('zhu_tab_video').addEventListener('click', function () { zhu_switch_side_tab('video'); });
    zhu_el('zhu_tab_comment').addEventListener('click', function () { zhu_switch_side_tab('comment'); });
    // 舞台「查看更多 · 全N集」：切回视频 tab 并定位选集区
    var zhu_stage_more = zhu_el('zhu_stage_more');
    if (zhu_stage_more) {
      zhu_stage_more.addEventListener('click', function (zhu_e) {
        zhu_e.stopPropagation();
        zhu_switch_side_tab('video');
        zhu_el('zhu_ep_grid').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    // 关闭按钮：返回上一页（无历史则回首页）
    zhu_el('zhu_detail_close').addEventListener('click', function () {
      if (history.length > 1) { history.back(); } else { location.href = 'index.html'; }
    });
  }

  // 静态 DOM 事件绑定（元素均为 HTML 静态结构）
  zhu_bind_player();
  zhu_bind_desc_toggle();
  zhu_bind_episodes();
  zhu_bind_actions();
  zhu_bind_feed_nav();
  zhu_bind_feed_wheel();
  zhu_bind_detail_tabs();
  zhu_bind_side_comment_del();

  // 公共层：页头（当前页 推荐）、页脚、返回顶部
  zhu_render_header('recommend');
  zhu_render_footer();
  zhu_init_backtop();

  zhu_boot();
})();
