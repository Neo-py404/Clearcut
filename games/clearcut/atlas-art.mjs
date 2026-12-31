import { venuesInBlock, pumpByBlock } from './city-atlas.mjs';
import {closedSite} from './city-damage-art.mjs';
import { SCHOOL_ID, buildingFor } from './map.mjs';
import { sign } from './city-art.mjs';
import { fairSite, landings, litter, murals } from './walks.mjs';

const ink=0x232339, cream=0xffefba, blue=0x4395b7, mint=0x67e4aa, ochre=0xffba4d, rose=0xf66663;
const wood=0x965733, chalk=0xfff9e1, green=0x266552, sand=0xeab87d, aqua=0x32cec9;
const colors=[0xee4f4b,0xc97433,0x128484,0x6151b4,0x2b608d,0x984973,0x669850,0xc5683b,0x337dad,0xbe4b60,0x23745f];

// Short signs stay legible on the pocket-sized kiosks. Each second site
// has its own name and material variation, using the same trade equipment.
const labels={
  board:['SEE','MINI'], strings:['GEIGE','DUO'], busk:['KANAL 7','LIVE'], help:['SUPPE','WARM'],
  parcel:['BLITZ','POST'], baker:['OFEN','BACK'], cocoa:['KAKAO','TASSE'], depot:['VELO','RAD'],
  vinyl:['45','VINYL'], drums:['TAKT','FASS'], film:['PRISMA','FOTO'], crates:['ZOLL 8','FRACHT'],
  tea:['TEE','MINZE'], kite:['WIND','FALKE'], orchid:['ROSA','GLAS'], shoes:['KICKS','LEO'],
  basket:['24','KOMET'], poetry:['SILBE','VERSE'], windmill:['WENDE','STROM'], ice:['EIS','GLACE'],
  cat:['PFOTE','FIPS'], fabric:['KLARA','BLAU'], surf:['SURF','WELLE'], juggle:['SHOW','ZIRKUS'],
  salsa:['TANZ 8','SALSA'], chalk:['MATHE','ZAHLEN'], wood:['HOLZ','AST'], bogey:['GOLF','PUTT'],
  arc:['FARBE','MIX'], dock:['WERFT','SEGEL'], run:['100','LAUF'], pot:['LEHM','TON'],
  garden:['RE USE','PAPIER'], cards:['ASS','DUO'], flower:['FLORA','BLUME'], bell:['UHR','GONG'],
  air:['PILOT','FLUG'], baggage:['GATE 9','REISE'], ranch:['APFEL','BIRNE'], chess:['SCHACH','MATT'],
  lifering:['BOJE 4','BAD'], night:['LICHT','NACHT'], wine:['REBE','EMIL'], drone:['MODELL','DROHNE'],
  soups:['UMI','NUDEL'], graff:['NORD','SPRAY'], cards2:['GOLD','FLOH'], bread:['PAUSE','BROT'],
  barber:['ONDE','PONY'], sketch:['KUNST','ATELIER'], fishing:['ANGEL','FISCH'], brass:['BLECH','FEST'],
  keys:['TASTEN','FIX'], cloud:['WETTER','WOLKE'], laundry:['WASCH','DAMPF'], ferry:['FAEHRE','ZEIT'],
  clock:['BOXEN','RING'], cam:['BLITZ','PRESSE'], bread2:['ERNTE','MARKT'], antenna:['WELLE','RADIO']
};

// Local coordinates, with the public face towards -Z. Use single faces
// for paint and relief details. No new material, texture or draw call.
function station(g,p,detail) {
  const {x,siteZ:z,rank,type,side}=p;
  const paint=colors[(rank*7+Math.floor(rank/11))%colors.length], trim=side?mint:ochre;
  const box=(a,b,c,w,h,d,color)=>g.box(x+a,b,z+c,w,h,d,color,.79);
  const tile=(a,b,c,w,d,color)=>g.floor(x+a,b,z+c,w,d,color);
  const face=(u,v,t,w,h,c,top=c)=>g.quad([x+u-w/2,v,z+t],[x+u+w/2,v,z+t],
    [x+u+w/2,v+h,z+t],[x+u-w/2,v+h,z+t],c,top);
  function line(a,b,u,v,t,w,color) {
    const f=w*.5/(Math.hypot(a-u,b-v)||1), dx=(b-v)*f,dy=(u-a)*f;
    g.quad([x+a-dx,b+dy,z+t],[x+a+dx,b-dy,z+t],[x+u+dx,v-dy,z+t],[x+u-dx,v+dy,z+t],color);
  }
  function disc(u,v,t,r,color,hole=0,segments=10) {
    const point=(n,q)=>[x+u+q*Math.cos(n*Math.PI*2/segments),v+q*Math.sin(n*Math.PI*2/segments),z+t];
    for(let i=0;i<segments;i++) g.quad(point(i,hole),point(i,r),point(i+1,r),point(i+1,hole),color);
  }
  function title(y,t,bg=ink) {
    const text=labels[type][side], cell=Math.min(.107,2.55/(4*text.length));
    box(0,y,t,2.84,.64,.12,bg);
    if(detail) sign(g.lights||g,x,y+.32-cell*2.5,z+t-.076,text,cell,cream);
    face(0,y+.6,t-.082,2.78,.045,trim);
  }
  return {g,x,z,type,side,paint,trim,detail,box,tile,face,line,disc,title};
}

