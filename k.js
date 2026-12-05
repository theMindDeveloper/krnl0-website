// KRNL0 home: the bar, arrivals, the film, the live board, the hours, the small cards, downloads and the version.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The bar gets a hairline once the page has moved.
  const bar = $('.hd');
  if (bar) { const on = () => bar.classList.toggle('is-scrolled', scrollY > 8); addEventListener('scroll', on, { passive: true }); on(); }

  // Reveal blocks as they come into view.
  const reveal = $$('[data-in]');
  if (still || !('IntersectionObserver' in window)) reveal.forEach((e) => e.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveal.forEach((e) => io.observe(e));
  }

  // 01, one canvas: the real app taken apart into its windows, each floating over the board on hairline legs.
  // Scrolling is the only thing that drives it: the windows land one by one and the count of separate apps
  // falls to one canvas; on a wide screen the view then turns to face the app as it really looks.
  // A window is also a link to its hour in Your day.
  const asm = $('#asm');
  if (asm) {
    const pin = $('.asm-pin', asm), scene = $('.asm-scene', asm), brd = $('.asm-board', asm), count = $('.asm-count', asm);
    const BW = 1600, BH = 976, RZ = -33, RX = 53, D = 3600, RAD = Math.PI / 180, PAD = 0.94;
    const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => v * v * (3 - 2 * v);
    const wins = $$('.asm-w', brd).map((el, i) => {
      const n = (k) => parseFloat(el.style.getPropertyValue(k));
      const w = { el, i, x: n('--x'), y: n('--y'), w: n('--w'), h: n('--h'), lift: +el.dataset.lift, landed: null, f: 0, z: 0, dx: 0, dy: 0, sock: $(`.asm-s[data-k="${el.dataset.k}"]`, brd) };
      // it floats straight above its own outline on the board, so each of its legs comes down on that outline's corner
      w.ox = 0; w.oy = 0;
      return w;
    });
    // a screen too low to hold the words and the picture together gets the finished app, standing still
    const low = matchMedia('(max-height: 560px)');
    // On a phone or an upright screen the picture is not held in place: it sits in the page and plays as it scrolls up the screen.
    const flow = matchMedia('(max-width: 760px), (orientation: portrait)');
    let quiet = still || low.matches;
    asm.classList.add('is-live');
    asm.classList.toggle('is-still', quiet);
    scene.style.perspective = `${D}px`;
    let p = quiet ? 1 : 0, pT = p, SW = 0, SH = 0, seen = false, raf = 0, openNow = -1, drawn = '';
    const size = () => { SW = scene.clientWidth; SH = scene.clientHeight; drawn = ''; };
    const read = () => {
      if (quiet) { p = pT = 1; return; }
      if (flow.matches) {
        // it starts once most of the picture is on the screen, and is whole when the picture sits in the middle of the screen
        // (or, on a screen too short for that, when the heading reaches the top bar)
        const r = scene.getBoundingClientRect(), bar = document.querySelector('.hd'), top = (bar ? bar.offsetHeight : 68) + 16;
        const mid = top - 16 + (innerHeight - top + 16 - r.height) / 2;
        const start = innerHeight - r.height * 0.6, end = Math.max(top - 8, Math.min(start - 180, Math.max(mid, top + (r.top - pin.getBoundingClientRect().top))));
        pT = clamp((start - r.top) / (start - end));
        return;
      }
      const r = asm.getBoundingClientRect(), span = r.height - pin.offsetHeight;
      pT = span > 0 ? clamp((parseFloat(getComputedStyle(pin).top) - r.top) / span) : 1;
    };

    // Where a point of the board lands on the screen for a given camera, the same sum the browser does.
    const fit = (pts, cz, sz, cx, sx) => {
      let s = 1, tx = 0, ty = 0;
      for (let pass = 0; pass < 7; pass++) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y, z] of pts) {
          const a = x * cz - y * sz, b = x * sz + y * cz, v = b * cx - z * sx, d = b * sx + z * cx;
          const k = pass ? D / (D - d * s) : 1, px = (tx + a * s) * k, py = (ty + v * s) * k;
          if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        }
        s *= Math.min(SW * PAD / (x1 - x0), SH * PAD / (y1 - y0));
        if (pass) { tx -= (x0 + x1) / 2; ty -= (y0 + y1) / 2; }
      }
      return [s, tx, ty];
    };

    const frame = (now) => {
      raf = 0;
      if (!SW || !SH) size();
      if (!SW || !SH) return;
      // the picture follows the scroll with a little give, so a mouse wheel's steps come out as one motion
      p += (pT - p) * (quiet ? 1 : 0.2);
      if (Math.abs(pT - p) < 0.0004) p = pT;
      const t = now / 1000, e = clamp(p / 0.92);
      // The windows land one by one, then the view turns to face the app. Drawn small, they float a little higher so the legs still show.
      const high = SW < 620 ? 1.4 : 1, L1 = 0.7, CA = 0.56, turn = ease(clamp((e - CA) / (1 - CA)));
      const rz = RZ * (1 - turn), rx = RX * (1 - turn), step = (L1 - 0.04 - 0.2) / (wins.length - 1);
      const pts = [[-BW / 2, -BH / 2, 0], [BW / 2, -BH / 2, 0], [-BW / 2, BH / 2, 0], [BW / 2, BH / 2, 0]];
      let open = 0, moving = p !== pT;
      for (const w of wins) {
        const f = ease(clamp((e - 0.04 - w.i * step) / 0.2));
        w.f = f; w.z = w.lift * high * (1 - f); w.dx = w.ox * (1 - f); w.dy = w.oy * (1 - f);
        const l = w.x + w.dx - BW / 2, u = w.y + w.dy - BH / 2;
        pts.push([l, u, w.z], [l + w.w, u, w.z], [l, u + w.h, w.z], [l + w.w, u + w.h, w.z]);
        if (f < 1) moving = true;
        const landed = f > 0.985;
        if (!landed) open++;
        if (landed !== w.landed) {
          const first = w.landed === null;
          w.landed = landed;
          if (landed && !first && !quiet && w.el.animate) w.el.animate([{ boxShadow: '0 0 0 0 rgba(201, 241, 88, 0.9)' }, { boxShadow: '0 0 0 30px rgba(201, 241, 88, 0)' }], { duration: 720, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        }
      }
      const [s, tx, ty] = fit(pts, Math.cos(rz * RAD), Math.sin(rz * RAD), Math.cos(rx * RAD), Math.sin(rx * RAD));
      // once every window is down, the rest of the app (its top bar, its edges) fades in under them
      const whole = ease(clamp((e - L1) / 0.08));
      const key = `${s.toFixed(4)}|${tx.toFixed(1)}|${ty.toFixed(1)}|${rz.toFixed(2)}|${rx.toFixed(2)}|${whole.toFixed(3)}`;
      if (key !== drawn || moving) {
        drawn = key;
        brd.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale3d(${s.toFixed(4)}, ${s.toFixed(4)}, ${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        brd.style.setProperty('--c', whole.toFixed(3));
        // the hairlines keep their weight on the screen however small the board is drawn
        brd.style.setProperty('--hw', `${Math.max(1.5, 1.15 / s).toFixed(2)}px`); brd.style.setProperty('--lw', `${Math.max(2.4, 1.25 / s).toFixed(2)}px`);
        for (const w of wins) {
          const bob = quiet ? 0 : Math.sin(t * 0.9 + w.i * 1.7) * 8 * (1 - w.f), z = Math.max(0, w.z + bob) + 1;   // a landed window lies a hair above the board, so a tap finds the window and not the board under it
          w.el.style.transform = `translate3d(${w.dx.toFixed(1)}px, ${w.dy.toFixed(1)}px, ${z.toFixed(1)}px)`;
          w.el.style.setProperty('--z', z.toFixed(1));
          w.el.style.setProperty('--l', (1 - w.f).toFixed(2));
          w.sock.style.opacity = (1 - w.f).toFixed(2);
        }
      }
      if (open !== openNow) {
        openNow = open;
        count.textContent = open ? `${open} separate app${open > 1 ? 's' : ''}` : 'One canvas';
        asm.classList.toggle('is-one', !open);
      }
      // the windows that still float bob a little, so the picture keeps drawing while it is in view
      if (seen && moving && !quiet) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    // a tap anywhere on a window opens its hour; the board is asked which window lies under the finger
    const go = (el) => {
      const tab = document.getElementById('tab-' + el.dataset.go), day = document.getElementById('day');
      if (tab) tab.click();
      if (day) day.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    };
    brd.addEventListener('click', (ev) => {
      let el = ev.target.closest && ev.target.closest('.asm-w');
      if (!el && ev.clientX + ev.clientY > 0) el = document.elementsFromPoint(ev.clientX, ev.clientY).find((x) => x.classList && x.classList.contains('asm-w'));
      if (!el) return;
      ev.preventDefault(); go(el);
    });
    addEventListener('scroll', () => { read(); kick(); }, { passive: true });
    addEventListener('resize', () => { size(); read(); kick(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { size(); kick(); }).observe(scene);
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) kick(); }).observe(asm); else seen = true;
    const mode = () => { quiet = still || low.matches; asm.classList.toggle('is-still', quiet); size(); read(); kick(); };
    if (low.addEventListener) { low.addEventListener('change', mode); flow.addEventListener('change', mode); }
    size(); read(); kick();
  }

  // Pictures on rendered screens: the studio render has blank screens, and each real screen picture is laid
  // exactly into the four corners Blender reported for it, so it stays sharp at any size.
  const homography = (w, h, p) => {
    const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = p[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
    }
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
    const [a, b, cc, d, e, f, g, hh] = B.map((x, i) => x / A[i][i]);
    return `matrix3d(${a},${d},0,${g},${b},${e},0,${hh},0,0,1,0,${cc},${f},0,1)`;
  };
  $$('[data-map]').forEach((fig) => {
    const base = $('img', fig), RW = +fig.dataset.w;
    const scrs = $$('[data-corners]', fig).map((el) => { const n = el.dataset.corners.split(',').map(Number); return { el, w: +el.dataset.sw, h: +el.dataset.sh, c: [0, 2, 4, 6].map((i) => [n[i], n[i + 1]]) }; });
    const place = () => {
      const k = base.clientWidth / RW;
      if (!k) return;
      scrs.forEach((s) => { s.el.style.transform = homography(s.w, s.h, s.c.map(([x, y]) => [x * k, y * k])); });
      fig.classList.add('is-mapped');
    };
    place();
    base.addEventListener('load', place);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(base); else addEventListener('resize', place);
    // the e-ink screen changes its look now and then, with the dark flash a real one makes
    const ink = $('[data-looks]', fig);
    if (ink && !still && 'IntersectionObserver' in window) {
      const looks = ink.dataset.looks.split(','), img = $('img', ink);
      let at = 0, timer = 0;
      const next = () => {
        at = (at + 1) % looks.length;
        const im = new Image();
        im.onload = () => { ink.classList.add('is-inv'); setTimeout(() => { img.src = looks[at]; setTimeout(() => ink.classList.remove('is-inv'), 160); }, 220); };
        im.src = looks[at];
      };
      new IntersectionObserver(([en]) => { clearInterval(timer); if (en.isIntersecting) timer = setInterval(next, 5200); }, { threshold: 0.4 }).observe(fig);
    }
  });

  // The page is a list too: each section's box is ticked once you have read past it, here and in the marks in the page's margin.
  const list = $('#list');
  if (list) {
    const rows = $$('li', list).map((li) => { const sec = document.getElementById(li.dataset.for); return { li, sec, head: sec && $('[data-task]', sec), done: false }; }).filter((r) => r.sec);
    const out = $('output', list), hero = $('.hero'), foot = $('.ft');
    let now = null;
    const tick = (r) => {
      if (!r || r.done) return;
      r.done = true; r.li.classList.add('is-done');
      if (r.head) r.head.classList.add('is-done');
      if (out) out.textContent = String(rows.filter((x) => x.done).length);
    };
    const look = () => {
      const vh = innerHeight, mid = vh * 0.5;
      list.classList.toggle('is-on', (!hero || hero.getBoundingClientRect().bottom < vh * 0.55) && (!foot || foot.getBoundingClientRect().top > vh * 0.75));
      let cur = null;
      rows.forEach((r) => {
        const b = r.sec.getBoundingClientRect();
        if (r.li.dataset.for !== 'get' && b.bottom < vh * 0.62) tick(r);
        if (b.top < mid && b.bottom > mid) cur = r;
      });
      if (cur === now) return;
      now = cur;
      rows.forEach((r) => { r.li.classList.toggle('is-now', r === cur); const a = $('a', r.li); if (r === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    // the last one is yours to tick: it is done when you download
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-dl], [data-dl-other]')) tick(rows.find((r) => r.li.dataset.for === 'get')); });
    let q = false;
    addEventListener('scroll', () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; look(); }); }, { passive: true });
    addEventListener('resize', look);
    look();
  }

  // The closing panel: two weeks of one habit. Every day is a button; a tap ticks it or clears it, and the count follows.
  const hab = $('#hab');
  if (hab) {
    const days = $$('.hab-d', hab), n = $('.hab-n b', hab);
    days.forEach((d) => d.addEventListener('click', () => {
      const on = d.getAttribute('aria-pressed') !== 'true';
      d.setAttribute('aria-pressed', String(on));
      d.classList.remove('is-pop'); if (on && !still) { void d.offsetWidth; d.classList.add('is-pop'); }
      n.textContent = days.filter((x) => x.getAttribute('aria-pressed') === 'true').length;
    }));
  }
  // Your day: six hours, one window at a time. It plays on its own until you pick one.
  const tabsEl = $('.tabs[role="tablist"]');
  if (tabsEl) {
    const tabs = $$('[role="tab"]', tabsEl), panes = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    let at = 0, held = false, inView = false, t0 = 0, raf = 0;
    const HOUR = 7000;
    const show = (i, focus) => {
      at = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { const on = k === at; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; t.style.setProperty('--t', on && held ? '1' : '0'); });
      panes.forEach((p, k) => { const on = k === at; p.classList.toggle('is-on', on); p.inert = !on; });
      if (focus) tabs[at].focus();
      if (tabsEl.scrollWidth > tabsEl.clientWidth) tabsEl.scrollTo({ left: tabs[at].offsetLeft - 20, behavior: still ? 'auto' : 'smooth' });
      t0 = performance.now();
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => { held = true; show(k); }));
    tabsEl.addEventListener('keydown', (e) => {
      const to = e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (to === null) return;
      e.preventDefault(); held = true; show(to, true);
    });
    $('.show').addEventListener('pointerdown', () => { if (!held) { held = true; tabs[at].style.setProperty('--t', '1'); } });
    // reading pauses the day: the pointer over the window or the tabs, or the keyboard inside them
    let paused = false;
    const pause = (on) => { paused = on; if (!on && !held && inView && !raf) { t0 = performance.now() - (parseFloat(tabs[at].style.getPropertyValue('--t')) || 0) * HOUR; raf = requestAnimationFrame(run); } };
    [$('.show'), tabsEl].forEach((el) => {
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause(true); });
      el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pause(false); });
      el.addEventListener('focusin', () => pause(true));
      el.addEventListener('focusout', () => pause(false));
    });
    const run = (now) => {
      if (held || paused || !inView || still) { raf = 0; return; }
      const f = (now - t0) / HOUR;
      tabs[at].style.setProperty('--t', Math.min(1, f).toFixed(3));
      if (f >= 1) show(at + 1);
      raf = requestAnimationFrame(run);
    };
    // a link to one hour (a tile of the cube, say) opens that hour and goes to it
    const open = (id) => { const k = panes.findIndex((p) => p && p.id === id); if (k < 0) return false; held = true; show(k); return true; };
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || !open(a.getAttribute('href').slice(1))) return;
      e.preventDefault();
      $('#day').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
      history.replaceState(null, '', a.getAttribute('href'));
    });
    if (location.hash && open(location.hash.slice(1))) $('#day').scrollIntoView();
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView && !raf) { t0 = performance.now() - (parseFloat(tabs[at].style.getPropertyValue('--t')) || 0) * HOUR; raf = requestAnimationFrame(run); }
    }, { threshold: 0.35 }).observe($('.show'));
  }

  // Download buttons: offer the right file for this computer.
  const ua = navigator.userAgent, pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const mac = /Mac/i.test(pf) && !/iPhone|iPad/i.test(ua);
  if (mac) {
    $$('[data-dl]').forEach((a) => { a.href = 'download.html#mac'; const t = a.querySelector('span'); if (t) t.textContent = 'Download for Mac'; });
    $$('[data-dl-other]').forEach((a) => { a.href = 'download.html#windows'; a.textContent = 'Download for Windows'; });
  }

  // The latest version number, kept for an hour.
  const show = (v) => $$('[data-krnl-v]').forEach((e) => { e.textContent = v; });
  if (!('static' in document.body.dataset)) try {
    const kept = JSON.parse(sessionStorage.getItem('krnl-ver') || 'null');
    if (kept && Date.now() - kept.at < 3600e3) show(kept.v);
    else fetch('https://api.github.com/repos/theMindDeveloper/krnl0/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const v = j && typeof j.tag_name === 'string' ? j.tag_name.replace(/^v/, '') : '';
        if (/^\d+\.\d+\.\d+$/.test(v)) { show(v); sessionStorage.setItem('krnl-ver', JSON.stringify({ at: Date.now(), v })); }
      }).catch(() => {});
  } catch (_) { /* storage blocked: keep the number in the page */ }
})();
