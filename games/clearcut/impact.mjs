// Local coordinates mirror the standing cast. Once the hips settle, the
// head lies behind the hips and the feet point in the actor's facing direction.
// Re-projecting the ray keeps follow-up hits on the part under the reticle.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const crown=48;
const directions=[-1,1];

export function detailedImpact(s,a){
  return s.rating==='brutal'&&s.graphicHits!==false&&!s.stillCuts&&
    a?.adult===true&&!a.family&&!a.animal&&!a.responder&&!a.protected&&!a.teacher&&
    !a.storyActor&&!a.beast&&a.kind!=='medic'&&a.kind!=='child';
}

// Returns coordinates relative to the floor under the actor, not a world
// point. Ray height at the root is allowed to be below the surface if the
// ray hit the near edge of a prone figure first.
export function contactPoint(ray,a,height,drop,prone=false){
  const sx=Math.sin(ray.heading),sz=Math.cos(ray.heading);
  const facing=a.heading||0,ax=Math.sin(facing),az=Math.cos(facing);
  const offset=(ray.x-a.x)*sz-(ray.z-a.z)*sx;
  const atSide=offset*(sz*az+sx*ax);
  const across=sx*az-sz*ax;
  const sign=atSide<-.018?-1:atSide>.018?1:across>0?-1:1;
  if(!prone){
    const lateral=clamp(atSide,-.33,.33);
    const zone=height<.805?'leg':height>1.397?'head':
      height<1.34&&Math.abs(atSide)>.226?'arm':'chest';
    return {zone,side:sign,x:lateral*az,z:-lateral*ax,y:clamp(height,.12,1.793)};
  }
  // Test the actual sloping ray against a handful of overlapping low
  // volumes instead of placing every prone hit on an upright shin.
  let best=Infinity,result=null;
  function sample(zone,x,z,y,rx,rz,ry){
    const mx=x*az+z*ax,mz=-x*ax+z*az;
    const mx0=(offset*sz-mx)*az-(-offset*sx-mz)*ax;
    const mz0=(offset*sz-mx)*ax+(-offset*sx-mz)*az;
    const along=sz*az+sx*ax;
    const travel=(drop*(height-y)/ry**2-across*mx0/rx**2-along*mz0/rz**2)/
      ((across/rx)**2+(along/rz)**2+(drop/ry)**2);
    const error=((mx0+travel*across)/rx)**2+((mz0+travel*along)/rz)**2+
      ((height-y-drop*travel)/ry)**2;
    if(error>=best)return;
    best=error;
    result={zone,side:Math.abs(x)>.05?Math.sign(x):sign,x:mx,z:mz,y,error};
  }
  sample('head',0,-.776,.227,.315,.317,.29);
  sample('chest',0,-.191,.207,.327,.455,.285);
  for(const side of directions){
    sample('arm',.407*side,-.208,.195,.179,.375,.205);
    sample('leg',.17*side,.47,.131,.211,.432,.226);
  }
  return result;
}

export function impactPiece(s,actor,shot){
  if(!detailedImpact(s,actor))return;
  // The warehouse's first airborne beat drops a sleeve. The second officer
  // loses a boot and the radio. Neither beat may advance on its own.
  if(actor.raidOfficer&&s.leap)return actor.id==='kanal-1'?'boot':'arm';
  if(shot.zone==='leg')return 'boot';
  if(shot.zone==='head')return 'head';
  if(shot.zone==='arm')return 'arm';
  if(!shot.zone&&(shot.secondImpact||shot.weapon==='sniper'||shot.weapon==='mg'||actor.kind==='police'&&s.leap))
    return shot.hitHeight<.84?'boot':'arm';
}

// Bits 0..3 retain the original leg/arm layout. Only one of bits 4..5 can
// be set. A precise repeat on an already detached part never invents a
// second piece or changes an unrelated limb.
export function validLosses(bits){
  return Number.isInteger(bits)&&bits>=0&&bits<64&&(bits&crown)!==crown?bits:0;
}
export function detachPiece(entry,shot){
  if(!shot.fragment)return;
  const lost=validLosses(entry.losses);
  const desired=(shot.fragment==='head'?4:shot.fragment==='arm'?2:0)+(shot.fragmentSide<0?0:1);
  const next=desired>=4?(lost&crown?undefined:desired):
    shot.zone?(lost&(1<<desired)?undefined:desired):
    [desired,desired^1,desired^2,desired^3].find(i=>!(lost&(1<<i)));
  if(next==null){shot.fragment=undefined;return;}
  entry.losses=lost|(1<<next);
  shot.fragment=next>=4?'head':next<2?'boot':'arm';
  shot.fragmentSide=next%2?1:-1;
}
