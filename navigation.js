(() => {
  const menu = document.querySelector('.hd .menu');
  if (!menu) return;
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
})();

// A narrow plotting surface leaves the rest of each hero pure black.
(() => {
  const motifs = [
    ['.overture', 'day', '#cafa58'],
    ['.sk-hero', 'binary', '#cafa58'],
    ['.vital', 'pulse', '#ff775c'],
    ['.sync', 'sync', '#a8bbff'],
    ['.ink-first', 'ink', '#bf9afa'],
    ['.hero-ink .hero-panel', 'download', '#cafa58']
  ];
  const match = motifs.find(([selector]) => document.querySelector(selector));
  if (!match) return;
  const [selector, kind, color] = match;
  const hero = document.querySelector(selector);
  hero.classList.add('signal-hero');
  const strip = document.createElement('div');
  strip.className = 'signal-strip';
  strip.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  strip.append(canvas);
  hero.prepend(strip);

  let width, height, elapsed = 0, last = 0, frame;
  const tau = 2 * Math.PI;
  function heartbeat(x) {
    const peak = (center, spread) => Math.exp(-(((x-center)/spread)**2));
    return .025*Math.sin(tau*x) - .11*peak(.16,.032) + .17*peak(.265,.015)
      - .91*peak(.303,.014) + .48*peak(.339,.02) - .23*peak(.57,.061);
  }

  function draw() {
    ctx.clearRect(0,0,width,height);
    const mid = height/2, t = elapsed;
    const period = Math.min(490, Math.max(265, width*.31));
    ctx.fillStyle = ctx.strokeStyle = color;
    if (kind === 'pulse') {
      ctx.beginPath();
      for (let x=0; x<=width; x++) {
        const y = mid + mid*heartbeat((x/period+t*.23)%1);
        ctx.lineTo(x,y);
        if (x%12 === 0) ctx.fillRect(x,y-1,2,2);
      }
      ctx.lineWidth = 1.4;
      ctx.stroke();
      return;
    }
    if (kind === 'binary') {
      // Ones and zeros ride a slow wave from right to left: the skill page's own line.
      const step = 13, drift = (t*38)%step;
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let lane=-1; lane<=1; lane++) {
        for (let x=-drift, i=0; x<=width+step; x+=step, i++) {
          const n = Math.floor((x+t*38)/step), phase = (x/period)*3.2;
          const y = mid + mid*(.42*Math.sin(phase+t*.18) + .12*Math.cos(phase*1.9-t*.11)) + lane*13;
          const bit = ((n*2654435761+lane*97)>>>0)%7 < 3 ? '1' : '0';
          ctx.globalAlpha = (lane ? .32 : .9) * Math.min(1, x/120, (width-x)/120);
          if (ctx.globalAlpha > 0) ctx.fillText(bit, x, y);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (kind === 'sync') {
      // Branches share the same bends, with opposing directions of travel.
      for (let lane=-1; lane<=1; lane++) {
        const trace = x => mid + lane*(14 + Math.min(mid*.59,Math.max(0,Math.abs(x-width*.69)-width*.23)));
        ctx.globalAlpha=.46;
        ctx.beginPath();
        for (let x=0;x<=width;x+=2) ctx.lineTo(x,trace(x));
        ctx.stroke();
        const offset = (t*42*(lane?1:-1)+lane*108)%320;
        for (let x=offset-320;x<=width+12;x+=320) {
          ctx.globalAlpha=1;
          ctx.fillRect(x-3,trace(x)-3,6,6);
        }
      }
      ctx.globalAlpha=1;
      return;
    }
    // Sample a family of curves. The gaps between marks stay fixed as the phase changes.
    const spacing = kind==='ink' ? 8 : 6;
    for (let x=0; x<width; x+=spacing) {
      const phase = x/period*3.8;
      const wave = Math.sin(phase+t*.31)*.46 + Math.cos(phase*1.72-t*.19)*.18;
      if (kind==='download') {
        const y = (t*.09 + .24*Math.sin(phase)+1)%1;
        ctx.globalAlpha = Math.sin(Math.PI*y)**3;
        ctx.fillRect(x,y*height,1.5,4 + 9*Math.sin(phase*2)**2);
      } else if (kind==='ink') {
        for(let j=-6;j<=6;j++){
          const size = 1 + 2.4*Math.cos(phase*1.6+j*.29+t*.46)**2;
          ctx.globalAlpha = .8*(1-Math.abs(j)/7);
          ctx.fillRect(x, mid + spacing*(j+Math.round(wave*mid*.8/spacing)),size,size);
        }
      } else {
        for (let j=-2;j<=2;j++) {
          const y = mid*(1+wave+j*.16*Math.cos(phase*.8-t*.27));
          ctx.globalAlpha = j ? .46 : .95;
          ctx.fillRect(x,y, j?1.5:2, j?1.5:(x%60?3:12));
        }
      }
    }
    ctx.globalAlpha=1;
  }
  function resize(){
    width = strip.clientWidth;
    height = strip.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width*scale;
    canvas.height = height*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    draw();
  }
  function tick(now){
    if (now-last >= 1000/30-1) {
      elapsed += last ? Math.min(80,now-last)/1000 : 0;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    last = 0;
    if (!paused && !pref.matches && !document.hidden && !hero.classList.contains('offstage'))
      frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(strip);
  document.addEventListener('visibilitychange',schedule);

  const control=document.createElement('button');
  control.type='button';
  control.className='signal-switch';
  const pref=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false;
  try { localStorage.removeItem('krnl0-motion'); }catch{}
  function update(){
    document.documentElement.classList.toggle('still',paused);
    control.title=paused?'Play background animation':'Pause background animation';
    control.setAttribute('aria-label',control.title);
    schedule();
    control.textContent=paused?'▶':'Ⅱ';
  }
  pref.addEventListener('change',schedule);
  resize();
  update();
  control.addEventListener('click',()=>{
    paused=!paused; update();
    try { localStorage.setItem('krnl0-motion',paused?'paused':'playing'); }catch{}
  });
  if('IntersectionObserver' in window){
    const visibility=new IntersectionObserver(entries=>{
      for(const entry of entries) entry.target.classList.toggle('offstage',!entry.isIntersecting);
      schedule();
    });
    visibility.observe(hero);

  }
  const nav=document.querySelector('.full-nav');
  const lab=document.querySelector('#tools');
  if(nav && lab && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      nav.querySelectorAll('a')[1].classList.toggle('reading-tools',entry.isIntersecting);
    },{rootMargin:'-30% 0px -30%'}).observe(lab);
  }
})();


// The pixel KRNL0 at the foot of every page builds itself one tile at a time, left to right, when it comes into view.
(() => {
  const mark = document.querySelector('.pixel-brand svg');
  if (!mark || !('IntersectionObserver' in window)) return;
  mark.querySelectorAll('g').forEach((g) => {
    const gx = parseFloat((g.getAttribute('transform') || '').replace(/[^\d.]+/, '')) || 0;
    g.querySelectorAll('rect').forEach((r) => r.style.setProperty('--d', ((gx + +r.getAttribute('x')) * 22 + +r.getAttribute('y') * 14) + 'ms'));
  });
  mark.classList.add('tile-wait');
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { mark.classList.remove('tile-wait'); mark.classList.add('tile-in'); io.disconnect(); } }, { threshold: 0.4 }).observe(mark);
})();


// Hero tile drawings (the E-ink page's sun) build outward from their centre, one tile at a time.
(() => {
  document.querySelectorAll('svg.pixel-day').forEach((svg) => {
    const rects = [...svg.querySelectorAll('rect')];
    if (!rects.length) return;
    const xs = rects.map((r) => +r.getAttribute('x')), ys = rects.map((r) => +r.getAttribute('y'));
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    rects.forEach((r, i) => r.style.setProperty('--d', Math.round(Math.hypot(xs[i] - cx, ys[i] - cy) / 20 * 55) + 'ms'));
    svg.classList.add('tile-in');
  });
})();
