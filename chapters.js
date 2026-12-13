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

// A small type mosaic for each product. The silhouettes follow a pulse,
// network traffic, paper steps, or a pair of audio channels.
(() => {
 const glyphs=['↗','+','0','✳','/','×','↘','•'];
 document.querySelectorAll('.matrix').forEach(matrix=>{
   const host=matrix.parentElement;
   const pulse=host.classList.contains('health');
   const stairs=host.classList.contains('print-edition');
   const band=[1,2,2,4,6,3,5,2,1,1,2,4,3,6,4,2,2,1];
   const fragment=document.createDocumentFragment();
   for(let x=0;x<18;x++){
     const n=pulse?[1,1,2,1,1,3,6,2,1,1,2,3,1,1,2,4,1,1][x]:stairs?1+Math.floor(x%9/1.6):band[x];
     for(let y=0;y<n;y++){
       const tile=document.createElement('i');
       const seed=(x*17+y*7+x*y)%13;
       tile.style.gridArea=(6-y)+' / '+(x+1);
       tile.className='tone'+seed%4;
       tile.textContent=glyphs[seed%8];
       tile.style.setProperty('--delay',(-seed*.18)+'s');
       fragment.append(tile);
     }
   }
   matrix.append(fragment);
 });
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

