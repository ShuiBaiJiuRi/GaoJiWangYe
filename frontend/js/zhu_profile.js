/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  个人中心页逻辑（profile.html）：
  - 未登录（!zhu_is_logged_in()）直接跳 login.html；接口返回 401 由 zhu_fetch 统一跳登录
  - 顶部用户卡：GET /api/user/profile → 圆形首字头像 / 用户名 / 管理员徽章 / 邮箱 / 注册时间 / 收藏数
  - tab「我的收藏」：GET /api/favorite/list → zhu_render_drama_card 渲染 4 列网格（空态提示）
  - tab「观看历史」：读 localStorage 键 zhu_watch_history（数组 [{id,zhu_title,zhu_cover,zhu_view_at}]），
    渲染封面 + 标题 + 观看时间（格式化），点击跳 detail.html?id=；「清空历史」按钮删除该键
  - tab「账号信息」：邮箱 / 注册时间 / 管理员标识 + 退出登录（调公共 zhu_logout）
  - 接口数据均 console.log / console.error 输出到浏览器控制台
*/
(function () {
  /* ==================== 0. 未登录直接跳登录页 ==================== */
  if (!zhu_is_logged_in()) {
    location.href = 'login.html';
    return;
  }

  zhu_render_header('profile');
  zhu_render_footer();
  zhu_init_backtop();

  /* ==================== 1. DOM 引用 ==================== */
  var zhu_history_key = 'zhu_watch_history'; // 观看历史 localStorage 键（由详情页写入）
  var zhu_profile_data = null;
  var zhu_fav_loaded = false;

  var zhu_user_el = document.getElementById('zhu_profile_user');
  var zhu_tabs_el = document.getElementById('zhu_profile_tabs');
  var zhu_panel_fav = document.getElementById('zhu_panel_fav');
  var zhu_panel_history = document.getElementById('zhu_panel_history');
  var zhu_panel_account = document.getElementById('zhu_panel_account');
  var zhu_fav_area = document.getElementById('zhu_fav_area');
  var zhu_history_list_el = document.getElementById('zhu_history_list');
  var zhu_clear_history_btn = document.getElementById('zhu_clear_history_btn');
  var zhu_account_list_el = document.getElementById('zhu_account_list');
  var zhu_logout_btn = document.getElementById('zhu_profile_logout_btn');

  /* ==================== 2. 工具：HTML 转义（防止内容注入破坏结构） ==================== */
  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* 时间格式化：支持时间戳 / ISO 字符串 / "YYYY-MM-DD HH:mm:ss"，输出 "YYYY-MM-DD HH:mm" */
  function zhu_format_time(zhu_val) {
    var zhu_date = null;
    if (typeof zhu_val === 'number') {
      zhu_date = new Date(zhu_val);
    } else if (typeof zhu_val === 'string' && zhu_val) {
      zhu_date = new Date(zhu_val.indexOf('T') > -1 ? zhu_val : zhu_val.replace(' ', 'T'));
    }
    if (!zhu_date || isNaN(zhu_date.getTime())) return String(zhu_val == null ? '' : zhu_val);
    function zhu_pad(zhu_n) { return (zhu_n < 10 ? '0' : '') + zhu_n; }
    return zhu_date.getFullYear() + '-' + zhu_pad(zhu_date.getMonth() + 1) + '-' + zhu_pad(zhu_date.getDate()) +
      ' ' + zhu_pad(zhu_date.getHours()) + ':' + zhu_pad(zhu_date.getMinutes());
  }

  /* ==================== 3. tab 切换（收藏懒加载 / 历史每次重渲染） ==================== */
  function zhu_switch_tab(zhu_key) {
    var zhu_btns = zhu_tabs_el.querySelectorAll('.zhu_tab');
    for (var i = 0; i < zhu_btns.length; i++) {
      zhu_btns[i].classList.toggle('zhu_active', zhu_btns[i].getAttribute('data-zhu-tab') === zhu_key);
    }
    zhu_panel_fav.style.display = zhu_key === 'fav' ? '' : 'none';
    zhu_panel_history.style.display = zhu_key === 'history' ? '' : 'none';
    zhu_panel_account.style.display = zhu_key === 'account' ? '' : 'none';

    if (zhu_key === 'fav' && !zhu_fav_loaded) zhu_load_favorites(); // 收藏只拉一次
    if (zhu_key === 'history') zhu_render_history();                  // 历史每次重读 localStorage
  }

  zhu_tabs_el.addEventListener('click', function (zhu_e) {
    var zhu_btn = zhu_e.target.closest('.zhu_tab');
    if (zhu_btn) zhu_switch_tab(zhu_btn.getAttribute('data-zhu-tab'));
  });

  /* ==================== 4. 顶部用户卡（GET /api/user/profile 数据） ==================== */
  function zhu_render_user_card(zhu_d) {
    var zhu_avatar_char = (zhu_d.zhu_username || '?').charAt(0).toUpperCase(); // 圆形首字头像
    var zhu_is_admin = Number(zhu_d.zhu_is_admin) === 1;
    zhu_user_el.innerHTML =
      '<div class="zhu_profile_avatar">' + zhu_escape_html(zhu_avatar_char) + '</div>' +
      '<div class="zhu_profile_meta">' +
        '<div class="zhu_profile_name_row">' +
          '<span class="zhu_profile_name">' + zhu_escape_html(zhu_d.zhu_username || '-') + '</span>' +
          (zhu_is_admin ? '<span class="zhu_admin_badge">管理员</span>' : '') +
        '</div>' +
        '<p class="zhu_profile_line">邮箱：' + zhu_escape_html(zhu_d.zhu_email || '未填写') + '</p>' +
        '<p class="zhu_profile_line">注册时间：' + zhu_escape_html(zhu_d.zhu_created_at || '-') + '</p>' +
        '<p class="zhu_profile_line">收藏剧目：<b>' + (zhu_d.zhu_favorite_count || 0) + '</b> 部</p>' +
      '</div>';
  }

  /* ==================== 5. tab「账号信息」+ 退出登录 ==================== */
  function zhu_render_account() {
    if (!zhu_profile_data) return;
    var zhu_is_admin = Number(zhu_profile_data.zhu_is_admin) === 1;

    function zhu_row(zhu_label, zhu_val_html) {
      return '<div class="zhu_account_row">' +
        '<span class="zhu_account_label">' + zhu_label + '</span>' +
        '<span class="zhu_account_val">' + zhu_val_html + '</span>' +
      '</div>';
    }

    zhu_account_list_el.innerHTML =
      zhu_row('用户名', zhu_escape_html(zhu_profile_data.zhu_username || '-')) +
      zhu_row('邮箱', zhu_escape_html(zhu_profile_data.zhu_email || '未填写')) +
      zhu_row('注册时间', zhu_escape_html(zhu_profile_data.zhu_created_at || '-')) +
      zhu_row('身份', zhu_is_admin
        ? '<span class="zhu_account_admin">管理员</span>'
        : '普通用户');
  }

  zhu_logout_btn.addEventListener('click', function () {
    zhu_logout(); // 公共退出：清 zhu_token / zhu_username，toast 后跳 index.html
  });

  /* ==================== 6. tab「我的收藏」（GET /api/favorite/list） ==================== */
  function zhu_load_favorites() {
    zhu_fav_loaded = true;
    zhu_fav_area.innerHTML = '<div class="zhu_loading">正在加载收藏…</div>';

    zhu_fetch('/api/favorite/list').then(function (zhu_res) {
      if (zhu_res && zhu_res.code === 0 && zhu_res.data) {
        console.log('[个人中心] 收藏列表：', zhu_res.data);
        var zhu_list = zhu_res.data.list || [];
        if (zhu_list.length) {
          // 复用公共剧目卡片渲染（封面/角标/播放量/标题/标签/查看更多 → detail.html?id=）
          zhu_fav_area.innerHTML = '<div class="zhu_grid_4">' +
            zhu_list.map(zhu_render_drama_card).join('') + '</div>';
        } else {
          zhu_fav_area.innerHTML =
            '<div class="zhu_empty"><i class="zhu_icon zhu_icon_heart"></i>还没有收藏的剧目，去首页发现好剧吧</div>';
        }
        // 用实际列表长度同步用户卡上的收藏数
        if (zhu_profile_data) {
          zhu_profile_data.zhu_favorite_count = zhu_list.length;
          zhu_render_user_card(zhu_profile_data);
        }
      } else {
        // code 401 时 zhu_fetch 已自动跳转登录页
        console.error('[个人中心] 获取收藏失败：', zhu_res);
        zhu_fav_area.innerHTML = '<div class="zhu_empty"><i class="zhu_icon zhu_icon_heart"></i>' +
          zhu_escape_html((zhu_res && zhu_res.msg) || '收藏加载失败') + '</div>';
      }
    });
  }

  /* ==================== 7. tab「观看历史」（localStorage 键 zhu_watch_history） ==================== */
  function zhu_load_history() {
    try {
      var zhu_arr = JSON.parse(localStorage.getItem(zhu_history_key) || '[]');
      return Array.isArray(zhu_arr) ? zhu_arr : [];
    } catch (zhu_err) {
      console.error('[个人中心] 观看历史解析失败：', zhu_err);
      return [];
    }
  }

  function zhu_render_history() {
    var zhu_list = zhu_load_history();
    if (!zhu_list.length) {
      zhu_clear_history_btn.style.display = 'none'; // 无历史时隐藏清空按钮
      zhu_history_list_el.innerHTML =
        '<div class="zhu_empty"><i class="zhu_icon zhu_icon_play"></i>暂无观看历史，去首页开启追剧之旅吧</div>';
      return;
    }
    zhu_clear_history_btn.style.display = '';
    zhu_history_list_el.innerHTML = zhu_list.map(function (zhu_item) {
      return '<a class="zhu_history_item" href="detail.html?id=' + (zhu_item.id || 0) + '">' +
        '<img class="zhu_history_cover" src="' + zhu_escape_html(zhu_item.zhu_cover || '') +
          '" alt="' + zhu_escape_html(zhu_item.zhu_title || '') + '" loading="lazy">' +
        '<div class="zhu_history_info">' +
          '<span class="zhu_history_title">' + zhu_escape_html(zhu_item.zhu_title || '未命名剧目') + '</span>' +
          '<span class="zhu_history_time"><i class="zhu_icon zhu_icon_eye"></i>' +
            zhu_escape_html(zhu_format_time(zhu_item.zhu_view_at)) + ' 观看</span>' +
        '</div>' +
      '</a>';
    }).join('');
  }

  // 清空历史：删除 localStorage 键 zhu_watch_history 并重渲染
  zhu_clear_history_btn.addEventListener('click', function () {
    localStorage.removeItem(zhu_history_key);
    console.log('[个人中心] 已清空观看历史（localStorage 键 zhu_watch_history）');
    zhu_toast('已清空观看历史');
    zhu_render_history();
  });

  /* ==================== 8. 拉取个人信息（GET /api/user/profile，Bearer 由 zhu_fetch 携带） ==================== */
  zhu_fetch('/api/user/profile').then(function (zhu_res) {
    if (zhu_res && zhu_res.code === 0 && zhu_res.data) {
      console.log('[个人中心] 个人信息：', zhu_res.data);
      zhu_profile_data = zhu_res.data;
      zhu_render_user_card(zhu_res.data);
      zhu_render_account();
    } else {
      // code 401 时 zhu_fetch 已记录回跳地址并跳转登录页
      console.error('[个人中心] 获取个人信息失败：', zhu_res);
      zhu_user_el.innerHTML = '<div class="zhu_profile_loading">个人信息加载失败：' +
        zhu_escape_html((zhu_res && zhu_res.msg) || '请稍后重试') + '</div>';
    }
  });

  /* ==================== 9. 默认打开「我的收藏」tab ==================== */
  zhu_switch_tab('fav');
})();
