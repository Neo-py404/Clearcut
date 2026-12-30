import {aimSlope,eyeHeight,blockRay,sight,entrancePose,spinProgress} from './operations.mjs';
import {focusStrength} from './focus.mjs';
import {roadView} from './operation-motorway.mjs';
import {counterPose} from './operation-reflex.mjs';

const {sin,cos,PI}=Math;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const shot=(eye,look,fov=47,roll=0)=>({eye,look,fov,roll});
export const reels={
  zentrale:['Bitte warten','Faustpfand','Wählton','Leitungsprüfung','Letzter Anruf'],
  werft:['Letzte Ausfahrt','Zwischen den Stapeln','Am Haken','Zwölf Tonnen','Ablegen'],
  linie:['Bitte zurücktreten','Anschluss verpasst','Kurzschluss','Durchfahrt','Feierabend'],
  express:['Über dem Tal','Kontrolle auf dem Dach','Kopf einziehen','Freie Fahrt','Vollbremsung'],
  dach:['Über den Dächern','Schwarze Jacken','Im Suchlicht','Am Seil','Sendepause'],
  posten:['Grenzkontrolle','Sperrriegel','Falsche Ausfahrt','Die Direktion','Formular 50']
};
export const reelKinds=['arrival','squad','alarm','twist','extract'];
export function sceneTitle(r){
  if(!r.cine)return '';
  if(r.inver)return r.cine.kind==='lift'?'A7 · Abflug nach Westkai':r.cine.kind==='pickup'?'Rettung · Tobis Helikopter':
    r.cine.kind==='squad'?'Inver · '+r.site.waves[r.team]:'Die Sperre von Inver';
  return reels[r.site.id][reelKinds.indexOf(r.cine.kind)]||'Zu spät';
}
function portrait(r,actor,t,side=1){
  const e=entrancePose(r,actor);
  const u=sin(e.heading),v=cos(e.heading),approach=2.76-.62*smooth(t),dx=.69*side*(1-t);
  return shot([e.x+u*approach+v*dx,1.22+t*.32+e.y,e.z+v*approach-u*dx],
    [e.x,1.54+e.y,e.z],39,-1.6*side*(1-t));
}
function arrival(r,t){
  const id=r.site.id;
  const q=smooth(t/.39);
  if(t<.39){
    if(id==='inver'){
      const x=r.inver.parked;
      // Continue out of the rear-seat shot at the driver's shoulder, then
      // rise over the bonnet to reveal the barrier and the entire arch.
      return shot([(x+3.21)*(1-q)+5.6*q,1.87+q*2.54,-8.15-q*1.24],
        [(x+1.27)*(1-q),1.52+q*3.72,-4.34+q*12.5],49+14*q,-1.55*Math.sin(q*PI));
    }
    if(id==='zentrale')return shot([4.7-q*2.1,5.72-q*4.78,.91+q*5.74],[0,1.73+q*1.15,22],56,-4+q*4);
    if(id==='express')return shot([5.93+q*.94,-2.13+q*6.36,58-9.83*q],[.63,-1.47+2.73*q,48.42-10.7*q],58,2.2-q*3.81);
    if(id==='werft')return shot([-13+9*q,10.7-5.1*q,1+q*6],[1,5,33],54,-1.8+q*2);
    if(id==='linie')return shot([1.7-1.5*q,.46+.47*q,5.2*q],[0,3.25,26],52);
    if(id==='dach')return shot([17-5*q,14-5*q,28+8*q],[0,8.5,40],50,4-3*q);
    return shot([2+6*q,12-6*q,1+8*q],[0,3.1,34],60-q*11,-2+q*2);
  }
  if(t<.76){
    const focus=id==='dach'?r.enemies[0]:id==='werft'?r.enemies[1]:r.enemies[0];
    return portrait(r,focus,(t-.39)/.37,id==='linie'?-1:1);
  }
  const a=smooth((t-.76)/.24);
  return shot([r.x+2.11-a*2.82,1.16+a*.86,r.z-1.45-a*.95],[r.x,1.36,r.z+1.94+4.71*a],44+a*12);
}
function scene(r){
  const c=r.cine,id=r.site.id,t=clamp(c.elapsed/c.duration);
  const f=smooth(t);
  if(c.kind==='pickup'){
    const {x,y,z}=inverFlight(r);
    return t<.56?shot([-12+f*4,5.2+5.2*f,37.5+f*3],[x,y+.45,z],38+8*f,-3+6*f):
      shot([-8.9+f*3.9,2.1+.83*f,41.5+f*.6],[x,y-.29,z],50,-1.2+f*1.2);
  }
  if(c.kind==='arrival')return arrival(r,t);
  if(c.kind==='squad'){
    const e=r.enemies.find(a=>a.team===c.team&&a.health>0&&!a.rope)||r.enemies[0];
    return portrait(r,e,t,-1);
  }
  if(c.kind==='alarm'){
    if(id==='zentrale')return shot([1.62-f,1.02+.82*f,38.55+f*.64],[0,1.49,40.74],38,-3+f*3);
    if(id==='express'){
      const h=r.hazard,side=Math.sign(h.x);
      return shot([side*(5.83-2.5*f),3.29-f*1.57,h.z-7.4+f*1.34],[side*3.55,2.11-f*.58,h.z+3.4*(1-f)],46,3.2*side*f);
    }
    if(id==='werft')return shot([6.5-f*3,2.5+f*4.5,10.6],[.6,6+1.77*f,15.9],51,2-3*f);
    if(id==='linie'){
      const side=Math.sign(r.hazard?.x||-1);
      return shot([side*(8.1+f*1.65),1.75-f*1.12,44.54+f*.19],[side*(11.92-.76*f),2.08-.97*f,48.4],46,-side*(1-f)*4);
    }
    if(id==='dach'){
      const h=r.hazard||r;
      return t<.56?shot([-8+f*4,7.95,34+3*f],[-1.6,10.5,41],46,-3+f*4):
        shot([h.x-3.7+f*2,9.8-f*3,h.z+2.41],[h.x,.4,h.z],51,3-f*3);
    }
    return shot([-18.3-.88*f,1.25-.7*f,44.34+1.14*f],[-23.42,1.59-.36*f,45.65],48-8*f,-2+4*f);
  }
  if(c.kind==='twist'){
    if(id==='zentrale')return t<.52?shot([.27-1.1*f,3+1.2*f,10.22+f*2],[0,1.59,17.21],63,-2+f*4):
      portrait(r,r.enemies.find(e=>e.team===3&&e.health)||r.enemies[3],(t-.52)/.48,-1);
    if(id==='express')return t<.43?shot([1.51-f*3,.58+f,45.2],[0,1.13,47.31],40):
      shot([-6.47+f*1.93,1.71+f*3.37,51.48+f*2.46],[0,.35,44.42],60,1.8-3.4*f);
    if(id==='werft'){
      if(t<.36)return shot([3-f*4,1.64,30.99],[0,2.1+f*3.2,36],62);
      return shot([-4.3+f*3.5,.69+f*1.13,31+f*1.56],[0,4.81-f*3.6,36+f*6],52,-2+f*2);
    }
    if(id==='linie'){
      if(t<.43)return shot([10.21-.94*f,1.16+f*.96,45.37+f*.54],[9.87,1.482,46.65],44);
      return shot([6.51+f*1.64,1.12+f*.81,42.23+f*.76],[8,1.94,47.12],55,2.5-f*2.5);
    }
    if(id==='dach'){
      const e=r.enemies.find(o=>o.role==='chief');
      return t<.72?shot([4-2.1*f,2.3+1.42*(1-f),36+f*1.68],[0,1.67+e.y,41],54-f*13,-2.7+f*2.71):
        portrait(r,e,(t-.72)/.28,-1);
    }
    const chief=r.enemies.find(o=>o.team===4&&o.role==='chief'&&o.health>0)||
      r.enemies.find(o=>o.team===4&&o.health>0);
    if(!chief||t<.46)return shot([4.14-f*1.88,1.22-f*1.74,47.36+f*3.13],[1.67,1.31,52.82],52,2.3-f*5);
    return portrait(r,chief,(t-.46)/.54,-1);
  }
  return shot([r.x+1.9+f,1.1+f*3.8,r.z-1.5+f],[r.x,.64,r.z],51+f*5,4.8*f);
}
// Stage only after the player has reached the exit and confirmed the action.
// Camera, hands, scenery and the object being transferred share one clock.
function exitTake(r,t){
  const f=smooth(t),id=r.site.id;
  const hero={heading:0,y:0,pose:'idle',speed:0};
  if(id==='zentrale'){
    const reach=smooth((t-.18)/.29),turn=smooth((t-.48)/.42);
    Object.assign(hero,{x:-.31,z:39.03+1.21*smooth(t/.25),heading:-2.77*turn,
      pose:t<.23?'walk':'idle',cueProp:t>.32?'radio':null,performance:{act:'radio',t:reach*.56}});
    const view=t<.36?shot([1.36-.51*f,1.03+f*.75,38.09+1.97*f],[0,1.41,40.46],43):
      shot([1.65-2.18*f,1.51+.26*f,37.88-.52*f],[-.17,1.47,40.27],39+f*2,1.36-1.36*f);
    return {hero,view,phone:t<=.32};
  }
  if(id==='werft'){
    const run=clamp(t/.27),arc=clamp((t-.27)/.23),sail=clamp((t-.5)*2);
    const cutter={x:-.67+6.5*sail*sail,y:-1.37+.058*sin(r.time*2.1+t*6.72),z:47.24+3.6*sail*sail,sail};
    const jump=4.19*arc*(1-arc);
    hero.x=.84+(r.x-.84)*(1-run)+6.5*sail*sail;
    hero.z=r.z+(44.31-r.z)*run+2.93*arc+3.6*sail*sail;
    hero.y=jump+arc*(cutter.y+1.66);
    hero.heading=Math.atan2(.84-r.x,44.31-r.z)*(1-smooth(run))+2.22*smooth(sail*2);
    hero.pose=run<1?'run':arc<1?'jump':'idle';
    hero.jumpY=jump;hero.jumpAge=.8*arc;
    hero.landingAge=(t-.5)*3.2;
    if(t>.59)hero.performance={act:'wave',t:clamp((t-.59)/.44)};
    const view=t<.53?shot([5.83-t*2,1.32+t*1.1,44.1+t*7],
      [hero.x,hero.y*.62+.95,hero.z+.22],51,2.83*jump):
      shot([4.82+sail*1.1,2.35+sail*4.16,53.17+sail*5.41],[cutter.x+.23,.84,cutter.z],53,1.7*(1-sail));
    return {hero,cutter,view};
  }
  if(id==='linie'){
    const walk=smooth(t/.46),turn=smooth((t-.37)/.24);
    Object.assign(hero,{x:8,z:44.68+3.19*walk,pose:walk<1?'walk':'idle',heading:PI*turn,cueProp:'case'});
    if(turn===1)hero.performance={act:'nod',t:clamp((t-.61)/.27)};
    const door=1-smooth((t-.68)/.26);
    const view=t<.39?shot([10.95-1.84*walk,.7+.54*walk,45.34-1.61*walk],[hero.x,.99,hero.z+.24],52):
      shot([7.58+.44*f,1.48,44.13+.96*f],[8,1.14+.39*f,47.86],47);
    return {hero,door,view};
  }
  if(id==='express'){
    const pull=smooth((t-.19)/.162);
    Object.assign(hero,{x:0,z:46.47,heading:0,
      performance:{act:'brake',pull,t,grip:smooth(t/.18)*(1-smooth((t-.43)/.18))}});
    const view=t<.41?shot([2.17-f,1.08+f*.89,46.19],[.04,1.26,46.9],43,-2+pull*4):
      shot([-6.83+f*4.28,-2.57+f*4.93,55.71+f*7.51],[0,-1.51+f,46.85],48,1.48*(1-f));
    return {hero,pull,view};
  }
  if(id==='dach'){
    Object.assign(hero,{x:0,z:41.23,heading:2.54+1.45*smooth((t-.49)*2),
      performance:{act:'radio',t:clamp(t*1.22)},cueProp:'radio'});
    const view=t<.53?shot([1.7-f*2.3,1.21,38.68+f],[0,1.48,41.23],39):
      shot([-5.21-6*f,2.02+4*f,30-9*f],[-.62,5.31+5.74*f,41],57,1.6*(1-f));
    return {hero,view};
  }
  const handoff=.51,pass=t>=handoff;
  Object.assign(hero,{x:.578,z:59.38,heading:-PI*.5,cueProp:pass?null:'invoice',
    performance:{act:'nod',t,contact:handoff,transfer:'give'}});
  const partner={id:'dealer',kind:'adult',variant:3,pose:'idle',x:-.578,y:0,z:59.38,heading:PI*.5,
    cueProp:pass?'invoice':null,emotion:'neutral',emotionAge:1,
    performance:{act:pass?'read':'listen',t,contact:handoff,transfer:'take'}};
  const view=t<.34?shot([1.56-f,1.41,56.42+1.44*f],[0,1.38,59.38],43):
    t<.65?shot([.24-.52*f,1.25,57.78],[0,1.26,59.38],38):
    shot([.92-1.04*f,1.59,57.47-.63*f],[-.17-.26*f,1.46,59.38],38);
  return {hero,partner,view};
}
function preview(r,now){
  const t=sin(now*.34);
  if(r.site.id==='zentrale')return shot([.57+t*.32,1.43,7.14],[1.12,1.72,12.62],43,-1.65);
  if(r.site.id==='werft')return shot([12+t*.69,3.27,8],[.9,3.18,24],52);
  if(r.site.id==='linie')return shot([-2.75,1.22,2+t*.88],[3.2,2.23,15],52);
  if(r.site.id==='express')return shot([-6.44+t*.51,1.55+t*1.23,58.1],[4.81,-.21,45.91],56,2.45);
  if(r.site.id==='dach')return shot([4+t,4.4,29],[-.08,5.5,40.9],56);
  return shot([2.01+t*.34,1.21,6.9],[1.93,2.23,14],49);
}

