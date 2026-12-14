(() => {
  const atlas = document.querySelector('.atlas');
  if (!atlas) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  // The actual pencil tip sits at (48,782) on the 840px product render.
  const pencil = document.querySelector('.composition .phones');
  const lead = pencil.querySelector('img');
  const ink = pencil.querySelector('.pencil-line');
  const path = ink.querySelector('path');
  const length = path.getTotalLength();
  const motion = Array.from({length:81},(_,i)=>{
    const point = path.getPointAtLength(length*i/80);
    return {transform:'translate('+(point.x-48)/8.4+'%,'+(point.y-782)/8.4+'%)',offset:i/100};
  });
  motion.push({transform:'translate(60%,-16%)',offset:.88},{transform:'none',offset:1});
  function write(){
    if(!fine.matches || reduced.matches || lead.getAnimations().length) return;
    const timing={duration:1400,easing:'linear'};
    lead.animate(motion,timing);
    ink.animate([{opacity:1},{opacity:1,offset:.8},{opacity:0}],timing);
    path.animate([{strokeDashoffset:1},{strokeDashoffset:0,offset:.8},{strokeDashoffset:0}],timing);
  }
  pencil.addEventListener('pointerenter',write);
  pencil.addEventListener('focus',write);
  const dial=document.querySelector('.timepiece');
  function wind(){
    if (fine.matches && !reduced.matches) dial.querySelector('animateTransform').beginElement();
  }
  dial.addEventListener('pointerenter',wind);
  dial.addEventListener('focus',wind);
})();


