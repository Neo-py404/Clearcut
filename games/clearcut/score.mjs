// Music is sequenced on the audio clock in eighths. One original four-note
// refrain travels from Milo's kitchen to the bank, then comes home inverted.
const cues={
  switchboard:{bpm:144,roots:[2,2,2,5,2,2,10,9],line:[74,69,68,69,74,77,70,69],keys:'pluck',beat:3},
  lockstep: {bpm:148,roots:[2,2,5,0,10,7,2,9],line:[74,81,77,76,70,74,69,64],keys:'bow0',beat:3},
  hangtime: {bpm:74,roots:[2,10,7,9],line:[81,77,76,74,69,65,64,62],keys:'glassKeys'},
  dockyard: {bpm:126,roots:[2,2,0,10,7,7,9,9],line:[62,69,65,70,67,65,64,61],keys:'feltBass',beat:3},
  viaduct: {bpm:139,roots:[9,9,5,0,7,7,9,4],line:[69,76,81,79,76,74,71,68],keys:'bow0',beat:3},
  current:  {bpm:156,roots:[2,10,7,9,2,0,10,9],line:[74,81,79,76,77,72,69,73],keys:'pluck',beat:3},
  downdraft:{bpm:132,roots:[7,10,2,2,7,9,10,9],line:[79,82,81,77,76,79,77,73],keys:'strings',beat:3},
  room:     {bpm:70,roots:[2,10,5,0,2,10,7,9],line:[74,77,81,76,74,69,65,64],keys:'felt'},
  home:     {bpm:80,roots:[5,0,2,10,5,0,7,10],line:[76,81,77,74,72,69,67,65],keys:'glassKeys'},
  day:      {bpm:94,roots:[5,9,10,0,5,9,7,0],line:[69,72,76,77,74,72,69,67],keys:'felt',beat:1},
  night:    {bpm:84,roots:[2,7,10,9,2,5,7,0],line:[77,76,69,65,67,69,72,74],keys:'glassKeys',beat:1},
  peak:     {bpm:72,roots:[10,5,0,2,7,5,0,2],line:[81,84,79,77,74,77,76,72],keys:'glassKeys'},
  ride:     {bpm:109,roots:[2,0,10,5,2,0,7,10],line:[74,77,81,76,79,77,76,72],keys:'pluck',beat:2},
  vault:    {bpm:94,roots:[2,2,10,9,2,2,7,9],line:[62,65,69,64,62,65,70,69],keys:'feltBass',beat:2},
  alarm:    {bpm:126,roots:[2,2,10,9,2,2,7,9],line:[74,77,81,76,74,77,82,81],keys:'pluck',beat:3},
  pursuit:  {bpm:136,roots:[2,5,0,7,2,5,10,9],line:[81,79,77,76,74,77,81,76],keys:'pluck',beat:3},
  shelter:  {bpm:88,roots:[2,2,7,9,2,2,10,9],line:[62,69,65,64,62,65,70,69],keys:'feltBass'},
  prison:   {bpm:76,roots:[2,10,2,9],line:[69,65,64,62,70,67,64,61],keys:'feltBass'},
  breakout: {bpm:112,roots:[2,0,7,9],line:[74,77,81,76,72,70,69,65],keys:'glassKeys',beat:2},
  lost:     {bpm:59,roots:[2,10,7,9],line:[76,77,69,65,64,62,61,62],keys:'felt'}
};
const urgent=new Set(['alarm','pursuit','lost','breakout','lockstep','hangtime','dockyard','current','downdraft','viaduct','switchboard']);
const low=new Set(['room','prison','lost','shelter']);
const minor=new Set([2,7,9]);
const rootFor={strings:48,feltBass:48,sub:36,bow0:48,bow1:48,brassWave:36};
// Offline arrangements share the chord changes with the live score.
export function scorePhrase(name){
  const {bpm,roots,line}=cues[name];
  return {bpm,roots:roots.slice(),line:line.slice()};
}
export function musicFor(s,windy=false){
  const f=s.film||{},scene=f.scene;
  if(s.defeat)return 'lost';
  if(s.arrest)return 'shelter';
  if(s.jail)return s.unit==='tunnel'||s.jail.equipped||s.jail.key?'breakout':'prison';
  if(scene==='raid'||scene==='fuse'||f.retreatAt>s.time)return 'alarm';
  if(['vault','return','leave','service'].includes(scene))return 'alarm';
  if(['counter','bag','till','unlocked'].includes(scene))return 'vault';
  if(s.stars&&s.rating==='brutal'){
    if(s.police?.hidden||s.interior||s.police?.interview)return 'shelter';
    return s.stars>1||s.siren>.3?'pursuit':'vault';
  }
  if(scene==='shelter'||scene==='stand'||scene==='hideout'||s.doorPuzzle)return 'shelter';
  if(['shift','ward','letter','promise'].includes(scene))return 'room';
  if(scene==='end'||scene==='profession')return 'home';
  if(s.radio?.station||s.talkTarget?.duty?.stage||s.parkRound)return null;
  if(s.downhill||s.swing||s.race||s.trialIndex!=null||s.inCar&&Math.abs(s.speed)>10)return 'ride';
  if(windy||s.onRoof)return 'peak';
  if(s.interior||s.city?.job==='stage')return null;
  return s.night?'night':'day';
}

