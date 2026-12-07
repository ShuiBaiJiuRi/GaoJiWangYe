/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  登录页逻辑（login.html）：
  - canvas 图形验证码（110x40，随机 4 位大小写字母+数字，浅噪线 + 噪点 + 逐字旋转/偏移扭曲），
    点击画布或 zhu_icon_refresh 刷新按钮重绘
  - 校验：用户名 /^[A-Za-z0-9_]{3,20}$/、密码非空 ≥6、验证码忽略大小写比对，行内红字提示
  - 记住密码：勾选后按用户名保存到 localStorage 键 zhu_saved_pwd（编码存储），
    下次进入页面或输完用户名时自动回填对应密码
  - 成功：存 zhu_token / zhu_username（+ zhu_remember_username），toast 后跳
    zhu_redirect_after_login（用完即删）或 index.html
  - 接口响应均 console.log / console.error 输出到浏览器控制台
*/
(function () {
  /* ==================== 0. 页头 / 页脚 / 返回顶部 ==================== */
  zhu_render_header('index');
  zhu_render_footer();
  zhu_init_backtop();

  /* ==================== 1. DOM 引用 ==================== */
  var zhu_form = document.getElementById('zhu_login_form');
  var zhu_username_input = document.getElementById('zhu_login_username');
  var zhu_username_err = document.getElementById('zhu_login_username_err');
  var zhu_password_input = document.getElementById('zhu_login_password');
  var zhu_password_err = document.getElementById('zhu_login_password_err');
  var zhu_eye_btn = document.getElementById('zhu_login_eye');
  var zhu_captcha_input = document.getElementById('zhu_login_captcha');
  var zhu_captcha_err = document.getElementById('zhu_login_captcha_err');
  var zhu_captcha_canvas = document.getElementById('zhu_login_captcha_canvas');
  var zhu_refresh_btn = document.getElementById('zhu_login_refresh');
  var zhu_remember_input = document.getElementById('zhu_login_remember');
  var zhu_server_err = document.getElementById('zhu_login_server_err');
  var zhu_submit_btn = document.getElementById('zhu_login_submit');
  var zhu_submit_btn_html = zhu_submit_btn.innerHTML; // 备份按钮文案，失败时恢复
  var zhu_submitting = false; // 防重复提交标记

  /* ==================== 2. 图形验证码（canvas 110x40） ==================== */
  var zhu_captcha_ctx = zhu_captcha_canvas.getContext('2d');
  var zhu_captcha_code = ''; // 当前画布上的 4 位验证码字符串

  // 区间随机数工具
  function zhu_rand(zhu_min, zhu_max) {
    return zhu_min + Math.random() * (zhu_max - zhu_min);
  }

  // 生成并绘制验证码：浅噪线 + 噪点 + 扭曲字符（逐字旋转/上下偏移/字号抖动/多色）
  function zhu_draw_captcha() {
    var zhu_chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    zhu_captcha_code = '';
    for (var i = 0; i < 4; i++) {
      zhu_captcha_code += zhu_chars.charAt(Math.floor(Math.random() * zhu_chars.length));
    }

    var zhu_w = zhu_captcha_canvas.width;
    var zhu_h = zhu_captcha_canvas.height;

    // 深色底
    zhu_captcha_ctx.clearRect(0, 0, zhu_w, zhu_h);
    zhu_captcha_ctx.fillStyle = '#0d1420';
    zhu_captcha_ctx.fillRect(0, 0, zhu_w, zhu_h);

    // 浅色噪线（低透明度绿色）
    for (var l = 0; l < 5; l++) {
      zhu_captcha_ctx.beginPath();
      zhu_captcha_ctx.moveTo(zhu_rand(0, zhu_w), zhu_rand(4, zhu_h - 4));
      zhu_captcha_ctx.lineTo(zhu_rand(0, zhu_w), zhu_rand(4, zhu_h - 4));
      zhu_captcha_ctx.strokeStyle = 'rgba(123, 224, 123, ' + zhu_rand(.1, .25).toFixed(2) + ')';
      zhu_captcha_ctx.lineWidth = 1;
      zhu_captcha_ctx.stroke();
    }

    // 噪点
    for (var d = 0; d < 24; d++) {
      zhu_captcha_ctx.fillStyle = 'rgba(160, 200, 170, .3)';
      zhu_captcha_ctx.fillRect(zhu_rand(0, zhu_w), zhu_rand(0, zhu_h), 1.5, 1.5);
    }

    // 扭曲字符：每个字符独立平移 + 随机旋转 + 字号抖动 + 绿色系多色
    var zhu_colors = ['#7be07b', '#a5e887', '#9fd8a1', '#cfe9cf'];
    for (var c = 0; c < 4; c++) {
      zhu_captcha_ctx.save();
      zhu_captcha_ctx.translate(16 + c * 26, zhu_h / 2 + zhu_rand(-4, 4));
      zhu_captcha_ctx.rotate(zhu_rand(-0.35, 0.35));
      zhu_captcha_ctx.font = 'bold ' + Math.round(zhu_rand(20, 25)) + 'px Consolas, monospace';
      zhu_captcha_ctx.textBaseline = 'middle';
      zhu_captcha_ctx.fillStyle = zhu_colors[c % zhu_colors.length];
      zhu_captcha_ctx.fillText(zhu_captcha_code.charAt(c), 0, 0);
      zhu_captcha_ctx.restore();
    }
  }
  zhu_draw_captcha();

  // 点击画布或刷新按钮重绘（并清掉旧的验证码输入）
  function zhu_refresh_captcha() {
    zhu_draw_captcha();
    zhu_captcha_input.value = '';
  }
  zhu_captcha_canvas.addEventListener('click', zhu_refresh_captcha);
  zhu_refresh_btn.addEventListener('click', zhu_refresh_captcha);

  /* ==================== 3. 密码显示 / 隐藏切换（小眼睛） ==================== */
  zhu_eye_btn.addEventListener('click', function () {
    var zhu_hidden = zhu_password_input.type === 'password';
    zhu_password_input.type = zhu_hidden ? 'text' : 'password';
    zhu_eye_btn.classList.toggle('zhu_eye_show', zhu_hidden);
    zhu_eye_btn.title = zhu_hidden ? '隐藏密码' : '显示密码';
  });

  /* ==================== 4. 行内错误提示工具 ==================== */
  function zhu_set_err(zhu_err_el, zhu_msg, zhu_input_el) {
    zhu_err_el.textContent = zhu_msg || '';
    if (zhu_input_el) {
      if (zhu_msg) zhu_input_el.classList.add('zhu_input_err');
      else zhu_input_el.classList.remove('zhu_input_err');
    }
  }

  // 输入即清除该字段错误与服务端错误
  zhu_username_input.addEventListener('input', function () {
    zhu_set_err(zhu_username_err, '', zhu_username_input);
    zhu_server_err.textContent = '';
  });
  zhu_password_input.addEventListener('input', function () {
    zhu_set_err(zhu_password_err, '', zhu_password_input);
    zhu_server_err.textContent = '';
  });
  zhu_captcha_input.addEventListener('input', function () {
    zhu_set_err(zhu_captcha_err, '', zhu_captcha_input);
    zhu_server_err.textContent = '';
  });

  /* ==================== 5. 记住密码（按用户名保存，输入用户名后自动回填） ==================== */
  var ZHU_SAVED_PWD_KEY = 'zhu_saved_pwd';

  function zhu_get_saved_accounts() {
    try {
      var zhu_obj = JSON.parse(localStorage.getItem(ZHU_SAVED_PWD_KEY) || '{}');
      return zhu_obj && typeof zhu_obj === 'object' ? zhu_obj : {};
    } catch (e) { return {}; }
  }

  // 简单编码存储，避免明文密码直接出现在 localStorage
  function zhu_encode_pwd(zhu_pwd) {
    try { return btoa(encodeURIComponent(zhu_pwd)); } catch (e) { return zhu_pwd; }
  }
  function zhu_decode_pwd(zhu_pwd) {
    try { return decodeURIComponent(atob(zhu_pwd)); } catch (e) { return zhu_pwd; }
  }

  function zhu_save_account(zhu_username, zhu_password) {
    var zhu_accounts = zhu_get_saved_accounts();
    zhu_accounts[zhu_username] = zhu_encode_pwd(zhu_password);
    localStorage.setItem(ZHU_SAVED_PWD_KEY, JSON.stringify(zhu_accounts));
    localStorage.setItem('zhu_remember_username', zhu_username);
  }

  function zhu_remove_account(zhu_username) {
    var zhu_accounts = zhu_get_saved_accounts();
    if (zhu_accounts[zhu_username]) {
      delete zhu_accounts[zhu_username];
      localStorage.setItem(ZHU_SAVED_PWD_KEY, JSON.stringify(zhu_accounts));
    }
    if (localStorage.getItem('zhu_remember_username') === zhu_username) {
      localStorage.removeItem('zhu_remember_username');
    }
  }

  // 按当前用户名回填已保存的密码
  function zhu_fill_saved_password() {
    var zhu_username = zhu_username_input.value.trim();
    var zhu_accounts = zhu_get_saved_accounts();
    if (zhu_username && zhu_accounts[zhu_username]) {
      zhu_password_input.value = zhu_decode_pwd(zhu_accounts[zhu_username]);
      zhu_remember_input.checked = true;
    }
  }

  // 进入页面：回填上次用户名，并自动填上对应密码
  var zhu_saved_username = localStorage.getItem('zhu_remember_username') || '';
  if (zhu_saved_username) {
    zhu_username_input.value = zhu_saved_username;
    zhu_fill_saved_password();
  }
  // 输入或离开用户名输入框时，自动回填该用户名保存的密码
  zhu_username_input.addEventListener('input', zhu_fill_saved_password);
  zhu_username_input.addEventListener('blur', zhu_fill_saved_password);

  /* ==================== 6. 提交：校验 → POST /api/user/login → 跳转 ==================== */
  function zhu_set_loading(zhu_on) {
    zhu_submitting = zhu_on;
    zhu_submit_btn.disabled = zhu_on;
    zhu_submit_btn.innerHTML = zhu_on ? '登录中…' : zhu_submit_btn_html;
  }

  zhu_form.addEventListener('submit', function (zhu_e) {
    zhu_e.preventDefault();
    if (zhu_submitting) return; // 防重复提交

    var zhu_username = zhu_username_input.value.trim();
    var zhu_password = zhu_password_input.value;
    var zhu_captcha = zhu_captcha_input.value.trim();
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

    // 3) 图形验证码：与画布字符串忽略大小写比对，错误自动重绘
    if (!zhu_captcha) {
      zhu_set_err(zhu_captcha_err, '请输入验证码', zhu_captcha_input);
      zhu_ok = false;
    } else if (zhu_captcha.toLowerCase() !== zhu_captcha_code.toLowerCase()) {
      zhu_set_err(zhu_captcha_err, '验证码不正确，请重新输入', zhu_captcha_input);
      zhu_refresh_captcha(); // 错则自动重绘
      zhu_ok = false;
    } else {
      zhu_set_err(zhu_captcha_err, '', zhu_captcha_input);
    }

    if (!zhu_ok) return;

    zhu_set_loading(true);
    zhu_server_err.textContent = '';

    zhu_fetch('/api/user/login', {
      method: 'POST',
      body: JSON.stringify({ zhu_username: zhu_username, zhu_password: zhu_password })
    }).then(function (zhu_res) {
      if (zhu_res && zhu_res.code === 0 && zhu_res.data && zhu_res.data.token) {
        // 登录成功（响应结构见 zhu_common.js 的 console.log：[接口] /api/user/login {...}）
        console.log('[登录] 登录成功：', zhu_res.data);

        // 存登录态
        localStorage.setItem('zhu_token', zhu_res.data.token);
        localStorage.setItem('zhu_username',
          (zhu_res.data.zhu_user && zhu_res.data.zhu_user.zhu_username) || zhu_username);

        // 记住密码（勾选则保存该用户名的密码，未勾选则清除该用户名的记录）
        if (zhu_remember_input.checked) {
          zhu_save_account(zhu_username, zhu_password);
        } else {
          zhu_remove_account(zhu_username);
        }

        zhu_toast('登录成功');

        // 跳转回登录前记录的页面（用完即删），否则回首页
        var zhu_redirect = localStorage.getItem('zhu_redirect_after_login');
        if (zhu_redirect) localStorage.removeItem('zhu_redirect_after_login');
        setTimeout(function () {
          location.href = zhu_redirect || 'index.html';
        }, 800);
      } else {
        // 登录失败：行内展示服务端 msg（如「用户名或密码错误」），验证码重绘
        console.error('[登录] 登录失败：', zhu_res);
        zhu_server_err.textContent = (zhu_res && zhu_res.msg) || '登录失败，请稍后重试';
        zhu_refresh_captcha();
        zhu_set_loading(false);
      }
    }).catch(function (zhu_err) {
      // zhu_fetch 内部已兜底，此分支为双保险
      console.error('[登录] 请求异常：', zhu_err);
      zhu_server_err.textContent = '网络请求失败，请稍后重试';
      zhu_set_loading(false);
    });
  });
})();
