import {closeUp} from './close-up.mjs';
import {workIcon} from './shift-art.mjs';
import {sign} from './city-art.mjs';
import {HOME_ID} from './map.mjs';
import {exercise,exerciseTiming} from './living.mjs';

const dark=0x142136,steel=0x7599ad,iron=0x35435f,red=0xe45849,cream=0xf2d8a0;
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
const sides=[-1,1];

function room(g,home){
  g.box(0,-.14,0,18,.14,16,0x494159);
  for(let i=-5;i<=5;i++){
    g.floor(i,.003,0,.015,10,iron);
    g.floor(0,.005,i,11,.015,iron);
  }
  g.floor(0,.01,.05,2.43,2.31,0x252e45);
  g.floor(0,.011,.04,2.06,2.27,0x333a52);
  g.floor(0,.015,.07,1.31,1.96,0x26273a);
  g.box(-2.65,0,0,.18,5,10,home?0x7b5253:0x215a64);
  g.box(.5,0,-2.3,12,5,.2,home?0x995f58:0x325677);
  g.box(.5,0,-2.18,12,1.25,.05,home?0x543642:0x203659);
  g.box(-2.49,1.22,0,.09,.056,10,cream);
  g.box(.5,1.22,-2.11,12,.056,.05,cream);
  for(const z of [-1.41,-.18,1.05]){
    g.box(-2.44,1.35,z,.12,1.73,1.18,iron);
    g.box(-2.36,1.42,z,.09,1.59,1.059,0xf4996b);
    g.box(-2.30,2.05,z,.025,.94,1.059,0xffd692);
    for(let i=0;i<6;i++)g.box(-2.274,1.42,z-.439+i*.174,.014,.05+(i*7%11)*.039,.17,i%2?0xb56464:0x8b4d6c);
    g.box(-2.26,1.39,z,.034,1.74,.055,dark);
    g.box(-2.25,2.44,z,.04,.054,1.15,dark);
  }
  g.box(-1.19,1.51,-2.1,2.21,.84,.072,dark);
  sign(g,-1.19,1.84,-2.046,home?'WESTKAI':'DOCKSIDE',.061,cream,1);
  g.box(-1.64,1.664,-2.031,.72,.063,.03,red);
  g.box(-.74,1.664,-2.031,.72,.063,.03,red);
  for(let j=0;j<3;j++) {
    const x=.41+j*.75;
    g.box(x,0,-1.81,.72,2.42,.56,iron);
    g.box(x,.12,-1.52,.65,2.19,.043,home?0xbc7966:j===1?0x278d87:0x46768b);
    for(const h of [1.91,1.99,2.07])g.box(x,h,-1.49,.34,.026,.015,dark);
    g.box(x-.213,.93,-1.48,.061,.247,.044,cream);
  }
  for(const z of [-.51,.37]){
    g.box(0,.02,z,.69,.081,.158,dark);
    g.box(0,.074,z,.12,.334,.13,steel);
  }
  g.box(0,.3,-.044,.13,.099,1.19,iron);
  g.box(0,.36,-.071,.539,.075,1.25,dark);
  g.box(0,.426,-.071,.528,.048,1.245,red);
  for(const side of sides){
    const x=side*.503;
    g.box(x,.013,-.49,.133,.09,.503,dark);
    g.box(x,.101,-.492,.088,.91,.091,steel);
    g.box(x,.818,-.49,.108,.24,.12,dark);
    g.box(x,.945,-.417,.112,.061,.157,red);
    g.box(x,.994,-.348,.112,.044,.024,red);
    for(let k=0;k<5;k++)g.box(x,.49+k*.079,-.443,.037,.031,.017,dark);
    g.box(side*.136,.481,-.473,.071,.015,.25,0xfcba74);
    g.floor(side*.163,.024,.723,.407,.337,0x1d2335);
  }
  g.box(-1.112,.011,.47,.139,.31,.148,0x77c2b6);
  g.box(-1.112,.32,.47,.082,.065,.107,0xd14d4d);
  g.box(-1.112,.11,.47,.144,.091,.153,cream);
}