// A rotating two-shot for the kick, an arc around the incoming round for
// the dodge, then follow the outgoing tracer. Keep the two actors on the
// same sides of the screen. Clip every dolly path against the live cover.
function counterView(r,frame){
  const c=r.reflex,pose=counterPose(r),enemy=r.enemies[c.id];
  const {kick,flip,follow,cross,side,h,progress,weight}=pose;
  const u=sin(h),v=cos(h),d=Math.hypot(enemy.x-r.x,enemy.z-r.z);
  const narrow=clamp(1.07-(frame.aspect||1.6));
  const near=kick||follow;
  const t=clamp(pose.fraction*.71+.29*smooth(progress*2));
  const hit=pose.acting&&!kick?smooth((progress-(flip?.42:cross?.41:.27))/.32):0;
  const final=(!c.salvo||c.salvo.index+1===c.salvo.count)&&!(c.partner!=null&&(c.gold||c.linked)&&!c.repeated);
  const followShot=hit&&d>4.34&&final;
  const dist=followShot?hit*(d-1.67):0;
  const drop=enemy.health?0:smooth((r.time-enemy.downAt)/.69);
  const along=near?d*.5:final?1.05+dist:.63;
  const px=r.x+along*u,pz=r.z+along*v;
  const py=near?1.18+.14*pose.arc:1.26+(flip?Math.max(0,pose.y)*.28:0)-.48*drop+
    .89*pose.hurdle-.38*pose.duck-.42*pose.slide*(1-hit);
  const yaw=cross?2.9-(.82-.68*narrow)*t+.48*hit:near?1.13+t*.84:pose.stage===1?2.42-t*.78:2.68-t*1.08+(final?1.04*hit:0);
  const span=near?3.1+(d-1.4)*.78:3.76+(flip?.72:cross?.38:0)+.61*hit+.47*pose.hurdle;
  const radius=span+1.71*narrow;
  const tilt=cross?.44-.49*t-.14*pose.slide+.34*hit:near?.097+sin(t*PI)*.135:pose.stage===1?.78-.3*t:.29-.61*t+hit*(final?.56:.17);
  for(const k of [side,-side,0]){
    const a=h+(k?yaw*k:PI);
    const dx=sin(a),dz=cos(a);
    const low=Math.max(-.99,tilt*radius);
    const dy=low/radius;
    let reach=blockRay(r,px,py,pz,dx,dy,dz,radius).d;
    for(const [p,axis,l,rim] of [[px,dx,-r.site.width/2,r.site.width/2],[pz,dz,.08,r.site.length]]){
      if(p+axis*reach<l||p+axis*reach>rim)reach=Math.min(reach,((axis<0?l:rim)-p)/axis);
    }
    reach-=.19;
    if(reach<radius*.62)continue;
    const x=px+reach*dx,z=pz+reach*dz,y=Math.max(.32,py+dy*reach);
    if(Math.hypot(x-r.x,z-r.z)<1.23||r.enemies.some(o=>o.health&&Math.hypot(o.x-x,o.z-z)<1.18))continue;
    return shot([x,y,z],[px,py,pz],(near?44:51)+(near?43:32)*narrow+13*(1-reach/radius)+(flip?6:0),
      k*(weight*(2.9-5.2*t)+hit*1.87));
  }
  return null;
}
// A bridge dodge stays with the player until their feet touch down. Following
// a fast tracer to its target used to cut the flip off halfway through.
function bridgeDodge(r,frame){
  const pose=counterPose(r),live=playView(r,frame);
  const settle=smooth((pose.progress-.68)/.32);
  const weight=smooth(r.reflex.elapsed/.24)*(1-settle);
  if(weight<.001)return live;
  const arc=pose.acting?sin(PI*pose.progress):0;
  const arm=3.91+arc*.72+clamp(1.05-(frame.aspect??1.6))*1.23;
  const h=eyeHeight(r);
  const dx=live.eye[0]-r.x,dz=live.eye[2]-r.z;
  const initial=Math.atan2(dx,dz);
  const base=live.first?r.heading+PI:initial;
  const bearing=base+pose.side*(.68+.77*arc)*weight;
  const u=sin(bearing),v=cos(bearing);
  const height=1.92+arc*(pose.flip?.53:-.69)-.22*pose.duck;
  const desired=Math.hypot(dx,dz)*(1-weight)+arm*weight;
  const rise=live.eye[1]*(1-weight)+height*weight-h;
  let reach=blockRay(r,r.x,h,r.z,u,rise/desired,v,desired).d;
  for(const [p,a,lo,hi] of [[r.x,u,-r.site.width/2,r.site.width/2],[r.z,v,.06,r.site.length]]){
    if(p+a*reach<lo||p+a*reach>hi)reach=Math.min(reach,((a<0?lo:hi)-p)/a);
  }
  if(reach<desired)reach=Math.max(0,reach-.19);
  if(reach<.41)return live;
  const aim=[r.x+sin(pose.h)*.81,1.28+arc*(pose.flip?.91:.02)+.76*pose.hurdle-.42*pose.slide,r.z+cos(pose.h)*.81];
  const eye=[r.x+u*reach,h+rise*reach/desired,r.z+v*reach];
  const look=aim.map((n,i)=>n*weight+live.look[i]*(1-weight));
  const fov=live.fov*(1-weight)+(55+8*arc+23*(1-reach/desired))*weight;
  return {...shot(eye,look,fov,pose.side*weight*(1.5-4*arc)),first:reach<1.03};
}

