// A temporary, vehicle-specific path. Neither a save nor a repeated action
// advances it. The final hand-off still goes through normal interaction checks.
export function startGrip(id, time, value=0) {
  const seed = (Number(id.slice(4)) || 0) + Math.floor(time || 0);
  // Keep the corridor finger-sized. Valuable vehicles add a switchback
  // per grade instead of a countdown or a pixel-perfect pinch point.
  const grade=value>=1000?4:value>=600?3:value>=300?2:1;
  const path=[[22,72]], columns=grade+2;
  let y=72;
  for(let i=0;i<columns;i++){
    const offset=grade===4?0:((seed+i)%3-1)*(4-grade);
    const x=Math.round(22+244*(i+1)/(columns+1))+offset;
    path.push([x,y]);
    y=i===columns-1?72:(seed+i)%2?23:121;
    path.push([x,y]);
  }
  path.push([266,72]);
  return {id, path, grade, turn:0, x:22, y:72};
}

export const gripComplete = grip => grip.turn === grip.path.length - 1;

// Each leg is a capsule. Check intermediate points as well so a quick swipe
// cannot skip a bend between pointer events. Sports locks roll back a
// checkpoint or two. Releasing a finger never costs progress.
export function moveGrip(grip, x, y) {
  const dx = x - grip.x, dy = y - grip.y;
  if (!Number.isFinite(dx + dy)) return false;
  const steps = Math.ceil(Math.hypot(dx, dy) / 3);
  const outside = (n,p,q) => Math.max(Math.min(p,q)-n, n-Math.max(p,q), 0);
  for (let i = 0; i < steps && !gripComplete(grip); i++) {
    const [a,b] = grip.path[grip.turn], [u,v] = grip.path[grip.turn+1];
    grip.x += dx / steps;
    grip.y += dy / steps;
    if (Math.hypot(outside(grip.x,a,u),outside(grip.y,b,v)) > 16) {
      grip.turn=Math.max(0,grip.turn-Math.max(0,grip.grade-2));
      [grip.x,grip.y]=grip.path[grip.turn];
      return false;
    }
    if (Math.hypot(grip.x-u,grip.y-v) <= 15) grip.turn++;
  }
  return true;
}

function paint(ctx, grip, missed) {
  const rect = (color,x,y,w,h) => { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
  const dark='#11172c', gold='#ffca59', mint='#68e9c6';
  rect(dark,0,0,288,144);
  for(let x=6;x<288;x+=8)for(let y=6;y<144;y+=8)rect('#2c354c',x,y,1,1);
  function route(color,width,offset=0,points=grip.path) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.lineJoin=ctx.lineCap='round';
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y+offset);
    ctx.stroke();
  }
  route('#070c1c',35,2);
  route(missed?'#ff6965':'#728ba6',33);
  route('#233851',30);
  ctx.setLineDash([2,5]);
  route('#8bb3c7',1);
  ctx.setLineDash([]);
  if(grip.turn)route(mint,2,0,grip.path.slice(0,grip.turn+1));
  for(let i=1;i<grip.path.length-1;i++){
    const [x,y]=grip.path[i], color=i<=grip.turn?mint:'#8bb3c7';
    rect(color,x-3,y-3,7,7);
    if(i>grip.turn)rect(dark,x-2,y-2,5,5);
  }
  // Chrome ignition barrel with a deep key slot.
  for(const [color,size] of [['#107b74',28],[mint,24],[dark,16]]){
    const r=size/2;
    rect(color,266-r,76-r,size,size-8);
    rect(color,270-r,72-r,size-8,size);
    rect(color,268-r,74-r,size-4,size-4);
  }
  rect('#fff6db',265,67,3,10);
  // Show the next direction on the track, clear of the player's finger.
  const [a,b]=grip.path[grip.turn], [u,v]=grip.path[grip.turn+1];
  ctx.save();
  ctx.translate(Math.round((a+u)/2),Math.round((b+v)/2));
  ctx.rotate(Math.atan2(v-b,u-a));
  for(let i=-4;i<=4;i++)rect(gold,1-Math.abs(i),i,3,1);
  ctx.restore();
  const x=Math.round(grip.x), y=Math.round(grip.y);
  for(const [color,p] of [[dark,2],['#aa5828',1],[gold,0]]){
    rect(color,x-9-p,y-4-p,12+p*2,9+p*2);
    rect(color,x-7-p,y-6-p,8+p*2,13+p*2);
    rect(color,x-p,y-2-p,12+p*2,4+p*2);
    rect(color,x+9-p,y-p,3+p*2,6+p*2);
    rect(color,x+4-p,y-p,3+p*2,4+p*2);
  }
  rect(dark,x-6,y-2,5,5);
  rect('#fff5c3',x-7,y-6,8,2);
  rect('#fff5c3',x+2,y-2,10,1);
}

