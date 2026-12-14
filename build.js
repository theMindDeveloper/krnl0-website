// Nine tools, one canvas: scroll builds the app. Each window waits around the empty board, tilted, and drops into its
// place in turn; the names light up as they land. When all five are down the section holds still and the same
// task is outlined in four windows. Only transforms move, so phones keep up.
(() => {
  const bld = document.getElementById('bld');
  if (!bld) return;
  const pin = bld.querySelector('.bld-pin'), stage = bld.querySelector('.bld-stage'), board = bld.querySelector('.bld-board');
  const wins = [...board.querySelectorAll('.bld-w')], slots = [...board.querySelectorAll('.bld-slot')];
  const names = [...bld.querySelectorAll('.bld-names li')];
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 560px)');
  const BW = 1600, BH = 976;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (v) => 1 - Math.pow(1 - v, 3);
  const num = (el, k) => parseFloat(el.style.getPropertyValue(k));
  // where each window waits: pushed out from the middle of the board, lifted, turned a little
  const LOOSE = [
    { dx: -0.04, dy: -0.04, r: -7 }, { dx: -0.01, dy: -0.06, r: 4 }, { dx: 0.02, dy: -0.05, r: -4 },
    { dx: 0.04, dy: -0.03, r: 7 }, { dx: 0, dy: 0.03, r: -2.5 },
  ];
  const parts = wins.map((el, i) => ({ el, i, x: num(el, '--x'), y: num(el, '--y'), w: num(el, '--w'), h: num(el, '--h'), down: null, ...LOOSE[i] }));
  let U = 0.6, spread = 0.3, run = 1, done = null, queued = false, lastP = -1;

  const size = () => {
    const r = stage.getBoundingClientRect();
    U = Math.max(0.12, Math.min(r.width / BW, r.height / BH));
    board.style.setProperty('--u', U.toFixed(4));
    spread = Math.max(0.06, Math.min(0.3, (r.width - BW * U) / (BW * U) + 0.06));   // narrow screens keep the pieces on screen
    run = parseFloat(getComputedStyle(bld).getPropertyValue('--run')) / 100 * innerHeight || innerHeight;
    lastP = -1;
  };
  const progress = () => {
    if (still.matches) return 1;
    const bar = parseFloat(getComputedStyle(pin).top) || 0;
    return clamp((bar - bld.getBoundingClientRect().top) / run);
  };
  const frame = () => {
    queued = false;
    const p = progress();
    if (p === lastP) return;
    lastP = p;
    let landed = 0;
    parts.forEach((w) => {
      const a = 0.06 + w.i * 0.15, t = ease(clamp((p - a) / 0.3)), k = 1 - t;
      const cx = (w.x + w.w / 2) / BW - 0.5, cy = (w.y + w.h / 2) / BH - 0.5;
      const tx = (cx * spread + w.dx * spread / 0.3) * BW * U * k, ty = (cy * 0.12 + w.dy) * BH * U * k;
      w.el.style.transform = k > 0.001 ? `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${(w.r * k).toFixed(2)}deg) scale(${(1 - 0.16 * k).toFixed(3)})` : 'none';
      const down = t >= 0.999;
      if (down !== w.down) {
        w.el.classList.toggle('is-down', down);
        if (down && w.down === false) { w.el.classList.remove('ping'); void w.el.offsetWidth; w.el.classList.add('ping'); }
        w.down = down;
        slots[w.i] && (slots[w.i].style.borderColor = down ? 'transparent' : '');
      }
      if (down) landed++;
    });
    names.forEach((n, i) => n.classList.toggle('on', i < landed));
    const whole = landed === parts.length && p >= 0.999;
    if (whole !== done) { bld.classList.toggle('is-done', whole); done = whole; }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  size(); frame();
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { size(); ask(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { size(); ask(); }).observe(stage);
  still.addEventListener('change', () => { size(); ask(); });
})();