function skatepark({g,x,z,side,paint,trim,box,tile,face,line,detail}) {
  const concrete=side?0x747b8a:0x7f92a2;
  tile(0,.164,.55,11.86,3.64,ink);
  tile(0,.173,.55,11.69,3.46,concrete);
  tile(0,.181,-.97,11.5,.23,trim);
  // A continuous riding surface with curved lips, closed end caps,
  // coping and contrasting stripes. Both ramps match atlasFits.
  for(const s of [-1,1]) {
    const steps=detail?8:4;
    const point=(i,v)=>[x+s*(3.1+i*2.4/steps),.19+1.84*(i/steps)**2.4,z+.55+v];
    const foot=q=>[q[0],.161,q[2]];
    for(let i=0;i<steps;i++) {
      const a=point(i,-1.2),b=point(i+1,-1.2),c=point(i+1,1.2),d=point(i,1.2);
      g.quad(a,b,c,d,i===steps-1?trim:sand,i===steps-1?trim:0xf1cf9d);
      g.quad(foot(a),foot(b),b,a,ink,paint);
      g.quad(d,c,foot(c),foot(d),paint,ink);
    }
    box(s*5.7,.16,.55,.4,1.87,2.4,paint);
    box(s*5.51,2.03,.55,.14,.12,2.4,cream);
    tile(s*2.25,.186,.55,.21,2.44,trim);
    if(detail) {
      for(let k=0;k<3;k++) line(s*(4.43+k*.35),.31,s*(4.85+k*.35),.67,-.662,.14,k===1?rose:cream);
      for(let k=0;k<3;k++) tile(s*2.22,.193,.25+k*.34,.48,.16,ink);
    }
    box(s*1.16,.27,0,.1,.64,.11,ink);
  }
  box(0,.16,0,2.91,.19,1.31,0xa0a8ae);
  box(0,.35,.01,2.85,.058,1.27,paint);
  box(0,.91,0,2.93,.095,.12,trim);
  if(detail) {
    box(0,.402,0,1.92,.51,.092,paint);
    sign(g,x,.47,z-.076,side?'MINI':'SKATE',.074,chalk);
  }
}

function stage(k) {
  const {box,face,line,disc,title,tile,paint,trim,type,side,detail}=k;
  box(0,.3,.53,2.83,2.02,.18,paint);
  for(const s of [-1,1]) {
    box(s*1.35,.29,.24,.1,2.21,.13,ink);
    box(s*1.08,.29,-.16,.63,1.12,.78,ink);
    if(detail) for(const y of [.62,1.11]) {
      disc(s*1.08,y,-.56,.222,0x63708a,.088,8);
      disc(s*1.08,y,-.57,.072,trim,0,6);
    }
  }
  title(2.27,.25);
  if(!detail)return;
  for(let i=-4;i<=4;i++) {
    box(i*.3,2.1,.22,.12,.12,.14,i%2?cream:trim);
    tile(i*.29,.321,-.34,.24,.34,colors[(i+4+side)%11]);
  }
  if(type==='drums') {
    box(0,.32,-.02,.84,.74,.7,ink);
    disc(0,.7,-.385,.4,cream);disc(0,.7,-.396,.29,paint);
    for(const s of [-1,1]) {
      box(s*.52,.31,.18,.045,.96,.05,cream);
      box(s*.52,1.27,.18,.45,.052,.42,ochre);
    }
  } else if(type==='vinyl') {
    disc(0,1.19,.412,.76,ink,0,16);
    disc(0,1.19,.4,.63,0x544762,.604,16);
    disc(0,1.19,.385,.29,trim);disc(0,1.19,.37,.064,ink);
    line(.54,1.88,.43,1.35,.35,.07,cream);
  } else if(type==='brass') {
    line(-.63,1.24,.58,1.24,.36,.12,ochre);
    for(let i=0;i<4;i++)face(-.44-i*.09,1.12-i*.066,.34,.1,.23+i*.132,ochre,cream);
    for(let i=-1;i<=1;i++)face(.1+i*.17,1.05,.29,.079,.53,cream);
  } else if(type==='salsa'||type==='juggle') {
    for(let i=-2;i<=2;i++) {
      const u=i*.38,v=1.8-i*i*.13;
      disc(u,v,.32,.154,[rose,mint,ochre][(i+3)%3],0,8);
      if(type==='salsa')line(u,v,u+.05,.51,.3,.042,cream);
    }
    box(0,.31,0,.8,.16,.65,trim);
  } else {
    const violin=type==='strings';
    const shade=violin?sand:ochre;
    disc(-.22,.89,.38,violin?.32:.42,shade);
    disc(-.09,1.27,.37,.29,shade);
    disc(-.14,1.15,.33,.13,ink);
    line(-.085,1.25,.21,1.89,.29,.137,ink);
    line(.18,1.8,.26,1.97,.27,.21,shade);
    if(violin)line(.34,.62,.59,1.92,.3,.05,cream);
    for(const f of [-.025,.025])line(-.3+f,.77,.24+f,1.89,.23,.018,chalk);
  }
}

