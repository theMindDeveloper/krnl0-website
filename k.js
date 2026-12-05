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


  // 01, nine tabs closed: the scene stays put while the page scrolls. One by one the nine separate apps are
  // struck through, and the part of the real app that replaces each one lights up. Parts that are not in the
  // default layout open in the picture when their app is named: Habits, Analytics and the Canvas take the
  // Calendar's place, the board list, the Radio and the Assistant open over it. Pointing at an app shows where
  // it went; a window takes you to its hour in Your day.
  const nx = $('#nx');
  if (nx) {
    const pin = $('.nx-pin', nx), apps = $$('.nx-app', nx), spots = $$('.nx-hot', nx), view = $('.nx-view', nx), pan = $('.nx-pan', nx),
      num = $('.nx-n', nx), cap = $('.nx-cap span', nx), whole = $('.nx-whole', nx);
    const W = 1280, H = 1052, N = apps.length;   // the picture, in the app's own pixels
    const narrow = matchMedia('(max-width: 760px)');
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const order = apps.map((a) => a.dataset.k), at = (k) => order.indexOf(k);
    const AREA = ['habit', 'calendar', 'analytics', 'canvas'];   // these share the big area on the right
    let n = still ? N : 0, all = still, peek = null, stuck = null, wide = false, loaded = false;
    nx.classList.add('is-live');
    if (still) nx.classList.add('is-still');

    // the cut-outs of the parts are fetched when the scene comes near
    const load = () => { if (loaded) return; loaded = true; spots.forEach((s) => { if (s.dataset.im) s.style.setProperty('--im', `url("${s.dataset.im}")`); }); };
    if ('IntersectionObserver' in window) new IntersectionObserver((en, io) => { if (en.some((e) => e.isIntersecting)) { load(); io.disconnect(); } }, { rootMargin: '120% 0px' }).observe(nx); else load();

    const spotOf = (k) => spots.find((s) => s.dataset.k === k);
    // the part the picture is about right now: the one pointed at, else the one that was just struck
    const nowKey = () => peek || stuck || (!all && n > 0 ? order[n - 1] : null);
    const place = () => {
      if (!narrow.matches) { pan.style.transform = ''; pan.style.removeProperty('--z'); return; }
      const b = view.getBoundingClientRect();
      if (!b.width) return;
      // a small screen shows a slice of the picture near the app's real size
      const FW = Math.min(W, Math.max(438, b.width / 0.9)), FH = Math.min(H, (FW * b.height) / b.width), panH = (b.width * H) / W;
      if (wide) { pan.style.setProperty('--z', 1); pan.style.transform = `translate(0, ${Math.max(0, (b.height - panH) / 2)}px) scale(1)`; return; }
      const z = W / FW, s = nowKey() && spotOf(nowKey());
      let fx = 0, fy = 0;
      if (s) {
        const [x, y, w, h] = s.dataset.r.split(',').map(Number);
        // a wide part that reads from the left (names, then their rows) is shown from its left edge
        fx = clamp(s.hasAttribute('data-left') && w > FW ? x - 10 : x + w / 2 - FW / 2, 0, W - FW);
        fy = clamp(h > FH - 24 ? y - 12 : y + h / 2 - FH / 2, 0, H - FH);
      }
      pan.style.setProperty('--z', z);
      pan.style.transform = `translate(${(-fx / W) * 100 * z}%, ${(-fy / H) * 100 * z}%) scale(${z})`;
    };
    const show = () => {
      const k = nowKey(), s = k && spotOf(k), pointed = !!(peek || stuck);
      // of the parts that share the big area, the one struck last is the one showing
      const area = all ? null : AREA.filter((a) => at(a) < n).pop();
      if (s && s.dataset.im) load();
      nx.classList.toggle('is-all', all);
      nx.classList.toggle('has-hot', pointed && !!s);
      apps.forEach((a, i) => { a.classList.toggle('is-out', i < n); a.classList.toggle('is-hot', !!s && a.dataset.k === k); });
      spots.forEach((el) => {
        const key = el.dataset.k, lit = el.classList.contains('is-pop') ? el === s
          : el.classList.contains('is-part') ? key === area || el === s
          : all || at(el.dataset.with || key) < n;
        el.classList.toggle('is-lit', lit);
        el.classList.toggle('is-hot', el === s);
      });
      const count = `${n} of ${N}`, line = s ? s.dataset.line : 'in one place.';
      if (num.textContent !== count) num.textContent = count;
      if (cap.textContent !== line) { cap.textContent = line; cap.classList.remove('is-new'); void cap.offsetWidth; cap.classList.add('is-new'); }
      place();
    };
    const read = () => {
      if (still) return;
      const r = nx.getBoundingClientRect(), span = r.height - pin.offsetHeight, top = bar ? bar.offsetHeight : 0;
      const p = span > 4 ? clamp((top - r.top) / span) : 1;
      const nn = clamp(Math.floor(p * (N + 1.6) + 0.5), 0, N), aa = p >= (N + 0.9) / (N + 1.6);
      if (nn !== n || aa !== all) { n = nn; all = aa; show(); }
    };
    const go = (pane) => {
      const tab = document.getElementById('tab-' + pane), day = document.getElementById('day');
      if (tab) tab.click();
      if (day) day.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    };
    [...apps, ...spots].forEach((el) => {
      const k = el.dataset.k;
      el.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { peek = k; show(); } });
      el.addEventListener('pointerleave', () => { if (peek === k) { peek = null; show(); } });
      el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { peek = k; show(); } });
      el.addEventListener('blur', () => { if (peek === k) { peek = null; show(); } });
      el.addEventListener('click', (ev) => {
        if (el.dataset.go && !narrow.matches) { ev.preventDefault(); go(el.dataset.go); return; }
        if (el.dataset.go) ev.preventDefault();
        stuck = stuck === k ? null : k;
        if (stuck && wide) setWide(false);
        show();
      });
    });
    const setWide = (v) => { wide = v; whole.setAttribute('aria-pressed', String(v)); whole.textContent = v ? 'Closer' : 'Whole app'; nx.classList.toggle('is-wide', v); };
    whole.hidden = false;
    whole.addEventListener('click', () => { setWide(!wide); if (wide) stuck = null; show(); });

    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', () => { read(); show(); });
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(view);
    if (narrow.addEventListener) narrow.addEventListener('change', show);
    read(); show();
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
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); held = true; show(at + d, true);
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
