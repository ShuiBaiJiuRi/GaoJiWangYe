/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  Canvas 绿色粒子背景动画（全站共用：粒子漂浮 + 近距连线）
*/
(function () {
  var zhu_canvas = document.getElementById('zhu_canvas');
  if (!zhu_canvas) return;
  var zhu_ctx = zhu_canvas.getContext('2d');
  var zhu_colors = ['255,255,255', '225,225,225', '200,200,200', '240,240,240'];
  var zhu_particles = [];

  function zhu_init() {
    zhu_particles = [];
    var zhu_count = Math.min(90, Math.floor(zhu_canvas.width * zhu_canvas.height / 16000));
    for (var i = 0; i < zhu_count; i++) {
      zhu_particles.push({
        x: Math.random() * zhu_canvas.width,
        y: Math.random() * zhu_canvas.height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        r: 1.5 + Math.random() * 2.5,
        c: zhu_colors[Math.floor(Math.random() * zhu_colors.length)]
      });
    }
  }

  function zhu_resize() {
    zhu_canvas.width = window.innerWidth;
    zhu_canvas.height = window.innerHeight;
    zhu_init();
  }

  function zhu_draw() {
    zhu_ctx.clearRect(0, 0, zhu_canvas.width, zhu_canvas.height);
    for (var i = 0; i < zhu_particles.length; i++) {
      var p = zhu_particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > zhu_canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > zhu_canvas.height) p.vy *= -1;

      zhu_ctx.beginPath();
      zhu_ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      zhu_ctx.fillStyle = 'rgba(' + p.c + ',.22)';
      zhu_ctx.fill();

      for (var j = i + 1; j < zhu_particles.length; j++) {
        var q = zhu_particles[j];
        var dx = p.x - q.x;
        var dy = p.y - q.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < 110) {
          zhu_ctx.beginPath();
          zhu_ctx.moveTo(p.x, p.y);
          zhu_ctx.lineTo(q.x, q.y);
          zhu_ctx.strokeStyle = 'rgba(' + p.c + ',' + (0.35 * (1 - d / 110)).toFixed(3) + ')';
          zhu_ctx.lineWidth = 1;
          zhu_ctx.stroke();
        }
      }
    }
    requestAnimationFrame(zhu_draw);
  }

  window.addEventListener('resize', zhu_resize);
  zhu_resize();
  requestAnimationFrame(zhu_draw);
})();
