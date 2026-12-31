// Timed counters stay in the live run. The action clock is in unscaled
// seconds. A new press must fall inside each window, even between beats.
const {sin,cos,PI}=Math;
const unit=x=>Math.min(1,Math.max(0,x));
const smooth=t=>{const u=unit(t);return u*u*(3-2*u);};
const span={story:2.45,action:1.9,risk:1.29};
export const counterNames={sway:'Kugelzeit',kick:'Wirbeltritt',vault:'Luftwechsel',follow:'Nachsetzen',volley:'Salvenkonter',cross:'Kreuzfeuer'};
const salvoLength=[.82,.99,.93],salvoTime=[.91,.72,.55];
export const salvoRounds=e=>Math.ceil(e.health/76);
export const counterAction=kind=>kind==='kick'?'Treten':'Schiessen';
export const goldStart=.71;
export const goldEnd=.93;
export const terminals=[
  {kind:'terminal',id:'red',x:4.22,z:16.78,color:0xf96559,label:'Rot · Zweite Chance'},
  {kind:'terminal',id:'blue',x:-4.22,z:16.78,color:0x59cdff,label:'Blau · Leben und Schutz'}
];
export function counterPhase(c){
  if(!c)return null;
  const fraction=unit(c.age/c.limit);
  return {wait:c.phase==='wait',fraction,gold:fraction>=goldStart&&fraction<=goldEnd,
    progress:unit(c.anim/c.length),left:Math.max(0,c.limit-c.age)};
}
function arm(c,kind,mode){
  c.kind=kind;
  c.phase='wait';c.age=0;c.anim=0;c.hit=false;c.gold=false;c.award=0;
  c.length=kind==='kick'?.84:kind==='vault'?1.03:kind==='cross'?1.07:.81;
  c.limit=span[mode]*(kind==='follow'?.8:kind==='cross'?.72:1);
  if(c.salvo){
    c.length=salvoLength[c.salvo.index];
    c.limit*=salvoTime[c.salvo.index];
  }
  c.limit*=c.windowScale??1;
  c.warned=false;
}
export function openCounter(r,e,kind,scripted,rays){
  const c={id:e.id,side:(r.serial++%2?1:-1),scripted,elapsed:0,
    heading:Math.atan2(e.x-r.x,e.z-r.z),distance:Math.hypot(e.x-r.x,e.z-r.z)};
  if(r.inver)c.windowScale=1.36-.22*r.inver.difficulty+.08*Math.min(r.inver.escapes,3);
  if(rays)c.salvo={rays,index:0,count:salvoRounds(e),low:e.commander==='Roth'};
  arm(c,kind,r.mode);
  r.reflex=c;
  return c;
}
export function advanceSalvo(r){
  const c=r.reflex;
  c.salvo.index++;
  c.side*=-1;c.elapsed=0;c.connected=false;
  arm(c,'volley',r.mode);
}
export function followCounter(r){
  const c=r.reflex,e=r.enemies[c.id];
  c.distance=Math.hypot(e.x-r.x,e.z-r.z);
  c.heading=Math.atan2(e.x-r.x,e.z-r.z);
  arm(c,'follow',r.mode);
}
export function crossCounter(r,e){
  const first=r.reflex;
  const heading=Math.atan2(e.x-r.x,e.z-r.z);
  const turn=Math.atan2(sin(heading-first.heading),cos(heading-first.heading));
  const c={id:e.id,side:Math.sign(turn)||1,elapsed:0,heading,turn,
    distance:Math.hypot(e.x-r.x,e.z-r.z),firstHit:first.impactAt,windowScale:first.windowScale};
  arm(c,'cross',r.mode);
  r.reflex=c;
}
// Sample the press against the most recent visible frame before advancing
// the clock. The first rendered frame at 0.0 s can no longer yield a hit.
export function advanceCounter(c,pressed,dt){
  c.elapsed+=dt;
  if(c.phase==='rewind'){
    c.anim+=dt;
    c.age=c.limit*(1-unit(c.anim/c.length));
    if(c.anim>=c.length){
      c.elapsed=0;
      arm(c,c.kind,c.difficulty);
      return 'again';
    }
    return;
  }
  if(c.phase==='wait'){
    if(pressed&&c.age<c.limit){
      c.gold=counterPhase(c).gold;
      c.phase='move';
      return 'start';
    }
    c.age=Math.min(c.limit,c.age+dt);
    if(c.age>=c.limit){
      c.phase='miss';c.length=.43;
      return 'miss';
    }
    if(!c.warned&&c.age>=c.limit*goldStart){c.warned=true;return 'tick';}
    return;
  }
  c.anim+=dt;
  if(c.phase==='move'&&!c.hit&&c.anim>=contactTime(c)){
    c.hit=true;
    return 'impact';
  }
  if(c.anim>=c.length)return 'end';
}
const contactTime=c=>c.salvo?[.373,.435,.36][c.salvo.index]:c.kind==='kick'?.438:c.kind==='vault'?.424:c.kind==='cross'?.43:.21;

