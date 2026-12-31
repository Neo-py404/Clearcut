import {BLOCK,propsFor,cityRoadWidth,isCityFringe} from './map.mjs';
import {redLight,vacantAt,inverPriority} from './fleet.mjs';
import {distance,groundFits} from './habitat.mjs';
import {onFoot} from './dispatch.mjs';

// Geometry and the walking phase follow the same junctions as the painted
// zebra stripes and the two perpendicular light heads on each lamp post.
export function hasSignal(p) {
  return p.kind==='lamp' && p.z>=-300 && p.z<354 &&
    Math.abs(p.x-Math.round(p.x/BLOCK)*BLOCK)<8 &&
    Math.abs(p.z-Math.round(p.z/BLOCK)*BLOCK)<8;
}
const signals=new Map();
function regulated(i,j) {
  const key=i+','+j;
  if(!signals.has(key)) {
    let found=false;
    for(let a=i-1;a<=i&&!found;a++)for(let b=j-1;b<=j&&!found;b++)
      found=propsFor(a,b).some(p=>hasSignal(p)&&Math.round(p.x/BLOCK)===i&&Math.round(p.z/BLOCK)===j);
    signals.set(key,found);
  }
  return signals.get(key);
}

export function crossingAt(x,z,time,priority=false) {
  const i=Math.round(x/BLOCK),j=Math.round(z/BLOCK),dx=x-i*BLOCK,dz=z-j*BLOCK;
  if(Math.max(Math.abs(dx),Math.abs(dz))>10)return null;
  const roadX=Math.abs(Math.abs(dx)-8.2)<Math.abs(Math.abs(dz)-8.2);
  const along=roadX?dx:dz,across=roadX?dz:dx;
  if(Math.abs(Math.abs(along)-8.2)>1.2)return null;
  const cx=i-Number(roadX&&dx<0),cz=j-Number(!roadX&&dz<0);
  const lane=cityRoadWidth(cx,cz,roadX)/2;
  if(!lane||Math.abs(across)>lane+2.15||isCityFringe(cx,cz)||!regulated(i,j))return null;
  return {roadX,across,lane,center:(roadX?j:i)*BLOCK,red:priority?roadX:redLight(time,!roadX)};
}

function approach(s,c,traffic) {
  const side=Math.sign(c.across);
  for(const sign of [1,-1])for(const offset of [5,3.6,6.4])for(const setback of [1.14,1.96,.56]) {
    const curb=c.center+side*(c.lane+setback);
    const x=c.roadX?s.x+offset*sign:curb,z=c.roadX?curb:s.z+offset*sign;
    if(!groundFits(s,x,z,.4)||!vacantAt(s,x,z,.4,traffic))continue;
    if(s.extraPeople?.some(p=>p.visible&&distance(p,{x,z})<1))continue;
    return {id:'crossing-officer',kind:'police',role:'Verkehrspolizei',name:'Nora',variant:2,adult:true,
      visible:true,pose:'walk',heading:Math.atan2(s.x-x,s.z-z),responder:true,x,z,nextPath:0,
      start:s.time,origin:{x,z},spoken:0};
  }
  return null;
}

export function stepCrosswalk(s,x,z,dt,traffic=[]) {
  s.signal=null;
  if(s.inCar||s.busRide||s.onTrain||s.interior||s.onRoof||s.swimming||s.climb||s.jail||s.arrest||
    s.knockedAt!=null||s.stars||s.defeat||s.altitude>0) {
    s.trafficOfficer=null;
    return;
  }
  const c=s.signal=crossingAt(s.x,s.z,s.time,inverPriority(s));
  if(c?.red&&!s.trafficOfficer&&!(s.nextWarning>s.time)&&Math.hypot(s.x-x,s.z-z)<2) {
    // Only the first step from the kerb counts. A phase change, a spawn in
    // the road or walking parallel to the stripes never creates an offence.
    const before=(c.roadX?z:x)-c.center;
    if(Math.abs(before)>=c.lane && Math.abs(c.across)<c.lane) {
      s.trafficOfficer=approach(s,c,traffic);
      if(s.trafficOfficer)s.nextWarning=s.time+35;
    }
  }
  const a=s.trafficOfficer;
  if(!a)return;
  const gap=distance(s,a);
  if(gap>21||s.time-a.start>13||s.down?.[a.id]){s.trafficOfficer=null;return;}
  if(!a.spoken) {
    const near=onFoot(s,a,s,dt,traffic,3.8,1.95);
    // The officer can also call out from the kerb when a car blocks the path.
    if(near || (s.time-a.start>.95 && gap<12)) {
      a.spoken=s.time;
      a.heading=Math.atan2(s.x-a.x,s.z-a.z);
      a.pose='stand';
      a.path=null;
      s.events.push({type:'subtitle',speaker:'Nora · Verkehrspolizei',person:a.id,
        text:'Hey! Bei Rot bitte warten. Erst bei Grün gehen.'});
    }
  } else if(s.time-a.spoken>3.3) {
    if(onFoot(s,a,a.origin,dt,traffic,2.3,.35)) {s.trafficOfficer=null;return;}
  } else a.heading=Math.atan2(s.x-a.x,s.z-a.z);
  s.responders.push(a);
}
