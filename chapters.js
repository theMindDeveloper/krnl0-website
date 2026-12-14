(() => {
  function switcher(selector, onChange) {
    const buttons = [...document.querySelectorAll(selector+' button')];
    function pick(i) {
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      onChange(i);
    }
    buttons.forEach((b,i)=>{
      b.addEventListener('click',()=>pick(i));
      b.addEventListener('keydown',e=>{
        if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const n=(i+buttons.length+(e.key==='ArrowRight'?1:-1))%buttons.length;
        buttons[n].focus(); pick(n);
      });
    });
    return pick;
  }
  const paths=document.querySelector('.paths');
  if (paths) {
    const manual=paths.querySelector('.steps');
    const select=switcher('.path-menu',i=>{
      paths.querySelector('.ai-sec').hidden=i===1;
      manual.hidden=i===0;
    });
    const restore=()=>{
      const step=document.getElementById(location.hash.slice(1));
      const item=step?.closest('.step');
      if (item && manual.contains(item)) {
        select(1);
        item.querySelector('details').open=true;
        requestAnimationFrame(()=>step.scrollIntoView({block:'start'}));
      }
    };
    select(0); restore(); addEventListener('hashchange',restore);
  }
  const estimate=document.querySelector('.estimate');
  if(estimate){
    switcher('.coach-menu',i=>{
      const planned=[30,60,90][i];
      const suggested=Math.round(planned*1.5/5)*5;
      estimate.querySelector('output strong').textContent=suggested;
      estimate.style.setProperty('--planned',100*planned/135+'%');
      estimate.style.setProperty('--suggested',100*suggested/135+'%');
    });
  }
})();

// In narrow layouts the four capabilities share one compact reading area.
// Without scripts all text is present, including the installation links.
(() => {
  const section=document.querySelector('.capabilities');
  if(!section)return;
  const compact=matchMedia('(max-width:850px)');
  const rows=[...section.children].map((row,i)=>{
    const heading=row.querySelector('h3'), text=row.querySelector('p');
    text.id='capability-'+i;
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-controls',text.id);
    button.textContent=heading.textContent;
    button.addEventListener('click',()=>show(i));
    return {heading,text,button};
  });
  function show(index){
    rows.forEach(({text,button},i)=>{
      button.setAttribute('aria-expanded',String(i===index));
      text.hidden=i!==index;
    });
  }
  function layout(){
    rows.forEach(({heading,text,button})=>{
      heading.replaceChildren(compact.matches?button:button.textContent);
      text.hidden=false;
    });
    if(compact.matches)show(0);
  }
  compact.addEventListener('change',layout);
  layout();
})();


// A local example only. Both views share the same task order.
(() => {
  const demo = document.querySelector('.sync-example');
  if (!demo) return;
  const list = demo.querySelector('.sync-list');
  const phone = demo.querySelector('.sync-phone');
  phone.append(list.cloneNode(true));
  const screens = [...demo.querySelectorAll('.sync-list')];
  const arrows = demo.querySelectorAll('.sync-transfer path');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  demo.addEventListener('change', event => {
    const task = event.target;
    if (!task.matches('input[type=checkbox]')) return;
    const source = task.closest('.sync-list');
    const index = [...source.querySelectorAll('input')].indexOf(task);
    const target = screens.find(screen => screen !== source);
    target.querySelectorAll('input')[index].checked = task.checked;
    const total = source.querySelectorAll('input:checked').length;
    screens.forEach(screen => {
      screen.querySelector('small').textContent = total + '/' + screen.querySelectorAll('input').length;
    });
    if (calm.matches || task.matches(':focus-visible')) return;
    const arrow = arrows[screens.indexOf(source)];
    arrow.getAnimations().forEach(animation => animation.cancel());
    arrow.animate([{color:'#c9f158'}, {color:'inherit'}], {duration:250});
  });
  demo.hidden = false;
})();
