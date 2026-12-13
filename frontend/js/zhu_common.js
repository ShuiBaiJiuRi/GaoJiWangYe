/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  全站公共 JS（每个页面引入，需在 zhu_common.js 之前引入 zhu_main.js 可选）：
  接口请求包装 / 登录态工具 / 页头页脚渲染 / 退出登录 / 全局提示 /
  播放量格式化 / 返回顶部 / 剧目卡片渲染（首页、列表、搜索、榜单复用）
  约定：页面需提供 <div id="zhu_header"></div>、<div id="zhu_footer"></div>
  与 <button class="zhu_backtop"></button>（返回顶部按钮）
*/

/* ==================== 1. 接口请求包装 ==================== */
/*
  zhu_fetch(路径, fetch配置)：
  - 自动携带 localStorage 的 zhu_token（Authorization: Bearer xxx）
  - POST 默认补充 Content-Type: application/json
  - 解析 JSON 后 console.log 输出到浏览器控制台
  - code===401 时记录回跳地址并跳转登录页
  - 请求异常 console.error，并返回统一错误结构，保证调用方不中断
*/
function zhu_fetch(zhu_path, zhu_options) {
  zhu_options = zhu_options || {};
  zhu_options.headers = zhu_options.headers || {};
  // 自动附加登录令牌
  var zhu_token = localStorage.getItem('zhu_token');
  if (zhu_token) {
    zhu_options.headers.Authorization = 'Bearer ' + zhu_token;
  }
  // POST 默认 JSON 请求头
  if ((zhu_options.method || 'GET').toUpperCase() === 'POST' && !zhu_options.headers['Content-Type']) {
    zhu_options.headers['Content-Type'] = 'application/json';
  }
  return fetch(zhu_path, zhu_options)
    .then(function (zhu_res) { return zhu_res.json(); })
    .then(function (zhu_data) {
      console.log('[接口]', zhu_path, zhu_data);
      // 未登录或登录过期：记录当前页，跳登录页（登录页本身不跳，避免死循环）
      if (zhu_data && zhu_data.code === 401 && location.href.indexOf('login.html') === -1) {
        localStorage.setItem('zhu_redirect_after_login', location.href);
        location.href = 'login.html';
      }
      return zhu_data;
    })
    .catch(function (zhu_err) {
      console.error('[接口] 请求异常：', zhu_path, zhu_err);
      return { code: -1, msg: '网络请求失败，请稍后重试', data: null };
    });
}

/* ==================== 2. 登录态工具（localStorage 键：zhu_token / zhu_username） ==================== */
function zhu_get_token() {
  return localStorage.getItem('zhu_token') || '';
}

function zhu_is_logged_in() {
  return !!localStorage.getItem('zhu_token');
}

function zhu_get_username() {
  return localStorage.getItem('zhu_username') || '';
}