function barbell(g){
  g.box(0,-.022,0,1.986,.044,.044,0xcdd8de);
  for(const s of sides){
    g.box(s*.323,-.026,0,.254,.052,.052,iron);
    g.box(s*.616,-.044,0,.082,.088,.088,cream);
    for(const [u,r,c] of [[.716,.221,dark],[.791,.215,0x344565],[.866,.166,red]]){
      const x=s*u;
      const point=(i,side)=>[x+side*.035,r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6)];
      for(let i=0;i<12;i++){
        g.quad(point(i,-1),point(i+1,-1),point(i+1,1),point(i,1),i%3===0?iron:c);
        for(const side of sides){
          const center=[x+side*.035,0,0];
          g.quad(center,point(i,side),point(i+side,side),center,c);
        }
      }
    }
    g.box(s*.923,-.062,0,.059,.124,.124,dark);
  }
}

// Solve a two-link arm in the sagittal plane for the actual bar position.
// At full reach the weight remains within the combined length of both bones.
export function pressPose(b,lean,barY,barZ){
  const p=-Math.PI*.5*lean;
  b.hips.y=.608;
  b.hips.z=.24;
  b.hips.pitch=p;
  b.hips.yaw=b.hips.roll=0;
  b.head.pitch=.087*lean;
  b.head.yaw=.19*(1-lean);
  b.chest.pitch=b.chest.yaw=b.chest.roll=b.head.roll=0;
  const up=barY-b.hips.y-.425*Math.cos(p),ahead=barZ-b.hips.z-.425*Math.sin(p);
  const a=.246,bone=.243,d=Math.min(.488,Math.max(.041,Math.hypot(up,ahead)));
  const bend=Math.acos((d*d-a*a-bone*bone)/(2*a*bone));
  const elbow=-bend;
  const lift=-Math.PI+Math.atan2(ahead,up)+Math.atan2(bone*Math.sin(bend),a+bone*Math.cos(bend))-p;
  const reach=ease((lean-.64)/.36);
  for(const s of sides){
    const arm=b['arm'+s],fore=b['elbow'+s],thigh=b['thigh'+s],shin=b['shin'+s];
    thigh.pitch=-1.166-p;
    thigh.roll=.195*s;
    shin.pitch=1.365;
    b['foot'+s].pitch=-.199;
    arm.roll=fore.roll=fore.yaw=arm.yaw=0;
    arm.pitch=(-.48-.71*lean)*(1-reach)+lift*reach;
    fore.pitch=-.76*(1-reach)+elbow*reach;
  }
}

export function pressMotion(t,start,good,finished,still){
  const lean=still?1:ease(t/.91);
  const grip=still?1:ease((t-.95)/.49);
  const age=t-start;
  const push=ease(age/.34);
  const putBack=finished?ease((age-.55)/.42):0;
  const high=push*(1-ease((age-.44)/.448));
  const amount=grip*(1-putBack);
  const pulse=finished?push:high;
  return {lean:lean*(1-(still?0:ease((age-1.15)/.7))*Number(finished)),
    y:1.033+amount*(-.190+(good?.234:.076)*pulse),
    z:-.407+amount*(.311-.062*pulse),height:pulse};
}

export function pressStage(view,outfit,home){
  const stage=closeUp(view,'Bankdrücken',g=>room(g,home),{...outfit,accessory:4});
  const {model,eye,camera,canvas}=stage;
  const bar=stage.prop('Hantel',barbell);
  model.heading=0;model.y=0;model.groundShadow=true;
  return {
    animate(t,f){
      const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
      const arm=Math.max(1,1.02/aspect);
      eye.x=arm*(1.88-f.lean*.71);
      eye.z=arm*(2.11-.538*f.lean);
      camera.setPosition(eye.x,.7+arm*(1.21+f.lean*.68)+f.height*.094,eye.z);
      camera.lookAt(0,.658+.192*(1-f.lean),.02);
      bar.setPosition(0,f.y,f.z);
      model.pressPose=b=>pressPose(b,f.lean,f.y,f.z);
      stage.render(t);
    },
    dispose:stage.dispose
  };
}

