// KRNL0 home (Paper): header state, reveal on scroll, the draggable day strip,
// the hour rail, the struck-through app list, the download button per computer
// and the latest version number.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: a hairline once the page has moved.
  const bar = $('.hd');
  if (bar) {
    const onScroll = () => bar.classList.toggle('is-scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Reveal blocks as they come into view.
  const reveal = $$('[data-in]');
  if (still || !('IntersectionObserver' in window)) reveal.forEach((e) => e.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveal.forEach((e) => io.observe(e));
  }

  // The nine apps get struck through once the list is on screen.
  const was = $('#was');
  if (was) {
    if (still || !('IntersectionObserver' in window)) { was.classList.add('is-on'); $$('#ng span').forEach((t) => t.classList.add('on')); const n = $('#ng-n'); if (n) n.textContent = '9'; }
    else {
      const io = new IntersectionObserver(([en]) => {
        if (en.isIntersecting) {
          $$('li', was).forEach((li, i) => { li.querySelector('s').style.transitionDelay = `${i * 90}ms`; });
          was.classList.add('is-on'); io.disconnect();
          const tiles = $$('#ng span'), n = $('#ng-n');
          tiles.forEach((t, i) => setTimeout(() => { t.classList.add('on'); if (n) n.textContent = String(i + 1); }, 300 + i * 160));
        }
      }, { threshold: 0.4 });
      io.observe(was);
    }
  }

  // The Today strip: four kinds of day, plans you can drag, and what is on right now.
  const track = $('#strip-track'), out = $('#strip-out');
  if (track) {
    const START = 7, SPAN = 15, NOW = 14 + 38 / 60;
    const L = '#c9f158', P = '#a78bfa', C = '#22d3ee', R = '#ee8466', W = '#f3f0e6';
    const DAYS = {
      work: [['Run', 7, 7.75, L], ['Report', 9.5, 11, P], ['Call', 11.25, 12, C], ['Lunch', 12.5, 13.5, W], ['Review the proposal', 14, 15, R, 'Proposal'], ['Mail', 15.5, 16.25, C], ['Gym', 18, 19, L], ['Read', 20.75, 21.5, P]],
      student: [['Run', 7, 7.5, L], ['Lecture', 9, 10.5, P], ['Library', 11, 12.5, C], ['Lunch', 12.5, 13.25, W], ['Seminar', 14, 15.5, R], ['Study math', 16, 17.5, P], ['Dinner', 18.5, 19.25, W], ['Flashcards', 20.5, 21, L, 'Cards']],
      shifts: [['Commute', 7, 7.5, W], ['Early shift', 7.5, 15, C], ['Nap', 15.5, 16.25, P], ['Gym', 17, 18, L], ['Groceries', 18.5, 19, R, 'Shop'], ['Dinner', 19.5, 20.25, W], ['Read', 21, 21.5, P]],
      home: [['Breakfast', 8, 8.5, W, 'Eat'], ['Laundry', 9.5, 10.25, C], ['Clean the kitchen', 10.5, 11.25, R, 'Kitchen'], ['Call mum', 12, 12.5, P, 'Mum'], ['Garden', 14, 15.5, L], ['Cook', 18, 19, R], ['Film night', 20, 21.5, P]],
    };
    const hhmm = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
    const nowLine = $('.strip-now', track);
    let idle = 0;
    const status = () => {
      const bs = $$('.blk', track).map((b) => [b.dataset.n, +b.dataset.s, +b.dataset.e]).sort((a, b) => a[1] - b[1]);
      const on = bs.find(([, s, e]) => s <= NOW && NOW < e), next = bs.find(([, s]) => s > NOW);
      if (out) out.textContent = on ? `${on[0]} until ${hhmm(on[2])}` : next ? `Next: ${next[0]} at ${hhmm(next[1])}` : 'Day done';
    };
    const say = (t) => { if (out) out.textContent = t; clearTimeout(idle); idle = setTimeout(status, 2600); };
    const set = (b, s) => {
      const len = +b.dataset.e - +b.dataset.s;
      s = Math.max(START, Math.min(START + SPAN - len, Math.round(s * 4) / 4));
      b.dataset.s = s; b.dataset.e = s + len; b.style.setProperty('--s', s); b.style.setProperty('--e', s + len);
    };
    const tell = (b) => say(`${b.dataset.n}, ${hhmm(+b.dataset.s)} to ${hhmm(+b.dataset.e)}`);
    const wire = (b) => {
      let x0 = 0, s0 = 0, moved = false;
      b.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; x0 = e.clientX; s0 = +b.dataset.s; moved = false; b.setPointerCapture(e.pointerId); b.classList.add('is-drag'); tell(b); });
      b.addEventListener('pointermove', (e) => { if (!b.hasPointerCapture(e.pointerId)) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 4) return; moved = true; set(b, s0 + (dx / track.clientWidth) * SPAN); tell(b); });
      const end = (e) => { if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); b.classList.remove('is-drag'); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      b.addEventListener('keydown', (e) => { const st = e.shiftKey ? 1 : 0.25; if (e.key === 'ArrowLeft') { set(b, +b.dataset.s - st); tell(b); e.preventDefault(); } if (e.key === 'ArrowRight') { set(b, +b.dataset.s + st); tell(b); e.preventDefault(); } });
    };
    const build = (key) => {
      $$('.blk', track).forEach((b) => b.remove());
      DAYS[key].forEach(([n, s, e, c, short]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'blk'; b.dataset.n = n; b.dataset.s = s; b.dataset.e = e;
        b.style.cssText = `--s:${s};--e:${e};--c:${c}`; b.textContent = short || n;
        b.setAttribute('aria-label', `${n}, ${hhmm(s)}. Use the arrow keys to move it.`);
        if (e <= NOW) b.classList.add('is-done');
        track.insertBefore(b, nowLine); wire(b);
      });
      status();
    };
    $$('.tchips button').forEach((c) => c.addEventListener('click', () => {
      $$('.tchips button').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); build(c.dataset.set);
    }));
    build('work');
    const sc = $('.strip-scroll');
    if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth * (NOW - START)) / SPAN - sc.clientWidth / 2;
  }

  // The nine-part face: the timer tile counts down while you look at it.
  const ft = $('#face-t'), tile = $('.tl-timer');
  if (ft && !still && 'IntersectionObserver' in window) {
    let left = 25 * 60, t = 0;
    new IntersectionObserver(([en]) => {
      clearInterval(t); tile.classList.toggle('is-on', en.isIntersecting);
      if (en.isIntersecting) t = setInterval(() => { left = left > 0 ? left - 1 : 25 * 60; ft.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; }, 1000);
    }).observe(ft);
  }

  // The layout card keeps swapping two windows while it is on screen.
  const swap = $('.swap');
  if (swap && !still && 'IntersectionObserver' in window) {
    let t = 0;
    new IntersectionObserver(([en]) => {
      clearInterval(t);
      if (en.isIntersecting) t = setInterval(() => swap.classList.toggle('is-b'), 2200);
    }).observe(swap);
  }

  // The accent card: pick a colour and the card takes it.
  const acc = $('.acc-card');
  if (acc) $$('.acc-row button', acc).forEach((b) => b.addEventListener('click', () => {
    $$('.acc-row button', acc).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const v = getComputedStyle(b).getPropertyValue('--c').trim();
    acc.style.setProperty('--acc', v); const o = $('#acc-out'); if (o) o.textContent = v;
  }));

  // The hour rail follows the section in view.
  const links = $$('.rail a');
  if (links.length && 'IntersectionObserver' in window) {
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const mark = (id) => links.forEach((a) => a.setAttribute('aria-current', String(byId.get(id) === a)));
    const io = new IntersectionObserver((list) => {
      const hit = list.filter((en) => en.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) mark(hit.target.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    mark(links[0].getAttribute('href').slice(1));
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