/* ==================== 3. 页头渲染（渲染到 #zhu_header） ==================== */
/*
  zhu_render_header(当前页标识)：zhu_active 传 'index' / 'list' / 'rank' / 'aifind'
  结构：Logo + 导航 + 搜索框 + 用户区（未登录：登录/注册；已登录：用户名 + 个人中心 + 退出）
*/
function zhu_render_header(zhu_active) {
  var zhu_el = document.getElementById('zhu_header');
  if (!zhu_el) return;

  // 导航配置（照搬参考站导航结构：推荐/首页/分类/社区/榜单/AI找剧/下载，当前页白色加粗）
  // zhu_drop：悬停展开的二级下拉菜单
  var zhu_nav_items = [
    { zhu_key: 'recommend', zhu_name: '推荐', zhu_href: 'recommend.html' },
    { zhu_key: 'index', zhu_name: '首页', zhu_href: 'index.html' },
    { zhu_key: 'list', zhu_name: '分类', zhu_href: 'list.html', zhu_drop: [
      { zhu_name: '真人剧', zhu_href: 'list.html?drama_type=real&type_index=0' },
      { zhu_name: '漫剧', zhu_href: 'list.html?drama_type=comic&type_index=1' },
      { zhu_name: 'AI剧', zhu_href: 'list.html?drama_type=ai&type_index=2' },
      { zhu_name: '漫画', zhu_href: 'list.html?drama_type=comic&type_index=3' }
    ] },
    { zhu_key: 'community', zhu_name: '社区', zhu_href: 'community.html' },
    { zhu_key: 'rank', zhu_name: '榜单', zhu_href: 'rank.html', zhu_drop: [
      { zhu_name: '全部', zhu_href: 'rank.html' },
      { zhu_name: '漫剧', zhu_href: 'rank.html?drama_type=comic' },
      { zhu_name: '真人剧', zhu_href: 'rank.html?drama_type=real' },
      { zhu_name: 'AI剧', zhu_href: 'rank.html?drama_type=ai' }
    ] },
    { zhu_key: 'aifind', zhu_name: 'AI找剧', zhu_href: 'aifind.html' },
    { zhu_key: 'download', zhu_name: '下载', zhu_href: 'javascript:;', zhu_coming: true }
  ];
  var zhu_nav_html = '';
  zhu_nav_items.forEach(function (zhu_item) {
    var zhu_link_html = '<a href="' + zhu_item.zhu_href + '"' +
      (zhu_item.zhu_blank ? ' target="_blank" rel="noopener"' : '') +
      (zhu_item.zhu_coming ? ' data-zhu-coming="1"' : '') +
      (zhu_active === zhu_item.zhu_key ? ' class="zhu_active"' : '') + '>' +
      zhu_item.zhu_name + '</a>';
    if (!zhu_item.zhu_drop) {
      zhu_nav_html += zhu_link_html;
      return;
    }
    // 带下拉：悬停导航项展开深色面板（分类 → 四种剧类型；榜单 → 榜单类型）
    var zhu_drop_html = '';
    zhu_item.zhu_drop.forEach(function (zhu_sub) {
      zhu_drop_html += '<a href="' + zhu_sub.zhu_href + '">' + zhu_sub.zhu_name + '</a>';
    });
    zhu_nav_html += '<div class="zhu_nav_item">' + zhu_link_html +
      '<div class="zhu_nav_drop">' + zhu_drop_html + '</div></div>';
  });

  // 用户区：照搬参考站纯文字「登录 注册」；已登录为用户名 + 个人中心 + 退出
  var zhu_user_html = '';
  if (zhu_is_logged_in()) {
    zhu_user_html =
      '<span class="zhu_header_username" title="' + zhu_get_username() + '">' + zhu_get_username() + '</span>' +
      '<a class="zhu_header_link" href="profile.html">个人中心</a>' +
      '<a class="zhu_header_link" href="javascript:;" id="zhu_logout_btn">退出</a>';
  } else {
    zhu_user_html =
      '<a class="zhu_header_link" href="login.html">登录</a>' +
      '<a class="zhu_header_link" href="register.html">注册</a>';
  }

  zhu_el.className = 'zhu_header';
  zhu_el.innerHTML =
    '<div class="zhu_container zhu_header_inner">' +
      '<a class="zhu_logo" href="index.html">' +
        '<img src="fonts/icon-zhu-logo.svg" alt="青苹果短剧"><span>青苹果短剧</span>' +
      '</a>' +
      '<nav class="zhu_nav">' + zhu_nav_html + '</nav>' +
      '<div class="zhu_search_box">' +
        '<input id="zhu_header_kw" type="text" placeholder="请输入" autocomplete="off">' +
        '<button id="zhu_header_search_btn" title="搜索"><i class="zhu_icon zhu_icon_search"></i></button>' +
      '</div>' +
      '<div class="zhu_header_user">' + zhu_user_html + '</div>' +
    '</div>';

  // 搜索：点击按钮或回车 → search.html?kw=xxx
  function zhu_do_header_search() {
    var zhu_kw = document.getElementById('zhu_header_kw').value.trim();
    if (!zhu_kw) {
      zhu_toast('请输入搜索关键词');
      return;
    }
    location.href = 'search.html?kw=' + encodeURIComponent(zhu_kw);
  }
  document.getElementById('zhu_header_search_btn').addEventListener('click', zhu_do_header_search);
  document.getElementById('zhu_header_kw').addEventListener('keydown', function (zhu_e) {
    if (zhu_e.key === 'Enter') zhu_do_header_search();
  });

  // 退出登录按钮
  var zhu_logout_btn = document.getElementById('zhu_logout_btn');
  if (zhu_logout_btn) zhu_logout_btn.addEventListener('click', zhu_logout);

  // 导航“下载”：不跳转，弹出“敬请期待”提示框
  var zhu_coming_links = zhu_el.querySelectorAll('[data-zhu-coming]');
  for (var zhu_i = 0; zhu_i < zhu_coming_links.length; zhu_i++) {
    zhu_coming_links[zhu_i].addEventListener('click', function (zhu_e) {
      zhu_e.preventDefault();
      zhu_show_coming_soon();
    });
  }
}