export function mountPress(tools,{world,effect},point){
  const {state:s,body,node,heading,button,changed,close}=tools;
  const menu=body.closest('dialog');
  menu.classList.add('press-room');
  heading.textContent='Bankdrücken';
  const still=s.stillCuts||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage=world.pressRoom(s.outfit,s.interior===HOME_ID);
  const board=node('div',null,'press-board'),track=node('div',null,'press-track');
  const target=node('i'),pin=node('b');
  const meter=node('div',null,'press-counter'),result=node('div','Gold treffen','press-result');
  result.setAttribute('role','status');
  const discs=Array.from({length:5},()=>node('i'));
  const score=node('strong');
  meter.append(...discs,score);
  const tap=button('Drücken',act,null,'gold press-push');
  tap.prepend(workIcon('weight'));
  tap.disabled=true;
  track.append(target,pin);
  board.append(meter,result,track,tap);
  body.append(board);
  let time=0,last=0,raf,t0=-12,start=still?.21:1.46,timing,good=false,complete=false,quit=false;
  const baseline=s.life.strength;
  let sat=still,gripped=false,racked=false;
  function act(){
    if(tap.disabled||quit||!menu.open)return;
    if(complete){ close();return; }
    t0=time;
    tap.disabled=true;
    good=Math.abs(timing.target-timing.meter)<=timing.tolerance;
    board.dataset.grade=good?'success':'miss';
    if(good){
      exercise(s,{...point,...timing,onBench:true});
      complete=s.life.lifts===0;
      changed();
    }
    effect?.(good?'bench-lift':'bench-slip');
    result.textContent=complete?(baseline===s.life.strength?'In Topform':'Kraft +1'):(good?'Sauber!':'Knapp daneben');
    if(complete){
      tap.replaceChildren(document.createTextNode('Aufstehen'));
      track.hidden=true;
    }
    refresh();
  }
  function refresh(){
    const n=complete?5:s.life.lifts;
    discs.forEach((i,k)=>i.classList.toggle('done',k<n));
    score.textContent=n+'/5';
    meter.setAttribute('aria-label',n+' von fünf Wiederholungen');
  }
  function press(e){
    if(e.key.toLowerCase()!=='e'&&e.code!=='Space')return;
    if(e.key===' '&&e.target.closest('button')&&e.target!==tap)return;
    e.preventDefault();
    if(!e.repeat)act();
  }
  function frame(now) {
    if(quit)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden){last=0;return;}
    if(now-last<24)return;
    if(last)time+=Math.min(.13,(now-last)/1000);
    last=now;
    const age=time-t0;
    // Key sounds to the same motion clock, including when the tab is hidden.
    if(!sat&&time>=.32){sat=true;effect?.('bench-seat');}
    if(!gripped&&time>=(still?.05:1.04)){gripped=true;effect?.('bench-grip');}
    if(complete&&!racked&&age>=(still?.48:.89)){
      racked=true;
      effect?.('bench-rack');
      effect?.('tuned');
    }
    const ready=time>=start&&age>=(complete?(still?.85:1.89):.944);
    tap.disabled=!ready;
    if(!complete&&ready){
      const phase=(time-Math.max(start,t0+.944))*2.71;
      timing=exerciseTiming(phase,s.life.lifts,s.life.strength);
      target.style.left=(timing.target-timing.tolerance)*100+'%';
      target.style.width=timing.tolerance*200+'%';
      pin.style.left=timing.meter*100+'%';
      if(board.dataset.grade) {
        result.textContent='Gold treffen';
        delete board.dataset.grade;
      }
      board.classList.toggle('now',Math.abs(timing.target-timing.meter)<=timing.tolerance);
    }else board.classList.remove('now');
    stage.animate(time,pressMotion(time,t0,good,complete,still));
  }
  refresh();
  menu.addEventListener('keydown',press);
  raf=requestAnimationFrame(frame);
  return ()=>{
    quit=true;
    cancelAnimationFrame(raf);
    menu.removeEventListener('keydown',press);
    stage.dispose();
    menu.classList.remove('press-room');
  };
}
