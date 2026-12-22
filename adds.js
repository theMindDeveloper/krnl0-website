// What does the server add? One point is open at a time and its device stands on the disc.
// Without scripts every text is open and the first device shows.
(() => {
  const root = document.querySelector('.adds');
  if (!root) return;
  const items = [...root.querySelectorAll('li')];
  const views = [...root.querySelectorAll('.adds-view')];
  const stage = root.querySelector('.adds-stage');
  const buttons = items.map(item => item.querySelector('button'));

  function show(index) {
    items.forEach((item, i) => {
      item.classList.toggle('on', i === index);
      buttons[i].setAttribute('aria-expanded', String(i === index));
      views[i].classList.toggle('on', i === index);
    });
    root.style.setProperty('--dot', getComputedStyle(items[index]).getPropertyValue('--own'));
    play();
  }
  function play() {
    stage.classList.remove('go', 'wait');
    void stage.offsetWidth;
    stage.classList.add('go');
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (!items[i].classList.contains('on')) show(i);
  }));

  stage.classList.add('wait');
  const seen = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    seen.disconnect();
    if (stage.classList.contains('wait')) play();
  }, {threshold: .3});
  seen.observe(stage);
})();
