// Device preferences live outside the four world saves. Zero distance follows
// the active preset, including on devices with a legacy controls key.
export const displayDefaults=Object.freeze({
  viewDistance:0, renderScale:100, rayDepth:false, surfaceRays:false, masterMix:100, uiLanguage:'de', liveNews:false
});
const clamped=(value,low,high,fallback)=>Number.isFinite(value)?Math.max(low,Math.min(high,value)):fallback;
export const masterLevel=prefs=>(clamped(prefs?.masterMix,0,100,100)/100)**2;
export const presetDistance=detail=>detail<.7?94:detail<.9?116:detail>1.1?183:144;
export const renderDistance=(detail,distance)=>distance?clamped(distance,60,240,presetDistance(detail)):presetDistance(detail);

export function validateDisplay(prefs){
  prefs.masterMix=clamped(prefs.masterMix,0,100,100);
  prefs.voiceVolume=clamped(prefs.voiceVolume,0,100,100);
  prefs.renderScale=clamped(prefs.renderScale,50,150,100);
  prefs.viewDistance=prefs.viewDistance?clamped(prefs.viewDistance,60,240,0):0;
  prefs.uiLanguage=prefs.uiLanguage==='en'?'en':'de';
  prefs.rayDepth=prefs.rayLight===true&&prefs.rayDepth===true;
  if(Object.hasOwn(prefs,'surfaceRays'))prefs.surfaceRays=prefs.rayDepth&&prefs.surfaceRays===true;
  return prefs;
}

// Keep the original adaptive tablet budget at 100%. Higher settings can
// supersample even a 1× screen, with a hard cap on the drawing buffer.
export function drawingSize(width,height,dpr,preset,scale=100,adaptive=1){
  const longEdge=Math.max(1,width,height);
  const native=Math.min(dpr||1,preset.pixelRatio,preset.pixels/longEdge);
  const factor=Math.min(3072/longEdge,native*clamped(scale,50,150,100)/100)*clamped(adaptive,.25,1,1);
  return [Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor))];
}
