// Preview the real four-tone templates at full resolution, including on phones.
(() => {
  const section = document.querySelector('.ink-modes');
  const choices = [...section.querySelectorAll('[data-look]')];
  const preview = section.querySelector('.print-device');
  const image = preview.querySelector('.epaper');
  const dialog = section.querySelector('dialog');
  const detail = dialog.querySelector('img');
  function select(button) {
    choices.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    const src = 'assets/trmnl/desk-'+button.dataset.look+'.webp';
    section.dataset.look = button.dataset.look;
    const sample=section.querySelector('.print-studio');
    sample.dataset.layout=button.dataset.look;
    sample.querySelector('.print-name span').textContent=button.firstChild.textContent;
    if(image.getAttribute('src')===src) return;
    image.src = src;
    image.alt = button.firstChild.textContent+' on an e-ink screen';
    section.querySelector('[aria-live]').textContent = button.dataset.note;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('still')) {
      image.getAnimations().forEach(a=>a.cancel());
      image.animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
    }
  }
  choices.forEach((button,i)=>{
    button.addEventListener('click',()=>select(button));
    button.addEventListener('keydown',e=>{
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const direction=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
      const next = choices[(i+direction+choices.length)%choices.length];
      next.focus();select(next);
    });
  });
  preview.addEventListener('click',()=>{
    detail.src='assets/trmnl/look-'+(section.dataset.look||'today')+'.webp';detail.alt=image.alt;
    dialog.showModal();
    detail.parentElement.scrollLeft=0;
  });
  dialog.addEventListener('click',e=>{
    if(e.target===dialog || e.target.closest('button'))dialog.close();
  });
})();