// Body, opposing tracer, shoe and camera share a continuous choreography.
// Positions are relative to the heading of the chosen opponent. At impact
// the boot travels to the torso, the supporting knee stays folded.
export function counterPose(r){
  const c=r.reflex;
  if(!c)return null;
  const {fraction,progress}=counterPhase(c);
  const ready=smooth(c.elapsed/.32);
  const fail=c.phase==='miss';
  const acting=c.phase==='move';
  const strike=acting?smooth(c.anim/contactTime(c)):0;
  const back=smooth((progress-.56)/.44);
  const weight=c.phase==='rewind'?1-smooth(progress):ready*(1-back);
  const stage=c.salvo?.index;
  const kick=c.kind==='kick',flip=c.kind==='vault'||stage===1,follow=c.kind==='follow',cross=c.kind==='cross';
  const slide=cross&&acting?sin(PI*progress):0;
  const k=kick&&acting?Math.sin(PI*progress):0;
  const wind=acting?smooth(c.anim/.32):0;
  const h=c.heading,u=sin(h),v=cos(h);
  let twist=0,bank=0,along=0,height=0,lean=0,duck=0,hurdle=0;
  if(cross){
    // Pivot from the first line of fire, sweep one foot out and fold the
    // planted leg. The shoulders reach the new sight line at contact.
    twist=-c.turn*(1-ready)*(1-strike)-c.side*.55*weight*(1-strike);
    height=-.44*slide;
    lean=c.side*(.27*weight+.53*slide);
    along=.36*slide;
  }else if(kick){
    // Fast quarter turn into the chamber, drive through, recover.
    twist=c.side*(.64*weight-1.25*strike*(1-back));
    height=k*.48;
    along=k*Math.max(-.17,c.distance-1.12);
  }else if(stage===0||stage===2){
    // Duck under the high fan, hurdle the low one. The last shot comes
    // out of the landing with one leg braced and the other swept back.
    const arc=acting?sin(PI*progress):0;
    if(stage===0&&c.salvo.low){
      hurdle=arc;
      height=1.18*arc;
      twist=c.side*(.42*arc-.32*strike*(1-back));
      lean=-c.side*arc*.38;
    }else{
      duck=(stage===0?.92:.75)*arc;
      lean=c.side*(.28*weight+arc*(stage===0?.63:.84));
      height=-.39*duck;
      along=.35*arc;
    }
  }else if(flip){
    height=acting?1.82*Math.sin(PI*progress):0;
    bank=acting&&!r.stillCuts?c.side*PI*2*smooth(progress):0;
  }else if(!follow){
    lean=c.side*weight*(.22+fraction*.43+wind*.49);
    height=-.24*Math.abs(lean);
  }
  const slip=(cross?.61*slide:c.salvo?.index===2?.86*duck:flip?.31*weight:!kick&&!follow?.34*weight:0)*c.side;
  const side=slip+.79*sin(bank);
  const x=r.x+u*along+v*side,z=r.z+v*along-u*side;
  const y=r.jumpY+height+.815*(1-cos(bank));
  return {kind:c.kind,h,x,y,z,heading:h+twist,bank:bank*180/PI,lean,side:c.side,
    fraction,progress,weight,strike:actCurve(c,acting),arc:k,fail,acting,flip,kick,follow,cross,slide,duck,hurdle,stage,
    recoil:c.hit?unit(1-(c.anim-contactTime(c))/.22):0};
}
function actCurve(c,acting){
  if(!acting)return 0;
  return smooth((c.anim-.194)/.224)*(1-smooth((c.anim-.483)/.33));
}

