/* Arcade Games pack: shared engine (all six games live here; each game folder only launches one of them) */
/* =====================================================================
   ARCADE: three small neon games that run inside the Developer Core terminal.
     Snake          arrows / WASD, swipe, or the on-screen pad
     Space Shooter  ← → / A D, drag your finger, or the on-screen buttons (it fires by itself)
     Memory Match   click or tap the cards

   Exposes window.DCArcade.create(stageElement, { onClose(summary), isLive() }).
   Nothing here needs editing for content changes.
   ===================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchy = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  var PAL = { lilac: '#dac8f6', pink: '#f4b6d1', mint: '#a8e6d8', peach: '#ffb98a', ink: '#07050f' };

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* private mode: scores just are not remembered */ }
    return null;
  }
  /* ---------- sound: tiny synthesised effects (no audio files), on by default, remembered mute switch ---------- */
  var SFX = (function () {
    var ac = null, master = null, muted = !!store('dc_arcade_mute'), lastAt = {}, tog = 0;
    function ctx() {
      if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { ac = new C(); master = ac.createGain(); master.gain.value = .24; master.connect(ac.destination); } catch (e) { ac = null; } }
      return ac;
    }
    function unlock() { var a = ctx(); if (a && a.state === 'suspended') { try { a.resume(); } catch (e) { /* ignore */ } } }
    function tone(f, d, type, v, to, delay) {
      var a = ctx(); if (!a || muted) return;
      var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + d);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .3, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + .03);
    }
    function noise(d, v, cutoff, delay) {
      var a = ctx(); if (!a || muted) return;
      var t0 = a.currentTime + (delay || 0), n = Math.max(1, Math.floor(a.sampleRate * d)), buf = a.createBuffer(1, n, a.sampleRate), data = buf.getChannelData(0), i;
      for (i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff || 1800; g.gain.value = v || .3;
      src.connect(f); f.connect(g); g.connect(master); src.start(t0);
    }
    function run(notes, step, type, v) { notes.forEach(function (n, i) { tone(n, step * 1.6, type || 'square', v || .25, null, i * step); }); }
    var S = {
      click: function () { tone(660, .05, 'square', .15); },
      start: function () { run([392, 523, 659], .07, 'square', .22); },
      eat: function () { tone(520, .07, 'square', .22, 900); },
      over: function () { tone(330, .5, 'sawtooth', .28, 70); noise(.35, .18, 900); },
      best: function () { run([523, 659, 784, 1046], .09, 'square', .24); },
      win: function () { run([523, 659, 784, 1046, 1318], .08, 'triangle', .32); },
      shoot: function () { tone(900, .06, 'square', .07, 320); },
      hit: function () { tone(220, .06, 'square', .14, 120); noise(.05, .1, 2500); },
      boom: function () { noise(.32, .34, 1400); tone(140, .3, 'sawtooth', .22, 40); },
      hurt: function () { tone(200, .35, 'sawtooth', .3, 50); noise(.25, .2, 800); },
      flip: function () { tone(480, .05, 'triangle', .26, 720); },
      match: function () { tone(660, .09, 'triangle', .3); tone(990, .14, 'triangle', .3, null, .08); },
      miss: function () { tone(230, .16, 'triangle', .26, 150); },
      chomp: function () { tog ^= 1; tone(tog ? 330 : 250, .05, 'square', .1); },
      power: function () { tone(280, .28, 'sine', .34, 900); },
      ghost: function () { tone(820, .22, 'square', .24, 200); },
      lose: function () { run([523, 440, 349, 262], .1, 'sawtooth', .22); },
      level: function () { run([392, 523, 659, 784], .07, 'square', .22); },
      jump: function () { tone(300, .13, 'square', .14, 760); },
      crash: function () { noise(.35, .3, 1200); tone(180, .3, 'sawtooth', .22, 45); },
      step: function () { tone(430, .035, 'sine', .1); },
      connect: function () { tone(700, .09, 'sine', .3); tone(1050, .13, 'sine', .28, null, .07); },
      cut: function () { tone(320, .08, 'triangle', .2, 200); }
    };
    return {
      unlock: unlock,
      play: function (name, gap) {
        if (muted || !S[name]) return;
        var now = performance.now(); if (gap && lastAt[name] && now - lastAt[name] < gap) return; lastAt[name] = now;
        unlock(); S[name]();
      },
      muted: function () { return muted; },
      toggle: function () { muted = !muted; store('dc_arcade_mute', muted); if (!muted) { unlock(); S.click(); } return muted; }
    };
  })();

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* a crisp canvas at the device's pixel ratio, drawn in logical units */
  function makeCanvas(w, h) {
    var c = el('canvas', 'dc-arc-cv'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.aspectRatio = w + ' / ' + h; c.style.maxWidth = w + 'px';
    var ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.setAttribute('role', 'img');
    return { c: c, ctx: ctx, w: w, h: h };
  }
  function pointerPos(cv, e) {
    var r = cv.c.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * cv.w, y: (e.clientY - r.top) / r.height * cv.h };
  }
  /* on-screen buttons that report press and release (for phones and tablets) */
  function holdButton(btn, down, up) {
    var on = false;
    function d(e) { e.preventDefault(); if (on) return; on = true; btn.classList.add('is-down'); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } down(); }
    function u() { if (!on) return; on = false; btn.classList.remove('is-down'); if (up) up(); }
    btn.addEventListener('pointerdown', d);
    btn.addEventListener('pointerup', u); btn.addEventListener('pointercancel', u); btn.addEventListener('lostpointercapture', u);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* =====================================================================
     SNAKE
     ===================================================================== */
  function snakeGame(board, api) {
    var N = 20, CELL = 20, cv = makeCanvas(N * CELL, N * CELL), ctx = cv.ctx;
    cv.c.setAttribute('aria-label', 'Snake game board');
    board.appendChild(cv.c);
    var body, prevBody = [], dir, queue, food, score, step, acc, over, paused, tPulse = 0, flash = 0, sparks = [], lastSpark = 0;
<<<<<<< HEAD
    var MAXL = 10, level = 1, eaten = 0, levelStartScore = 0, walls = [], wallLayer = null, result = '';

    /* levels: same board, new wall layouts, a food target to clear each one and a faster start.
       Walls never touch the starting lane (x 4-16, y 9-11), so every level begins fair. */
    function target(l) { return 8 + 2 * l; }
    function baseStep(l) { return Math.max(70, 130 - 6 * (l - 1)); }
    function layout(l) {
      var c = [];
      function rect(x0, y0, x1, y1) { for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) c.push([x, y]); }
      switch (l) {
        case 2: rect(2, 2, 3, 3); rect(16, 2, 17, 3); rect(2, 16, 3, 17); rect(16, 16, 17, 17); break;
        case 3: rect(4, 5, 8, 5); rect(11, 5, 15, 5); rect(4, 14, 8, 14); rect(11, 14, 15, 14); break;
        case 4: rect(4, 4, 5, 5); rect(14, 4, 15, 5); rect(4, 14, 5, 15); rect(14, 14, 15, 15); rect(9, 2, 10, 3); rect(9, 16, 10, 17); break;
        case 5: rect(5, 2, 5, 7); rect(14, 2, 14, 7); rect(5, 12, 5, 17); rect(14, 12, 14, 17); break;
        case 6: rect(2, 4, 7, 4); rect(12, 4, 17, 4); rect(2, 15, 7, 15); rect(12, 15, 17, 15); rect(9, 6, 10, 7); rect(9, 12, 10, 13); break;
        case 7: for (var i = 0; i < 6; i++) { c.push([2 + i, 2 + i], [17 - i, 2 + i], [2 + i, 17 - i], [17 - i, 17 - i]); } break;
        case 8: for (var x = 2; x < 19; x += 4) for (var y = 2; y < 19; y += 4) c.push([x, y]); break;
        case 9: rect(3, 3, 7, 3); rect(3, 3, 3, 7); rect(12, 3, 16, 3); rect(16, 3, 16, 7); rect(3, 16, 7, 16); rect(3, 12, 3, 16); rect(12, 16, 16, 16); rect(16, 12, 16, 16); break;
        case 10: rect(3, 3, 8, 3); rect(11, 3, 16, 3); rect(3, 16, 8, 16); rect(11, 16, 16, 16); rect(3, 5, 3, 8); rect(3, 11, 3, 14); rect(16, 5, 16, 8); rect(16, 11, 16, 14); rect(9, 6, 10, 7); rect(9, 12, 10, 13); break;
      }
      return c.filter(function (p) { return !(p[0] >= 4 && p[0] <= 16 && p[1] >= 9 && p[1] <= 11); });
    }
    function buildWalls() {
      walls = []; for (var i = 0; i < N * N; i++) walls[i] = false;
      layout(level).forEach(function (p) { walls[p[1] * N + p[0]] = true; });
      wallLayer = makeCanvas(N * CELL, N * CELL); var w = wallLayer.ctx, G = 3, SZ = CELL - G;
      w.clearRect(0, 0, N * CELL, N * CELL);
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (walls[y * N + x]) {
        w.save(); w.shadowColor = PAL.lilac; w.shadowBlur = 9; w.fillStyle = '#3b2b78'; rrect(w, x * CELL + G / 2, y * CELL + G / 2, SZ, SZ, 4); w.fill(); w.restore();
        w.strokeStyle = 'rgba(218,200,246,.75)'; w.lineWidth = 1.4; rrect(w, x * CELL + G / 2 + .5, y * CELL + G / 2 + .5, SZ - 1, SZ - 1, 4); w.stroke();
      }
    }
    function hud() { api.hud('Level ' + level + ' · ' + score + ' pts · ' + eaten + '/' + target(level), 'Best ' + Math.max(score, api.best() || 0)); }
    function startLevel() {
      levelStartScore = score; eaten = 0; result = ''; buildWalls();
      body = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; prevBody = body.map(function (b) { return { x: b.x, y: b.y }; }); sparks = []; dir = { x: 1, y: 0 }; queue = []; step = baseStep(level); acc = 0; over = false; paused = false;
      placeFood(); hud();
    }
    function reset() { level = 1; score = 0; startLevel(); }
    function placeFood() {
      var free = [];
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (!walls[y * N + x] && !body.some(function (b) { return b.x === x && b.y === y; })) free.push({ x: x, y: y });
=======

    function reset() {
      body = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; prevBody = body.map(function (b) { return { x: b.x, y: b.y }; }); sparks = []; dir = { x: 1, y: 0 }; queue = []; score = 0; step = 130; acc = 0; over = false; paused = false;
      placeFood(); api.hud('Score 0', 'Best ' + (api.best() || 0));
    }
    function placeFood() {
      var free = [];
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (!body.some(function (b) { return b.x === x && b.y === y; })) free.push({ x: x, y: y });
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      food = free.length ? free[(Math.random() * free.length) | 0] : null;
    }
    function turn(dx, dy) {
      var last = queue.length ? queue[queue.length - 1] : dir;
      if ((last.x === -dx && last.y === -dy) || (last.x === dx && last.y === dy)) return;     // no U-turns, no repeats
      if (queue.length < 3) queue.push({ x: dx, y: dy });
    }
    function tick() {
      prevBody = body.map(function (b) { return { x: b.x, y: b.y }; });
      if (queue.length) dir = queue.shift();
      var h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
      var eat = food && h.x === food.x && h.y === food.y;
      var tail = eat ? 0 : 1;                                                                    // the tail cell is free as the snake moves on
<<<<<<< HEAD
      if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || walls[h.y * N + h.x] || body.slice(0, body.length - tail).some(function (b) { return b.x === h.x && b.y === h.y; })) {
        over = true; flash = 1; result = 'crash'; burst(body[0].x * CELL + CELL / 2, body[0].y * CELL + CELL / 2, PAL.pink, 26); api.over(score, 'Crashed on level ' + level + ' · ' + score + ' pts', { again: 'Retry level' }); return;
      }
      body.unshift(h);
      if (eat) { SFX.play('eat'); burst(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, PAL.pink, 14); score++; eaten++; step = Math.max(62, step - 3); placeFood(); hud();
        if (eaten >= target(level) || !food) { over = true; result = level >= MAXL ? 'win' : 'next'; for (var bi = 0; bi < 3; bi++) burst(rnd(40, N * CELL - 40), rnd(40, N * CELL - 40), bi % 2 ? PAL.lilac : PAL.mint, 18);
          if (result === 'win') api.over(score, 'All ' + MAXL + ' levels cleared · ' + score + ' pts', { title: 'Perfect run!', again: 'Start over' });
          else api.over(score, 'Level ' + level + ' cleared · ' + score + ' pts', { title: 'Level ' + level + ' cleared!', again: 'Next: level ' + (level + 1) }); } }
=======
      if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || body.slice(0, body.length - tail).some(function (b) { return b.x === h.x && b.y === h.y; })) {
        over = true; flash = 1; burst(body[0].x * CELL + CELL / 2, body[0].y * CELL + CELL / 2, PAL.pink, 26); api.over(score); return;
      }
      body.unshift(h);
      if (eat) { SFX.play('eat'); burst(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, PAL.pink, 14); score++; step = Math.max(62, step - 3); placeFood(); api.hud('Score ' + score, 'Best ' + Math.max(score, api.best() || 0)); if (!food) { over = true; api.over(score); } }
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      else body.pop();
    }
    function burst(x, y, col, n) {
      for (var q = 0; q < n; q++) { var a = rnd(0, 6.2832), v = rnd(30, 150); sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col: col, r: rnd(1, 2.6) }); }
    }
    function draw(dt) {
      tPulse += dt; var sec = dt / 1000, i, k, x, y, G = 3, SZ = CELL - G;
      var bg = ctx.createRadialGradient(cv.w / 2, cv.h / 2, 20, cv.w / 2, cv.h / 2, cv.w * .8); bg.addColorStop(0, '#150e30'); bg.addColorStop(1, '#07050f');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.w, cv.h);
      /* the board is a field of dim squares, like a contribution graph, with a slow shimmer */
      for (x = 0; x < N; x++) for (y = 0; y < N; y++) {
        var sh = .05 + (Math.sin(tPulse / 900 + x * .5 + y * .35) + 1) * .018;
        ctx.fillStyle = 'rgba(168,230,216,' + sh + ')'; rrect(ctx, x * CELL + G / 2, y * CELL + G / 2, SZ, SZ, 4); ctx.fill();
      }