function gallery({box,face,line,disc,title,paint,trim,type,side,detail}) {
  box(0,.3,.49,2.75,2.26,.26,ink);
  box(0,.34,.328,2.55,1.77,.12,cream);
  title(2.25,.22,paint);
  face(0,.45,.25,2.32,1.53,side?0xf49474:0xfed798,side?0x754892:0x519eb1);
  if(!detail)return;
  if(type==='arc'||type==='graff') {
    disc(-.58,1.45,.22,.304,side?mint:ochre);
    for(let i=-5;i<=5;i++) {
      const h=.24+.43*Math.abs(Math.sin(i*1.95+side));
      face(i*.21,.46,.19,.211,h,type==='graff'?colors[(i+7)%11]:ink,paint);
      if(i%2)face(i*.21,.54,.17,.065,.15,cream);
    }
    if(type==='graff') {
      line(-.65,.62,-.24,1.61,.13,.126,aqua);line(-.24,1.61,.29,.61,.13,.126,aqua);
      line(.29,.61,.65,1.4,.13,.126,cream);
    }
  } else if(type==='sketch') {
    disc(0,1.31,.23,.51,ink);
    disc(.04,1.19,.2,.38,sand);
    for(const s of [-1,1])face(.04+s*.12,1.21,.17,.079,.095,ink);
    face(.04,1.055,.17,.18,.041,rose);
    face(.04,.46,.14,.94,.36,paint,trim);
  } else {
    box(0,.77,-.03,1.67,.86,.52,type==='film'?0xd1b89b:ink);
    box(-.28,1.63,-.03,.56,.22,.37,cream);
    disc(0,1.21,-.31,.43,ink);disc(0,1.21,-.33,.31,blue);
    disc(-.09,1.32,-.35,.108,cream,0,6);
    face(.61,1.34,-.31,.2,.14,rose);
  }
  for(let i=0;i<5;i++) {
    box(-.81+i*.41,.31,-.44,.18,.28,.19,colors[i]);
    box(-.81+i*.41,.59,-.44,.13,.061,.14,cream);
  }
}

function marina({box,face,line,disc,title,paint,trim,type,side,detail}) {
  box(0,.29,.48,2.79,1.9,.22,blue);
  title(2.21,.36,side?green:0x285079);
  for(const s of [-1,1]) {
    box(s*1.32,.23,.1,.17,1.97,.21,wood);
    box(s*1.32,2.2,.1,.21,.15,.25,cream);
  }
  if(!detail)return;
  for(let i=-4;i<=4;i++) {
    face(.3*i,.32,.32,.301,.43+.1*Math.sin(i*2),blue,mint);
    face(.3*i,.77+.1*Math.sin(i*2),.31,.301,.048,cream);
  }
  if(type==='surf') for(let i=-1;i<=1;i++){
    const u=i*.71,col=[trim,chalk,rose][i+1];
    box(u,.43,.045,.46,1.34,.18,col);
    box(u,1.77,.045,.32,.21,.17,col);
    box(u,1.98,.045,.18,.12,.15,col);
    face(u,.45,-.062,.057,1.47,paint);
    line(u-.2,.63,u+.2,.94,-.08,.13,ink);
  } else if(type==='lifering'){
    disc(0,1.34,.19,.72,rose,.455,16);
    for(const s of [-1,1]) {
      face(s*.58,1.22,.157,.24,.23,cream);
      face(0,1.34+s*.58-.11,.157,.23,.22,cream);
    }
  } else if(type==='fishing') {
    line(.76,.46,-.07,1.99,.12,.064,ink);
    line(-.07,1.99,-.38,1.03,.095,.024,cream);
    disc(-.38,1.02,.069,.098,rose);
    box(.73,.31,-.29,.58,.53,.55,trim);
    box(.73,.84,-.29,.63,.08,.58,cream);
  } else {
    face(0,.67,.22,1.88,.26,ink,rose);
    if(type==='ferry'){
      face(.06,.93,.19,1.29,.48,chalk);
      for(const s of [-1,0,1])face(.06+.41*s,1.07,.17,.25,.21,ink);
      face(-.34,1.41,.19,.27,.44,rose);
    } else {
      line(0,.9,0,2,.165,.055,ink);
      for(let i=0;i<7;i++) {
        face(-.41+i*.054,.98+i*.137,.143,.70-i*.109,.14,chalk);
        if(i<5)face(.36-i*.05,.97+i*.137,.14,.56-i*.106,.14,trim);
      }
    }
  }
}

function sports({box,face,line,disc,title,paint,trim,type,detail,tile}){
  box(0,.29,.48,2.74,1.41,.14,paint);
  for(const s of [-1,1])box(s*1.27,.21,.48,.1,2.28,.14,ink);
  title(2.37,.49);
  if(type==='basket') {
    box(0,1.46,.26,1.95,.97,.13,cream);
    face(0,1.52,.177,.78,.59,rose);face(0,1.57,.159,.67,.48,cream);
    box(0,1.59,-.21,.79,.087,.78,rose);
    if(detail)for(const s of [-1,0,1])line(.33*s,1.58,.2*s,1.16,-.54,.036,chalk);
    tile(0,.165,-1.94,2.7,.064,chalk);
  } else if(type==='clock') {
    for(const s of [-1,1])box(s*1.28,.3,-.52,.12,1.1,.11,ink);
    for(const h of [.67,1,1.32])box(0,h,-.52,2.58,.06,.065,h===1?cream:rose);
    if(detail)disc(0,1.48,.38,.21,trim,0,8);
  } else if(type==='bogey') {
    box(0,.32,-.17,2.72,.24,.8,green);
    box(-.77,.54,-.12,.04,1.42,.04,cream);
    face(-.51,1.55,-.17,.56,.4,rose);
    disc(.74,.72,-.1,.115,cream,0,6);
  } else {
    for(const i of [-1,0,1]){
      box(i*.9,.3,-.11,.78,.4+(i===0?.36:0),.83,i===0?trim:blue);
      if(detail)face(i*.9,.47,-.54,.44,.12,cream);
    }
  }
}

