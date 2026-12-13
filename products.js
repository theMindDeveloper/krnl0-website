(() => {
  const views = document.querySelector('.dv-looks');
  if (views) {
    const captions = [
      'Today’s agenda, your next task and four habits.',
      'Two clock faces show your morning and afternoon.',
      'A full screen for today’s calendar.',
      'Seven days side by side, from Monday to Sunday.',
      'The day clock, upcoming plans and habits together.'
    ];
    const buttons = [...views.querySelectorAll('button')];
    const current = () => buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true');
    const cycle = offset => buttons[(current()+offset+buttons.length)%buttons.length].click();
    document.querySelector('.view-prev').onclick = () => cycle(-1);
    document.querySelector('.view-next').onclick = () => cycle(1);
    new MutationObserver(() => {
      document.querySelector('.view-description').textContent = captions[current()];
    }).observe(views, {subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    views.addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      cycle(e.key === 'ArrowRight' ? 1 : -1);
      buttons[current()].focus();
    });
  }

  const sleeve = document.querySelector('.sleeve');
  if (sleeve) {
    const chooser = document.querySelector('.os-pick');
    const update = () => {
      const current = chooser.querySelector('[aria-pressed=true]');
      if (!current) return;
      sleeve.dataset.system = current.dataset.os;
      document.querySelector('#disk-os').textContent = current.textContent;
    };
    new MutationObserver(update).observe(chooser, {subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    update();
  }

  const steps = document.querySelector('.steps-sheet .steps');
  if (!steps) return;
  const items = [...steps.children];
  const nav = document.createElement('div');
  nav.className = 'step-nav';
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label','Setup steps');
  const controls = document.createElement('div');
  controls.className = 'guide-controls';
  controls.innerHTML = '<button type="button">Previous</button><button type="button">Next step</button>';
  const [back,next] = controls.children;
  const buttons = items.map((item,i)=>{
    const button = document.createElement('button');
    item.id ||= 'step-'+(i+1);
    button.type = 'button';
    button.setAttribute('aria-controls',item.id);
    button.innerHTML = '<span>'+(i+1)+'</span>';
    button.append(item.querySelector('h3').textContent);
    button.addEventListener('click',()=>select(i,true));
    nav.append(button);
    return button;
  });
  steps.before(nav);
  steps.after(controls);
  let at = 0;
  const select = (i,jump) => {
    at = i;
    items.forEach((item,index)=>{
      item.hidden = index !== i;
      buttons[index].setAttribute('aria-pressed',String(index === i));
    });
    back.disabled = i === 0;
    next.disabled = i === items.length-1;
    next.textContent = next.disabled ? 'Final step' : 'Next step';
    if (jump) {
      history.replaceState(null,'','#'+items[i].id);
      buttons[i].focus({preventScroll:true});
      nav.scrollIntoView({block:'start'});
    }
  };
  back.onclick = () => select(at-1,true);
  next.onclick = () => select(at+1,true);
  const fromHash = () => {
    const id = location.hash.slice(1);
    const i = items.findIndex(item => item.id === id);
    if(i>=0) select(i,true);
    else if (steps.closest('section').id === id) select(0,false);
  };
  select(0,false);
  fromHash();
  addEventListener('hashchange',fromHash);
})();
