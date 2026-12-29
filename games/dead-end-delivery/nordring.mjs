// Samples are [elapsed milliseconds, centimetres east, centimetres north,
// heading in milliradians]. They are only read by the visual replay.
export const TRIAL_LIMIT=65;
const interval=100, maxSamples=TRIAL_LIMIT*1000/interval+1;
const elapsed=s=>Math.round(1000*(TRIAL_LIMIT+s.time-s.trialEnd));

function readTrack(points,end,finished) {
  if (!Array.isArray(points) || !points.length || points.length>maxSamples) return null;
  let previous=-1;
  for (const point of points) {
    if (!Array.isArray(point) || point.length!==4 || !point.every(Number.isSafeInteger)) return null;
    const [time,x,z,yaw]=point;
    if (time<=previous || time>end || Math.abs(x)>108000 || Math.abs(z)>108000 || Math.abs(yaw)>3142) return null;
    previous=time;
  }
  if (points[0][0]!==0 || (finished && (points.length<2 || previous!==end))) return null;
  return points.map(p=>p.slice());
}

export function restoreTrial(s,saved) {
  s.showGhost=saved.showGhost!==false;
  s.trialGhost=readTrack(saved.trialGhost,Math.round(s.trialBest*1000),true);
  s.trialRun=s.trialIndex===null ? null : readTrack(saved.trialRun,elapsed(s),false);
}

export function recordTrial(s,finish=false) {
  const points=s.trialRun, time=elapsed(s);
  if (!points || points.length>=maxSamples) return;
  const last=points.at(-1);
  if (last && (time<=last[0] || (!finish && time-last[0]<interval))) return;
  const yaw=Math.atan2(Math.sin(s.heading),Math.cos(s.heading));
  points.push([time,Math.round(s.x*100),Math.round(s.z*100),Math.round(yaw*1000)]);
}

export function ghostPose(s) {
  const points=s.trialGhost;
  if (!s.showGhost || s.trialIndex===null || !points || !s.inCar || s.interior) return null;
  const time=elapsed(s);
  if (time<0 || time>points.at(-1)[0]) return null;
  let lo=0,hi=points.length-1;
  while (hi-lo>1) {
    const mid=(lo+hi)>>1;
    if (points[mid][0]<=time) lo=mid;
    else hi=mid;
  }
  const a=points[lo],b=points[hi],t=(time-a[0])/(b[0]-a[0]);
  const yaw=(b[3]-a[3])/1000;
  return {x:(a[1]+(b[1]-a[1])*t)/100,z:(a[2]+(b[2]-a[2])*t)/100,
    heading:a[3]/1000+Math.atan2(Math.sin(yaw),Math.cos(yaw))*t};
}
