/* CatWorld: pixel-art katten, speelgoed en gedrag. Werkt in een webpagina en in Electron.
   Alle coordinaten zijn "lage resolutie" pixels: 1 pixel in de wereld = 1 pixel in de sprite. */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  var EAR = '#e9a3b0';
  var NOSE = '#e58a9b';

  var COATS = [
    { b: '#d98a3d', d: '#b5651d', l: '#f6dcb4', eye: '#2b1a0a', o: '#4a2a12', stripe: true },
    { b: '#9aa0aa', d: '#6b727d', l: '#dfe3e8', eye: '#1a1d22', o: '#363b44', stripe: true },
    { b: '#33333d', d: '#202027', l: '#55555f', eye: '#f2d04a', o: '#0c0c10', stripe: false },
    { b: '#f2ebe0', d: '#d3c7b5', l: '#ffffff', eye: '#1a1d22', o: '#6b5d4c', stripe: false },
    { b: '#86613f', d: '#5c4129', l: '#c29d78', eye: '#1a1d22', o: '#2e1f12', stripe: true },
    { b: '#c4bdb0', d: '#948c7e', l: '#ebe6dc', eye: '#1a1d22', o: '#4d473d', stripe: true }
  ];

  /* ---------- pixel raster ---------- */

  function Grid(w, h) {
    this.w = w; this.h = h;
    this.c = new Array(w * h);
    for (var i = 0; i < this.c.length; i++) this.c[i] = null;
  }
  Grid.prototype.set = function (x, y, col) {
    x = Math.round(x) + 1; y = Math.round(y) + 1;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.c[y * this.w + x] = col;
  };
  Grid.prototype.rect = function (x0, y0, x1, y1, col) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) this.set(x, y, col);
  };
  Grid.prototype.ell = function (cx, cy, rx, ry, col) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, col);
      }
    }
  };
  Grid.prototype.tri = function (ax, ay, bx, by, cx, cy, col) {
    var minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx));
    var miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
    function s(px, py, x1, y1, x2, y2) { return (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2); }
    for (var y = miny; y <= maxy; y++) {
      for (var x = minx; x <= maxx; x++) {
        var px = x + 0.5, py = y + 0.5;
        var d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx, cy), d3 = s(px, py, cx, cy, ax, ay);
        var neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(neg && pos)) this.set(x, y, col);
      }
    }
  };
  Grid.prototype.line = function (x0, y0, x1, y1, col, th) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (;;) {
      this.set(x0, y0, col);
      if (th > 1) { if (dx >= dy) this.set(x0, y0 + 1, col); else this.set(x0 + 1, y0, col); }
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  function mkCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function outlined(g, outline) {
    var w = g.w, h = g.h, src = g.c, out = src.slice();
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = y * w + x;
        if (src[i] !== null) continue;
        if ((x > 0 && src[i - 1] !== null) || (x < w - 1 && src[i + 1] !== null) ||
            (y > 0 && src[i - w] !== null) || (y < h - 1 && src[i + w] !== null)) out[i] = outline;
      }
    }
    return out;
  }

  function bake(g, outline) {
    var cells = outlined(g, outline);
    var cv = mkCanvas(g.w, g.h), cx = cv.getContext('2d');
    for (var y = 0; y < g.h; y++) {
      for (var x = 0; x < g.w; x++) {
        var col = cells[y * g.w + x];
        if (col !== null) { cx.fillStyle = col; cx.fillRect(x, y, 1, 1); }
      }
    }
    return cv;
  }

  /* ---------- kat sprites (32 x 25 pixels, kijkt naar rechts, voeten op rij 24) ---------- */

  function head(g, co, cx, cy, eyes) {
    g.tri(cx - 4, cy - 2.5, cx - 3, cy - 7.5, cx, cy - 3.5, co.b);
    g.tri(cx, cy - 3.5, cx + 3, cy - 7.5, cx + 4, cy - 2.5, co.b);
    g.ell(cx, cy, 4.8, 4.3, co.b);
    g.set(cx - 3, cy - 5, EAR);
    g.set(cx + 2, cy - 5, EAR);
    g.ell(cx + 2.5, cy + 2.5, 2.2, 1.5, co.l);
    if (eyes === 'open') {
      g.set(cx + 2, cy - 1, co.eye);
      g.set(cx + 2, cy, co.eye);
    } else {
      g.set(cx + 1, cy, co.o);
      g.set(cx + 2, cy, co.o);
    }
    g.set(cx + 4, cy + 1, NOSE);
  }

  function stripes(g, co, pts) {
    if (!co.stripe) return;
    for (var i = 0; i < pts.length; i++) g.set(pts[i][0], pts[i][1], co.d);
  }

  function gWalk(co, f) {
    var g = new Grid(34, 28);
    var sw = [-2, 0, 2, 0][f], wag = [0, 1, 0, -1][f];
    g.line(8, 15, 6, 13, co.b, 2);
    g.line(6, 13, 5, 10, co.b, 2);
    g.line(5, 10, 4 + wag, 7, co.b, 2);
    g.line(12, 18, 12 - sw, 24, co.d, 2);
    g.line(19, 18, 19 + sw, 24, co.d, 2);
    g.ell(15, 15.5, 8.5, 4.3, co.b);
    g.ell(15.5, 18, 6, 1.5, co.l);
    stripes(g, co, [[11, 12], [11, 13], [14, 12], [14, 13], [17, 12], [17, 13]]);
    g.line(9, 18, 9 + sw, 24, co.b, 2);
    g.line(22, 18, 22 - sw, 24, co.b, 2);
    head(g, co, 25, 11, 'open');
    return g;
  }

  function gSit(co, tf, blink) {
    var g = new Grid(34, 28);
    g.rect(4, 23, 10, 24, co.b);
    g.rect(3, 24 - (2 + tf * 2), 4, 24, co.b);
    g.ell(12, 20, 6, 4.8, co.b);
    g.ell(15.5, 14.5, 4.6, 8.5, co.b);
    g.rect(16, 20, 17, 24, co.d);
    g.rect(19, 20, 20, 24, co.b);
    g.ell(18.5, 15, 1.8, 5, co.l);
    stripes(g, co, [[9, 17], [9, 18], [12, 16], [12, 17]]);
    head(g, co, 18, 8, blink ? 'closed' : 'open');
    return g;
  }

  function gGroom(co, f) {
    var g = new Grid(34, 28);
    g.rect(4, 23, 10, 24, co.b);
    g.rect(3, 22, 4, 24, co.b);
    g.ell(12, 20, 6, 4.8, co.b);
    g.ell(15.5, 15.5, 4.6, 8, co.b);
    g.rect(16, 20, 17, 24, co.d);
    g.rect(19, 20, 20, 24, co.b);
    g.ell(18.5, 16, 1.8, 4.5, co.l);
    stripes(g, co, [[9, 17], [9, 18], [12, 16], [12, 17]]);
    head(g, co, 20, 11, 'closed');
    g.ell(24, f ? 14 : 10, 1.6, 2.6, co.b);
    return g;
  }

  function gSleep(co, f) {
    var g = new Grid(34, 28);
    g.ell(14, 20, 10.5, 4.2 + f * 0.7, co.b);
    stripes(g, co, [[9, 17], [9, 18], [12, 16], [12, 17], [15, 16], [15, 17], [18, 16], [18, 17]]);
    g.line(5, 22, 12, 24, co.d, 1);
    g.rect(12, 24, 22, 24, co.d);
    head(g, co, 26, 20, 'closed');
    return g;
  }

  function gCrouch(co, f) {
    var g = new Grid(34, 28);
    g.line(5, 17, 4 + f * 2, 10, co.b, 2);
    g.ell(15, 21, 8.5, 3.5, co.b);
    g.ell(9, 19.5, 4.5, 4.8, co.b);
    g.rect(10, 22, 11, 24, co.b);
    g.rect(21, 22, 22, 24, co.d);
    g.rect(24, 22, 25, 24, co.b);
    stripes(g, co, [[12, 18], [12, 19], [15, 18], [15, 19]]);
    head(g, co, 26, 20, 'open');
    return g;
  }

  function catSprite(g, co) { return { c: bake(g, co.o), ax: 17, ay: 25 }; }

  function buildCoat(co) {
    var SP = { walk: [], sit: [], groom: [], sleep: [], crouch: [] };
    for (var f = 0; f < 4; f++) SP.walk.push(catSprite(gWalk(co, f), co));
    SP.sit = [catSprite(gSit(co, 0, false), co), catSprite(gSit(co, 1, false), co),
              catSprite(gSit(co, 0, true), co), catSprite(gSit(co, 1, true), co)];
    SP.groom = [catSprite(gGroom(co, 0), co), catSprite(gGroom(co, 1), co)];
    SP.sleep = [catSprite(gSleep(co, 0), co), catSprite(gSleep(co, 1), co)];
    SP.crouch = [catSprite(gCrouch(co, 0), co), catSprite(gCrouch(co, 1), co)];
    return SP;
  }

  /* ---------- speelgoed sprites ---------- */

  function toyDef(aw, ah, outline, draw) {
    var g = new Grid(aw + 2, ah + 2);
    draw(g);
    return { c: bake(g, outline), ax: Math.floor(aw / 2) + 1, ay: ah, hw: aw / 2, h: ah };
  }

  function buildToys() {
    var T = {};
    T.ball = toyDef(8, 8, '#5a1d12', function (g) {
      g.ell(4, 4, 4, 4, '#e8553d');
      g.set(2, 2, '#ffc2b3'); g.set(3, 2, '#ffc2b3');
      g.rect(1, 5, 6, 5, '#c13a25');
    });
    T.yarn = toyDef(14, 10, '#1f2a63', function (g) {
      g.ell(5, 5, 5, 5, '#5f7fe3');
      g.line(1, 3, 8, 7, '#3f58b8', 1);
      g.line(2, 7, 8, 2, '#3f58b8', 1);
      g.line(9, 9, 13, 9, '#5f7fe3', 1);
    });
    T.mouse = toyDef(15, 7, '#3b3b42', function (g) {
      g.ell(8, 4, 4.5, 2.6, '#9b9ba2');
      g.ell(10, 1.5, 1.4, 1.4, EAR);
      g.set(12, 4, NOSE);
      g.set(11, 3, '#15151a');
      g.line(4, 5, 0, 4, EAR, 1);
    });
    T.fish = toyDef(16, 8, '#1d4a73', function (g) {
      g.ell(7, 4, 5.5, 3, '#6fb6e8');
      g.tri(11, 4, 15, 0, 15, 7, '#4f95cc');
      g.rect(4, 5, 9, 5, '#a8d8f5');
      g.set(3, 3, '#0e1f33');
    });
    var back = new Grid(36, 18);
    back.rect(2, 0, 31, 6, '#7a5530');
    var front = new Grid(36, 18);
    front.rect(0, 6, 33, 15, '#b98a56');
    front.rect(0, 6, 33, 7, '#d6a96e');
    front.rect(14, 8, 19, 15, '#caa267');
    front.rect(0, 15, 33, 15, '#97703f');
    T.box = { c: bake(front, '#3a2814'), back: bake(back, '#3a2814'), ax: 18, ay: 16, hw: 17, h: 16 };
    return T;
  }

  var bitmapCache = {};
  var GLYPHS = {
    heart: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
    z: ['xxxxx', '...x.', '..x..', '.x...', 'xxxxx']
  };
  function glyph(kind, color) {
    var key = kind + color;
    if (bitmapCache[key]) return bitmapCache[key];
    var rows = GLYPHS[kind];
    var cv = mkCanvas(rows[0].length, rows.length), cx = cv.getContext('2d');
    cx.fillStyle = color;
    for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) if (rows[y][x] === 'x') cx.fillRect(x, y, 1, 1);
    bitmapCache[key] = cv;
    return cv;
  }

  var SPR = null;
  function sprites() {
    if (SPR) return SPR;
    SPR = { coats: COATS.map(buildCoat), toys: buildToys() };
    return SPR;
  }

  function putSprite(ctx, spr, x, y, flip, lift, canvas) {
    var c = canvas || spr.c;
    var px = Math.round(x), py = Math.round(y - spr.ay - lift);
    if (flip) {
      ctx.save();
      ctx.translate(px, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(c, -spr.ax, py);
      ctx.restore();
    } else {
      ctx.drawImage(c, px - spr.ax, py);
    }
  }

  /* ---------- wereld ---------- */

  var BUSY = { stalk: 1, crouch: 1, pounce: 1, 'goto': 1, eat: 1, inbox: 1 };
  var TOY_LIMIT = 14;

  function create(opts) {
    opts = opts || {};
    var S = sprites();
    var W = opts.W || 300, H = opts.H || 200;
    var calm = opts.calm || 1;
    var rng = opts.followRange || [60, 260];
    var w = { mode: 'free', follow: opts.follow !== false, tool: null, now: 0 };
    var cats = [], toys = [], hearts = [];
    var ptr = { x: 0, y: 0, ty: 0, active: false };
    var zoomUntil = 0;
    var drag = null;

    function bounds() { return opts.bounds(W, H, w.mode); }

    function makeCat(x, y, air) {
      var c = {
        x: x, y: y, tx: x, ty: y,
        dir: Math.random() < 0.5 ? -1 : 1,
        state: 'sit', t: rand(1, 4),
        ci: Math.floor(Math.random() * COATS.length),
        ph: rand(0, 40), tail: rand(0, TAU),
        hop: air ? rand(20, 60) : 0, hv: 0,
        pet: 0, speed: rand(0.8, 1.2), curious: Math.random(),
        look: rand(0.2, 1.2), cool: 0, target: null, pvx: 0, pvy: 0
      };
      pick(c);
      return c;
    }

    function pick(c) {
      var B = bounds(), r = Math.random();
      if (r < 0.5) {
        c.state = 'walk';
        c.tx = clamp(c.x + rand(-140, 140), B.x0, B.x1);
        c.ty = clamp(c.y + rand(-35, 35), B.y0, B.y1);
      } else if (r < 0.72) {
        c.state = 'sit'; c.t = rand(2, 6);
        if (Math.random() < 0.4) c.dir *= -1;
      } else if (r < 0.9) {
        c.state = 'sleep'; c.t = rand(7, 18);
      } else {
        c.state = 'groom'; c.t = rand(2.5, 5);
      }
    }

    function moveToward(c, tx, ty, spd, dt) {
      var dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      if (d < 0.8) return true;
      var step = Math.min(d, spd * dt);
      c.x += dx / d * step;
      c.y += dy / d * step;
      if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1;
      c.ph += dt * Math.min(14, spd / 3.2);
      return d <= step + 0.4;
    }

    function leaveBox(c) {
      var box = c.target;
      if (box && box.occ === c) box.occ = null;
      c.state = 'sit'; c.t = 1;
      if (box) {
        var B = bounds();
        c.x = clamp(box.x + (Math.random() < 0.5 ? -24 : 24), B.x0, B.x1);
        c.y = clamp(box.y + 3, B.y0, B.y1);
      }
      c.cool = rand(6, 14);
      c.target = null;
    }

    function releaseCat(c) {
      if (c.state === 'inbox' && c.target && c.target.occ === c) c.target.occ = null;
    }

    function dropToy(kind, x, y) {
      var B = bounds();
      if (!S.toys[kind]) return null;
      if (x === undefined || y === undefined || x === null) { x = rand(B.x0 + 20, B.x1 - 20); y = rand(B.y0, B.y1); }
      var o = { kind: kind, x: clamp(x, B.x0, B.x1), y: clamp(y, B.y0, B.y1), vx: 0, vy: 0, z: kind === 'box' ? 0 : 14, vz: 0, held: false, occ: null, dead: false };
      if (toys.length >= TOY_LIMIT) removeToy(toys[0]);
      toys.push(o);
      return o;
    }

    function removeToy(o) {
      o.dead = true;
      if (o.occ) { leaveBox(o.occ); }
      var i = toys.indexOf(o);
      if (i >= 0) toys.splice(i, 1);
    }

    function updateToy(o, dt, B) {
      if (o.held || o.kind === 'fish' || o.kind === 'box') return;
      o.x += o.vx * dt; o.y += o.vy * dt;
      var f = Math.pow(o.kind === 'yarn' ? 0.08 : o.kind === 'mouse' ? 0.0005 : 0.18, dt);
      o.vx *= f; o.vy *= f;
      if (o.z > 0 || o.vz !== 0) {
        o.z += o.vz * dt; o.vz -= 320 * dt;
        if (o.z <= 0) { o.z = 0; if (o.vz < -50) o.vz = -o.vz * 0.45; else o.vz = 0; }
      }
      if (o.x < B.x0) { o.x = B.x0; o.vx = Math.abs(o.vx) * 0.7; }
      if (o.x > B.x1) { o.x = B.x1; o.vx = -Math.abs(o.vx) * 0.7; }
      if (o.y < B.y0) { o.y = B.y0; o.vy = Math.abs(o.vy) * 0.7; }
      if (o.y > B.y1) { o.y = B.y1; o.vy = -Math.abs(o.vy) * 0.7; }
      if (Math.hypot(o.vx, o.vy) < 3) { o.vx = 0; o.vy = 0; }
    }

    function considerToys(c) {
      var best = null, bd = 1e9;
      for (var i = 0; i < toys.length; i++) {
        var o = toys[i];
        if (o.kind === 'box' && o.occ) continue;
        var d = Math.hypot(o.x - c.x, o.y - c.y);
        if (d > 260 || d >= bd) continue;
        var p = o.kind === 'fish' ? 0.8 : o.kind === 'box' ? 0.35 : 0.5 * (0.4 + c.curious);
        if (Math.random() < p) { best = o; bd = d; }
      }
      if (best) {
        c.target = best;
        c.state = (best.kind === 'fish' || best.kind === 'box') ? 'goto' : 'stalk';
      }
    }

    function petCat(c) {
      c.pet = 1.6;
      if (c.state === 'sleep' || c.state === 'walk' || c.state === 'chase') { c.state = 'sit'; c.t = rand(2, 4); }
      if (calm === 1) c.hv = 130;
      for (var k = 0; k < 3; k++) hearts.push({ x: c.x + rand(-6, 6), y: c.y - 24, life: 1.2, o: rand(0, 6) });
    }

    w.update = function (dt, t) {
      w.now = t;
      var B = bounds(), zoomOn = t < zoomUntil;
      for (var k = 0; k < toys.length; k++) updateToy(toys[k], dt, B);

      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        c.tail += dt * (c.state === 'sleep' ? 0.6 : c.state === 'zoom' ? 9 : 3.2);
        if (c.hop > 0 || c.hv > 0) {
          c.hop += c.hv * dt; c.hv -= 600 * dt;
          if (c.hop < 0) { c.hop = 0; c.hv = 0; }
        }
        if (c.pet > 0) c.pet -= dt;
        if (c.cool > 0) c.cool -= dt;

        if (c.target && c.target.dead) {
          c.target = null;
          if (BUSY[c.state]) { c.state = 'sit'; c.t = rand(0.5, 2); }
        }

        if (zoomOn) {
          if (c.state === 'inbox') leaveBox(c);
          c.target = null;
          if (c.state !== 'zoom') { c.state = 'zoom'; c.t = 0; }
        } else if (c.state === 'zoom') {
          c.state = 'sit'; c.t = rand(0.6, 2.5);
        }

        var idle = c.state === 'walk' || c.state === 'sit' || c.state === 'groom' || c.state === 'sleep' ||
                   c.state === 'watch' || c.state === 'chase';

        if (idle && !zoomOn && w.follow && ptr.active && c.pet <= 0) {
          var px = ptr.x - c.x, py = ptr.ty - c.y, pd = Math.hypot(px, py);
          var range = rng[0] + c.curious * (rng[1] - rng[0]);
          if (pd < range && (c.state !== 'sleep' || pd < 45)) {
            if (pd > 20) c.state = 'chase';
            else { c.state = 'watch'; c.dir = px >= 0 ? 1 : -1; }
          } else if (c.state === 'chase' || c.state === 'watch') {
            c.state = 'sit'; c.t = rand(1, 3);
          }
        } else if (c.state === 'chase' || c.state === 'watch') {
          c.state = 'sit'; c.t = rand(0.5, 2);
        }

        if (!zoomOn && toys.length && c.cool <= 0 && (c.state === 'walk' || c.state === 'sit' || c.state === 'groom')) {
          c.look -= dt;
          if (c.look <= 0) { c.look = rand(0.5, 1.3); considerToys(c); }
        }

        var o = c.target;
        switch (c.state) {
          case 'chase':
            moveToward(c, ptr.x, ptr.ty, 55 * c.speed * calm, dt);
            break;
          case 'zoom':
            c.t -= dt;
            if (c.t <= 0) {
              c.tx = rand(B.x0, B.x1); c.ty = rand(B.y0, B.y1); c.t = rand(0.4, 0.9);
            }
            if (calm === 1 && c.hop === 0 && Math.random() < dt * 1.2) c.hv = 130;
            moveToward(c, c.tx, c.ty, 120 * c.speed * calm, dt);
            break;
          case 'walk':
            if (moveToward(c, c.tx, c.ty, 22 * c.speed * calm, dt)) pick(c);
            break;
          case 'watch':
            break;
          case 'stalk':
            if (!o) { c.state = 'sit'; c.t = 1; break; }
            if (Math.hypot(o.x - c.x, o.y - c.y) <= 36) {
              c.state = 'crouch'; c.t = rand(0.55, 1.1);
              c.dir = o.x >= c.x ? 1 : -1;
            } else {
              moveToward(c, o.x, o.y, 38 * c.speed * calm, dt);
            }
            break;
          case 'crouch':
            if (!o) { c.state = 'sit'; c.t = 1; break; }
            c.dir = o.x >= c.x ? 1 : -1;
            c.t -= dt;
            if (c.t <= 0) {
              c.state = 'pounce'; c.t = 0.32;
              c.pvx = (o.x - c.x) / 0.32; c.pvy = (o.y - c.y) / 0.32;
            }
            break;
          case 'pounce':
            c.t -= dt;
            c.x += c.pvx * dt; c.y += c.pvy * dt;
            c.ph = 1;
            if (calm === 1) { c.hop = Math.sin(clamp(1 - c.t / 0.32, 0, 1) * Math.PI) * 9; c.hv = 0; }
            if (c.t <= 0) {
              c.hop = 0; c.hv = 0;
              if (o && !o.held && Math.hypot(o.x - c.x, o.y - c.y) < 22) {
                var ang = Math.atan2(o.y - c.y, o.x - c.x) + rand(-0.4, 0.4);
                var kick = rand(70, 140);
                o.vx += Math.cos(ang) * kick; o.vy += Math.sin(ang) * kick * 0.5;
                o.vz = rand(60, 110);
              }
              c.state = 'sit'; c.t = rand(0.2, 0.6); c.look = 0.15;
            }
            break;
          case 'goto':
            if (!o) { c.state = 'sit'; c.t = 1; break; }
            if (o.kind === 'box' && o.occ && o.occ !== c) { c.target = null; c.state = 'sit'; c.t = 1; break; }
            if (moveToward(c, o.x, o.y, 30 * c.speed * calm, dt)) {
              if (o.kind === 'fish') { c.state = 'eat'; c.t = rand(2.2, 3.5); c.dir = 1; }
              else { o.occ = c; c.state = 'inbox'; c.t = rand(10, 28); c.dir = 1; }
            }
            break;
          case 'eat':
            if (!o) { c.state = 'sit'; c.t = 1; break; }
            c.t -= dt;
            if (c.t <= 0) {
              removeToy(o);
              c.target = null; c.state = 'sit'; c.t = rand(1, 3);
              hearts.push({ x: c.x, y: c.y - 24, life: 1.2, o: rand(0, 6) });
            }
            break;
          case 'inbox':
            if (!o) { c.state = 'sit'; c.t = 1; break; }
            c.x = o.x; c.y = o.y;
            c.t -= dt;
            if (c.t <= 0) leaveBox(c);
            break;
          default:
            c.t -= dt;
            if (c.t <= 0) pick(c);
        }
      }

      for (var h = hearts.length - 1; h >= 0; h--) {
        var p = hearts[h];
        p.y -= 14 * dt;
        p.x += Math.sin(p.y * 0.2 + p.o) * 4 * dt;
        p.life -= dt * 0.8;
        if (p.life <= 0) hearts.splice(h, 1);
      }
    };

    function catSpriteFor(c, t) {
      var SP = S.coats[c.ci];
      switch (c.state) {
        case 'sleep': return SP.sleep[((t * 1.5 + c.ph) % 2) < 1 ? 0 : 1];
        case 'sit': case 'watch': case 'inbox':
          var blink = ((t + c.ph * 0.37) % 4.3) < 0.14;
          return SP.sit[(blink ? 2 : 0) + (Math.sin(c.tail) > 0 ? 1 : 0)];
        case 'groom': case 'eat': return SP.groom[Math.floor(t * 4 + c.ph) % 2];
        case 'crouch': return SP.crouch[Math.floor(t * 10) % 2];
        case 'pounce': return SP.walk[1];
        default: return SP.walk[Math.floor(c.ph) % 4];
      }
    }

    function drawShadow(ctx, x, y, hw) {
      x = Math.round(x); y = Math.round(y);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x - hw, y, hw * 2, 1);
      ctx.fillRect(x - hw + 2, y + 1, hw * 2 - 4, 1);
    }

    function drawCat(ctx, c, t, tok) {
      drawShadow(ctx, c.x, c.y, c.state === 'sleep' ? 11 : 9);
      putSprite(ctx, { ax: 17, ay: 25 }, c.x, c.y, c.dir < 0, c.hop, catSpriteFor(c, t).c);
      if (c.state === 'sleep') {
        ctx.globalAlpha = 1;
        for (var k = 0; k < 2; k++) {
          var ph = (t * 0.35 + k * 0.5 + c.ph) % 1;
          ctx.globalAlpha = 1 - ph;
          ctx.drawImage(glyph('z', tok.z), Math.round(c.x + c.dir * (13 + ph * 6)) - 2, Math.round(c.y - 18 - ph * 10));
        }
        ctx.globalAlpha = 1;
      }
    }

    function drawToy(ctx, o, t, tok) {
      var def = S.toys[o.kind];
      drawShadow(ctx, o.x, o.y, Math.max(3, Math.round(def.hw * 0.6)));
      if (o.kind === 'box') {
        putSprite(ctx, def, o.x, o.y, false, 0, def.back);
        if (o.occ) {
          var c = o.occ;
          var SP = S.coats[c.ci];
          var blink = ((t + c.ph * 0.37) % 4.3) < 0.14 || (t * 0.3 + c.ph) % 5 < 1.2;
          putSprite(ctx, SP.sit[0], o.x, o.y - 3, false, 0, SP.sit[blink ? 2 : 0].c);
        }
        putSprite(ctx, def, o.x, o.y, false, 0, def.c);
      } else {
        putSprite(ctx, def, o.x, o.y, false, o.z, def.c);
      }
    }

    var list = [];
    w.draw = function (ctx, t, tok) {
      tok = tok || {};
      tok.z = tok.z || '#7aa2ff';
      tok.heart = tok.heart || '#ff5c8a';
      list.length = 0;
      var i;
      for (i = 0; i < cats.length; i++) if (cats[i].state !== 'inbox') list.push(cats[i]);
      for (i = 0; i < toys.length; i++) list.push(toys[i]);
      list.sort(function (a, b) { return a.y - b.y; });
      for (i = 0; i < list.length; i++) {
        var it = list[i];
        if (it.kind) drawToy(ctx, it, t, tok); else drawCat(ctx, it, t, tok);
      }
      for (i = 0; i < hearts.length; i++) {
        ctx.globalAlpha = clamp(hearts[i].life, 0, 1);
        ctx.drawImage(glyph('heart', tok.heart), Math.round(hearts[i].x) - 3, Math.round(hearts[i].y));
      }
      ctx.globalAlpha = 1;
    };

    /* ---------- bediening ---------- */

    w.resize = function (nw, nh) {
      W = nw; H = nh;
      var B = bounds();
      cats.forEach(function (c) { c.x = clamp(c.x, B.x0, B.x1); c.y = clamp(c.y, B.y0, B.y1); c.tx = clamp(c.tx, B.x0, B.x1); c.ty = clamp(c.ty, B.y0, B.y1); });
      toys.forEach(function (o) { o.x = clamp(o.x, B.x0, B.x1); o.y = clamp(o.y, B.y0, B.y1); });
    };

    w.refit = function () { w.resize(W, H); };

    w.setCount = function (n, animate) {
      n = clamp(Math.round(n), 0, 400);
      var B = bounds();
      while (cats.length < n) cats.push(makeCat(rand(B.x0, B.x1), rand(B.y0, B.y1), !!animate && cats.length > 0 && calm === 1));
      while (cats.length > n) releaseCat(cats.pop());
      return cats.length;
    };
    w.count = function () { return cats.length; };

    w.zoomies = function () { zoomUntil = w.now + 4.5; };
    w.sleepAll = function () {
      zoomUntil = 0;
      cats.forEach(function (c) {
        if (c.state === 'inbox') leaveBox(c);
        c.target = null; c.state = 'sleep'; c.t = rand(15, 30);
      });
    };

    w.dropToy = dropToy;
    w.clearToys = function () { toys.slice().forEach(removeToy); };

    w.setPointer = function (x, y, active) {
      var B = bounds();
      ptr.x = x; ptr.y = y; ptr.ty = clamp(y, B.y0, B.y1); ptr.active = !!active;
    };

    function hitCat(x, y) {
      var best = null;
      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        if (c.state === 'inbox') continue;
        var top = c.state === 'sleep' ? 12 : c.state === 'crouch' ? 14 : 22;
        if (Math.abs(x - c.x) <= 11 && y >= c.y - top - c.hop && y <= c.y + 3) { if (!best || c.y > best.y) best = c; }
      }
      return best;
    }
    function hitToy(x, y) {
      var best = null;
      for (var i = 0; i < toys.length; i++) {
        var o = toys[i], d = S.toys[o.kind];
        if (Math.abs(x - o.x) <= d.hw + 2 && y >= o.y - d.h - o.z - 2 && y <= o.y + 3) { if (!best || o.y > best.y) best = o; }
      }
      return best;
    }

    w.hit = function (x, y) { return !!(hitToy(x, y) || hitCat(x, y)); };

    w.down = function (x, y) {
      var o = hitToy(x, y);
      if (o) {
        drag = { o: o, dx: o.x - x, dy: o.y - y, hist: [] };
        o.held = true; o.vx = 0; o.vy = 0;
        return true;
      }
      var c = hitCat(x, y);
      if (c) { petCat(c); return true; }
      if (w.tool) { dropToy(w.tool, x, y); return true; }
      return false;
    };

    w.move = function (x, y) {
      if (!drag) return;
      var B = bounds(), o = drag.o;
      o.x = clamp(x + drag.dx, B.x0, B.x1);
      o.y = clamp(y + drag.dy, B.y0, B.y1);
      o.z = o.kind === 'box' ? 0 : 6;
      drag.hist.push({ x: o.x, y: o.y, t: (typeof performance !== 'undefined' ? performance.now() : Date.now()) });
      if (drag.hist.length > 6) drag.hist.shift();
    };

    w.up = function () {
      if (!drag) return;
      var o = drag.o, h = drag.hist;
      o.held = false;
      if (h.length >= 2 && o.kind !== 'box' && o.kind !== 'fish') {
        var a = h[0], b = h[h.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
        var vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, sp = Math.hypot(vx, vy);
        if (sp > 320) { vx *= 320 / sp; vy *= 320 / sp; sp = 320; }
        o.vx = vx; o.vy = vy;
        o.vz = sp > 30 ? 90 : 0;
      } else {
        o.z = 0;
      }
      drag = null;
    };
    w.dragging = function () { return !!drag; };

    w.stats = function () {
      var s = { n: cats.length, walk: 0, sit: 0, sleep: 0, groom: 0 };
      for (var i = 0; i < cats.length; i++) {
        var st = cats[i].state;
        if (st === 'sleep') s.sleep++;
        else if (st === 'groom' || st === 'eat') s.groom++;
        else if (st === 'sit' || st === 'watch' || st === 'crouch' || st === 'inbox') s.sit++;
        else s.walk++;
      }
      return s;
    };

    return w;
  }

  root.CatWorld = {
    create: create,
    COATS: COATS,
    toySprite: function (kind) { return sprites().toys[kind]; },
    catSprite: function (ci) { return sprites().coats[ci || 0].sit[0]; },
    _dbg: { gWalk: gWalk, gSit: gSit, gGroom: gGroom, gSleep: gSleep, gCrouch: gCrouch, outlined: outlined, Grid: Grid, buildToys: buildToys }
  };
})(typeof window !== 'undefined' ? window : globalThis);
