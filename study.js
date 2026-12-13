// Enhance the installation guides in place, keeping step URLs and copy controls.
(() => {
  const d = document;
  if (!d.body.classList.contains('guide')) return;
  d.querySelectorAll('.steps>.step').forEach((step,i)=>{
    const title=step.querySelector('.step-t h3');
    const num=step.querySelector('.step-n');
    if (!title || !num) return;
    const details=d.createElement('details');
    const summary=d.createElement('summary');
    num.textContent=String(i+1).padStart(2,'0');
    summary.append(num,title.textContent);
    title.remove();
    const content=d.createElement('div');
    content.className='step-content';
    content.append(...step.children);
    details.append(summary,content);
    details.open=i===0;
    step.append(details);
  });
  const deepLink=()=>{
    const target=d.getElementById(location.hash.slice(1));
    const details=target?.querySelector(':scope.step > details');
    if (details) details.open=true;
  };
  deepLink();
  addEventListener('hashchange',deepLink);
})();
