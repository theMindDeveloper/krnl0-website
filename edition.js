// The Rhythm chapter shows a dot for each hour. Area represents focused minutes.
(() => {
  const rows = document.querySelector('.rh-rows');
  if (rows) {
    const week = [
      ['Monday',    [55,57,38,0,18,55,25,12]],
      ['Tuesday',   [30,60,60,8,2,25,50,30]],
      ['Wednesday', [52,60,22,0,5,45,38,23]],
      ['Thursday',  [60,55,45,20,0,52,40,8]],
      ['Friday',    [0,35,60,10,0,20,45,0]],
      ['Saturday',  [0,0,30,5,0,0,0,0]],
      ['Sunday',    [0,0,0,0,0,10,40,25]]
    ];
    const label = document.querySelector('.rh-choice');
    function select(row) {
      for (const button of rows.children) button.setAttribute('aria-pressed',String(row===button));
      label.firstElementChild.textContent = row.dataset.day;
      label.lastElementChild.textContent = row.dataset.total;
      const peak = document.querySelector('.inspector .peak');
      if (peak) peak.textContent=row.dataset.peak;
    }
    for (const [day,minutes] of week) {
      const row = document.createElement('button');
      const total = minutes.reduce((a,b)=>a+b,0);
      row.type = 'button';
      row.dataset.day = day;
      row.dataset.total = total ? Math.floor(total/60)+'h '+String(total%60).padStart(2,'0')+'m focused' : 'No sessions yet';
      const hour = 9+minutes.indexOf(Math.max(...minutes));
      const peak=minutes[hour-9];
      row.dataset.peak = 'Peak · '+String(hour).padStart(2,'0')+':00–'+(hour+1)+':00 · '+peak+' min';
      row.setAttribute('aria-label',day+', '+row.dataset.total+', '+row.dataset.peak);
      const short = document.createElement('span');
      short.textContent = day.slice(0,3);
      row.append(short);
      minutes.forEach((v,i)=>{
        const dot = document.createElement('i');
        dot.style.setProperty('--diameter', v ? Math.sqrt(v/60) : .094);
        dot.style.setProperty('--strength',v ? (.28+.72*v/60) : .15);
        dot.title = (9+i)+':00 · '+v+' min';
        row.append(dot);
      });
      rows.append(row);
      row.addEventListener('click',()=>select(row));
      row.addEventListener('keydown',e=>{
        if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        const next=e.key==='ArrowDown' ? row.nextElementSibling || rows.firstElementChild : row.previousElementSibling || rows.lastElementChild;
        select(next); next.focus({preventScroll:true});
      });
    }
    select(rows.children[1]);
  }

  // Build a heart from the same rounded squares as a habit check-in.
  const grid = document.querySelector('.heart-pixels');
  if (grid) {
    grid.classList.add('tile-in');
    const limits = [3,2,1,0,0,0,0,1,2,3,4,5,6,7,8];
    const colors = ['#ff593f','#ff7059','#ff836c','#f3604a','#ff9079','#ff654d'];
    limits.forEach((n,y)=>{
      for(let x=n;x<17-n;x++){
        if(Math.abs(x-8)<3-y)continue;
        const pixel=document.createElementNS(grid.namespaceURI,'rect');
        pixel.setAttribute('x',20*x+1);pixel.setAttribute('y',20*y+1);
        pixel.setAttribute('rx',3.6);pixel.setAttribute('width',18);pixel.setAttribute('height',18);
        pixel.setAttribute('fill',colors[(x*17+y*23+x*y)%colors.length]);
        pixel.style.setProperty('--d',(Math.hypot(x-8,y-6)*55)+'ms');
        grid.append(pixel);
      }
    });
  }

  // PulseSpark from HealthNode/Pulse.tsx, with an illustrative hour of readings.
  // Leave the line still and label the example. This page never connects to a sensor.
  const spark = document.querySelector('.hw-pspark');
  if (spark) {
    const values = [61,62,63,61,60,61,65,68,66,63,64,62,63,61,64,65,64,62,61,61,65,62,64];
    const lo = Math.min(...values), hi = Math.max(...values);
    const y = v => 11 - (v - (lo + hi) / 2) / Math.max(6,hi-lo) * 18;
    const points = values.map((v,i) => (i ? 'L' : 'M') + (1.5 + i*61/(values.length-1)).toFixed(1) + ' ' + y(v).toFixed(1));
    spark.querySelector('path').setAttribute('d',points.join(''));
    spark.querySelector('circle').setAttribute('cy',y(values.at(-1)));
  }

  // Let the keyboard recede behind the two foreground screens as the page scrolls.
  const devices = document.querySelector('.sync .lineup');
  if (devices) {
    const motion = matchMedia('(max-width:760px) and (prefers-reduced-motion:no-preference)');
    let frame = 0, last = -1;
    function drawDepth() {
      frame = 0;
      const progress = Math.min(1, Math.max(0, scrollY / (innerHeight * .65)));
      if (progress === last) return;
      last = progress;
      devices.style.setProperty('--travel', progress);
    }
    function queueDepth() {
      if (!frame) frame = requestAnimationFrame(drawDepth);
    }
    function updateDepth() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (motion.matches) {
        drawDepth();
        addEventListener('scroll', queueDepth, {passive:true});
      } else {
        removeEventListener('scroll', queueDepth);
        last = -1;
        devices.style.removeProperty('--travel');
      }
    }
    motion.addEventListener('change', updateDepth);
    addEventListener('resize', updateDepth);
    updateDepth();
  }

  const picker = document.querySelector('.dv-looks');
  if(picker) {
    const descriptions = {
      today:'Keep your current task, next event and habits in view together.',
      clock:'Read your morning and afternoon as two dials. Each arc is a scheduled block.',
      calendar:'Follow today’s schedule from the first appointment to the last.',
      week:'See all seven days together and find room for a longer session.',
      overview:'Pair the clock with your current task and the rest of your list.'
    };
    const caption = document.querySelector('.print .explain');
    const sync = () => {
      const button = picker.querySelector('[aria-pressed=true]');
      caption.textContent = descriptions[button.dataset.src.split('look-')[1].split('.')[0]];
    };
    new MutationObserver(sync).observe(picker,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    sync();
  }
})();
