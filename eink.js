/* The e-ink screen: a studio render of the frame, with the real KRNL0 screen mapped onto its panel.
   The panel's four corners (in the render's pixels) come from Blender; a perspective matrix lays the
   800 x 480 screen exactly into them, so it stays crisp at any size and can change like e-ink does:
   the old day flashes dark, the panel goes black, then white, and the new day is drawn.
   Without this file the render shows a blank panel and the screen picture follows it as a plain image. */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = im.onerror = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => ok(im)); im.src = src; });

  // the 3x3 homography from the box (0,0)-(w,h) onto four points, as a CSS matrix3d
  const homography = (w, h, p) => {
    const src = [[0, 0], [w, 0], [w, h], [0, h]];
    const A = [], B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = p[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
    }
    // Gaussian elimination
    for (let c = 0; c < 8; c++) {
      let m = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
      [A[c], A[m]] = [A[m], A[c]]; [B[c], B[m]] = [B[m], B[c]];
      for (let r = 0; r < 8; r++) {
        if (r === c) continue;
        const f = A[r][c] / A[c][c];
        for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
        B[r] -= f * B[c];
      }
    }
    return B.map((x, i) => x / A[i][i]);
  };
  const css = ([a, b, cc, d, e, f, g, hh]) => `matrix3d(${a},${d},0,${g},${b},${e},0,${hh},0,0,1,0,${cc},${f},0,1)`;
  const apply = ([a, b, cc, d, e, f, g, hh], x, y) => { const w = g * x + hh * y + 1; return [(a * x + b * y + cc) / w, (d * x + e * y + f) / w]; };

  const api = {};
  window.KDevice = api;

  $$('[data-dv]').forEach((fig) => {
    const base = fig.querySelector('.dv-img');
    const scr = fig.querySelector('.dv-scr');
    if (!base || !scr) return;
    let img = scr.querySelector('img');
    const ink = document.createElement('i'); ink.className = 'dv-ink'; scr.append(ink);
    const RW = +fig.dataset.w, RH = +fig.dataset.h;
    const pts = fig.dataset.corners.split(',').map(Number);
    const corners = [0, 2, 4, 6].map((i) => [pts[i], pts[i + 1]]);
    const SW = 1600, SH = 960;
    let H = null;
    const pins = [...fig.querySelectorAll('.dv-pin')];
    const place = () => {
      const k = base.clientWidth / RW;
      if (!k) return;
      H = homography(SW, SH, corners.map(([x, y]) => [x * k, y * k]));
      scr.style.transform = css(H);
      pins.forEach((p) => { const [x, y] = apply(H, +p.dataset.u * SW, +p.dataset.v * SH); p.style.left = x + 'px'; p.style.top = y + 'px'; });
      fig.classList.add('is-mapped');
      fig.dispatchEvent(new CustomEvent('dv-placed'));
    };
    fig._project = (u, v) => (H ? apply(H, u * SW, v * SH) : [0, 0]);
    if (base.complete) place(); else base.addEventListener('load', place, { once: true });
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(base);
    addEventListener('resize', place);

    // a change, the way e-ink does it (or a quick partial refresh for small changes)
    let busy = false, queued = null;
    const show = async (src, alt, kind = 'full') => {
      if (busy) { queued = [src, alt, kind]; return; }
      if (img.getAttribute('src') === src && kind !== 'again') return;
      busy = true;
      await load(src);
      if (calm.matches) {
        img.src = src; if (alt != null) img.alt = alt;
      } else if (kind === 'part') {
        img.src = src; if (alt != null) img.alt = alt;
        img.classList.add('is-inv'); await wait(90); img.classList.remove('is-inv'); await wait(60);
      } else {
        img.classList.add('is-inv'); await wait(130);
        ink.className = 'dv-ink is-on'; await wait(150);
        ink.className = 'dv-ink is-on is-white'; await wait(140);
        img.src = src; if (alt != null) img.alt = alt;
        img.classList.add('is-inv'); ink.className = 'dv-ink'; await wait(120);
        img.classList.remove('is-inv'); await wait(60);
      }
      busy = false;
      if (queued) { const q = queued; queued = null; show(...q); }
    };
    fig._show = show;

    // the looks: pick one, or let them take turns while the screen is in view
    const looks = document.querySelector(`.dv-looks[data-for="${fig.id}"]`);
    const btns = looks ? $$('button', looks) : [];
    if (!btns.length) return;
    let at = Math.max(0, btns.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
    let held = false, inView = false, spent = 0, prev = 0, timer = 0;
    const HOLD = +fig.dataset.auto || 0;
    const pick = (k, by) => {
      at = (k + btns.length) % btns.length;
      btns.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === at)); b.style.setProperty('--t', '0'); });
      show(btns[at].dataset.src, btns[at].dataset.alt);
      spent = 0;
      if (by === 'you') held = true;
    };
    btns.forEach((b, k) => b.addEventListener('click', () => pick(k, 'you')));
    fig.addEventListener('click', () => pick(at + 1, 'you'));
    if (HOLD && !calm.matches && 'IntersectionObserver' in window) {
      const run = (now) => {
        if (held || !inView) { timer = 0; return; }
        if (!document.hidden) spent += Math.min(100, now - prev);
        prev = now;
        btns[at].style.setProperty('--t', Math.min(1, spent / HOLD).toFixed(3));
        if (spent >= HOLD) pick(at + 1);
        timer = requestAnimationFrame(run);
      };
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView && !timer && !held) { prev = performance.now(); timer = requestAnimationFrame(run); } }, { threshold: 0.4 }).observe(fig);
    }
    const warm = () => btns.forEach((b) => { const im = new Image(); im.src = b.dataset.src; });
    if (document.readyState === 'complete') setTimeout(warm, 800); else addEventListener('load', () => setTimeout(warm, 800), { once: true });
  });

  // the screen leans a little toward the pointer, like a thing on a shelf you look at from another side
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  $$('[data-dv][data-tilt]').forEach((fig) => {
    if (calm.matches || !fine.matches) return;
    const zone = fig.closest('section') || fig;
    let rx = 0, ry = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0;
    const K = (2 * Math.PI / 0.7) ** 2, C = (4 * Math.PI * 1) / 0.7;
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      vx += (-K * (rx - tx) - C * vx) * dt; rx += vx * dt;
      vy += (-K * (ry - ty) - C * vy) * dt; ry += vy * dt;
      fig.style.transform = `perspective(1600px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      if (Math.abs(rx - tx) + Math.abs(ry - ty) + Math.abs(vx) + Math.abs(vy) < 0.01) { raf = 0; return; }
      raf = requestAnimationFrame(step);
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = zone.getBoundingClientRect();
      ty = ((e.clientX - r.left) / r.width - 0.5) * 9;
      tx = -((e.clientY - r.top) / r.height - 0.5) * 6;
      go();
    });
    zone.addEventListener('pointerleave', () => { tx = 0; ty = 0; go(); });
  });

  api.show = (fig, src, alt, kind) => fig && fig._show && fig._show(src, alt, kind);
  api.project = (fig, u, v) => (fig && fig._project ? fig._project(u, v) : [0, 0]);
})();
