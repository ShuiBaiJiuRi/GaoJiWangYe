/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  AI 找剧页逻辑（aifind.html）：
  - 快捷灵感 chips 一键填入描述；提交校验非空（1-100 字，空则 toast）→ POST /api/ai/recommend
  - 提交中：按钮置灰（内嵌 zhu_spin 小 spinner +「AI 正在为你挑选…」），结果区显示 .zhu_loading
  - 成功（code 0）：渲染 AI 回答气泡（icon-zhu-apple 头像）+ 推荐剧目卡（zhu_fade_in 错峰入场，
    含分类 chip / 播放量 / 集数 / AI 推荐理由 /「立即观看」），并平滑滚动定位到结果区
  - 降级（code 1，如 AI Key 未配置/服务异常）：console.error + .zhu_empty 错误卡显示服务端
    msg +「可以先看看热播榜单」引导链接（rank.html）+ toast，页面其余功能不受影响
  - 历史提问：localStorage 键 zhu_ai_history（最近 10 条，去重后新提问置顶），
    渲染成 chips（点击回填并自动推荐），支持一键清空
*/
(function () {
  var ZHU_HISTORY_KEY = 'zhu_ai_history';
  var ZHU_HISTORY_MAX = 10;

  var zhu_textarea = document.getElementById('zhu_ai_textarea');
  var zhu_submit_btn = document.getElementById('zhu_ai_submit');
  var zhu_limit_el = document.getElementById('zhu_ai_limit');
  var zhu_result_el = document.getElementById('zhu_ai_result');
  var zhu_history_section = document.getElementById('zhu_ai_history_section');
  var zhu_history_el = document.getElementById('zhu_ai_history');
  var zhu_history_clear_btn = document.getElementById('zhu_ai_history_clear');
  var zhu_submitting = false; // 防重复提交标记

  /* ==================== 1. 页头 / 页脚 / 返回顶部（zhu_common.js） ==================== */
  zhu_render_header('aifind');
  zhu_render_footer();
  zhu_init_backtop();

  /* ==================== 2. 工具：HTML 转义（防内容注入破坏结构） ==================== */
  function zhu_escape_html(zhu_s) {
    return String(zhu_s == null ? '' : zhu_s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ==================== 3. 字数统计（1-100 字校验的实时反馈） ==================== */
  function zhu_update_limit() {
    var zhu_len = zhu_textarea.value.trim().length;
    zhu_limit_el.textContent = zhu_len + ' / 100';
    if (zhu_len > 100) {
      zhu_limit_el.classList.add('zhu_limit_over');
    } else {
      zhu_limit_el.classList.remove('zhu_limit_over');
    }
  }
  zhu_textarea.addEventListener('input', zhu_update_limit);
  zhu_update_limit();

  /* ==================== 4. 快捷灵感 chips：点击一键填入描述 ==================== */
  document.getElementById('zhu_ai_chips').addEventListener('click', function (zhu_e) {
    var zhu_chip = zhu_e.target.closest('.zhu_ai_chip');
    if (!zhu_chip) return;
    zhu_textarea.value = zhu_chip.textContent.trim();
    zhu_update_limit();
    zhu_textarea.focus();
  });

  /* ==================== 5. 历史提问（localStorage，最近 10 条去重置顶） ==================== */
  function zhu_load_history() {
    try {
      var zhu_arr = JSON.parse(localStorage.getItem(ZHU_HISTORY_KEY) || '[]');
      return Array.isArray(zhu_arr) ? zhu_arr : [];
    } catch (zhu_err) {
      console.error('[AI找剧] 历史记录解析失败：', zhu_err);
      return [];
    }
  }

  function zhu_save_history(zhu_query) {
    // 去重：先移除相同提问，再把新提问置顶，最多保留 10 条
    var zhu_list = zhu_load_history().filter(function (zhu_q) { return zhu_q !== zhu_query; });
    zhu_list.unshift(zhu_query);
    if (zhu_list.length > ZHU_HISTORY_MAX) zhu_list.length = ZHU_HISTORY_MAX;
    try {
      localStorage.setItem(ZHU_HISTORY_KEY, JSON.stringify(zhu_list));
    } catch (zhu_err) {
      console.error('[AI找剧] 历史记录保存失败：', zhu_err);
    }
    zhu_render_history();
  }

  function zhu_render_history() {
    var zhu_list = zhu_load_history();
    zhu_history_section.style.display = zhu_list.length ? '' : 'none';
    zhu_history_el.innerHTML = zhu_list.map(function (zhu_q) {
      return '<button type="button" class="zhu_ai_history_chip" title="' + zhu_escape_html(zhu_q) + '">' +
        zhu_escape_html(zhu_q) +
      '</button>';
    }).join('');
  }

  // 点击历史 chip：回填输入框并自动发起推荐
  zhu_history_el.addEventListener('click', function (zhu_e) {
    var zhu_chip = zhu_e.target.closest('.zhu_ai_history_chip');
    if (!zhu_chip) return;
    zhu_textarea.value = zhu_chip.textContent.trim();
    zhu_update_limit();
    zhu_do_query();
  });

  // 清空历史
  zhu_history_clear_btn.addEventListener('click', function () {
    localStorage.removeItem(ZHU_HISTORY_KEY);
    zhu_render_history();
    zhu_toast('已清空提问历史');
  });

  zhu_render_history(); // 初始渲染（无历史则隐藏）

  /* ==================== 6. 提交状态切换（按钮置灰 + 内嵌 spinner + 防重复提交） ==================== */
  function zhu_set_loading(zhu_on) {
    zhu_submitting = zhu_on;
    zhu_submit_btn.disabled = zhu_on;
    zhu_submit_btn.innerHTML = zhu_on
      ? '<span class="zhu_ai_btn_spin"></span>AI 正在为你挑选…'
      : '<i class="zhu_icon zhu_icon_apple"></i>开始推荐';
  }

  /* ==================== 7. 推荐剧目卡渲染（封面/剧名/分类 chip/播放量/集数/理由/立即观看） ==================== */
  function zhu_render_card(zhu_item, zhu_idx) {
    var zhu_href = 'detail.html?id=' + (zhu_item.id || 0);
    return '<div class="zhu_ai_card" style="animation-delay:' + (zhu_idx * 0.08).toFixed(2) + 's;">' +
      '<a class="zhu_ai_card_cover" href="' + zhu_href + '">' +
        '<img src="' + zhu_escape_html(zhu_item.zhu_cover || '') + '" alt="' + zhu_escape_html(zhu_item.zhu_title || '') + '" loading="lazy">' +
        '<span class="zhu_ai_card_views"><i class="zhu_icon zhu_icon_eye"></i>' +
          zhu_format_count(zhu_item.zhu_views) +
        '</span>' +
      '</a>' +
      '<div class="zhu_ai_card_body">' +
        '<h3 class="zhu_ai_card_title"><a href="' + zhu_href + '">' + zhu_escape_html(zhu_item.zhu_title || '') + '</a></h3>' +
        '<div class="zhu_ai_card_meta">' +
          '<span class="zhu_tag_chip">' + zhu_escape_html(zhu_item.zhu_category_name || '推荐') + '</span>' +
          '<span class="zhu_ai_card_eps">全 ' + (zhu_item.zhu_episode_count || 0) + ' 集</span>' +
        '</div>' +
        '<p class="zhu_ai_reason">' + zhu_escape_html(zhu_item.zhu_reason || 'AI 认为这部非常对你的口味') + '</p>' +
        '<a class="zhu_btn zhu_btn_sm zhu_ai_watch" href="' + zhu_href + '"><i class="zhu_icon zhu_icon_play"></i>立即观看</a>' +
      '</div>' +
    '</div>';
  }

  /* ==================== 8. 结果渲染：AI 回答气泡 + 推荐网格（并滚动定位） ==================== */
  function zhu_render_result(zhu_data) {
    var zhu_list = zhu_data.zhu_recommend || [];
    var zhu_html = '';
    // AI 推荐官回答气泡（头像 = icon-zhu-apple）
    zhu_html +=
      '<div class="zhu_ai_answer">' +
        '<div class="zhu_ai_avatar"><i class="zhu_icon zhu_icon_apple"></i></div>' +
        '<div class="zhu_ai_answer_body">' +
          '<div class="zhu_ai_answer_name">AI 推荐官</div>' +
          '<p class="zhu_ai_answer_text">' + zhu_escape_html(zhu_data.zhu_answer || '') + '</p>' +
        '</div>' +
      '</div>';
    // 推荐剧目卡网格（卡片 zhu_fade_in 逐张错峰入场）
    zhu_html += '<h2 class="zhu_section_title zhu_ai_rec_title">为你精选</h2>';
    if (zhu_list.length) {
      zhu_html += '<div class="zhu_ai_grid">' + zhu_list.map(zhu_render_card).join('') + '</div>';
    } else {
      zhu_html += '<div class="zhu_empty"><i class="zhu_icon zhu_icon_apple"></i>AI 暂时没有挑到合适的剧目，换个描述再试试吧</div>';
    }
    zhu_result_el.innerHTML = zhu_html;
    zhu_result_el.style.display = '';
    // 每次成功推荐后滚动到结果区
    zhu_result_el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ==================== 9. 降级错误卡：服务端 msg + 热播榜单引导 ==================== */
  function zhu_render_error(zhu_msg) {
    zhu_result_el.innerHTML =
      '<div class="zhu_empty zhu_ai_error">' +
        '<i class="zhu_icon zhu_icon_apple"></i>' +
        '<p>' + zhu_escape_html(zhu_msg) + '</p>' +
        '<a class="zhu_ai_rank_link" href="rank.html">可以先看看热播榜单 →</a>' +
      '</div>';
    zhu_result_el.style.display = '';
  }

  /* ==================== 10. 提交查询（校验 → loading → 请求 → 渲染/降级） ==================== */
  function zhu_do_query() {
    if (zhu_submitting) return; // 防重复提交
    var zhu_query = zhu_textarea.value.trim();
    if (!zhu_query) {
      zhu_toast('请先描述你想看的剧情/题材/心情');
      zhu_textarea.focus();
      return;
    }
    if (zhu_query.length > 100) {
      zhu_toast('描述需在 100 字以内，当前 ' + zhu_query.length + ' 字');
      return;
    }

    // 提交中：按钮置灰 + 结果区显示 loading（.zhu_loading 自带 zhu_spin 旋转动画）
    zhu_set_loading(true);
    zhu_result_el.style.display = '';
    zhu_result_el.innerHTML = '<div class="zhu_loading">AI 正在为你挑选…</div>';

    zhu_fetch('/api/ai/recommend', {
      method: 'POST',
      body: JSON.stringify({ zhu_query: zhu_query })
    }).then(function (zhu_res) {
      if (zhu_res && zhu_res.code === 0 && zhu_res.data) {
        // 成功分支：接口数据由 zhu_fetch 统一 console.log，此处补充业务日志
        console.log('[AI找剧] 推荐成功：', zhu_res.data);
        zhu_render_result(zhu_res.data);
        zhu_save_history(zhu_query); // 成功后写入历史（去重置顶，最多 10 条）
      } else {
        // 降级分支：AI Key 未配置（「AI 服务暂未配置…」）/ 服务异常（「AI 服务暂不可用…」）等
        console.error('[AI找剧] 推荐失败：', zhu_res);
        var zhu_msg = (zhu_res && zhu_res.msg) || 'AI 服务出错了，请稍后再试';
        zhu_render_error(zhu_msg);
        zhu_toast(zhu_msg);
      }
    }).catch(function (zhu_err) {
      // zhu_fetch 内部已兜底返回统一错误结构，此分支为双保险
      console.error('[AI找剧] 请求异常：', zhu_err);
      zhu_render_error('网络请求失败，请稍后重试');
      zhu_toast('网络异常，请稍后再试');
    }).then(function () {
      zhu_set_loading(false); // 无论成败恢复按钮
    });
  }

  zhu_submit_btn.addEventListener('click', zhu_do_query);
})();