function machines({box,face,line,disc,title,paint,trim,type,detail,side}) {
  const door=type==='parcel'||type==='baggage'||type==='keys';
  box(0,.25,.03,2.78,1.95,1.06,ink);
  title(2.22,.01,paint);
  if(!detail)return;
  if(door){
    const n=type==='keys'?4:3,scale=2.56/n;
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
      const x=(i-(n-1)/2)*scale;
      face(x,.35+j*.59,-.516,scale-.06,.54,i===side&&j===1?trim:paint);
      face(x+.19,.57+j*.59,-.533,.17,.043,cream);
    }
    if(type==='baggage')box(-.53,.32,-.52,1,.61,.19,ochre);
  }else if(type==='laundry'){
    for(const u of [-.66,.66]){
      face(u,.41,-.52,1.25,1.57,chalk);
      disc(u,1.08,-.54,.54,blue);disc(u,1.08,-.56,.39,ink);
      disc(u+.07,1.17,-.58,.235,aqua,0,7);
      face(u,1.71,-.55,.76,.12,paint);
    }
  }else if(type==='crates'||type==='garden'){
    for(let i=-1;i<=1;i++){
      const x=i*.88;
      face(x,.34,-.52,.83,1.63,type==='garden'?colors[i+2]:wood,sand);
      for(const s of [-1,1])line(x-s*.32,.43,x+s*.32,1.83,-.55,.085,ink);
    }
  }else{
    for(let i=-2;i<=2;i++){
      const u=i*.49, h=1.05+((i+side+3)%3)*.36;
      line(u,2.2,u,h,-.518,.041,cream);
      disc(u,h,-.54,.199,i%2?trim:rose,0,8);
    }
  }
}

function counter(k){
  const {g,x,z,type,side,box,face,disc,line,title,trim,paint,detail}=k;
  box(0,.29,.07,2.76,.71,1.08,paint);
  box(0,1,0,2.9,.13,1.33,cream);
  box(0,1.13,.52,2.69,1.18,.13,side?green:ink);
  for(const s of [-1,1])box(s*1.31,.28,.43,.1,2.17,.14,wood);
  title(2.32,.37);
  if(!detail)return;
  // The public auction counter keeps its original facade. The reverse
  // looks directly onto the car-buying bay in the street.
  if(type==='cards2'&&side){
    sign(g.lights||g,x,2.395,z+.447,'ANKAUF',.102,ochre,1);
    box(0,1.38,.61,2.16,.35,.065,ochre);
    box(0,1.72,.61,1.26,.33,.065,ochre);
    for(const s of [-1,1]){
      box(s*.29,1.75,.65,.49,.23,.04,ink);
      box(s*.63,1.23,.65,.36,.3,.06,ink);
      box(s*.63,1.3,.69,.16,.16,.04,cream);
    }
  }
  // A pitched fabric awning or a short cornice distinguishes the two branches.
  if(!side) for(let i=0;i<9;i++) {
    const a=x-1.44+.32*i,b=a+.32,col=i%2?cream:paint;
    g.quad([a,2.27,z-.648],[b,2.27,z-.648],[b,2.45,z+.25],[a,2.45,z+.25],col,col);
    face(a+.16-x,2.13,-.65,.32,.14,col);
  } else {
    box(0,2.28,.01,2.89,.077,1.13,wood);
    face(0,2.25,-.568,2.8,.069,trim);
  }
  face(0,.47,-.491,2.62,.22,side?ink:trim);
  const cup=(u,c)=>{
    box(u,1.13,-.21,.31,.32,.35,c);
    box(u,1.45,-.21,.35,.055,.37,cream);
    face(u+.19,1.21,-.32,.095,.18,c);
  };
  switch(type) {
    case 'baker': case 'bread': case 'bread2': case 'ranch': case 'wine':
      for(let i=-2;i<=2;i++) {
        const u=i*.48, bread=type==='bread'||type==='baker';
        box(u,1.13,-.09,.46,.13,.53,wood);
        const fruit=type==='wine'?0x905588:(i+side)%2?rose:0xbac943;
        disc(u,1.39,-.31,.2,bread?ochre:fruit,0,8);
        if(bread)line(u-.09,1.27,u+.09,1.53,-.33,.05,cream);
        else line(u,1.57,u+.078,1.67,-.33,.095,mint);
      }
      break;
    case 'ice':
      for(let i=-1;i<=1;i++){
        const u=i*.64; face(u,1.13,-.27,.27,.4,sand);
        disc(u,1.63,-.33,.237,[rose,mint,cream][i+1]);
      }
      break;
    case 'help':case 'soups':
      box(0,1.13,-.06,1.22,.44,.73,0x526981);
      box(0,1.57,-.06,1.33,.078,.76,cream);
      box(0,1.65,-.06,1.17,.02,.67,side?ochre:rose);
      for(const s of [-1,1]){cup(s*.99,trim);line(s*.27,1.73,s*.34,2.04,-.15,.046,cream);}
      break;
    case 'tea':case 'cocoa':case 'pot':
      for(const i of [-1,0,1]){
        cup(i*.68,type==='tea'?mint:type==='cocoa'?sand:paint);
        if(type==='pot')box(i*.68,1.5,-.21,.19,.24,.27,sand);
      }
      break;
    case 'flower':case 'orchid':
      for(let i=-2;i<=2;i++) {
        const u=i*.46, y=1.71+.2*Math.cos(i*3+side);
        box(u,1.13,-.07,.33,.21,.36,wood);
        line(u,1.34,u,y,-.07,.05,mint);
        disc(u,y,-.21,.183,type==='orchid'?0xee92cd:colors[(i+4+side)%11],0,6);
        face(u,y-.06,-.23,.11,.11,ochre);
      }
      break;
    case 'depot':
      for(const s of [-1,1])disc(.63*s,1.58,.26,.388,cream,.31);
      line(-.63,1.58,-.21,1.99,.22,.081,rose);line(-.21,1.99,.63,1.58,.22,.081,rose);
      line(-.63,1.58,.63,1.58,.21,.07,rose);
      break;
    case 'chess':case 'cards':case 'cards2':
      if(type==='chess') {
        for(let i=-3;i<=3;i++) for(let j=0;j<3;j++) if((i+j)%2===0)face(i*.33,1.16+j*.32,.41,.33,.32,cream);
      } else for(const i of [-1,0,1]){
        face(i*.68,1.27,.41,.51,.71,cream);
        disc(i*.68,1.62,.38,.14,i?ink:rose,0,type==='cards'?4:8);
      }
      for(let i=-2;i<=2;i++)box(i*.41,1.13,-.25,.15,.24,.2,i%2?cream:ink);
      break;
    case 'cat':
      box(0,1.13,-.04,.91,.71,.43,sand);
      for(const s of [-1,1]){
        box(s*.33,1.84,-.07,.22,.19,.22,trim);
        face(s*.21,1.46,-.278,.1,.14,ink);
        line(s*.2,1.34,s*.67,1.39,-.3,.028,cream);
      }
      face(0,1.36,-.299,.14,.084,rose);
      break;
    case 'bell':case 'barber':
      if(type==='bell') {
        disc(0,1.69,.33,.453,cream);line(0,1.69,.26,1.69,.31,.05,ink);line(0,1.69,0,2.02,.29,.05,ink);
      }else for(const s of [-1,1])for(let i=0;i<6;i++)box(s*.97,1.13+.162*i,-.16,.26,.16,.26,[cream,blue,cream,rose][i%4]);
      break;
    case 'wood':case 'shoes':case 'fabric':
      for(const i of [-1,0,1]){
        const c=type==='wood'?wood:colors[i+5+side];
        box(i*.78,1.13,-.13,.59,.17,.45,c);
        if(type==='shoes')box(i*.78+.15,1.3,-.13,.29,.16,.43,c);
        else for(let j=0;j<2;j++)box(i*.78,1.3+j*.17,-.13,.59,.15,.43,type==='wood'?sand:colors[i+j+6]);
      }
      break;
    case 'kite':case 'air':case 'drone':
      if(type==='kite'){
        disc(0,1.75,.3,.41,rose,0,4);
        line(-.37,1.75,.37,1.75,.28,.037,cream);
        line(0,2.12,0,1.15,.27,.037,cream);
      }else{
        box(0,1.45,0,1.88,.08,.24,cream);box(0,1.31,0,.3,.25,1.13,trim);
        if(type==='drone')for(const s of [-1,1])box(.86*s,1.55,0,.57,.06,.56,blue);
        else box(0,1.55,.4,.114,.32,.13,rose);
      }
      break;
    case 'windmill':case 'cloud':case 'antenna':
      if(type==='cloud') {
        for(const i of [-1,0,1])disc(i*.37,1.65+(i?0:.14),.38,.315,cream,0,7);
      } else {
        line(0,1.13,0,1.81,.3,.095,trim);
        if(type==='antenna') {
          for(let i=0;i<3;i++)face(0,1.48+i*.26,.28,1.48-.39*i,.087,cream);
        } else for(let i=0;i<3;i++)line(0,1.69,.49*Math.sin(i*2.094),1.69+.48*Math.cos(i*2.094),.27,.096,chalk);
      }
      break;
    case 'poetry':case 'chalk':
      if(type==='chalk')sign(g,x,1.47,z+.39,side?'246':'123',.093,cream);
      for(let i=-4;i<=4;i++)box(i*.208,1.13,-.16,.17,.23+(type==='chalk'?0:.34+(i%2)*.1),.4,colors[(i+6)%11]);
      break;
  }
}

