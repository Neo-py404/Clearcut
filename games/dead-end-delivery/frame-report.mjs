const scales = [0.55, 0.67, 0.8, 0.9, 1];
const windowMs = 1500;

export function createDeliveryMeter() {
  let tier = scales.length - 2;
  let last, windowStart, steadyWindows = 0;
  let compact = false, pressureWindows = 0;
  const intervals = [];
  function reset() {
    last = windowStart = undefined;
    steadyWindows = 0;
    pressureWindows = 0;
    intervals.length = 0;
  }
  function frame(now, adaptive) {
    if (last === undefined) {
      last = now;
      windowStart = now + 1200;
      return null;
    }
    const interval = now - last;
    last = now;
    if (now < windowStart || interval <= 0) return null;
    intervals.push(interval);
    if (now - windowStart < windowMs) return null;

    const samples = intervals.length;
    const average = intervals.reduce((sum, ms) => sum + ms, 0) / samples;
    intervals.sort((a, b) => a - b);
    const percentile = fraction => intervals[Math.ceil(samples * fraction) - 1];
    const p95 = percentile(0.95);
    // A closely paced Safari cap at 30 FPS cannot improve when the viewport
    // is smaller. Repeated hitches still qualify for adaptive resolution.
    const capped = average >= 32.4 && average <= 34.4 && percentile(0.05) >= 29 && p95 <= 37;
    let next = tier;
    if (adaptive && !capped && (average > 26 || p95 > 39)) {
      next = Math.max(0, tier - 1);
      steadyWindows = 0;
    } else if (adaptive && average < 19.25 && p95 < 25) {
      if (++steadyWindows >= 3) next = Math.min(scales.length - 1, tier + 1);
    } else {
      steadyWindows = 0;
    }
    // Keep the nearby block and distant silhouettes in view. Sustained
    // overload can fall back to simpler facades around the immediate block.
    const previousCompact = compact;
    if (adaptive && !capped && average > 34.5 && next <= 2) {
      pressureWindows = compact ? 0 : Math.max(0, pressureWindows) + 1;
      if (pressureWindows >= 2) compact = true;
    } else if (adaptive && compact && average < 22 && p95 <= 34) {
      pressureWindows = Math.min(0, pressureWindows) - 1;
      if (pressureWindows <= -4) compact = false;
    } else {
      pressureWindows = 0;
    }
    const resized = next !== tier;
    const changed = resized || previousCompact !== compact;
    tier = next;
    intervals.length = 0;
    // Give the resized back buffer time to settle before another measurement.
    windowStart = now + (changed ? 900 : 0);
    if (resized) steadyWindows = 0;
    return { fps: 1000 / average, p95, samples, changed, scale: scales[tier] };
  }
  return { frame, reset, scale: () => scales[tier], compact: () => compact };
}

export const reportKey = 'studyflow-dead-end-fps-v1';

// Compare only with the exact rendering options measured by the player.
// Changes to sound, subtitles and touch controls do not invalidate a run.
export function frameProfile(p){
  return [p.rendering,p.look,p.renderScale,p.viewDistance,+!!p.adaptive,+!!p.rayLight,
    +!!p.rayDepth,+!!p.surfaceRays].join('-');
}
export function frameAdvice(p,score){
  if(!score||score.active||score.partial||score.profile!==frameProfile(p)||score.frames<90)return null;
  const stalls=score.slow/score.frames;
  if(score.fps<28.5||score.p95>42||stalls>.05){
    if(p.surfaceRays)return {surfaceRays:false};
    if(!p.adaptive)return {adaptive:true};
    if(p.viewDistance>130||(!p.viewDistance&&['high','ultra'].includes(p.rendering)))return {viewDistance:120};
    if(p.rayLight)return {rayLight:false,rayDepth:false,surfaceRays:false};
    if(p.renderScale>60)return {renderScale:Math.max(60,p.renderScale-15)};
    if(p.rendering!=='eco')return {rendering:'eco'};
    if(p.viewDistance!==60)return {viewDistance:60};
  }else if(score.fps>53&&score.p95<23&&stalls<.005&&p.renderScale<120){
    return {renderScale:Math.min(120,p.renderScale+10)};
  }
  return null;
}
export function loadReports(value) {
  if (!Array.isArray(value)) return [];
  const reports = [];
  for (const record of value.slice(-3)) {
    if (typeof record?.title !== 'string' || record.title.length > 140) continue;
    const { title, elapsed, frames, slow, p95, longest, minEdge, maxEdge } = record;
    const quick=record.quick===true;
    if (![elapsed, frames, slow, p95, longest, minEdge, maxEdge].every(Number.isFinite) ||
        elapsed < (quick?15000:60000) || frames < 1 || frames > 1e6 || p95 < 0 || longest < 0 || slow < 0 || slow > frames ||
        minEdge < 1 || maxEdge < minEdge || maxEdge > 32768) continue;
    const score={ title, elapsed, frames, slow, p95, longest, minEdge, maxEdge, fps: 1000 * frames / elapsed };
    if(quick)score.quick=true;
    if(typeof record.profile==='string'&&/^[a-z0-9.-]{8,80}$/.test(record.profile))score.profile=record.profile;
    if(Array.isArray(record.trace)&&record.trace.length<=60&&record.trace.every(v=>Number.isInteger(v)&&v>=0&&v<=1000))
      score.trace=record.trace.slice();
    reports.push(score);
  }
  return reports;
}

