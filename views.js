// Inside KRNL0: one week drawn as flat tiles. They fly from tool to tool, then land on their own places in the real
// app window and become it. Views 0-7 are the drawings, 8-15 the same tools as app windows.
(() => {
  const root = document.querySelector('#tools'), stage = root && root.querySelector('.still-life'); if (!stage || !window.ResizeObserver) return;
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas);
  const keys = [...root.querySelectorAll('.tool-key')];
  const VIEWS = ['clock', 'calendar', 'todo', 'pomo', 'analytics', 'habit', 'canvas', 'radio'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, paused = () => still || document.documentElement.classList.contains('still');
  const FACE = 'Geist, system-ui, sans-serif', TAU = Math.PI * 2;

  // ---- the week in the windows: [day, name, start, end, colour, hours tracked]
  const lime = '#c9f158', coral = '#ff8268', blue = '#7cb4ff', aqua = '#3fd3ea', sun = '#ffcb52', lilac = '#b49aff', pink = '#ff9fcf', mint = '#5fdcb2', bone = '#f3f1e9', slate = '#303137', later = '#212227';
  const TODAY = 3, NOW = 15 + 2 / 3, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const items = [
    [0, 'Outline the sleep chapter', 9, 11.5, sun, 2.5833], [0, "Read Anna's two papers", 13.5, 15.5, lilac, 1.75], [0, 'Statistics lecture', 17, 18.5, bone],
    [1, 'Write the methods', 9.5, 12.5, pink, 2.5834], [1, 'Statistics problem set', 14.5, 16.5, blue, 1.8333],
    [2, 'Revise lecture notes', 9, 11.5, mint, 2.4167], [2, 'Group project with Sam', 14, 15.5, coral, 1.6667], [2, 'Statistics lecture', 17, 18.5, bone],
    [3, 'Write the results', 9, 12, lime, 3], [3, 'Chapter 2 figures', 14, 16.5, aqua, 1.6668], [3, 'Practise the presentation', 16.5, 18, blue],
    [4, 'Mock exam: statistics', 10, 12, pink], [4, 'Send the draft to Prof. Weber', 14, 16.5, coral], [4, 'Memory seminar', 17, 18.5, bone],
    [5, 'Long run by the river', 10.5, 12, sun], [6, 'Plan next week', 17, 18, mint],
    [-1, 'Go over the mistakes', 0, 1, lilac],
    ...DAYS.map((_, d) => [d, 'Morning run', 7, 8, lime]), ...DAYS.map((_, d) => [d, 'Read 20 pages', 21, 22, aqua]),
    [3, 'Sleep', 23, 31, slate],
  ].map(([day, name, from, to, color, hours = 0], i) => ({ i, day, name, from, to, color, hours, len: to - from, sleep: name === 'Sleep', done: 0, doneT: 0 }));
  const find = (name, day) => items.find((t) => t.name === name && (day == null || t.day === day));
  items.filter((t) => t.day === TODAY).sort((a, b) => a.from - b.from).forEach((t, n) => { t.n = n; });
  const LIST = [['Chapter 2 figures', '14:00'], ['Practise the presentation', '16:30'], ['Mock exam: statistics', 'Fri 10:00'], ['Send the draft to Prof. Weber', 'Fri 14:00'], ['Long run by the river', 'Sat 10:30'], ['Plan next week', 'Sun 17:00'], ['Go over the mistakes', '1h']];
  LIST.forEach(([name, when], n) => Object.assign(find(name), { list: n, when }));
  items.filter((t) => t.hours).sort((a, b) => b.hours - a.hours).forEach((t, n) => { t.rank = n; });
  // habits: two weeks of each, this week from the habit's own tiles. 1 ticked, 0 missed, 2 still to come
  const HABITS = [['Morning run', [1, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 2, 2, 2], lime], ['Read 20 pages', [1, 1, 0, 1, 1, 1, 1], [1, 1, 0, 1, 2, 2, 2], aqua]];
  HABITS.forEach(([, last, now, tone], h) => last.forEach((_, d) => { Object.assign(items[h * 7 + d], { row: h * 2, col: d, state: last[d], tone }); Object.assign(items[17 + h * 7 + d], { row: h * 2 + 1, col: d, state: now[d], tone }); }));
  items.forEach((t) => { t.tick = t.tickT = t.state === 1 ? 1 : 0; t.s = (t.list ?? t.rank ?? t.n ?? t.i % 7) || 0; });
  // the board, as in the Canvas window: two topics with linked steps, and loose cards beside them
  const TOPICS = [['Thesis, chapter 2', 'Write the results', 'Chapter 2 figures'], ['Exam week', 'Mock exam: statistics', 'Go over the mistakes']];
  TOPICS.forEach(([, a, b], q) => { find(a).card = [0, q]; find(b).card = [1, q]; }); find('Memory seminar').card = [2, 0]; find('Morning run', TODAY).card = [2, 1];
  // the radio: four sounds of seven bars
  const SOUNDS = [['Rain', blue], ['Fire', coral], ['Brown noise', sun], ['Your music', lime]];
  items.forEach((t) => { t.wave = t.i < 16 ? t.i : t.i > 16 && t.i < 29 ? t.i - 1 : -1; });

  const run = 'M13.500 5.200a1.600 1.600 0 1 0 0-.1M6 11l3.500-2.800 4 .8 2 3 3 .8M13 9.500l-2 4.500 3.200 2.200.6 4.300M10.600 15.500 9 18l-4 .5', pen = 'M14 5l5 5L9 20H4v-5zM12 7l5 5', book = 'M12 7c-2-1.600-4.500-2-8-2v13c3.500 0 6 .4 8 2 2-1.600 4.500-2 8-2V5c-3.500 0-6 .4-8 2zM12 7v13', chart = 'M4 20h16M7 16v-5M12 16V6M17 16v-8', people = 'M9 11a3.200 3.200 0 1 0 0-6.400A3.200 3.200 0 0 0 9 11zM3 19.500c0-3.200 2.600-5 6-5s6 1.800 6 5M16 5a3 3 0 0 1 0 5.600M18 14.800c1.900.6 3 2.200 3 4.700';
  const ICONS = Object.fromEntries(Object.entries({
    'Morning run': run, 'Long run by the river': run, 'Read 20 pages': book, "Read Anna's two papers": book, 'Revise lecture notes': book, 'Outline the sleep chapter': pen, 'Write the methods': pen, 'Write the results': pen,
    'Chapter 2 figures': chart, 'Statistics problem set': chart, 'Statistics lecture': chart, 'Group project with Sam': people, 'Memory seminar': people,
    'Practise the presentation': 'M4 5h16v10H4zM12 15v3M8 21l4-3 4 3', 'Mock exam: statistics': 'M6 3h12v18H6zM9 9l1.500 1.500L13 8M9 15l1.500 1.500L13 14M15.500 9.500h.01M15.500 15.500h.01',
    'Send the draft to Prof. Weber': 'M20 4 10 14M20 4l-6 16-4-6-6-4z', 'Plan next week': 'M4 6h16v14H4zM4 11h16M8.500 3.500v4M15.500 3.500v4', 'Go over the mistakes': 'M5 12a7 7 0 1 0 2.200-5.100M5 4v4h4',
    Sleep: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z',
  }).map(([k, d]) => [k, new Path2D(d)]));
  const TICK = new Path2D('M5 12.500 10 17.500 19 7');
  const hm = (h) => { const m = Math.round(h * 60 / 5) * 5; return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}` : `${m / 60}h`; };
  const hhmm = (h) => { const m = Math.round((h % 24) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

  // ---- numbers
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), RGB = {};
  const blend = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const A = RGB[a] ||= rgb(a), B = RGB[b] ||= rgb(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], t))).join()})`; };

  // ---- the stage and where each tile stands. A tile is a bar L long and T thick, bent by k and turned by a.
  let PAD = 30, SW = 0, SH = 0, W = 0, H = 0, small = false, G = {}, beat = 0;
  function measure() {
    SW = stage.clientWidth; SH = stage.clientHeight; small = SW < 520; PAD = small ? 15 : SH < 340 ? 18 : 30; W = SW - 2 * PAD; H = SH - 2 * PAD; if (W < 1) return;
    const d = Math.min(devicePixelRatio || 1, 2.5); canvas.width = Math.round((W + 2 * PAD) * d); canvas.height = Math.round((H + 2 * PAD) * d); c.setTransform(d, 0, 0, d, PAD * d, PAD * d);
    const outer = Math.min(W, H) / 2 - 2, T = outer * .37, top = small ? 20 : 26, side = small ? 34 : 48, row = (H - top) / 7, gap = small ? 5 : 7, up = small ? 24 : 32;
    const cell = Math.min(W / 7 - gap, (H - 2 * up - 18) / 4 - gap), fw = W * (small ? .66 : .65), fh = (H - 14) / 2;
    G = { T, mid: outer - T / 2, top, side, row, hour: (W - side) / 16, bar: (W - (small ? 56 : 72)) / 3, listRow: Math.min(H / 7, 64), barRow: H / 8, gap, up, cw: Math.min(W / 7 - gap, cell * 1.7), cell, fw, fh, fp: small ? 9 : 14, link: small ? 14 : 30 };
    G.hx = (W - 7 * (G.cw + gap) + gap) / 2; G.hy = (H - 4 * (cell + gap) - 2 * up - 18 + gap) / 2; G.ly = (H - 7 * G.listRow) / 2;
  }
  // A place s along a day that is bent by k around (cx, cy); the flat day runs straight through the same point.
  const along = (s, k, cx, cy) => (Math.abs(k) < 1e-5 ? { x: cx + s, y: cy, a: 0 } : { x: cx + Math.sin(s * k) / k, y: cy + (1 - Math.cos(s * k)) / k, a: s * k });
  const rowY = (d) => G.top + G.row * (d + .5), rowsY = (q) => G.hy + (q > 1 ? 2 : 1) * G.up + (q > 1 ? 18 : 0) + q * (G.cell + G.gap) + G.cell / 2;
  // How loud a bar is: rain patters, fire flickers, brown noise rolls, music keeps a beat.
  function loud(n) {
    const g = Math.floor(n / 7), s = beat, w = (f, o) => (Math.sin(s * f + n * o) + 1) / 2;
    return g === 0 ? .3 + .3 * w(5.1, 2.4) + .2 * w(8.3, 5.1) : g === 1 ? .28 + .42 * w(3.7, 1.9) * w(6.1, 3.3) + .26 * w(2.3, 4.1) : g === 2 ? .3 + .5 * w(1.2, .55) : .22 + .74 * w(3.1, 1.7) * (.55 + .45 * w(1.55, .2));
  }
  // ---- the app windows: where each tile lands, in the pixels of the window's own picture
  const shots = Object.fromEntries([...stage.querySelectorAll('img')].map((i) => [i.dataset.kind, i]));
  const SIZE = { clock: [1120, 1200], calendar: [2080, 1320], todo: [1200, 1200], pomo: [1120, 1200], analytics: [1280, 1400], habit: [1240, 1120], canvas: [2080, 1320], radio: [880, 940] };
  const COLS = [[118, 260], [400, 262], [684, 260], [966, 262], [1236, 274], [1518, 276], [1802, 274]];
  const PLANS = [[[228, 452], [628, 806], [938, 1074]], [[272, 540], [716, 896]], [[228, 452], [672, 806], [938, 1074]], [[228, 496], [672, 896], [896, 1030]], [[316, 496], [672, 896], [938, 1030]], [[360, 496]], [[938, 1028]]];
  DAYS.forEach((_, d) => items.filter((t) => t.i < 16 && t.day === d).forEach((t, n) => { t.plan = [COLS[d][0], PLANS[d][n][0], COLS[d][1], PLANS[d][n][1] - PLANS[d][n][0]]; }));
  const ARCS = { 'Write the results': [0, 120, 501, 12], 'Chapter 2 figures': [60, 135, 438, 32], 'Practise the presentation': [135, 180, 438, 32] };
  const BANDS = { 'Write the results': [480, 595], 'Outline the sleep chapter': [599, 697], 'Write the methods': [702, 800], 'Revise lecture notes': [804, 897], 'Statistics problem set': [901, 970], "Read Anna's two papers": [975, 1042], 'Chapter 2 figures': [1046, 1109], 'Group project with Sam': [1113, 1177] };
  function frameOf(q) {
    const [iw, ih] = SIZE[VIEWS[q]], narrow = innerWidth <= 760, w = Math.min(SW * (narrow ? .8 : .76), SH * (narrow ? .81 : .86) * iw / ih); return { iw, ih, w, h: w * ih / iw, z: w / iw };
  }
  function land(q, t) {
    const { iw, ih, z } = frameOf(q), X = (x) => W / 2 + (x - iw / 2) * z, Y = (y) => H / 2 + (y - ih / 2) * z;
    const p = { x: W / 2, y: H / 2, L: 0, T: 0, k: 0, a: 0, r: 12 * z, text: 'none', tone: t.color, fill: 1 }, box = ([x, y, w, h]) => ({ ...p, x: X(x + w / 2), y: Y(y + h / 2), L: w * z, T: h * z });
    if (q === 0) { const arc = t.day === TODAY && ARCS[t.name]; if (!arc) return p; const [a, b, R, T] = arc, m = (a + b) / 360 * Math.PI; return { ...p, x: X(560 + Math.sin(m) * R), y: Y(648 - Math.cos(m) * R), a: m, k: 1 / (R * z), L: (b - a) / 360 * TAU * R * z, T: T * z, r: T * z / 2 }; }
    if (q === 1) return t.plan ? box(t.plan) : p;
    if (q === 2) return t.list == null ? p : box([40, 120 + 54 * t.list, 1100, 46]);
    if (q === 3) return t.name === 'Chapter 2 figures' ? { ...box([560, 778, 108, 20]), r: 10 * z } : p;
    if (q === 4) return t.rank == null ? p : box([218, BANDS[t.name][0], 620, BANDS[t.name][1] - BANDS[t.name][0]]);
    if (q === 5) return t.row % 2 === 1 && t.state === 1 ? box([915 + t.col * 42, t.row === 1 ? 182 : 294, 38, 40]) : p;
    if (q === 6) { if (!t.card) return p; const [x, y] = t.card; return box(x < 2 ? [x ? 824 : 262, 312 + 504 * y, x ? 462 : 452, 262] : [1424, y ? 500 : 212, 450, 250]); }
    return t.wave < 0 ? p : { ...box([111 + Math.floor(t.wave / 4) * 95, 598, 86, 88]), r: 20 * z, tone: SOUNDS[Math.floor(t.wave / 7)][1] };
  }
  function pose(v, t) {
    if (v > 7) return land(v - 8, t);
    const p = { x: W / 2, y: H / 2, L: 10, T: 10, k: 0, a: 0, r: small ? 6 : 9, text: 'auto', tone: t.color, fill: 1 };
    const mid = (t.from + t.to) / 2, off = { ...p, L: 0, T: 0 };
    if (v === 0) {
      const at = along((mid - 12) * G.mid * TAU / 24, 1 / G.mid, W / 2, H / 2 - G.mid);
      return t.day !== TODAY ? { ...off, ...at } : { ...p, ...at, k: 1 / G.mid, L: t.len * G.mid * TAU / 24 - 4, T: G.T };
    }
    if (v === 1) return t.sleep || t.day < 0 ? { ...off, x: W, y: rowY(TODAY) } : { ...p, x: G.side + (mid - 6.5) * G.hour, y: rowY(t.day), L: t.len * G.hour - 3, T: G.row - (small ? 4 : 5) };
    if (v === 2) return t.list == null ? { ...off, y: G.ly + G.listRow * (t.i % 7 + .5) } : { ...p, y: G.ly + G.listRow * (t.list + .5), L: W, T: G.listRow - (small ? 4 : 6), text: 'row' };
    if (v === 3) return t.name !== 'Chapter 2 figures' ? off : { ...p, y: H / 2 + G.mid, k: -1 / G.mid, L: TAU * G.mid - 5, T: G.T * .72, text: 'none', fill: .667 };
    if (v === 4) return t.rank == null ? { ...off, x: 0, y: G.barRow * (t.i % 8 + .5) } : { ...p, x: t.hours * G.bar / 2, y: G.barRow * (t.rank + .5), L: t.hours * G.bar, T: G.barRow - (small ? 4 : 6), text: 'bar' };
    if (v === 5) return t.row == null ? off : { ...p, x: G.hx + t.col * (G.cw + G.gap) + G.cw / 2, y: rowsY(t.row), L: G.cw, T: G.cell, r: small ? 8 : 12, text: 'tick', tone: t.state === 2 ? later : blend(slate, t.tone, t.tick) };
    if (v === 6) {
      if (!t.card) return off;
      const [q, r] = t.card, head = small ? 28 : 36, cw = (G.fw - 2 * G.fp - G.link) / 2;
      if (q < 2) return { ...p, x: G.fp + cw / 2 + q * (cw + G.link), y: r * (G.fh + 14) + head + (G.fh - head - G.fp) / 2, L: cw, T: G.fh - head - G.fp };
      const h = (H - 28) / 3; return { ...p, x: G.fw + 14 + (W - G.fw - 14) / 2, y: r * (h + 14) + h / 2, L: W - G.fw - 14, T: h };
    }
    if (t.wave < 0) return { ...off, x: W * ((t.i % 28) + .5) / 28 };
    const g = Math.floor(t.wave / 7), step = (W - 3 * (small ? 10 : 20)) / 28, foot = small ? 28 : 38;
    return { ...p, x: (t.wave + .5) * step + g * (small ? 10 : 20), y: (H - foot) / 2, L: step * .66, T: (H - foot) * loud(t.wave), r: step, text: 'none', tone: SOUNDS[g][1] };
  }

  // ---- drawing
  // The outline of a bent bar from u0 to u1 along its length.
  function bar(p, u0, u1) {
    const r = Math.max(0, Math.min(p.r, p.T / 2, (u1 - u0) / 2)), t = p.T / 2, pts = [];
    const n = Math.abs(p.k) < 1e-5 ? 1 : Math.ceil(Math.abs((u1 - u0) * p.k) * 14) + 1;
    const arc = (cx, cy, from) => { for (let i = 0; i <= 6; i++) { const q = from + i / 6 * Math.PI / 2; pts.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } };
    arc(u0 + r, -t + r, Math.PI); for (let i = 1; i < n; i++) pts.push([mix(u0 + r, u1 - r, i / n), -t]);
    arc(u1 - r, -t + r, -Math.PI / 2); arc(u1 - r, t - r, 0); for (let i = 1; i < n; i++) pts.push([mix(u1 - r, u0 + r, i / n), t]);
    arc(u0 + r, t - r, Math.PI / 2);
    const ca = Math.cos(p.a), sa = Math.sin(p.a);
    c.beginPath();
    for (const [u, w] of pts) {
      let x = u, y = w;
      if (Math.abs(p.k) > 1e-5) { const R = 1 / p.k - w, th = u * p.k; x = Math.sin(th) * R; y = 1 / p.k - Math.cos(th) * R; }
      c.lineTo(p.x + x * ca - y * sa, p.y + x * sa + y * ca);
    }
    c.closePath();
  }
  const font = (px, w = 560) => { c.font = `${w} ${px}px ${FACE}`; c.letterSpacing = `${(-px * .03).toFixed(2)}px`; };
  const icon = (path, x, y, size, width = 1.9) => { c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24); c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.stroke(path); c.restore(); };
  const write = (s, x, y, px, color, align = 'left', w) => { font(px, w); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y + px * .04); };
  // A name on n lines, as even as it goes.
  const wraps = {};
  function lines(name, n) {
    const key = n + name; if (wraps[key]) return wraps[key];
    const w = name.split(' '); if (n === 1 || w.length < n) return (wraps[key] = n === 1 ? [name] : null);
    let best = null;
    for (let i = 1; i <= w.length - n + 1; i++) { const rest = lines(w.slice(i).join(' '), n - 1); if (!rest) continue; const a = [w.slice(0, i).join(' '), ...rest], m = Math.max(...a.map((s) => s.length)); if (!best || m < best.m) best = Object.assign(a, { m }); }
    return (wraps[key] = best);
  }
  // What a tile says: its whole name on up to three lines, or its icon. Never a cut name.
  function label(t, p, alpha, done) {
    if (alpha <= .01 || p.text === 'none' || p.L < 6) return;
    const ink = t.sleep ? '#b9b9c0' : done > .5 ? '#8b8c93' : '#121310'; c.save(); c.globalAlpha *= alpha; c.strokeStyle = ink;
    if (p.text === 'tick') { if (t.tick > .02 && t.state !== 2) { c.globalAlpha *= t.tick; c.strokeStyle = '#121310'; icon(TICK, p.x, p.y, Math.min(p.L, p.T) * .5, 2.6); } }
    else if (p.text === 'row') {
      const b = Math.min(22, p.T * .44), x = p.x - p.L / 2 + (small ? 11 : 16); let px = clamp(p.T * .4, 13, 18);
      const free = W - b - (small ? 46 : 70); font(px); px = Math.max(11, Math.min(px, px * free / (c.measureText('Send the draft to Prof. Weber').width + c.measureText('Fri 14:00').width)));
      c.lineWidth = 1.8; c.beginPath(); c.roundRect(x, p.y - b / 2, b, b, b * .3); if (done > .5) { c.fillStyle = t.color; c.fill(); c.strokeStyle = '#121310'; icon(TICK, x + b / 2, p.y, b * .86, 3); } else c.stroke();
      write(t.name, x + b + (small ? 9 : 14), p.y, px, ink); write(t.when, p.x + p.L / 2 - (small ? 11 : 16), p.y, px, ink, 'right', 480);
    } else if (p.text === 'bar') {
      const x = p.x - p.L / 2 + (small ? 10 : 15); write(t.name, x, p.y, small ? 13 : 16, ink);
    } else if (view % 8 < 2 && t.day === TODAY && t.from < NOW && t.to > NOW) {   // the hand stands in this one: its sign goes before it
      const at = along(-p.L * .19, p.k, 0, 0), ca = Math.cos(p.a), sa = Math.sin(p.a); if (done > .5) c.strokeStyle = t.color;
      icon(done > .5 ? TICK : ICONS[t.name], p.x + at.x * ca - at.y * sa, p.y + at.x * sa + at.y * ca, Math.max(1, Math.min(small ? 17 : 21, p.T > 15 ? p.T - 4 : 0)));
    } else if (done > .5) { c.strokeStyle = t.color; icon(TICK, p.x, p.y, Math.min(26, p.L - 4), 2.6); }
    else {
      const px = view % 8 === 6 && !small ? 16 : small ? 12 : 13, room = p.L - (p.k ? 22 : 12); font(px);
      const fit = [1, 2, 3].map((n) => lines(t.name, n)).find((a, n) => a && !(p.k && !n) && p.T > px * (1.12 * a.length + .7) && Math.max(...a.map((s) => c.measureText(s).width)) <= room) || (p.k && !t.name.includes(' ') ? [t.name] : null);
      if (fit) fit.forEach((s, i) => write(s, p.x, p.y + (i - (fit.length - 1) / 2) * px * 1.12, px, ink, 'center'));
      else if (p.L > 13 && p.T > 15) icon(ICONS[t.name], p.x, p.y, Math.min(small ? 17 : 21, p.L - 3, p.T - 4));
    }
    c.restore();
  }

  let view = Math.max(0, VIEWS.indexOf(root.dataset.art)) + (still ? 8 : 0), from = null, start = 0, raf = 0, on = false, hover = null, open = still ? 1 : 0, openAt = 0;
  const LAST = 1200, LAND = 1050;
  const state = (s) => { if (root.dataset.show !== s) root.dataset.show = s; };
  function shot(q, a, s) {   // the app window, as it comes up under the tiles or stays behind while they lift off
    const i = shots[VIEWS[q]]; if (a <= 0 || !i || !i.complete || !i.naturalWidth) return;
    const { w, h } = frameOf(q); c.save(); c.globalAlpha = a; c.imageSmoothingQuality = 'high'; c.drawImage(i, W / 2 - w * s / 2, H / 2 - h * s / 2, w * s, h * s); c.restore();
  }
  function draw(time) {
    raf = 0; if (!W) return;
    const f = from ? clamp((time - start) / from.long) : 1, was = from ? from.view : view; let busy = f < 1;
    if (open < 1) { open = clamp((time - openAt) / 1100); busy = true; }
    if (!paused()) beat = time / 1000;
    c.clearRect(-PAD, -PAD, SW, SH);
    if (f >= 1 && view > 7) { from = null; items.forEach((t) => { t.p = land(view - 8, t); }); state('app'); return; }   // landed: the picture itself shows
    if (view > 7) shot(view - 8, ease(clamp((f - .42) / .4)), mix(.965, 1, ease(clamp((f - .42) / .5)))); else if (was > 7) shot(was - 8, 1 - clamp((f - .05) / .3), 1);
    const solid = view > 7 ? 1 - clamp((f - .84) / .16) : was > 7 ? clamp(f / .1) : 1;
    const seen = (v) => (view === v ? clamp(f * 2.6 - 1.6) : was === v && from ? clamp(1 - f * 3) : 0) * clamp(open * 2 - 1);
    const faint = '#8d8e96', cal = seen(1), clk = seen(0), tim = seen(3), ana = seen(4), hab = seen(5), brd = seen(6), rad = seen(7), px = small ? 11 : 13;
    // week lines and names, under the tiles
    if (cal) { c.globalAlpha = cal; for (let h = 9; h <= 21; h += 3) { const x = G.side + (h - 6.5) * G.hour; c.fillStyle = '#2b2c31'; c.fillRect(x - .5, G.top, 1, H - G.top); write(String(h).padStart(2, '0'), x, px * .6, px, faint, 'center', 480); } }
    if (cal) DAYS.forEach((d, i) => write(d, 0, rowY(i), px + 1, i === TODAY ? lime : faint, 'left', 520));
    if (hab) { c.globalAlpha = hab; HABITS.forEach(([n], q) => write(n, G.hx, rowsY(q * 2) - G.cell / 2 - G.up / 2 + 2, small ? 14 : 18, '#e4e4e8', 'left', 520)); }
    // the board: two topics, their steps joined, and a note
    if (brd) {
      c.globalAlpha = brd; TOPICS.forEach(([n], q) => {
        const y = q * (G.fh + 14), cw = (G.fw - 2 * G.fp - G.link) / 2, head = small ? 28 : 36, m = y + head + (G.fh - head - G.fp) / 2;
        c.fillStyle = '#141518'; c.beginPath(); c.roundRect(0, y, G.fw, G.fh, small ? 12 : 18); c.fill(); write(n, G.fp + 1, y + head / 2 + 1, small ? 12 : 15, '#b9b9c0', 'left', 520);
        c.fillStyle = '#8d8e96'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(G.fp + cw + G.link * (k + 1) / 4, m, small ? 1.3 : 2.2, 0, TAU); c.fill(); }
      });
      const h = (H - 28) / 3, x = G.fw + 14, w = W - x, y = H - h; c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(x, y); c.lineTo(W, y); c.lineTo(W, H - 18); c.lineTo(W - 18, H); c.lineTo(x, H); c.closePath(); c.fill(); c.fillStyle = '#d9b34a'; c.beginPath(); c.moveTo(W, H - 18); c.lineTo(W - 18, H - 18); c.lineTo(W - 18, H); c.closePath(); c.fill();
      const q = small ? 12 : 16; font(q); ['Ask Anna for', 'the raw data'].forEach((s, i) => write(s, x + w / 2, y + h / 2 + (i - .5) * q * 1.15, q, '#121310', 'center'));
    }
    if (rad) { c.globalAlpha = rad; SOUNDS.forEach(([n, tone], g) => { const gap = small ? 10 : 20, step = (W - 3 * gap) / 28; write(n, (g * 7 + 3.4) * step + g * gap, H - (small ? 8 : 11), small ? 12 : 16, tone, 'center', 520); }); }
    c.globalAlpha = 1;
    const unroll = from && from.pure && f < 1 && ((was === 0 && view === 1) || (was === 1 && view === 0)), u = unroll ? ease(clamp(((view ? f : 1 - f) - (view ? 0 : .12)) / .88)) : 0;
    const shuffle = from && view < 8 && was < 8 && [view, was].some((v) => v === 5 || v === 7);
    const kept = (t) => from && f < 1 && from.poses[t.i].L > 1 && pose(view, t).L > 1;
    // tiles that travel are drawn over the ones that come and go
    (f < 1 ? [...items].sort((a, b) => kept(a) - kept(b)) : items).forEach((t) => {
      const B = pose(view, t); let p = B, e = 1, words = 1;
      if (from && f < 1) {
        const A = from.poses[t.i];
        if (unroll && t.day === TODAY && !t.sleep) {   // the ring opens into Thursday, and Thursday closes into the ring
          const k = (1 - u) / G.mid, hr = mix(G.mid * TAU / 24, G.hour, u), m = mix(12, 6.5 + (W / 2 - G.side) / G.hour, u), T = mix(G.T, G.row - (small ? 4 : 6), u);
          const dip = Math.abs(k) < 1e-5 ? 0 : (1 - Math.cos(7.8 * hr * k)) / k, y = Math.min(mix(H / 2 - G.mid, rowY(TODAY), u), H - T / 2 - dip);
          p = { ...B, ...along(((t.from + t.to) / 2 - m) * hr, k, W / 2, y), k, L: t.len * hr - 3.5, T };
        } else if (shuffle && A.L > 1 && B.L > 1) {   // every tile changes place: close where you are, open where you belong
          const wave = (t.i % 7 + Math.floor(t.i / 7) * 1.5) / 13 * .22, turn = .3 + wave, n = f < turn ? 1 - ease(clamp((f - wave * .6) / .26)) : 1 - Math.pow(1 - clamp((f - turn) / .34), 3), Q = f < turn ? A : B;
          p = { ...Q, L: Q.L * n, T: Q.T * n, r: Q.r * n }; words = clamp(n * 4 - 3);
        } else if (A.L <= 1 || B.L <= 1) {   // leaving first, arriving last; always solid
          const gone = B.L <= 1, n = gone ? 1 - ease(clamp(f / .34)) : 1 - Math.pow(1 - clamp((f - .58 - (t.i % 7) * .02) / .3), 3), Q = gone ? A : B;
          p = { ...Q, L: Q.L * n, T: Q.T * n, r: Q.r * n }; words = clamp(n * 4 - 3);
        } else {
          e = view > 7 || was > 7 ? ease(clamp((f - .03 - t.s * .014) / .72)) : ease(clamp((f - .1 - t.s * .018) / .74)); p = {};
          for (const k in B) p[k] = typeof B[k] === 'number' ? mix(A[k], B[k], e) : B[k];
          p.tone = blend(A.tone, B.tone, e);
          if (A.k < 0 || B.k < 0) {   // a row bends until its two ends meet at twelve o'clock
            const q = B.k < 0 ? e : 1 - e, flat = B.k < 0 ? A : B, ring = B.k < 0 ? B : A; p.k = mix(Math.max(0, flat.k), ring.k, q);
            p.L = mix(flat.L, ring.L, q * q); const z = Math.abs(p.k); if (z > 1e-5 && p.L * z < Math.PI && W * z < 2) p.L = Math.min(p.L, 2 / z * Math.asin(W * z / 2));
            const rise = p.k < -1e-5 ? (1 - Math.cos(Math.min(Math.PI, p.L * z / 2))) / z : 0; p.x = mix(flat.x, W / 2, q); p.y = mix(flat.y, H / 2, q) + rise / 2;
          }
          if (A.text !== B.text) { words = e < .5 ? clamp(1 - e * 6) : clamp(e * 6 - 5); if (e < .5) p.text = A.text; }
        }
      }
      if (open < 1) { const at = t.sleep ? 0 : view ? t.s % 8 / 8 : (t.n + 1) / 7, o = 1 - Math.pow(1 - clamp((open - at * .6) / .4), 3); p = { ...p, L: p.L * o }; words = clamp(o * 4 - 3); }
      t.done = still ? t.doneT : t.done + (t.doneT - t.done) * .22; if (Math.abs(t.done - t.doneT) < .01) t.done = t.doneT; else busy = true;
      if (t.tick !== t.tickT) { t.tick += (t.tickT - t.tick) * (still ? 1 : .25); if (Math.abs(t.tick - t.tickT) < .01) t.tick = t.tickT; busy = true; }
      t.p = p; if (p.L < 1 || p.T < 1) return;
      let color = p.tone;
      if (t.done > 0 && view < 8 && (view < 3 || view === 4 || view === 6)) color = blend(t.color, slate, t.done);
      c.globalAlpha = solid;
      if (p.fill < .999) { bar(p, -p.L / 2, p.L / 2); c.fillStyle = slate; c.fill(); bar(p, p.L * (.5 - p.fill), p.L / 2); } else bar(p, -p.L / 2, p.L / 2);
      c.fillStyle = color; c.fill();
      label(t, p, words, view === 3 || view > 7 ? 0 : t.done);
      c.globalAlpha = 1;
    });
    // now: the hand on the dial, and the same mark in Thursday's row
    if (unroll || clk || cal) {
      const v = view < 2 ? view : was % 8, q = unroll ? u : v, k = (1 - q) / G.mid, hr = mix(G.mid * TAU / 24, G.hour, q), m = mix(12, 6.5 + (W / 2 - G.side) / G.hour, q), T = mix(G.T, G.row - (small ? 4 : 5), q), dip = k < 1e-5 ? 0 : (1 - Math.cos(7.8 * hr * k)) / k;
      const y = unroll ? Math.min(mix(H / 2 - G.mid, rowY(TODAY), q), H - T / 2 - dip) : q ? rowY(TODAY) : H / 2 - G.mid, h = { ...along((NOW - m) * hr, k, W / 2, y), k: 0, L: 9, T: T + 4, r: 4.5 };
      c.globalAlpha = unroll ? 1 : Math.max(clk, cal); bar(h, -4.5, 4.5); c.fillStyle = '#09090b'; c.fill(); h.T = T; bar(h, -2.5, 2.5); c.fillStyle = '#fff'; c.fill();
    }
    if (clk) {
      const cx = W / 2, cy = H / 2, inner = G.mid - G.T / 2; c.globalAlpha = clk;
      for (let h = 0; h < 24; h += 3) { const a = (h - 12) / 24 * TAU; write(String(h).padStart(2, '0'), cx + Math.sin(a) * (inner - px * 1.15), cy - Math.cos(a) * (inner - px * 1.15), px, faint, 'center', 480); }
      const at = hover || find('Chapter 2 figures'), big = inner * .44, q = Math.max(11, Math.min(big * .26, inner * 2.1 / at.name.length));
      write(hhmm(hover ? hover.from : NOW), cx, cy - big * .16, big, '#fff', 'center', 540); write(at.name, cx, cy + big * .54, q, '#b9b9c0', 'center', 480);
    }
    if (tim) { const s = 6002 + (paused() ? 0 : Math.max(0, Math.floor((time - zero) / 1000))), two = (n) => String(n).padStart(2, '0'), r = G.mid - G.T * .36, big = r * .42; c.globalAlpha = tim; write(`${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`, W / 2, H / 2 - big * .14, big, '#fff', 'center', 540); write('Chapter 2 figures', W / 2, H / 2 + big * .66, Math.max(12, big * .3), '#b9b9c0', 'center', 480); }
    if (ana) { c.globalAlpha = ana; items.forEach((t) => { if (t.rank != null) write(hm(t.hours), t.hours * G.bar + (small ? 7 : 11), G.barRow * (t.rank + .5), small ? 13 : 16, '#c9cad0', 'left', 520); }); }
    c.globalAlpha = 1;
    if (f >= 1) from = null;
    if (busy || (view === 7 && !paused())) wake(); else if (view === 3 && !paused()) setTimeout(wake, 500);
  }
  let zero = performance.now(); const wake = () => { if (!raf && on) raf = requestAnimationFrame(draw); };

  // ---- choosing a view. The tool buttons own the choice: the tiles fly to that tool, then land in its window.
  let timer = 0, taken = still, turns = 0, own = '', pinned = false;
  const title = root.querySelector('#tool-title'), hows = [...root.querySelectorAll('.look-switch button')];
  const mark = () => hows.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.how === 'app') === view > 7)));
  function show(v) {
    if (v === view) return; const calm = paused();
    from = calm ? null : { view, pure: !from, long: v > 7 ? LAND : LAST, poses: items.map((t) => ({ ...(t.p || pose(view, t)) })) };
    if (openAt) open = 1; view = v; start = performance.now(); if (v === 3) zero = start; hover = null; canvas.style.cursor = ''; mark();
    state(v > 7 ? 'land' : 'draw'); cancelAnimationFrame(raf); raf = 0; if (on || calm) draw(start); plan();
  }
  // After the drawing comes the window. Until someone takes over, the next tool follows, once round.
  function plan() {
    clearTimeout(timer); title.setAttribute('aria-live', taken ? 'polite' : 'off'); if (!on || still) return;
    if (view < 8) { if (!pinned) timer = setTimeout(() => (paused() ? plan() : show(view + 8)), LAST + (taken ? 1500 : 1800)); }
    else if (!taken && turns < keys.length - 1) timer = setTimeout(() => { if (paused()) return plan(); if (taken) return; turns++; const k = keys[(keys.findIndex((k) => k.dataset.kind === root.dataset.art) + 1) % keys.length]; own = k.dataset.kind; k.click(); }, LAND + 2100);
  }
  const take = () => { if (taken) return; taken = true; if (view > 7) plan(); };
  root.addEventListener('pointerdown', take); root.addEventListener('keydown', take);
  new MutationObserver(() => { const q = VIEWS.indexOf(root.dataset.art); if (q < 0 || q === view % 8) return; if (root.dataset.art !== own) take(); own = ''; pinned = false; show(paused() ? q + 8 : q); }).observe(root, { attributes: true, attributeFilter: ['data-art'] });
  hows.forEach((b) => b.addEventListener('click', () => { pinned = b.dataset.how !== 'app'; show(view % 8 + (pinned ? 0 : 8)); plan(); }));

  // ---- ticking a task: done here is done in every view
  function hit(e) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left - PAD, y = e.clientY - b.top - PAD;
    if (view === 3 || view > 6 || from) return null;
    return items.find((t) => {
      const p = t.p; if (!p || p.L < 2 || t.sleep || (view === 5 && t.state === 2)) return false;
      const dx = x - p.x, dy = y - p.y, ca = Math.cos(-p.a), sa = Math.sin(-p.a); let u = dx * ca - dy * sa, w = dx * sa + dy * ca;
      if (p.k) { const R = 1 / p.k, q = R - w; w = R - Math.hypot(u, q); u = Math.atan2(u, q) * R; }
      return Math.abs(u) <= p.L / 2 && Math.abs(w) <= p.T / 2;
    }) || null;
  }
  canvas.addEventListener('click', (e) => { const t = hit(e); if (!t) return; pinned = true; clearTimeout(timer); if (view === 5) t.tickT = t.tickT ? 0 : 1; else t.doneT = t.doneT ? 0 : 1; wake(); });
  if (matchMedia('(hover: hover)').matches) {
    canvas.addEventListener('pointermove', (e) => { const t = hit(e); if (t === hover) return; hover = t; canvas.style.cursor = t ? 'pointer' : ''; if (view === 0) wake(); });
    canvas.addEventListener('pointerleave', () => { hover = null; if (view === 0) wake(); });
  }

  new ResizeObserver(() => { measure(); from = null; if (W > 0) draw(performance.now()); }).observe(stage);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { if (!openAt) openAt = performance.now(); wake(); } plan(); }, { threshold: .4 }).observe(stage);
  document.fonts.load('560 15px Geist').then(wake);
  state(still ? 'app' : 'draw'); mark(); measure();
})();
