import { drainStart, galleries, junctionAt, junctions, shafts, shelters } from './underworks.mjs';

const el=id=>document.getElementById(id);
const label=(node,value)=>{if(node.textContent!==value)node.textContent=value;};

const opened=new WeakSet();
export function undergroundHud(state,guard,play,showPlan){
  const plan=el('sewer-plan');
  el('hud').classList.toggle('drain-shot',state.jail?.transition?.kind==='burrow'||
    state.unit==='tunnel'&&(!!state.jail?.transition||!!state.shaftMove));
  plan.hidden=state.unit!=='tunnel' || !!state.jail?.transition || !!state.shaftMove;
  if(!plan.hidden){
    livePlan(plan,state);
    const custody=state.jail;
    if(custody && showPlan && !opened.has(custody)){
      opened.add(custody);
      // Wait for both the escape film and any still insert to release input.
      queueMicrotask(()=>{
        if(state.jail===custody && state.unit==='tunnel' && !state.jail.transition && !showPlan())opened.delete(custody);
      });
    }
    const ref=junctionAt(state)?.code||'';
    if(plan.dataset.code!==ref) {
      plan.dataset.code=ref;
      label(plan.querySelector('span'),ref?'Skizze · '+ref:'Skizze');
    }
  }
  const panel=el('cell-watch'),c=state.jail;
  const alert=guard&&(guard.guardWarning||guard.guardActive);
  if(alert&&!panel.classList.contains('guard-alert'))play('notice');
  panel.classList.toggle('guard-alert',!!alert);
  panel.classList.toggle('wall-work',!!guard?.wallWork);
  panel.classList.toggle('digging',!!c?.digging);
  if(c?.digging)panel.style.setProperty('--dug',(100*c.dug/60).toFixed(1)+'%');
}

// Keep the normal interaction and keyboard path. Only one timing rail is
// measured and painted, so a tap on the large rail hits the displayed beat.
export function fileHud(s,active) {
  const pulse=el('file-pulse'),bar=el('timing');
  const show=active?.id==='cell:file';
  if(!show){
    if(!pulse.hidden){
      pulse.hidden=true;
      const detail=el('interaction-detail');
      detail.parentElement.insertBefore(bar,detail);
    }
    return;
  }
  const guide=el('file-tip');
  if(pulse.hidden){
    pulse.insertBefore(bar,guide);
    pulse.hidden=false;
  }
  const c=s.jail,ready=c.elapsed>=c.nextStroke;
  const hit=Math.abs(active.target-active.meter)<=active.tolerance;
  pulse.classList.toggle('gold-hit',ready&&hit);
  label(el('file-score'),c.scores+' / 6');
  label(guide,!ready?'Feile zurückziehen':hit?'Jetzt tippen · E':'Auf Gold warten');
}