export function reportText(score) {
  return ['Sieben Dollar – Flucht aus Westkai', score.title, (score.elapsed / 1000).toFixed(1) + ' s',
    'Ø ' + score.fps.toFixed(1) + ' FPS', 'P95 ' + score.p95.toFixed(1) + ' ms',
    'Max. ' + score.longest.toFixed(1) + ' ms', score.slow + '/' + score.frames + ' über 50 ms',
    score.minEdge + '–' + score.maxEdge + ' px'].join(' · ');
}

// A bounded device comparison or a 15-second preview. This supplements the
// short rolling windows that drive adaptive resolution. No network requests.
export function createFrameReport(duration = 60000) {
  const buckets = new Uint32Array(4001); // quarter-millisecond bins, capped at one second
  let last, elapsed, frames, longest, slow, minEdge, maxEdge, active = false;
  let title = '',length=duration,profile='',trace=[],tickFrames=0;
  function start(label,signature='',quick=false) {
    length=quick?15000:duration;
    profile=signature;
    trace=[];
    tickFrames=0;
    title = label;
    active = true;
    last = undefined;
    elapsed = frames = longest = slow = maxEdge = 0;
    minEdge = Infinity;
    buckets.fill(0);
  }
  function pause() { last = undefined; }
  function sample(now, edge) {
    if (!active || !Number.isFinite(now)) return false;
    if (last == null) { last = now; return false; }
    const ms = now - last;
    if (ms <= 0) return false;
    last = now;
    frames += 1;
    elapsed += ms;
    if (ms > 50) slow++;
    longest = Math.max(longest, ms);
    minEdge = Math.min(edge, minEdge);
    maxEdge = Math.max(edge, maxEdge);
    // Count actual presents in fixed one-second bins. A long stall must
    // leave empty bins instead of reporting a burst of phantom frames.
    if(profile){
      while(trace.length<60&&elapsed>(trace.length+1)*1000){
        trace.push(Math.min(1000,frames-1-tickFrames));
        tickFrames=frames-1;
      }
      if(trace.length<60&&elapsed===(trace.length+1)*1000){
        trace.push(Math.min(1000,frames-tickFrames));
        tickFrames=frames;
      }
    }
    buckets[Math.min(buckets.length - 1, Math.round(ms * 4))]++;
    if (elapsed < length) return false;
    active = false;
    return true;
  }
  function result() {
    if (!frames) return null;
    let remaining = Math.ceil(frames * 0.95), i = 0;
    while (remaining > buckets[i] && i < buckets.length - 1) remaining -= buckets[i++];
    return { title, active, ...(!active && elapsed < length ? {partial:true} : {}), frames, slow, elapsed, fps: frames * 1000 / elapsed, p95: i / 4, longest, minEdge, maxEdge,
      ...(length===15000?{quick:true}:{}),...(profile?{profile,trace:trace.slice()}:{}) };
  }
  // Early phone readings are inspectable, but only completed tests enter history.
  return { start, pause, sample, result, finish() { active = false; }, stop() { active = false; frames=0; },
    get profile(){return profile;},
    get active() { return active; },
    get remaining() { return active ? Math.ceil((length - elapsed) / 1000) : 0; } };
}
