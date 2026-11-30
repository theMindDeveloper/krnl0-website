/* KRNL0 home page. Everything on the page is readable without this file; it adds the live app
   parts, the cube you can turn, the day you can drag, the nine-apps scene, the day rail and the arrivals. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 861px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n) => String(n).padStart(2, '0');

  /* Motion that behaves like a thing, not a film: a spring can be re-aimed at any moment and keeps
     its speed; past an edge things resist more and more; a throw lands where it was heading. */
  const spring = (response, ratio) => { const w = (2 * Math.PI) / response; return { k: w * w, c: 2 * ratio * w }; };
  const stepSpring = (o, to, sp, dt) => { o.v += (sp.k * (to - o.x) - sp.c * o.v) * dt; o.x += o.v * dt; };
  const band = (over, dim, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));
  const project = (v, rate = 0.996) => (v / 1000) * rate / (1 - rate);

  /* 1. Every live part is drawn at its own size and scaled to its frame, so nothing is ever cut off. */
  const MIN_PAN = 0.6;
  const fit = (el) => {
    const w = parseFloat(getComputedStyle(el).getPropertyValue('--w'));
    if (!w || !el.clientWidth) return;
    let s = el.clientWidth / w;
    if (el.classList.contains('pan')) {
      // panning never makes the window taller than the room its screen gives it
      const box = el.closest('.ch-media');
      const h = parseFloat(getComputedStyle(el).getPropertyValue('--h'));
      const mh = box ? parseFloat(box.style.getPropertyValue('--mh')) : 0;
      const roomH = mh || (box ? box.clientHeight : 0);
      const room = h && roomH ? (roomH - 18) / h : Infinity;
      const least = Math.max(s, Math.min(MIN_PAN, room));
      const pan = s < least - 0.001;
      if (pan) s = least;
      if (pan !== el.classList.contains('is-pan')) {
        el.classList.toggle('is-pan', pan);
        // open on the middle of the week, where today is
        if (pan) {
          requestAnimationFrame(() => { el.scrollLeft = w > 1200 ? 0 : (el.scrollWidth - el.clientWidth) * 0.45; });
          const win = el.closest('.win');
          if (false && win && !win.querySelector('.pan-hint')) {
            const hint = document.createElement('span');
            hint.className = 'pan-hint';
            hint.textContent = 'Swipe sideways to see more';
            win.append(hint);
            let start0 = 0;
            const gone = () => { if (Math.abs(el.scrollLeft - start0) > 12 && hint.dataset.ready) { hint.classList.add('is-gone'); el.removeEventListener('scroll', gone); } };
            setTimeout(() => { hint.dataset.ready = '1'; start0 = el.scrollLeft; }, 600);
            el.addEventListener('scroll', gone, { passive: true });
          }
        }
      }
    }
    el.style.setProperty('--s', s.toFixed(4));
  };
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
    $$('.fit').forEach((el) => { fit(el); ro.observe(el); });
  } else $$('.fit').forEach(fit);

  /* 2. The real app loads into a frame. The picture shows until then. Every frame is a whole app running on the page's own thread,
        so they load one at a time, only while the page is still, only near the screen, and far-away ones are put away again.
        On phones and slow connections they never load by themselves: a tap opens one. */
  const conn = navigator.connection || {};
  const touch = matchMedia('(pointer: coarse)').matches;
  // a window starts by itself unless the visitor asked to save data, is on a slow connection, or the device is short of memory
  const manual = !!conn.saveData || /(^|-)(2g|3g)$/.test(conn.effectiveType || '') || !!(navigator.deviceMemory && navigator.deviceMemory <= 2);
  const wake = (f) => {
    if (f.dataset.woke || !f.dataset.src) return;
    f.dataset.woke = '1';
    f.addEventListener('load', () => { if (f.dataset.woke) setTimeout(() => f.classList.add('is-live'), 450); }, { once: true });
    f.src = f.dataset.src;
  };
  const putAway = (f) => {
    if (!f.dataset.woke) return;
    delete f.dataset.woke;
    f.classList.remove('is-live');
    f.src = 'about:blank';
  };
  $$('iframe').forEach((f) => { f.tabIndex = -1; });
  // while the day plays by itself its windows stay pictures; a window loads once you pick an hour (see 0b)
  const frameGate = { allow: () => true, wakeShown: () => {} };
  if (manual) $$('.live').forEach((l) => { if (l.querySelector('iframe')) l.classList.add('is-manual'); });
  else if ('IntersectionObserver' in window) {
    let lastScroll = 0, busy = false;
    const queue = [];
    frameGate.wakeShown = () => {
      $$('iframe[data-src]').forEach((f) => { if (f.dataset.want === '1' && !f.dataset.woke && frameGate.allow(f) && !queue.includes(f)) queue.push(f); });
      pump();
    };
    addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
    const pump = () => {
      if (busy || !queue.length) return;
      if (performance.now() - lastScroll < (touch ? 60 : 180)) { setTimeout(pump, 140); return; }
      const f = queue.shift();
      if (f.dataset.woke || f.dataset.want !== '1' || !frameGate.allow(f)) { pump(); return; }
      busy = true;
      let over = false;
      const done = () => { if (over) return; over = true; busy = false; setTimeout(pump, 300); };
      f.addEventListener('load', done, { once: true });
      setTimeout(done, 5000);   // never wait for a frame that stays quiet
      wake(f);
    };
    const near = new IntersectionObserver((entries) => entries.forEach((e) => {
      const f = e.target;
      f.dataset.want = e.isIntersecting ? '1' : '0';
      if (e.isIntersecting && !f.dataset.woke && !queue.includes(f) && frameGate.allow(f)) { queue.push(f); pump(); }
    }), { rootMargin: touch ? '900px 0px' : '1800px 0px' });
    const far = new IntersectionObserver((entries) => entries.forEach((e) => { if (!e.isIntersecting) putAway(e.target); }), { rootMargin: touch ? '2000px 0px' : '3800px 0px' });
    $$('iframe[data-src]').forEach((f) => { near.observe(f); far.observe(f); });
  } else $$('iframe[data-src]').forEach(wake);
  if (!manual && 'fetch' in window && $('iframe[data-src]')) {
    const warm = () => {
      fetch('app/index.html').then((r) => (r.ok ? r.text() : '')).then((html) => {
        const m = /<script[^>]+src="\.\/(assets\/app-[^"]+\.js)"/.exec(html);
        if (!m) return;
        const l = document.createElement('link');
        l.rel = 'modulepreload';
        l.href = 'app/' + m[1];
        document.head.append(l);
      }).catch(() => {});
    };
    const later = () => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 3000));
    if (document.readyState === 'complete') setTimeout(later, 1500); else addEventListener('load', () => setTimeout(later, 1500), { once: true });
  }
  // the radio is exactly its widget: when it grows (a sound is added), its frame grows with it
  addEventListener('message', (e) => {
    if (e.origin !== location.origin) return;
    const h = e.data && e.data.krnlRadio;
    if (!h || typeof h !== 'number') return;
    const frames = $$('iframe[data-src*="solo=radio"]');
    // the frame the message came from; Safari does not always give the same window object, so with one radio on the page it is that one
    const f = frames.find((x) => x.contentWindow === e.source) || (frames.length === 1 ? frames[0] : null);
    const box = f && f.closest('.live');
    if (box) { box.style.setProperty('--h', String(Math.max(320, Math.min(960, h)))); f.height = h; }
  });

  /* A live part waits for a click or tap before it takes the wheel, so scrolling the page never gets stuck inside it. */
  const lock = (live) => {
    if (!live.querySelector('iframe')) return;
    live.classList.add('is-locked');
    live.addEventListener(touch ? 'click' : 'pointerdown', (e) => {
      if (!live.classList.contains('is-locked')) return;
      live.classList.remove('is-locked');
      live.classList.add('is-active');
      const f = live.querySelector('iframe');
      if (f) wake(f);
      e.preventDefault();
    });
    live.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { live.classList.add('is-locked'); live.classList.remove('is-active'); } });
  };
  $$('.live').forEach(lock);
  document.addEventListener('pointerdown', (e) => {
    $$('.live:not(.is-locked)').forEach((l) => { if (!l.contains(e.target)) { l.classList.add('is-locked'); l.classList.remove('is-active'); } });
  });
  if (touch) {
    let at = scrollY;
    addEventListener('scroll', () => {
      const open = $$('.live:not(.is-locked)');
      if (!open.length) { at = scrollY; return; }
      if (Math.abs(scrollY - at) > 60) { open.forEach((l) => { l.classList.add('is-locked'); l.classList.remove('is-active'); }); at = scrollY; }
    }, { passive: true });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.live').forEach((l) => { l.classList.add('is-locked'); l.classList.remove('is-active'); }); });

  /* 0b. One screen per section. The bar names the screen you are on and ticks off each one you have read;
         the day plays its six hours by itself until you pick one. */
  const sheets = $$('.sheet');
  const topbar = $('.topbar');
  const screensNav = $('.screens'), screensPill = $('.screens-pill'), toggle = $('.screens-toggle');
  const day = $('#day');
  const upright = matchMedia('(max-width: 860px)');
  const shownSheets = () => sheets.filter((s) => getComputedStyle(s).display !== 'none');
  const barH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 64;
  const seen = new Set();
  // a screen counts as read once you have stayed on it a moment, so scrolling quickly past ticks nothing
  const READ = 1500;
  let current = null, links = [], running = false, force = true, since = 0;

  // the day: six hours, one screen
  const tabs = day ? $$('.times [role="tab"]', day) : [];
  const panes = day ? $$('.panes > .ch', day) : [];
  let at = -1, held = false, dayOn = false, spent = 0, last = 0, hover = false;
  const HOUR = 7000;
  const showHour = (i, by) => {
    i = (i + panes.length) % panes.length;
    if (at === i) return;
    at = i;
    const p = panes[at];
    ['--field', '--deep', '--on'].forEach((k) => day.style.setProperty(k, p.style.getPropertyValue(k)));
    day.classList.toggle('dark', p.dataset.ink === 'light');
    const big = $('.ch-big', day);
    if (big) big.textContent = p.dataset.time;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === at)); t.tabIndex = k === at ? 0 : -1; t.style.setProperty('--t', '0'); });
    panes.forEach((x, k) => { x.classList.toggle('is-on', k === at); x.inert = k !== at; });
    // held upright every hour keeps the screen's height (the hours share one place), so nothing below moves
    const strip = tabs[at].parentElement;
    if (getComputedStyle(strip).overflowX !== 'visible' && strip.scrollWidth > strip.clientWidth + 1) strip.scrollTo({ left: tabs[at].offsetLeft - (strip.clientWidth - tabs[at].offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    spent = 0;
    if (by === 'you') { held = true; frameGate.wakeShown(); }
  };
  // held upright, a window is as wide as the screen allows but never taller than the room left under its words
  const sizeDay = () => {
    if (!day) return;
    $$('.panes .ch-media', day).forEach((m) => {
      if (!upright.matches) { m.style.removeProperty('--mh'); return; }
      const cs = getComputedStyle(day);
      const lip = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lip')) || 20;
      const room = innerHeight - barH() + lip - (m.getBoundingClientRect().top - day.getBoundingClientRect().top) - parseFloat(cs.paddingBottom);
      m.style.setProperty('--mh', Math.max(160, Math.floor(room)) + 'px');
    });
    $$('.fit', day).forEach(fit);
  };
  if (day && panes.length) {
    frameGate.allow = (f) => !day.contains(f) || held;
    tabs.forEach((t, k) => t.addEventListener('click', () => showHour(k, 'you')));
    $('.times', day).addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); showHour(at + d, 'you'); tabs[at].focus();
    });
    const paneBox = $('.panes', day);
    // trying a window, or swiping, means you are reading: the day stops playing
    paneBox.addEventListener('pointerdown', () => { if (!held) { held = true; frameGate.wakeShown(); tabs.forEach((t) => t.style.setProperty('--t', '0')); } });
    paneBox.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    paneBox.addEventListener('pointerleave', () => { hover = false; });
    let sx = null, sy = 0;
    paneBox.addEventListener('touchstart', (e) => { if (e.target.closest('.live.pan, .win-pick')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    paneBox.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) showHour(at + (dx < 0 ? 1 : -1), 'you');
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { dayOn = e.isIntersecting; last = performance.now(); if (dayOn) run(); }, { threshold: 0.6 }).observe(day);
    showHour(0);
    sizeDay();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeDay);
    addEventListener('load', sizeDay);
  }
  function run() {
    if (running || held || calm.matches || !dayOn) return;
    running = true;
    last = performance.now();
    const step = (now) => {
      if (held || !dayOn || calm.matches) { running = false; return; }
      if (!hover && !document.hidden) spent += Math.min(100, now - last);
      last = now;
      const t = spent / HOUR;
      tabs[at].style.setProperty('--t', Math.min(1, t).toFixed(3));
      if (t >= 1) showHour(at + 1);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // the bar's switch, numbered from the screens this device shows
  function build() {
    const shown = shownSheets();
    links = [];
    $$(':scope > a[href^="#"]', screensNav).forEach((a) => {
      const i = shown.indexOf($(a.getAttribute('href')));
      if (i < 0) return;
      let b = $('b', a);
      if (!b) { b = document.createElement('b'); a.prepend(b); }
      b.textContent = pad(i + 1);
      links[i] = a;
    });
    current = null; force = true;
    mark();
  }
  // which screen is under the bar now; the one you leave is ticked if you stayed on it long enough to read it
  function mark() {
    const shown = shownSheets();
    const top = barH();
    let i = 0;
    shown.forEach((s, k) => { if (s.getBoundingClientRect().top - top < innerHeight * 0.42) i = k; });
    const moved = current !== i, now = performance.now();
    if (moved) {
      if (current !== null && shown[current] && now - since >= READ) seen.add(shown[current].id);
      current = i; since = now;
    }
    if (shown[i] === day) run();
    links.forEach((a, k) => { if (!a || !shown[k]) return; a.classList.toggle('cur', k === i); a.classList.toggle('done', seen.has(shown[k].id) && k !== i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const a = links[i];
    if (toggle && a && shown[i]) {
      $('b', toggle).textContent = pad(i + 1);
      $('.st-name', toggle).textContent = shown[i].dataset.name || '';
      $('.st-of', toggle).textContent = 'of ' + shown.length;
    }
    if (a && screensPill && (moved || force) && screensPill.offsetParent) {
      force = false;
      screensPill.style.width = a.offsetWidth + 'px';
      screensPill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    }
  }
  if (sheets.length) {
    let q = false;
    addEventListener('scroll', () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; mark(); }); }, { passive: true });
    const again = () => { build(); sizeDay(); };
    upright.addEventListener ? upright.addEventListener('change', again) : upright.addListener(again);
    addEventListener('resize', () => { force = true; mark(); sizeDay(); });
    build();
  }
  // on smaller screens the switch is one button that opens the list of screens
  if (toggle && topbar) {
    const setOpen = (on) => { topbar.classList.toggle('is-open', on); toggle.setAttribute('aria-expanded', String(on)); };
    toggle.addEventListener('click', () => { const on = !topbar.classList.contains('is-open'); setOpen(on); if (on) { const c = $('a.cur', screensNav) || $('a', screensNav); if (c) c.focus({ preventScroll: true }); } });
    screensNav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', (e) => { if (topbar.classList.contains('is-open') && !topbar.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && topbar.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });
    const wideBar = matchMedia('(min-width: 1380px)');
    const shut = () => { if (wideBar.matches) setOpen(false); force = true; mark(); };
    wideBar.addEventListener ? wideBar.addEventListener('change', shut) : wideBar.addListener(shut);
  }

  /* 0d. Settling on a screen. When you stop scrolling, the page finishes the move you started: it lands on the
         screen you were heading into, and only ever in the direction you were going, so scrolling up never pulls
         you back down. Inside a screen taller than the window (the nine tabs, a tall first screen) it lets you be. */
  if (sheets.length) {
    let dir = 0, lastY = scrollY, from = scrollY, timer = 0, touching = false, ours = false, oursAt = 0, resting = true;
    const SETTLE = 160;
    const stops = () => {
      const bar = barH(), vh = innerHeight - bar;
      const lip = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lip')) || 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const out = [];
      shownSheets().forEach((s, i, all) => {
        const top = s.getBoundingClientRect().top + scrollY - bar;
        out.push(top);
        // a screen taller than the window can also be left resting with its own bottom in view
        const h = s.offsetHeight - (i < all.length - 1 ? lip : 0);
        if (h > vh + 4) out.push(top + h - vh);
      });
      out.push(max);
      return out.map((y) => Math.max(0, Math.min(max, Math.round(y))));
    };
    const settle = () => {
      if (touching || dir === 0 || topbar.classList.contains('is-open')) return;
      const a = document.activeElement;
      if (a && a.matches && a.matches('input, textarea, select')) return;
      const y = scrollY, vh = innerHeight - barH();
      // a nudge is not a move: the page stays where you left it
      if (Math.abs(y - from) < vh * 0.06) return;
      const list = stops();
      let up = null, down = null;
      list.forEach((s) => { if (s > y + 2 && (down === null || s < down)) down = s; if (s < y - 2 && (up === null || s > up)) up = s; });
      // between two screens the page goes on to the next one in your direction;
      // inside a screen taller than the window (the nine tabs) it only finishes a move that is nearly done
      const free = (down === null ? Infinity : down) - (up === null ? -Infinity : up) > vh * 1.15;
      let to = null;
      if (dir > 0 && down !== null && (!free || down - y < vh * 0.4)) to = down;
      if (dir < 0 && up !== null && (!free || y - up < vh * 0.4)) to = up;
      if (to === null) return;
      ours = true; oursAt = performance.now();
      scrollTo({ top: to, behavior: calm.matches ? 'auto' : 'smooth' });
    };
    addEventListener('scroll', () => {
      const y = scrollY;
      if (ours) {
        // our own glide: it ends when the page stops moving
        if (performance.now() - oursAt > 3000) ours = false;
        lastY = y; clearTimeout(timer); timer = setTimeout(() => { ours = false; resting = true; from = scrollY; }, SETTLE); return;
      }
      if (resting) { from = lastY; resting = false; }
      if (Math.abs(y - lastY) > 1) dir = y > lastY ? 1 : -1;
      lastY = y;
      clearTimeout(timer);
      timer = setTimeout(() => { resting = true; settle(); }, SETTLE);
    }, { passive: true });
    addEventListener('touchstart', () => { touching = true; ours = false; clearTimeout(timer); if (resting) from = scrollY; }, { passive: true });
    addEventListener('touchend', () => { touching = false; clearTimeout(timer); timer = setTimeout(() => { resting = true; settle(); }, SETTLE + 60); }, { passive: true });
    // a wheel or a key during our glide hands the page straight back to you
    addEventListener('wheel', () => { ours = false; }, { passive: true });
    addEventListener('keydown', () => { ours = false; });
    // links to a screen (the switch, the menu) land exactly; nothing to finish afterwards
    document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) { dir = 0; ours = true; oursAt = performance.now(); } });
  }

  // a link to one hour of the day (the cube's tiles) opens that hour on the day screen
  const openHour = (id) => {
    const k = panes.findIndex((p) => p.id === id);
    if (k < 0) return false;
    showHour(k, 'you');
    day.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    return true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    if (openHour(a.getAttribute('href').slice(1))) { e.preventDefault(); history.replaceState(null, '', '#day'); }
  });
  if (location.hash && panes.some((p) => '#' + p.id === location.hash)) requestAnimationFrame(() => openHour(location.hash.slice(1)));


  /* 0c. The day's windows are pictures of the app with the parts that move: the timer counts, the radio rains;
         the rest are still pictures. No app runs inside them, so an hour shows at once. */
  if (day) {
    // every hour's picture is fetched once the page has loaded, so changing the hour never waits
    const eager = () => $$('.panes img', day).forEach((im) => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); });
    if (document.readyState === 'complete') setTimeout(eager, 300); else addEventListener('load', () => setTimeout(eager, 300), { once: true });
    const tickEl = $('.win-time', day);
    if (tickEl) {
      const [mm, ss] = $$('b', tickEl);
      let t = 36 * 60 + 4;
      setInterval(() => { if (document.hidden || !dayOn) return; t += 1; mm.textContent = pad(Math.floor(t / 60) % 100); ss.textContent = pad(t % 60); }, 1000);
    }
    const rain = $('.win-rain', day);
    if (rain && !calm.matches) {
      for (let k = 0; k < 26; k++) {
        const i = document.createElement('i');
        i.style.setProperty('--x', (Math.random() * 98).toFixed(1) + '%');
        i.style.setProperty('--d', (0.9 + Math.random() * 0.9).toFixed(2) + 's');
        i.style.setProperty('--t', (-Math.random() * 2).toFixed(2) + 's');
        rain.append(i);
      }
    }
  }

  // two windows in one hour: held upright, one at a time
  $$('.win-pick').forEach((pick) => {
    const pair = $('.ch-media.pair', pick.closest('.ch'));
    if (!pair) return;
    const kids = [...pair.children];
    kids[0].classList.add('is-pick');
    pick.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = [...pick.children].indexOf(b);
      [...pick.children].forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
      kids.forEach((x, j) => x.classList.toggle('is-pick', j === k));
      held = true;
    });
  });
  // questions: one answer open at a time, so the list always fits its screen
  const faqList = $('.faq-list');
  if (faqList) faqList.addEventListener('toggle', (e) => { if (e.target.open) $$('details[open]', faqList).forEach((d) => { if (d !== e.target) d.open = false; }); }, true);
  // what's new on a phone: page by page, every item reachable
  const newsList = $('.news-list');
  if (newsList) {
    const pager = document.createElement('div');
    pager.className = 'news-pager';
    pager.innerHTML = '<button type="button" aria-label="Previous">&#8592;</button><output aria-live="polite"></output><button type="button" aria-label="Next">&#8594;</button>';
    newsList.after(pager);
    const [prev, out, next] = pager.children, items = [...newsList.children], n = items.length;
    // where each card starts inside the row, measured, so a step is exactly one card
    const stopAt = (li) => Math.min(newsList.scrollWidth - newsList.clientWidth, Math.max(0, li.getBoundingClientRect().left - newsList.getBoundingClientRect().left + newsList.scrollLeft - (parseFloat(getComputedStyle(newsList).scrollPaddingLeft) || 0)));
    const nearest = () => { let best = 0, d = Infinity; items.forEach((li, k) => { const dd = Math.abs(stopAt(li) - newsList.scrollLeft); if (dd < d) { d = dd; best = k; } }); return best; };
    let page = 0;
    const upd = () => { page = nearest(); out.textContent = (page + 1) + ' of ' + n; prev.disabled = page <= 0; next.disabled = page >= n - 1; };
    const go = (k) => { k = Math.max(0, Math.min(n - 1, k)); page = k; newsList.scrollTo({ left: stopAt(items[k]), behavior: calm.matches ? 'auto' : 'smooth' }); out.textContent = (k + 1) + ' of ' + n; prev.disabled = k <= 0; next.disabled = k >= n - 1; };
    prev.addEventListener('click', () => go(page - 1));
    next.addEventListener('click', () => go(page + 1));
    // when a swipe comes to rest, it rests on a whole card
    let rest = 0;
    newsList.addEventListener('scroll', () => {
      clearTimeout(rest);
      rest = setTimeout(() => { upd(); const want = stopAt(items[page]); if (Math.abs(newsList.scrollLeft - want) > 2) newsList.scrollTo({ left: want, behavior: calm.matches ? 'auto' : 'smooth' }); }, 140);
    }, { passive: true });
    addEventListener('resize', () => { newsList.scrollLeft = stopAt(items[page]); upd(); });
    upd();
  }

  /* 3. The cube: six faces, the front one the nine parts of KRNL0. It builds itself, is lit by one
        lamp, leans toward the pointer, and can be grabbed, turned right round and thrown. */
  const hero = $('.hero');
  const cube = $('#cube');
  const scene = $('#cube-scene');
  if (hero && cube && scene) {
    const say = $('#cube-say');
    const sayText = say ? $('span', say) || say : null;
    const idle = sayText ? sayText.textContent : '';
    const tiles = $$('.f-front .t', cube);
    const pose = () => (wide.matches ? { x: -19, y: -31 } : { x: -18, y: -27 });
    let REST = pose();
    const TILT = [-66, 30];
    const SOFT = spring(0.9, 1), THROWN = spring(0.8, 0.68), ARRIVE = spring(1.6, 0.8);
    const rx = { x: REST.x, v: 0 }, ry = { x: REST.y, v: 0 };
    const aim = { x: 0, y: 0 };   // how far the pointer leans it away from rest
    let sp = SOFT, k = 1, turns = 0, held = false, moved = false, over = false, grab = null, trail = [], seen = true, raf = 0, t0 = 0;

    // the lamp: each face is shaded by how far it has turned away from it
    const LAMP = [-0.35, -0.35, 0.87];
    const faces = [['.f-front', 0, 0, 1], ['.f-back', 0, 0, -1], ['.f-right', 1, 0, 0], ['.f-left', -1, 0, 0], ['.f-top', 0, -1, 0], ['.f-bottom', 0, 1, 0]]
      .map(([sel, x, y, z]) => ({ el: $(sel, cube), x, y, z })).filter((f) => f.el);
    // shading and glare are elements of their own, so changing them never re-styles the tiles
    const swaying = fine.matches && !calm.matches;
    let litv = calm.matches ? 1 : 0;
    faces.forEach((f) => {
      f.shade = document.createElement('span');
      f.shade.className = 'shade';
      f.shade.setAttribute('aria-hidden', 'true');
      f.el.append(f.shade);
    });
    const front = faces.find((f) => f.z === 1 && f.x === 0 && f.y === 0);
    const glare = document.createElement('span');
    glare.className = 'glare';
    glare.setAttribute('aria-hidden', 'true');
    if (front) front.el.append(glare);
    const balls = $$('.core b', cube).map((el, i) => ({ el, p: [i < 4 ? -1 : 1, i % 4 < 2 ? -1 : 1, i % 2 ? 1 : -1] }));
    const paint = () => {
      cube.style.transform = 'rotateX(' + rx.x.toFixed(2) + 'deg) rotateY(' + ry.x.toFixed(2) + 'deg)';
      const counter = 'rotateY(' + (-ry.x).toFixed(2) + 'deg) rotateX(' + (-rx.x).toFixed(2) + 'deg)';
      balls.forEach((b) => { b.el.style.transform = 'translate3d(' + b.p[0] * 188 + 'px, ' + b.p[1] * 188 + 'px, ' + b.p[2] * 188 + 'px) ' + counter; });
      const a = (rx.x * Math.PI) / 180, b = (ry.x * Math.PI) / 180;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      faces.forEach((f) => {
        const x1 = f.x * cb + f.z * sb, z1 = -f.x * sb + f.z * cb;
        const y2 = f.y * ca - z1 * sa, z2 = f.y * sa + z1 * ca;
        const lit = x1 * LAMP[0] + y2 * LAMP[1] + z2 * LAMP[2];
        f.shade.style.opacity = (clamp((0.8 - lit) * 0.38, 0, 0.5) * litv).toFixed(3);
      });
      glare.style.backgroundPosition = 'calc(50% + ' + clamp((ry.x - REST.y - turns * 360) * 2.4, -70, 70).toFixed(1) + '%) 0';
      glare.style.opacity = litv.toFixed(2);
    };
    const soft = (v, [a, b]) => (v < a ? a - band(a - v, 50) : v > b ? b + band(v - b, 50) : v);

    // the cube is as big as the first screen allows, never bigger than its column
    const size = () => {
      const col = scene.parentElement;
      const cs = getComputedStyle(hero);
      const kw = col.clientWidth / (wide.matches ? 624 : 600);
      let kh = wide.matches ? (innerHeight * 0.5) / 610 : col.clientHeight / 610;
      if (wide.matches) {
        const strip = $('#strip');
        // the first screen is a sheet: its lower lip sits under the next one, and its label row sits above the copy
        const lip = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lip')) || 0;
        const room = innerHeight + lip - hero.offsetTop - parseFloat(cs.paddingTop) - (strip ? strip.offsetHeight : 0) - parseFloat(cs.rowGap) - parseFloat(cs.paddingBottom)
          - (say ? say.offsetHeight : 0) - (parseFloat(getComputedStyle(col).rowGap) || 0);
        kh = room / 610;
      }
      k = clamp(Math.min(kw, kh), wide.matches ? 0.4 : 0.22, 1.3);
      scene.style.setProperty('--k', k.toFixed(3));
      REST = pose();
    };
    size();
    addEventListener('resize', () => { size(); paint(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);

    // the caption changes calmly: it waits a moment (longer before going back to its resting line,
    // so moving from tile to tile never flashes it), then the words fade over; the box keeps its size
    let sayTimer = 0, sayNow = idle;
    const tell = (words, delay) => {
      clearTimeout(sayTimer);
      if (!sayText || words === sayNow) return;
      sayTimer = setTimeout(() => {
        sayNow = words;
        if (calm.matches) { sayText.textContent = words; return; }
        say.classList.add('is-swap');
        sayTimer = setTimeout(() => { sayText.textContent = words; say.classList.remove('is-swap'); }, 170);
      }, delay);
    };

    // each tile starts somewhere out in front of the cube, and the centre one lands first
    const order = [4, 1, 6, 3, 0, 7, 2, 5, 8];
    tiles.forEach((t, i) => {
      t.draggable = false;
      t.style.setProperty('--sx', ((i % 3) - 1) * 210 + (i % 2 ? 46 : -34) + 'px');
      t.style.setProperty('--sy', (Math.floor(i / 3) - 1) * 180 - 70 + 'px');
      t.style.setProperty('--sz', 280 + ((i * 97) % 260) + 'px');
      t.style.setProperty('--sr', ((i * 53) % 56) - 28 + 'deg');
      t.style.setProperty('--n', String(order[i]));
      const on = () => tell(t.dataset.say || idle, 90);
      const off = () => tell(idle, 520);
      t.addEventListener('pointerenter', on);
      t.addEventListener('focus', on);
      t.addEventListener('pointerleave', off);
      t.addEventListener('blur', off);
    });
    $$('.face:not(.f-front)', cube).forEach((f) => [...f.children].forEach((el, i) => el.style.setProperty('--n', String(i))));

    const tick = (now) => {
      raf = 0;
      const dt = Math.min(0.032, (now - t0) / 1000 || 0.016);
      t0 = now;
      if (!held) {
        let tx = REST.x + aim.x, ty = REST.y + turns * 360 + aim.y;
        if (!over) { ty += Math.sin(now / 2600) * 4; tx += Math.cos(now / 3400) * 1.6; }
        stepSpring(rx, tx, sp, dt);
        stepSpring(ry, ty, sp, dt);
        if (sp !== SOFT && Math.abs(rx.v) + Math.abs(ry.v) < 1.2 && Math.abs(rx.x - tx) + Math.abs(ry.x - ty) < 0.6) {
          sp = SOFT;
          ry.x -= turns * 360;   // back to the plain angle, however many times it went round
          turns = 0;
        }
        if (litv < 1 && cube.classList.contains('is-built')) litv = Math.min(1, litv + dt / 0.7);
        paint();
        const at = Math.abs(rx.v) + Math.abs(ry.v) < 0.05 && Math.abs(rx.x - (REST.x + aim.x)) + Math.abs(ry.x - (REST.y + turns * 360 + aim.y)) < 0.05;
        if (!swaying && at && litv >= 1 && sp === SOFT && cube.classList.contains('is-settled')) return;   // at rest: no more frames
      }
      if (seen) raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf && !calm.matches) { t0 = performance.now(); raf = requestAnimationFrame(tick); } };

    // on a phone the headline and the cube drift at different speeds as you scroll, and the scroll turns the cube
    if (!wide.matches && !calm.matches && hero.classList.contains('hero')) {
      const title = $('h1', hero), col = scene.parentElement;
      let queued = false;
      const drift = () => {
        queued = false;
        const y = clamp(scrollY, 0, innerHeight * 1.2);
        aim.y = y * 0.14;
        aim.x = -y * 0.02;
        if (title) title.style.transform = 'translate3d(0, ' + (y * 0.2).toFixed(1) + 'px, 0)';
        col.style.transform = 'translate3d(0, ' + (-y * 0.12).toFixed(1) + 'px, 0)';
        run();
      };
      addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(drift); } }, { passive: true });
    }

    if (calm.matches) { cube.classList.add('is-built', 'is-settled'); scene.classList.add('is-built'); paint(); }
    else {
      // it arrives turning, and its tiles land as the front comes round
      rx.x = -50; ry.x = REST.y - 150; sp = ARRIVE; paint();
      requestAnimationFrame(() => requestAnimationFrame(() => { cube.classList.add('is-built'); scene.classList.add('is-built'); run(); }));
      setTimeout(() => cube.classList.add('is-settled'), 2100);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; hero.classList.toggle('is-away', !seen); if (seen) run(); }, { rootMargin: '80px 0px' }).observe(hero);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });

    // it leans a little toward the pointer, and holds still while the pointer is on it
    hero.addEventListener('pointermove', (e) => {
      if (!fine.matches || held || over) return;
      const r = hero.getBoundingClientRect();
      aim.y = ((e.clientX - r.left) / r.width - 0.5) * 18;
      aim.x = -((e.clientY - r.top) / r.height - 0.5) * 10;
      run();
    });
    hero.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; run(); });
    cube.addEventListener('pointerenter', () => { over = true; });
    cube.addEventListener('pointerleave', () => { over = false; });

    // grab it: the turn follows the hand one to one, and a tap on a tile is still a tap
    cube.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      run();
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: rx.x, ry: ry.x };
      moved = false;
    });
    cube.addEventListener('pointermove', (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
      if (!held) {
        if (Math.hypot(dx, dy) < 6) return;
        held = moved = true;
        cube.classList.add('is-held');
        try { cube.setPointerCapture(e.pointerId); } catch (_) { /* the pointer is already gone */ }
        grab = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: rx.x, ry: ry.x };   // from where it is now
        trail = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }];
        return;
      }
      const deg = 0.36 / k;
      rx.x = soft(grab.rx - dy * deg, TILT);
      ry.x = grab.ry + dx * deg;   // sideways it turns as far as you like
      paint();
      trail.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      if (trail.length > 5) trail.shift();
    });
    const drop = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      if (held) {
        const a = trail[0], b = trail[trail.length - 1];
        const dt = Math.max(8, b.t - a.t) / 1000, deg = 0.36 / k;
        const still = e.timeStamp - b.t > 90 || trail.length < 2;
        ry.v = still ? 0 : clamp(((b.x - a.x) / dt) * deg, -1100, 1100);
        rx.v = still ? 0 : clamp((-(b.y - a.y) / dt) * deg, -420, 420);
        // a throw carries it on; it comes to rest on the front, by the shorter way round
        turns = Math.round((ry.x + ry.v * 0.3 - REST.y) / 360);
        held = false;
        cube.classList.remove('is-held');
        sp = THROWN;
        if (calm.matches) { rx.x = clamp(rx.x, TILT[0], TILT[1]); paint(); } else run();
      }
      grab = null;
    };
    cube.addEventListener('pointerup', drop);
    cube.addEventListener('pointercancel', drop);
    cube.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    cube.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* 4. The day strip: grab a block and move it. It follows the hand, a flick carries it on,
        and it lands on the nearest free quarter of an hour. Pick a different kind of day above it. */
  const track = $('#strip-track');
  if (track) {
    const out = $('#strip-out'), nowEl = $('#strip-now'), panBox = track.closest('.strip-pan');
    const H0 = 6, SPAN = 16, STEP = 0.25, SNAP = spring(0.36, 0.8);
    const clock = (h) => { const m = Math.round(h * 60); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
    const V = (c) => 'var(--' + c + ')';
    const DAYS = {
      work: $$('.blk', track).map((el) => [+el.dataset.s, +el.dataset.e, el.style.getPropertyValue('--c').trim(), el.textContent, el.dataset.n]),
      student: [[8, 9.5, V('cyan'), 'Lecture', 'Lecture'], [10, 12, V('purple'), 'Study', 'Study for the exam'], [12.5, 13.25, V('paper'), 'Lunch', 'Lunch'], [14, 15.5, V('rust'), 'Seminar', 'Seminar'], [16, 17.5, V('acid'), 'Library', 'Library'], [18, 19, V('acid'), 'Gym', 'Gym'], [20.5, 21.5, V('purple'), 'Read', 'Read']],
      shifts: [[7, 15, V('cyan'), 'Shift', 'Morning shift'], [15.5, 16.25, V('acid'), 'Shop', 'Groceries'], [17, 18.25, V('rust'), 'Gym', 'Gym'], [19, 20, V('paper'), 'Dinner', 'Dinner'], [20.5, 22, V('purple'), 'Course', 'Online course']],
      home: [[7, 7.75, V('acid'), 'Run', 'Run'], [9, 12, V('purple'), 'Work', 'Focused work'], [12, 13, V('paper'), 'Lunch', 'Lunch'], [13.5, 16, V('cyan'), 'Work', 'Work'], [16.5, 17.5, V('rust'), 'Clean', 'Tidy the flat'], [18.5, 19.75, V('acid'), 'Cook', 'Cook dinner'], [20.5, 21.5, V('purple'), 'Read', 'Read']],
    };
    const blks = [];
    let busy = 0, back = 0;
    const place = (b, s) => { b.el.style.setProperty('--s', s.toFixed(4)); b.el.style.setProperty('--e', (s + b.len).toFixed(4)); };
    const label = (b, s = b.s) => b.name + ', ' + clock(s) + ' to ' + clock(s + b.len);
    const name = (b) => b.el.setAttribute('aria-label', label(b) + '. Drag it, or use the left and right arrow keys.');
    const isFree = (b, s) => s >= H0 - 1e-6 && s + b.len <= H0 + SPAN + 1e-6 && blks.every((o) => o === b || s + b.len <= o.s + 1e-6 || s >= o.s + o.len - 1e-6);
    const nearestFree = (b, want) => {
      const base = Math.round(clamp(want, H0, H0 + SPAN - b.len) / STEP) * STEP;
      for (let i = 0; i <= SPAN / STEP; i++) {
        for (const d of i ? [i, -i] : [0]) { const s = base + d * STEP; if (isFree(b, s)) return s; }
      }
      return b.s;
    };
    const settle = (b) => {
      cancelAnimationFrame(b.raf);
      if (calm.matches) { b.p.x = b.s; b.p.v = 0; place(b, b.s); return; }
      let t0 = performance.now();
      const go = (now) => {
        const dt = Math.min(0.032, (now - t0) / 1000);
        t0 = now;
        stepSpring(b.p, b.s, SNAP, dt);
        if (Math.abs(b.p.x - b.s) < 0.004 && Math.abs(b.p.v) < 0.03) { b.p.x = b.s; b.p.v = 0; place(b, b.s); return; }
        place(b, b.p.x);
        b.raf = requestAnimationFrame(go);
      };
      b.raf = requestAnimationFrame(go);
    };
    const tell = () => {
      const d = new Date();
      let h = d.getHours() + d.getMinutes() / 60;
      if (h < H0 + 0.5 || h > H0 + SPAN - 0.5) h = 14.63;   // at night the strip shows an afternoon
      if (nowEl) { nowEl.style.setProperty('--t', h.toFixed(3)); nowEl.textContent = clock(h); }
      if (busy || !out) return h;
      const cur = blks.find((o) => h >= o.s && h < o.s + o.len);
      const next = blks.filter((o) => o.s > h).sort((x, y) => x.s - y.s)[0];
      out.textContent = cur ? cur.name + ' until ' + clock(cur.s + cur.len) : next ? 'Free until ' + clock(next.s) : 'Free for the rest of the day';
      return h;
    };
    const later = () => { clearTimeout(back); back = setTimeout(() => { busy = 0; tell(); }, 2400); };

    const mount = ([s, e, c, text, full], i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'blk is-new';
      el.textContent = text;
      el.dataset.n = full;
      el.dataset.s = String(s);
      el.dataset.e = String(e);
      el.style.setProperty('--c', c);
      el.style.setProperty('--i', String(i));
      track.insertBefore(el, nowEl);
      const b = { el, s, len: e - s, name: full, p: { x: s, v: 0 }, raf: 0 };
      blks.push(b);
      place(b, s);
      name(b);
      let grab = null, trail = [];
      const hourAt = (cx) => { const r = track.getBoundingClientRect(); return H0 + ((cx - r.left) / r.width) * SPAN; };
      el.addEventListener('animationend', () => el.classList.remove('is-new'));
      el.addEventListener('pointerdown', (ev) => {
        if (ev.button) return;
        cancelAnimationFrame(b.raf);   // caught in flight: carry on from where it is
        try { el.setPointerCapture(ev.pointerId); } catch (_) { /* gone */ }
        grab = { id: ev.pointerId, off: hourAt(ev.clientX) - b.p.x };
        trail = [{ t: ev.timeStamp, h: b.p.x }];
        el.classList.add('is-held');
        busy = 1; clearTimeout(back);
        if (out) out.textContent = label(b, nearestFree(b, b.p.x));
      });
      el.addEventListener('pointermove', (ev) => {
        if (!grab || ev.pointerId !== grab.id) return;
        const lo = H0, hi = H0 + SPAN - b.len;
        let x = hourAt(ev.clientX) - grab.off;
        if (x < lo) x = lo - band(lo - x, 2); else if (x > hi) x = hi + band(x - hi, 2);
        b.p.x = x;
        place(b, x);
        trail.push({ t: ev.timeStamp, h: x });
        if (trail.length > 5) trail.shift();
        if (out) out.textContent = label(b, nearestFree(b, x));
      });
      const drop = (ev) => {
        if (!grab || ev.pointerId !== grab.id) return;
        grab = null;
        el.classList.remove('is-held');
        const f = trail[0], z = trail[trail.length - 1];
        const v = trail.length < 2 || ev.timeStamp - z.t > 90 ? 0 : (z.h - f.h) / (Math.max(8, z.t - f.t) / 1000);
        b.s = nearestFree(b, b.p.x + project(v * 1000));
        b.p.v = v;
        el.dataset.s = String(b.s);
        el.dataset.e = String(b.s + b.len);
        name(b);
        if (out) out.textContent = label(b);
        settle(b);
        later();
      };
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      el.addEventListener('keydown', (ev) => {
        const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        for (let x = b.s + d * STEP; x >= H0 - 1e-6 && x + b.len <= H0 + SPAN + 1e-6; x += d * STEP) {
          if (isFree(b, x)) { b.s = x; break; }
        }
        name(b);
        busy = 1;
        if (out) out.textContent = label(b);
        settle(b);
        later();
      });
    };
    const load = (key) => {
      blks.forEach((b) => { cancelAnimationFrame(b.raf); b.el.remove(); });
      blks.length = 0;
      busy = 0;
      (DAYS[key] || DAYS.work).forEach(mount);
      tell();
    };
    $$('.blk', track).forEach((el) => el.remove());
    load('work');
    $$('.strip-set button').forEach((btn) => btn.addEventListener('click', () => {
      $$('.strip-set button').forEach((o) => o.setAttribute('aria-pressed', String(o === btn)));
      load(btn.dataset.set);
    }));
    const h = tell();
    setInterval(tell, 30000);
    // on a narrow screen the day is wider than the screen: open it around now
    if (panBox) requestAnimationFrame(() => { panBox.scrollLeft = ((h - H0) / SPAN) * panBox.scrollWidth - panBox.clientWidth / 2; });
  }

  /* 5. The timer on the cube counts, like the one in the app. */
  if (!calm.matches) {
    let secs = 36 * 60 + 12;
    setInterval(() => {
      if (document.hidden) return;
      secs += 1;
      const s = pad(Math.floor(secs / 60)) + ':' + pad(secs % 60);
      $$('[data-digits]').forEach((el) => { el.textContent = s; });
    }, 1000);
  }

  /* 6. Nine tabs closed: each app is struck off and its part drops into the face. */
  const nine = $('.nine');
  let nineStep = () => {};
  if (nine) {
    const was = $$('.was li', nine), parts = $$('.grid9 li', nine), count = $('.one-n', nine);
    // the parts are the same tiles as on the cube
    parts.forEach((li) => {
      const t = $('.f-front .t[data-tile="' + li.dataset.tile + '"]');
      if (!t) return;
      const copy = document.createElement('span');
      copy.className = t.className;
      copy.innerHTML = t.innerHTML;
      li.textContent = '';
      li.append(copy);
    });
    let shown = 0;
    const cols = $('.nine-cols', nine);
    const fly = (from, to, done) => {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const el = document.createElement('i');
      el.className = 'fly';
      el.style.left = a.left + 'px';
      el.style.top = a.top + a.height / 2 - 10 + 'px';
      document.body.append(el);
      const dx = b.left + b.width / 2 - a.left - 28, dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const go = el.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: 'translate(' + dx * 0.45 + 'px, ' + (dy * 0.45 - 46) + 'px) scale(1.25)', opacity: 1, offset: 0.5 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.55)', opacity: 0.85 },
      ], { duration: 560, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' });
      go.onfinish = () => { el.remove(); done(); };
    };
    const set = (k) => {
      const prev = shown;
      shown = k;
      was.forEach((li, i) => li.classList.toggle('gone', i < k));
      parts.forEach((li) => {
        const idx = Number(li.dataset.k), has = li.classList.contains('in');
        if (idx >= k) { li.classList.remove('in'); return; }
        if (has) return;
        if (pinned.matches && k - prev <= 2 && was[idx] && !li.dataset.flying) {
          li.dataset.flying = '1';
          fly(was[idx], li, () => { delete li.dataset.flying; if (idx < shown) li.classList.add('in'); });
        } else li.classList.add('in');
      });
      if (count) count.textContent = String(k);
      nine.classList.toggle('all', k >= 9);
    };
    // the screen holds still while you scroll on, and each step of the scroll closes one more app
    const pinned = matchMedia('(min-height: 560px) and (prefers-reduced-motion: no-preference)');
    const pin = $('.nine-pin', nine);
    let played = false;
    nineStep = () => {
      const r = nine.getBoundingClientRect();
      if (pinned.matches) {
        const p = clamp((barH() - r.top) / Math.max(1, r.height - pin.offsetHeight), 0, 1);
        const k = clamp(Math.floor(p * 10.4), 0, 9);
        return k === shown ? null : () => set(k);
      }
      if (calm.matches) { if (played) return null; played = true; return () => set(9); }
      // not held still (short screens): the apps close as the list and the grid pass through the screen
      const c = cols.getBoundingClientRect();
      const p = clamp((innerHeight * 0.82 - c.top) / (c.height * 0.8), 0, 1);
      const k = clamp(Math.floor(p * 9.6), 0, 9);
      return k === shown ? null : () => set(k);
    };
    set(pinned.matches || !calm.matches ? 0 : 9);
  }
  if ('IntersectionObserver' in window) {
    const awayWatch = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting)), { rootMargin: '80px 0px' });
    [nine, $('.start')].filter(Boolean).forEach((el) => awayWatch.observe(el));
  }

  /* 7. The day rail: the red mark moves through the day as you scroll. */
  const rail = $('.rail');
  const chapters = $$('.ch');
  const railItems = rail ? $$('li', rail) : [];
  const railNow = rail ? $('.rail-now', rail) : null;
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = (m) => pad(Math.floor(m / 60)) + ':' + pad(Math.floor(m % 60));
  const railStep = () => {
    if (!rail || !chapters.length || !rail.offsetParent) return null;
    const mid = innerHeight / 2;
    let i = 0, p = 0;
    chapters.forEach((ch, k) => {
      const r = ch.getBoundingClientRect();
      if (r.top <= mid) { i = k; p = Math.min(1, (mid - r.top) / r.height); }
    });
    const first = chapters[0].getBoundingClientRect(), last = chapters[chapters.length - 1].getBoundingClientRect();
    const step = railItems[0] ? railItems[0].offsetHeight : 58;
    const off = first.top > mid || last.bottom < mid;
    return () => {
      rail.classList.toggle('off', off);
      const ch = chapters[i];
      const ink = ch.dataset.ink || 'dark';
      if (rail.dataset.ink !== ink) rail.dataset.ink = ink;
      railItems.forEach((li, k) => li.classList.toggle('cur', k === i));
      const y = Math.min((railItems.length - 1) * step + step / 2 + step * 0.35, i * step + step / 2 + p * step);
      railNow.style.setProperty('--y', y.toFixed(1));
      const t = hhmm(mins(ch.dataset.time) + p * (mins(ch.dataset.end) - mins(ch.dataset.time)));
      if (railNow.textContent !== t) railNow.textContent = t;
    };
  };

  /* 8. A window lies back as it comes up the page, faces you in the middle, and tips away as it leaves. */
  const depths = $$('.depth').filter((d) => !d.closest('.panes'));
  const near = new Set();
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) near.add(e.target); else near.delete(e.target); }), { rootMargin: '300px 0px' });
    depths.forEach((d) => watch.observe(d));
    chapters.forEach((c) => watch.observe(c));
  } else { depths.forEach((d) => near.add(d)); chapters.forEach((c) => near.add(c)); }
  const tiltStep = () => {
    if (calm.matches || !depths.length) return null;
    const mid = innerHeight / 2, cx = innerWidth / 2;
    const jobs = [];
    depths.forEach((d) => {
      if (!near.has(d)) return;
      const r = d.getBoundingClientRect();
      const p = clamp((r.top + r.height / 2 - mid) / innerHeight, -1, 1);
      const side = r.left + r.width / 2 > cx + 40 ? -1 : r.left + r.width / 2 < cx - 40 ? 1 : 0;
      const ty = p * 8, tx = Math.abs(p) * side * 4;
      // a window facing you is drawn flat, so its text stays crisp; it only leans while it travels
      const flat = Math.abs(ty) < 0.9 && Math.abs(tx) < 0.9;
      jobs.push(() => { d.style.transform = flat ? 'none' : 'perspective(1500px) rotateX(' + ty.toFixed(2) + 'deg) rotateY(' + tx.toFixed(2) + 'deg)'; });
    });
    chapters.forEach((ch) => {
      if (!near.has(ch)) return;
      const r = ch.getBoundingClientRect();
      const big = ch.querySelector('.ch-big');
      if (big) { const v = (((r.top + r.height / 2 - mid) / innerHeight) * -70).toFixed(1); jobs.push(() => { big.style.transform = 'translateY(' + v + 'px)'; }); }
    });
    const pics = $('.phone-pics');
    if (pics) {
      const r = pics.getBoundingClientRect();
      if (r.bottom > -200 && r.top < innerHeight + 200) {
        const p = clamp((r.top + r.height / 2 - mid) / innerHeight, -1, 1);
        const back = pics.lastElementChild, front = pics.firstElementChild;
        jobs.push(() => { back.style.transform = 'translate3d(0,' + (p * -34).toFixed(1) + 'px,0)'; front.style.transform = 'translate3d(0,' + (p * 64).toFixed(1) + 'px,0)'; });
      }
    }
    return () => jobs.forEach((f) => f());
  };

  let queued = false;
  const onScroll = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; const w = [nineStep(), railStep(), tiltStep()]; w.forEach((f) => { if (f) f(); }); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* 9. Typing a plan: the words are typed, Enter is pressed, and the plan appears with its day, time and length. */
  const typer = $('[data-typer]');
  if (typer && !calm.matches && 'IntersectionObserver' in window) {
    const text = $('.typer-text', typer), card = $('.typer-card', typer), key = $('kbd', typer);
    const slots = ['.tc-name', '.tc-day', '.tc-time', '.tc-len'].map((s) => $(s, card));
    // each of these is read by the app exactly like this
    const lines = [
      ['Gym tomorrow 18:00 1h', 'Gym', 'Tomorrow', '18:00', '1h'],
      ['Call mom tomorrow at 5pm', 'Call mom', 'Tomorrow', '17:00', ''],
      ['Pay rent friday', 'Pay rent', 'Friday', '', ''],
    ];
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let on = false, busy = false, i = 0;
    const play = async () => {
      if (busy) return;
      busy = true;
      while (on) {
        const [src, ...vals] = lines[i++ % lines.length];
        card.classList.remove('is-on');
        await wait(380);
        text.textContent = '';
        await wait(420);
        for (const ch of src) { if (!on) break; text.textContent += ch; await wait(ch === ' ' ? 120 : 42 + Math.random() * 56); }
        if (!on) break;
        await wait(380);
        key.classList.add('is-down');
        await wait(170);
        key.classList.remove('is-down');
        slots.forEach((el, n) => { el.textContent = vals[n]; el.hidden = !vals[n]; });
        card.classList.add('is-on');
        await wait(2800);
      }
      busy = false;
    };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) play(); }, { threshold: 0.6 }).observe(typer);
  }

  /* 10. Arrivals: the parts of a section come in once, in reading order. */
  const arriving = $$('[data-rise], [data-settle], .ch [data-open]').filter((el) => { if (!el.closest('.panes')) return true; el.classList.add('is-in'); return false; });
  if ('IntersectionObserver' in window && !calm.matches) {
    const groups = new Map();
    arriving.forEach((el) => {
      if (!el.hasAttribute('data-rise')) return;
      const box = el.closest('.ch-copy, .news-head, .news-list, .phone-copy, .cta-in, .faq') || el.parentElement;
      const n = groups.get(box) || 0;
      el.style.setProperty('--i', String(Math.min(n, 5)));
      groups.set(box, n + 1);
    });
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      seen.unobserve(e.target);
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    arriving.forEach((el) => seen.observe(el));
  } else arriving.forEach((el) => el.classList.add('is-in'));

  /* The phone's top bar: a three-dot menu holds the links that the bar has no room for. */
  const menuBtn = $('.nav-menu'), sheet = $('.nav-sheet');
  if (menuBtn && sheet) {
    const shut = () => { sheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); const open = sheet.hidden; sheet.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); });
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); });
    document.addEventListener('click', (e) => { if (!sheet.hidden && !sheet.contains(e.target)) shut(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  }

  /* 10b. On a phone a Windows program cannot be installed: a bar offers to send the link to a computer. */
  const dock = $('#dock'), send = $('#dock-send');
  // on the paged home page it is a button on the last screen, next to the download, instead of a pill over every screen
  const flowHome = dock && document.documentElement.classList.contains('paged') && $('#get .actions');
  if (flowHome) { flowHome.prepend(dock); dock.classList.add('in-flow', 'is-on'); }
  else if (dock && 'IntersectionObserver' in window) {
    const here = new Set();
    const update = () => dock.classList.toggle('is-on', !here.size);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) here.add(e.target); else here.delete(e.target); });
      update();
    });
    [$('.hero .actions'), $('#get'), $('.foot')].filter(Boolean).forEach((el) => io.observe(el));
    here.add($('.hero .actions'));
    update();
  }
  if (send) {
    send.addEventListener('click', () => {
      const url = location.href.split('#')[0].replace(/index\.html$/, '');
      if (navigator.share) { navigator.share({ title: 'KRNL0', text: 'Your whole day, one canvas', url }).catch(() => {}); return; }
      const done = () => { send.textContent = 'Link copied'; setTimeout(() => { send.textContent = 'Send to my computer'; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => {});
    });
  }

  /* 11. Films play only while they are on screen, and not at all when motion is reduced. */
  const films = $$('video[data-autoplay]');
  if (films.length && 'IntersectionObserver' in window && !calm.matches) {
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { const p = e.target.play(); if (p && p.catch) p.catch(() => {}); } else e.target.pause();
    }), { threshold: 0.15 });
    films.forEach((v) => watch.observe(v));
  }

  /* 12. The version shown is the newest published release; the number in the page is the fallback.
         GitHub's answer is kept for an hour (GitHub allows 60 questions an hour per address, and offices share one). */
  const showVersion = (v) => { $$('[data-krnl-v]').forEach((e) => { e.textContent = v; }); };
  try {
    const kept = JSON.parse(sessionStorage.getItem('krnl-ver') || 'null');
    if (kept && Date.now() - kept.at < 36e5 && /^[0-9]+[.][0-9]+[.][0-9]+$/.test(kept.v)) showVersion(kept.v);
    else {
      fetch('https://api.github.com/repos/theMindDeveloper/krnl0/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
        .then((r) => (r.ok ? r.json() : null))
        .then((x) => {
          const v = x && typeof x.tag_name === 'string' ? x.tag_name.replace(/^v/, '') : '';
          if (!/^[0-9]+[.][0-9]+[.][0-9]+$/.test(v)) return;
          showVersion(v);
          try { sessionStorage.setItem('krnl-ver', JSON.stringify({ at: Date.now(), v })); } catch (_) { /* private mode */ }
        })
        .catch(() => {});
    }
  } catch (_) { /* offline or storage blocked: the fallback stays */ }
})();
