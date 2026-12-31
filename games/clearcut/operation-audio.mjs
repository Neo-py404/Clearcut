// Reuse the game's decoded bank, device session, category volumes, score
// clock, local music decks and limiter. No new context per encounter.
import {createScore} from './score.mjs';
import {focusStrength} from './focus.mjs';
import {inverFlight} from './operation-camera.mjs';
import {tunnel} from './operation-route.mjs';
import {createRadio} from './radio.mjs';

const range=(x,a,b)=>Math.min(b,Math.max(a,x));
const themes={inver:'viaduct',posten:'lockstep',werft:'dockyard',linie:'current',express:'viaduct',dach:'downdraft',zentrale:'switchboard'};
const spare={shoot:'shot',wound:'hurt',boom:'crash',supply:'coin',team:'notice',task:'notice',won:'mission'};
function at(r,point){
  if(!point)return {pan:0,scale:1};
  const dx=point.x-r.x,dz=point.z-r.z;
  const d=Math.hypot(dx,dz);
  return {pan:range((dz*Math.sin(r.heading)-dx*Math.cos(r.heading))/Math.max(3,d),-.94,.94),
    scale:range(1.17-0.037*d,.15,1)};
}
export function createOperationMix(sound,profile){
  let stage,score,records,index=0,warning=-5,nearMiss=-3,lastReport=-9;
  const radio=profile?.radio;
  const tuner=createRadio(globalThis,sound.radioOutput);
  let tuned=false;
  const fight={film:{scene:'raid'},radio},wrap={film:{scene:'landing'},radio},loss={defeat:true,radio};
  function pause(){
    if(tuned){tuner.pause();tuned=false;}
    if(!stage)return;
    score.stop();stage.dialogue(false,false);stage.stop();
    records?.pause();
    stage=null;score=null;
  }
  function update(r,events,speaking=false){
    for(const event of events)if(event.type==='horn')sound.play('horn',profile?.parked?.horn||0);
    const output=sound.radioOutput();
    if(stage&&output?.stage!==stage)pause();
    if(!output)return;
    if(!stage){
      stage=output.stage;
      records=output.records;
      score=createScore(stage);
      nearMiss=warning=lastReport=-10;
    }
    if(!stage.ready){
      for(const event of events)if(spare[event.type])sound.play(spare[event.type]);
      return;
    }
    const slow=r.reflex?.phase==='wait'?.92:r.reflex?.phase==='move'?.51:
      r.inver&&r.clock-r.inver.closeAt<1.65?.77:focusStrength(r);
    const pitch=1-.39*slow;
    const id=r.site.id;
    const cue=r.phase==='won'?'home':r.phase==='lost'?'lost':r.leap||r.reflex?'hangtime':r.health<23?'pursuit':themes[id];
    const onAir=!!(r.drive&&!r.drive.stopped&&radio?.station);
    if(onAir!==tuned){
      if(onAir)records?.pause();else tuner.pause();
      tuned=onAir;
    }
    // The shared station plays while the city programme and its timed
    // questions remain paused. Never start a second music bed over it.
    if(onAir)tuner.update(profile,0,{sound:true},true);
    const soundtrack=onAir||(id==='inver'||radio?.music?.mode==='tape') && records?.update(r.phase==='won'?wrap:r.phase==='lost'?loss:fight,
      r.phase==='lost'?'lost':'alarm',slow);
    score.update(soundtrack?null:cue);
    stage.dialogue(speaking,false);
    const play=(name,gain,pan=0,rate=1,delay=0,duration)=>stage.trigger(name,gain,{pan,pitch:rate,delay,length:duration});
    const base={inver:'surf',werft:'surf',linie:'interior',zentrale:'interior',express:'wind',dach:'wind',posten:'boulevard'}[id];
    stage.bed('op-floor',base,.126-.068*slow,pitch*.97,-.22);
    const danger=Math.max(1-r.health/39,slow*.82);
    stage.bed('op-heart','heartbeat',Math.max(0,danger)*.246,r.leap?.76:1.16,0,'effects',.09);
    if(id==='posten'){
      stage.bed('op-post','wail',.057+.044*Number(r.team>=3),pitch*.83,.58*sinSweep(r.time));
      if(r.incidentCount){
        const engine=at(r,r.hazard);
        stage.bed('op-van','diesel',r.hazard?(r.hazard.state==='parked'?.087:.41)*engine.scale:0,
          pitch*(r.hazard?.state==='crossing'?1.22:.73),engine.pan);
      }
    }
    if(r.inver){
      const q=at(r,inverFlight(r));
      const lift=r.inver.arrival!==null;
      const approach=r.inver.approachAt===null?0:range((r.clock-r.inver.approachAt)/7.6,0,1);
      stage.bed('op-air','rotor',lift?.17+.22*q.scale:approach*.09,pitch*(lift?1:.87),q.pan);
      const rev=(r.drive?.speed??0)/40;
      const covered=r.drive&&tunnel(r.drive.z);
      stage.bed('op-engine','diesel',r.drive?.15+.11*rev:0,.67+rev*1.14,.08);
      stage.bed('op-bridge','wind',covered?.047:.075-.034*slow+rev*.13,pitch*.95,-.49);
      if(profile?.weather==='rain'){
        const wash=r.drive&&r.first;
        stage.bed('op-rain','rain',covered?.007:wash?.052:.114,pitch*(wash?.76:1),-.24,'city',.19);
        stage.bed('op-tires','wash',covered?.016:.041+rev*.098,pitch*(.77+rev*.29),.36,'city',.24);
      }
    }
    if(id==='dach'){
      const q=at(r,{x:0,z:41});
      stage.bed('op-air','rotor',.066+.21*q.scale,pitch,q.pan);
    }
    if(id==='werft')stage.bed('op-sea','marine',.089,pitch*.78,.51);
    if(id==='express'){
      const brake=r.phase==='won'?range(((r.cine?.elapsed??3)-1)/2,0,1):0;
      stage.bed('op-rail','wheels',.238*(1-brake),pitch*(1.38-.79*brake),.23);
      stage.bed('op-engine','diesel',.084*(1-brake),pitch*1.36,-.48);
    }
    if(r.train){
      const q=at(r,r.train);
      stage.bed('op-rail','wheels',r.train.moving?.2+q.scale*.18:0,pitch*(r.train.z<r.z?1.14:.92),q.pan);
    }
    for(const e of events){
      const w=at(r,e.e||e.from||('x' in e?e:null));
      const v=index++%3;
      switch(e.type){
        case 'equip':play('cloth1',.36,-.27,.94);play('bolt',.45,0,1,.17);break;
        case 'breath':play('swell',.28,-.21,.59);play('wince'+v,.32,0,.74,.12);break;
        case 'checkpoint':play('panel',.23,.15,1.06);play('switch',.18,-.12,1.41,.16);break;
        case 'wire':play('switch',.31,w.pan);play('panel',.27,-w.pan,e.id==='blue'?.92:1.47,.08);break;
        case 'rewind':play('rrip',.29,.48,.59);play('mew',.33,-.27,.82,.061);break;
        case 'challenge':
          play('hush',.43,-.19,.69);
          if(e.kind==='cross'){
            play('switch',.26,-.71*e.side,1.13);
            play('glassKeys',.23,.71*e.side,1.43,.095);
            break;
          }
          if(e.kind==='volley')play('glassKeys',.26,-.24+(.24*(e.beat||0)),[.69,.86,1.035][e.beat||0]);
          if(e.kind==='kick')play('squeak',.203,w.pan,.92);
          else if(e.kind!=='follow')play('burst'+v,.271,w.pan,.63);
          play('switch',.23,.24,1.21,.17);
          break;
        case 'ready':play('clink',.166,0,1.46);play('rim',.19,0,1.14,.045);break;
        case 'weave':
          if(e.kind==='cross')play('squeak',.23,e.side*.57,.66,.19);
          play('cloth'+v,.36,-.51*e.side,.91);
          play('whip'+v,.43,.85*e.side,e.kind==='kick'?.73:1.21,e.kind==='kick'?.24:.065);break;
        case 'karate':play('floorTom',.36,w.pan,.81);play('body'+v,.51,w.pan,.81,.022);
          play('wince'+v,.28,w.pan,.86,.105);break;
        case 'perfect':play('glassKeys',.21,-.29,1.5,.087);play('glassKeys',.13,.29,2,.208);break;
        case 'pair':play('floorTom',.24,-.34*e.side,.91);play('rim',.2,.34*e.side,.83,.09);break;
        case 'late':play('ringOut',.22,-.1,.83);break;
        case 'shoot':{
          const auto=e.weapon==='mg';
          play((auto?'rifle':'pistol')+v,auto?.388:.54,.067,pitch*(auto?1.035+v*.047:1));
          if(v!==2)play('brass'+v,.146,.54,1.07,.092);
          if(stage.now-lastReport>.32){
            play(id==='linie'||id==='zentrale'?'room':'alley',.127,-.22,pitch,.055,.38);
            lastReport=stage.now;
          }
          break;
        }
        case 'enemyShot':play('burst'+v,.203*w.scale,w.pan,.83*pitch,.003,.16);break;
        case 'contact':
          play(e.guarded?'chip'+v:r.details?'splat'+v:'body'+v,.26*w.scale,w.pan,pitch*.964,.02);
          if(e.dead){
            play('fall'+v,.269*w.scale,w.pan,.82*pitch,.18);
            if(e.head)play('clink',.118,w.pan,1.34,.024);
          }
          break;
        case 'metal':play('chip'+v,.159*w.scale,w.pan,pitch,.031);break;
        case 'charge':
          play('radioIn',.22,w.pan,.7);
          play('beacon',.214,w.pan,e.e.commander==='Roth'?.74:1.31,.07);
          break;
        case 'counter':
          play('rrip',.36,w.pan,1.5);
          play('clink',.26,-w.pan,.79,.062);
          break;
        case 'lock':
          if(stage.now>warning+.99){
            play('switch',.154*w.scale,w.pan,1.33);
            warning=stage.now;
          }
          break;
        case 'wound':play('body'+v,.352,w.pan,.86);play(e.armor?'chip'+v:'wince'+v,.31,0,.94,.027);break;
        case 'boom':play('boom',.604*w.scale,w.pan,pitch);play('crumple',.264*w.scale,w.pan,.77,.103);break;
        case 'pin':play('clink',.23,w.pan,1.14);break;
        case 'toss':play('latch',.21);play('toss',.346,.18,.9,.06);break;
        case 'step':play((id==='linie'?'tile':id==='dach'||id==='express'?'metal':'slab')+(index%4),.23,v%2?.12:-.12,1.02);break;
        case 'focus':play('hush',.451,-.14,.85);play('whip'+v,.31,r.leap?.side*.56||0,.62,.099);break;
        case 'roll':case 'hop':play('cloth'+v,.379,-.12,1.05);break;
        case 'spin':
          play('cloth'+v,.295,-e.side*.52,.89);
          play('whip'+v,.349,e.side*.7,.79,.155);
          play('hush',.221,e.side*.26,1.3,.33);break;
        case 'spinHit':
          play('clink',.157,e.side*.12,1.16,.043);
          play('bars',.165,-e.side*.28,1.54,.172);break;
        case 'landing':play('heel'+v,.394,.13,.83);play('cloth'+v,.34,-.12,.88,.063);
          if(e.hits)play('bars',.136,.23,1.67,.14);break;
        case 'reload':play('latch',.36,.2,.72);play('zip',.17,.25,1.69,.169);break;
        case 'loaded':play('bolt',.32,.19,1.04);break;
        case 'swap':play('cloth'+v,.273);play('bolt',.265,.18,1.29,.084);break;
        case 'supply':play('zip',.218);play('coins',.161,.39,1.4,.113);break;
        case 'team':play('radioIn',.248,-.61,.84);break;
        case 'chime':play('trainBell',.309,-.37,1.21);play('trainBell',.296,.37,1.21,.64);break;
        case 'alarm':
          play(({werft:'chain',linie:'switch',express:'trainBell',dach:'radioIn',posten:'foghorn',zentrale:'wardBell'})[id],.355,w.pan,.88);
          play(id==='linie'?'rrip':'alarmBell',.25,w.pan,id==='linie'?1.63:1.12,.162);
          break;
        case 'siren':play('beacon',.27,w.pan,1.21);play('beacon',.26,w.pan,1.48,.24);break;
        case 'boost':play('whip'+v,.34,0,.78);play('clutch',.24,.1,1.38,.12);break;
        case 'tyres':play('clutch',.32,0,.65);play('skid',.18,0,1.1,.09);break;
        case 'pass':play('whip'+v,.237,.37,1.47);play('panel',.181,0,1.31,.088);break;
        case 'vault':play('cloth'+v,.237,.19,1.28);play('metal'+v,.165,-.27,1.19,.045);break;
        case 'launch':play('hush',.4,w.pan,.76);play('whip'+v,.33,w.pan,.64,.24);break;
        case 'slam':play('breach',.37*w.scale,w.pan,.89);play('crumple',.31*w.scale,w.pan,.88,.055);break;
        case 'brake':play('skid',.38*w.scale,w.pan,.86);play('clutch',.31*w.scale,w.pan,.91,.21);break;
        case 'train':play('hush',.4,-.39,1.19);break;
        case 'railPass':play('hush',.28,w.pan,1.16);play('chain',.189,-w.pan,1.42,.046);break;
        case 'cue':play('swell',.248,-.14,e.kind==='arrival'?1.08:1.48);break;
        case 'advance':
          if(e.beat===0)play('heel1',.286,-.29,.95);
          if(e.beat===1)play('heel0',.254,.18,.83);
          if(e.beat===2)play('bolt',.392,.11,.96);
          break;
        case 'task':play('panel',.27,.22,1.18);break;
        case 'outro':{
          const sounds={werft:['cloth1','heel0','diesel'],linie:['tile1','trainBell','door'],express:['latch','skid','trainBell'],
            dach:['radioIn','latch','rotor'],posten:['file','paper','zip'],zentrale:['wardBell','latch','chuckle']};
          play(sounds[id][e.beat],.23,(e.beat-1)*.25,e.beat===1?1.14:.94,0,.84);
          break;
        }
        case 'twist':play(({werft:'chain',linie:'trainBell',posten:'barrier',express:'bolt',dach:'blade',zentrale:'breakIn'})[id],.469,.15,.76);break;
        case 'lost':play('ringOut',.29,0,.78);break;
        case 'won':play('file',.32,-.12,1.1);play('cash',.31,.32,1.13,.41);break;
      }
    }
    if(stage.now>nearMiss+.37){
      const b=r.shots.find(s=>Math.hypot(r.x-s.x,r.z-s.z)<1.49);
      if(b){
        play('whip'+(index%3),.18,at(r,b).pan,pitch*.91);
        nearMiss=stage.now;
      }
    }
  }
  return {update,pause};
}
const sinSweep=t=>Math.sin(t*.483);
