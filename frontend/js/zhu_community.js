/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  社区页逻辑：
  1. 发布框：已登录渲染「剧目下拉 + 输入框 + 发布」（剧目来自 /api/drama/list?size=50），
     未登录渲染「登录后参与讨论」提示
  2. 发布：校验剧目与内容（1-500 字）→ POST /api/comment/add → 清空并刷新动态
  3. 最新动态：GET /api/comment/latest?limit=12 → 两列卡片（首字头像/用户名/相对时间/剧名/内容），
     点击卡片进入对应剧集详情页
*/
(function () {
  var zhu_dramas = [];  // 剧目下拉数据

  function zhu_el(zhu_id) { return document.getElementById(zhu_id); }

  // HTML 转义（用户输入内容插 HTML 前统一转义）
  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s).replace(/[&<>"']/g, function (zhu_c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[zhu_c];
    });
  }

  function zhu_pad2(zhu_n) { return (zhu_n < 10 ? '0' : '') + zhu_n; }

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

  /* ==================== 1. 发布框 ==================== */
  function zhu_render_compose() {
    var zhu_box = zhu_el('zhu_comm_compose');
    if (!zhu_is_logged_in()) {
      zhu_box.innerHTML =
        '<div class="zhu_comm_login_tip"><i class="zhu_icon zhu_icon_login"></i>' +
        '<a href="login.html">登录后参与讨论</a></div>';
      return;
    }
    var zhu_options = '<option value="">选择要讨论的短剧…</option>';
    zhu_dramas.forEach(function (zhu_d) {
      zhu_options += '<option value="' + zhu_d.id + '">' + zhu_escape_html(zhu_d.zhu_title) + '</option>';
    });
    zhu_box.innerHTML =
      '<div class="zhu_comm_compose_row">' +
        '<select class="zhu_comm_select" id="zhu_comm_drama">' + zhu_options + '</select>' +
        '<button class="zhu_btn zhu_btn_sm" id="zhu_comm_submit" type="button">发布动态</button>' +
      '</div>' +
      '<textarea class="zhu_comm_textarea" id="zhu_comm_textarea" maxlength="500" ' +
        'placeholder="聊聊这部剧的看点、结局或者名场面…"></textarea>' +
      '<div class="zhu_comm_compose_foot">' +
        '<span class="zhu_comm_limit" id="zhu_comm_limit">0/500</span>' +
      '</div>';

    var zhu_ta = zhu_el('zhu_comm_textarea');
    zhu_ta.addEventListener('input', function () {
      zhu_el('zhu_comm_limit').textContent = zhu_ta.value.length + '/500';
    });
    zhu_el('zhu_comm_submit').addEventListener('click', zhu_submit);

    // URL ?drama_id= 预选剧目（从详情页跳入时）
    var zhu_pid = Number(new URLSearchParams(location.search).get('drama_id')) || 0;
    if (zhu_pid > 0) zhu_el('zhu_comm_drama').value = String(zhu_pid);
  }

  function zhu_submit() {
    var zhu_drama_id = Number(zhu_el('zhu_comm_drama').value) || 0;
    var zhu_ta = zhu_el('zhu_comm_textarea');
    var zhu_content = (zhu_ta.value || '').trim();
    if (!zhu_drama_id) { zhu_toast('请先选择要讨论的短剧'); return; }
    if (!zhu_content) { zhu_toast('动态内容不能为空'); return; }
    if (zhu_content.length > 500) { zhu_toast('动态内容最多 500 字'); return; }

    zhu_fetch('/api/comment/add', {
      method: 'POST',
      body: JSON.stringify({ zhu_drama_id: zhu_drama_id, zhu_content: zhu_content })
    }).then(function (zhu_resp) {
      console.log('[社区] 发布结果：', zhu_resp);
      if (zhu_resp.code !== 0) {
        zhu_toast(zhu_resp.msg || '发布失败，请稍后重试');
        return;
      }
      // 本地拼一条新动态插到最前
      var zhu_drama = null;
      zhu_dramas.forEach(function (zhu_d) { if (Number(zhu_d.id) === zhu_drama_id) zhu_drama = zhu_d; });
      var zhu_now = new Date();
      var zhu_item = {
        zhu_content: zhu_content,
        zhu_created_at: zhu_now.getFullYear() + '-' + zhu_pad2(zhu_now.getMonth() + 1) + '-' +
          zhu_pad2(zhu_now.getDate()) + ' ' + zhu_pad2(zhu_now.getHours()) + ':' +
          zhu_pad2(zhu_now.getMinutes()) + ':' + zhu_pad2(zhu_now.getSeconds()),
        zhu_drama_id: zhu_drama_id,
        zhu_username: zhu_get_username() || '我',
        zhu_title: zhu_drama ? zhu_drama.zhu_title : '短剧',
        zhu_cover: zhu_drama ? zhu_drama.zhu_cover : ''
      };
      var zhu_feed = zhu_el('zhu_comm_feed');
      var zhu_empty = zhu_feed.querySelector('.zhu_empty');
      if (zhu_empty) zhu_empty.remove();
      zhu_feed.insertAdjacentHTML('afterbegin', zhu_render_card(zhu_item));
      zhu_ta.value = '';
      zhu_el('zhu_comm_limit').textContent = '0/500';
      zhu_toast('发布成功');
    });
  }

  /* ==================== 2. 最新动态 ==================== */
  function zhu_render_card(zhu_item) {
    var zhu_name = zhu_item.zhu_username || '匿名用户';
    var zhu_first = zhu_name.charAt(0).toUpperCase();
    return '<a class="zhu_comm_card" href="detail.html?id=' + zhu_item.zhu_drama_id + '">' +
      '<img class="zhu_comm_poster" src="' + (zhu_item.zhu_cover || '') +
        '" alt="' + zhu_escape_html(zhu_item.zhu_title) + '" loading="lazy">' +
      '<div class="zhu_comm_main">' +
        '<div class="zhu_comm_head">' +
          '<span class="zhu_comm_avatar">' + zhu_escape_html(zhu_first) + '</span>' +
          '<span class="zhu_comm_user">' + zhu_escape_html(zhu_name) + '</span>' +
          '<span class="zhu_comm_time">' + zhu_escape_html(zhu_relative_time(zhu_item.zhu_created_at)) + '</span>' +
        '</div>' +
        '<span class="zhu_comm_drama">#' + zhu_escape_html(zhu_item.zhu_title || '短剧') + '</span>' +
        '<p class="zhu_comm_content">' + zhu_escape_html(zhu_item.zhu_content) + '</p>' +
      '</div>' +
    '</a>';
  }

  function zhu_load_feed() {
    zhu_fetch('/api/comment/latest?limit=12').then(function (zhu_resp) {
      console.log('[社区] 最新动态数据：', zhu_resp);
      var zhu_feed = zhu_el('zhu_comm_feed');
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_feed.innerHTML = '<div class="zhu_empty">社区动态加载失败，请稍后重试</div>';
        return;
      }
      if (!zhu_resp.data.list.length) {
        zhu_feed.innerHTML = '<div class="zhu_empty">还没有人发言，快来抢沙发吧</div>';
        return;
      }
      var zhu_html = '';
      zhu_resp.data.list.forEach(function (zhu_item) {
        zhu_html += zhu_render_card(zhu_item);
      });
      zhu_feed.innerHTML = zhu_html;
    });
  }

  /* ==================== 3. 启动 ==================== */
  zhu_render_header('community');
  zhu_render_footer();
  zhu_init_backtop();

  // 剧目下拉先加载，再渲染发布框
  zhu_fetch('/api/drama/list?page=1&size=50').then(function (zhu_resp) {
    console.log('[社区] 剧目下拉数据：', zhu_resp);
    if (zhu_resp.code === 0 && zhu_resp.data && zhu_resp.data.list) {
      zhu_dramas = zhu_resp.data.list;
    }
    zhu_render_compose();
  });
  zhu_load_feed();
})();