// Both camera and model use this flight path, including the reduced-motion shot.
export function inverFlight(r){
  if(r.cine?.kind==='lift'){
    const t=r.stillCuts?.53:clamp(r.cine.elapsed/r.cine.duration);
    const lift=clamp((t-.29)/.71)**2;
    return {x:1.22+lift*3.9,y:3.37+lift*6.9,z:50+lift*2.7,yaw:0};
  }
  // Start outside the far skyline during Brandt's wave. Continue from
  // that exact point when the last guard drops, even on a very fast clear.
  const arriving=r.inver.arrival===null,pickup=r.cine?.kind==='pickup';
  const t=arriving?0:pickup?r.stillCuts?.58:clamp(r.cine.elapsed/r.cine.duration):1;
  const lead=r.clock-r.inver.approachAt+(pickup?r.cine.elapsed:0);
  const approach=1-smooth(lead/7.6),a=1-smooth(t);
  const bob=r.stillCuts||arriving?0:sin((r.clock-r.inver.arrival)*2.2)*.09;
  return {x:1.22+(7.6+approach*14)*a,y:3.37+(10.6+approach*24)*a+bob,z:50+(7.4+approach*91)*a,yaw:-23*a};
}

export function viewShot(r,frame){
  frame.outro=null;
  if(r.drive)return roadView(r.drive,r.stillCuts,r.first,frame.precise);
  if(frame.preview)return preview(r,r.stillCuts?0:frame.time);
  if(r.reflex&&!r.stillCuts&&r.cutMode!=='off'){
    if(r.inver&&!['kick','follow'].includes(r.reflex.kind))return bridgeDodge(r,frame);
    const take=counterView(r,frame);
    if(take)return take;
  }
  if(frame.replay&&!r.stillCuts){
    const clip=frame.replay,e=r.enemies[clip.actor],age=r.clock-clip.at;
    if(e&&age>-.086){
      // Cut to the actual opponent. Stay outside the scenery even if the
      // encounter ended against a pillar, truck or metro door.
      const f=smooth((age+.086)/1.34),a=Math.atan2(r.x-e.x,r.z-e.z);
      const fall=clamp((r.time-(e.downAt??r.time))/.69);
      const y=1.32-fall*.86;
      for(const side of [e.fallSide,-e.fallSide,0]){
        const phi=a+side*(.92-f*.38),u=sin(phi),v=cos(phi);
        const d=blockRay(r,e.x,y,e.z,u,.31+f*.13,v,3.65+f).d-.19;
        if(d<1.93)continue;
        const eye=[e.x+u*d,y+d*(.31+f*.13),e.z+v*d];
        if(Math.abs(eye[0])>=r.site.width*.5||eye[2]<0||eye[2]>r.site.length)continue;
        if(r.enemies.some(o=>o!==e&&o.health&&Math.hypot(o.x-eye[0],o.z-eye[2])<1))continue;
        return shot(eye,[e.x-.41*fall*sin(a),y,e.z-.41*fall*cos(a)],53-4*f,-3*side*(1-f));
      }
    }
  }
  if(r.cine){
    if(r.cine.kind==='lift'){
      const t=r.stillCuts?.53:clamp(r.cine.elapsed/r.cine.duration);
      const {x,y,z}=inverFlight(r),grip=smooth(t/.28),widen=smooth(t);
      frame.outro={hero:{pose:'climb',heading:PI/2,
        x:r.x*(1-grip)+(x-1.63)*grip,y:Math.max(0,y-3.37),z:r.z*(1-grip)+(z-.32)*grip}};
      return shot([-3.32-widen*7.63,1.06+widen*3.14,47.82-widen*5.6],
        [x-1.1,y-2.26+1.83*widen,z],51+4*widen,2*widen);
    }
    if(r.inver&&r.cine.kind==='arrival'&&!r.stillCuts){
      const f=smooth(r.cine.elapsed/1.62),arc=Math.sin(PI*clamp((f-.26)/.62));
      const x=r.inver.parked+1.34,z=-4.34;
      frame.outro={hero:{pose:arc>.02?'jump':'run',heading:Math.atan2(-x,r.z-z),
        x:x*(1-f),z:z+(r.z-z)*f,y:arc*1.43,jumpY:arc*1.43,jumpAge:.8*clamp((f-.26)/.62),speed:6}};
      if(f>=1)frame.outro=null;
    }
    if(r.cine.kind==='extract'){
      frame.outro=exitTake(r,r.stillCuts?.58:clamp(r.cine.elapsed/r.cine.duration));
      return frame.outro.view;
    }
    if(r.stillCuts){
      const c={...r.cine,elapsed:r.cine.duration*.58};
      return scene({...r,cine:c});
    }
    if(r.inver&&r.cine.elapsed>r.cine.duration*.76){
      // Match cut to the current shoulder/eye and ease out on the same
      // bearing. Use the live, cover-tested arm instead of a canned angle.
      const live=playView(r,frame),actor=[r.x,eyeHeight(r),r.z];
      const close=1-smooth((r.cine.elapsed/r.cine.duration-.76)/.24);
      const f=close*(live.first?0:.36);
      live.eye=live.eye.map((v,i)=>v+(actor[i]-v)*f);
      live.fov-=close*(live.first?13:7);
      return live;
    }
    return scene(r);
  }
  return playView(r,frame);
}
function playView(r,frame){
  const facing=r.inver?null:r.reflex;
  const u=sin(facing?.heading??r.heading),v=cos(facing?.heading??r.heading),h=eyeHeight(r),s=facing?-.04:aimSlope(r);
  const f=r.stillCuts?0:focusStrength(r);
  const roll=r.stillCuts?0:sin(PI*clamp((r.rollUntil-r.clock)/.423));
  const kick=r.stillCuts?0:Math.sin(PI*clamp((r.time-r.lastShot)/(r.life.item==='mg'?.087:.18)));
  const shock=r.stillCuts?0:sin(PI*clamp((r.clock-r.hitAt)/.19));
  const target=[r.x+u*12,h+12*s,r.z+v*12];
  const spin=r.stillCuts?0:sin(PI*spinProgress(r));
  const stumble=r.inver&&!r.stillCuts?sin(PI*clamp((r.clock-r.inver.closeAt)/1.7)):0;
  const bank=roll*8*(r.rollDir||0)+f*(r.leap?.side||0)*4.6+shock*1.4+spin*3*(r.leap?.spin?.side||0)-stumble*5;
  if(r.first&&(!r.leap||r.stillCuts)&&!facing){
    return {...shot([r.x,h,r.z],target,(frame.precise?46:67)-kick*.96,bank),first:true};
  }
  // Pull the view in along the actual shoulder-to-eye ray. The avatar can
  // approach a wall without exposing its back or losing the sight line.
  const narrow=clamp(1-(frame.aspect??1.6));
  const back=2.7+f*1.24+roll*.64+narrow*.91+spin*.6,shoulder=(-.91-f*.99-spin*.78)*(1-narrow*.54);
  const dx=-u*back-v*shoulder,dz=-v*back+u*shoulder;
  const dy=.53-s*1.98-f*.57+roll*.56-spin*.52;
  const length=Math.hypot(dx,dz);
  let reach=blockRay(r,r.x,h,r.z,dx/length,dy/length,dz/length,length).d;
  for(const [a,b,lo,hi] of [[r.x,dx,-r.site.width/2,r.site.width/2],[r.z,dz,.06,r.site.length]]){
    if(a+b<lo||a+b>hi)reach=Math.min(reach,length*((b<0?lo:hi)-a)/b);
  }
  const q=clamp((reach-.16)/length);
  if(q<.54)return {...shot([r.x,h,r.z],target,65,bank),first:true};
  return shot([r.x+dx*q,h+dy*q,r.z+dz*q],target,(frame.precise?39:55)+f*8+roll*4+spin*3-kick*.91+18*narrow,bank);
}
export function operationCamera(pc,camera){
  const p=new pc.Vec3();
  function project(x,y,z){
    const pos=camera.getPosition(),f=camera.forward;
    const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;
    if(dx*f.x+dy*f.y+dz*f.z<.12)return null;
    const point=camera.camera.worldToScreen(p.set(x,y,z),undefined,1,1);
    return {x:point.x,y:point.y};
  }
  function update(r,frame){
    frame.aspect=camera.camera.aspectRatio||1.6;
    const {eye,look,fov,roll,first}=viewShot(r,frame);
    // Preserve depth precision for signs and road markings up to 4 km
    // from origin. Restore the close-up plane for first-person combat.
    const near=r.drive?(first?.26:.72):.071;
    if(camera.camera.nearClip!==near)camera.camera.nearClip=near;
    camera.setPosition(...eye);
    camera.lookAt(...look);
    if(roll&&!r.stillCuts)camera.rotateLocal(0,0,roll);
    camera.camera.fov=fov+clamp(1-frame.aspect)*(frame.preview||r.cine?23:first?14:0);
    frame.first=!!first;
    frame.aim=sight(r);
    frame.reticle=project(frame.aim.x,frame.aim.y,frame.aim.z);
  }
  return {project,update};
}