function stall(g,p,detail) {
  const k=station(g,p,detail), {type,tile,box,trim}=k;
  if(type==='board')return skatepark(k);
  tile(0,.159,0,3.1,1.63,0x554758);
  tile(0,.166,-1.6,2.72,.06,trim);
  box(0,.13,0,2.92,.17,1.34,ink);
  if(['strings','busk','drums','brass','vinyl','juggle','salsa'].includes(type))stage(k);
  else if(['arc','graff','sketch','film','cam'].includes(type))gallery(k);
  else if(['surf','lifering','fishing','dock','ferry'].includes(type))marina(k);
  else if(['basket','clock','bogey','run'].includes(type))sports(k);
  else if(['parcel','baggage','keys','crates','garden','laundry','night'].includes(type))machines(k);
  else counter(k);
}

// Pocket-scale models keyed by the relic story, not just its palette.
// Every model fits inside the old half-metre collectable marker.
const souvenirs=[
  'pizza','ticket','clock','fries','coffee','letter','key','paw','tape','hardhat',
  'photo','parcel','tea','plane','flower','boot','ball','book','phone','ice',
  'wool','hanger','shell','hat','boots','math','house','golf','paint','bottle',
  'photo','vase','broom','map','flower','alarm','ticket','sign','apple','pawn',
  'ring','lamp','bottle','drone','pepper','art','hammer','bread','mirror','book'
];
function relic(g,p){
  const {rank,x,z}=p,kind=souvenirs[rank],shade=colors[rank%colors.length];
  const {box,disc,line,face}=station(g,{...p,siteZ:z},true);
  const lit=g.lights||g;
  g.floor(x,.16,z,.58,.54,0x4c4655);
  box(0,.16,0,.45,.094,.44,ink);
  box(0,.254,0,.42,.025,.42,ochre);
  switch(kind) {
    case 'clock':case 'alarm':case 'ball':case 'mirror':case 'ring':case 'wool':
      box(0,.28,.06,.19,.14,.13,shade);
      disc(0,.5,-.03,.242,kind==='ring'?rose:ink,kind==='ring'?.135:0);
      if(kind!=='ring')disc(0,.5,-.05,.201,kind==='mirror'?aqua:kind==='wool'?rose:cream);
      if(kind==='clock'||kind==='alarm'){
        line(0,.5,.11,.5,-.08,.032,ink);line(0,.5,0,.64,-.08,.025,ink);
        if(kind==='alarm')for(const s of [-1,1])box(.135*s,.68,0,.13,.075,.12,rose);
      } else if(kind==='ball')disc(0,.5,-.074,.09,ink,0,5);
      else for(const s of [-1,1]) face(s*.177,.46,-.072,.091,.087,chalk);
      break;
    case 'book':case 'math':case 'map':case 'letter':case 'ticket':case 'photo':case 'art':case 'sign':case 'paw':
      box(0,.28,.01,.43,.39,.094,shade);
      face(0,.308,-.05,.373,.333,cream);
      if(kind==='book'||kind==='math'){
        for(let j=0;j<3;j++)face(0,.37+j*.086,-.067,.27,.029,ink);
        face(.105,.5,-.08,.048,.17,rose);
      }else if(kind==='photo'||kind==='art'||kind==='map'){
        face(0,.36,-.067,.31,.26,green,blue);disc(-.05,.52,-.08,.069,ochre,0,6);
      }else if(kind==='paw'){
        disc(0,.421,-.066,.08,ink,0,6);for(let s=-1;s<=1;s++)face(s*.098,.532,-.069,.063,.067,ink);
      }else for(const s of [-1,1])line(s*.17,.61,0,.43,-.07,.035,shade);
      break;
    case 'coffee':case 'tea':case 'paint':case 'vase':case 'bottle':case 'lamp':case 'flower':
      box(0,.28,0,.25,.27,.24,shade);
      box(0,.54,0,.29,.05,.28,cream);
      if(kind==='bottle'||kind==='vase')box(0,.59,0,.125,.143,.12,shade);
      else if(kind==='flower'){box(0,.59,0,.04,.14,.041,mint);disc(0,.74,-.03,.126,rank===34?ochre:rose,0,7);}
      else if(kind==='lamp')disc(0,.635,0,.123,ochre);
      else box(.148,.36,0,.115,.11,.06,wood);
      break;
    case 'pizza':
      for(let i=0;i<7;i++){
        const wedge=t=>[x+Math.sin(t*Math.PI/4)*.24,.48+Math.cos(t*Math.PI/4)*.23,z];
        g.quad([x,.48,z],wedge(i),wedge(i+1),[x,.48,z],sand,ochre);
      }
      disc(-.111,.53,-.02,.042,rose,0,6);disc(.013,.39,-.02,.047,ink,0,6);
      break;
    case 'ice':case 'key':case 'broom':case 'golf':case 'hammer':case 'pawn':
      box(0,.28,0,.069,.38,.084,sand);
      if(kind==='key')disc(0,.65,0,.12,ochre,.05,8);
      else if(kind==='pawn'||kind==='golf')disc(0,.62,-.06,.14,cream);
      else if(kind==='ice')box(0,.42,0,.226,.34,.15,mint);
      else box(0,.59,0,.4,.133,.14,kind==='hammer'?wood:ochre);
      break;
    case 'hat':case 'hardhat':case 'boot':case 'boots':
      box(0,.28,0,.47,.081,.316,kind==='hardhat'?ochre:ink);
      box(kind.startsWith('boot')?-.084:0,.36,0,.246,.227,.261,kind==='hardhat'?ochre:shade);
      break;
    case 'plane':case 'drone':case 'hanger':
      box(0,.28,0,.122,.155,.485,cream);
      for(const s of [-1,1])line(0,.4,s*.23,kind==='hanger'?.28:.53,0,.063,ochre);
      break;
    case 'phone':case 'parcel':case 'tape':case 'house':case 'fries':
      box(0,.28,0,.382,.282,.271,kind==='fries'?rose:shade);
      if(kind==='house')box(0,.56,0,.465,.094,.34,rose);
      else if(kind==='parcel')box(0,.28,0,.09,.3,.3,cream);
      else if(kind==='fries')for(let i=-2;i<=2;i++)box(.075*i,.55,0,.065,.15+i%2*.053,.102,ochre);
      else for(const s of [-1,1])disc(s*.093,.42,-.15,.055,cream,0,7);
      break;
    default: {
      const c=kind==='bread'?sand:kind==='pepper'?rose:kind==='apple'?ochre:cream;
      box(0,.28,0,.38,.207,.25,c);
      box(0,.487,0,.267,.09,.17,c);
      if(kind==='apple'||kind==='pepper')line(0,.55,.104,.704,-.01,.061,mint);
    }
  }
  lit.box(x+.17,.874,z,.034,.233,.04,cream);
  lit.box(x+.17,.969,z,.213,.04,.04,chalk);
  lit.box(x-.131,.834,z,.087,.087,.089,ochre);
}