// A reversible, scroll-driven fan. Geometry is measured at rest, never in the scroll loop.
(() => {
  const section=document.querySelector('.canvas-spread');
  const pin=section.querySelector('.spread-pin');
  const board=pin.querySelector('.atlas');
  const nine=board.querySelector('.nine'), one=board.querySelector('.unified');
  const word=board.querySelector('.word'), cursor=board.querySelector('.picker');
  const note=pin.querySelector('.atlas-note');
  const motion=matchMedia('(prefers-reduced-motion:no-preference)');
  const portrait=matchMedia('(max-aspect-ratio:4/5)');
  const rank={clock:-4,habit:-3,pomo:-2,canvas:-1,calendar:0,analytics:1,todo:2,health:3,radio:4};
  const items=[...board.querySelectorAll('.node')].map(el=>{
    const i=rank[el.dataset.open];
    el.style.zIndex=String(10-Math.abs(i));
    return {el,i};
  });
  // Tonal dial, using the app's 226-unit viewBox and hand geometry.
  // Keep the planned arc independent from the actual time spent.
  const part=(name,html)=>{
    const el=board.querySelector('[data-open="'+name+'"] .drift');
    el.insertAdjacentHTML('beforeend',html);
    return el.lastElementChild;
  };
  const ticks=Array.from({length:60},(_,i)=>
    '<path transform="rotate('+i*6+' 120 120)" d="M120 36v'+(i%5?'8':'12')+'" stroke="'+(i%5?'#bcbec4':'#575a60')+'" stroke-width="'+(i%5?.8:1.5)+'"/>'
  ).join('');
  const numbers=Array.from({length:12},(_,i)=>
    '<text x="'+(120+60*Math.sin(i*Math.PI/6))+'" y="'+(120-60*Math.cos(i*Math.PI/6))+'" fill="'+(i?'#56585f':'#e16443')+'">'+(i||12)+'</text>'
  ).join('');
  const dial=part('clock',`<svg aria-hidden="true" class="day-face" viewBox="7 7 226 226" fill="none">
    <circle cx="120" cy="120" r="108.5" stroke="#e1e2e7" stroke-width="2.5"/>
    <circle class="tasks-ring" cx="120" cy="120" r="108.5" stroke="#8eb72e" stroke-width="2.5" transform="rotate(-90 120 120)" stroke-dasharray="227.24 681.73" stroke-linecap="round"/>
    <circle cx="120" cy="120" r="95" stroke="#e9eaee" stroke-width="7"/>
    <path d="M183.92 190.28A95 95 0 0 1 124.5 214.89" stroke="#4387d9" stroke-width="7" stroke-linecap="round"/>
    <g class="plan-arc"><path d="M204.43 76.45A95 95 0 0 1 212.9 139.85" stroke="#009fbe" stroke-width="7" stroke-linecap="round"/></g>
    <circle cx="120" cy="120" r="86" fill="#f2f3f6" stroke="#e1e2e6"/>
    <path d="M120 120V35A85 85 0 0 1 134.76 36.29Z" fill="#f1ca63" opacity=".4"/>
    <path class="worked" fill="#22c0db" opacity=".42"/>
    ${ticks}
    <g dominant-baseline="central" text-anchor="middle" font-weight="600" font-size="11" fill="#777981">
      ${numbers}
      <text class="readout" x="120" y="92" font-size="9" font-weight="500" letter-spacing="1">14:00</text>
      <text x="120" y="148.5" font-size="6.5">PM</text>
    </g>
    <g stroke="#191a1d" stroke-linecap="round">
      <g class="hours"><path d="M120 120h11" stroke-width="1.5"/><path d="M131 120h35" stroke-width="4.6"/>
      <path d="M206 120h12" stroke="#e46440" stroke-width="2.5"/><circle cx="215" cy="120" r="2.8" fill="#e46440" stroke="#fff"/></g>
      <g class="minutes"><path d="M120 120h11" stroke-width="1.5"/><path d="M131 120h63" stroke-width="2.9"/></g>
    </g>
    <circle cx="120" cy="120" r="3.2" fill="#191a1d"/>
    <path class="seconds" d="M120 134V42" stroke="#e46440" stroke-width=".9"/>
    <circle cx="120" cy="120" r="1.9" fill="#e46440"/>
  </svg>`);
  const clockImage=board.querySelector('[data-open=clock] img');
  clockImage.src='assets/v21/light/plate.webp';
  const eventBlock=part('calendar','<div class="cover-event" aria-hidden="true">Design cover<small>18:15 - 19:45</small></div>');
  const slot=eventBlock.querySelector('small');
  const sessionMinutes=90;
  const stamp=mins=>two(Math.floor(mins/60))+':'+two(mins%60);
  const hand=name=>dial.querySelector('.'+name);
  const plan=hand('plan-arc'), worked=hand('worked'), ring=hand('tasks-ring');
  const hours=hand('hours'), minutes=hand('minutes'), seconds=hand('seconds'), readout=hand('readout');
  const two=n=>String(n).padStart(2,'0');
  const rotate=(el,degrees)=>el.setAttribute('transform','rotate('+degrees+' 120 120)');
  function setDial(progress,drag,checked){
    const minutesWorked=progress*sessionMinutes;
    const hour=-30+minutesWorked/2;
    rotate(hours,hour);
    rotate(minutes,-90+minutesWorked*6);
    rotate(seconds,minutesWorked*360);
    rotate(plan,(1-drag)*127.5);
    const radians=hour*Math.PI/180;
    worked.setAttribute('d','M120 120L193.61 77.5A85 85 0 0 1 '+(120+85*Math.cos(radians))+' '+(120+85*Math.sin(radians))+'Z');
    ring.setAttribute('stroke-dasharray',(681.73*(1+checked)/5)+' 681.73');
    const time=stamp(840+Math.floor(minutesWorked));
    const start=840+15*Math.round((1-drag)*17);
    const label=stamp(start)+' - '+stamp(start+sessionMinutes);
    if(slot.textContent!==label)slot.textContent=label;
    if(readout.textContent!==time)readout.textContent=time;
    eventBlock.style.transform='translateY('+((1-drag)*18.72)+'cqw)';
  }
  setDial(0,1,0);

  const calendar=items.find(n=>n.i===0);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const transform=(x,y,r,s)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+s+')';
  let width,height,travel,bar,focus,tip,title,sectionTop,active=false,frame=0;
  function measure(){
    section.classList.toggle('spreading',motion.matches);
    travel=motion.matches ? Math.max(0,section.offsetHeight-pin.offsetHeight) : 0;
    bar=motion.matches?parseFloat(getComputedStyle(pin).top)||0:0;
    board.style.transform='none';
    for(const el of [cursor,nine,one]) el.style.transform='';
    sectionTop=section.getBoundingClientRect().top+window.scrollY;
    const base = board.getBoundingClientRect();
    const offsetY=base.top-pin.getBoundingClientRect().top;
    width=base.width;height=base.height;
    const compact=portrait.matches;
    const geometry=el=>{
      const r=el.getBoundingClientRect();
      return {x:r.left-base.left,y:r.top-base.top,w:r.width,h:r.height};
    };
    for(const {el} of items) {
      el.style.transform='';
      for(const prop of ['width','top','left'])el.style.removeProperty(prop);
    }
    const bounds=items.map(({el})=>geometry(el));
    items.forEach((item,index)=>{
      const {el,i}=item, b=bounds[index], d=Math.abs(i);
      // Snap the top-left corner to the pixel grid after the fan comes to rest.
      const x=Math.round(b.x+base.left)-base.left, y=Math.round(b.y+offsetY)-offsetY;
      el.style.left=x+'px';el.style.top=y+'px';el.style.width=Math.round(b.w)+'px';
      item.w=Math.round(b.w);item.h=item.w*b.h/b.w;
      item.x=x+item.w/2; item.y=y+item.h/2;
      item.startX=width*(.5+i*(compact?.059:.093));
      item.startY=height*(compact?.645-d*.06:.60+.008*d*d);
      item.scale=i===0 ? width*(compact?.765:.43)/b.w :
        Math.min(width*(compact?.58:.295)/b.w,height*(compact?.35:.49)*(1-d*.081)/b.h);
      item.angle=i*(compact?6:5);
    });
    title=geometry(nine);focus=geometry(word);
    cursor.style.left=Math.round(focus.x+focus.w-width*.011)+'px';
    cursor.style.top=Math.round(focus.y+focus.h*.68)+'px';
    tip=geometry(cursor);
    render();
  }
  // All changes in the demonstration are derived from one playhead, including
  // the calendar drag, its matching clock arc and the tip of the drawing pen.
  const layer=(key,markup)=>part(key,'<div class="film-layer" aria-hidden="true">'+markup+'</div>');
  const timer=layer('pomo',`
    <img alt="" src="assets/v21/light/running.webp">
    <span class="session-time"><span>90</span><i>:</i><span>00</span></span>
    <span class="session-total"></span><span class="session-progress"></span>`);
  const radio=layer('radio','<img alt="" src="assets/v21/light/rain.webp"><span class="meter">'+'<i></i>'.repeat(8)+'</span>');
  const stats=layer('analytics',`
    <span class="focus-total">Done <b>7</b> &nbsp; Focus <b></b></span>
    <span class="tag-total"><b>14</b><small>h</small><span>10</span><small>m</small></span>
    <span class="worked-count">8</span><span class="focus-bar"></span>`);
  const checks=[24.12,24.73,25.34];
  const tasks=checks.map((_,i)=>{
    const task=layer('todo',`
    <svg class="task-tick" viewBox="0 0 20 20"><path d="M5 10 8.5 14 15 6"/></svg>
    <span class="task-strike"></span>`);
    task.style.transform='translateY('+i*4.5+'%)';
    task.lastElementChild.style.width=[15.5,21.5,16][i]+'%';
    task.hidden=true;
    return task;
  });
  const toggle=(el,on)=>{if(el.hidden===on)el.hidden=!on};
  for(const el of [timer,radio,stats])toggle(el,false);
  const completed=['calendar','todo','analytics','pomo'].map(key=>{
    const img=part(key,'<img class="demo-done" alt="" src="assets/v21/light/'+key+'-90-done.webp">');
    img.style.opacity=0;
    return img;
  });
  const card=board.querySelector('.cover-pair img+img');
  const doneCard=card.cloneNode();
  doneCard.alt='';
  doneCard.src='assets/v21/light/t-figures-90-done.webp';
  doneCard.style.opacity=0;
  card.after(doneCard);
  const titleBlock=board.querySelector('.atlas-title');
  const paper=board.querySelector('.art-note'), pair=board.querySelector('.cover-pair');
  const [mm,ss]=timer.querySelectorAll('.session-time span');
  timer.parentElement.append(timer.querySelector('.session-time'));
  const total=timer.querySelector('.session-total'), barFill=timer.querySelector('.session-progress');
  const [count,focusTime]=stats.querySelectorAll('b'), tagMinutes=stats.querySelector('.tag-total span');
  const tagHours=stats.querySelector('.tag-total b');
  const lastBar=stats.querySelector('.focus-bar');
  const levels=Array.from(radio.querySelectorAll('i'));
  board.insertAdjacentHTML('beforeend',`
    <span aria-hidden="true" class="tap-ring"></span>
    <svg aria-hidden="true" class="pen-pointer" viewBox="0 0 48 48" opacity="0">
      <g stroke="#19191d" stroke-width="2" stroke-linejoin="round">
        <path fill="#fff" d="M1 47 5 32 34 3Q37 0 40 3L45 8Q48 11 45 14L16 43Z"/>
        <path fill="#b9a2ff" d="M30 7 41 18 16 43 5 32Z"/>
        <path d="M1 47 3 39 9 45Z"/>
        <path d="M10 35 33 12" stroke="white"/>
      </g>
    </svg>`);
  const pencil=board.querySelector('.pen-pointer'), ripple=board.querySelector('.tap-ring');
  const times=[[11.35,12.38],[12.72,14.24],[14.67,14.82],[14.94,15.11],[15.23,15.37],[15.85,16.72],[17.28,17.98]];
  const strokes=[...board.querySelectorAll('.art-ink path')].map((path,i)=>{
    const length=path.getTotalLength(),[begin,end]=times[i];
    path.style.strokeDasharray=length;
    // Sample SVG geometry once. No path or element measurements during playback.
    const samples=Array.from({length:181},(_,j)=>{
      const {x,y}=path.getPointAtLength(length*j/180);
      return [x/1040,y/660];
    });
    return {path,length,begin,end,samples};
  });
  const duration=28;
  note.insertAdjacentHTML('afterend',`
    <div class="atlas-transport" hidden>
      <button type="button" class="atlas-play scroll-next" aria-label="Pause demo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>
      </button>
      <span class="scroll-step" aria-hidden="true"></span>
      <div class="atlas-track">
        <p class="atlas-note"></p>
        <span class="scroll-fill" aria-hidden="true"></span>
        <input type="range" min="0" max="${duration}" step="0.01" value="0" aria-label="Demo timeline">
      </div>
      <a href="#tools" aria-label="Skip to the tools" class="scroll-next">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3v16m-7-7 7 7 7-7"/></svg>
      </a>
    </div>`);
  const controls=pin.querySelector('.atlas-transport');
  const caption=controls.querySelector('p'),step=controls.querySelector('.scroll-step');
  const fill=controls.querySelector('.scroll-fill');
  const captions=[
    [0,'Start a 90-minute session for the cover.'],
    [2.8,'Move the task to 2 pm. The clock follows.'],
    [6.15,'Put on a little rain while you work.'],
    [8.6,'Keep your reference, tasks and notes together.'],
    [11.1,'Sketch the idea right on the canvas.'],
    [18.8,'90 minutes of focus, logged as you work.'],
    [23.05,'Check the lettering, export the PDF and wrap up.'],
    [26.1,'Three tasks done. 1h 30m logged.']
  ];
  const play=controls.querySelector('button'),seek=controls.querySelector('input');
  const icon=play.querySelector('path');
  let started=false,elapsed=0,previous=null,paused=false,seeking=false;
  function buttonState(){
    const over=elapsed>=duration;
    play.setAttribute('aria-label',over?'Replay demo':paused?'Resume demo':'Pause demo');
    icon.setAttribute('d',over?'M4 9a8.5 8.5 0 1 1 0 7M4 3v6h6':
      paused?'M7 4 20 12 7 20Z':'M8 5v14M16 5v14');
  }
  play.addEventListener('click',()=>{
    if(elapsed>=duration){elapsed=0;paused=false}
    else paused=!paused;
    previous=null;
    buttonState();
    queue();
  });
  seek.addEventListener('pointerdown',()=>{seeking=true;previous=null});
  function release(){
    if(!seeking)return;
    seeking=false;
    previous=null;
    queue();
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  seek.addEventListener('input',()=>{
    if(elapsed>=duration)paused=true;
    elapsed=seek.valueAsNumber;
    previous=null;
    buttonState();
    queue();
  });
  document.addEventListener('visibilitychange',()=>{previous=null;queue()});

  // In portrait, unfold the board vertically so the artwork stays large.
  // The paths and pen share a matrix even as the composition changes.
  const art=board.querySelector('.artboard'), photo=art.querySelector('.reference-photo');
  const habit=art.querySelector('.habit-slip');
  function artPose(s,move){
    const tall=portrait.matches?ease(8.48,9.54,s)*(1-ease(18.54,19.52,s)):0;
    art.classList.toggle('tall',tall>0);
    art.style.setProperty('--extension',tall*60+'%');
    const centerX=mix(.815,.72,tall)-mix(.247,.26,tall)*(1-move);
    const centerY=mix(.224,-.282,tall)+mix(.103,.49,tall)*(1-move);
    const place=(el,x,y,k,deg=0)=>{
      // The reference lands first, then the attached cards and the sticky note.
      const lag=el===photo?0:el===pair?.1:el===habit?.19:.27;
      const entrance=s>=8.46&&s<9.78?1-settle(clamp((s-8.88-lag)/.62)):0;
      el.style.opacity=el===photo&&s>=8.46&&s<9.55?ease(9.42,9.54,s):1-entrance;
      y+=.13*entrance;
      deg+=(el===paper?9:-4)*entrance;
      k*=1-.09*entrance;
      el.style.transform='translate('+x*100+'cqw,'+y*660/10.4+'cqw) scale('+k+') rotate('+deg+'deg)';
    };
    place(paper,centerX-.815,centerY-.224,1+.52*tall,8-16*(1-move));
    place(habit,-.602*tall,-.898*tall,1+.55*tall,-4);
    place(photo,.15*tall,.157*tall,1+.5*tall);
    place(pair,.10*tall,.355*tall,1+.5*tall);
    return {tall,centerX,centerY};
  }
  function foldPath(index,tall){
    const matrix=new DOMMatrix();
    if(!tall)return matrix;
    if(index===0)return matrix.translate(755-68*tall,183-310*tall)
      .rotate(-58*tall).scale(1+.94*tall).translate(-755,-183);
    if(index===6)return matrix.translate(-355*tall,427*tall).translate(868,514)
      .scale(1+.64*tall).translate(-868,-514);
    return matrix.translate(52,39.6-16*tall).scale(1+.5*tall).translate(-52,-39.6);
  }
  function project([u,v],matrix){
    const p=matrix.transformPoint({x:u*1040,y:v*660});
    return [p.x/1040,p.y/660];
  }

  function showState(s,rest){
    const opening=rest?0:ease(.6,1.35,s);
    const schedule=1-opening*(1-ease(4.05,5.55,s));
    const completedFade=ease(25.76,26.06,s);
    for(const image of completed)image.style.opacity=completedFade;
    doneCard.style.opacity=completedFade;
    card.style.opacity=1-completedFade;
    const checked=checks.reduce((n,t)=>n+ease(t,t+.25,s),0);
    // Run in seconds while setting up, then compress the rest of the session.
    const time=clamp((s-1.88)/(sessionMinutes*60));
    const progress=mix(time, 1,ease(19.45,22.72,s));
    setDial(progress,schedule,checked);
    seconds.style.opacity=1-.93*ease(19.2,19.65,s)*(1-ease(22.9,23.24,s));
    eventBlock.classList.toggle('lifted',s>=3.9 && s<5.64);
    toggle(timer,s>=1.88 && s<26.06);
    const left=s>=25.9?sessionMinutes*60:sessionMinutes*60-Math.floor(progress*sessionMinutes*60);
    const mins=Math.floor(sessionMinutes*progress);
    const write=(span,value)=>{if(span.textContent!==value)span.textContent=value};
    write(mm,two(Math.floor(left/60)));write(ss,two(left%60));
    write(total,(3+Math.floor(mins/60))+'h '+two(mins%60)+'m recorded');
    barFill.style.transform='scaleX('+progress+')';
    toggle(radio,s>=7.61);
    if(s>=7.61)levels.forEach((bar,i)=>{
      bar.style.transform='scaleY('+(.16+.8*Math.abs(Math.sin(s*5+i*4)*Math.cos(i-s*3)))+')';
    });
    toggle(stats,s>=19.45);
    write(count,String(7+Math.round(checked)));
    write(tagHours,String(14+Math.floor((10+mins)/60)));
    write(tagMinutes,two((10+mins)%60));
    write(focusTime,(15+Math.floor((50+mins)/60))+'h '+two((50+mins)%60)+'m');
    lastBar.style.transform='scaleY('+progress+')';
    tasks.forEach((task,i)=>{
      const t=checks[i];
      toggle(task,s>=t);
      task.firstElementChild.style.transform='scale('+ease(t,t+.13,s)+')';
      task.lastElementChild.style.transform='scaleX('+ease(t+.06,t+.31,s)+')';
    });
    const move=1-opening*(1-ease(9.92,10.94,s));
    const pose=artPose(s,move);
    strokes.forEach((stroke,i)=>{
      const {begin,end,length,path}=stroke;
      path.style.strokeDashoffset=opening*length*(1-ease(begin,end,s));
      if(stroke.tall!==pose.tall){
        stroke.tall=pose.tall;
        stroke.matrix=foldPath(i,pose.tall);
        path.setAttribute('transform',stroke.matrix.toString());
      }
    });
    return pose;
  }

  // Each camera mark holds two framings: wide and portrait. Coordinates
  // describe each window's center and width, relative to the stage.
  const start={pomo:[.22,.5,.375,.5,.279,.78],calendar:[.704,.5,.55,.5,.714,.976]};
  const planDay={clock:[.185,.5,.326,.5,.274,.78],calendar:[.68,.5,.605,.5,.714,.976]};
  const listen={pomo:[.266,.5,.42,.5,.248,.761],radio:[.746,.458,.49,.5,.722,.827]};
  const draw={canvas:[.5,.5,.938,.5,.5,.996]};
  const lapse={clock:[.476,.5,.303,.245,.224,.474],pomo:[.152,.5,.299,.753,.224,.474],analytics:[.825,.5,.344,.5,.66,.82]};
  const finish={clock:[.255,.5,.396,.5,.26,.735],todo:[.73,.5,.462,.5,.733,.79]};
  const timeline=[
    [0,{}],[.53,{}],[1.49,start],[2.65,start],[3.56,planDay],[6.02,planDay],
    [7.03,listen],[8.46,listen],[9.55,draw],[18.54,draw],[19.63,lapse],[22.92,lapse],
    [23.87,finish],[26.06,finish],[26.98,{}],[duration,{}]
  ];
  // A scene is a composition, not a row of slides. Shared windows track
  // between their two marks. Only new arrivals lift and turn into place.
  const settle=t=>1-Math.pow(1-t,4)*(1+4*t);
  // Match the poppy to the speaker aperture, then land it on the canvas.
  // All coordinates are in board space, before the camera transform.
  const print=photo.cloneNode(false);
  print.className='cover-transfer';
  print.alt='';
  print.hidden=true;
  board.append(print);
  function transfer(s,small){
    const visible=s>=7.87&&s<9.67;
    toggle(print,visible);
    if(!visible)return;
    const radioWidth=width*(small?.827:.49);
    const sx=width*(small?.5:.746),sy=height*(small?.722:.458)-radioWidth*.126;
    const dw=width*(small?.996:.938);
    const tw=dw*(small?.9:.6);
    const tx=width*.5-(small?0:.15*dw);
    const ty=height*.5+dw*(small?.07155:-.08545)*660/1040;
    const grow=ease(7.87,8.35,s);
    const travel=ease(8.27,9.54,s);
    const arc=Math.sin(travel*Math.PI);
    const w=mix(radioWidth*.744,tw,travel)+arc*width*(small?.126:.29);
    const x=mix(sx,tx,travel)-arc*width*.037;
    const y=mix(sy,ty,travel)-arc*height*.091;
    // Open from a thin horizontal strip through the speaker mesh.
    const inset=50-30*grow-20*ease(8.27,8.86,s);
    print.style.clipPath='inset('+inset+'% '+(1-grow)*48+'% round 3%)';
    print.style.opacity=grow*(1-ease(9.54,9.67,s));
    print.style.transform=transform(x-width*.5,y-width*.375,-5.5*arc,w/width);
  }

  // Strokes and the cursor share one camera. A soft dolly follows the
  // subject of each shot, with a separate framing for the portrait layout.
  function cameraAt(s,small){
    let zoom=1,panX=0,panY=0;
    function shot(begin,inAt,outAt,end,scale,x,y){
      if(s<=begin||s>=end)return;
      const weight=ease(begin,inAt,s)*(1-ease(outAt,end,s));
      const amount=(scale-1)*weight;
      zoom+=amount;
      panX+=amount*(.5-x);
      panY+=amount*(.5-y);
    }
    const drag=ease(3.96,5.75,s);
    const ink=ease(11.45,14.4,s);
    shot(.64,1.79,1.99,2.96,1.085,small?.5:.23,small?.3:.61);
    shot(2.94,4.14,5.26,6.21,small?1.09:1.115,small?.5:.74,(small?.8:.72)-drag*.28);
    shot(6.26,7.66,8.04,8.91,1.16,small?.5:.74,small?.72:.51);
    shot(9.28,10.02,10.32,11.38,1.075,.65,small?.32:.29);
    shot(10.73,12.85,14.64,16.79,small?1.32:1.37,.64-.38*ink,small?.47:.4);
    shot(16.55,17.74,17.96,18.75,1.07,small?.5:.82,small?.8:.76);
    shot(19.62,21.3,21.65,23.24,1.065,.51,small?.38:.5);
    shot(23.19,24.49,25.24,26.24,1.135,small?.5:.68,small?.63:.36);
    board.style.transform=zoom===1?'none':transform(panX*width,panY*height,0,zoom);
    // Keep a fixed aperture around the drawing while the camera travels.
    if(s>9.28&&s<18.75){
      const inset=(zoom-1)/2;
      const edges=[inset-panY,inset+panX,inset+panY,inset-panX];
      board.style.clipPath='inset('+edges.map(v=>100*v/zoom+'%').join(' ')+' round 2.4%)';
    }else board.style.clipPath='none';
  }


  function frameAt(s){
    const small=portrait.matches;
    transfer(s,small);
    cameraAt(s,small);
    const i=Math.max(1,timeline.findIndex(([end])=>s<=end));
    const [a,from]=timeline[i-1],[b,to]=timeline[i];
    const phase=clamp((s-a)/(b-a));
    const opening=a===.53,closing=b===26.98;
    const wide=b<=.53||a>=26.98;
    const blend=ease(0,1,phase);
    const depth=wide?0:opening?blend:closing?1-blend:1;
    const heading=opening?ease(0,.39,phase):closing?1-ease(.42,.95,phase):depth;
    nine.style.opacity=1;
    titleBlock.style.opacity=1-heading;
    const rise=closing?1-settle(clamp((phase-.57)/.43)):0;
    one.style.clipPath=rise?'inset(0 -8% '+100*rise+'% -8%)':'none';
    nine.style.transform=heading?transform(0,-height*.06*heading,0,1-.08*heading):'none';
    one.style.transform=heading?transform(0,height*.06*heading,0,1-.08*heading):'none';
    one.style.opacity=1;
    pin.style.setProperty('--dots',1-depth*.48);
    pin.style.setProperty('--shade',.33);
    pin.style.setProperty('--grid-scale',1+.18*depth);
    const layout={};
    for(const n of items){
      const key=n.el.dataset.open;
      const pose=stage=>{
        const coords=stage[key];
        if(!coords)return [n.x,n.y,1];
        const [x,y,w]=coords.slice(small?3:0);
        return [x*width,y*height,w*width/n.w];
      };
      const left=pose(from),right=pose(to);
      const exits=from[key]&&!to[key],enters=to[key]&&!from[key];
      const side=n.x<width*.5?-1:1;
      const order=Math.abs(n.i)*.043;
      let [x,y,scale]=left,opacity=1,roll=0,pitch=0,yaw=0;
      let clip='none';
      let priority=0;
      if(from===start&&to===planDay&&(key==='pomo'||key==='clock')){
        // Turn the timer over in place to reveal the dial on its reverse.
        const t=ease(.04,.94,phase);
        const first=key==='pomo';
        const timerMark=[width*(small?.5:.22),height*(small?.279:.5)];
        const clockMark=[width*(small?.5:.185),height*(small?.274:.5)];
        const source=first?left:timerMark;
        const dest=first?clockMark:right;
        x=mix(source[0],dest[0],t);
        y=mix(source[1],dest[1],t)-height*.042*Math.sin(Math.PI*t);
        scale=(first?left[2]:right[2])*(1-.09*Math.sin(Math.PI*t));
        yaw=first?-90*ease(0,.5,t):90*(1-ease(.5,1,t));
        opacity=first?1-ease(.44,.505,t):ease(.495,.56,t);
      }else if(from===draw&&to===lapse&&key==='clock'){
        // Match cut from the flower centre to the working clock.
        const reveal=ease(.02,.53,phase),t=settle(clamp((phase-.16)/.84));
        x=mix(width*(small?.37:.265),right[0],t);
        y=mix(height*(small?.51:.462),right[1],t);
        scale=right[2]*(.66+.34*reveal+.085*Math.sin(Math.PI*t));
        clip=phase>=.78?'none':'circle('+(44*reveal+32*ease(.48,.78,phase))+'% at 50% 54%)';
        priority=15;
      }else if(from===draw&&to===lapse&&key==='canvas'){
        const t=ease(.19,.62,phase);
        x+=width*.035*t;
        y+=height*.042*t;
        scale*=1+.09*t;
        opacity=1-t;
      }else if(opening||closing){
        if(enters||exits){
          // Trace an arc from the original panel, then return to its slot.
          const t=ease(.04+order*.5,.94,phase);
          const arc=Math.sin(t*Math.PI);
          x=mix(left[0],right[0],t)+side*width*.037*arc;
          y=mix(left[1],right[1],t)-height*.042*arc;
          scale=mix(left[2],right[2],t);
          roll=side*3*arc;
          yaw=-side*7*arc;
        }else{
          const drift=opening?ease(order,.53+order,phase):1-settle(clamp((phase-.16-order)/(.84-order)));
          x+=(x-width/2)*drift*.22;
          y+=(y-height/2)*drift*.22;
          opacity=1-drift;
          scale=1-.19*drift;
          roll=side*drift*6;
        }
      }else if(enters||exits){
        const pose=enters?right:left;
        const direction=pose[0]<width*.49?-1:1;
        const delay=key==='canvas'?0:small?pose[1]/height*.14:pose[0]/width*.16;
        const t=enters?clamp((phase-.23-delay)/(.77-delay)):clamp((phase-delay*.5)/.43);
        const turn=enters?1-settle(t):t*t;
        const lift=enters?1:-1;
        const size=key==='canvas'?1.28:1;
        x=pose[0]+width*direction*.056*turn;
        y=pose[1]+lift*height*.175*turn;
        scale=pose[2]*(1-.21*turn*size);
        opacity=enters?ease(.01,.46,t):1-ease(.18,1,t);
        roll=direction*lift*4*turn;
        pitch=lift*17*turn;
        yaw=-direction*9*turn;
      }else if(from[key]&&to[key]){
        const t=settle(phase);
        x=mix(left[0],right[0],t);
        y=mix(left[1],right[1],t);
        scale=mix(left[2],right[2],t);
      }else if(!wide)opacity=0;
      n.el.style.clipPath=clip;
      n.el.style.zIndex=priority||(from[key]&&to[key]?14:enters?13:exits?12:10-Math.abs(n.i));
      n.el.style.opacity=opacity;
      const tilt=pitch||yaw?' perspective('+Math.round(width*1.6)+'px) rotateX('+pitch+'deg) rotateY('+yaw+'deg)':'';
      n.el.style.transform=wide?'none':transform(x-n.x,y-n.y,roll,scale)+tilt;
      // A departing window must never drag the cursor back with it.
      const anchor=key==='pomo'?pose(start):key==='calendar'?pose(planDay):
        key==='radio'?pose(listen):key==='canvas'?pose(draw):
        key==='analytics'?pose(lapse):key==='todo'?pose(finish):[x,y,scale];
      layout[key]=(u,v)=>[anchor[0]+(u-.5)*anchor[2]*n.w,anchor[1]+(v-.5)*anchor[2]*n.h];
    }
    return layout;
  }
  function pointerAt(s,layout,artwork){
    const path=[
      [0,tip.x,tip.y],[.48,tip.x,tip.y],
      [1.73,...layout.pomo(.37,.94)],[2.2,...layout.pomo(.37,.94)],
      [3.8,...layout.calendar(.54,.852)],[4.05,...layout.calendar(.54,.852)],
      [5.55,...layout.calendar(.54,.557)],[5.84,...layout.calendar(.54,.557)],
      [7.37,...layout.radio(.284,.682)],[7.94,...layout.radio(.284,.682)],
      [9.78,...layout.canvas(artwork.centerX,artwork.centerY)],
      [10.94,...layout.canvas(artwork.centerX,artwork.centerY)]
    ];
    for(const {samples,begin,end,matrix} of strokes){
      path.push([begin,...layout.canvas(...project(samples[0],matrix))],[end,...layout.canvas(...project(samples.at(-1),matrix))]);
    }
    path.push([18.52,...layout.canvas(.96,.87)],[19.98,...layout.analytics(.22,.255)],
      [21.72,...layout.analytics(.30,.357)],[22.84,...layout.analytics(.922,.89)],
      ...checks.flatMap((t,i)=>[t-.13,t+.19].map(mark=>[mark,...layout.todo(.0858,.121+i*.045)])),
      [26.91,focus.x,tip.y],[27.73,tip.x,tip.y],[duration,tip.x,tip.y]);
    const j=Math.max(1,path.findIndex(([end])=>s<=end));
    const [begin,x0,y0]=path[j-1],[end,x1,y1]=path[j];
    const t=clamp((s-begin)/(end-begin));
    const dragging=(s>=4.05&&s<=5.55)||(s>=9.92&&s<=10.94);
    const drawing=s>=11&&s<=18.52;
    const dx=x1-x0,dy=y1-y0,distance=Math.hypot(dx,dy);
    // Bell-shaped hand velocity, followed by a small, slower correction.
    // The control points are deterministic so a seek always lands on the same pixel.
    const hand=u=>u*u*u*(10+u*(-15+6*u));
    const free=!dragging&&!drawing&&s<26.91&&distance>width*.045;
    const progress=free?hand(1-Math.pow(1-t,1.52)):ease(0,1,t);
    const arc=Math.sin(progress*Math.PI);
    const bend=[-.13,.12,-.17,.085,.14,-.095][j%6];
    const correction=free?Math.sin(Math.PI*ease(.62,1,t)):0;
    const sideways=free?arc*bend*(1.3-.64*progress)+.011*correction:0;
    const forward=progress+(j%3===0?.009:-.012)*correction;
    let x=x0+dx*forward-dy*sideways;
    let y=y0+dy*forward+dx*sideways;
    if(drawing)y-=arc*Math.min(height*.058,distance*.15);
    const stroke=strokes.find(({begin,end})=>s>=begin&&s<=end);
    if(stroke){
      const index=ease(stroke.begin,stroke.end,s)*180;
      const l=Math.min(179,Math.floor(index)),p=stroke.samples[l],q=stroke.samples[l+1];
      [x,y]=layout.canvas(...project([mix(p[0],q[0],index-l),mix(p[1],q[1],index-l)],stroke.matrix));
    }
    const pen=ease(11,11.25,s)*(1-ease(18.14,18.48,s));
    pencil.style.opacity=pen;
    const lift=stroke?0:arc;
    const wrist=stroke?Math.sin(Math.PI*t)*5:-13*lift;
    pencil.style.transform='translate(calc('+x+'px - 2.08%),calc('+y+'px - 97.92%)) rotate('+wrist+'deg)';
    const click=[1.88,3.98,5.6,7.61,9.89,10.96,...checks].find(t=>s>=t-.11&&s<=t+.42);
    const push=click?Math.sin(Math.PI*clamp((s-click+.11)/.26)):0;
    cursor.style.opacity=1-pen;
    const lean=free?Math.max(-8,Math.min(8,dx/width*15))*arc:0;
    const grip=Math.max(ease(3.91,4.05,s)*(1-ease(5.55,5.72,s)),ease(9.8,9.92,s)*(1-ease(10.94,11.09,s)));
    cursor.style.transform=transform(x-tip.x,y-tip.y,lean,1-.16*push-.08*grip);
    const pulse=click?clamp((s-click)/.42):1;
    ripple.style.opacity=pulse>0?(1-pulse)*.86:0;
    ripple.style.transform=transform(x,y,0,.2+pulse);
    word.style.setProperty('--wipe',(ease(.53,1.1,s)-ease(26.91,27.73,s))*100+'%');
  }
  function playScene(progress,now){
    if(!motion.matches || progress<.69){
      if(started){
        started=false;paused=false;elapsed=0;previous=null;seeking=false;
        showState(0,true);
        titleBlock.style.opacity=1;
        board.style.transform='none';
        board.style.clipPath='none';
        print.hidden=true;
        controls.hidden=true;
        note.hidden=false;
        pencil.style.opacity=ripple.style.opacity=0;
        for(const n of items){
          n.el.style.clipPath='none';
          n.el.style.opacity=1;
          n.el.style.zIndex=10-Math.abs(n.i);
        }
      }
      return false;
    }
    if(!started){
      if(progress<.8||!active)return false;
      started=true;
      buttonState();
      controls.hidden=false;
      note.style.opacity=1;
      note.hidden=true;
    }
    const playing=active&&!paused&&!seeking&&!document.hidden&&elapsed<duration;
    if(playing&&previous!=null){
      elapsed=Math.min(duration,elapsed+clamp((now-previous)/1000));
      if(elapsed===duration)buttonState();
    }
    previous=playing?now:null;
    if(playing&&elapsed<duration)queue();
    if(!seeking)seek.value=elapsed;
    seek.setAttribute('aria-valuetext',Math.floor(elapsed)+' of '+duration+' seconds');
    const index=captions.findLastIndex(([mark])=>elapsed>=mark);
    if(caption.textContent!==captions[index][1]){
      caption.textContent=captions[index][1];
      step.textContent=two(index+1)+' / '+two(captions.length);
    }
    fill.style.transform='scaleX('+elapsed/duration+')';
    const artwork=showState(elapsed,false);
    pointerAt(elapsed,frameAt(elapsed),artwork);
    return true;
  }

  // Scroll opens the board. Once open, the demo runs on its own clock.
  function render(now=performance.now()){
    const t=travel > 0 ? clamp((bar+window.scrollY-sectionTop)/travel):1;
    if(playScene(t,now))return;
    const arrival=motion.matches?clamp((window.innerHeight+window.scrollY-sectionTop)/Math.max(1,window.innerHeight-bar)):1;
    const spread=ease(.17,.70,t);
    pin.style.setProperty('--grid-scale',1);
    const selection=ease(.674,.8,t);
    pin.style.setProperty('--dots',.3+.7*spread);
    pin.style.setProperty('--shade',.64-.46*spread);
    const heading=ease(.23,.66,t);
    nine.style.transform=heading===1?'none':transform(0,(height*.164-title.y-title.h/2)*(1-heading),0,mix(portrait.matches?1.31:1.75,1,heading));
    const reveal=settle(clamp((arrival-.05)/.55));
    nine.style.opacity=reveal;
    if(reveal<1)nine.style.transform+=' translateY('+(1-reveal)*.38+'em)';
    const show=settle(clamp((t-.45)/.26));
    one.style.clipPath='none';
    one.style.opacity=show;
    one.style.transform=show===1?'none':transform(0,height*.065*(1-show),0,.93+.07*show);
    word.style.setProperty('--wipe',(1-selection)*100+'%');
    note.style.opacity=ease(.64,.799,t);
    for(const n of items){
      // Open the deck from the middle, then peel the outer pairs away first.
      const d=Math.abs(n.i),side=Math.sign(n.i);
      const lift=settle(clamp((arrival-.29-.052*d)/.49));
      const p=settle(clamp((t-.132-(4-d)*.035)/.44));
      const arc=Math.sin(p*Math.PI);
      const dx=(n.startX-n.x)*(1-p)+side*arc*width*.038-(n.startX-width*.5)*(1-lift);
      const dy=(n.startY-n.y)*(1-p)-arc*height*.044+height*.19*(1-lift);
      const roll=n.angle*(1-p)*lift+side*arc*3.5;
      const tilt=(1-lift)*19+arc*7;
      n.el.style.opacity=ease(0,.64,lift);
      n.el.style.transform=p===1?'none':transform(dx,dy,roll,mix(n.scale,1,p)*(.81+.19*lift))+
        (tilt?' perspective('+width*1.6+'px) rotateX('+tilt+'deg)':'');
      if(n===calendar) {n.currentX=n.x+dx;n.currentY=n.y+dy}
    }
    // The pointer takes the calendar with it, then selects the last word.
    const arrive=ease(.015,.175,t), release=ease(.52,.674,t);
    const x=mix(mix(width*1.04,calendar.currentX,arrive),focus.x,release)+selection*(tip.x-focus.x);
    const y=mix(mix(height*.26,calendar.currentY,arrive),tip.y,release)-Math.sin(release*Math.PI)*height*.115;
    cursor.style.opacity=ease(.015,.085,t);
    cursor.style.transform=selection===1?'none':transform(x-tip.x,y-tip.y,0,1-.16*Math.sin(Math.PI*clamp((t-.155)/.09)));
  }
  function queue(){
    if(!active||frame||!travel)return;
    frame=requestAnimationFrame(now=>{frame=0;render(now)});
  }
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;previous=null;if(active)sectionTop=section.getBoundingClientRect().top+window.scrollY;queue()}).observe(section);
  const ro=new ResizeObserver(measure);
  ro.observe(board);ro.observe(pin);ro.observe(section.previousElementSibling);
  window.addEventListener('scroll',queue,{passive:true});
  motion.addEventListener('change',measure);
  portrait.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  measure();
})();
