/* Kody vs. the Skyline: the way into kodyinkontrol.com.
   Clear 13 skyscrapers and the site opens. Physics runs at a fixed 120 steps a
   second in a world 720 units tall, so it plays the same on every screen. */
(function () {
  'use strict';

  // ---------- Rules (tune the difficulty here) ----------
  var R = {
    H: 720, STREET: 58,          // world height, street strip at the bottom
    GOAL: 13,                    // skyscrapers to clear to get in
    BODY: 27, HIT: 20,           // drawn radius, and the smaller radius that can crash
    GRAVITY: 1300, FLAP: -400, FALL: 620,
    WIDE: 84, LEDGE: 5,          // tower width, roof ledge overhang
    SPACE: 300,                  // distance from one tower to the next
    GAP: [210, 158, 148],        // opening at tower 1, at tower 13, and the tightest after that
    SPEED: [170, 226, 256],      // the same for speed
    SWING: [140, 225]            // how far the opening can move up or down between towers
  };
  function mix(a, b, t) { return a + (b - a) * t; }
  function ramp(set, n) {
    if (n <= R.GOAL) return mix(set[0], set[1], (n - 1) / (R.GOAL - 1));
    return mix(set[1], set[2], Math.min(1, (n - R.GOAL) / 15));
  }
  function gapFor(n) { return ramp(R.GAP, n); }
  function speedFor(n) { return ramp(R.SPEED, n); }

  function Core(rand) { this.rand = rand || Math.random; this.reset(); }
  Core.prototype.reset = function () {
    this.y = R.H * 0.44; this.v = 0; this.score = 0; this.dead = false;
    this.dist = 0; this.towers = []; this.made = 0; this.lastC = R.H * 0.44;
    this.bx = this.bx || 110;
  };
  Core.prototype.make = function (x) {
    var n = ++this.made, gap = gapFor(n), floor = R.H - R.STREET;
    var lo = gap / 2 + 74, hi = floor - gap / 2 - 64;
    var s = mix(R.SWING[0], R.SWING[1], Math.min(1, (n - 1) / (R.GOAL - 1)));
    var c = this.lastC + (this.rand() * 2 - 1) * s;
    c = Math.max(lo, Math.min(hi, c)); this.lastC = c;
    this.towers.push({ n: n, x: x, w: R.WIDE, top: c - gap / 2, bot: c + gap / 2, seed: Math.floor(this.rand() * 1e6), done: false });
  };
  Core.prototype.flap = function () { if (!this.dead) this.v = R.FLAP; };
  Core.prototype.step = function (dt, viewW) {
    var ev = null, sp = speedFor(this.score + 1), r = R.HIT, i, t;
    this.v = Math.min(R.FALL, this.v + R.GRAVITY * dt);
    this.y += this.v * dt;
    if (this.y < r) { this.y = r; if (this.v < 0) this.v = 0; }
    this.dist += sp * dt;
    for (i = 0; i < this.towers.length; i++) this.towers[i].x -= sp * dt;
    var last = this.towers[this.towers.length - 1];
    if (!last) this.make(Math.max(this.bx + 380, viewW * 0.9));
    else if (last.x < viewW + 40) this.make(last.x + R.SPACE);
    if (this.towers[0].x + R.WIDE < -60) this.towers.shift();
    for (i = 0; i < this.towers.length; i++) {
      t = this.towers[i];
      if (!t.done && t.x + t.w + R.LEDGE < this.bx - r) { t.done = true; this.score++; ev = 'clear'; }
      if (this.touches(t)) { this.dead = true; return 'crash'; }
    }
    if (this.y + r > R.H - R.STREET) { this.y = R.H - R.STREET - r; this.dead = true; return 'crash'; }
    return ev;
  };
  Core.prototype.touches = function (t) {
    var L = R.LEDGE, r = R.HIT, x = this.bx, y = this.y;
    function hit(x0, y0, x1, y1) {
      var dx = x - Math.max(x0, Math.min(x, x1)), dy = y - Math.max(y0, Math.min(y, y1));
      return dx * dx + dy * dy < r * r;
    }
    return hit(t.x, -200, t.x + t.w, t.top) || hit(t.x - L, t.top - 14, t.x + t.w + L, t.top) ||
           hit(t.x, t.bot, t.x + t.w, R.H) || hit(t.x - L, t.bot, t.x + t.w + L, t.bot + 14);
  };

  // ---------- Picture ----------
  function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

  function Scene(newCanvas, face) {
    var cache = {}, back = null, self = this;
    this.k = 1;

    function facade(g, seed, w, h, n) {
      var r = rng(seed + 7), style = seed % 4, goal = n === R.GOAL;
      var body = g.createLinearGradient(0, 0, w, 0);
      var tones = goal ? ['#138a7c', '#063c36'] : [['#0f2b28', '#050f0e'], ['#16262a', '#070e10'], ['#0c3a35', '#041511'], ['#1b2b29', '#080f0e']][style];
      body.addColorStop(0, tones[0]); body.addColorStop(1, tones[1]);
      g.fillStyle = body; g.fillRect(0, 0, w, h);
      var lit = goal ? '#dcfff9' : ['#e8fffb', '#7fe9d6', '#bdf5ea', '#4fd6bf'][style], x, y;
      if (style === 0 || goal) {               // offices, small square windows
        for (y = 26; y < h - 6; y += 17) for (x = 9; x < w - 12; x += 14) { g.globalAlpha = r() < 0.46 ? 0.92 : 0.1; g.fillStyle = lit; g.fillRect(x, y, 8, 9); }
      } else if (style === 1) {                // tall glass strips
        for (x = 10; x < w - 10; x += 17) for (y = 24; y < h; y += 46) { g.globalAlpha = r() < 0.5 ? 0.75 : 0.12; g.fillStyle = lit; g.fillRect(x, y, 8, 40); }
      } else if (style === 2) {                // wide floors
        for (y = 26; y < h - 4; y += 15) { var a = r(), b = 10 + a * 26; g.globalAlpha = 0.12; g.fillStyle = lit; g.fillRect(9, y, w - 18, 6); g.globalAlpha = 0.85; g.fillRect(b, y, 12 + r() * 30, 6); }
      } else {                                 // apartments, paired windows and a middle column
        for (y = 28; y < h - 8; y += 23) { [10, 22, w - 30, w - 18].forEach(function (q) { g.globalAlpha = r() < 0.48 ? 0.9 : 0.1; g.fillStyle = lit; g.fillRect(q, y, 8, 13); }); }
        g.globalAlpha = 0.5; g.fillStyle = '#030808'; g.fillRect(w / 2 - 6, 14, 12, h);
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(140,240,222,.35)'; g.fillRect(0, 0, 2, h);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w - 7, 0, 7, h);
    }
    // One building, drawn standing up. The upside-down city uses the same one flipped.
    function tower(n, seed) {
      var key = n + ':' + seed;
      if (cache[key]) return cache[key];
      var k = self.k, L = R.LEDGE, h = 600, c = newCanvas(Math.ceil((R.WIDE + L * 2) * k), Math.ceil(h * k)), g = c.getContext('2d');
      g.scale(k, k);
      g.save(); g.translate(L, 0); facade(g, seed, R.WIDE, h, n); g.restore();
      var goal = n === R.GOAL, cap = g.createLinearGradient(0, 0, 0, 14);
      cap.addColorStop(0, goal ? '#ffffff' : '#a6f3e6'); cap.addColorStop(1, goal ? '#86ecdc' : '#128277');
      g.fillStyle = cap; g.fillRect(0, 0, R.WIDE + L * 2, 14);
      g.fillStyle = 'rgba(2,8,7,.6)'; g.fillRect(L, 14, R.WIDE, 5);
      cache[key] = c; var keys = Object.keys(cache); if (keys.length > 16) delete cache[keys[0]];
      return c;
    }
    function skyline(w, h, seed, tone, lit, lo, hi, step) {
      var k = self.k, c = newCanvas(Math.ceil(w * k), Math.ceil(h * k)), g = c.getContext('2d'), r = rng(seed), x = 0;
      g.scale(k, k);
      while (x < w) {
        var bw = Math.min(w - x, step * (0.6 + r() * 0.9)), bh = lo + r() * (hi - lo);
        if (w - x - bw < step * 0.5) bw = w - x;
        g.fillStyle = tone; g.fillRect(x, h - bh, bw + 0.6, bh);
        var kind = r();
        if (kind < 0.25) g.fillRect(x + bw * 0.25, h - bh - 14, bw * 0.5, 15);
        else if (kind < 0.45) { g.beginPath(); g.moveTo(x, h - bh); g.lineTo(x + bw, h - bh - 24); g.lineTo(x + bw, h - bh + 1); g.lineTo(x, h - bh + 1); g.fill(); }
        else if (kind < 0.6) g.fillRect(x + bw / 2 - 1, h - bh - 34, 2, 35);
        if (lit) { g.fillStyle = lit; for (var y = h - bh + 12; y < h - 10; y += 13) for (var q = x + 6; q < x + bw - 7; q += 10) if (r() < 0.2) g.fillRect(q, y, 3.5, 5); }
        x += bw;
      }
      return c;
    }
    function build(W) {
      back = { W: W, k: self.k, far: skyline(900, 330, 5, '#0b534c', '', 90, 250, 54), mid: skyline(1100, 300, 23, '#052a26', 'rgba(150,240,224,.5)', 60, 210, 72), stars: [] };
      var r = rng(99); for (var i = 0; i < Math.round(W / 9); i++) back.stars.push([r() * W, r() * 330, 0.5 + r() * 1.3, r()]);
    }
    function strip(ctx, img, w, h, y, off, W) { var x = -(off % w); for (; x < W; x += w) ctx.drawImage(img, x, y, w, h); }
    function scratch(ctx, x, y, s, a) {         // a hand-scratched X
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a; ctx.beginPath();
      [[-15, -17], [-10, -19], [1, -5], [13, -20], [18, -16], [6, 0], [17, 16], [11, 20], [0, 6], [-12, 20], [-18, 15], [-5, 0]].forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function wing(ctx, side, lift) {
      ctx.save(); ctx.translate(side * 17, 3); ctx.scale(side, 1); ctx.rotate(-lift);
      ctx.fillStyle = side > 0 ? '#30c498' : '#ffffff'; ctx.strokeStyle = '#042320'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, -7);
      ctx.quadraticCurveTo(22, -24, 37, -19); ctx.quadraticCurveTo(34, -11, 28, -9);
      ctx.quadraticCurveTo(33, -5, 31, 0); ctx.quadraticCurveTo(25, 1, 21, 0);
      ctx.quadraticCurveTo(22, 6, 18, 9); ctx.quadraticCurveTo(9, 9, 4, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function kody(ctx, x, y, v, flapAge, t) {
      var B = R.BODY, lift = flapAge < 0.22 ? Math.cos(flapAge / 0.22 * Math.PI) * 0.75 : -0.75 + Math.min(0.55, (flapAge - 0.22) * 1.6);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-0.32, Math.min(0.75, v / 760)));
      wing(ctx, -1, lift); wing(ctx, 1, lift);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, B, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, B - 2.5, 0, 7); ctx.clip();
      if (face && (face.naturalWidth || face.width)) ctx.drawImage(face, -B + 2.5, -B + 2.5, (B - 2.5) * 2, (B - 2.5) * 2);
      else { ctx.fillStyle = '#0f8274'; ctx.fillRect(-B, -B, B * 2, B * 2); }
      ctx.restore(); ctx.restore();
    }
    function car(ctx, x, y, turn) {             // a little teal roadster keeping up on the street
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 1, 44, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#d3f3ee'; ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(15, -20); ctx.lineTo(9, -31); ctx.lineTo(6, -31); ctx.closePath(); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#041513'; ctx.fillRect(-13, -26, 6, 8);
      ctx.fillStyle = '#1fa593'; ctx.beginPath(); ctx.moveTo(-42, -8);
      ctx.quadraticCurveTo(-43, -19, -30, -21); ctx.lineTo(12, -20); ctx.quadraticCurveTo(34, -19, 42, -12); ctx.quadraticCurveTo(44, -8, 42, -5); ctx.lineTo(-41, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-34, -18, 62, 1.6);
      ctx.fillStyle = '#fff3c9'; ctx.fillRect(37, -13, 5, 3.5); ctx.fillStyle = '#ff5b52'; ctx.fillRect(-42, -16, 3, 4);
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#fff3c9'; ctx.beginPath(); ctx.moveTo(42, -12); ctx.lineTo(108, -20); ctx.lineTo(108, 1); ctx.lineTo(42, -9); ctx.fill(); ctx.globalAlpha = 1;
      [-26, 26].forEach(function (q) {
        ctx.save(); ctx.translate(q, -6); ctx.fillStyle = '#020504'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
        ctx.rotate(turn); ctx.strokeStyle = '#c3ddd7'; ctx.lineWidth = 1.6; ctx.beginPath(); for (var i = 0; i < 5; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 1.2566) * 5.4, Math.sin(i * 1.2566) * 5.4); } ctx.stroke(); ctx.restore();
      });
      ctx.restore();
    }

    // W is the view width in world units, scale the pixels per unit
    this.draw = function (ctx, W, scale, core, o) {
      if (!back || back.W !== W || back.k !== scale) { self.k = scale; cache = {}; build(W); }
      var floor = R.H - R.STREET, d = core.dist, calm = o.calm, i, t;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      var sky = ctx.createLinearGradient(0, 0, 0, floor);
      sky.addColorStop(0, '#010303'); sky.addColorStop(0.45, '#04201c'); sky.addColorStop(0.8, '#0d6a60'); sky.addColorStop(1, '#3fcfb7');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, R.H);
      ctx.fillStyle = '#fff'; back.stars.forEach(function (s) { ctx.globalAlpha = 0.35 + 0.5 * (calm ? s[3] : Math.abs(Math.sin(o.time * 0.8 + s[3] * 9))); ctx.fillRect(s[0], s[1], s[2], s[2]); });
      var mx = Math.min(W * 0.74, W - 96), my = 212, glow = ctx.createRadialGradient(mx, my, 40, mx, my, 210);
      glow.addColorStop(0, 'rgba(150,245,229,.5)'); glow.addColorStop(1, 'rgba(150,245,229,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = glow; ctx.fillRect(mx - 210, my - 210, 420, 420);
      ctx.fillStyle = '#e6fffb'; ctx.beginPath(); ctx.arc(mx, my, 66, 0, 7); ctx.fill();
      ctx.fillStyle = '#8fdccf'; ctx.globalAlpha = 0.5; [[-24, -20, 15], [18, -34, 8], [26, 8, 18], [-14, 24, 11], [-42, 6, 6], [4, -4, 5], [8, 46, 7]].forEach(function (p) { ctx.beginPath(); ctx.arc(mx + p[0], my + p[1], p[2], 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
      strip(ctx, back.far, 900, 330, floor - 330, calm ? 0 : d * 0.12, W);
      strip(ctx, back.mid, 1100, 300, floor - 300, calm ? 0 : d * 0.32, W);
      for (i = 0; i < core.towers.length; i++) {
        t = core.towers[i]; if (t.x > W + 20) continue;
        var up = tower(t.n, t.seed), dn = tower(t.n, t.seed + 1), L = R.LEDGE, tw = R.WIDE + L * 2;
        if (t.n === R.GOAL) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#c0fbf0'; ctx.fillRect(t.x - L, t.top, tw, t.bot - t.top); ctx.globalAlpha = 1; }
        ctx.save(); ctx.beginPath(); ctx.rect(t.x - L, t.bot, tw, floor - t.bot); ctx.clip(); ctx.drawImage(up, t.x - L, t.bot, tw, 600); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(t.x - L, 0, tw, t.top); ctx.clip(); ctx.translate(0, t.top); ctx.scale(1, -1); ctx.drawImage(dn, t.x - L, 0, tw, 600); ctx.restore();
        ctx.fillStyle = '#020808'; ctx.fillRect(t.x + 22, t.bot + 22, R.WIDE - 44, 34); ctx.fillStyle = t.done ? '#30c498' : '#ffffff';
        ctx.font = '27px "KIK Drip", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(t.n), t.x + R.WIDE / 2, t.bot + 40);
      }
      ctx.fillStyle = '#050a0a'; ctx.fillRect(0, floor, W, R.STREET); ctx.fillStyle = '#30c498'; ctx.fillRect(0, floor, W, 3);
      ctx.fillStyle = '#102320'; ctx.fillRect(0, floor + 3, W, 9);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; for (var x = -(d % 64); x < W; x += 64) ctx.fillRect(x, floor + 36, 30, 3);
      car(ctx, core.bx + (o.carX || 0), R.H - 9, d / 8);
      (o.sparks || []).forEach(function (s) { ctx.fillStyle = s.c; scratch(ctx, s.x, s.y, s.s, Math.max(0, s.life)); });
      kody(ctx, core.bx, core.y, core.v, o.flapAge, o.time);
      if (o.flash) { ctx.globalAlpha = o.flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, R.H); ctx.globalAlpha = 1; }
    };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { R: R, Core: Core, Scene: Scene, gapFor: gapFor, speedFor: speedFor }; return; }

  // ---------- The gate on the page ----------
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function put(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { if (k === 'kik_in') document.cookie = 'kik_in=1;path=/;max-age=31536000;SameSite=Lax'; } }
  var mem = {};
  var base = (document.currentScript && document.currentScript.getAttribute('data-face')) || '/kody.jpg';
  var face = new Image(); face.src = base;

  // The tap that leaves the game must never reach the page behind it. For a moment after leaving, a clear
  // sheet covers the page and every press is dropped, until the finger is up and a double tap has passed.
  function guard() {
    var sheet = document.createElement('div'), until = Date.now() + 700, last = Date.now(), held = {}, timer;
    sheet.style.cssText = 'position:fixed;inset:0;z-index:2147483647;touch-action:none;-webkit-tap-highlight-color:transparent';
    sheet.setAttribute('aria-hidden', 'true'); document.body.appendChild(sheet);
    var kinds = ['pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'auxclick', 'dblclick', 'contextmenu', 'keydown', 'keyup'];
    function drop(e) {
      if (e.type.indexOf('key') === 0) { if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowUp') return; if (e.type === 'keydown') held.key = 1; else delete held.key; }
      else if (e.type === 'pointerdown') held['p' + e.pointerId] = 1;
      else if (e.type === 'pointerup' || e.type === 'pointercancel') delete held['p' + e.pointerId];
      last = Date.now(); until = Math.max(until, last + 400);
      if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation();
    }
    function check() {
      if (Date.now() - last < 5000) for (var k in held) return; // never leave the sheet up if a lift was missed
      if (Date.now() < until) return;
      clearInterval(timer); sheet.remove(); kinds.forEach(function (k) { removeEventListener(k, drop, true); });
    }
    kinds.forEach(function (k) { addEventListener(k, drop, { capture: true, passive: false }); });
    timer = setInterval(check, 50);
  }

  function open(replay) {
    if (document.getElementById('gate')) return;
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gate = document.createElement('div');
    gate.id = 'gate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'Kody vs. the Skyline, a tap to fly game');
    gate.innerHTML =
      '<div class="g-stage" tabindex="-1"><canvas aria-hidden="true"></canvas>' +
      '<div class="g-hud"><b><span class="g-n">0</span><i> / ' + R.GOAL + '</i></b><div class="g-seg" aria-hidden="true">' + new Array(R.GOAL + 1).join('<span></span>') + '</div></div>' +
      '<div class="g-panel" aria-live="polite"></div></div>' +
      '<div class="g-tools"><button type="button" class="g-mute"></button>' + (replay ? '<button type="button" class="g-close">Back to the site</button>' : '') + '</div>' +
      '<p class="g-help">In crisis in the U.S.? Call <a href="tel:988">988</a>, <a href="sms:988">text 988</a> or <a href="sms:741741?body=HOME">text HOME to 741741</a>. In immediate danger, call <a href="tel:911">911</a>.</p>';
    document.body.appendChild(gate);
    root.classList.add('locked');
    var others = [].filter.call(document.body.children, function (el) { return el !== gate && el.tagName !== 'SCRIPT'; });
    others.forEach(function (el) { el.inert = true; });

    var stage = gate.querySelector('.g-stage'), cv = gate.querySelector('canvas'), ctx = cv.getContext('2d'), panel = gate.querySelector('.g-panel');
    var num = gate.querySelector('.g-n'), segs = gate.querySelectorAll('.g-seg span'), muteBtn = gate.querySelector('.g-mute');
    var core = new Core(), scene = new Scene(function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, face);
    var W = 400, scale = 1, mode = 'ready', time = 0, stamp = 0, since = 0, flapAge = 9, sparks = [], flash = 0, tries = +(get('kik_tries') || 0), best = +(get('kik_best') || 0), raf = 0, wonHere = false;

    // sound: a few made-up blips, no files
    var ac = null, muted = get('kik_mute') === '1';
    function tone(f0, f1, len, vol, type, wait) {
      if (muted) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (wait || 0);
        o.type = type || 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
      } catch (e) {}
    }
    function drawMute() { muteBtn.textContent = muted ? 'Sound off' : 'Sound on'; muteBtn.setAttribute('aria-pressed', String(!muted)); }
    muteBtn.addEventListener('click', function () { muted = !muted; put('kik_mute', muted ? '1' : '0'); drawMute(); muteBtn.blur(); stage.focus({ preventScroll: true }); });
    drawMute();

    function size() {
      var w = stage.clientWidth || 390, h = stage.clientHeight || 700, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); scale = cv.height / R.H; W = cv.width / scale;
      core.bx = Math.max(84, Math.min(300, W * 0.27));
      if (mode === 'ready' || mode === 'dead') paint();
    }
    function hud() { num.textContent = core.score; for (var i = 0; i < segs.length; i++) segs[i].className = i < core.score ? 'on' : ''; }
    function say(html, cls) { panel.className = 'g-panel ' + (cls || ''); panel.innerHTML = html; }
    // titles come in a word at a time, newest word teal, like the captions in the video
    function cap(t, from, end) { var w = t.split(' '); return w.map(function (x, i) { return '<span class="w' + (end && i === w.length - 1 ? ' last' : '') + '" style="--i:' + (i + (from || 0)) + '">' + x + '</span>'; }).join(' '); }
    function s(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

    function ready() {
      mode = 'ready'; core.reset(); hud(); gate.className = 'is-ready';
      say('<h1>' + cap('Kody vs.') + '<br><em>' + cap('the Skyline', 2) + '</em></h1><p>' + (replay ? 'You’re already in. See how far past 13 you can get.' : 'Clear 13 skyscrapers to get into my site.') + '</p><button type="button" class="btn g-go">Tap to fly</button><p class="g-key">Tap, click or press space to stay up</p>');
    }
    function start() { var y = mode === 'ready' ? core.y : 0; core.reset(); if (y) core.y = y; mode = 'play'; tries++; put('kik_tries', tries); hud(); gate.className = 'is-play'; say(''); sparks = []; wonHere = false; doFlap(); }
    function doFlap() {
      core.flap(); flapAge = 0; tone(300, 560, 0.09, 0.05);
      if (!calm) sparks.push({ x: core.bx - 26, y: core.y + 14, vx: -120, vy: 70, s: 0.45, life: 0.9, c: '#7fe9d6' });
    }
    function crash() {
      mode = 'dead'; since = 0; flash = calm ? 0 : 0.7; tone(170, 48, 0.32, 0.12, 'sawtooth');
      var fresh = core.score > best; if (fresh) { best = core.score; put('kik_best', best); }
      var left = R.GOAL - core.score;
      gate.className = 'is-dead';
      say('<h2>' + cap('Level ' + core.score, 0, 1) + '</h2><p>' + (left > 0 ? (left <= 3 ? 'So close. ' : '') + left + ' more to get in.' : (fresh ? 'New best.' : 'Nice run.')) + '</p><p class="g-key">Best: level ' + best + ' &nbsp; ' + s(tries, 'try').replace('trys', 'tries') + '</p><button type="button" class="btn g-go">Tap to try again</button>');
    }
    function win() {
      mode = 'win'; since = 0; put('kik_in', '1'); if (core.score > best) { best = core.score; put('kik_best', best); }
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f * 1.01, 0.28, 0.08, 'triangle', i * 0.11); });
      if (!calm) for (var i = 0; i < 26; i++) { var a = i / 26 * 6.283, q = 160 + (i % 5) * 60; sparks.push({ x: core.bx, y: core.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, s: 0.5 + (i % 3) * 0.25, life: 1.3, c: i % 2 ? '#30c498' : '#ffffff' }); }
      gate.className = 'is-win';
      say('<h2>' + cap('You’re in.', 0, 1) + '</h2><p>13 skyscrapers, ' + s(tries, 'try').replace('trys', 'tries') + '. Come see what I’m building.</p><button type="button" class="btn g-go">Open the site</button>');
    }
    function leave() {
      if (mode === 'gone') return; mode = 'gone'; guard();
      cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('resize', size); document.removeEventListener('visibilitychange', hide);
      others.forEach(function (el) { el.inert = false; });
      root.classList.remove('locked'); gate.classList.add('g-bye');
      setTimeout(function () { gate.remove(); }, calm ? 0 : 650);
      var spot = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (!replay) { if (spot) spot.scrollIntoView(); else window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
      var m = document.getElementById('main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
    }
    function press() {
      if (mode === 'ready') start();
      else if (mode === 'play') doFlap();
      else if (mode === 'paused') { mode = 'play'; gate.className = 'is-play'; say(''); stamp = 0; doFlap(); }
      else if (mode === 'dead' && since > 0.45) start();
      else if (mode === 'win' && since > 0.9) leave();
    }
    function key(e) {
      var el = e.target;
      if (e.key === 'Tab') {                    // keep focus inside the game while it is open
        var f = [].slice.call(gate.querySelectorAll('button,a')), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
        return;
      }
      if (e.key === 'Escape' && replay) { leave(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== ' ' && e.key !== 'ArrowUp' && e.key !== 'Enter' && e.key !== 'w' && e.key !== 'W') return;
      if (el && el.closest && el.closest('.g-tools,.g-help') && e.key !== 'ArrowUp') return;
      e.preventDefault(); if (!e.repeat) press();
    }
    function hide() { if (document.hidden && mode === 'play') { mode = 'paused'; gate.className = 'is-dead'; say('<h2>' + cap('Paused', 0, 1) + '</h2><button type="button" class="btn g-go">Tap to keep flying</button>'); } }
    var going = null; // after a win, leave when the finger lifts, not when it lands
    stage.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); if (mode === 'win') { if (since > 0.9) going = e.pointerId; } else press(); });
    stage.addEventListener('pointerup', function (e) { if (ac && ac.state === 'suspended') ac.resume(); if (mode === 'win' && going !== null && going === e.pointerId) leave(); }); // iPhones only start sound when the finger lifts
    stage.addEventListener('pointercancel', function () { going = null; });
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    panel.addEventListener('click', function (e) { if (e.detail === 0) press(); }); // screen reader or keyboard press
    addEventListener('keydown', key, true); addEventListener('resize', size); document.addEventListener('visibilitychange', hide);
    var closer = gate.querySelector('.g-close'); if (closer) closer.addEventListener('click', leave);

    function paint() { scene.draw(ctx, W, scale, core, { time: time, calm: calm, sparks: sparks, flapAge: flapAge, flash: flash }); }
    var acc = 0, STEP = 1 / 120;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = stamp ? Math.min(0.05, (now - stamp) / 1000) : 0; stamp = now; time += dt; since += dt; flapAge += dt;
      if (flash > 0) flash = Math.max(0, flash - dt * 3.5);
      sparks = sparks.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.6; return p.life > 0; });
      if (mode === 'ready') { core.dist += calm ? 0 : 90 * dt; core.y = R.H * 0.29 + Math.sin(time * 2.6) * 10; core.v = Math.cos(time * 2.6) * 90; if (flapAge > 0.6) flapAge = 0; }
      else if (mode === 'play') {
        acc += dt;
        while (acc >= STEP && mode === 'play') {
          acc -= STEP; var ev = core.step(STEP, W);
          if (ev === 'clear') { hud(); tone(660, 990, 0.14, 0.07); if (!replay && core.score >= R.GOAL) win(); }
          else if (ev === 'crash') crash();
        }
      } else if (mode === 'dead') { if (core.y < R.H - R.STREET - R.HIT) { core.v = Math.min(900, core.v + 1800 * dt); core.y = Math.min(R.H - R.STREET - R.HIT, core.y + core.v * dt); } }
      else if (mode === 'win') { core.dist += 260 * dt; core.towers.forEach(function (t) { t.x -= 260 * dt; }); core.y += (R.H * 0.24 - core.y) * Math.min(1, dt * 2.4); core.v = -120; if (flapAge > 0.4) flapAge = 0; }
      paint();
    }
    ready(); size(); face.addEventListener('load', paint); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    stage.focus({ preventScroll: true });
    raf = requestAnimationFrame(frame);
  }

  function boot() {
    [].forEach.call(document.querySelectorAll('[data-play]'), function (b) { b.addEventListener('click', function (e) { e.preventDefault(); open(true); }); });
    if (root.classList.contains('locked')) { try { open(false); } catch (e) { var g = document.getElementById('gate'); if (g) g.remove(); root.classList.remove('locked'); [].forEach.call(document.body.children, function (el) { el.inert = false; }); } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