const festivals=[[0xffb8ca,0x93d96b,0xffeff2],[0xf37439,0x44dad6,0xffcd4c],
  [0xc85639,0xe9a447,0xa93f52],[0xe6fcff,0x408eb8,0xc6dcfa]];
function garland(g,p,season,detail){
  const swatch=festivals[season]||festivals[1],{box}=station(g,p,detail);
  for(const side of [-1,1])box(1.35*side,.21,-.5,.091,3.46,.09,wood);
  box(0,3.52,-.5,2.95,.14,.15,ink);
  for(let n=-4;n<=4;n++){
    const paint=swatch[(n+6)%3],y=3.03+.068*Math.abs(n);
    box(n*.31,y,-.57,.27,3.52-y,.055,paint);
    if(detail)box(n*.31,y-.09,-.57,.13,.12,.055,paint);
  }
}
function mural(g,p,detail){
  const {box,disc,line}=station(g,p,detail);
  box(0,.24,.69,2.77,2.15,.08,ink);
  if(!detail)return;
  const colours=[0x6353a4,0x376786,0x19847d];
  const index=murals.findIndex(m=>m.rank===p.rank);
  const colour=colours[index];
  box(0,.34,.742,2.58,1.95,.045,colour);
  if(!index){
    for(let i=0;i<4;i++)line(-.97,2-i*.16,.31,.97-i*.09,.788,.087,[ochre,rose,cream,aqua][i]);
    disc(.54,.85,.81,.48,rose);disc(.54,.85,.822,.34,ochre);disc(.56,.88,.833,.22,cream);
  }else if(index===1){
    disc(-.65,1.79,.8,.34,cream);disc(-.52,1.83,.82,.25,colour);
    box(0,.79,.8,1.86,.27,.04,ink);box(.28,1.02,.82,.81,.34,.035,cream);
    for(let i=0;i<5;i++)box(i*.34-.68,.895,.853,.085,.09,.04,ochre);
    for(let j=0;j<7;j++)line(-1.14+j*.33,.58, j*.33-.89,.64,.86,.061,aqua);
  }else{
    for(const sign of [-1,1]){
      line(sign*.15,1.66,sign*.51,1.99,.78,.23,ink);line(sign*.51,1.99,sign*.52,1.4,.78,.21,ink);
    }
    disc(0,1.17,.79,.71,ink);
    for(const sign of [-1,1])disc(sign*.3,1.29,.813,.116,mint);
    for(let i=-4;i<=4;i++)disc(.26*i,.61+.15*Math.sin(i*1.44),.84,.23,aqua);
  }
}
function landing(g,p){
  const {x,z}=p;
  for(let n=0;n<12;n++)g.box(x-n*.41,.055,z,.398,.13,2.64,n%2?0xa97548:0xd59963);
  for(const n of [0,1,2])for(const side of [-1,1]){
    g.box(x-n*2.18,0,z+side*1.28,.23,.64,.23,ink);
    g.box(x-n*2.18,.64,z+side*1.28,.24,.17,.24,cream);
  }
  g.box(x-1,.1,z+1.14,.15,2.59,.16,ink);
  g.box(x-1,2,z+1.14,2.55,.82,.13,0x174d69);
  sign(g.lights||g,x-1,2.08,z+1.053,'FAEHRE',.1,cream);
  sign(g.lights||g,x-1,2.08,z+1.212,'FAEHRE',.1,cream,1);
}
function beachTrash(g,p,n){
  const {x,z}=p;
  if(n===0)for(let i=0;i<6;i++){
    g.box(x+.18*i-.45,.18,z,.045,.085,1.06,0xbd5836);
    g.box(x,.18,z+.18*i-.45,1.1,.073,.04,0xecaf43);
  }else for(let i=-1;i<=1;i++){
    const offset=i*.31,dz=i*.23;
    g.box(x+offset,.14,z+dz,.22,n===1?.24:.34,.22,n===1?rose:green);
    g.box(x+offset,n===1?.38:.48,z+dz,n===1?.23:.095,n===1?.036:.17,n===1?.23:.095,cream);
  }
}
function fuelIsland(g,p,detail){
  const {x,base:z,side:d,n}=p, lit=g.lights||g;
  const bright=[rose,ochre,mint][n%3];
  g.floor(x,.15,z,3.75,1.42,0x757786);
  g.box(x,.15,z,3.33,.15,1.11,cream);
  g.box(x,.3,z,.29,2.73,.33,ink);
  g.box(x,2.79,z,3.7,.38,1.54,bright);
  lit.box(x,2.72,z,3.51,.072,1.32,cream);
  for(const k of [-1,1]){
    const a=x+k;
    g.box(a,.3,z,.77,.94,.67,bright);
    g.box(a,1.24,z,.89,.74,.74,ink);
    if(detail){
      lit.box(a,1.49,z-.385*d,.63,.26,.04,mint);
      g.box(a,1.32,z-.396*d,.51,.083,.04,cream);
      g.box(a+.481*k,.66,z,.066,1.12,.097,ink);
      g.box(a+.58*k,.65,z,.22,.095,.09,ink);
      g.box(a+.66*k,.7,z,.061,.72,.096,ink);
      g.box(a+.66*k,1.31,z,.1,.23,.11,bright);
    }
  }
  if(detail){
    sign(g,x,2.823,z-.79*d,'TANK',.061,ink,-d);
  }
}
// Snapshot only the parts of the neighbourhood baked into this mesh. The
// clock, a shop payment or discovering a distant relic need no global rebuild.
export function neighbourhoodKey(cx,cz,detail,s) {
  let result='';
  if (detail && cx===-5) {
    for (const p of litter) if (Math.floor(p.z/60)===cz && s.walks?.cleared[p.id]===s.day) result+=p.id+'|';
  }
  for (const p of venuesInBlock(cx,cz)) {
    if (p.kind==='workshop') {
      if (p===fairSite(s)) result+=p.id+'-'+s.marketSeason+'|';
    } else if (p.kind==='repair' ? s.atlas?.daily?.[p.id]===s.day : detail && s.atlas?.found?.includes(p.id)) {
      result+=p.id+'|';
    }
  }
  return result;
}

