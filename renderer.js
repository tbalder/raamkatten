(function () {
  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d');
  var P = 2, W = 0, H = 0;
  var world = null;
  var cursor = { x: -9999, y: -9999 };
  var interactive = false;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.55 : 1;
  var pending = [];

  function bounds(w, h, mode) {
    var y1 = h - 1;
    return { x0: 18, x1: w - 18, y0: mode === 'bottom' ? Math.max(34, y1 - 22) : 30, y1: y1 };
  }

  function layout() {
    W = Math.max(60, Math.ceil(window.innerWidth / P));
    H = Math.max(60, Math.ceil(window.innerHeight / P));
    cv.width = W; cv.height = H;
    cv.style.width = (W * P) + 'px';
    cv.style.height = (H * P) + 'px';
    if (world) world.resize(W, H);
  }

  function toLow(x, y) { return { x: x / P, y: y / P }; }

  function apply(cfg) {
    P = cfg.size || 2;
    layout();
    if (!world) {
      world = CatWorld.create({ W: W, H: H, bounds: bounds, calm: calm, follow: cfg.follow, followRange: [40, 150] });
      world.mode = cfg.mode;
      world.setCount(cfg.count, false);
      pending.splice(0).forEach(handle);
    }
    world.mode = cfg.mode;
    world.follow = cfg.follow;
    world.refit();
  }

  function handle(item) {
    var cmd = item[0], data = item[1];
    if (cmd === 'config') return apply(data);
    if (!world) { pending.push(item); return; }
    if (cmd === 'cursor') {
      var onScreen = data.x >= 0 && data.y >= 0 && data.x < window.innerWidth && data.y < window.innerHeight;
      cursor = data;
      var p = toLow(data.x, data.y);
      world.setPointer(p.x, p.y, onScreen);
      if (!world.dragging()) {
        var h = onScreen && world.hit(p.x, p.y);
        if (h !== interactive) { interactive = h; window.catApi.setInteractive(h); }
      }
    } else if (cmd === 'setcount') world.setCount(data, true);
    else if (cmd === 'zoom') world.zoomies();
    else if (cmd === 'sleep') world.sleepAll();
    else if (cmd === 'cleartoys') world.clearToys();
    else if (cmd === 'toy') {
      if (data.x === undefined) world.dropToy(data.kind);
      else { var q = toLow(data.x, data.y); world.dropToy(data.kind, q.x, q.y); }
    }
  }

  window.catApi.onCommand(function (cmd, data) { handle([cmd, data]); });

  // Slepen en aaien werkt alleen als de muis boven een kat of speeltje hangt (dan staat het venster even "aan").
  window.addEventListener('mousedown', function (e) {
    if (!world || e.button !== 0) return;
    var p = toLow(e.clientX, e.clientY);
    world.down(p.x, p.y);
  });
  window.addEventListener('mousemove', function (e) {
    if (!world || !world.dragging()) return;
    var p = toLow(e.clientX, e.clientY);
    world.move(p.x, p.y);
  });
  window.addEventListener('mouseup', function () {
    if (!world) return;
    world.up();
  });
  window.addEventListener('resize', layout);

  var last = performance.now() / 1000;
  function frame() {
    var now = performance.now() / 1000;
    var dt = Math.min(0.05, now - last);
    last = now;
    if (world) {
      world.update(dt, now);
      ctx.clearRect(0, 0, W, H);
      world.draw(ctx, now, { z: '#7aa2ff', heart: '#ff5c8a' });
    }
    requestAnimationFrame(frame);
  }
  frame();
})();