export function gripDialog(dialog, sound) {
  const pad=dialog.querySelector('canvas'), ctx=pad.getContext('2d');
  const hint=dialog.querySelector('p'), progress=dialog.querySelector('output');
  let grip, finish, drag, key, frame, previous;
  const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
    KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]};
  function stop(){
    key=drag=null;
    cancelAnimationFrame(frame);
    pad.classList.remove('held');
  }
  function close(success){
    stop();
    dialog.close();
    finish(success);
  }
  function draw(missed=false){
    const value=Math.round(100*grip.turn/(grip.path.length-1))+' %';
    const [a,b]=grip.path[grip.turn], [u,v]=grip.path[grip.turn+1];
    const next=u>a?'rechts':v>b?'unten':'oben';
    if(progress.value!==value)progress.value=value;
    const label='Fortschritt '+value+' · Weiter nach '+next;
    if(progress.getAttribute('aria-label')!==label)progress.setAttribute('aria-label',label);
    const difficulty=['','Leicht','Mittel','Schwer','Profi'][grip.grade];
    const message=difficulty+' '+grip.grade+'/4 · '+(missed?'Abgerutscht! Beim Schlüssel weiterziehen.':
      'Schlüssel der Spur entlangziehen oder Pfeiltasten nutzen.');
    if(hint.textContent!==message)hint.textContent=message;
    hint.classList.toggle('missed',missed);
    paint(ctx,grip,missed);
  }
  function move(x,y){
    const turn=grip.turn;
    if(!moveGrip(grip,x,y)){
      stop();
      draw(true);
      return;
    }
    if(gripComplete(grip))return close(true);
    if(turn!==grip.turn){
      sound.play('select');
      if(key){
        // Snap keyboard motion to corners, avoiding a reaction-time test.
        [grip.x,grip.y]=grip.path[grip.turn];
        stop();
      }
    }
    draw();
  }
  pad.addEventListener('pointerdown',event=>{
    if(drag||event.button!==0)return;
    const r=pad.getBoundingClientRect(), scale=pad.width/r.width;
    const x=(event.clientX-r.left)*scale, y=(event.clientY-r.top)*scale;
    if(Math.hypot(x-grip.x,y-grip.y)>Math.max(20,24*scale))return;
    event.preventDefault();
    stop();
    pad.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,fromX:grip.x,fromY:grip.y,scale};
    pad.classList.add('held');
    draw();
  });
  pad.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId)move(drag.fromX+(event.clientX-drag.x)*drag.scale,
      drag.fromY+(event.clientY-drag.y)*drag.scale);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    pad.addEventListener(type,event=>{if(event.pointerId===drag?.id)stop();});
  function step(time){
    const distance=Math.min(40,time-previous)*.16;
    previous=time;
    const [dx,dy]=directions[key];
    move(grip.x+dx*distance,grip.y+dy*distance);
    if(key)frame=requestAnimationFrame(step);
  }
  dialog.addEventListener('keydown',event=>{
    if(!directions[event.code]||event.altKey||event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    if(drag||event.repeat)return;
    stop();
    key=event.code;
    previous=performance.now();
    frame=requestAnimationFrame(step);
  });
  dialog.addEventListener('keyup',event=>{if(event.code===key)stop();});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close(false);});
  dialog.querySelector('button').addEventListener('click',()=>close(false));
  window.addEventListener('blur',stop);
  window.addEventListener('resize',stop);
  return (claim,callback)=>{
    grip=claim;
    finish=callback;
    draw();
    dialog.showModal();
    pad.focus({preventScroll:true});
  };
}