/* 下载功能占位弹窗：显示“敬请期待”，支持关闭按钮、遮罩点击与 Esc 关闭 */
function zhu_show_coming_soon() {
  if (document.querySelector('.zhu_soon_mask')) return;

  var zhu_mask = document.createElement('div');
  zhu_mask.className = 'zhu_soon_mask';
  zhu_mask.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;';
  zhu_mask.innerHTML =
    '<div role="dialog" aria-modal="true" aria-label="敬请期待" style="position:relative;width:340px;max-width:calc(100vw - 40px);padding:30px 24px 22px;border-radius:14px;background:#171a19;border:1px solid rgba(255,255,255,.12);box-shadow:0 20px 60px rgba(0,0,0,.55);text-align:center;">' +
      '<button type="button" class="zhu_soon_close" aria-label="关闭" style="position:absolute;top:8px;right:12px;border:0;background:none;color:#8b9196;font-size:24px;line-height:1;cursor:pointer;">×</button>' +
      '<div style="font-size:19px;font-weight:700;color:#fff;margin-bottom:10px;">敬请期待</div>' +
      '<p style="margin:0 0 20px;font-size:13.5px;line-height:1.7;color:#9aa0a6;">下载功能正在开发中，敬请期待</p>' +
      '<button type="button" class="zhu_soon_ok" style="min-width:104px;height:36px;border:0;border-radius:18px;background:#22c55e;color:#08130b;font-size:14px;font-weight:600;cursor:pointer;">知道了</button>' +
    '</div>';

  function zhu_close_soon() {
    if (zhu_mask.parentNode) zhu_mask.parentNode.removeChild(zhu_mask);
    document.removeEventListener('keydown', zhu_on_keydown);
    document.body.style.overflow = '';
  }
  function zhu_on_keydown(zhu_e) {
    if (zhu_e.key === 'Escape') zhu_close_soon();
  }

  zhu_mask.addEventListener('click', function (zhu_e) {
    if (zhu_e.target === zhu_mask) zhu_close_soon();
  });
  zhu_mask.querySelector('.zhu_soon_close').addEventListener('click', zhu_close_soon);
  zhu_mask.querySelector('.zhu_soon_ok').addEventListener('click', zhu_close_soon);
  document.addEventListener('keydown', zhu_on_keydown);

  document.body.appendChild(zhu_mask);
  document.body.style.overflow = 'hidden';
  zhu_mask.querySelector('.zhu_soon_ok').focus();
}

/* ==================== 4. 页脚渲染（渲染到 #zhu_footer） ==================== */
function zhu_render_footer() {
  var zhu_el = document.getElementById('zhu_footer');
  if (!zhu_el) return;
  zhu_el.className = 'zhu_footer';
  zhu_el.innerHTML =
    '<div class="zhu_container zhu_footer_inner">' +
      '<div class="zhu_footer_brand">' +
        '<div class="zhu_logo"><img src="fonts/icon-zhu-logo.svg" alt="青苹果短剧"><span>青苹果短剧</span></div>' +
        '<p>海量短剧免费看，连载完结一网打尽，绿色清爽的追剧体验。</p>' +
      '</div>' +
      '<div class="zhu_footer_links">' +
        '<h3>快捷链接</h3>' +
        '<a href="admin.html">后台管理</a>' +
        '<a href="database.html">数据库测试</a>' +
        '<a href="https://github.com/ShuiBaiJiuRi/zhuboxu206" target="_blank" rel="noopener">GitHub 仓库</a>' +
      '</div>' +
    '</div>' +
    '<div class="zhu_container zhu_footer_copy">© 2026 zhuboxu 24001010206 · 青苹果短剧 - 高级网页设计大作业</div>';
}

