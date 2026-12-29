// Opt in before creating the context or fetching the original samples.
// Keep synthesized cues available while decoding or if the file is missing.
import { districtFor, BLOCK } from './map.mjs';
import {createStage,readSounds,gainFor} from './sound-stage.mjs';
import {createSoundscape,mixGroup} from './soundscape.mjs';
import {createSoundtrack} from './soundtrack.mjs';
import {musicFor} from './score.mjs';
import { inLicht } from './licht.mjs';
import { alpineHeight, inAlps } from './alpen.mjs';
import { alpineSnow } from './street-art.mjs';
import { digBeat } from './underworks.mjs';

const grainSeconds = 2; // Longest surf and harbour washes last 1.82 s.
// Fractions of the actual gesture, never a chain of timers. A cancelled
// insert cannot slam a door or rustle paper in the following conversation.
// transferDoor closes between .59 and .91. The leading transient lands
// just before the hinge stops, including on 30 fps devices.
const cabin=[[.08,'latch'],[.35,'fabric'],[.89,'thud']];
const scrap=[[.32,'knock'],[.59,'paper']];
const paper=[[.21,'paper'],[.67,'fold']];
const foley={
  concert:[[.17,'fabric'],[.46,'one'],[.67,'two'],[.82,'three']],
  steps:[[.22,'cloth1'],[.57,'breath']],promise:[[.29,'fabric'],[.49,'heartbeat']],
  farewell:[[.27,'cloth2'],[.67,'hangUp']],spotter:[[.31,'switch'],[.49,'radioIn']],
  reminder:[[.17,'breath'],[.57,'tap']],rosi:[[.21,'boardCreak'],[.59,'fabric']],
  kenan:[[.25,'hush'],[.54,'pipe']],goodwill:[[.26,'switch'],[.42,'radioIn'],[.61,'breakIn']],
  helm:[[.23,'singleSplash'],[.61,'splash']],rotor:[[.19,'wind'],[.6,'clutch']],
  wing:[[.24,'switch'],[.55,'wind']],wreck:[[.16,'clutch'],[.36,'ringOut']],
  collision:[[.44,'chip0'],[.7,'chip1']],'fatal-crash':[[.13,'ringOut'],[.44,'fabric'],[.69,'fall']],
  lookout:[[.15,'wind'],[.48,'gull']],museum:[[.28,'paper'],[.64,'fabric']],
  lu:[[.34,'cloth1'],[.64,'chuckle']],commission:[[.22,'paper'],[.56,'tap']],
  'bridge-photo':[[.2,'fabric'],[.51,'camera']],checkpoint:[[.28,'flutter'],[.6,'pop']],
  advice:[[.4,'fabric']],introductions:[[.25,'cloth2'],[.51,'cloth1'],[.76,'chuckle']],
  reconcile:[[.15,'breath'],[.54,'cloth1']],
  'coffee-ring':paper,'forty-five':[[.34,'record']],'waltz-count':[[.19,'one'],[.42,'two'],[.65,'three']],
  'rusty-map':paper,'key-count':[[.22,'metal'],[.53,'metal']],'launch-day':[[.36,'pop']],
  'lost-minute':[[.19,'latch'],[.34,'latch'],[.49,'latch']],'fish-tin':[[.31,'metal']],
  'three-whistles':[[.22,'call'],[.38,'call'],[.54,'call']],cutlery:paper,wages:paper,
  inscription:[[.25,'fabric'],[.64,'metal']],
  'pull-car':cabin,'pull-side':cabin,'pull-low':cabin,'pull-cab':cabin,'pull-argument':cabin,
  'pull-moto':[[.12,'fabric'],[.36,'latch']],'pull-bike':[[.13,'latch'],[.38,'fabric']],
  evicted:cabin,'thrown-clear':cabin,'dragged-out':cabin,'seat-belt':cabin,
  'blind-side':[[.105,'bump'],[.232,'fabric'],[.36,'breath'],[.565,'fabric'],[.821,'thud']],
  snatch:scrap,'shake-down':scrap,caught:[[.24,'fabric'],[.61,'fold']],
  'give-in':paper,'till-take':paper,'street-shove':[[.39,'knock']],
  'street-hit':[[.34,'knock']],'street-kick':[[.4,'thud']],counter:[[.31,'knock']],
  'first-notes':[[.17,'cash'],[.61,'fold']],'second-notes':[[.24,'paper'],[.47,'cash']],
  envelope:paper,book:paper,recap:paper,
  'last-bundle':[[.16,'fabric'],[.56,'fold']],'safe-home':[[.17,'paper'],[.56,'cash']],
  'home-lobby':[[.32,'metal']],'morning-shift':paper,westbound:[[.12,'latch'],[.44,'switch']],
  'buy-meal':[[.19,'cash'],[.5,'paper']],'buy-water':[[.19,'cash'],[.69,'zip']],
  'buy-kit':[[.19,'cash'],[.48,'latch'],[.81,'zip']],
  outfit:[[.22,'zip'],[.61,'fabric']],'restaurant-meal':[[.17,'cash'],[.59,'gulp']],
  blackout:[[.46,'latch']],pin:[[.37,'latch'],[.67,'thud']],
  'loose-bars':[[.27,'metal'],[.69,'thud']],grate:[[.19,'metal'],[.73,'metal']],
  'found-file':[[.3,'fabric'],[.62,'metal']],'hidden-file':[[.32,'fabric']],
  'drain-exit':[[.36,'metal'],[.72,'splash']],booking:[[.41,'latch'],[.68,'metal']],
  keyring:[[.38,'metal']],unlock:[[.07,'latch'],[.36,'metal']],
  'cuffs-out':[[.21,'metal'],[.39,'fabric']],summit:[[.32,'wind']],
  'cuffs-miss':[[.31,'latch']],'last-link':[[.21,'fabric'],[.49,'metal']],
  'long-term':[[.21,'thud'],[.62,'latch']],
  stagger:[[.08,'fabric'],[.34,'thud']],'dry-palm':[[.15,'fabric'],[.41,'fold']],
  'fatal-skid':[[.14,'knock'],[.33,'fabric']],'fatal-ledge':[[.2,'thud']],
  snow:[[.28,'wind']],eagle:[[.39,'wind']],watering:[[.4,'splash']],
  'fatal-knees':[[.18,'fabric'],[.36,'knock']],'fatal-hit':[[.32,'thud']],
  'fatal-fall':[[.27,'thud']],'road-hit':[[.43,'fabric']],
  'shake-off':[[.17,'swish'],[.33,'bat'],[.76,'fabric']],
  'block-paws':[[.14,'fabric'],[.32,'bump'],[.71,'pant']],
  'body-check':[[.06,'swish'],[.21,'knock'],[.4,'cloth2']],
  southpaw:[[.035,'whip1'],[.16,'bat']], 'low-kick':[[.11,'whip2'],[.27,'knock'],[.55,'squeak']],
  'close-call':[[.04,'fabric'],[.19,'bat'],[.59,'fall']],swept:[[.12,'swish'],[.28,'bump'],[.62,'thud']],
  'last-click':[[.24,'bolt'],[.57,'dry']], 'hot-hand':[[.27,'fabric'],[.61,'wheeze']],
  'steady-now':[[.12,'heartbeat'],[.49,'breath']], 'quiet-exit':[[.36,'fabric']],
  'fast-clock':[[.24,'beacon'],[.71,'beacon']], 'lost-hearing':[[.04,'ringOut'],[.26,'wheeze']],
  'all-clear':[[.28,'fabric'],[.69,'dry']], 'late-fee':[[.15,'paper'],[.51,'fold']],
  'wrong-pocket':[[.25,'zip'],[.53,'paper']], 'not-a-receipt':[[.24,'bolt'],[.47,'metal']],
  'cut-seal':[[.19,'fabric'],[.45,'rrip'],[.63,'latch']], lifeline:[[.26,'file'],[.55,'metal']],
  'night-mail':[[.15,'paper'],[.37,'bump']],wastebasket:[[.17,'paper'],[.59,'toss']],
  'grip-slip':[[.05,'bars'],[.43,'breath']], 'chess-help':[[.47,'marble']],
  'kitchen-help':[[.24,'fabric'],[.52,'crockery']], 'guard-clock':[[.41,'tick']],
  'behind-bars':[[.34,'hush']],appeal:[[.19,'paper'],[.38,'bump']],
  casserole:[[.27,'clink'],[.63,'chuckle']], 'way-below':paper, 'what-soup':[[.31,'clink']],
  sink:[[.12,'tapWater'],[.62,'gulp']], tomato:[[.2,'clink'],[.39,'hush']],
  pan:[[.14,'pan'],[.54,'crockery']], lunchbox:[[.25,'fabric'],[.47,'latch']],
  'pay-in':[[.19,'cash'],[.69,'switch']], 'pay-out':[[.2,'cash'],[.56,'coins']],
  tourniquet:[[.22,'rrip'],[.48,'wheeze']], 'last-crust':[[.42,'crunch']],
  'bottoms-up':[[.32,'gulp'],[.69,'breath']],
  'stand-aside':[[.29,'swish'],[.48,'knock']],
  'juris-shift':[[.33,'paper']],loan:paper,'the-number':[[.31,'breath']],
  early:[[.32,'hush']],service:[[.24,'turnKey']],unseal:[[.17,'turnKey'],[.52,'hinge']],
  'front-exit':[[.24,'hinge']],alley:[[.27,'breath']],shutter:[[.19,'shutter']],
  scanner:[[.31,'radioIn'],[.45,'breakIn']],enough:[[.33,'paper']],
  supply:[[.18,'zip'],[.57,'bolt']],clear:[[.22,'wheeze'],[.51,'radioIn']],
  'night-market':[[.29,'fabric'],[.59,'metal']],
  'food-theft':[[.21,'toss'],[.53,'paper']],refusal:[[.53,'fabric']],
  'street-call':[[.16,'fabric'],[.38,'switch'],[.71,'breath']],
  draw:[[.32,'bolt']],resist:[[.29,'swish']],aftershock:[[.32,'wheeze']],
  'black-start':[[.24,'dry']],'smoke-screen':[[.27,'hush']],
  'loose-cash':[[.2,'fabric'],[.43,'fold']],'found-money':paper,drawers:[[.18,'hinge'],[.68,'paper']],
  order:[[.36,'radioIn']],believed:[[.25,'breath']],report:[[.23,'paper'],[.66,'fold']],
  surrender:[[.37,'fabric']],bush:[[.31,'hush']],
  soup:[[.24,'clink'],[.63,'gulp']],'caught-file':[[.18,'metal'],[.46,'latch']],
  wash:[[.34,'fabric']],records:paper,chess:[[.45,'marble']],freedom:[[.19,'hinge'],[.65,'breath']],
  mount:[[.18,'fabric'],[.58,'pedal']],visor:[[.29,'latch']],skate:[[.23,'squeak']],
  trailer:[[.4,'panel']],unhook:[[.24,'metal'],[.51,'door']],
  'body-shop':[[.22,'panel'],[.65,'knock']],'spray-booth':[[.14,'hush'],[.48,'hush']],
  garage:[[.15,'barrier']],pump:[[.2,'latch'],[.64,'clutch']],
  taxi:[[.39,'door']],coach:[[.13,'hush'],[.61,'latch']],platform:[[.19,'trainBell']],
  'train-brake':[[.12,'skid'],[.32,'metal'],[.71,'trainBell']],
  'cable-car':[[.27,'metal']],ferry:[[.31,'foghorn']],
  'empty-stomach':[[.24,'wheeze']],'last-drop':[[.51,'gulp']],'hunger-fall':[[.24,'fall']],
  dehydrated:[[.29,'wheeze']],'getting-up':[[.17,'fabric'],[.63,'breath']],revived:[[.26,'breath']],
  bite:[[.39,'crunch']],refreshed:[[.43,'gulp']],bandage:[[.29,'rrip'],[.67,'fabric']],
  workout:[[.3,'breath'],[.66,'bars']],strength:[[.41,'breath']],rhythm:[[.53,'squeak']],
  bench:[[.37,'fabric']],bin:[[.3,'metal'],[.58,'thud']],rooftop:[[.28,'wind']],
  birch:[[.33,'flutter']],larch:[[.22,'wind']],ice:[[.23,'glass']],
  compartment:[[.33,'turnKey']],cave:[[.36,'drip']],mine:[[.27,'metal'],[.6,'drip']],
  valve:[[.27,'hinge'],[.63,'splash']],'island-key':[[.48,'metal']],
  'hill-win':[[.27,'breath']],fair:[[.32,'clink']],tram:[[.21,'trainBell']],
  pizza:paper,'first-pizza':paper,tip:[[.51,'coins']],dispatch:paper,delivered:paper,
  quay:[[.26,'gull']],'camera-lost':[[.43,'splash']],'camera-found':[[.5,'latch']],
  negatives:paper,exhibit:paper,'lift-repair':[[.25,'panel'],[.61,'clutch']],
  paving:[[.23,'shovel'],[.57,'knock']],plaster:[[.31,'shovel']],
  'tree-cleared':[[.28,'shovel'],[.62,'thud']],
  'peak-tea':[[.16,'pour'],[.64,'clink']],stew:[[.51,'gulp']],basket:[[.42,'fabric']],
  produce:[[.28,'paper']],'all-orders':[[.43,'coins']],aboard:[[.42,'fabric']],
  'first-aid':[[.22,'rrip'],[.59,'fabric']],hoop:[[.11,'squeak'],[.58,'basketball']],
  'first-sniff':[[.34,'pant']],collar:[[.46,'latch']],'new-cat':[[.36,'mew']],
  'new-dog':[[.37,'pant']],'chin-scratch':[[.21,'purr']],'high-paw':[[.49,'bump']],
  bowl:[[.26,'clink'],[.53,'crunch']],keepsake:paper,together:[[.49,'chuckle']],
  'pour-tea':[[.13,'pour'],[.63,'clink']],birthday:[[.28,'paper'],[.63,'chuckle']],
  postcard:paper,'little-gift':paper
};

