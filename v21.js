// 0.21 home: the hero (live clock face, layered parallax), the picture switches, the tools, the version.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // The clock and the calendar in the hero show the real time and today's date, drawn onto their faces.
  const faces = new ResizeObserver((entries) => {
    for (const e of entries) { e.target.style.setProperty('--size', e.contentRect.width / 840); e.target.classList.add('ready'); }
  });
  $$('.timepiece,.date').forEach((el) => faces.observe(el));
  const tick = () => {
    const now = new Date(), m = now.getMinutes() + now.getSeconds() / 60;
    const set = (id, deg) => { const el = document.getElementById(id); if (el) el.setAttribute('transform', 'rotate(' + deg + ')'); };
    set('hour', now.getHours() * 30 + m / 2); set('minute', m * 6); set('second', now.getSeconds() * 6);
    const d = document.getElementById('today'); if (d) d.textContent = now.getDate();
  };
  let clock = 0;
  const clockRun = () => { clearInterval(clock); tick(); if (!document.hidden) clock = setInterval(tick, still.matches ? 60000 : 1000); const s = document.getElementById('second'); if (s) s.style.display = still.matches ? 'none' : ''; };
  clockRun(); document.addEventListener('visibilitychange', clockRun);

  // Picture switches: a row of buttons shows one picture of its group at a time, with one line about it.
  $$('.seg').forEach((seg) => {
    const box = seg.closest('section'), buttons = $$('button[data-shot]', seg), shots = $$('.shots [data-shot]', box), line = $('[data-line]', box);
    const pick = (b) => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      shots.forEach(s => {
        const selected=s.dataset.shot===b.dataset.shot;
        s.classList.toggle('on',selected);
        s.setAttribute('aria-hidden',String(!selected));
      });
      if (line && b.dataset.text) line.textContent = b.dataset.text;
      // a picture comes in when it is first needed
      shots.forEach((s) => { const img = s.tagName === 'IMG' ? s : $('img', s); if (s.dataset.shot === b.dataset.shot && img) img.loading = 'eager'; });
    };
    if (buttons.length) pick(buttons[0]);
    buttons.forEach((b, i) => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const n = buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length];
        n.focus(); pick(n);
      });
    });
  });

  // The tool index stays in place. Swap only the selected app view.
  const lab = $('#tools');
  if (lab) {
    const keys = $$('.tool-key',lab), shots = $$('.still-life img',lab);
    const title = $('#tool-title'), copy = $('#tool-copy'), bars = $('.view-list',lab);
    let active = -1;
    const chapters = shots.filter(s=>s.dataset.chapter);
    const NAMES = chapters.map(s=>s.dataset.chapter[0].toUpperCase()+s.dataset.chapter.slice(1));
    function present(image,text){
      image.loading='eager';
      if (image.hidden) { image.classList.remove('shot-in'); void image.offsetWidth; image.classList.add('shot-in'); }
      shots.forEach(s=>s.hidden=s!==image);
      copy.textContent=text;
    }
    // Every tool's picture is fetched and decoded before it is asked for, once the section is near,
    // so a tap shows it at once instead of waiting a second or two for the download.
    const warm = () => shots.forEach(s=>{ s.loading='eager'; if (s.decode) s.decode().catch(()=>{}); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e],io)=>{ if (e.isIntersecting) { warm(); io.disconnect(); } },{rootMargin:'1600px 0px'}).observe(lab);
    else warm();
    const questions = [
      'How much focus time did you log each day?',
      'Which hours do you use most for focused work?',
      'Which tasks took up your week? Follow the time back to individual sessions.',
      'Where did your estimates fall short? Compare planned and actual time by task.',
      'Which habits are sticking? Check your streaks and recent activity.'
    ];
    const markChapter = n => [...bars.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===n)));
    NAMES.forEach((name,n)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=name;
      b.addEventListener('click',()=>{
        markChapter(n);
        present(chapters[n],questions[n]);
      });
      bars.append(b);
    });
    function choose(i,dir,focusKey){
      const next=(i+keys.length)%keys.length;
      const k=keys[next],kind=k.dataset.kind;
      if(focusKey) k.focus({preventScroll:true});
      if(active===next) return;
      active=next;
      keys.forEach(x=>x.setAttribute('aria-pressed',String(x===k)));
      lab.dataset.art = kind;
      const analytics=kind==='analytics' && chapters.length>1;   // one Analytics picture now: the Time chapter, no switcher
      title.textContent=k.dataset.title;
      bars.hidden=!analytics;
      markChapter(0);
      present(analytics?chapters[0]:shots.find(s=>s.dataset.kind===kind),analytics?questions[0]:k.dataset.copy);
    }
    keys.forEach((k, i) => {
      k.addEventListener('click', () => choose(i));
      k.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        choose(e.key === 'Home' ? 0 : e.key === 'End' ? keys.length - 1 : i + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowLeft' || e.key === 'Home' ? -1 : 1, true);
      });
    });
    $('.prev', lab).addEventListener('click', () => choose(active - 1, -1));
    $('.next', lab).addEventListener('click', () => choose(active + 1, 1));
    // links to a tool (the hero's objects, the One canvas windows) open it here
    const byHash = (hash) => keys.findIndex((k) => '#' + k.dataset.anchor === hash);
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const i = byHash(a.getAttribute('href'));
      if (i < 0) return;
      e.preventDefault();
      choose(i);
      if (!lab.contains(a)) lab.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    });
    const first = byHash(location.hash);
    choose(first >= 0 ? first : 0);
    if (first >= 0) lab.scrollIntoView();
    window.krnlTool = (anchor) => {
      const n = byHash('#' + anchor);
      if (n < 0) return;
      choose(n);
      lab.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    };
  }

  // The hero is a room of objects at three depths. Scrolling moves the camera forward through it: each object travels
  // away from the middle of the screen and grows, the near ones fast (they pass you), the far ones barely; the words
  // drift back and fade. The pointer leans the room, near objects most.
  const hero = $('.overture'), statement = hero && $('.statement', hero), objects = hero ? $$('.object[data-depth]', hero) : [];
  const floats = $$('main > section:not(.overture) .float[data-depth]');
  let px = 0, py = 0, queued = false, aim = [];
  const measure = () => {
    if (!hero) return;
    const r = hero.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + scrollY + r.height / 2;
    aim = objects.map((el) => {
      const o = el.getBoundingClientRect(), x = o.left + o.width / 2 - cx, y = o.top + scrollY + o.height / 2 - cy;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len };
    });
  };
  const frame = () => {
    queued = false;
    if (still.matches || document.documentElement.classList.contains("still")) return;
    const y = scrollY, h = innerHeight;
    if (hero && y < hero.offsetHeight + h) {
      const p = Math.min(1, y / Math.max(1, hero.offsetHeight));
      objects.forEach((el, i) => {
        const d = Number(el.dataset.depth), a = aim[i] || { x: 0, y: 0 };
        const push = p * d * 95;                               // away from the middle, faster for near objects
        const lift = el.classList.contains('far') ? y * (0.55 - d) * .2 : -y * (d - 0.35) * .17;
        el.style.translate = (a.x * push + px * d * 15).toFixed(1) + 'px ' + (a.y * push + lift + py * d * 12).toFixed(1) + 'px';
        el.style.scale = (1 + p * d * 0.12).toFixed(3);
        el.style.rotate = ((el.classList.contains('far') ? -1 : 1) * y * 0.018 * d).toFixed(2) + 'deg';
      });
      if (statement) {
        statement.style.translate = (px * -6).toFixed(1) + 'px ' + (y * 0.22).toFixed(1) + 'px';
        statement.style.scale = (1 - p * 0.08).toFixed(3);
        statement.style.opacity = String(Math.max(0, 1 - Math.max(0, y - h * 0.18) / (h * 0.42)).toFixed(3));
      }
    }
    floats.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200) return;
      el.style.translate = '0 ' + ((r.top + r.height / 2 - h / 2) * Number(el.dataset.depth) * -0.25).toFixed(1) + 'px';
    });
  };
  measure();
  addEventListener('resize', () => { objects.forEach((el) => { el.style.translate = ''; el.style.scale = ''; }); measure(); });
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  if (hero && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; ask(); });
    hero.addEventListener('pointerleave', () => { px = py = 0; ask(); });
  }
  ask();

  // The coach's wires carry the data in once, when the panel comes into view.
  const stage = $('.ch-stage');
  if (stage && 'IntersectionObserver' in window) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { stage.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.35 }).observe(stage);

  // The bar gets its line once the page has moved; the latest version number, kept for an hour.
  const bar = $('.hd');
  if (bar) addEventListener('scroll', () => bar.classList.toggle('is-scrolled', scrollY > 8), { passive: true });
  const show = (v) => $$('[data-krnl-v]').forEach((e) => { e.textContent = v; });
  try {
    const kept = JSON.parse(sessionStorage.getItem('krnl-ver') || 'null');
    if (kept && Date.now() - kept.at < 3600e3) show(kept.v);
    else fetch('https://api.github.com/repos/theMindDeveloper/krnl0/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { const v = j && typeof j.tag_name === 'string' ? j.tag_name.replace(/^v/, '') : ''; if (/^\d+\.\d+\.\d+$/.test(v)) { show(v); sessionStorage.setItem('krnl-ver', JSON.stringify({ at: Date.now(), v })); } })
      .catch(() => {});
  } catch (_) { /* storage blocked: keep the number in the page */ }
})();
