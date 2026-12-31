import {shirtColor} from './first-person.mjs';
import {profile,stop,hazards,obstacleZ,tunnel,interior,rampHeight,rampLength} from './operation-route.mjs';
import {viaduct} from './operation-viaduct.mjs';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const ink=0x191e35,steel=0x50586c,white=0xffefda,red=0xff493d,gold=0xffb02d;
const degree=180/Math.PI;
const paintFor={taxi:0xffb326,truck:0xeb903e,police:0x325086,van:0xdee0da};

// The city clock pauses on the motorway, so use the light at the slip road
// for the whole drive, the checkpoint, replays and the helicopter pickup.
export function motorwayLight(city,sunset){
  if(!Number.isFinite(city?.hour))return sunset;
  const night=city.hour>=20||city.hour<6;
  const rain=city.weather==='rain',overcast=rain||city.weather==='cloud';
  if(night)return {...sunset,night,rain,overcast,sky:0x09132f,near:0x131b35,
    fog:rain?0x354766:0x282e52,tower:0x212e49,band:rain?0x3b5072:0x463853,
    cloud:0x23324f,road:0x22273c,base:0x141b2d,glint:0x4b6580};
  if(overcast)return {...sunset,day:true,rain,overcast,sky:0x445d79,near:0x344460,
    fog:0x849aae,tower:0x536e8b,band:0x9cb3c2,cloud:0x688297,glint:0x627989,road:0x33394d};
  if(city.hour<7||city.hour>=17)return sunset;
  return {...sunset,day:true,sky:0x246699,near:0x435573,tower:0x637b95,
    fog:0xb5cbd4,band:0xb8e1ed,cloud:0xf3ebdb,road:0x434557,glint:0x716875};
}

// Rain lives in a small world-space volume around the moving camera. Wrap
// at its edges so steering or ducking behind cover does not drag the drops.
const wrap=(v,n)=>v-Math.floor(v/n)*n;
export function motorwayRain(batch,camera,r,now){
  const d=r.drive,t=d?.age??now;
  if(d&&tunnel(d.z))return;
  const eye=camera.getPosition(),f=camera.forward;
  const cx=eye.x+f.x*8,cz=eye.z+f.z*8;
  const speed=d?.speed||0;
  const cap=Math.min(batch.limit-batch.count,r.stillCuts?40:120);
  for(let i=0;i<cap;i++){
    const x=wrap(i*9.6743+t*1.67-cx+10,20)-10;
    const z=wrap(i*7.1922-cz+10,20)-10;
    if((x+f.x*8)*f.x+(z+f.z*8)*f.z<1.8)continue;
    const y=eye.y+wrap(i*5.736-t*(10.1+i%3),10)-5;
    const worldX=cx+x,worldZ=cz+z;
    if(d&&(tunnel(worldZ)||y<eye.y-(r.first?.68:3.93)))continue;
    if(!d&&y<.2)continue;
    const streak=r.stillCuts?.088:.134+i%3*.033;
    batch.beam(worldX,y,worldZ,worldX-.021,y+streak,worldZ+streak*speed*.067,.014,i%5?0x81a1bd:0xc8dbe7);
  }
}

const launchGrade=d=>d.air?d.rise/Math.max(24,d.speed):d.lift?rampHeight/rampLength:0;
const cabinHeading=(d,grade)=>Math.atan(grade*.65-(.048+d.drift*.047)*d.steer);
export function roadView(d,still,first=false,zoom=false){
  const road=profile(d.z),x=road.x+d.lane;
  const bump=roadImpact(d,still),v=still?0:d.speed/40;
  const fov=angle=>zoom&&!d.stopped?Math.atan(Math.tan(angle*Math.PI/360)/1.75)*360/Math.PI:angle;
  const lift=d.lift,grade=launchGrade(d);
  if(first||interior(d)){
    const turn=cabinHeading(d,road.dx)+(d.head||0);
    const tilt=(road.dy+grade*.48)*Math.cos(d.head||0)-.082+(d.pitch||0);
    return {eye:[x+seat,road.y+lift+1.54+.027*bump,d.z],look:[x+seat+16*Math.sin(turn),road.y+lift+1.54+16*tilt,d.z+16*Math.cos(turn)],
      fov:fov(64+2*v),roll:d.steer*v+1.35*bump,first:true};
  }
  // Keep both bumpers inside the frame as the car slows down. A small
  // lateral dolly prepares the player's side of the rear-seat cut.
  const turn=still?0:clamp(1-(stop-d.z)/38,0,1);
  const pan=turn*turn*(3-2*turn);
  const eyeZ=d.z-9.9+.29*bump;
  const lookZ=d.z+11;
  const slide=d.drift*d.steer;
  return {eye:[profile(eyeZ).x+d.lane+2.65*pan+slide*.81,road.y+3.86-9.9*road.dy+.073*bump+lift*.69,eyeZ],
    look:[profile(lookZ).x+d.lane-1.17*pan-slide*.75,road.y+.62+11*road.dy+lift*.77,lookZ],
    fov:fov(52+5.6*v+1.7*bump),roll:(d.steer*1.67+slide)*v+1.72*bump};
}
function roadImpact(d,still){
  const age=d.age-Math.max(d.stoppedAt??-100,d.hitAt.at(-1)??-100,d.landedAt);
  return still||age>.64||age<0?0:Math.sin(26*age)*Math.exp(-6*age)*(d.stopped?.38:1);
}