function playBeat(stage,name,step,delay){
  const part=cues[name], bar=Math.floor(step/8), b=step%8, n=part.roots.length;
  const a=bar%n,section=Math.floor(bar/n)%4;
  // Leave windows for the city to come forward. The quiet bars are musical
  // rests and use no active voices. Alerts can interrupt them immediately.
  if((name==='day'||name==='night')&&section===3)return;
  if(low.has(name)&&section===2&&a>2)return;
  const pulse=30/part.bpm, fast=part.beat===3, p=part.roots[a];
  const root=36+p-(p>7?12:0);
  const third=minor.has(p)&&!(p===9&&fast)?3:4;
  const late=b%2&&part.beat===1?.043:0;
  const voice=(id,midi,gain,pan,len,after=0)=>{
    const pitch=2**((midi-(rootFor[id]??60))/12);
    stage.trigger(id,gain,{pitch,group:'music',pan,delay:delay+late+after,length:len*pulse,tail:Math.min(.21,len*pulse*.26)});
  };
  const drum=(id,gain,pan=0,pitch=1)=>stage.trigger(id,gain,{group:'music',pan,pitch,delay:delay+late});
  if(!b){
    voice('strings',root+12,fast?.139:.137,-.35,9);
    voice('strings',root+19,fast?.072:.104,.37,8,.037);
    if(!fast&&!(a%2&&low.has(name)))voice('felt',root+24+third,.16,.23,6,.041);
    if(name==='peak')voice('glassKeys',root+31,.13,-.45,7,.29);
  }
  if(!part.beat){
    if(name==='hangtime'){
      if(!b||b===4)voice('sub',root,.144,.02,4.3);
      if(!b||b===3||b===5)voice('glassKeys',part.line[(a*2+b)%8],.178,b%2?.44:-.4,3.8,.015);
      return;
    }
    const clockwork=name==='shelter'||name==='prison';
    if(clockwork&&b%2===0)drum('rim',b===0?.09:.041,b===0?-.29:.32,b===0?.59:.77);
    if(b===0||b===5&&a%2===0||b===7&&a===n-1){
      const i=(a+(b===0?0:b===5?1:2)+section*2)%8;
      voice(part.keys,part.line[i]-(clockwork?12:0),b?.142:.228,b?-.26:.14,b?3:5);
    }
    if(name==='lost'&&b===3)voice('glassKeys',part.line[7-a],.058,.42,5);
    return;
  }
  const beat=part.beat;
  const kick=!b||b===4&&beat!==1||b===5&&beat===1||
    b===3&&fast||b===7&&fast&&a%2===1;
  if(kick){
    drum('kick',fast?.35:beat===2?.273:.19);
    voice('sub',root+(b===7?7:0),fast?.242:.18,.01,b===0?3.35:1.7,.027);
  }
  if(b===2||b===6)drum(beat===1?'rim':fast&&b===2?'floorTom':'snap',beat===1?.125:fast?.179:.16,-.11,b===2?.91:1);
  if(b%2||fast)drum('tick',b%2?.086:.039,b===3?-.31:.29,b===7?.83:1.05);
  if(b===7&&a===n-1)drum('rim',.114,.27,1.4);
  if(fast){
    if(name==='switchboard'){
      if(!b||b===3||b===6)voice('feltBass',root+12,.204,.09,b===6?1.76:2.8);
      if(!b||b===2||b===5||b===7)voice('pluck',part.line[(a+b)%8],.182,b<4?-.36:.42,2.14);
      if(b===4&&a%2===0)voice('bow1',root+19,.17,-.18,5.34);
      if(b===1||b===7)drum('switch',.072,b===1?-.45:.45,b===1?.75:1.5);
      return;
    }
    if(name==='viaduct'){
      // Pairs of rail joint clicks under a bowed ostinato.
      if(b%4<2)drum('metal'+((bar+b)%4),b%4?.066:.102,b<4?-.43:.43,b%4?1.31:.91);
      if(b===0||b===3||b===5)voice('bow0',root+(b===3?19:12),.23,-.19,2.12);
      if(b===2||b===7)voice('glassKeys',part.line[(a+(b===7?1:0))%8],.151,.28,3.35);
      if(!b&&a%2===0)voice('brassWave',root+7,.166,.12,5.61);
      return;
    }
    if(name==='dockyard'){
      // Offset, pitched steel blows, with the last eighth left to the surf.
      if(b===0||b===3||b===6)voice('feltBass',root+(b===3?19:12),.229,.27,2.48);
      if(b===1||b===4||b===6)drum('metal'+(bar+b)%4,b===4?.128:.093,b===1?-.44:.31,b===6?.68:1.23);
      if(!b&&a%2===0)voice('brassWave',root,.205,-.37,5.53);
      if(a%2===1&&(b===2||b===5))voice('bow0',part.line[(bar+b)%8]-12,.208,-.22,2.54);
      return;
    }
    if(name==='current'){
      for(const k of [0,1]){
        if((b+2*k+a)%4===1)continue;
        const step=[0,7,12,7,third,12,7,15][(b+3*k)%8];
        voice(k?'glassKeys':'pluck',root+12+step+k*12,k?.084:.171,k?.36:-.31,.84,k*pulse*.5);
      }
      if(b===2||b===6)drum('clink',.098,b===2?-.38:.18,1.25);
      if(a%2&&!b)voice('bow0',root+12,.19,.05,2.14);
      return;
    }
    if(name==='downdraft'){
      if(!b||b===5)voice('brassWave',root+(b?12:0),.198,-.28,b?2.7:4.27);
      if(!b||b===3||b===6)voice('bow1',root+12+(b===3?7:b===6?third:0),.21,.33,1.97);
      if(b===4||b===7)drum('floorTom',.153,b===4?.13:-.22,b===4?.74:.91);
      if(!b||b===4)voice('strings',part.line[(a*2+(b?1:0))%8]-12,.147,.13,4.34);
      return;
    }
    if(name==='lockstep'){
      if(b===0||b===6)voice('brassWave',root+(b?7:0),b?.116:.194,-.22,b?2.3:3.6);
      if(!b||b===3||b===5)voice('bow0',root+12+[0,0,0,7,0,third][b],.211,.31,1.8);
      if(b===1||b===3||b===7)voice('bow1',root+19,.135,-.41,.89,pulse*.5);
      if(a%2&&b===7)drum('bars',.076,.35,1.5);
      if(a%4===3||section===2)voice('felt',part.line[7-b],.134,.17,1.81);
      return;
    }
    const chase=name==='pursuit';
    const octave=chase&&a%4===2?12:0;
    const knot=[0,0,7,0,third,7,0,12][b];
    if((b+section)%4!==1||chase){
      voice('bow'+(b%2),root+12+knot+octave,b%3===0?.264:.18,b%2?-.32:.28,1.49);
    }
    if(!b&&a%2===0)voice('brassWave',root,.207,.08,6.7);
    if(b===3||b===7&&a%2)drum('floorTom',.162,b===3?.26:-.3,b===3?.94:1.21);
    if(a%4===3&&b>=4)voice('felt',part.line[b-4]-(chase?0:12),.167,-.21,1.94);
    if(chase&&(b===1||b===5||b===7))voice('bow1',root+24+(b===1?7:0),.159,-.28,.78,pulse/2);
  }else if(beat===2&&b%2||beat===1&&(b===1||b===4||b===7)){
    const i=(a*3+Math.floor(b*.5)+section)%8;
    const midi=part.line[i]-(a%4===3?12:0);
    const key=name==='vault'&&a%2===0?'bow0':part.keys;
    voice(key,midi,.163,b%4<2?-.24:.32,beat===1?2.7:1.32);
  }
  if(beat>=2&&a%4===3&&b===3)drum('swell',fast?.129:.074,.18,1.34/(5*pulse));
}

export function createScore(stage){
  let current=null,next=0,index=0;
  function stop(){
    stage.stop('music');
    current=null;
    index=0;
    next=0;
  }
  function update(wanted){
    const now=stage.now;
    if(!wanted||!stage.ready){
      if(current)stop();
      return;
    }
    // Changes in danger take the very next eighth. Ordinary changes wait
    // for the end of the bar, so a speed fluctuation cannot restart a phrase.
    if(!current){current=wanted;next=now+.019;}
    if(next<now-.035)next=now+.014;
    while(next<now+.135){
      if(current!==wanted&&(index%8===0||urgent.has(wanted)||urgent.has(current))){
        if(urgent.has(wanted))stage.trigger('bars',.12,{group:'music',delay:Math.max(0,next-now),pitch:.57});
        current=wanted;
        index=0;
      }
      playBeat(stage,current,index++,Math.max(0,next-now));
      next+=30/cues[current].bpm;
    }
  }
  return {update,stop,get part(){return current;}};
}
