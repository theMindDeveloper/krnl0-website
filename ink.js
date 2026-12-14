// The bezel and stand stay in place. Only the inset panel refreshes.
(() => {
  const section = document.querySelector('.ink-modes');
  const choices = [...section.querySelectorAll('[data-look]')];
  const preview = section.querySelector('.print-device');
  const sample = section.querySelector('.print-studio');
  const panel = preview.querySelector('.paper-window');
  const charge = panel.querySelector('.paper-charge');
  const clear = panel.querySelector('.paper-clear');
  const dialog = section.querySelector('dialog');
  const detail = dialog.querySelector('img');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let screen = preview.querySelector('.paper-frame').cloneNode();
  screen.removeAttribute('class');
  panel.prepend(screen);

  let current = choices[0];
  let pending = null;
  let lastPulse = -Infinity;
  const label = button => button.firstChild.textContent;
  const frames = new Map([[current, screen]]);
  function frameFor(button) {
    if (!frames.has(button)) {
      const frame = new Image();
      frame.alt = '';
      frame.src = 'assets/trmnl/desk-' + button.dataset.look + '.webp';
      frames.set(button, frame);
    }
    return frames.get(button);
  }

  // Preload the other layouts only as the display approaches the viewport.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      choices.forEach(frameFor);
    }, { rootMargin: '300px' });
    observer.observe(preview);
  }

  function refresh(next, animate) {
    panel.getAnimations({subtree:true}).forEach(a => a.cancel());
    const previous = screen;
    previous.replaceWith(next);
    screen = next;
    // Rapid input goes straight to the last selection without repeated flashes.
    if (!animate || calm.matches || document.documentElement.classList.contains('still')
        || performance.now() - lastPulse < 600) return;

    lastPulse = performance.now();
    const timing = {duration:250, easing:'linear'};
    const ghost = previous.cloneNode();
    charge.before(ghost);
    const oldInk = ghost.animate([
      {opacity:1}, {opacity:1, offset:.46}, {opacity:0, offset:.48}, {opacity:0}
    ], timing);
    oldInk.onfinish = oldInk.oncancel = () => ghost.remove();
    // A negative of the old ink, a pale clearing pass, then the new print.
    charge.animate([
      {opacity:0}, {opacity:.85, offset:.08}, {opacity:.85, offset:.34},
      {opacity:0, offset:.48}, {opacity:0}
    ], timing);
    clear.animate([
      {opacity:0}, {opacity:0, offset:.34}, {opacity:1, offset:.46},
      {opacity:1, offset:.58}, {opacity:.18, offset:.82}, {opacity:0}
    ], timing);
  }

  async function select(button, animate) {
    pending = button;
    if (button === current) return;
    const next = frameFor(button);
    try {
      await next.decode();
    } catch {
      frames.delete(button);
      if (pending === button) section.querySelector('[aria-live]').textContent = 'Could not load this layout. Select it to try again.';
      return;
    }
    if (pending !== button || current === button) return;
    current = button;
    choices.forEach(el => el.setAttribute('aria-pressed', String(el === current)));
    section.dataset.look = sample.dataset.layout = current.dataset.look;
    sample.querySelector('.print-name span').textContent = label(current);
    section.querySelector('[aria-live]').textContent = current.dataset.note;
    refresh(next, animate);
  }
  choices.forEach((button, i) => {
    button.addEventListener('click', e => select(button, e.detail > 0));
    button.addEventListener('keydown', e => {
      if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const direction = ['ArrowUp','ArrowLeft'].includes(e.key) ? -1 : 1;
      const next = choices[(i + direction + choices.length) % choices.length];
      next.focus();
      select(next, false);
    });
  });
  preview.addEventListener('click', () => {
    detail.src = 'assets/trmnl/look-' + current.dataset.look + '.webp';
    detail.alt = label(current) + ' on an e-ink screen';
    dialog.showModal();
    detail.parentElement.scrollLeft = 0;
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('button')) dialog.close();
  });
})();