function car(Mesh,paint,truck=false,player=false,ride=null){
  const g=new Mesh();
  if(!player)g.floor(0,.036,-.1,2.52,5,ink);
  g.box(0,.31,0,2.04,.66,4.41,paint,.55);
  if(player){
    // The same petrol body, rear bench and orange jacket as the dismount film.
    g.box(0,.965,.12,1.83,.064,2.36,ink);
    g.box(0,1.606,.12,1.84,.104,2.38,paint);
    g.box(0,1.023,1.256,1.647,.582,.042,0x324661);
    g.box(0,1.53,-1.077,.43,.058,.054,red);
    g.box(0,1.01,-.785,1.606,.171,.244,0x23283c);
    for(const s of [-1,1]){
      for(const z of [-1.016,.058,1.238])g.box(s*.856,.97,z,.11,.644,.108,paint);
      g.box(s*.855,1.014,.103,.044,.55,2.067,0x283954);
      g.box(s*.458,1.012,.038,.546,.298,.272,0x282539);
      g.box(s*.458,1.303,.038,.322,.152,.134,ink);
      g.box(s*.531,1.126,-.757,.389,.148,.19,0x222037);
      g.box(s*1.026,.646,.125,.035,.078,3.612,ink);
      g.box(s*1.025,.356,.004,.052,.112,3.72,steel);
      g.box(s*.74,.564,-2.221,.48,.297,.098,ink);
      g.box(s*.74,.612,-2.276,.376,.061,.042,gold);
      g.box(s*.718,.746,-2.276,.332,.093,.042,red);
      g.box(s*.798,.983,-.933,.071,.572,.191,paint);
    }
    g.box(0,.932,-1.664,1.936,.114,.995,paint);
    g.box(0,.972,1.693,1.914,.096,.886,paint);
    g.box(0,.957,-2.106,1.98,.096,.22,ink);
    g.box(0,1.049,-2.115,1.94,.043,.19,paint);
    g.box(0,.788,-2.24,.34,.07,.049,steel);
    g.box(0,.393,-2.309,1.12,.051,.027,steel);
    for(const s of [-1,1]){
      g.box(s*.64,.244,-2.275,.22,.102,.124,steel);
      g.box(s*.64,.258,-2.345,.18,.075,.03,ink);
      g.box(s*.18,.653,-2.278,.032,.052,.025,ink);
      g.box(s*.081,.653,-2.278,.071,.052,.025,ink);
    }
    if(ride==='van'){
      g.box(0,.932,-.899,2.02,1.299,2.606,paint);
      for(const s of [-1,1]){
        g.box(s*.49,1.433,-2.216,.754,.531,.056,0x23364d);
        g.box(s*.12,1.112,-2.22,.12,.063,.036,steel);
      }
      g.box(0,.967,-2.212,.045,1.241,.033,ink);
    }else if(ride==='truck'){
      for(const s of [-1,1])g.beam(s*.92,.886,-.97,s*.18,2.45,-1.51,.112,gold);
      g.box(0,2.43,-1.52,.59,.14,1.38,steel);
      g.box(0,1.49,-2.21,.051,1,.05,ink);
      g.box(0,1.34,-2.21,.35,.19,.16,gold);
    }else if(ride==='police'){
      g.box(.36,1.71,.12,.71,.187,.24,0x59afff);
      g.box(-.36,1.71,.12,.71,.187,.24,red);
    }else if(ride==='taxi'){
      g.box(0,1.71,.13,.94,.314,.38,gold);
      g.label('TAXI',0,1.86,-.07,.048,ink);
    }
  }else{
    g.box(0,.96,.12,1.84,.74,2.38,paint);
    g.box(0,1.02,.12,1.886,.54,2.05,0x25364e);
    g.box(0,1.03,.12,1.61,.53,2.44,0x25364e);
    g.box(-.51,1.05,-1.12,.22,.49,.03,0x90aec3);
  }
  g.box(0,.386,-2.219,1.979,.172,.169,player?ink:steel);
  g.box(0,.59,-2.224,.57,.186,.09,white);
  if(truck){
    g.box(0,.8,-1.21,2.29,2.71,3.36,0xbfc8cf,.47);
    g.box(0,.43,1.41,2.13,2.05,1.76,paint,.58);
    g.box(0,1.43,2.31,1.93,.78,.081,0x203149);
    g.box(0,1.49,2.37,.076,.72,.072,steel);
    g.box(0,.75,2.31,1.34,.41,.14,ink);
    for(const s of [-1,1])g.box(s*.861,.64,2.27,.386,.19,.238,white);
  }
  for(const s of [-1,1]){
    if(!player)g.box(s*.77,.73,-2.21,.41,.13,.08,red);
    g.box(s*.706,.66,2.21,.49,.2,.092,white);
    g.box(s*1.05,1.02,1.07,.31,.16,.27,paint);
    for(const z of [-1.34,1.34]){
      g.box(s*.96,.048,z,.34,.58,.72,ink);
      g.box(s*1.13,.16,z,.04,.34,.45,steel);
    }
  }
  return g;
}