const ink='#263e4b',water='#13616c',crimson='#b52935',ochre='#f9bb44';
const W=762,H=640,unit=47;
const point=p=>[W/2-p.x*unit/14,H/2-(p.z+6)*unit/14];
let paper,lastPosition;
function livePlan(plan,s){
  let canvas=plan.querySelector('canvas');
  if(!canvas){
    canvas=document.createElement('canvas');
    canvas.width=360;canvas.height=224;
    canvas.setAttribute('aria-hidden','true');
    plan.prepend(canvas);
    paper=document.createElement('canvas');
    paper.width=2*W;paper.height=2*H;
    drawPaper(paper,{},null,false);
  }else if(lastPosition && Math.abs(s.x-lastPosition.x)+Math.abs(s.z-lastPosition.z)<.045 &&
    Math.abs(s.heading-lastPosition.heading)<.015)return;
  lastPosition={x:s.x,z:s.z,heading:s.heading};
  // The crop uses precisely the printed coordinates and ink of the folded map.
  // No route finder, destination arrow or guard position is shared with it.
  const [x,y]=point(s),w=248,h=154;
  const left=Math.min(W-w,Math.max(0,x-w/2)),top=Math.min(H-h,Math.max(0,y-h/2));
  const g=canvas.getContext('2d');
  g.drawImage(paper,2*left,2*top,2*w,2*h,0,0,canvas.width,canvas.height);
  g.save();
  g.translate((x-left)*canvas.width/w,(y-top)*canvas.height/h);
  g.rotate(-s.heading);
  g.lineWidth=4;g.strokeStyle='#fffae9';g.fillStyle=crimson;
  g.beginPath();g.moveTo(0,-22);g.lineTo(-10,-4);g.lineTo(10,-4);g.closePath();g.fill();g.stroke();
  g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.fill();g.stroke();
  g.restore();
}
function drawPaper(canvas,s,chosen,zoom){
  const g=canvas.getContext('2d');
  const inside=s.unit==='tunnel',centre=point(chosen|| (inside?s:drainStart));
  const scale=zoom?1.94:1;
  const origin=(size,v)=>Math.min(0,Math.max(size-size*scale,size/2-v*scale));
  const x0=origin(W,centre[0]),y0=origin(H,centre[1]);
  let seed=29133;
  const noise=()=>((seed=seed*16807%2147483647)/2147483647-.5);
  g.setTransform(2,0,0,2,0,0);
  g.fillStyle='#f4dfad';g.fillRect(0,0,W,H);
  for(let i=0;i<2800;i++){
    g.fillStyle=i%2?'#9d74462a':'#fffdf239';
    g.fillRect((.5+noise())*W,(.5+noise())*H,2.1+noise(),1);
  }
  for(const x of [W/3,2*W/3]) {
    const crease=g.createLinearGradient(x-31,0,x+17,0);
    crease.addColorStop(0,'#83562d00');crease.addColorStop(.62,'#83562d38');
    crease.addColorStop(.65,'#fffceb5d');crease.addColorStop(1,'#fffceb00');
    g.fillStyle=crease;g.fillRect(x-31,0,48,H);
  }
  g.translate(x0,y0);g.scale(scale,scale);
  g.lineCap=g.lineJoin='round';
  const line=(x,y,X,Y,w,color,f=0)=>{
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo((x+X)/2+noise()*f,(y+Y)/2+noise()*f,X,Y);
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  };
  const text=(txt,x,y,size,color=ink)=>{
    g.fillStyle=color;g.font='bold '+size+'px ui-monospace, monospace';
    g.textAlign='center';g.textBaseline='middle';g.fillText(txt,x,y);
  };
  const ring=(x,y,r,w,color)=>{
    g.beginPath();g.ellipse(x,y,r,r*.91,-.31,0,Math.PI*2);
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  };
  for(let i=0;i<15;i++){
    const x=W/2+(i-7)*unit;
    line(x,27,x,H-27,1,'#428a9636');
    for(const y of [15,H-15])text(String.fromCharCode(65+i),x,y,18);
  }
  for(let j=0;j<13;j++){
    const y=H/2+(j-6)*unit;
    line(27,y,W-27,y,1,'#428a9636');
    for(const x of [16,W-16])text(String(j+1),x,y,18);
  }
  // Two ink passes followed by a centre wash leave the curved outlines
  // connected at every junction, including the close-up view.
  for(const [width,color] of [[10,ink],[7,water],[3,'#b1d0bc']]) {
    for(const [a,b] of galleries)line(...point(a),...point(b),width,color,3);
  }
  for(const m of shafts){
    const [x,y]=point(m.source);
    g.save();g.translate(x,y);g.rotate(noise()*.19);
    g.fillStyle=ochre;g.fillRect(-10,-11,20,22);
    for(const side of [-6,6])line(side,-9,side,9,2.9,ink,1);
    for(const row of [-6,0,6])line(-6,row,6,row,2.5,ink,2);
    g.restore();
  }
  for(const {post} of shelters){
    const [x,y]=point(post);
    ring(x,y,10,4,ink);
    g.fillStyle='#9ce4c3';g.beginPath();g.arc(x,y,9,0,Math.PI*2);g.fill();
    text('?',x,y+1,17);
  }
  const [x,y]=point(drainStart);
  g.fillStyle=ink;g.fillRect(x-11,y-11,22,22);
  text('B',x,y+1,17,'#fff7da');
  if(chosen)ring(...point(chosen),16,3,water);
  if(inside){
    const [px,py]=point(s);
    g.fillStyle='#fff6db';g.beginPath();g.arc(px,py,7,0,Math.PI*2);g.fill();
    g.fillStyle=crimson;g.beginPath();g.arc(px,py,4,0,Math.PI*2);g.fill();
    ring(px,py,18,3,crimson);
    ring(px+1.5,py-1.6,16.7,1.3,crimson);
  }
  return (x,y)=>[(x-x0)/scale,(y-y0)/scale];
}

export function mountPlan(body,state) {
  const wrap=document.createElement('section');
  wrap.className='folded-plan';
  const canvas=document.createElement('canvas');
  canvas.width=W*2;canvas.height=H*2;
  canvas.setAttribute('aria-label','Handskizze von Westkai. Rot ist dein Standort, Gold sind Leitern, Fragezeichen sind Gespräche, B ist Trakt B.');
  const legend=document.createElement('div');
  const status=document.createElement('output');
  const zoomButton=document.createElement('button');
  zoomButton.type='button';zoomButton.className='game-button';
  const step=document.createElement('select');
  step.setAttribute('aria-label','Schacht oder Gespräch auf dem Plan zeigen');
  step.add(new Option('Ort wählen',''));
  for(const {name,post} of shelters)step.add(new Option('? '+name+' · '+post.code,post.code));
  for(const m of [...shafts].sort((a,b)=>a.label.localeCompare(b.label,'de',{numeric:true}))){
    step.add(new Option(m.label,m.code));
  }
  legend.append(status,step,zoomButton);
  wrap.append(canvas,legend);body.append(wrap);
  let zoom=false,chosen=null,convert;
  function draw(){
    convert=drawPaper(canvas,state,chosen,zoom);
    label(zoomButton,zoom?'Ganz':'Lupe');
    zoomButton.setAttribute('aria-pressed',String(zoom));
    const local=shelters.find(h=>h.post===chosen);
    step.value=chosen?.shaft?.code||local?.post.code||'';
    label(status,local?local.name+' · '+chosen.code:chosen===drainStart?'B · Trakt B':chosen?(chosen.shaft?'Leiter · '+chosen.shaft.label:'Gang · '+chosen.code):
      (state.unit==='tunnel'?'Rot · Du   ':'')+'Gold · Leiter');
  }
  canvas.addEventListener('click',event=>{
    const rect=canvas.getBoundingClientRect();
    const [x,y]=convert((event.clientX-rect.left)*W/rect.width,(event.clientY-rect.top)*H/rect.height);
    chosen=junctions.find(n=>{const [a,b]=point(n);return Math.hypot(x-a,y-b)<23;})||null;
    draw();
  });
  step.addEventListener('change',()=>{
    chosen=junctions.find(n=>n.code===step.value)||null;
    draw();
  });
  zoomButton.addEventListener('click',()=>{zoom=!zoom;draw();});
  draw();
}