/* ==================== 5. 退出登录 ==================== */
function zhu_logout() {
  localStorage.removeItem('zhu_token');
  localStorage.removeItem('zhu_username');
  zhu_toast('已退出');
  setTimeout(function () {
    location.href = 'index.html';
  }, 1000);
}

/* ==================== 6. 全局提示（toast，2 秒后移除） ==================== */
function zhu_toast(zhu_msg) {
  // 同一时间只保留一个 toast，避免堆叠
  var zhu_old = document.querySelector('.zhu_toast');
  if (zhu_old) zhu_old.remove();

  var zhu_el = document.createElement('div');
  zhu_el.className = 'zhu_toast';
  zhu_el.textContent = zhu_msg;
  document.body.appendChild(zhu_el);

  // 2 秒后播放退出动画并移除
  setTimeout(function () {
    zhu_el.classList.add('zhu_toast_hide');
    setTimeout(function () {
      if (zhu_el.parentNode) zhu_el.parentNode.removeChild(zhu_el);
    }, 320);
  }, 2000);
}

/* ==================== 7. 播放量格式化（≥1万 → x.x万，去尾 0） ==================== */
function zhu_format_count(zhu_n) {
  zhu_n = Number(zhu_n) || 0;
  if (zhu_n >= 10000) {
    var zhu_w = (zhu_n / 10000).toFixed(1).replace(/\.0$/, '');
    return zhu_w + '万';
  }
  return String(zhu_n);
}

/* ==================== 8. 返回顶部（滚动超过 400px 显示） ==================== */
function zhu_init_backtop() {
  var zhu_btn = document.querySelector('.zhu_backtop');
  if (!zhu_btn) return;

  function zhu_toggle() {
    if (window.pageYOffset > 400) {
      zhu_btn.classList.add('zhu_show');
    } else {
      zhu_btn.classList.remove('zhu_show');
    }
  }
  window.addEventListener('scroll', zhu_toggle);
  zhu_toggle(); // 初始位置同步一次

  zhu_btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ==================== 9. 剧目卡片渲染（返回 HTML 字符串，多页复用） ==================== */
/*
  zhu_render_drama_card(剧目对象)：
  封面（3:4）+ 连载/完结角标 + 播放量（zhu_icon_eye）+
  标题 + 标签 chips（最多 3 个）+「查看更多 · 全 N 集」（zhu_icon_play）→ detail.html?id=
*/
function zhu_render_drama_card(zhu_item) {
  // 照搬参考站卡片：竖版海报 + 右下「全 N 集」白字 + 标题 18px + 灰色标签行
  var zhu_tags = (zhu_item.zhu_tags || '')
    .split(',')
    .filter(function (zhu_t) { return zhu_t.trim() !== ''; })
    .slice(0, 3);
  var zhu_tag_text = '';
  zhu_tags.forEach(function (zhu_t, zhu_i) {
    zhu_tag_text += (zhu_i > 0 ? ' ' : '') + zhu_t.trim();
  });

  return '<a class="zhu_card" href="detail.html?id=' + zhu_item.id + '">' +
    '<div class="zhu_card_cover">' +
      '<img src="' + (zhu_item.zhu_cover || '') + '" alt="' + zhu_item.zhu_title + '" loading="lazy">' +
      '<span class="zhu_badge_count">全 ' + (zhu_item.zhu_episode_count || 0) + ' 集</span>' +
    '</div>' +
    '<div class="zhu_card_body">' +
      '<h3 class="zhu_card_title">' + zhu_item.zhu_title + '</h3>' +
      '<div class="zhu_card_tags">' + zhu_tag_text + '</div>' +
    '</div>' +
  '</a>';
}