// A different short line after successive reactions. No random draws are
// made by presentation code, so a replay keeps the same beat as the fight.
export const barks={
  cross:['Nela · Mengenrabatt beim Bestatter.','Milo · Scheisse, die liefern im Doppelpack.','Nela · Zwei Abgänge. Ein Formular reicht.'],
  volley:['Milo · Scheisse, war das schon die Chefetage?','Nela · Der Posten ist jetzt frei.'],
  miss:['Milo · Scheisse. Zu langsam.','Nela · Das nennt man wohl Empfang.','Milo · Mist. Noch mal.'],
  kick:['Milo · Der Tritt geht aufs Haus.','Nela · Bitte keine Schuhe auf den Tisch.','Milo · Grüsse vom Bodenpersonal.'],
  follow:['Nela · Scheisse, der hat aufgelegt.','Milo · Und jetzt ist besetzt.','Milo · Das war die Kündigungsfrist.'],
  vault:['Milo · Schöne Scheisse. Meine Knie.','Nela · Landung gut. Zeugen schlecht.'],
  sway:['Milo · Was für ein beschissener Empfang.','Nela · Deine Ausweichmanöver sind steuerfrei.','Milo · Haarscharf. Scheiss Frisur sowieso.'],
  limb:['Milo · Die Scheisse krieg ich nie raus.','Nela · Brauchst du eine Hand? Ach, vergiss es.','Milo · Mist. Das war ein Leihanzug.'],
  spin:['Nela · Sauber. Bis auf die Landebahn.','Milo · Scheisse, ich seh zwei Horizonte.','Milo · War das mein Knie oder seins?'],
  blast:['Nela · Für die Kaution sehe ich schwarz.','Milo · Geil. Jetzt pfeift auch das linke Ohr.','Nela · Ich sag der Versicherung, das war Hagel.'],
  empty:['Milo · Scheisse. Soll ich jetzt werfen?','Nela · Dann nimm die verdammte Pistole.'],
  close:['Nela · Puls?','Milo · Wenn ich das überlebe, kündige ich.','Milo · Scheisse. Das ist diesmal mein Blut.'],
  werft:['Funk · Kai sechs sperren. Schon wieder.','Nela · Ich buche das als Betriebsunfall.','Milo · Scheisse. Ist das Blut oder Rost?'],
  linie:['Durchsage · Der Ersatzbus hat abgesagt.','Durchsage · Bitte hinter der Leiche warten.','Milo · Scheisse. Ich hab kein Ticket.'],
  express:['Zugchef · Die Dachterrasse ist geschlossen.','Nela · Festhalten. Gleich kommt die Scheisskurve.','Milo · Der Speisewagen ist einen Tod weiter.'],
  dach:['Funk · Wer hat den verdammten Lift gerufen?','Nela · Die Aussicht war im Preis inbegriffen.','Milo · Hier oben gibt’s keinen verdammten Notausgang.'],
  zentrale:['Funk · Wir zeichnen dieses Gemetzel auf.','Nela · Ich drück die Eins für Beschwerden.','Milo · Diese Scheissmusik in der Warteschleife.'],
  posten:['Funk · Roth will sie lebend. Hat er „wenn möglich“ gesagt?','Zoll · Für Leichenteile bitte Formular 50 B.','Funk · Scheisse. Der Chef hört mit.'],
  cargo:['Nela · Der war für die Expresslieferung.','Milo · Scheisse. Jetzt ist er ganz flach.'],
  platform:['Durchsage · Endstation. Für manche schon hier.','Milo · Verdammt knapp für eine einfache Fahrt.'],
  signal:['Nela · Kopf noch dran? Gut. Den brauchen wir.','Milo · Na toll. Die Mütze fährt jetzt nach Basel.'],
  rotor:['Milo · Wer hat die Scheissluftpost bestellt?','Nela · Noch ein Stockwerk tiefer und du bist im Büro.'],
  van:['Milo · Parken kostet hier ein Vermögen.','Nela · Sieh’s positiv. Der Fahrer muss nicht zahlen.'],
  reverse:['Milo · War das zweimal dieselbe Scheisskatze?','Nela · Falls du das hier zweimal hörst, ruf zurück.']
};
export function quip(r,kind){
  const list=barks[kind];
  if(!list)return;
  const turn=r.lines[kind]||0;
  r.lines[kind]=turn+1;
  const text=list[(turn+(r.variation||0))%list.length];
  const from=Math.max(r.hintUntil,r.clock+(r.reflex?Math.max(0,r.reflex.length-r.reflex.anim):0));
  r.quip={text,from,until:from+Math.max(2.54,Math.min(3.62,text.length*.063))};
}
export function dispatch(r,kind){
  if(!r.quip||r.quip.until+.58<r.clock)quip(r,kind);
}
// Important cues have priority over dispatch chatter. Speech and the
// subtitle use the same gate, including on a slow or silent device.
export function radioLine(r){
  const q=r.quip;
  return q&&!r.cine&&!r.reflex&&r.phase==='active'&&r.clock>=q.from&&r.clock<q.until&&r.clock>r.hintUntil?q:null;
}
