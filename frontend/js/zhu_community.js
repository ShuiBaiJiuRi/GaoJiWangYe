/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  社区页逻辑（照搬红果短剧 PC 端社区弹层）：
  1. 背景瀑布：GET /api/drama/list?size=20 的封面拼 4 列虚化铺底
  2. 动态瀑布流：GET /api/comment/latest?limit=24 → CSS columns 卡片（封面 + 文案 + 作者 + 时间）
  3. 点击卡片打开居中弹层：左侧大图；右侧作者/关注、正文、关联剧目卡（播放正片 → detail.html?id=）、
     全部评论（GET /api/comment/list?drama_id=&page=1&size=20）、底部输入 + 点赞/评论计数 + X 关闭
  4. 弹层互动：发表评论 POST /api/comment/add；点赞 POST /api/drama/like
     （localStorage 键 zhu_likes 记录已点赞剧目 id 防重复；zhu_follows 记录已关注用户）
  5. 关闭方式：X、遮罩点击、Esc；打开期间锁定 body 滚动
*/
(function () {
  var zhu_feed = [];            // 最新动态列表
  var zhu_cur_item = null;      // 当前弹层动态
  var zhu_cur_detail = null;    // 当前关联剧目详情（取点赞数/集数）
  var zhu_req_seq = 0;          // 弹层请求序号（防快速切换串数据）
  var zhu_modal_comment_total = 0; // 弹层当前剧目的评论总数

  var zhu_liked_arr = [];
  try {
    zhu_liked_arr = JSON.parse(localStorage.getItem('zhu_likes') || '[]');
    if (!Array.isArray(zhu_liked_arr)) zhu_liked_arr = [];
  } catch (e) { zhu_liked_arr = []; }

  var zhu_follow_arr = [];
  try {
    zhu_follow_arr = JSON.parse(localStorage.getItem('zhu_follows') || '[]');
    if (!Array.isArray(zhu_follow_arr)) zhu_follow_arr = [];
  } catch (e) { zhu_follow_arr = []; }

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

  /* ==================== 1. 背景瀑布 ==================== */
  function zhu_render_backdrop() {
    zhu_fetch('/api/drama/list?page=1&size=20').then(function (zhu_resp) {
      console.log('[社区] 背景剧目数据：', zhu_resp);
      var zhu_box = zhu_el('zhu_comm_backdrop');
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list || !zhu_resp.data.list.length) return;
      var zhu_covers = zhu_resp.data.list.map(function (zhu_d) { return zhu_d.zhu_cover; }).filter(Boolean);
      var zhu_html = '';
      for (var zhu_col = 0; zhu_col < 4; zhu_col++) {
        zhu_html += '<div class="zhu_comm_backdrop_col">';
        for (var zhu_row = 0; zhu_row < 5; zhu_row++) {
          var zhu_src = zhu_covers[(zhu_col * 5 + zhu_row) % zhu_covers.length];
          zhu_html += '<img src="' + zhu_src + '" alt="" loading="lazy">';
        }
        zhu_html += '</div>';
      }
      zhu_box.innerHTML = zhu_html;
    });
  }

  /* ==================== 2. 动态瀑布流 ==================== */
  function zhu_render_card(zhu_item, zhu_index) {
    var zhu_name = zhu_item.zhu_username || '匿名用户';
    var zhu_first = zhu_name.charAt(0).toUpperCase();
    return '<article class="zhu_masonry_item" data-zhu-index="' + zhu_index + '">' +
      '<div class="zhu_masonry_cover">' +
        '<img src="' + (zhu_item.zhu_cover || '') + '" alt="' + zhu_escape_html(zhu_item.zhu_title || '短剧') + '" loading="lazy">' +
        '<span class="zhu_masonry_tag">#' + zhu_escape_html(zhu_item.zhu_title || '短剧') + '</span>' +
      '</div>' +
      '<div class="zhu_masonry_body">' +
        '<p class="zhu_masonry_text">' + zhu_escape_html(zhu_item.zhu_content) + '</p>' +
        '<div class="zhu_masonry_meta">' +
          '<span class="zhu_masonry_avatar">' + zhu_escape_html(zhu_first) + '</span>' +
          '<span class="zhu_masonry_user">' + zhu_escape_html(zhu_name) + '</span>' +
          '<span class="zhu_masonry_time">' + zhu_escape_html(zhu_relative_time(zhu_item.zhu_created_at)) + '</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function zhu_load_feed() {
    zhu_fetch('/api/comment/latest?limit=24').then(function (zhu_resp) {
      console.log('[社区] 最新动态数据：', zhu_resp);
      var zhu_box = zhu_el('zhu_comm_feed');
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_box.innerHTML = '<div class="zhu_empty">社区动态加载失败，请稍后重试</div>';
        return;
      }
      zhu_feed = zhu_resp.data.list;
      if (!zhu_feed.length) {
        zhu_box.innerHTML = '<div class="zhu_empty">还没有人发言，快去详情页抢沙发吧</div>';
        return;
      }
      var zhu_html = '';
      zhu_feed.forEach(function (zhu_item, zhu_index) {
        zhu_html += zhu_render_card(zhu_item, zhu_index);
      });
      zhu_box.innerHTML = zhu_html;
    });
  }

  /* ==================== 3. 弹层打开 / 关闭 ==================== */
  function zhu_open_modal(zhu_item) {
    zhu_cur_item = zhu_item;
    zhu_cur_detail = null;
    var zhu_name = zhu_item.zhu_username || '匿名用户';

    // 基础信息（动态原文）
    zhu_el('zhu_modal_img').src = zhu_item.zhu_cover || '';
    zhu_el('zhu_modal_img').alt = zhu_item.zhu_title || '剧目封面';
    zhu_el('zhu_modal_img_tag').textContent = zhu_item.zhu_title || '短剧';
    zhu_el('zhu_modal_avatar').textContent = zhu_name.charAt(0).toUpperCase();
    zhu_el('zhu_modal_user').textContent = zhu_name;
    zhu_el('zhu_modal_time').textContent = zhu_relative_time(zhu_item.zhu_created_at);
    zhu_el('zhu_modal_text').textContent = zhu_item.zhu_content || '';
    zhu_el('zhu_modal_drama_cover').src = zhu_item.zhu_cover || '';
    zhu_el('zhu_modal_drama_cover').alt = zhu_item.zhu_title || '剧目封面';
    zhu_el('zhu_modal_drama_title').textContent = zhu_item.zhu_title || '短剧';
    zhu_el('zhu_modal_drama_meta').textContent = '青苹果短剧 · 正在热播';
    zhu_el('zhu_modal_play').href = 'detail.html?id=' + zhu_item.zhu_drama_id;

    // 关注态（本地记录用户名）
    zhu_sync_follow(zhu_name);

    // 点赞态
    var zhu_liked = zhu_liked_arr.indexOf(Number(zhu_item.zhu_drama_id)) > -1;
    zhu_el('zhu_modal_like').classList.toggle('zhu_on', zhu_liked);
    zhu_el('zhu_modal_like_num').textContent = '0';
    zhu_el('zhu_modal_comment_num').textContent = '0';

    // 未登录提示
    zhu_el('zhu_modal_input').value = '';
    zhu_el('zhu_modal_hint').textContent = zhu_is_logged_in() ? '文明发言，友善交流' : '登录后可参与讨论';
    zhu_el('zhu_modal_input').placeholder = zhu_is_logged_in() ? '说点什么…' : '登录后参与讨论';

    zhu_el('zhu_comm_modal').classList.add('zhu_show');
    document.body.style.overflow = 'hidden';

    zhu_load_modal_detail(zhu_item.zhu_drama_id);
    zhu_load_modal_comments(zhu_item.zhu_drama_id);
  }

  function zhu_close_modal() {
    zhu_el('zhu_comm_modal').classList.remove('zhu_show');
    document.body.style.overflow = '';
    zhu_cur_item = null;
    zhu_cur_detail = null;
  }

  // 关联剧目详情：取点赞数 / 总集数 / 分类
  function zhu_load_modal_detail(zhu_drama_id) {
    var zhu_seq = ++zhu_req_seq;
    zhu_fetch('/api/drama/detail?id=' + zhu_drama_id).then(function (zhu_resp) {
      console.log('[社区] 弹层剧目详情：', zhu_resp);
      if (zhu_seq !== zhu_req_seq || !zhu_cur_item) return;
      if (zhu_resp.code !== 0 || !zhu_resp.data) return;
      zhu_cur_detail = zhu_resp.data;
      zhu_el('zhu_modal_like_num').textContent = zhu_format_count(zhu_cur_detail.zhu_likes);
      zhu_el('zhu_modal_drama_meta').textContent = '共 ' + (zhu_cur_detail.zhu_episode_count || 0) + ' 集 · ' +
        (zhu_cur_detail.zhu_category_name || '短剧');
      if (zhu_liked_arr.indexOf(Number(zhu_drama_id)) > -1) {
        zhu_el('zhu_modal_like').classList.add('zhu_on');
      }
    });
  }

  // 全部评论列表
  function zhu_render_comment_item(zhu_item) {
    var zhu_name = zhu_item.zhu_username || '匿名用户';
    var zhu_can_del = zhu_is_logged_in() && zhu_item.id && zhu_name === (zhu_get_username() || '');
    return '<div class="zhu_modal_comment">' +
      '<span class="zhu_modal_comment_avatar">' + zhu_escape_html(zhu_name.charAt(0).toUpperCase()) + '</span>' +
      '<div class="zhu_modal_comment_main">' +
        '<div class="zhu_modal_comment_head">' +
          '<span class="zhu_modal_comment_user">' + zhu_escape_html(zhu_name) + '</span>' +
          '<span class="zhu_modal_comment_time">' + zhu_escape_html(zhu_relative_time(zhu_item.zhu_created_at)) + '</span>' +
          (zhu_can_del ? '<button class="zhu_modal_comment_del" type="button" data-zhu-del="' + zhu_item.id + '">删除</button>' : '') +
        '</div>' +
        '<p class="zhu_modal_comment_text">' + zhu_escape_html(zhu_item.zhu_content) + '</p>' +
      '</div>' +
    '</div>';
  }

  function zhu_load_modal_comments(zhu_drama_id) {
    var zhu_seq = zhu_req_seq;
    zhu_el('zhu_modal_comments_head').textContent = '全部评论';
    zhu_el('zhu_modal_comments').innerHTML = '<div class="zhu_loading">正在加载评论…</div>';
    zhu_fetch('/api/comment/list?drama_id=' + zhu_drama_id + '&page=1&size=20').then(function (zhu_resp) {
      console.log('[社区] 弹层评论数据：', zhu_resp);
      if (zhu_seq !== zhu_req_seq || !zhu_cur_item || Number(zhu_cur_item.zhu_drama_id) !== Number(zhu_drama_id)) return;
      var zhu_box = zhu_el('zhu_modal_comments');
      if (zhu_resp.code !== 0 || !zhu_resp.data || !zhu_resp.data.list) {
        zhu_box.innerHTML = '<div class="zhu_empty">评论加载失败，请稍后重试</div>';
        return;
      }
      var zhu_total = Number(zhu_resp.data.total) || 0;
      zhu_modal_comment_total = zhu_total;
      zhu_el('zhu_modal_comments_head').textContent = '全部评论 ' + zhu_total;
      zhu_el('zhu_modal_comment_num').textContent = zhu_format_count(zhu_total);
      if (!zhu_resp.data.list.length) {
        zhu_box.innerHTML = '<div class="zhu_empty">还没有评论，快来抢沙发吧</div>';
        return;
      }
      var zhu_html = '';
      zhu_resp.data.list.forEach(function (zhu_item) {
        zhu_html += zhu_render_comment_item(zhu_item);
      });
      zhu_box.innerHTML = zhu_html;
    });
  }

  /* ==================== 4. 弹层互动 ==================== */
  // 关注：本地记录用户名，刷新后保持
  function zhu_sync_follow(zhu_name) {
    var zhu_followed = zhu_follow_arr.indexOf(zhu_name) > -1;
    zhu_el('zhu_modal_follow').classList.toggle('zhu_on', zhu_followed);
    zhu_el('zhu_modal_follow').textContent = zhu_followed ? '已关注' : '+ 关注';
  }

  function zhu_toggle_follow() {
    if (!zhu_cur_item) return;
    var zhu_name = zhu_cur_item.zhu_username || '匿名用户';
    var zhu_pos = zhu_follow_arr.indexOf(zhu_name);
    if (zhu_pos > -1) {
      zhu_follow_arr.splice(zhu_pos, 1);
      zhu_toast('已取消关注');
    } else {
      zhu_follow_arr.push(zhu_name);
      zhu_toast('关注成功');
    }
    localStorage.setItem('zhu_follows', JSON.stringify(zhu_follow_arr));
    zhu_sync_follow(zhu_name);
  }

  // 点赞 / 取消点赞（针对关联剧目，与详情页共用 zhu_likes 记录状态）
  function zhu_like_drama() {
    if (!zhu_cur_item) return;
    var zhu_drama_id = Number(zhu_cur_item.zhu_drama_id);
    var zhu_is_liked = zhu_liked_arr.indexOf(zhu_drama_id) > -1;
    zhu_fetch(zhu_is_liked ? '/api/drama/unlike' : '/api/drama/like', {
      method: 'POST',
      body: JSON.stringify({ id: zhu_drama_id })
    }).then(function (zhu_resp) {
      console.log('[社区] 点赞/取消结果：', zhu_resp);
      if (zhu_resp.code === 0 && zhu_resp.data) {
        var zhu_like_btn = zhu_el('zhu_modal_like');
        zhu_el('zhu_modal_like_num').textContent = zhu_format_count(zhu_resp.data.zhu_likes);
        if (zhu_is_liked) {
          zhu_like_btn.classList.remove('zhu_on');
          zhu_liked_arr = zhu_liked_arr.filter(function (zhu_v) { return zhu_v !== zhu_drama_id; });
          zhu_toast('已取消点赞');
        } else {
          zhu_like_btn.classList.add('zhu_on');
          zhu_like_btn.classList.remove('zhu_pop');
          void zhu_like_btn.offsetWidth;
          zhu_like_btn.classList.add('zhu_pop');
          setTimeout(function () { zhu_like_btn.classList.remove('zhu_pop'); }, 460);
          zhu_liked_arr.push(zhu_drama_id);
          zhu_toast('点赞成功');
        }
        localStorage.setItem('zhu_likes', JSON.stringify(zhu_liked_arr));
      } else {
        zhu_toast(zhu_resp.msg || '操作失败，请稍后重试');
      }
    });
  }

  // 发送评论：未登录 → 记住回跳地址并去登录；已登录 → POST add
  function zhu_send_comment() {
    if (!zhu_cur_item) return;
    if (!zhu_is_logged_in()) {
      zhu_toast('请先登录后再评论');
      localStorage.setItem('zhu_redirect_after_login', location.href);
      setTimeout(function () { location.href = 'login.html'; }, 700);
      return;
    }
    var zhu_input = zhu_el('zhu_modal_input');
    var zhu_content = (zhu_input.value || '').trim();
    if (!zhu_content) { zhu_toast('评论内容不能为空'); return; }
    if (zhu_content.length > 500) { zhu_toast('评论内容最多 500 字'); return; }

    var zhu_drama_id = Number(zhu_cur_item.zhu_drama_id);
    zhu_fetch('/api/comment/add', {
      method: 'POST',
      body: JSON.stringify({ zhu_drama_id: zhu_drama_id, zhu_content: zhu_content })
    }).then(function (zhu_resp) {
      console.log('[社区] 发表评论结果：', zhu_resp);
      if (zhu_resp.code !== 0) {
        zhu_toast(zhu_resp.msg || '发表失败，请稍后重试');
        return;
      }
      // 后端 total 以数据库为准，成功后就地刷新列表与计数
      zhu_input.value = '';
      zhu_toast('评论发表成功');
      zhu_load_modal_comments(zhu_drama_id);
    });
  }

  // 删除自己的评论：确认 → 接口 → 移除节点并更新计数
  function zhu_delete_comment(zhu_id, zhu_btn) {
    if (!zhu_id) return;
    if (!window.confirm('确定删除这条评论吗？')) return;
    zhu_fetch('/api/comment/del', {
      method: 'POST',
      body: JSON.stringify({ id: zhu_id })
    }).then(function (zhu_resp) {
      console.log('[社区] 删除评论结果：', zhu_resp);
      if (zhu_resp.code !== 0) {
        zhu_toast(zhu_resp.msg || '删除失败，请稍后重试');
        return;
      }
      var zhu_item = zhu_btn.closest('.zhu_modal_comment');
      if (zhu_item) zhu_item.remove();
      zhu_modal_comment_total = Math.max(0, zhu_modal_comment_total - 1);
      zhu_el('zhu_modal_comments_head').textContent = '全部评论 ' + zhu_modal_comment_total;
      zhu_el('zhu_modal_comment_num').textContent = zhu_format_count(zhu_modal_comment_total);
      if (!zhu_el('zhu_modal_comments').querySelector('.zhu_modal_comment')) {
        zhu_el('zhu_modal_comments').innerHTML = '<div class="zhu_empty">还没有评论，快来抢沙发吧</div>';
      }
      zhu_toast('评论已删除');
    });
  }

  /* ==================== 5. 事件绑定 ==================== */
  function zhu_bind_events() {
    // 瀑布流卡片点击 → 打开弹层
    zhu_el('zhu_comm_feed').addEventListener('click', function (zhu_e) {
      var zhu_card = zhu_e.target.closest('.zhu_masonry_item');
      if (!zhu_card) return;
      var zhu_index = Number(zhu_card.getAttribute('data-zhu-index'));
      if (zhu_feed[zhu_index]) zhu_open_modal(zhu_feed[zhu_index]);
    });

    zhu_el('zhu_modal_close').addEventListener('click', zhu_close_modal);
    zhu_el('zhu_modal_mask').addEventListener('click', zhu_close_modal);
    document.addEventListener('keydown', function (zhu_e) {
      if (zhu_e.key === 'Escape' && zhu_el('zhu_comm_modal').classList.contains('zhu_show')) zhu_close_modal();
    });

    zhu_el('zhu_modal_follow').addEventListener('click', zhu_toggle_follow);
    zhu_el('zhu_modal_like').addEventListener('click', zhu_like_drama);
    zhu_el('zhu_modal_send').addEventListener('click', zhu_send_comment);
    // 弹层评论列表：事件委托处理「删除」
    zhu_el('zhu_modal_comments').addEventListener('click', function (zhu_e) {
      var zhu_btn = zhu_e.target.closest('.zhu_modal_comment_del');
      if (!zhu_btn) return;
      zhu_delete_comment(Number(zhu_btn.getAttribute('data-zhu-del')), zhu_btn);
    });
    zhu_el('zhu_modal_input').addEventListener('keydown', function (zhu_e) {
      if (zhu_e.key === 'Enter') zhu_send_comment();
    });
  }

  /* ==================== 启动 ==================== */
  zhu_render_header('community');
  zhu_render_footer();
  zhu_init_backtop();
  zhu_bind_events();
  zhu_render_backdrop();
  zhu_load_feed();
})();