<<<<<<< HEAD
      if (wallLayer) ctx.drawImage(wallLayer.c, 0, 0, cv.w, cv.h);
=======
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      /* food: a glowing pink square that pulses */
      if (food) {
        var fp = 1 + Math.sin(tPulse / 140) * .09, fs = SZ * fp, fx = food.x * CELL + CELL / 2, fy = food.y * CELL + CELL / 2;
        ctx.save(); ctx.shadowColor = PAL.pink; ctx.shadowBlur = 20; ctx.fillStyle = '#ffd3e6'; rrect(ctx, fx - fs / 2, fy - fs / 2, fs, fs, 4); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(244,182,209,' + (.35 + Math.sin(tPulse / 200) * .25) + ')'; ctx.lineWidth = 1.5; rrect(ctx, fx - SZ * .9, fy - SZ * .9, SZ * 1.8, SZ * 1.8, 7); ctx.stroke();
      }
      /* snake: square segments that slide between cells, mint at the head fading to lilac and pink */
      var pr = (over || paused) ? 1 : Math.min(1, acc / step), n = body.length;
      for (k = n - 1; k >= 0; k--) {
        var bd = body[k], o = prevBody[k] || bd, px = (o.x + (bd.x - o.x) * pr) * CELL + G / 2, py = (o.y + (bd.y - o.y) * pr) * CELL + G / 2, f = n > 1 ? k / (n - 1) : 0;
        var col = f < .5 ? mix('#e8fff9', PAL.mint, f * 2) : mix(PAL.mint, PAL.lilac, (f - .5) * 2);
        ctx.save(); ctx.globalAlpha = 1 - f * .5; ctx.shadowColor = k === 0 ? '#c9fff1' : (f > .6 ? PAL.lilac : PAL.mint); ctx.shadowBlur = k === 0 ? 22 : 11; ctx.fillStyle = col;
        rrect(ctx, px, py, SZ, SZ, 4); ctx.fill(); ctx.restore();
        if (k === 0) {
          var ex = -dir.y, ey = dir.x, cx = px + SZ / 2, cy = py + SZ / 2; ctx.fillStyle = '#14102e';
          for (var c = -1; c <= 1; c += 2) { ctx.beginPath(); ctx.arc(cx + dir.x * 3 + ex * c * 3.4, cy + dir.y * 3 + ey * c * 3.4, 1.8, 0, 6.2832); ctx.fill(); }
        }
      }
      var tl = body[n - 1], tlo = prevBody[n - 1] || tl;
      if (!over && !paused && tPulse - lastSpark > 90) { lastSpark = tPulse; sparks.push({ x: (tlo.x + (tl.x - tlo.x) * pr) * CELL + CELL / 2, y: (tlo.y + (tl.y - tlo.y) * pr) * CELL + CELL / 2, vx: rnd(-12, 12), vy: rnd(-12, 12), life: .8, col: PAL.lilac, r: rnd(.8, 1.8) }); }
      for (i = sparks.length - 1; i >= 0; i--) {
        var sp = sparks[i]; sp.x += sp.vx * sec; sp.y += sp.vy * sec; sp.life -= sec * 1.5;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, sp.life); ctx.fillStyle = sp.col; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.shadowColor = over ? PAL.pink : PAL.mint; ctx.shadowBlur = 10 + Math.sin(tPulse / 400) * 4; ctx.strokeStyle = over ? 'rgba(244,182,209,.8)' : 'rgba(168,230,216,.5)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, cv.w - 2, cv.h - 2); ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,120,150,' + (flash * .3) + ')'; ctx.fillRect(0, 0, cv.w, cv.h); flash -= dt / 400; }
    }
    function mix(a, b, t) {
      var pa = parse(a), pb = parse(b);
      return 'rgb(' + Math.round(pa[0] + (pb[0] - pa[0]) * t) + ',' + Math.round(pa[1] + (pb[1] - pa[1]) * t) + ',' + Math.round(pa[2] + (pb[2] - pa[2]) * t) + ')';
    }
    function parse(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

    /* swipe anywhere on the board */
    var sw = null;
    cv.c.addEventListener('pointerdown', function (e) { sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    cv.c.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1);
      sw.x = e.clientX; sw.y = e.clientY;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { cv.c.addEventListener(n, function () { sw = null; }); });

    /* on-screen pad */
    var pad = el('div', 'dc-pad dc-pad-4');
    [['↑', 0, -1, 'up'], ['←', -1, 0, 'left'], ['→', 1, 0, 'right'], ['↓', 0, 1, 'down']].forEach(function (d) {
      var b = el('button', 'dc-pad-b ' + d[3], d[0]); b.type = 'button'; b.setAttribute('aria-label', 'Move ' + d[3]);
      holdButton(b, function () { turn(d[1], d[2]); }); pad.appendChild(b);
    });
    api.controls(pad);

    reset();
    return {
<<<<<<< HEAD
      hint: touchy ? 'Swipe on the board or use the pad. Eat the pink dots to clear each level; avoid walls and yourself.' : 'Arrow keys or WASD to steer. P pauses. Eat the pink dots to clear each level; avoid walls and yourself.',
=======
      hint: touchy ? 'Swipe on the board or use the pad. Eat the pink dots, avoid walls and yourself.' : 'Arrow keys or WASD to steer. P pauses. Eat the pink dots, avoid walls and yourself.',
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      update: function (dt) { if (over || paused) { draw(dt); return; } acc += dt; var guard = 0; while (acc >= step && guard++ < 5) { acc -= step; tick(); if (over) break; } draw(dt); },
      key: function (e) {
        var k = e.key.toLowerCase();
        if (e.type !== 'keydown') return /^(arrow(up|down|left|right)|[wasd])$/.test(k);   // releases are swallowed, not turned
        if (k === 'arrowup' || k === 'w') turn(0, -1); else if (k === 'arrowdown' || k === 's') turn(0, 1);
        else if (k === 'arrowleft' || k === 'a') turn(-1, 0); else if (k === 'arrowright' || k === 'd') turn(1, 0); else return false;
        return true;
      },
<<<<<<< HEAD
      restart: function () { if (result === 'next') level++; else if (result === 'crash') score = levelStartScore; else { level = 1; score = 0; } startLevel(); },
=======
      restart: reset,
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      setPaused: function (p) { paused = p; },
      destroy: function () { /* canvas is removed with the board */ }
    };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* =====================================================================
     SPACE SHOOTER (auto-fire; you steer)
     ===================================================================== */
  /* neon dart fighter: one clean outline, a glowing canopy and twin engine trails */
  var SHIP_HULL = [[0, -23], [5, -9], [19, 11], [19, 17], [8, 13], [3.5, 19], [0, 15]];
  function drawShip(ctx, x, y, t) {
    var G = '#39ff88', C = '#5df0ff', i, fl, gr;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (i = -1; i <= 1; i += 2) {
      fl = 9 + Math.sin(t / 45 + i) * 3;
      gr = ctx.createLinearGradient(0, 17, 0, 17 + fl + 4); gr.addColorStop(0, 'rgba(234,255,246,.95)'); gr.addColorStop(1, 'rgba(93,240,255,0)');
      ctx.strokeStyle = gr; ctx.shadowColor = C; ctx.shadowBlur = 10; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(i * 4.5, 16); ctx.lineTo(i * 4.5, 17 + fl + 4); ctx.stroke();
    }
    gr = ctx.createLinearGradient(0, -23, 0, 19); gr.addColorStop(0, 'rgba(93,240,255,.38)'); gr.addColorStop(1, 'rgba(57,255,136,.08)');
    ctx.shadowColor = G; ctx.shadowBlur = 16; ctx.strokeStyle = G; ctx.fillStyle = gr; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(SHIP_HULL[0][0], SHIP_HULL[0][1]);
    for (i = 1; i < SHIP_HULL.length; i++) ctx.lineTo(SHIP_HULL[i][0], SHIP_HULL[i][1]);
    for (i = SHIP_HULL.length - 2; i >= 1; i--) ctx.lineTo(-SHIP_HULL[i][0], SHIP_HULL[i][1]);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowColor = C; ctx.shadowBlur = 10; ctx.fillStyle = '#eafff6'; ctx.beginPath(); ctx.ellipse(0, -5, 2.4, 6, 0, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function shooterGame(board, api) {
    var W = 360, H = 480, cv = makeCanvas(W, H), ctx = cv.ctx;
    cv.c.setAttribute('aria-label', 'Space shooter board');
    board.appendChild(cv.c);
    var ship, bullets, rocks, parts, stars, score, lives, t, fireT, spawnT, inv, over, paused, held = { l: false, r: false }, target = null, fireSide = 1;

    function reset() {
      ship = { x: W / 2, y: H - 54 }; bullets = []; rocks = []; parts = []; score = 0; lives = 3; t = 0; fireT = 0; spawnT = 700; inv = 0; over = false; paused = false; target = null;
      stars = []; for (var i = 0; i < 46; i++) stars.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(.4, 1.6), v: rnd(14, 46) });
      api.hud('Score 0', 'Best ' + (api.best() || 0));
    }
    function spawn() {
      var r = rnd(12, 30), pts = [], n = 9;
      for (var i = 0; i < n; i++) pts.push(rnd(.72, 1.1));
      rocks.push({ x: rnd(r, W - r), y: -r - 6, r: r, vy: rnd(48, 86) + Math.min(t / 1000 * 2.6, 90), vx: rnd(-26, 26), rot: rnd(0, 6.28), vr: rnd(-1.6, 1.6), hp: r > 22 ? 3 : r > 17 ? 2 : 1, pts: pts, hue: Math.random() < .5 ? PAL.lilac : PAL.peach });
    }
    function boom(x, y, col, n) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.28), s = rnd(40, 170); parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: col }); } }
    function addScore(n) { score += n; api.hud('Score ' + score, 'Best ' + Math.max(score, api.best() || 0)); }

    function update(dt) {
      var s = dt / 1000;
      t += dt;
      stars.forEach(function (st) { st.y += st.v * s * (1 + t / 90000); if (st.y > H) { st.y = -2; st.x = rnd(0, W); } });
      if (!over && !paused) {
        var dir = (held.r ? 1 : 0) - (held.l ? 1 : 0);
        if (target != null) ship.x += (target - ship.x) * Math.min(1, s * 14); else ship.x += dir * 300 * s;
        ship.x = clamp(ship.x, 18, W - 18);
        fireT -= dt; if (fireT <= 0) { fireT = 210; fireSide = -fireSide; SFX.play('shoot', 90); bullets.push({ x: ship.x + fireSide * 9, y: ship.y - 14 }); }
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(340, 1000 - t / 40); }
        inv = Math.max(0, inv - dt);
        bullets.forEach(function (b) { b.y -= 520 * s; });
        bullets = bullets.filter(function (b) { return b.y > -12; });
        rocks.forEach(function (r) { r.y += r.vy * s; r.x += r.vx * s; r.rot += r.vr * s; if (r.x < r.r || r.x > W - r.r) r.vx *= -1; });
        /* bullets hit rocks */
        bullets.forEach(function (b) {
          for (var i = 0; i < rocks.length; i++) {
            var r = rocks[i], dx = b.x - r.x, dy = b.y - r.y;
            if (dx * dx + dy * dy < r.r * r.r) { b.y = -99; r.hp--; r.flash = 90; SFX.play('hit', 60); boom(b.x, b.y < 0 ? r.y : b.y, PAL.pink, 3); if (r.hp <= 0) { r.dead = true; SFX.play('boom', 50); addScore(r.r > 22 ? 25 : r.r > 17 ? 15 : 10); boom(r.x, r.y, r.hue, 14); } break; }
          }
        });
        rocks = rocks.filter(function (r) { return !r.dead && r.y < H + r.r + 20; });
        /* rocks hit the ship */
        if (!inv) {
          for (var j = 0; j < rocks.length; j++) {
            var q = rocks[j], ex = q.x - ship.x, ey = q.y - ship.y;
            if (ex * ex + ey * ey < (q.r + 11) * (q.r + 11)) {
              q.dead = true; lives--; inv = 1400; SFX.play('hurt'); boom(ship.x, ship.y, '#ff8aa0', 22);
              if (lives <= 0) { over = true; api.over(score); }
              break;
            }
          }
        }
      }
      parts.forEach(function (p) { p.x += p.vx * s; p.y += p.vy * s; p.life -= s * 1.7; });
      parts = parts.filter(function (p) { return p.life > 0; });
      rocks.forEach(function (r) { if (r.flash) r.flash = Math.max(0, r.flash - dt); });
      draw();
    }

    function draw() {
      ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(218,200,246,.7)';
      stars.forEach(function (st) { ctx.globalAlpha = .25 + st.s * .3; ctx.fillRect(st.x, st.y, st.s, st.s * 1.6); });
      ctx.globalAlpha = 1;
      /* bullets */
      ctx.save(); ctx.shadowColor = PAL.pink; ctx.shadowBlur = 10; ctx.strokeStyle = PAL.pink; ctx.lineWidth = 3; ctx.lineCap = 'round';
      bullets.forEach(function (b) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + 10); ctx.stroke(); });
      ctx.restore();
      /* rocks */
      rocks.forEach(function (r) {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.shadowColor = r.hue; ctx.shadowBlur = r.flash ? 22 : 8; ctx.strokeStyle = r.flash ? '#fff' : r.hue; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(218,200,246,.08)';
        ctx.beginPath();
        for (var i = 0; i < r.pts.length; i++) { var a = i / r.pts.length * 6.2832, rr = r.r * r.pts[i]; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      });
      /* ship */
      if (!over && (!inv || Math.floor(inv / 90) % 2 === 0)) {
        drawShip(ctx, ship.x, ship.y, t);
      }
      /* sparks */
      parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 2.5, 2.5); });
      ctx.globalAlpha = 1;
      /* lives */
      ctx.font = '600 14px "IBM Plex Mono", monospace'; ctx.textBaseline = 'top'; ctx.fillStyle = PAL.pink;
      var hearts = ''; for (var h = 0; h < lives; h++) hearts += '♥ '; ctx.fillText(hearts, 10, 8);
    }

    /* touch / mouse: the ship follows your finger */
    function follow(e) { target = clamp(pointerPos(cv, e).x, 18, W - 18); }
    cv.c.addEventListener('pointerdown', function (e) { follow(e); try { cv.c.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    cv.c.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') follow(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.c.addEventListener(n, function () { target = null; }); });

    var pad = el('div', 'dc-pad dc-pad-2');
    [['◀', 'l'], ['▶', 'r']].forEach(function (d) {
      var b = el('button', 'dc-pad-b ' + (d[1] === 'l' ? 'left' : 'right'), d[0]); b.type = 'button'; b.setAttribute('aria-label', d[1] === 'l' ? 'Move left' : 'Move right');
      holdButton(b, function () { held[d[1]] = true; target = null; }, function () { held[d[1]] = false; }); pad.appendChild(b);
    });
    api.controls(pad);

    reset();
    return {
      hint: touchy ? 'Drag on the board or hold ◀ ▶ to steer. Your ship fires by itself. Three hearts.' : '← → or A D to steer, or drag with the mouse. Your ship fires by itself. P pauses.',
      update: function (dt) { update(Math.min(dt, 50)); },
      key: function (e) {
        var k = e.key.toLowerCase(), down = e.type === 'keydown';
        if (k === 'arrowleft' || k === 'a') { held.l = down; target = null; return true; }
        if (k === 'arrowright' || k === 'd') { held.r = down; target = null; return true; }
        return false;
      },
      restart: reset,
      setPaused: function (p) { paused = p; held.l = held.r = false; },
      destroy: function () { held.l = held.r = false; }
    };
  }

  /* =====================================================================
     MEMORY MATCH (8 pairs, fewest moves wins)
     ===================================================================== */
  function memoryGame(board, api) {
    var SYMS = ['AI', 'ML', 'JS', 'PY', 'SQL', 'GIT', 'API', 'CSS'], COLS = [PAL.lilac, PAL.pink, PAL.mint, PAL.peach];
    var grid = el('div', 'dc-mem'), deck, open, moves, matched, lock, timer, secs, over, paused, started;
    board.appendChild(grid);

    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function hud() { api.hud('Moves ' + moves + ' · ' + fmt(secs), 'Best ' + (api.best() ? api.best() + ' moves' : '–')); }
    function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

    function reset() {
      clearInterval(timer); started = false; secs = 0; moves = 0; matched = 0; open = []; lock = false; over = false; paused = false;
      deck = shuffle(SYMS.concat(SYMS)).map(function (s, i) { return { s: s, c: COLS[SYMS.indexOf(s) % 4], done: false, open: false, i: i }; });
      grid.innerHTML = '';
      deck.forEach(function (c) {
        var b = el('button', 'dc-mem-c', '<span class="in"><span class="f">?</span><span class="b" style="--c:' + c.c + '">' + c.s + '</span></span>');
        b.type = 'button'; b.setAttribute('aria-label', 'Card ' + (c.i + 1) + ', face down');
        b.addEventListener('click', function () { flip(c, b); });
        c.el = b; grid.appendChild(b);
      });
      hud();
    }
    function startTimer() { if (started) return; started = true; timer = setInterval(function () { if (!paused && !over) { secs++; hud(); } }, 1000); }
    function flip(c, b) {
      if (lock || over || paused || c.open || c.done) return;
      SFX.play('flip'); startTimer(); c.open = true; b.classList.add('is-open'); b.setAttribute('aria-label', 'Card ' + (c.i + 1) + ', ' + c.s);
      open.push(c);
      if (open.length < 2) return;
      moves++; hud();
      var a = open[0], d = open[1]; open = [];
      if (a.s === d.s) {
        a.done = d.done = true; matched++; setTimeout(function () { SFX.play('match'); }, 120);
        setTimeout(function () { a.el.classList.add('is-done'); d.el.classList.add('is-done'); }, 200);
        if (matched === SYMS.length) { over = true; clearInterval(timer); setTimeout(function () { api.over(moves, 'Cleared in ' + moves + ' moves, ' + fmt(secs) + '.'); }, 500); }
      } else {
        lock = true; setTimeout(function () { SFX.play('miss'); }, 200);
        setTimeout(function () {
          [a, d].forEach(function (x) { x.open = false; x.el.classList.remove('is-open'); x.el.setAttribute('aria-label', 'Card ' + (x.i + 1) + ', face down'); });
          lock = false;
        }, 760);
      }
    }
    api.controls(null);
    reset();
    return {
      hint: touchy ? 'Tap two cards to flip them. Match all eight pairs in the fewest moves.' : 'Click two cards to flip them. Match all eight pairs in the fewest moves.',
      update: function () { /* no animation loop needed */ },
      key: function () { return false; },
      restart: reset,
      setPaused: function (p) { paused = p; },
      destroy: function () { clearInterval(timer); },
      noLoop: true
    };
  }

  /* =====================================================================
     NEON-MAZE (pac-man style: eat every dot, dodge the ghosts, levels go on)
     ===================================================================== */
  var MAZES = [
    ['###############', '#o.....#.....o#', '#.##.#.#.#.##.#', '#.............#', '#.##.#####.##.#', '#....#...#....#', '####.#.#.#.####', '#......#......#', '#.##.#####.##.#', '#.#.........#.#', '#.#.##.#.##.#.#', '#....#...#....#', '#.##.#.#.#.##.#', '#o...........o#', '###############'],
    ['###############', '#o...........o#', '#.###.###.###.#', '#.............#', '#.#.#######.#.#', '#.#.........#.#', '#...##...##...#', '###.#.....#.###', '#.....###.....#', '#.###.....###.#', '#.#.#.###.#.#.#', '#.............#', '#.##.#####.##.#', '#o...........o#', '###############'],
    ['###############', '#o.....#.....o#', '#.####.#.####.#', '#.............#', '#.##.#.#.#.##.#', '#.#..#...#..#.#', '#.#.##.#.##.#.#', '#...#.....#...#', '#.#.#.###.#.#.#', '#.#...#.#...#.#', '#.####.#.####.#', '#.............#', '#.##.#####.##.#', '#o...........o#', '###############']
  ];
  var DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function mazeGame(board, api) {
    var N = 15, CELL = 24, cv = makeCanvas(N * CELL, N * CELL), ctx = cv.ctx;
    cv.c.setAttribute('aria-label', 'Neon-Maze board');
    board.appendChild(cv.c);
    var walls = document.createElement('canvas'), wctx = walls.getContext('2d');
    var map, dotsLeft, pac, ghosts, score, lives, level, over, paused, frightT, ready, banner, bannerT, flash, tt = 0, starts, pacStart, want;
    var COLS = [PAL.pink, PAL.mint, PAL.lilac, PAL.peach];

    function loadMap() {
      var src = MAZES[(level - 1) % MAZES.length], g = [], x, y;
      for (y = 0; y < N; y++) { g[y] = []; for (x = 0; x < N; x++) g[y][x] = (src[y] && src[y][x]) || '#'; }
      /* anything the player could not reach becomes wall, so a level can always be finished */
      var seen = {}, q = [[7, 13]], qi = 0;
      g[13][7] = ' ';                                             // the start square never holds a dot
      seen['7,13'] = 1;
      while (qi < q.length) { var p = q[qi++]; DIRS4.forEach(function (d) { var nx = p[0] + d[0], ny = p[1] + d[1], k = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen[k] || g[ny][nx] === '#') return; seen[k] = 1; q.push([nx, ny]); }); }
      dotsLeft = 0;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) { if (!seen[x + ',' + y]) g[y][x] = '#'; else if (g[y][x] === '.' || g[y][x] === 'o') dotsLeft++; }
      map = g;
      /* bake the walls once */
      walls.width = cv.c.width; walls.height = cv.c.height; wctx.setTransform(cv.c.width / cv.w, 0, 0, cv.c.height / cv.h, 0, 0);
      wctx.clearRect(0, 0, cv.w, cv.h);
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        if (map[y][x] !== '#') continue;
        wctx.save(); wctx.shadowColor = 'rgba(150,120,230,.9)'; wctx.shadowBlur = 8; wctx.fillStyle = 'rgba(70,52,130,.55)'; wctx.strokeStyle = 'rgba(190,165,245,.85)'; wctx.lineWidth = 1.4;
        rrect(wctx, x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6, 6); wctx.fill(); wctx.stroke(); wctx.restore();
      }
    }
    function open(x, y) { return x >= 0 && y >= 0 && x < N && y < N && map[y][x] !== '#'; }
    function nearestOpen(x, y) {
      if (open(x, y)) return [x, y];
      for (var r = 1; r < N; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (open(x + dx, y + dy)) return [x + dx, y + dy];
      return [7, 13];
    }
    function mk(x, y) { return { x: x, y: y, dx: 0, dy: 0, p: 0 }; }
    function place() {
      pacStart = [7, 13]; pac = mk(7, 13); want = null;
      var n = Math.min(4, 1 + level), spots = [[1, 3], [13, 3], [7, 3], [6, 7]];
      ghosts = [];
      for (var i = 0; i < n; i++) { var s = nearestOpen(spots[i][0], spots[i][1]), g = mk(s[0], s[1]); g.col = COLS[i]; g.i = i; g.home = s; g.hold = 700 + i * 1300; ghosts.push(g); }
      ready = 1100; frightT = 0;
    }
    function reset() {
      level = 1; score = 0; lives = 3; over = false; paused = false; banner = ''; bannerT = 0; flash = 0; tt = 0;
      loadMap(); place(); hud();
    }
    function hud() { var h = ''; for (var i = 0; i < lives; i++) h += '♥'; api.hud('Score ' + score + ' · Lv ' + level + ' · ' + h, 'Best ' + Math.max(score, api.best() || 0)); }
    function nextLevel() { level++; SFX.play('level'); loadMap(); place(); banner = 'LEVEL ' + level; bannerT = 1400; hud(); }

    function advance(e, d, arrive) {
      if (!e.dx && !e.dy) { arrive(e); if (!e.dx && !e.dy) return; }
      e.p += d;
      while (e.p >= 1) {
        e.x += e.dx; e.y += e.dy; e.p -= 1; arrive(e);
        if (!e.dx && !e.dy) { e.p = 0; break; }
      }
    }
    function pacArrive(e) {
      var c = map[e.y][e.x];
      if (c === '.' || c === 'o') {
        map[e.y][e.x] = ' '; dotsLeft--; if (c === 'o') SFX.play('power'); else SFX.play('chomp', 60);
        if (c === 'o') { score += 50; frightT = Math.max(2600, 6500 - (level - 1) * 700); ghosts.forEach(function (g) { g.eatenChain = 0; }); } else score += 10;
        hud();
        if (dotsLeft <= 0) { return; }
      }
      if (want && open(e.x + want[0], e.y + want[1])) { e.dx = want[0]; e.dy = want[1]; }
      else if (!(e.dx || e.dy) || !open(e.x + e.dx, e.y + e.dy)) { e.dx = 0; e.dy = 0; }
    }
    function ghostArrive(g) {
      var opts = [], back = [-g.dx, -g.dy], i;
      for (i = 0; i < 4; i++) { var d = DIRS4[i]; if (open(g.x + d[0], g.y + d[1]) && !(d[0] === back[0] && d[1] === back[1])) opts.push(d); }
      if (!opts.length) opts = [back];
      var pick, chase = Math.min(.85, .5 + level * .06);
      if (frightT > 0 || Math.random() > chase) pick = opts[(Math.random() * opts.length) | 0];
      else {
        var tx = pac.x + (g.i % 2 ? pac.dx * 3 : 0), ty = pac.y + (g.i % 2 ? pac.dy * 3 : 0), best = 1e9;
        opts.forEach(function (d) { var dd = Math.pow(g.x + d[0] - tx, 2) + Math.pow(g.y + d[1] - ty, 2); if (dd < best) { best = dd; pick = d; } });
      }
      g.dx = pick[0]; g.dy = pick[1];
    }
    function setWant(dx, dy) {
      want = [dx, dy];
      if (pac.dx === -dx && pac.dy === -dy && (pac.dx || pac.dy)) { pac.x += pac.dx; pac.y += pac.dy; pac.dx = dx; pac.dy = dy; pac.p = 1 - pac.p; }   // reverse in place
    }
    function loseLife() {
      lives--; flash = 1; SFX.play('lose'); hud();
      if (lives <= 0) { over = true; api.over(score, 'Score ' + score + ' · reached level ' + level); return; }
      var keepDots = map; place(); map = keepDots; ready = 1200;
    }
    function rpos(e) { return { x: e.x + e.dx * e.p, y: e.y + e.dy * e.p }; }

    function update(dt) {
      tt += dt;
      if (flash > 0) flash -= dt / 420;
      if (!over && !paused) {
        if (bannerT > 0) { bannerT -= dt; }
        else if (ready > 0) { ready -= dt; }
        else {
          var s = dt / 1000;
          advance(pac, 5.4 * s, pacArrive);
          if (dotsLeft <= 0) { nextLevel(); return; }
          frightT = Math.max(0, frightT - dt);
          ghosts.forEach(function (g) {
            if (g.hold > 0) { g.hold -= dt; return; }
            var sp = frightT > 0 ? 2.5 : Math.min(5, 3.4 + (level - 1) * .35);
            advance(g, sp * s, ghostArrive);
          });
          var pp = rpos(pac);
          for (var i = 0; i < ghosts.length; i++) {
            var g = ghosts[i]; if (g.hold > 0) continue;
            var gp = rpos(g), d2 = Math.pow(gp.x - pp.x, 2) + Math.pow(gp.y - pp.y, 2);
            if (d2 < .42) {
              if (frightT > 0) { g.eatenChain = (g.eatenChain || 0) + 1; SFX.play('ghost'); score += 100 * Math.pow(2, Math.min(2, g.eatenChain)); g.x = g.home[0]; g.y = g.home[1]; g.dx = g.dy = 0; g.p = 0; g.hold = 2200; hud(); }
              else { loseLife(); break; }
            }
          }
        }
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, cv.w, cv.h);
      ctx.drawImage(walls, 0, 0, cv.w, cv.h);
      var x, y, pulse = .75 + Math.sin(tt / 180) * .25;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var c = map[y][x];
        if (c === '.') { ctx.fillStyle = 'rgba(168,230,216,.85)'; ctx.fillRect(x * CELL + CELL / 2 - 1.8, y * CELL + CELL / 2 - 1.8, 3.6, 3.6); }
        else if (c === 'o') { ctx.save(); ctx.shadowColor = PAL.pink; ctx.shadowBlur = 14; ctx.fillStyle = PAL.pink; ctx.beginPath(); ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 5.2 * pulse + 1, 0, 6.2832); ctx.fill(); ctx.restore(); }
      }
      /* ghosts */
      ghosts.forEach(function (g) {
        var p = rpos(g), cx = (p.x + .5) * CELL, cy = (p.y + .5) * CELL, r = CELL * .42;
        var scared = frightT > 0 && g.hold <= 0, blink = scared && frightT < 1600 && Math.floor(tt / 160) % 2;
        ctx.save(); ctx.globalAlpha = g.hold > 0 ? .45 : 1; ctx.shadowColor = scared ? '#7b8bff' : g.col; ctx.shadowBlur = 12; ctx.fillStyle = scared ? (blink ? '#f4f0ff' : '#5a6bff') : g.col;
        ctx.beginPath(); ctx.arc(cx, cy - 1, r, Math.PI, 0); ctx.lineTo(cx + r, cy + r);
        var w = r * 2 / 4; for (var i = 0; i < 4; i++) { var sx = cx + r - i * w; ctx.quadraticCurveTo(sx - w / 4, cy + r - 5, sx - w / 2, cy + r - 1); ctx.quadraticCurveTo(sx - w * .75, cy + r + 2, sx - w, cy + r); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 4, cy - 3, 3.2, 0, 6.2832); ctx.arc(cx + 4, cy - 3, 3.2, 0, 6.2832); ctx.fill();
        ctx.fillStyle = scared ? '#1a1030' : '#14102e'; ctx.beginPath(); ctx.arc(cx - 4 + g.dx * 1.4, cy - 3 + g.dy * 1.4, 1.6, 0, 6.2832); ctx.arc(cx + 4 + g.dx * 1.4, cy - 3 + g.dy * 1.4, 1.6, 0, 6.2832); ctx.fill();
      });
      /* pac */
      if (!over) {
        var pp = rpos(pac), px = (pp.x + .5) * CELL, py = (pp.y + .5) * CELL, ang = Math.atan2(pac.dy || 0, pac.dx || 1), mouth = (pac.dx || pac.dy) ? Math.abs(Math.sin(tt / 70)) * .36 : .12;
        ctx.save(); ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffd98a';
        ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, CELL * .42, ang + mouth * Math.PI, ang + (2 - mouth) * Math.PI); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (ready > 0 && !over && bannerT <= 0) { ctx.fillStyle = PAL.mint; ctx.font = '600 15px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('READY!', cv.w / 2, 7.5 * CELL + 5); ctx.textAlign = 'left'; }
      if (bannerT > 0) { ctx.fillStyle = 'rgba(7,5,15,.6)'; ctx.fillRect(0, 6 * CELL, cv.w, 3 * CELL); ctx.fillStyle = PAL.pink; ctx.shadowColor = PAL.pink; ctx.shadowBlur = 16; ctx.font = '600 24px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText(banner, cv.w / 2, 7.5 * CELL + 8); ctx.textAlign = 'left'; ctx.shadowBlur = 0; }
      if (flash > 0) { ctx.fillStyle = 'rgba(255,120,150,' + (flash * .3) + ')'; ctx.fillRect(0, 0, cv.w, cv.h); }
    }

    /* swipe + pad */
    var sw = null;
    cv.c.addEventListener('pointerdown', function (e) { sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    cv.c.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
      if (Math.abs(dx) > Math.abs(dy)) setWant(dx > 0 ? 1 : -1, 0); else setWant(0, dy > 0 ? 1 : -1);
      sw.x = e.clientX; sw.y = e.clientY;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { cv.c.addEventListener(n, function () { sw = null; }); });
    var pad = el('div', 'dc-pad dc-pad-4');
    [['↑', 0, -1, 'up'], ['←', -1, 0, 'left'], ['→', 1, 0, 'right'], ['↓', 0, 1, 'down']].forEach(function (d) {
      var b = el('button', 'dc-pad-b ' + d[3], d[0]); b.type = 'button'; b.setAttribute('aria-label', 'Move ' + d[3]);
      holdButton(b, function () { setWant(d[1], d[2]); }); pad.appendChild(b);
    });
    api.controls(pad);

    reset();
    return {
      hint: touchy ? 'Swipe or use the pad. Eat every dot, grab pink power pellets to hunt ghosts. Clear the maze to level up.' : 'Arrow keys or WASD. Eat every dot, grab pink power pellets to hunt ghosts. Clear the maze to level up.',
      update: function (dt) { update(Math.min(dt, 50)); },
      key: function (e) {
        var k = e.key.toLowerCase();
        if (e.type !== 'keydown') return /^(arrow(up|down|left|right)|[wasd])$/.test(k);
        if (k === 'arrowup' || k === 'w') setWant(0, -1); else if (k === 'arrowdown' || k === 's') setWant(0, 1);
        else if (k === 'arrowleft' || k === 'a') setWant(-1, 0); else if (k === 'arrowright' || k === 'd') setWant(1, 0); else return false;
        return true;
      },
      restart: reset,
      setPaused: function (p) { paused = p; },
      destroy: function () { /* nothing to clean up */ }
    };
  }

  /* =====================================================================
     PIXEL RUSH (auto-running cube: jump spikes, gaps and blocks; every level is faster)
     ===================================================================== */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var RUSH_PROFILES = [
    { name: 'Warm Up',      w: { s1: 34, s2: 14, s3: 4,  b: 16, g: 8,  st: 0,  br: 0 },  tight: 0,  speed: 0 },
    { name: 'Stairway',     w: { s1: 10, s2: 6,  s3: 2,  b: 18, g: 4,  st: 34, br: 0 },  tight: 10, speed: 5 },
    { name: 'The Void',     w: { s1: 10, s2: 5,  s3: 2,  b: 6,  g: 28, st: 0,  br: 30 }, tight: 15, speed: 10 },
    { name: 'Thorn Garden', w: { s1: 12, s2: 30, s3: 28, b: 8,  g: 6,  st: 0,  br: 0 },  tight: 25, speed: 10 },
    { name: 'Mixer',        w: { s1: 14, s2: 12, s3: 8,  b: 14, g: 12, st: 14, br: 12 }, tight: 30, speed: 15 },
    { name: 'Overdrive',    w: { s1: 12, s2: 14, s3: 10, b: 12, g: 12, st: 14, br: 14 }, tight: 45, speed: 40 }
  ];
  var RUSH_THEMES = [
    { bg: ['#0c0820', '#170f33'], ground: '#a8e6d8', spike: '#f4b6d1', block: '#dac8f6', cube: '#a8e6d8' },
    { bg: ['#170a1d', '#2c1133'], ground: '#ffb98a', spike: '#dac8f6', block: '#a8e6d8', cube: '#ffb98a' },
    { bg: ['#06121f', '#0b2338'], ground: '#8ec9ff', spike: '#ffb98a', block: '#a8e6d8', cube: '#8ec9ff' },
    { bg: ['#1a0a14', '#30102a'], ground: '#f4b6d1', spike: '#ffe08a', block: '#dac8f6', cube: '#f4b6d1' },
    { bg: ['#0a1a14', '#10291f'], ground: '#9be58a', spike: '#f4b6d1', block: '#ffe08a', cube: '#9be58a' },
    { bg: ['#140a26', '#210f42'], ground: '#dac8f6', spike: '#ff8fa0', block: '#8ec9ff', cube: '#dac8f6' }
  ];
  function tint(hex, a) { return 'rgba(' + parseInt(hex.substr(1, 2), 16) + ',' + parseInt(hex.substr(3, 2), 16) + ',' + parseInt(hex.substr(5, 2), 16) + ',' + a + ')'; }

  function rushGame(board, api) {
    var W = 480, H = 270, GY = 208, S = 28, PX = 96, cv = makeCanvas(W, H), ctx = cv.ctx;
    cv.c.setAttribute('aria-label', 'Pixel Rush board');
    board.appendChild(cv.c);
    var T = RUSH_THEMES[0], PF = RUSH_PROFILES[0], level, obs, endX, sx, py, vy, grounded, held, rot, over, paused, dead, ready, parts, tt, clearT, speed, stars, deadT;

    function build() {
      PF = RUSH_PROFILES[(level - 1) % RUSH_PROFILES.length]; T = RUSH_THEMES[(level - 1) % RUSH_THEMES.length];
      var r = rng(level * 7919 + 13), x = 560, lap = Math.floor((level - 1) / RUSH_PROFILES.length), count = Math.min(52, 12 + level * 3 + (PF.tight >> 3)), gapMax = 56 + 5 * Math.min(level, 8), keys = Object.keys(PF.w), total = 0, spd = Math.min(420, 245 + (level - 1) * 14 + PF.speed);
      keys.forEach(function (k) { total += PF.w[k]; });
      obs = [];
      for (var i = 0; i < count; i++) {
        var roll = r() * total, pick = keys[0], acc2 = 0, wdt = 0;
        for (var q = 0; q < keys.length; q++) { acc2 += PF.w[keys[q]]; if (roll < acc2) { pick = keys[q]; break; } }
        if (pick === 's1') { obs.push({ t: 's', n: 1, w: 28, x: x }); wdt = 28; }
        else if (pick === 's2') { obs.push({ t: 's', n: 2, w: 56, x: x }); wdt = 56; }
        else if (pick === 's3') { obs.push({ t: 's', n: 3, w: 84, x: x }); wdt = 84; }
        else if (pick === 'b') { var bw = 28 + (r() < .4 ? 28 : 0); obs.push({ t: 'b', h: r() < .6 ? 28 : 56, w: bw, x: x }); wdt = bw; }
        else if (pick === 'g') { var gw = 56 + ((r() * (gapMax - 56)) | 0); obs.push({ t: 'g', w: gw, x: x }); wdt = gw; }
        else if (pick === 'st') { obs.push({ t: 'b', h: 28, w: 28, x: x }); obs.push({ t: 'b', h: 56, w: 56, x: x + 28 }); wdt = 84; }
        else { obs.push({ t: 'g', w: 150, x: x }); obs.push({ t: 'b', h: 28, w: 28, x: x + 61 }); wdt = 150; }   // bridge: a long pit with one stepping block
        x += wdt + 205 + r() * 120 - Math.min(level * 6, 40) - PF.tight - lap * 6;
        x = Math.max(x, obs[obs.length - 1].x + wdt + Math.max(165, spd * .62));          // always leave time to land and react
      }
      endX = x + 180;
    }
    function startLevel() {
      build(); sx = 0; py = GY - S; vy = 0; grounded = true; rot = 0; dead = false; parts = []; ready = 700; clearT = 0; deadT = 0;
      speed = Math.min(420, 245 + (level - 1) * 14 + PF.speed);
    }
    function reset() { level = 1; over = false; paused = false; held = false; tt = 0; stars = []; for (var i = 0; i < 40; i++) stars.push({ x: rnd(0, W), y: rnd(0, GY - 20), s: rnd(.5, 1.6), v: rnd(.05, .2) }); startLevel(); hud(); }
    function hud() { api.hud('Level ' + level + ' · ' + Math.min(100, Math.floor(sx / endX * 100)) + '%', 'Best Lv ' + Math.max(level, api.best() || 0)); }
    function die() {
      dead = true; deadT = 0; SFX.play('crash');
      for (var i = 0; i < 22; i++) { var a = rnd(0, 6.28), s = rnd(60, 280); parts.push({ x: PX + S / 2, y: py + S / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 1 }); }
    }
    function inGap(wx) { for (var i = 0; i < obs.length; i++) { var o = obs[i]; if (o.t === 'g' && wx > o.x && wx < o.x + o.w) return true; } return false; }

    function update(dt) {
      var s = dt / 1000; tt += dt;
      stars.forEach(function (st) { st.x -= st.v * (dead ? 0 : speed) * s; if (st.x < 0) { st.x = W; st.y = rnd(0, GY - 20); } });
      parts.forEach(function (p) { p.x += p.vx * s; p.y += p.vy * s; p.vy += 900 * s; p.life -= s * 1.1; });
      parts = parts.filter(function (p) { return p.life > 0; });
      if (dead) { deadT += dt; if (deadT > 650 && !over) { over = true; api.over(level, 'Level ' + level + ' · ' + Math.min(99, Math.floor(sx / endX * 100)) + '% before the crash'); } draw(); return; }
      if (paused) { draw(); return; }
      if (clearT > 0) { clearT -= dt; if (clearT <= 0) { level++; startLevel(); hud(); } draw(); return; }
      if (ready > 0) { ready -= dt; draw(); return; }
      sx += speed * s;
      var wx = sx + PX, prevFoot = py + S;
      if (grounded && held) { vy = -640; grounded = false; SFX.play('jump', 80); }
      vy += 2250 * s; py += vy * s;
      var foot = py + S, surf = Infinity, i, o;
      if (!inGap(wx + S / 2)) surf = GY;
      for (i = 0; i < obs.length; i++) {
        o = obs[i]; if (o.t !== 'b') continue;
        if (wx + S - 4 > o.x && wx + 4 < o.x + o.w) {
          var top = GY - o.h;
          if (prevFoot <= top + 10 && foot >= top) surf = Math.min(surf, top);
          else if (foot > top + 10 && py < GY) { die(); }
        }
        if (o.x > wx + 100) break;
      }
      if (dead) { draw(); return; }
      if (foot >= surf && vy >= 0 && surf !== Infinity) { py = surf - S; vy = 0; if (!grounded) rot = Math.round(rot / 90) * 90; grounded = true; }
      else grounded = false;
      if (!grounded) rot += 520 * s;
      if (py > H + 30) { die(); draw(); return; }
      /* spikes */
      for (i = 0; i < obs.length; i++) {
        o = obs[i]; if (o.t !== 's') continue;
        if (o.x > wx + 80) break; if (o.x + o.w < wx) continue;
        for (var k = 0; k < o.n; k++) {
          var x0 = o.x + k * 28 + 8, x1 = o.x + k * 28 + 20;
          if (wx + S - 5 > x0 && wx + 5 < x1 && py + S > GY - 20 && py + 4 < GY) { die(); break; }
        }
        if (dead) break;
      }
      if (!dead && wx >= endX) { clearT = 1300; SFX.play('level'); }
      hud(); draw();
    }
    function draw() {
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(218,200,246,.55)'; stars.forEach(function (st) { ctx.globalAlpha = .25 + st.s / 2.4; ctx.fillRect(st.x, st.y, st.s, st.s); }); ctx.globalAlpha = 1;
      /* far grid */
      ctx.strokeStyle = 'rgba(218,200,246,.06)'; ctx.lineWidth = 1; ctx.beginPath();
      var off = (sx * .3) % 40; for (var gx = -off; gx < W; gx += 40) { ctx.moveTo(gx, 0); ctx.lineTo(gx, GY); }
      for (var gy = 0; gy < GY; gy += 40) { ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); } ctx.stroke();
      /* ground with gaps */
      var segs = [[0, W]], i, o;
      for (i = 0; i < obs.length; i++) {
        o = obs[i]; if (o.t !== 'g') continue;
        var gl = o.x - sx, gr = gl + o.w; if (gr < 0 || gl > W) continue;
        var ns = []; segs.forEach(function (sg) { if (gr <= sg[0] || gl >= sg[1]) ns.push(sg); else { if (gl > sg[0]) ns.push([sg[0], gl]); if (gr < sg[1]) ns.push([gr, sg[1]]); } }); segs = ns;
      }
      segs.forEach(function (sg) {
        ctx.fillStyle = 'rgba(70,52,130,.45)'; ctx.fillRect(sg[0], GY, sg[1] - sg[0], H - GY);
        ctx.save(); ctx.shadowColor = T.ground; ctx.shadowBlur = 12; ctx.fillStyle = T.ground; ctx.fillRect(sg[0], GY - 1, sg[1] - sg[0], 2.4); ctx.restore();
      });
      /* obstacles */
      for (i = 0; i < obs.length; i++) {
        o = obs[i]; var ox = o.x - sx; if (ox > W + 10) break; if (ox + o.w < -10) continue;
        if (o.t === 's') {
          ctx.save(); ctx.shadowColor = T.spike; ctx.shadowBlur = 12; ctx.fillStyle = tint(T.spike, .22); ctx.strokeStyle = T.spike; ctx.lineWidth = 2; ctx.lineJoin = 'round';
          for (var k = 0; k < o.n; k++) { var x0 = ox + k * 28; ctx.beginPath(); ctx.moveTo(x0 + 1, GY); ctx.lineTo(x0 + 14, GY - 26); ctx.lineTo(x0 + 27, GY); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          ctx.restore();
        } else if (o.t === 'b') {
          ctx.save(); ctx.shadowColor = T.block; ctx.shadowBlur = 12; ctx.fillStyle = tint(T.block, .16); ctx.strokeStyle = T.block; ctx.lineWidth = 2;
          for (var j = 0; j < o.w / 28; j++) for (var hh = 0; hh < o.h / 28; hh++) { rrect(ctx, ox + j * 28 + 1, GY - (hh + 1) * 28 + 1, 26, 26, 4); ctx.fill(); ctx.stroke(); }
          ctx.restore();
        }
      }
      /* finish line */
      var fx = endX - sx; if (fx < W + 20) { ctx.save(); ctx.shadowColor = PAL.peach; ctx.shadowBlur = 14; ctx.fillStyle = PAL.peach; ctx.fillRect(fx, 0, 3, GY); ctx.restore(); }
      /* player */
      if (!dead) {
        ctx.save(); ctx.translate(PX + S / 2, py + S / 2); ctx.rotate(rot * Math.PI / 180);
        ctx.shadowColor = T.cube; ctx.shadowBlur = 16; ctx.fillStyle = tint(T.cube, .28); ctx.strokeStyle = T.cube; ctx.lineWidth = 2.4;
        rrect(ctx, -S / 2 + 1, -S / 2 + 1, S - 2, S - 2, 5); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.fillRect(-7, -6, 5, 5); ctx.fillRect(3, -6, 5, 5); ctx.fillStyle = PAL.pink; ctx.fillRect(-6, 5, 12, 2.6);
        ctx.restore();
      }
      parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = T.cube; ctx.fillRect(p.x, p.y, 4, 4); }); ctx.globalAlpha = 1;
      /* progress bar */
      ctx.fillStyle = 'rgba(218,200,246,.14)'; ctx.fillRect(14, 12, W - 28, 5);
      var pr = Math.min(1, sx / endX), pg = ctx.createLinearGradient(14, 0, W - 14, 0); pg.addColorStop(0, PAL.lilac); pg.addColorStop(1, PAL.pink); ctx.fillStyle = pg; ctx.fillRect(14, 12, (W - 28) * pr, 5);
      ctx.font = '600 13px "IBM Plex Mono", monospace'; ctx.textBaseline = 'top'; ctx.fillStyle = T.block; ctx.fillText('LEVEL ' + level + ' · ' + PF.name.toUpperCase(), 14, 24);
      if (ready > 0 && !dead) { ctx.fillStyle = T.ground; ctx.textAlign = 'center'; ctx.font = '600 18px "IBM Plex Mono", monospace'; ctx.fillText(touchy ? 'TAP TO JUMP' : 'PRESS SPACE TO JUMP', W / 2, 78); ctx.textAlign = 'left'; }
      if (clearT > 0) { ctx.fillStyle = 'rgba(7,5,15,.55)'; ctx.fillRect(0, 80, W, 70); ctx.save(); ctx.shadowColor = PAL.peach; ctx.shadowBlur = 16; ctx.fillStyle = PAL.peach; ctx.textAlign = 'center'; ctx.font = '600 24px "IBM Plex Mono", monospace'; ctx.fillText('LEVEL ' + level + ' CLEARED', W / 2, 104); ctx.restore(); ctx.textAlign = 'left'; }
    }

    cv.c.addEventListener('pointerdown', function (e) { held = true; try { cv.c.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.c.addEventListener(n, function () { held = false; }); });
    var pad = el('div', 'dc-pad dc-pad-1');
    var jb = el('button', 'dc-pad-b jump', 'JUMP'); jb.type = 'button'; jb.setAttribute('aria-label', 'Jump');
    holdButton(jb, function () { held = true; }, function () { held = false; }); pad.appendChild(jb);
    api.controls(pad);

    reset();
    return {
      hint: touchy ? 'Tap or hold JUMP. Clear spikes, hop gaps, land on blocks. Every level is longer and faster.' : 'Space, ↑ or click to jump (hold to keep jumping). Clear spikes, hop gaps, land on blocks. P pauses.',
      spaceAction: true,
      update: function (dt) { update(Math.min(dt, 40)); },
      key: function (e) {
        var k = e.key.toLowerCase();
        if (k === ' ' || k === 'arrowup' || k === 'w') { held = e.type === 'keydown'; return true; }
        return false;
      },
      restart: function () { over = false; paused = false; held = false; startLevel(); hud(); },
      setPaused: function (p) { paused = p; if (p) held = false; },
      destroy: function () { held = false; }
    };
  }

  /* =====================================================================
     DOTRIX (connect each pair of coloured dots; paths cannot cross; 30 levels)
     ===================================================================== */
  var DOTRIX_LEVELS = 30;
  var DOT_COLS = ['#dac8f6', '#f4b6d1', '#a8e6d8', '#ffb98a', '#8ec9ff', '#ffe08a', '#ff8fa0', '#9be58a'];

  function dotrixGame(board, api) {
    var cv = makeCanvas(360, 360), ctx = cv.ctx;
    cv.c.setAttribute('aria-label', 'Dotrix board');
    board.appendChild(cv.c);
<<<<<<< HEAD
    var level, n, k, cs, dotAt, ends, paths, owner, active, solved, cleared, lastCell, flashC = -1, warnUntil = 0, warnTimer = 0;
=======
    var level, n, k, cs, dotAt, ends, paths, owner, active, solved, cleared, lastCell, flashC = -1;
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06

    function size(lv) { return lv <= 6 ? 5 : lv <= 14 ? 6 : lv <= 22 ? 7 : 8; }
    function colors(lv) { return lv <= 6 ? 3 + Math.ceil(lv / 3) : lv <= 14 ? 4 + Math.ceil((lv - 6) / 4) : lv <= 22 ? 5 + Math.ceil((lv - 14) / 4) : 6 + Math.ceil((lv - 22) / 4); }

<<<<<<< HEAD
    /* A puzzle is built by growing k disjoint paths until they cover EVERY cell of the grid, so a full
       solution (all pairs linked, no empty cell) always exists. Seeded: the same level is always the same puzzle. */
    function generate(lv) {
      var r = rng(lv * 104729 + 7), N = size(lv), K = Math.min(8, colors(lv)), tries = 0;
      function nb(cell, own) { var x = cell % N, y = (cell / N) | 0, out = []; if (x > 0 && own[cell - 1] < 0) out.push(cell - 1); if (x < N - 1 && own[cell + 1] < 0) out.push(cell + 1); if (y > 0 && own[cell - N] < 0) out.push(cell - N); if (y < N - 1 && own[cell + N] < 0) out.push(cell + N); return out; }
      while (tries++ < 1500) {
=======
    /* a puzzle is built by growing k disjoint paths across the grid, so it always has a solution */
    function generate(lv) {
      var r = rng(lv * 104729 + 7), N = size(lv), K = Math.min(8, colors(lv)), tries = 0, best = null;
      while (tries++ < 300) {
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
        var own = [], pth = [], i, c;
        for (i = 0; i < N * N; i++) own[i] = -1;
        for (c = 0; c < K; c++) { var cell; do { cell = (r() * N * N) | 0; } while (own[cell] >= 0); own[cell] = c; pth.push([cell]); }
        var progress = true;
<<<<<<< HEAD
        while (progress) {
          progress = false;
          var order = []; for (c = 0; c < K; c++) order.push(c);
          for (var si = order.length - 1; si > 0; si--) { var sj = (r() * (si + 1)) | 0, st = order[si]; order[si] = order[sj]; order[sj] = st; } /* seeded shuffle: same order in every browser */
          for (var oi = 0; oi < order.length; oi++) {
            c = order[oi]; var p = pth[c], head = r() < .5, endCell = head ? p[0] : p[p.length - 1], opts = nb(endCell, own);
            if (!opts.length) { endCell = head ? p[p.length - 1] : p[0]; head = !head; opts = nb(endCell, own); }
            if (!opts.length) continue;
            opts = opts.map(function (o) { return { o: o, key: nb(o, own).length + (r() - .5) * 1.4 }; }).sort(function (a, b) { return a.key - b.key; }).map(function (e) { return e.o; });
            var nx = opts[0]; own[nx] = c; if (head) p.unshift(nx); else p.push(nx); progress = true;
          }
        }
        /* repair: a pair of empty cells beside two neighbouring path cells can be slotted in as a detour */
        var changed = true, guard = 0;
        while (changed && guard++ < 40) {
          changed = false;
          for (c = 0; c < K && !changed; c++) {
            var q = pth[c];
            for (var j = 0; j < q.length - 1 && !changed; j++) {
              var A = q[j], B = q[j + 1], d = B - A, offs = Math.abs(d) === 1 ? [N, -N] : [1, -1];
              for (var oo = 0; oo < 2 && !changed; oo++) {
                var f1 = A + offs[oo], f2 = B + offs[oo];
                if (f1 < 0 || f2 < 0 || f1 >= N * N || f2 >= N * N || own[f1] >= 0 || own[f2] >= 0) continue;
                if (Math.abs(d) !== 1 && ((A % N) + offs[oo] < 0 || (A % N) + offs[oo] >= N)) continue;
                own[f1] = c; own[f2] = c; q.splice(j + 1, 0, f1, f2); changed = true;
              }
            }
          }
        }
        if (own.every(function (o) { return o >= 0; }) && pth.every(function (p) { return p.length >= 3; })) return { N: N, paths: pth };
      }
      /* guaranteed fallback: one snake through the whole grid, cut into K pieces */
      var snake = []; for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) snake.push(yy * N + (yy % 2 ? N - 1 - xx : xx));
      var out = [], per = Math.floor(snake.length / K), extra = snake.length - per * K, at = 0;
      for (c = 0; c < K; c++) { var len = per + (c < extra ? 1 : 0); out.push(snake.slice(at, at + len)); at += len; }
      return { N: N, paths: out };
=======
        function freeNb(cell) { var x = cell % N, y = (cell / N) | 0, out = []; if (x > 0 && own[cell - 1] < 0) out.push(cell - 1); if (x < N - 1 && own[cell + 1] < 0) out.push(cell + 1); if (y > 0 && own[cell - N] < 0) out.push(cell - N); if (y < N - 1 && own[cell + N] < 0) out.push(cell + N); return out; }
        while (progress) {
          progress = false;
          var order = []; for (c = 0; c < K; c++) order.push(c);
          order.sort(function () { return r() - .5; });
          for (var oi = 0; oi < order.length; oi++) {
            c = order[oi]; var p = pth[c], head = r() < .5, endCell = head ? p[0] : p[p.length - 1], opts = freeNb(endCell);
            if (!opts.length) { endCell = head ? p[p.length - 1] : p[0]; head = !head; opts = freeNb(endCell); }
            if (!opts.length) continue;
            opts.sort(function (a, b) { return freeNb(a).length - freeNb(b).length + (r() - .5) * 1.4; });
            var nx = opts[0]; own[nx] = c; if (head) p.unshift(nx); else p.push(nx); progress = true;
          }
        }
        var ok = pth.every(function (p) { return p.length >= 3; }), left = own.filter(function (o) { return o < 0; }).length;
        if (ok && left <= Math.ceil(N * N * .1)) return { N: N, paths: pth };
        if (ok && (!best || left < best.left)) best = { N: N, paths: pth, left: left };
      }
      return best || { N: N, paths: [[0, 1, 2], [N, N + 1, N + 2]] };
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
    }
    function load(lv) {
      level = lv; var g = generate(lv); n = g.N; k = g.paths.length; cs = cv.w / n;
      dotAt = []; for (var i = 0; i < n * n; i++) dotAt[i] = -1;
      ends = g.paths.map(function (p, c) { dotAt[p[0]] = c; dotAt[p[p.length - 1]] = c; return [p[0], p[p.length - 1]]; });
      paths = []; owner = []; for (i = 0; i < n * n; i++) owner[i] = -1; for (var c = 0; c < k; c++) paths.push([]);
      active = -1; solved = false; hud(); draw();
    }
    function done(c) { var p = paths[c]; return p.length > 1 && dotAt[p[0]] === c && dotAt[p[p.length - 1]] === c; }
    function linked() { var m = 0; for (var c = 0; c < k; c++) if (done(c)) m++; return m; }
<<<<<<< HEAD
    /* the rules, checked as one: every pair runs from its own dot to its twin, each step is one square up/down/left/right
       (no diagonals, no jumps), no square is used twice, nothing runs through a foreign dot, and EVERY square of the grid is filled */
    function validate() {
      var total = n * n, filled = 0, seen = {}, ok = true, c, i, p;
      for (c = 0; c < k; c++) {
        p = paths[c];
        if (p.length < 2 || !((p[0] === ends[c][0] && p[p.length - 1] === ends[c][1]) || (p[0] === ends[c][1] && p[p.length - 1] === ends[c][0]))) ok = false;
        for (i = 0; i < p.length; i++) {
          if (seen[p[i]]) ok = false; seen[p[i]] = 1; filled++;
          if (i) { var dd = Math.abs(p[i] - p[i - 1]); if (!(dd === n || (dd === 1 && ((p[i] / n | 0) === (p[i - 1] / n | 0))))) ok = false; }
          if (i > 0 && i < p.length - 1 && dotAt[p[i]] >= 0) ok = false;
        }
      }
      return { ok: ok && filled === total, filled: filled, total: total };
    }
    function hud() { var v = validate(); api.hud('Level ' + level + ' · ' + linked() + '/' + k + ' linked · ' + v.filled + '/' + v.total + ' filled', 'Cleared ' + (api.best() || 0)); refreshNav(); }
=======
    function hud() { api.hud('Level ' + level + ' · ' + linked() + '/' + k + ' linked', 'Cleared ' + (api.best() || 0)); refreshNav(); }
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
    function clearPath(c) { paths[c].forEach(function (cell) { owner[cell] = -1; }); paths[c] = []; }
    function truncate(c, cell) { var p = paths[c], i = p.indexOf(cell); if (i < 0) return; for (var j = i + 1; j < p.length; j++) owner[p[j]] = -1; p.length = i + 1; }
    function cutFrom(c, cell) { var p = paths[c], i = p.indexOf(cell); if (i < 0) return; for (var j = i; j < p.length; j++) owner[p[j]] = -1; p.length = i; }

    function cellAt(e) { var p = pointerPos(cv, e), x = Math.floor(p.x / cs), y = Math.floor(p.y / cs); if (x < 0 || y < 0 || x >= n || y >= n) return -1; return y * n + x; }
    function begin(cell) {
      if (cell < 0 || solved) return;
      var c = dotAt[cell];
      if (c >= 0) { clearPath(c); paths[c] = [cell]; owner[cell] = c; active = c; }
      else if (owner[cell] >= 0) { c = owner[cell]; truncate(c, cell); active = c; }
      else return;
      draw(); hud();
    }
    function stepTo(t) {
      var c = active, p = paths[c], last = p[p.length - 1];
      if (t === p[p.length - 2]) { owner[last] = -1; p.pop(); return true; }
      if (owner[t] === c) { truncate(c, t); return true; }
      if (dotAt[t] >= 0 && dotAt[t] !== c) return false;
      if (done(c)) return false;
      if (owner[t] >= 0 && owner[t] !== c) { SFX.play('cut', 80); cutFrom(owner[t], t); }
      p.push(t); owner[t] = c; if (done(c)) { flashC = c; SFX.play('connect'); } else SFX.play('step', 45);
      return true;
    }
    function moveTo(cell) {
      if (active < 0 || cell < 0) return;
      var guard = 0;
      while (guard++ < 2 * n) {
        var p = paths[active], last = p[p.length - 1]; if (last === cell) break;
        var lx = last % n, ly = (last / n) | 0, cx = cell % n, cy = (cell / n) | 0, dx = cx - lx, dy = cy - ly, t;
        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) t = last + (dx > 0 ? 1 : -1); else t = last + (dy > 0 ? n : -n);
        if (!stepTo(t)) break;
      }
      draw(); hud();
    }
    function finish() {
      active = -1;
<<<<<<< HEAD
      var v = validate();
      if (!solved && v.ok) {
=======
      if (!solved && linked() === k) {
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
        solved = true; draw();
        var last = level >= DOTRIX_LEVELS;
        api.over(level, last ? 'All ' + DOTRIX_LEVELS + ' levels cleared. Brilliant.' : 'Level ' + level + ' cleared.', { title: last ? 'You did it!' : 'Level cleared!', again: last ? 'Start over' : 'Next level' });
      }
<<<<<<< HEAD
      else if (!solved && linked() === k && v.filled < v.total) {
        /* every pair is linked but some squares are still empty: the level stays open and the empty squares flash */
        warnUntil = performance.now() + 1600; SFX.play('cut', 120);
        clearTimeout(warnTimer); warnTimer = setTimeout(function () { draw(); }, 1650);
      }
=======
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      draw(); hud();
    }
    cv.c.addEventListener('pointerdown', function (e) { try { cv.c.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } begin(cellAt(e)); });
    cv.c.addEventListener('pointermove', function (e) { if (active >= 0) moveTo(cellAt(e)); });
    ['pointerup', 'pointercancel'].forEach(function (nm) { cv.c.addEventListener(nm, finish); });

    function draw() {
      ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, cv.w, cv.h);
      var i, c, x, y;
      ctx.strokeStyle = 'rgba(218,200,246,.14)'; ctx.lineWidth = 1; ctx.beginPath();
      for (i = 0; i <= n; i++) { ctx.moveTo(i * cs + .5, 0); ctx.lineTo(i * cs + .5, cv.h); ctx.moveTo(0, i * cs + .5); ctx.lineTo(cv.w, i * cs + .5); } ctx.stroke();
      for (c = 0; c < k; c++) {
        var col = DOT_COLS[c % DOT_COLS.length], p = paths[c];
        p.forEach(function (cell) { ctx.fillStyle = col; ctx.globalAlpha = .13; ctx.fillRect((cell % n) * cs + 1, ((cell / n) | 0) * cs + 1, cs - 2, cs - 2); }); ctx.globalAlpha = 1;
        if (p.length > 1) {
          ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = done(c) ? 14 : 8; ctx.lineWidth = cs * .34; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); p.forEach(function (cell, j) { var px = (cell % n + .5) * cs, py = ((cell / n | 0) + .5) * cs; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
        }
      }
<<<<<<< HEAD
      if (warnUntil > performance.now()) {
        ctx.save(); ctx.strokeStyle = '#ff8fa0'; ctx.shadowColor = '#ff8fa0'; ctx.shadowBlur = 10; ctx.lineWidth = 2;
        for (i = 0; i < n * n; i++) if (owner[i] < 0) { x = i % n; y = (i / n) | 0; ctx.strokeRect(x * cs + 4, y * cs + 4, cs - 8, cs - 8); }
        ctx.restore();
      }
=======
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      for (c = 0; c < k; c++) ends[c].forEach(function (cell) {
        var col = DOT_COLS[c % DOT_COLS.length], px = (cell % n + .5) * cs, py = ((cell / n | 0) + .5) * cs;
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, cs * (done(c) ? .27 : .31), 0, 6.2832); ctx.fill(); ctx.restore();
      });
    }

    /* level buttons under the board */
    var nav = el('div', 'dc-dx'), bPrev = el('button', 'dc-btn sm', '◀ Prev'), bReset = el('button', 'dc-btn sm', 'Reset'), bNext = el('button', 'dc-btn sm', 'Next ▶');
    [bPrev, bReset, bNext].forEach(function (b) { b.type = 'button'; nav.appendChild(b); });
    function unlocked() { return Math.min(DOTRIX_LEVELS, (api.best() || 0) + 1); }
    function refreshNav() { bPrev.disabled = level <= 1; bNext.disabled = level >= unlocked(); }
    bPrev.addEventListener('click', function () { if (level > 1) load(level - 1); });
    bNext.addEventListener('click', function () { if (level < unlocked()) load(level + 1); });
    bReset.addEventListener('click', function () { load(level); });
    api.controls(nav);

    load(Math.min(DOTRIX_LEVELS, (api.best() || 0) + 1));
    return {
<<<<<<< HEAD
      hint: (touchy ? 'Drag' : 'Drag with the mouse') + ' from a dot to its twin. Paths cannot cross: drawing over another colour cuts it. Link every pair and fill every square to clear the level.',
=======
      hint: (touchy ? 'Drag' : 'Drag with the mouse') + ' from a dot to its twin. Paths cannot cross: drawing over another colour cuts it. Link every pair to clear the level.',
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
      update: function () { /* redraws on input only */ },
      key: function () { return false; },
      restart: function () { if (solved) load(level >= DOTRIX_LEVELS ? 1 : level + 1); else load(level); },
      setPaused: function () { /* nothing to pause */ },
      destroy: function () { /* canvas is removed with the board */ },
      noLoop: true
    };
  }

  var ICON = {
    snake: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 25h9a4.5 4.5 0 0 0 0-9H10a4.5 4.5 0 0 1 0-9h15"/><circle cx="26" cy="7" r="1.7" fill="currentColor"/></svg>',
    shooter: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M16 4l9 22-9-5-9 5z"/></svg>',
    memory: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="4" y="4" width="10" height="10" rx="2.5"/><rect x="18" y="4" width="10" height="10" rx="2.5"/><rect x="4" y="18" width="10" height="10" rx="2.5"/><rect x="18" y="18" width="10" height="10" rx="2.5"/></svg>',
    maze: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M16 16l10-6a11.7 11.7 0 1 0 0 12z"/><circle cx="12" cy="9" r="1.4" fill="currentColor" stroke="none"/></svg>',
    rush: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="15" width="12" height="12" rx="2.5"/><path d="M19 27l4.5-10 4.5 10z"/></svg>',
    dotrix: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="2.8" fill="currentColor"/><circle cx="25" cy="25" r="2.8" fill="currentColor"/><path d="M7 7h11v18h7"/></svg>'
  };
  var GAMES = {
<<<<<<< HEAD
    snake: { name: 'Snake', icon: ICON.snake, blurb: 'Classic snake, neon style. 10 levels of new walls.', make: snakeGame, higherBetter: true, fmt: function (b) { return b + ' pts'; } },
=======
    snake: { name: 'Snake', icon: ICON.snake, blurb: 'Classic snake, neon style. Eat, grow, do not crash.', make: snakeGame, higherBetter: true, fmt: function (b) { return b + ' pts'; } },
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
    shooter: { name: 'Space Shooter', icon: ICON.shooter, blurb: 'Blast the incoming rocks. Three hearts, rising speed.', make: shooterGame, higherBetter: true, fmt: function (b) { return b + ' pts'; } },
    memory: { name: 'Memory Match', icon: ICON.memory, blurb: 'Find the matching tech pairs in the fewest moves.', make: memoryGame, higherBetter: false, fmt: function (b) { return b + ' moves'; } },
    maze: { name: 'Neon-Maze', icon: ICON.maze, blurb: 'Eat every dot, dodge the ghosts. Endless levels.', make: mazeGame, higherBetter: true, fmt: function (b) { return b + ' pts'; } },
    rush: { name: 'Pixel Rush', icon: ICON.rush, blurb: 'Jump spikes and gaps. Every level is faster.', make: rushGame, higherBetter: true, fmt: function (b) { return 'Level ' + b; } },
    dotrix: { name: 'Dotrix', icon: ICON.dotrix, blurb: 'Link the matching coloured dots. ' + DOTRIX_LEVELS + ' levels.', make: dotrixGame, higherBetter: true, fmt: function (b) { return b + ' of ' + DOTRIX_LEVELS + ' cleared'; } }
  };
  var ALIASES = { snake: 'snake', shooter: 'shooter', space: 'shooter', spaceshooter: 'shooter', 'space-shooter': 'shooter', memory: 'memory', match: 'memory',
    maze: 'maze', neonmaze: 'maze', 'neon-maze': 'maze', pacman: 'maze', 'pac-man': 'maze', rush: 'rush', pixelrush: 'rush', 'pixel-rush': 'rush', geometrydash: 'rush', dash: 'rush', dotrix: 'dotrix', dots: 'dotrix', flow: 'dotrix' };

  /* =====================================================================
     the stage: menu, HUD, pause, game over, keyboard, visibility
     ===================================================================== */
  function create(stage, opts) {
    opts = opts || {};
    var openNow = false, cur = null, curId = '', visible = true, running = false, paused = false, raf = 0, last = 0, bestMap = store('dc_arcade_best') || {};
    var topbar, titleEl, scoreEl, bestEl, pauseBtn, body, boardWrap, ctrlWrap, hintEl, overlay;

    stage.classList.add('dc-arc'); stage.innerHTML = '';
    topbar = el('div', 'dc-arc-top',
      '<b class="dc-arc-title"></b><span class="dc-arc-score" aria-live="off"></span><span class="dc-arc-best"></span>' +
      '<span class="dc-arc-btns"><button type="button" class="dc-btn sm dc-snd" data-a="sound" aria-pressed="true">Sound: on</button><button type="button" class="dc-btn sm" data-a="pause">Pause</button><button type="button" class="dc-btn sm" data-a="menu">Menu</button><button type="button" class="dc-btn sm" data-a="quit">Quit</button></span>');
    body = el('div', 'dc-arc-body');
    boardWrap = el('div', 'dc-arc-board'); ctrlWrap = el('div', 'dc-arc-ctrl'); hintEl = el('p', 'dc-arc-hint');
    body.appendChild(boardWrap); body.appendChild(ctrlWrap);
    stage.appendChild(topbar); stage.appendChild(body); stage.appendChild(hintEl);
    titleEl = topbar.querySelector('.dc-arc-title'); scoreEl = topbar.querySelector('.dc-arc-score'); bestEl = topbar.querySelector('.dc-arc-best'); pauseBtn = topbar.querySelector('[data-a="pause"]');
    stage.setAttribute('tabindex', '-1'); stage.classList.toggle('is-touch', touchy);

    var api = {
      hud: function (s, b) { scoreEl.textContent = s; bestEl.textContent = b; },
      best: function () { return bestMap[curId]; },
      controls: function (node) { ctrlWrap.innerHTML = ''; if (node) ctrlWrap.appendChild(node); ctrlWrap.hidden = !node; },
      over: function (score, msg, extra) {
        var g = GAMES[curId], prev = bestMap[curId], isBest = prev == null || (g.higherBetter ? score > prev : score < prev);
        if (isBest) { bestMap[curId] = score; store('dc_arcade_best', bestMap); }
        var snd = (extra && extra.title) || curId === 'memory' ? 'win' : curId === 'rush' ? null : isBest && score > 0 ? 'best' : 'over'; if (snd) SFX.play(snd);
        showOver(score, isBest, msg, extra);
        if (cur && g) api.hud(scoreEl.textContent, 'Best ' + g.fmt(bestMap[curId]));
      }
    };

    topbar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'sound') { SFX.toggle(); syncSound(); } else if (a === 'pause') togglePause(); else if (a === 'menu') showMenu(); else if (a === 'quit') close('Left the arcade.');
    });

    function syncSound() { var b = topbar.querySelector('[data-a="sound"]'), m = SFX.muted(); b.textContent = m ? 'Sound: off' : 'Sound: on'; b.setAttribute('aria-pressed', m ? 'false' : 'true'); b.classList.toggle('is-off', m); }
    syncSound();
    if (opts.single) topbar.querySelector('[data-a="quit"]').hidden = true; /* standalone page: no menu / quit */
    function setLoop(on) {
      if (on) { if (!raf && cur && !cur.noLoop) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function frame(ts) {
      raf = 0;
      if (!cur || !openNow) return;
      var dt = Math.min(64, ts - last); last = ts;
      if (!paused && visible) cur.update(dt); else if (cur.update && !paused) cur.update(0);
      if (running) raf = requestAnimationFrame(frame);
    }
    function removeOverlay() { if (overlay) { overlay.remove(); overlay = null; } }
    function showOver(score, isBest, msg, extra) {
      extra = extra || {};
      removeOverlay();
      overlay = el('div', 'dc-arc-over');
      overlay.innerHTML = '<div><p class="dc-arc-big">' + (extra.title || (curId === 'memory' ? 'Cleared!' : 'Game over')) + '</p><p>' + (msg || ('Score ' + score)) + (isBest ? ' <b>New best!</b>' : '') + '</p>' +
        '<p class="dc-arc-row"><button type="button" class="dc-btn fill" data-o="again">' + (extra.again || 'Play again') + '</button>' + (opts.single ? '' : '<button type="button" class="dc-btn" data-o="menu">Menu</button>') + '</p></div>';
      overlay.addEventListener('click', function (e) { var b = e.target.closest('[data-o]'); if (!b) return; if (b.getAttribute('data-o') === 'again') again(); else showMenu(); });
      boardWrap.appendChild(overlay);
      var f = overlay.querySelector('[data-o="again"]'); if (f) f.focus({ preventScroll: true });
    }
    function again() { removeOverlay(); paused = false; pauseBtn.textContent = 'Pause'; if (cur) { cur.restart(); cur.setPaused(false); } setLoop(true); }
    function togglePause(force) {
      if (!cur || cur.noLoop) { if (cur && cur.noLoop) { paused = typeof force === 'boolean' ? force : !paused; cur.setPaused(paused); pauseBtn.textContent = paused ? 'Resume' : 'Pause'; } return; }
      paused = typeof force === 'boolean' ? force : !paused; cur.setPaused(paused); pauseBtn.textContent = paused ? 'Resume' : 'Pause';
      removeOverlay();
      if (paused) { overlay = el('div', 'dc-arc-over'); overlay.innerHTML = '<div><p class="dc-arc-big">Paused</p><p class="dc-arc-row"><button type="button" class="dc-btn fill" data-o="resume">Resume</button></p></div>'; overlay.addEventListener('click', function () { togglePause(false); }); boardWrap.appendChild(overlay); }
    }
    function killGame() { setLoop(false); running = false; if (cur) { cur.destroy(); cur = null; } removeOverlay(); boardWrap.innerHTML = ''; boardWrap.classList.remove('is-game'); api.controls(null); }

    function retroTitle() {
      titleEl.classList.add('is-retro'); titleEl.setAttribute('aria-label', 'Arcade');
      titleEl.innerHTML = '<span aria-hidden="true">' + '// ARCADE'.split('').map(function (ch, i) { return '<i style="--i:' + i + '">' + (ch === ' ' ? '&nbsp;' : ch) + '</i>'; }).join('') + '</span>';
    }
    function showMenu() {
      killGame(); curId = ''; paused = false; pauseBtn.textContent = 'Pause';
      retroTitle(); scoreEl.textContent = 'Pick a game'; bestEl.textContent = ''; pauseBtn.hidden = true; topbar.querySelector('[data-a="menu"]').hidden = true;
      var m = el('div', 'dc-arc-menu');
      Object.keys(GAMES).forEach(function (id) {
        var g = GAMES[id], b = el('button', 'dc-arc-pick', '<i>' + g.icon + '</i><b>' + g.name + '</b><span>' + g.blurb + '</span><em>' + (bestMap[id] != null ? 'Best: ' + g.fmt(bestMap[id]) : 'Not played yet') + '</em>');
        b.type = 'button'; b.addEventListener('click', function () { start(id); }); m.appendChild(b);
      });
      boardWrap.appendChild(m); hintEl.textContent = touchy ? 'Tap a game to start. All six work with touch.' : 'Click a game, or type: play snake · shooter · memory · maze · rush · dotrix';
      ctrlWrap.hidden = true;
    }
    function start(id) {
      killGame(); curId = id; var g = GAMES[id];
      titleEl.classList.remove('is-retro'); titleEl.textContent = g.name; pauseBtn.hidden = false; pauseBtn.textContent = 'Pause'; topbar.querySelector('[data-a="menu"]').hidden = !!opts.single; paused = false;
      SFX.unlock(); SFX.play('start'); cur = g.make(boardWrap, api); hintEl.textContent = cur.hint; running = true; setLoop(true);
      boardWrap.classList.add('is-game');
      var cvs = boardWrap.querySelector('canvas'); boardWrap.style.setProperty('--w', cvs ? cvs.style.maxWidth : '420px');
    }

    /* keyboard: captured only while a game is open and on screen, so the card never flips mid-game */
    var HANDLED = { arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1, ' ': 1, w: 1, a: 1, s: 1, d: 1, p: 1, escape: 1, enter: 1 };
    function onKey(e) {
      if (!openNow || !visible || (opts.isLive && !opts.isLive())) return;
      var k = e.key.toLowerCase(), t = e.target, typing = t && t.closest && t.closest('input,textarea,select');
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') { if (opts.single) togglePause(); else if (curId) showMenu(); else close('Left the arcade.'); } return; }
      if (typing || !HANDLED[k]) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!cur) { if (k.indexOf('arrow') === 0 || k === ' ') { e.preventDefault(); e.stopPropagation(); } return; }
      if (e.type === 'keydown' && (k === 'p' || (k === ' ' && !cur.noLoop && curId !== 'shooter' && !cur.spaceAction))) { e.preventDefault(); e.stopPropagation(); togglePause(); return; }
      if (e.type === 'keydown' && !e.repeat && overlay && (k === 'enter' || k === ' ')) { e.preventDefault(); e.stopPropagation(); if (overlay.querySelector('[data-o="resume"]')) togglePause(false); else again(); return; }
      if (paused) { e.preventDefault(); e.stopPropagation(); return; }
      cur.key(e); e.preventDefault(); e.stopPropagation();
    }
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('keyup', onKey, true);

    /* pause when the board scrolls out of view or the tab is hidden */
    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible && cur && !paused && !cur.noLoop) { togglePause(true); }
    }, { threshold: .2 }) : null;
    if (io) io.observe(stage);
    document.addEventListener('visibilitychange', function () { if (document.hidden && cur && !paused && !cur.noLoop && openNow) togglePause(true); });

    function open(id) {
      openNow = true; stage.hidden = false;
      var key = ALIASES[String(id || '').toLowerCase().replace(/\s+/g, '')];
      if (key) start(key); else showMenu();
      if (opts.onOpen) opts.onOpen();
      return true;
    }
    function close(msg) {
      if (!openNow) return; openNow = false; killGame(); stage.hidden = true;
      if (opts.onClose) opts.onClose(msg || '');
    }
    return { open: open, close: close, isOpen: function () { return openNow; }, pause: function () { if (cur && !paused && !cur.noLoop) togglePause(true); }, ids: Object.keys(GAMES), resolve: function (n) { return ALIASES[String(n || '').toLowerCase().replace(/\s+/g, '')] || ''; }, names: GAMES };
  }

  window.DCArcade = { create: create };
})();
