/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  注册页逻辑（register.html）：
  - 用户名：3-20 位字母/数字/下划线（不做预查重，提交时由后端校验返回错误）
  - 密码：≥6 位；按「字符类别（字母/数字/符号）+ 长度」计算弱/中/强三档并点亮提示条
  - 确认密码一致性校验；邮箱正则 /^[^@\s]+@[^@\s]+\.[^@\s]+$/
  - 全部通过才 POST /api/user/register；成功 toast「注册成功，请登录」→ 1s 后跳 login.html；
    失败（如用户名已存在）行内显示服务端 msg
  - 接口响应均 console.log / console.error 输出到浏览器控制台
*/
(function () {
  /* ==================== 0. 页头 / 页脚 / 返回顶部 ==================== */
  zhu_render_header('index');
  zhu_render_footer();
  zhu_init_backtop();

  /* ==================== 1. DOM 引用 ==================== */
  var zhu_form = document.getElementById('zhu_register_form');
  var zhu_username_input = document.getElementById('zhu_reg_username');
  var zhu_username_err = document.getElementById('zhu_reg_username_err');
  var zhu_password_input = document.getElementById('zhu_reg_password');
  var zhu_password_err = document.getElementById('zhu_reg_password_err');
  var zhu_confirm_input = document.getElementById('zhu_reg_confirm');
  var zhu_confirm_err = document.getElementById('zhu_reg_confirm_err');
  var zhu_email_input = document.getElementById('zhu_reg_email');
  var zhu_email_err = document.getElementById('zhu_reg_email_err');
  var zhu_server_err = document.getElementById('zhu_reg_server_err');
  var zhu_submit_btn = document.getElementById('zhu_reg_submit');
  var zhu_submit_btn_html = zhu_submit_btn.innerHTML; // 备份按钮文案，失败时恢复
  var zhu_submitting = false; // 防重复提交标记

  /* ==================== 2. 行内错误提示工具 ==================== */
  function zhu_set_err(zhu_err_el, zhu_msg, zhu_input_el) {
    zhu_err_el.textContent = zhu_msg || '';
    if (zhu_input_el) {
      if (zhu_msg) zhu_input_el.classList.add('zhu_input_err');
      else zhu_input_el.classList.remove('zhu_input_err');
    }
  }

  /* ==================== 3. 密码强度：弱/中/强 三档（字母/数字/符号类别 + 长度） ==================== */
  /*
    0 = 未达 6 位不评级；1 弱（单一字符类别且长度 <10）；2 中（两类字符）；
    3 强（三类字符，或两类且长度 ≥10）
  */
  function zhu_pwd_level(zhu_pwd) {
    if (!zhu_pwd || zhu_pwd.length < 6) return 0;
    var zhu_letter = /[A-Za-z]/.test(zhu_pwd);
    var zhu_digit = /\d/.test(zhu_pwd);
    var zhu_special = /[^A-Za-z0-9]/.test(zhu_pwd);
    var zhu_classes = (zhu_letter ? 1 : 0) + (zhu_digit ? 1 : 0) + (zhu_special ? 1 : 0);
    if (zhu_classes >= 3) return 3;
    if (zhu_classes === 2) return zhu_pwd.length >= 10 ? 3 : 2;
    return zhu_pwd.length >= 10 ? 2 : 1;
  }

  var zhu_strength_el = document.getElementById('zhu_reg_strength');
  var zhu_strength_bars = zhu_strength_el.querySelectorAll('.zhu_bar');
  var zhu_strength_text = document.getElementById('zhu_reg_strength_text');
  var zhu_level_names = ['', '弱', '中', '强'];

  function zhu_update_strength() {
    var zhu_level = zhu_pwd_level(zhu_password_input.value);
    // 容器层级类名（0 级时清空）
    zhu_strength_el.className = 'zhu_strength' + (zhu_level ? ' zhu_level_' + zhu_level : '');
    // 点亮前 N 段色条
    for (var i = 0; i < zhu_strength_bars.length; i++) {
      zhu_strength_bars[i].className = 'zhu_bar' + (i < zhu_level ? ' zhu_bar_on' : '');
    }
    zhu_strength_text.textContent = zhu_level_names[zhu_level] || '';
  }
  zhu_password_input.addEventListener('input', zhu_update_strength);
  zhu_update_strength();

  /* ==================== 4. 输入即清除该字段错误与服务端错误 ==================== */
  zhu_username_input.addEventListener('input', function () {
    zhu_set_err(zhu_username_err, '', zhu_username_input);
    zhu_server_err.textContent = '';
  });
  zhu_password_input.addEventListener('input', function () {
    zhu_set_err(zhu_password_err, '', zhu_password_input);
    zhu_server_err.textContent = '';
  });
  zhu_confirm_input.addEventListener('input', function () {
    zhu_set_err(zhu_confirm_err, '', zhu_confirm_input);
    zhu_server_err.textContent = '';
  });
  zhu_email_input.addEventListener('input', function () {
    zhu_set_err(zhu_email_err, '', zhu_email_input);
    zhu_server_err.textContent = '';
  });

  /* ==================== 5. 提交：全字段校验 → POST /api/user/register ==================== */
  function zhu_set_loading(zhu_on) {
    zhu_submitting = zhu_on;
    zhu_submit_btn.disabled = zhu_on;
    zhu_submit_btn.innerHTML = zhu_on ? '注册中…' : zhu_submit_btn_html;
  }

  zhu_form.addEventListener('submit', function (zhu_e) {
    zhu_e.preventDefault();
    if (zhu_submitting) return; // 防重复提交

    var zhu_username = zhu_username_input.value.trim();
    var zhu_password = zhu_password_input.value;
    var zhu_confirm = zhu_confirm_input.value;
    var zhu_email = zhu_email_input.value.trim();
    var zhu_ok = true;

    // 1) 用户名：3-20 位字母、数字或下划线
    if (!/^[A-Za-z0-9_]{3,20}$/.test(zhu_username)) {
      zhu_set_err(zhu_username_err, '用户名需为 3-20 位字母、数字或下划线', zhu_username_input);
      zhu_ok = false;
    } else {
      zhu_set_err(zhu_username_err, '', zhu_username_input);
    }

    // 2) 密码：非空且 ≥6 位
    if (!zhu_password || zhu_password.length < 6) {
      zhu_set_err(zhu_password_err, zhu_password ? '密码至少 6 位' : '请输入密码', zhu_password_input);
      zhu_ok = false;
    } else {
      zhu_set_err(zhu_password_err, '', zhu_password_input);
    }

    // 3) 确认密码：非空且一致
    if (!zhu_confirm) {
      zhu_set_err(zhu_confirm_err, '请再次输入密码', zhu_confirm_input);
      zhu_ok = false;
    } else if (zhu_confirm !== zhu_password) {
      zhu_set_err(zhu_confirm_err, '两次输入的密码不一致', zhu_confirm_input);
      zhu_ok = false;
    } else {
      zhu_set_err(zhu_confirm_err, '', zhu_confirm_input);
    }

    // 4) 邮箱：标准格式
    if (!zhu_email) {
      zhu_set_err(zhu_email_err, '请输入邮箱', zhu_email_input);
      zhu_ok = false;
    } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(zhu_email)) {
      zhu_set_err(zhu_email_err, '邮箱格式不正确', zhu_email_input);
      zhu_ok = false;
    } else {
      zhu_set_err(zhu_email_err, '', zhu_email_input);
    }

    if (!zhu_ok) return;

    zhu_set_loading(true);
    zhu_server_err.textContent = '';

    zhu_fetch('/api/user/register', {
      method: 'POST',
      body: JSON.stringify({
        zhu_username: zhu_username,
        zhu_password: zhu_password,
        zhu_email: zhu_email
      })
    }).then(function (zhu_res) {
      if (zhu_res && zhu_res.code === 0) {
        // 注册成功（响应结构见 zhu_common.js 的 console.log：[接口] /api/user/register {...}）
        console.log('[注册] 注册成功：', zhu_res.data);
        zhu_toast('注册成功，请登录');
        setTimeout(function () {
          location.href = 'login.html';
        }, 1000);
      } else {
        // 注册失败：行内显示服务端 msg（如「用户名已存在」「密码至少 6 位」等）
        console.error('[注册] 注册失败：', zhu_res);
        zhu_server_err.textContent = (zhu_res && zhu_res.msg) || '注册失败，请稍后重试';
        zhu_set_loading(false);
      }
    }).catch(function (zhu_err) {
      // zhu_fetch 内部已兜底，此分支为双保险
      console.error('[注册] 请求异常：', zhu_err);
      zhu_server_err.textContent = '网络请求失败，请稍后重试';
      zhu_set_loading(false);
    });
  });
})();