// Clip, gain and playback rate. Delay comes exclusively from the gesture
// clock above so a cancelled move cannot leave a delayed impact behind.
const contact={
  tapWater:['pour',.201,1.36],
  tap:['switch',.081,.69],cash:['cash',.193],shutter:['shutter',.29],purr:['purr',.168],
  switch:['switch',.174],hangUp:['glassKeys',.078,2.25],pipe:['pipe',.093],camera:['camera',.197],
  boardCreak:['boardCreak',.12],crockery:['crockery',.143],pan:['pan',.197],ringOut:['ringOut',.165],
  singleSplash:['singleSplash',.187],record:['needle',.136],call:['glassKeys',.099,3.33],
  one:['felt',.092,.749],two:['felt',.091,1.122],three:['felt',.079,1.335],pop:['snap',.147,.863],
  fabric:['cloth0',.28],paper:['paper',.36],fold:['paper',.24,1.39],
  swish:['whip0',.38],knock:['body1',.43,1.19],bat:['body0',.31,1.3],bump:['heel1',.19,1.21],
  thud:['fall1',.41,.95],fall:['fall0',.44],metal:['bars',.31,1.06],latch:['latch',.3],
  splash:['wade1',.37],wind:['wind',.112],door:['door',.29],turnKey:['turnKey',.27],
  chuckle:['chuckle',.129],pant:['pant',.14],wheeze:['wheeze',.22],breath:['breath',.16],
  radioIn:['radioIn',.121],breakIn:['breakIn',.086],glass:['glass',.146],
  clink:['clink',.113],squeak:['squeak',.122],coins:['coins',.19],foghorn:['foghorn',.092],
  trainBell:['trainBell',.163],marble:['marble',.145],gull:['gull',.085],mew:['mew',.146],
  hinge:['hinge',.203],bars:['bars',.193],barrier:['barrier',.23],hush:['hush',.148]
};
// The game and the local review reel consume these same performance beats.
// Pitches are stable per take. A take is never pre-scheduled on the mixer.
export function cueTrack(id,at=0,side=1){
  const beats=foley[id]||[];
  return beats.map(([when,kind],index)=>{
    const [name,level,rate=1]=contact[kind]||[kind,.238];
    return {when,kind,sample:beats===cabin&&kind==='thud'?'door':name,level,
      pitch:rate*(1+.036*Math.sin(at*31+(index+1)*7)),pan:side*(index%2?-.16:.13)};
  });
}
export function createEffects(host) {
  let audio, enabled = false, bus, grain, worldBus, output, scene;
  let native;
  function nativeMusic(){
    const w=host??globalThis.window;
    if(!w?.Audio||w.AudioContext||w.webkitAudioContext)return false;
    if(native==null){
      try{
        const probe=new w.Audio();
        probe.volume=.25;
        native=!!probe.canPlayType('audio/mpeg')&&Math.abs(probe.volume-.25)<.01;
      }catch{native=false;}
    }
    return native;
  }
  let stage,scape,records,loading,decoded,prefs={},menuBus,cityBus,preview;
  const media=new WeakMap();
  let nextStep, nextSiren, nextRain, nextSpray, nextRail, previous, impact, pulse, smoke, rail;
  let nextStreet, nextFire, nextBypass, nextDistrict;
  let nextNote, previousBeat, musician, noteIndex;
  let nextMotion, nextLatch, flight, gliding, districtBeat, lastGate;
  let currentTake, beatIndex, beats=[];
  let lastScrape;
  // Menu clicks and voice use separate outputs. Only the current scene
  // is retired on pause, so suspended echoes cannot follow us indoors.
  function detach(){
    lastScrape=undefined;
    worldBus?.disconnect();
    cityBus?.disconnect();
    worldBus=cityBus=undefined;
  }
  function pause(browsing=false) {
    detach();
    scape?.reset(browsing);
    if(!scape&&records){
      if(browsing)records.browse();
      else records.pause();
    }
    stage?.dialogue(false,false);
    previewEnd();
  }
  function reset() {
    pause();
    scene = flight = lastGate = undefined;
    currentTake=undefined;
    beatIndex=0;
    nextMotion = nextLatch = districtBeat = 0;
    gliding = false;
    nextNote=noteIndex=0;
    previousBeat=musician=undefined;
    nextStreet=nextFire=nextBypass=nextDistrict=0;
    nextStep = nextSiren = nextRain = nextSpray = nextRail = previous = 0;
    impact = pulse = smoke = undefined;
    rail = false;
  }
  reset();
  function configure(settings){
    prefs=settings;
    stage?.configure(prefs);
    const music=gainFor(prefs,'musicMix');
    records?.configure(music>0,music);
  }
  function trim(target){
    const g=audio.createGain();
    g.gain.value=.18;
    g.connect(target);
    return g;
  }
  function wake(){
    records?.retry();
    if(!enabled||!audio||audio.state==='running'||audio.state==='closed')return;
    audio.resume()?.catch(()=>{});
  }
  function enable(value) {
    if (value && !audio) {
      host??=globalThis.window;
      const Context = host?.AudioContext || host?.webkitAudioContext;
      if(Context)audio=new Context();
      else if(!nativeMusic())return false;
    }
    if (!!value === enabled) {
      if(enabled)wake();
      return enabled;
    }
    enabled = !!value;
    reset();
    if(!audio){
      if(enabled){
        records=createSoundtrack(null,null,host);
        configure(prefs);
      }else{
        records?.dispose();
        records=null;
      }
    }else{
      if (enabled) {
        stage=createStage(audio,prefs);
        records=createSoundtrack(audio,stage,host);
        records?.configure(gainFor(prefs,'musicMix')>0);
        scape=createSoundscape(stage,records);
        bus=trim(stage.bus.effects);
        menuBus=trim(stage.bus.menu);
        wake();
        if(decoded)stage.bind(decoded);
        else if(!loading){
          loading=readSounds(audio,host).then(data=>{
            decoded=data;
            if(data)stage?.bind(data);
          }).catch(()=>{/* Keep the synthesized fallback until a new opt-in. */})
            .finally(()=>{loading=null;});
        }
      } else {
        // Suspended audio retains its timeline. Retire the old output so
        // stale sirens and echoes do not resume on the next opt-in.
        bus.disconnect();
        menuBus.disconnect();
        records?.dispose();
        records=null;
        stage.dispose();
        scape=stage=null;
        audio.suspend()?.then(()=>{if(enabled)wake();},()=>{});
      }
    }
    return enabled;
  }
  function tone(hz, seconds, wave = 'triangle', volume = 0.42, delay = 0, end = hz, sustain = 0) {
    if (!enabled || !audio || audio.state === 'closed') return;
    const osc = audio.createOscillator(), gain = audio.createGain();
    const t = audio.currentTime + delay;
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + seconds);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    if (sustain) gain.gain.setValueAtTime(volume * .84, t + sustain);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(output || bus);
    osc.start(t);
    osc.stop(t + seconds + 0.01);
  }
  // One short mono noise source is shared by rain, steam, rail and impacts.
  // Only the filter and envelope differ. No external samples or loops.
  function noise(seconds, cutoff, volume, delay = 0, sustain = 0) {
    if (!grain) {
      grain = audio.createBuffer(1, Math.ceil(audio.sampleRate * grainSeconds), audio.sampleRate);
      const data = grain.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = audio.currentTime + delay;
    const src = audio.createBufferSource(), gain = audio.createGain(), filter = audio.createBiquadFilter();
    src.buffer = grain;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + (sustain ? .09 : .008));
    if (sustain) gain.gain.setValueAtTime(volume * .82, t + sustain);
    gain.gain.exponentialRampToValueAtTime(.0001, t + seconds);
    src.connect(filter).connect(gain).connect(output || bus);
    src.start(t, Math.random() * Math.max(0, grainSeconds - seconds), seconds);
  }
  function play(cue, variant = 0) {
    if (!enabled || !audio || audio.state === 'closed' || audio.state === 'interrupted') return;
    if(scape.play(cue,variant)||cue.startsWith('bench-'))return;
    const previousOutput=output;
    if(mixGroup(cue)==='menu')output=menuBus;
    try{synthetic(cue,variant);}finally{output=previousOutput;}
  }
  function synthetic(cue,variant){
    if (cue === 'magnet') {
      const hz=variant===0?196:392;
      tone(hz,.23,'triangle',.3,0,hz*1.5);
      tone(86,.26,'sine',.39,0,43);
      noise(.12,2400,.12);
      if(variant===2)[587,784,1175].forEach((n,i)=>tone(n,.38,'sine',.24,.12+i*.065));
    } else if (cue === 'tuned') {
      // A carrier resolves into two clean confirmation pips.
      noise(.07, 3100, .13);
      tone(712, .11, 'sine', .22, .03, 840, .06);
      tone(1120, .19, 'sine', .24, .155, 1120, .087);
    } else if (cue === 'static') {
      noise(.16, 2950, .21);
      tone(316, .14, 'triangle', .14, .045, 155);
    } else if(cue==='ring') [660,880,990,660,880,990].forEach((hz,i)=>tone(hz,.28,'sine',.32,i*.11+(i>2 ? .26 : 0)));
    else if(/^key[0-3]$/.test(cue))tone([293.66,369.99,440,587.33][Number(cue.at(-1))],.34,'triangle',.52);
    else if (cue === 'coin') [659, 988, 1318].forEach((hz, i) => tone(hz, 0.19, 'square', 0.24, i * 0.069));
    else if (cue === 'jump') tone(240, 0.21, 'triangle', 0.38, 0, 665);
    else if (cue === 'horn') {
      if (variant === 1) {
        for (const at of [0, .161]) tone(568, .173, 'square', .35, at, 545, .076);
      } else if (variant === 2) {
        tone(121, .7, 'sawtooth', .5, 0, 113, .3);
        tone(181, .69, 'triangle', .48, 0, 168, .3);
      } else if (variant === 3) {
        [523, 659, 784, 1046].forEach((hz, i) => tone(hz, .182, 'square', .235, i * .075));
      } else {
        tone(370, .43, 'sawtooth', .43, 0, 358);
        tone(466, .43, 'square', .27, 0, 455);
      }
    } else if (cue === 'shot') {
      noise(.157, 4600, .89);
      tone(205, .163, 'triangle', .7, 0, 46);
      noise(.219, 1500, .218, .107);
    } else if (cue === 'grenade' || cue === 'flare' || cue === 'pulse') {
      // Throw sound only. The effect fires on impact in game time, even
      // when paused with the phone between release and landing.
      tone(610, .058, 'triangle', .33, 0, 397);
      noise(.269, 1250, .27);
    } else if (cue === 'explosion') {
      noise(.51, 3020, .99);
      tone(109, .662, 'sine', .94, .03, 30, .154);
      noise(.94, 603, .85, .068, .256);
    } else if (cue === 'smoke') {
      noise(1.037, 5830, .26, 0, .51);
      tone(510, .157, 'triangle', .14, 0, 201);
    } else if (cue === 'discharge') {
      tone(94, .291, 'sine', .68, 0, 916, .144);
      tone(1275, .53, 'triangle', .32, .083, 105);
    } else if (cue === 'crash') {
      noise(.287, 2100, .71);
      tone(211, .315, 'square', .28, .034, 66);
    } else if(cue==='strap'||cue==='car-door'||cue==='bike'||cue==='camera'){
      noise(.07,2340,.18);tone(293,.08,'triangle',.18,.032,119);
    } else if (cue === 'train') {
      tone(329, .541, 'triangle', .31, 0, 319, .26);
      tone(412, .558, 'triangle', .27, .03, 396, .26);
    } else if (cue === 'hit') {
      tone(167, 0.21, 'sawtooth', 0.7, 0, 30);
      tone(90, 0.3, 'triangle', 0.82, 0.04, 35);
    } else if (cue === 'heartbeat') {
      tone(91,.19,'sine',.8,0,49);
      tone(74,.22,'sine',.47,.2,39);
    } else if (cue === 'revive') {
      [523,660,784].forEach((hz,i)=>tone(hz,.66,'sine',.25,.15*i,hz,.08));
    } else if (cue === 'work-stop') {
      const hz=[440,494,554,659,740,880,988][variant]??440;
      tone(hz,.126,'sine',.128,0,hz,.019);
      tone(hz*2,.055,'triangle',.031,.006,hz*2);
    } else if (cue === 'work-page') {
      tone(329.63,.065,'sine',.102,0,415);
      tone(493.88,.088,'sine',.087,.037,493.88);
    } else if (cue === 'phone') {
      tone(415,.085,'sine',.29,0,622);
      tone(830,.105,'sine',.19,.065,931);
    } else if (cue === 'zip') {
      noise(.22,2230,.25);
      tone(176,.12,'triangle',.24,0,265);
    } else if (cue === 'file') {
      for(const at of [0,.12,.24])noise(.1,3970,.29,at);
    } else if (cue === 'scope') {
      noise(.072,3220,.26);
      tone(660,.044,'square',.17,.078,945);
    } else if (cue === 'hunger') {
      tone(158,.37,'triangle',.24,0,92);
      tone(118,.29,'triangle',.19,.25,85);
    } else if (cue === 'cuffs') {
      noise(.065,6150,.31);
      tone(1220,.12,'triangle',.16,.05,1350);
      noise(.07,5100,.31,.19);
    } else if (cue === 'strike') {
      noise(.097,1130,.53);
      tone(128,.115,'sine',.68,.01,57);
    } else if (cue === 'door') {
      tone(103, 0.17, 'triangle', 0.5, 0, 73);
      tone(74, 0.11, 'square', 0.21, 0.14, 38);
    } else if (cue === 'notice') [494, 659].forEach((hz, i) => tone(hz, 0.18, 'sine', 0.45, i * 0.1));
    else tone(620, 0.087, 'triangle', 0.31, 0, 805);
  }
  // Play one note at a time, so walking away or turning off sound stops
  // the tune promptly. Each district supplies its own visible melody.
  function streetNote(part,high,volume){
    if(part==='drum'){
      tone(high?225:142,.19,'sine',volume,0,high?110:58);
      noise(.048,high?2500:850,volume*.55);
    }else if(part==='guitar'){
      const hz=high?330:220;
      tone(hz,.38,'triangle',volume);
      tone(hz*2,.15,'sine',volume*.32);
    }else{
      const hz=high?587:440;
      tone(hz,.29,'triangle',volume*.72,0,hz*1.008,.15);
    }
  }
  function streetPerformance(state,people,now){
    const beat=state.streetBeat;
    if(beat && beat!==previousBeat){
      previousBeat=beat;
      if(now-beat.at<.2)streetNote(beat.instrument,beat.note,.24);
    }
    if(now<nextNote || state.talkTarget || state.stars || state.arrest || state.inCar)return;
    const player=people.find(a=>a.duty?.stage && a.visible && a.pose===a.duty.stage.instrument &&
      (state.x-a.x)**2+(state.z-a.z)**2<14*14);
    if(!player){
      musician=null;
      nextNote=now+.4;
      return;
    }
    if(musician!==player){musician=player;noteIndex=0;}
    const {instrument,pattern}=player.duty.stage;
    const volume=.19*(1-Math.hypot(player.x-state.x,player.z-state.z)/14);
    streetNote(instrument,pattern[noteIndex],volume);
    noteIndex=(noteIndex+1)%pattern.length;
    nextNote=now+(noteIndex ? .36 : 1.9);
  }
  function mountains(height) {
    const high = height >= 250;
    // An occasional whistle at altitude, distant clappers below the snowline.
    noise(1.31, high ? 1240 : 790, high ? .093 : .063, 0, .67);
    if (high) {
      if (++districtBeat % 2) tone(723, 1.14, 'sine', .032, .05, 665, .43);
    } else {
      const pitch = ++districtBeat % 2 ? 575 : 454;
      tone(pitch, .85, 'sine', .087, .25);
      tone(2.54*pitch, .42, 'sine', .029, .25);
      tone(pitch*.99, .76, 'sine', .056, .67);
    }
  }
  function canals() {
    // Short, irregular splashes against the stone, sometimes a mooring ring.
    noise(.94, 1420, .089, 0, .27);
    noise(.6, 850, .067, .48 + Math.random()*.3, .19);
    if (++districtBeat % 2) {
      tone(446, .29, 'triangle', .075, .53, 391);
      tone(1140, .23, 'sine', .048, .64, 1118);
    }
  }
  function street(state,traffic,people,now) {
    streetPerformance(state,people,now);
    if(now>=nextDistrict&&!state.talkTarget&&!state.film?.talking&&!state.stars&&!state.arrest){
      nextDistrict=now+9+Math.random()*9;
      const place=districtFor(Math.floor(state.x/BLOCK),Math.floor(state.z/BLOCK));
      const height = inAlps(state.x,state.z) ? alpineHeight(state.x,state.z) : 0;
      if(height>0){
        mountains(height);
      }else if(inLicht(state.x,state.z) &&
          Math.min(Math.abs(state.x+720),Math.abs(state.z+60),Math.abs(state.z-180))<20){
        canals();
      }else if(place==='beach'||place==='coast'){
        noise(1.68,1260,.11,.1,.69);
        tone(1110,.42,'sine',.069,.48,715);
        tone(1010,.36,'sine',.062,1.06,580);
      }else if(place==='docks'||place==='airfield'){
        noise(1.82,310,.13,.04,.61);
        tone(93,1.57,'triangle',.12,.08,place==='docks'?88:170,.6);
      }else if(place==='market'||place==='center'||place==='boulevard'){
        for(let i=0;i<4;i++)noise(.05,760+i*100,.08,.24*i);
        tone(1250,.44,'sine',.09,.05,1170);
        tone(1690,.31,'sine',.07,.14,1450);
      }else if(state.night){
        for(let i=0;i<6;i++)tone(3620,.07,'sine',.027,.12*i,3790);
      }else{
        for(let i=0;i<3;i++)tone(1870,.14,'sine',.055,.19*i,2520);
        noise(1.2,1850,.058,.06,.48);
      }
    }
    if(state.city.job==='rescue' && !state.city.leg && now>=nextFire){
      const intensity=1-Math.hypot(state.x-40.24,state.z-9.75)/36;
      if(intensity>0){
        noise(.82,680,.28*intensity,0,.48);
        noise(.09,2300,.15*intensity,Math.random()*.45);
        if(Math.floor(now)%2===0) tone(1110,.28,'triangle',.14*intensity,0,1100,.21);
      }
      nextFire=now+.62;
    }
    if(stage.ready||now<nextStreet || state.talkTarget)return;
    nextStreet=now+.65;
    if(now<nextBypass)return;
    const near=a=>a.visible && (a.x-state.x)**2+(a.z-state.z)**2<180;
    const passing=traffic.find(a=>near(a)&&!a.abandoned&&Math.abs(a.speed)>3);
    if(passing){
      const pitch=passing.rideType==='bus'?78:132;
      tone(pitch,.86,'triangle',.106,0,pitch*.62,.25);
      noise(.78,990,.078,.12,.36);
      nextBypass=now+2.4;
    } else if(people.some(a=>near(a)&&a.fleeUntil>now)){
      for(let i=0;i<5;i++)noise(.12,640,.105,i*.16);
      nextBypass=now+1.5;
    } else if(!state.night && !state.stars && !state.inCar && state.weather!=='rain' &&
        !inAlps(state.x,state.z) && Math.random()<.12){
      tone(1720,.16,'sine',.066,0,2520);
      tone(2380,.19,'sine',.052,.18,1660);
      nextBypass=now+7;
    }
  }
  function transit(ride, boarding, now) {
    // Both ferries share the diesel and wake. Drive the three vehicles
    // from their actual travel phase, with no continuous oscillators.
    const phase = ride.phase || 0;
    const power = 4 * phase * (1 - phase);
    if (boarding && phase < .025) {
      if (ride.mode === 'tram') {
        tone(784, .38, 'sine', .24);
        tone(622, .42, 'sine', .21, .18);
      } else if (ride.mode === 'cable') {
        tone(908, .71, 'sine', .19);
        tone(2081, .33, 'sine', .073);
      } else {
        tone(179, .72, 'triangle', .19, 0, 176, .36);
        tone(266, .73, 'sine', .15, .05, 264, .32);
      }
    }
    if (stage.ready || now < nextMotion) return;
    if (ride.mode === 'tram') {
      const drive = 141 + 88 * power;
      tone(drive, .51, 'sine', .087, 0, drive * (phase < .5 ? 1.06 : .94), .29);
      noise(.1, 1440, .092);
      noise(.08, 960, .077, .117);
      nextMotion = now + .68 - .29 * power;
    } else if (ride.mode === 'cable') {
      tone(135 + power*40, 1.16, 'triangle', .071, 0, 154 + power*28, .77);
      noise(.132, 712, .12, .36);
      noise(.142, 618, .087, .57);
      nextMotion = now + 1.36 - .4 * power;
    } else {
      const rpm = 68 + power * 32;
      tone(rpm, .87, 'triangle', .16, 0, rpm * 1.04, .56);
      noise(1.09, 620 + power*530, .09 + .053*power, .05, .58);
      nextMotion = now + .88 - .13 * power;
    }
  }
  function harness(f, now) {
    if (flight !== f || gliding !== f.free) {
      flight = f;
      gliding = f.free;
      if (now >= nextLatch && now - f.at < .25) {
        if (f.free) {
          // The magnetic latch opens and the fabric catches the wind.
          tone(1050, .073, 'triangle', .16, 0, 614);
          noise(.43, 3120, .17, .043, .16);
        } else {
          noise(.084, 3120, .26);
          tone(220, .24, 'triangle', .24, .027, 1070, .092);
          tone(1350, .19, 'sine', .13, .183, 966);
        }
        nextLatch = now + .16;
      }
    }
    // A successful slalom streak rises in pitch. The last ring still
    // matters after course completion has switched back to free gliding.
    const gate = Math.max(f.pulse ?? -1, f.miss ?? -1);
    if (gate !== lastGate && now - gate < .18) {
      lastGate = gate;
      if (gate === f.pulse) {
        const hz = 515 + 55 * Math.min(7, f.run || 1);
        tone(hz, .23, 'sine', .23, 0, hz*1.06, .072);
        tone(hz*1.5, .17, 'sine', .096, .068);
      } else {
        tone(227, .16, 'triangle', .15, 0, 124);
        noise(.13, 1450, .098);
      }
    }
    if (now < nextMotion) return;
    const speed = Math.min(1, Math.hypot(f.vx || 0, f.vy || 0, f.vz || 0)/29);
    if (f.phase === 'reel' && (!f.winch || f.length > f.minimum)) {
      tone(333, .28, 'triangle', .094, 0, 408 + 153*speed, .135);
    }
    noise(.48, 730 + speed*2430, .047 + .114*speed, 0, .268);
    nextMotion = now + .375;
  }
  function cutSound(state,now){
    const take=state.moment;
    const starting=take!==currentTake;
    if(starting){
      currentTake=take;beatIndex=0;
      beats=take?cueTrack(take.shot.id,take.at,take.side||1):[];
    }
    if(!take||take.manual||state.handsetOpen||state.storyClip||state.scoped)return;
    const age=now-take.at;
    if(!beats||age<0||age>=take.shot.seconds)return;
    while(beatIndex<beats.length){
      const {when,kind,sample,level,pitch,pan}=beats[beatIndex];
      const late=age-when*take.shot.seconds;
      if(late<0)return;
      beatIndex++;
      // Resuming audio halfway through a take must not trigger old sounds.
      if(late>.18||starting&&age>.2&&late>.04)continue;
      if(stage.ready){
        stage.trigger(sample,level,{pitch,pan});
        continue;
      }
      switch(kind){
        case 'record':noise(.43,2170,.08,.01,.12);noise(.03,3100,.08,.2);break;
        case 'one':case 'two':case 'three':tone({one:196,two:293.66,three:349.23}[kind],.29,'sine',.12);break;
        case 'call':tone(882,.115,'sine',.071,0,1080);break;
        case 'pop':tone(251,.125,'sine',.22,0,751);noise(.2,4430,.069,0,.08);break;
        case 'latch':noise(.064,3700,.22);tone(712,.06,'triangle',.13,.032,337);break;
        case 'thud':noise(.15,530,.29);tone(131,.18,'sine',.38,.011,45);break;
        case 'knock':noise(.097,1230,.24);tone(156,.092,'triangle',.31,.015,62);break;
        case 'fabric':noise(.24,926,.12,0,.065);break;
        case 'paper':noise(.14,4300,.12);noise(.12,3240,.085,.062);break;
        case 'fold':noise(.09,2980,.15);tone(236,.051,'sine',.07,0,78);break;
        case 'metal':noise(.12,3380,.17);tone(1218,.19,'sine',.085,.009,1165);tone(1752,.25,'sine',.046,.028);break;
        case 'splash':noise(.37,2211,.12,0,.11);tone(617,.07,'sine',.06,.095,993);break;
        case 'wind':noise(1.38,652,.083,0,.49);noise(.87,1170,.04,.21,.23);break;
        default:noise(.091,1160,.084,.005,.026);
      }
    }
  }
  function update(state,traffic=[],people=[],bearing=state.heading||0,speaking=false) {
    if (!enabled) return;
    if(!audio){
      const talk=speaking||state.film?.talking||state.talkTarget||state.police?.interview;
      records.update(state,musicFor(state,!state.interior&&inAlps(state.x,state.z)),talk?1:0);
      return;
    }
    // iOS can interrupt a context while the page still receives frames.
    // Do not queue a pile of motors against a frozen audio clock.
    if (audio.state && audio.state !== 'running') {
      if (worldBus) pause();
      return;
    }
    const now = state.time;
    if (now < previous) reset();
    previous = now;
    const next = state.interior ? 'inside' : state.customCast ? 'event' :
      state.crossing?.mode || (state.ferry ? 'ferry' : state.swing ? 'flight' : state.onTrain ? 'rail' : 'street');
    const changed = next !== scene;
    if (changed) {
      detach();
      nextMotion = 0;
      scene = next;
    }
    if (!worldBus) {
      worldBus=trim(stage.bus.effects);
      cityBus=trim(stage.bus.city);
    }
    output = worldBus;
    try {
      if (flight && next !== 'flight') {
        flight = undefined;
        if (next === 'street' && now - state.landedAt < .18) {
          tone(129, .23, 'triangle', .24, 0, 51);
          noise(state.swimming ? .52 : .115, state.swimming ? 1610 : 914, .21, .025);
        }
      }
      if (next === 'flight') harness(state.swing, now);
      if (next === 'strait' || next === 'water' || next === 'tram' || next === 'cable' || next === 'ferry') {
        transit(state.crossing || state.ferry, changed, now);
      }
      if (next === 'street' && state.city) {
        output=cityBus;
        street(state,traffic,people,now);
        output=worldBus;
      }
      scape.update(state,traffic,people,bearing,speaking);
      cutSound(state,now);
      surroundings(state,now);
    } finally {
      output = undefined;
    }
  }
  function scrape(cell){
    const t=digBeat(cell),beat=Math.floor(t),previous=lastScrape;
    lastScrape=beat;
    // Never backfill missed strokes after a gap. Leave quiet strokes between
    // contacts so the guard warning remains clear during the entire minute.
    if(previous!==beat-1||t-beat>.2||!gainFor(prefs,'effectsMix'))return;
    const accent=beat%5===0;
    if(beat%3===1&&!accent)return;
    noise(.247,1740+264*(beat%4),accent?.059:.041,0,.138+.017*(beat%3));
    if(accent)tone(1370+19*(beat%7),.112,'sine',.035,.008,1180);
    else if(beat%3===2)noise(.046,1380,.05,.29);
  }
  let rotorBeat=0, airStrike;
  function surroundings(state,now) {
    const air=state.police?.air;
    if(air && !state.interior && !state.customCast) {
      const gain=Math.max(0,1-Math.hypot(air.x-state.x,air.z-state.z,air.altitude)/136);
      if (air.crash?.impact!=null) {
        if (gain && airStrike!==air.crash && now-air.crash.impact<.24) {
          airStrike=air.crash;
          play('explosion');
        }
      } else if (gain && (now>=rotorBeat || now<rotorBeat-.49)) {
        rotorBeat=now+.435;
        output=cityBus;
        const pitch=air.crash?52:66+.38*air.speed;
        for(let i=0;i<4;i++)tone(pitch,.105,'triangle',gain*.092,i*.109,pitch*.58);
        noise(.46,air.crash?1730:440,gain*(air.crash?.12:.035),0,.32);
        output=worldBus;
      }
    }
    if(state.jail?.digging)scrape(state.jail);
    else lastScrape=undefined;
    if (!stage.ready && state.collision && impact !== state.collision) {
      impact = state.collision;
      if (now - impact.at < .16 && Math.hypot(impact.x - state.x, impact.z - state.z) < 31) {
        play(impact.kind === 'blast' || impact.wreck ? 'explosion' : 'crash');
      }
    }
    if (state.pulse && pulse !== state.pulse.at) {
      pulse = state.pulse.at;
      if (now - pulse < .16) play('discharge');
    }
    if (state.smokeUntil && smoke !== state.smokeUntil) {
      smoke = state.smokeUntil;
      if (smoke - now > 11.84) play('smoke');
    }
    const proximity = Math.min(1, state.siren || 0);
    if (!stage.ready && proximity > .05 && nextSiren <= now && scene !== 'inside') {
      const gain = .38 * proximity * proximity + .01;
      tone(500, .363, 'triangle', gain, 0, 836, .284);
      tone(836, .339, 'triangle', gain, .322, 500, .254);
      nextSiren = now + .69;
    }
    if (!stage.ready && state.weather === 'rain' && scene !== 'inside' && nextRain <= now) {
      output=cityBus;
      if(alpineSnow(state))noise(1.19,980,.035,0,.74);
      else noise(1.19, 4590, state.inCar || state.onTrain ? .038 : .074, 0, .952);
      output=worldBus;
      nextRain = now + .99;
    }
    if (scene === 'rail') {
      if (!rail) play('train');
      rail = true;
      if (!stage.ready && state.speed > 1 && nextRail <= now) {
        for (const at of [0, .121]) {
          noise(.116, 1333, .24, at);
          tone(126, .125, 'triangle', .24, at, 76);
        }
        nextRail = now + .519;
      }
      return;
    }
    rail = false;
    if (now < nextStep || !state.speed || state.jumpAge || state.swing || state.crossing || state.ferry) return;
    if(state.downhill){
      noise(.21,520+state.speed*28,.06);
      tone(159,.026,'triangle',.019);
      nextStep=state.time+.16;
      return;
    }
    if(stage.ready)return;
    const pace = Math.abs(state.speed);
    if (state.inCar) {
      if (state.weather === 'rain' && pace > 5 && now >= nextSpray && !state.interior &&
          state.rideType !== 'boat' && state.rideType !== 'plane' && state.rideType !== 'helicopter') {
        const force = Math.min(1, (pace - 5) / 20);
        noise(.55, 1020 + 1840 * force, .039 + .088 * force, 0, .343);
        nextSpray = now + .431;
      }
      const freq = 35 + pace * 2.5;
      tone(freq, 0.22, 'triangle', 0.2, 0, freq * 1.12);
      nextStep = state.time + 0.15;
    } else {
      tone(state.swimming ? 280 : 124, 0.13, 'triangle', 0.18, 0, 45);
      nextStep = state.time + (pace > 5 ? 0.19 : 0.33);
    }
  }
  function previewEnd(){
    if(preview&&stage)stage.stop(preview);
    preview=null;
  }
  // Settings are only open with the simulation paused. Preview the group
  // being edited through its actual fader without moving the game clock.
  function checkMix(group){
    if(!enabled||!stage||!Object.hasOwn(stage.bus,group))return false;
    wake();
    previewEnd();
    // A previously narrated film can leave the film bus at its speech level.
    if(group==='film')stage.narration(false);
    preview=group;
    const selected=stage;
    const listen=()=>{
      if(selected!==stage||group!==preview)return;
      if(!stage.ready){
        const sink=trim(stage.bus[group]);
        output=sink;
        tone(440,.24,'triangle',.3);
        output=undefined;
        return;
      }
      const sample=(id,v,delay=0,pan=0,pitch=1,length=1.65)=>
        stage.trigger(id,v,{group,delay,pan,pitch,length,tail:.124});
      switch(group){
        case 'music':
          [0,3,7,2].forEach((k,i)=>sample('felt',.26,i*.228,(i-2)*.15,2**(k/12),1));
          sample('strings',.115,0,.24,1.122);break;
        case 'menu':sample('coins',.33);break;
        case 'effects':sample('latch',.37,0,-.24);sample('door',.39,.27,.13);break;
        case 'city':sample('rain',.17);sample('tyres',.18,.12,-.48,1.25);
          sample('saloon',.15,.39,.41,.92);break;
        case 'film':sample('swell',.31);sample('bars',.29,1.22,-.16,.68);break;
      }
    };
    if(loading)loading.then(listen);
    else listen();
    return true;
  }
  function routeFilm(video,narrated=false){
    video.muted=!prefs.sound||!gainFor(prefs,'filmMix');
    const nativeVolume=gainFor(prefs,'filmMix')*(narrated?.61:1);
    if(!enabled||!audio){
      video.volume=nativeVolume;
      return;
    }
    stage.narration(narrated);
    try{
      let node=media.get(video);
      if(!node){
        node=audio.createMediaElementSource(video);
        media.set(video,node);
      }
      video.volume=1;
      node.disconnect();
      node.connect(stage.bus.film);
    }catch{video.volume=nativeVolume;}
  }
  return { enable, play, update, reset, pause, wake, configure, checkMix, previewEnd, routeFilm,
    records:{
      get native(){return nativeMusic();},
      play(id){wake();return records?.audition(id)??false;},
      stop(){records?.pause();},
      leaveBrowser(){records?.leaveBrowser();},
      status:()=>records?.status()
    },
    radioOutput:()=>enabled&&stage?{audio,target:stage.bus.music,stage,records}:null,
    get supported(){const w=host??globalThis.window;return !!(w?.AudioContext||w?.webkitAudioContext);},
    get ready(){return !!stage?.ready;}
  };
}