export function addNeighbourhood(g,cx,cz,detail,s){
  const pump=pumpByBlock(cx,cz);
  if(pump){
    if(s?.siteDamage?.closed[pump.id])closedSite(g,pump,detail);
    else fuelIsland(g,pump,detail);
  }
  if(cx===-5){
    for(const p of landings)if(Math.floor(p.z/60)===cz)landing(g,p);
    if(detail)litter.forEach((p,n)=>{
      if(Math.floor(p.z/60)===cz&&s?.walks?.cleared[p.id]!==s?.day)beachTrash(g,p,n);
    });
  }
  for(const p of venuesInBlock(cx,cz)){
    const {x,z}=p;
    if(p.kind==='workshop'){
      stall(g,p,detail);
      if(s&&p===fairSite(s))garland(g,p,s.marketSeason,detail);
      if(murals.some(w=>w.rank===p.rank))mural(g,p,detail);
      continue;
    }
    if(p.kind==='repair'){
      const done=s?.atlas?.daily?.[p.id]===s?.day&&s?.day!=null;
      g.floor(x,.048,z,2.04,1.16,done?0x333440:0x71606a);
      if(done){g.floor(x,.054,z,1.76,.89,0x42434a);continue;}
      g.floor(x-.2,.054,z,1.28,1.38,0x64515d);
      g.floor(x,.058,z,1.49,.88,0x241f33);
      g.floor(x+.22,.061,z+.15,1.05,.79,0x201d30);
      if(detail)for(const a of [-1,1])for(let k=0;k<3;k++){
        g.box(x+(k-1)*.44,.042,z+a*(.52+k*.048),.25,.09,.14,0x826a5b);
      }
      continue;
    }
    if(detail&&!s?.atlas?.found?.includes(p.id))relic(g,p);
  }
  if(cx===-1&&cz===0)schoolFront(g,detail);
}

