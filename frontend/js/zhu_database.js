/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  数据库连接测试逻辑：表单提交 → fetch POST /api/db-test → 渲染结果 + console 输出
*/
(function () {
  var zhu_api = 'http://localhost:8206/api/db-test';

  function zhu_render(zhu_resp) {
    var zhu_el = document.getElementById('zhu_db_result');
    var zhu_json = document.getElementById('zhu_db_json');
    zhu_json.textContent = JSON.stringify(zhu_resp, null, 2);

    if (zhu_resp.code === 0) {
      var d = zhu_resp.data || {};
      zhu_el.className = 'zhu_db_result zhu_db_ok';
      zhu_el.innerHTML = '连接成功！MySQL 版本：' + (d.zhu_version || '-') +
        '<br>项目数据库：' + (d.zhu_database || '-') +
        '<br>可见数据库：' + (d.zhu_databases || []).join('、');
    } else {
      zhu_el.className = 'zhu_db_result zhu_db_err';
      zhu_el.textContent = '连接失败：' + (zhu_resp.msg || '未知错误');
    }
  }

  function zhu_test_db(zhu_event) {
    if (zhu_event) zhu_event.preventDefault();
    var zhu_user = document.getElementById('zhu_db_user').value.trim();
    var zhu_pass = document.getElementById('zhu_db_pass').value;
    var zhu_host = document.getElementById('zhu_db_host').value.trim() || 'localhost';
    var zhu_el = document.getElementById('zhu_db_result');
    zhu_el.className = 'zhu_db_result zhu_db_loading';
    zhu_el.textContent = '正在测试连接……';
    console.log('[db-test] 请求：POST ' + zhu_api, { zhu_user: zhu_user, zhu_host: zhu_host });

    fetch(zhu_api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zhu_user: zhu_user, zhu_pass: zhu_pass, zhu_host: zhu_host })
    })
      .then(function (r) { return r.json(); })
      .then(function (zhu_resp) {
        console.log('[db-test] 响应：', zhu_resp);
        zhu_render(zhu_resp);
      })
      .catch(function (zhu_err) {
        console.error('[db-test] 请求失败：', zhu_err);
        zhu_render({ code: -1, msg: '无法访问后端服务（' + zhu_err.message + '），请确认服务已启动', data: null });
      });
  }

  document.getElementById('zhu_db_form').addEventListener('submit', zhu_test_db);
})();
