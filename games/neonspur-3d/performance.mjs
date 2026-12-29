const scales = [0.55, 0.67, 0.8, 0.9, 1];
const windowMs = 1500;

export function createMeter() {
  let index = 3;
  let previous;
  let warmUntil;
  let windowStart;
  let intervals = [];
  let steadyWindows = 0;
  const percentile = (sorted, fraction) => sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];

  function reset() {
    previous = warmUntil = windowStart = undefined;
    steadyWindows = 0;
    intervals = [];
  }

  function frame(now, adaptive) {
    if (previous === undefined) {
      previous = now;
      warmUntil = now + 1200;
      windowStart = warmUntil;
      return null;
    }
    const delta = now - previous;
    previous = now;
    if (now < warmUntil || delta <= 0) return null;
    intervals.push(delta);
    if (now - windowStart < windowMs) return null;

    const sorted = intervals.sort((a, b) => a - b);
    const average = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
    const p95 = percentile(sorted, 0.95);
    const result = { fps: 1000 / average, p95, samples: sorted.length };
    let next = index;
    if (adaptive) {
      if (average > 22 || p95 > 32) {
        next = Math.max(0, index - 1);
        steadyWindows = 0;
      } else if (average < 18.5 && p95 < 21) {
        if (++steadyWindows >= 3) next = Math.min(scales.length - 1, index + 1);
      } else {
        steadyWindows = 0;
      }
    }
    result.changed = next !== index;
    result.scale = scales[index];
    index = next;
    intervals = [];
    windowStart = now;
    if (result.changed) reset();
    return result;
  }

  return { frame, reset, scale: () => scales[index] };
}