// The instruments and wheel share the car transform. A change of view,
// incline or suspension travel never moves the driver relative to the dash.
const seat=.27;
function dashboard(Mesh,paint){
  const g=new Mesh();
  // Cloth bench, stitched ribs, headrests and the folded jacket. Leave
  // the rear window open to the same moving road the driver just passed.
  g.box(0,.36,-.24,2.14,.1,2.89,ink);
  g.box(0,2.092,-.39,2.1,.072,2.41,0x31334a);
  g.box(0,.46,-1.08,1.99,.36,.92,0x2a3049);
  g.box(0,.82,-1.443,2.03,.55,.184,0x303650);
  g.box(0,1.265,-1.65,2,.087,.48,ink);
  for(let i=-5;i<=5;i++){
    g.box(i*.17,.81,-1.052,.149,.053,.74,0x39415a);
    g.box(i*.17,.868,-1.348,.15,.412,.049,0x3a425e);
  }
  for(const s of [-1,1]){
    g.box(.62*s,1.339,-1.403,.397,.263,.154,ink);
    g.box(.62*s,1.387,-1.341,.366,.176,.07,0x414964);
    g.beam(.92*s,1.39,-1.32,.44*s,.85,-1.15,.053,ink);
    g.box(.46*s,.85,-1.12,.094,.071,.122,0xa7373e);
    g.box(.975*s,.4,-.253,.13,.677,2.882,0x25293e);
    g.box(1.017*s,1.077,-.258,.126,.044,2.882,paint);
    g.box(.887*s,.919,.173,.055,.089,.38,steel);
    g.box(.872*s,.967,.182,.06,.03,.29,0xadb8c2);
    g.box(.965*s,1.085,-.51,.135,1.03,.131,ink);
    g.beam(1.02*s,1.09,-1.68,.92*s,2.13,-1.43,.16,ink);
  }
  g.box(-.067,.865,-1.014,.816,.063,.469,0xb94d2b);
  g.box(-.04,.929,-1.045,.624,.038,.379,0xee7941);
  g.box(-.043,.965,-1.039,.041,.006,.37,0xffc470);
  for(const s of [-1,1]){
    g.box(-.06+s*.322,.92,-1.033,.149,.081,.459,0xe56a3a);
    g.box(-.06+s*.322,.923,-.862,.152,.086,.036,0xffbf77);
    g.box(-.06+s*.322,.929,-.823,.147,.077,.026,0x7c3841);
  }
  g.box(0,.672,1.48,2.05,.253,1.13,paint);
  g.box(0,.914,2.021,2.011,.022,.06,0x304152);
  for(const s of [-1,1]){
    g.box(s*.691,.916,1.486,.14,.038,1.08,paint,.74);
    g.box(s*.604,.923,1.494,.019,.014,1.009,0x405969);
    g.beam(s*.973,.872,1.15,s*.872,2.115,.664,.071,ink);
    g.box(s*1.135,1.084,1.09,.324,.199,.167,ink);
    g.box(s*1.135,1.11,.996,.277,.142,.029,steel);
    g.box(s*1.13,1.179,.979,.271,.061,.035,0x8494ac);
  }
  // Two recessed clocks, a row of vents and the lower windscreen seal.
  g.box(0,.49,.901,2.15,.53,.36,ink);
  g.box(0,1.011,1.084,2.144,.032,.09,0x3b4055);
  g.box(0,1.038,1.118,2.144,.025,.034,ink);
  g.box(0,.941,.709,2.08,.018,.06,steel);
  g.box(seat,.79,.927,.602,.388,.24,0x23283f);
  g.box(seat,1.166,.924,.49,.043,.236,0x363d53);
  g.box(seat,.93,.799,.55,.244,.041,0x11162a);
  for(let i=0;i<4;i++){
    g.box(seat-.538,.911+i*.026,.711,.232,.014,.055,steel);
    g.box(seat+.456,.911+i*.026,.711,.149,.014,.055,steel);
  }
  for(const side of [-1,1]){
    const x=seat+.077*side;
    for(let n=0;n<19;n++){
      const a=Math.PI*(n/12-.75);
      g.box(x+Math.sin(a)*.063,1.084+Math.cos(a)*.06,.775,.009,n%3?.007:.014,.008,
        n>=15?red:n%3?0x668698:0x7ce6cf);
    }
    g.box(x,1.082,.75,.019,.019,.018,steel);
  }
  return g;
}
function steeringWheel(Mesh,shirt){
  const g=new Mesh();
  const pt=(a,r,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
  for(let i=0;i<32;i++){
    const a=(i-.5)*Math.PI/16,b=(i+.5)*Math.PI/16;
    const c=i===0?gold:ink;
    g.quad(pt(a,.228,-.023),pt(b,.228,-.023),pt(b,.188,-.023),pt(a,.188,-.023),c);
    g.quad(pt(a,.228,.021),pt(b,.228,.021),pt(b,.228,-.023),pt(a,.228,-.023),i===0?gold:0x454e62);
    g.quad(pt(a,.188,-.023),pt(b,.188,-.023),pt(b,.188,.021),pt(a,.188,.021),0x101326);
  }
  g.box(0,-.064,0,.416,.048,.037,ink);
  g.box(0,-.086,-.006,.123,.091,.052,0x2e334c);
  g.box(0,-.026,-.038,.042,.023,.012,gold);
  // Thumb inside the rim, knuckles on top, cuff ending behind the wrist.
  for(const s of [-1,1]){
    g.box(s*.242,-.233,-.057,.115,.25,.115,shirt);
    g.box(s*.242,-.026,-.055,.117,.018,.122,0x404558);
    g.box(s*.222,-.006,-.044,.101,.042,.116,0x252c46);
    g.box(s*.21,.023,-.029,.087,.073,.091,0xd98c61);
    g.box(s*.192,.068,-.018,.087,.062,.098,0xf4ad72);
    for(let j=0;j<3;j++)g.box(s*(.160+.026*j),.112-j*.006,-.013,.023,.04,.103,0xffc782);
    g.box(s*.144,.066,-.048,.045,.044,.061,0xf4ad72);
    g.box(s*.139,.092,-.067,.026,.019,.024,0xffcf93);
  }
  return g;
}
function instruments(Mesh,show,dash,r,p){
  const item=new Mesh();
  item.box(-.035,.016,0,.458,.066,.086,ink);
  item.box(-.026,.031,0,.42,.052,.09,0x434b60);
  item.box(.02,.083,0,.335,.008,.047,0xabb8bf);
  item.box(-.301,.031,0,.139,.03,.042,ink);
  item.box(-.369,.025,0,.047,.042,.068,steel);
  item.box(.24,.032,-.014,.149,.045,.044,ink);
  item.box(.322,.019,.023,.057,.067,.148,0x2c3245);
  item.box(-.127,.03,.128,.091,.048,.19,0x33394b);
  item.box(-.127,.026,.222,.096,.053,.025,ink);
  for(let j=0;j<5;j++)item.box(-.212+j*.022,.085,0,.009,.008,.073,ink);
  item.box(.107,.042,.1,.081,.044,.16,ink);
  item.box(.107,.086,.117,.064,.007,.108,0x865542);
  item.box(.003,.059,.113,.134,.021,.016,steel);
  item.box(-.056,.059,.072,.016,.021,.087,steel);
  item.box(.023,.062,.063,.016,.021,.039,gold);
  const weapon=show(item,'A7 · Auf Kiras Jacke',undefined,dash);
  weapon.setLocalPosition(-.045,.973,-1.119);
  weapon.setLocalEulerAngles(0,-9,0);
  const hand=new Mesh();
  hand.beam(.29,-.26,.82,.054,-.052,.125,.142,shirtColor(r.outfit));
  hand.box(.055,-.07,.11,.143,.119,.104,0x363d56);
  hand.box(.017,-.037,.032,.114,.074,.12,0xeea271);
  hand.box(-.042,-.051,.01,.046,.048,.084,0xf7b47b);
  for(let j=0;j<4;j++)hand.box(-.028+j*.027,-.047,-.049,.024,.079,.074,0xffbf89);
  const reach=show(hand,'A7 · Griff zur Jacke',undefined,dash);
  const wheel=show(steeringWheel(Mesh,shirtColor(r.outfit)),'A7 · Lenkrad',undefined,dash);
  wheel.setLocalPosition(seat,1.102,.652);
  const needles=[-1,1].map(side=>{
    const g=new Mesh();
    g.box(0,0,0,.008,.059,.006,side<0?gold:0xfa614d);
    const hand=show(g,'A7 · Zeiger',undefined,dash);
    hand.setLocalPosition(seat+side*.077,1.092,.758);
    return hand;
  });
  let wiper;
  if(p.rain&&!r.stillCuts){
    const g=new Mesh();
    g.box(.168,0,0,.351,.012,.014,steel);
    g.box(.478,.007,.009,.499,.016,.027,ink);
    wiper=show(g,'A7 · Wischer',undefined,dash);
    wiper.setLocalPosition(seat-.421,1.059,1.136);
  }
  return d=>{
    const time=d.age-d.takenAt;
    reach.enabled=!r.stillCuts&&d.seat==='armed'&&time<.58;
    weapon.enabled=d.seat==='search'||reach.enabled;
    if(reach.enabled){
      const extend=clamp(time/.24,0,1),lift=clamp((time-.24)/.33,0,1);
      const distance=1-extend;
      const x=.12*(lift+distance),z=.67*distance+.43*lift;
      reach.setLocalPosition(.043+x,1.11-.37*distance+.115*lift,-1.026+z);
      weapon.setLocalPosition(-.045+.12*lift,.973+.115*lift,-1.119+.43*lift);
      weapon.setLocalEulerAngles(0,-9+18*lift,9*lift);
    }
    wheel.setLocalEulerAngles(0,0,32*d.steer);
    const speed=clamp(d.speed/46,0,1);
    needles[0].setLocalEulerAngles(0,0,270*speed-135);
    needles[1].setLocalEulerAngles(0,0,215*speed+(d.braking?0:22)-115);
    if(wiper){
      const phase=tunnel(d.z)?0:Math.min(1,(d.age%2.45)/1.08);
      wiper.setLocalEulerAngles(0,0,34-34*Math.cos(phase*2*Math.PI));
    }
  };
}

function obstacle(Mesh,b){
  const g=new Mesh(),arrow=b.lane===-6?'<<':'>>';
  if(b.kind==='work'){
    for(let j=-1;j<2;j++){
      g.box(j*1.08,0,0,.87,1,.83,red);
      g.box(j*1.08,.51,0,.91,.28,.86,white);
    }
    g.box(0,1.03,0,3.1,1.87,.31,ink);
    g.label(arrow,0,1.97,-.177,.264,gold);
  }else if(b.kind==='pipes'){
    g.box(0,0,0,3,.26,1.78,ink);
    for(let i=0;i<3;i++){
      const x=i===2?0:i===1?.64:-.64,h=i===2?1.21:.26;
      g.box(x,h,0,1.17,1.03,1.82,0x50748b);
      g.box(x,h+.12,-.92,1.22,.82,.07,gold);
      g.box(x,h,-.91,.87,1.04,.09,gold);
      g.box(x,h+.18,-.97,.85,.69,.06,ink);
    }
  }else if(b.kind==='freight'){
    const brand=[0x205268,0x993e44,0x176562,0x353e77][Math.abs(b.z/10|0)%4];
    g.box(0,.35,.12,2.34,.61,6.39,ink);
    g.box(0,.91,.45,2.35,1.71,5.76,brand);
    g.box(0,1.77,2.529,2.4,.75,1.19,ink);
    g.box(0,2.54,2.448,2.39,.15,1.33,white);
    g.box(0,.934,-.76,2.56,2.84,4.98,0xd1dbe0);
    g.box(0,1.38,-3.257,2.47,1.75,.081,brand);
    g.label(arrow,0,2.28,-3.311,.229,white);
    g.box(0,.49,-3.249,2.51,.14,.13,steel);
    g.box(0,.66,-3.254,.55,.21,.119,gold);
    for(const s of [-1,1]){
      for(const k of [-2.02,-1.12,2.4])g.box(s*1.009,.013,k,.415,.86,.762,ink);
      for(const k of [-2.02,-1.12,2.4])g.box(s*1.222,.23,k,.06,.39,.395,steel);
      g.box(s*1.282,1.34,-.76,.046,.42,4.94,brand);
      g.box(s*1.282,1.85,-.76,.046,.09,4.94,gold);
      g.box(s*1.238,1.88,2.54,.16,.38,.14,steel);
      g.box(s*.96,1.08,3.337,.34,.23,.06,white);
      g.box(s*.96,.7,-3.228,.51,.27,.19,red);
      g.box(s*.95,3.59,-3.29,.27,.126,.13,gold);
    }
  }else{
    g.floor(0,.022,0,2.8,1.8,ink);
    for(let i=0;i<3;i++){
      const x=i===2?0:i===1?.7:-.75,y=i===2?1.29:.07;
      g.box(x,y,0,1.34,1.22,1.42,i===2?0xd88736:0xc25536);
      for(const s of [-1,1])g.box(x+s*.38,y,.01,.097,1.24,1.46,0xffd78f);
    }
    g.label(arrow,0,1.93,-.745,.139,ink);
  }
  return g;
}

export function motorwayArt(Mesh,show,r,p){
  const road=viaduct(Mesh,show,p);
  const paint=r.inver.paint??paintFor[r.inver.ride]??0xe35549;
  const coupe=show(car(Mesh,paint,false,true,r.inver.ride),'A7 · Westkai');
  coupe.setLocalScale(.92,.9,.91);
  const dash=r.drive&&show(dashboard(Mesh,paint),'A7 · Armaturen');
  const controls=dash&&instruments(Mesh,show,dash,r,p);
  const traffic=r.drive?[gold,white,0x3d90be,red,0x54b1a4,white].map((paint,i)=>show(car(Mesh,paint,i%3===1),'A7 · Gegenverkehr')):[];
  const works=new Map();
  let active=!!r.drive;
  return (d,loose,now)=>{
    road(d,loose,r.stillCuts);
    if(!d){
      if(active){
        active=false;
        for(const v of [...traffic,...works.values(),dash])v.destroy();
        works.clear();
      }
      // The parked vehicle remains where it actually stopped, also after
      // coming out of the cockpit instead of the chase camera.
      coupe.enabled=true;
      coupe.setPosition(r.inver.parked,0,stop);
      coupe.setEulerAngles(0,0,0);
    }else{
      const surface=profile(d.z),x=surface.x+d.lane,dx=surface.dx;
      const y=surface.y+d.lift,dy=surface.dy+launchGrade(d);
      const jolt=roadImpact(d,r.stillCuts),yaw=Math.atan(dx*.54-(.145+d.drift*.21)*d.steer),pitch=-Math.atan(dy);
      const inside=r.first||interior(d);
      coupe.enabled=!inside;dash.enabled=inside;
      const vehicle=inside?dash:coupe;
      vehicle.setPosition(x,y+.035*Math.abs(jolt),d.z);
      vehicle.setEulerAngles(pitch*degree+(d.braking&&d.speed>3?.85:0)+3.6*jolt,(inside?cabinHeading(d,dx):yaw)*degree,-1.94*d.steer+1.86*jolt);
      if(inside)controls(d);
      else{
        // Keep the contact shadow on the deck when the car leaves the lip.
        const ground=d.air?surface.y:y;
        for(let k=-2;k<=2;k++)loose.box(x+k*dx,ground+.026+k*(d.air?surface.dy:dy),d.z+k,2.42,.014,1.01,ink);
        const detail=(side,h,z,w,a,b,color)=>loose.box(x+side*Math.cos(yaw)+z*Math.sin(yaw),y+h+z*dy,d.z+z*Math.cos(yaw)-side*Math.sin(yaw),w,a,b,color);
        detail(.42,1.13,.14,.375,.218,.355,ink);
        detail(.42,1.252,.14,.384,.122,.359,red);
        detail(.42,1.331,.14,.324,.055,.292,red);
        detail(.42,1.25,-.053,.155,.028,.017,gold);
        detail(-.09,1.088,-.744,.631,.13,.29,0xe86f3a);
        detail(-.16,1.146,-.733,.44,.078,.21,0xff9151);
        if(d.boostUntil>d.age)for(const s of [-1,1]){
          detail(s*.64,.31,-2.4,.23,.18,.77,0x49deec);
          detail(s*.64,.31,-2.19,.16,.19,.38,0xf6fff2);
        }
        if(!r.stillCuts&&d.scrape&&!d.air)for(let i=0;i<6;i++){
          const t=(d.age*4+i*.17)%1;
          detail(d.scrape*(1.04+t*.17),.22+.28*Math.sin(3*t),-1-2.6*t,.046,.042,.24,i%2?gold:white);
        }
        if(!r.stillCuts&&d.drift>.38&&!d.air)for(const s of [-1,1]){
          for(let i=0;i<3;i++){
            const t=(d.age*3+i*.33)%1;
            detail(s*.88,.09+.3*t,-1.56-2.1*t,.22+.19*t,.12+.17*t,.31,i===0?0x777982:0x989ba4);
          }
        }
        if(d.braking){
          for(const side of [-1,1])detail(side*.68,.717,-2.091,.339,.096,.079,0xff9981);
          detail(0,1.405,-1.006,.404,.053,.063,0xff9981);
        }
      }
      for(const [i,b] of hazards.entries()){
        if(!b.lane||b.kind==='ramp')continue;
        const z=obstacleZ(b,d),age=d.age-d.hitAt[i];
        const heavy=b.kind==='freight';
        if(z<d.z-(Math.abs(d.head)>1?181:23)||z>d.z+184||!heavy&&age>1.53){
          if(works.has(i)){works.get(i).destroy();works.delete(i);}
          continue;
        }
        if(!works.has(i))works.set(i,show(obstacle(Mesh,b),'A7 · '+b.kind));
        const prop=works.get(i),road=profile(z);
        const t=heavy?0:clamp((age||0)/.31,0,1);
        const side=b.lane===-6?-1:1;
        prop.setPosition(road.x+b.lane+side*t*2.4,road.y+.42*t,z+3.1*t);
        prop.setEulerAngles(-degree*Math.atan(road.dy)+73*t,degree*Math.atan(road.dx)+42*side*t,0);
        if(heavy&&d.trucks[b.z].signal>d.age){
          const blink=r.stillCuts||Math.floor(d.age*4)%2;
          const yaw=Math.atan(road.dx),u=Math.sin(yaw),v=Math.cos(yaw);
          for(const s of [-1,1]){
            const bx=road.x+b.lane+s*.95*v-3.36*u,bz=z-3.36*v-s*.95*u;
            loose.box(bx,road.y+.84-3.36*road.dy,bz,.42,.19,.12,0xff8063);
            if(blink)loose.box(bx,road.y+3.65-3.36*road.dy,bz,.32,.18,.12,0xffe773);
          }
        }
      }
      for(const [i,v] of traffic.entries()){
        // Wrap only beyond both ends of the visible road, never in the
        // driver's near field. A 510 m window covers six staggered cars.
        const z=d.z+242-((d.age*27+i*85+(d.z+5120))%510);
        v.enabled=z<-34&&z>d.z-(Math.abs(d.head)>1?181:18)&&z<d.z+188;
        if(v.enabled){
          const q=profile(z);
          v.setPosition(q.x+(i%2?2:6),q.y,z);
          v.setEulerAngles(degree*Math.atan(q.dy),180+degree*Math.atan(q.dx),0);
        }
      }
    }
    if(!d||d.z>-140)for(const x of [-9,1.74,9]){
      const flash=r.stillCuts||Math.sin((d?.age??now)*7+x)>0;
      loose.box(x,2.6,-.76,.41,.27,.13,flash?gold:red);
    }
  };
}