function schoolFront(g,detail) {
  const b=buildingFor(SCHOOL_ID);
  const {x,z,w,d,h}=b, front=z-d*.5, lit=g.lights||g;
  g.box(x,h+.26,z-1.73,4.32,2.44,3,0xaf5440);
  g.box(x,h+2.7,z-1.73,4.58,.19,3.33,ink);
  const clock=z-3.31;
  g.box(x,h+.54,clock,1.85,1.87,.21,cream);
  g.box(x,h+1.45,clock-.133,.092,.63,.041,ink);
  g.box(x-.29,h+1.45,clock-.133,.63,.092,.04,ink);
  // A shallow entry canopy above the actual hinged door.
  g.box(x,2.83,front-.66,w*.8,.23,1.46,green);
  g.floor(x,2.828,front-.66,w*.8,1.46,wood);
  g.box(x,3.06,front-.41,8.83,1.34,.87,ink);
  lit.box(x,4.4,front-.43,8.84,.095,.88,ochre);
  for(const s of [-1,1]){
    g.box(x+s*4.7,.12,front-.19,.48,7.52,.44,0xb15044);
    g.box(x+s*4.7,7.2,front-.22,.71,.37,.52,cream);
    lit.box(x+s*1.26,2.31,front-.23,.15,.34,.19,cream);
  }
  if(detail)sign(lit,x,3.34,front-.87,'SCHULE AM KAI',.161,chalk);
}

export function classroom(g,room){
  if(room.id!==SCHOOL_ID)return;
  const z=room.d/2-.34;
  g.box(0,.77,z,6.62,2.24,.18,wood);
  g.box(0,.86,z-.12,6.41,2.04,.09,0x16433f);
  g.box(0,.73,z-.18,6.63,.13,.33,wood);
  for(let i=0;i<4;i++) g.box(-1.96+i*.19,.86,z-.27,.121,.063,.078,[cream,rose,mint,ochre][i]);
  // Looking along +Z, positive X is screen left. Keep every glyph in
  // reading order and use the same orientation as street lettering.
  const t=z-.198, y=1.81;
  sign(g,1.27,2.39,t,'MATHE',.067,mint);
  sign(g,2.74,y-.24,t,'3',.102,chalk);
  sign(g,1.34,y-.24,t,'4',.102,chalk);
  sign(g,-.104,y-.24,t,'7',.102,ochre);
  g.box(2.04,y,t,.356,.055,.031,chalk);
  g.box(2.04,y-.15,t,.055,.36,.031,chalk);
  for(const offset of [-.073,.073])g.box(.62,y+offset,t,.325,.04,.031,chalk);
  for(let i=0;i<7;i++)g.box(2.82-i*.48,1.12,t,.22,.19,.04,i<3?mint:ochre);
  // A labelled bar chart fills the right panel.
  g.box(-.68,1.02,t,.038,1.64,.03,cream);
  g.box(-1.83,1.13,t,2.17,.036,.03,cream);
  g.box(-.87,1.13,t,.036,1.58,.03,cream);
  for(let i=0;i<4;i++) {
    const x=-1.2-i*.47;
    g.box(x,1.21,t,.28,.263*(i+1),.04,[rose,blue,ochre,mint][i]);
    sign(g,x,1.56+i*.263,t,String(i+1),.038,cream);
  }
  // A school atlas and pencils stay on existing desks, leaving the
  // approach to the teacher and both aisles entirely open.
  for(const f of room.fixtures){
    const {x,z,h}=f;
    if(f.kind==='desk'){
      g.box(x-.27,h+.01,z,.71,.048,.474,blue);
      for(const s of [-1,1])g.floor(x-.27+s*.163,h+.069,z,.29,.405,chalk);
      for(let j=-1;j<=1;j++)g.floor(x-.41,h+.076,z+j*.101,.214,.018,0x8491ac);
      g.box(x+.38,h+.01,z,.31,.061,.421,ochre);
      g.box(x+.64,h+.01,z,.038,.042,.34,rose);
    }
    if(f.kind==='chair')g.box(x,h,z-.34,.72,.42,.09,0x3b7988);
    if(f.kind==='shelf')for(let i=-6;i<=6;i++){
      g.box(x,h+.003,z+i*.218,.34,.25+.076*(Math.abs(i)%4),.193,colors[(i+6)%11]);
    }
  }
  g.box(0,3.19,z,3.95,.13,.26,ink);
  g.box(0,3.14,z-.14,3.84,.092,.26,chalk);
}
