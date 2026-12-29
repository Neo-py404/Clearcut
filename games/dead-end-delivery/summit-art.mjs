// Mission-only props stream close to their actual interaction points.
// No animation needs a physics mesh, a shadow pass or a texture fetch.
import {terrainHeight} from './island.mjs';
import {hut,shelterArt} from './ridge-hut.mjs';
import {buildingFor} from './map.mjs';
import {assignmentOf,forestActor,helipad,relayId,returnPad,skyline,tracks,collarSite} from './summit.mjs';

const ink=0x18202c,shade=0x304357,steel=0x53748a,ivory=0xffecc6,amber=0xffbc49,
  gold=0xcd7934,red=0xe94e35,jade=0x45dfb3,sky=0x8bd9ef;
const fur=0x4b2b30,copper=0x985842,mane=0x623639,tawny=0xc38453,coal=0x291e2b;
const signal=buildingFor(relayId);
const sides=[-1,1];
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const DEG=180/Math.PI;
const clamp=t=>Math.max(0,Math.min(t,1));

// In the regular chase view the aircraft hides a target directly below it.
// Ease into a side view as we approach. The pilot keeps steering and any
// manual camera pitch smoothly overrides the assisted framing.
export function arrivalView(s,pitch){
  if(!s.profession?.active||!s.profession.storm||s.rideType!=='helicopter'||s.altitude<2||s.stillCuts)return null;
  const dropping=s.profession.stage===2;
  const age=s.time-(s.stormDrop?.at??-Infinity);
  const replay=s.profession.stage===3&&age<3.5;
  const site=dropping||replay?signal:returnPad;
  if(!dropping&&!replay&&s.profession.stage!==3)return null;
  const blend=clamp((78-distance(s,site))/52)*clamp((s.altitude-2)/11)*
    clamp(1-Math.abs(pitch)*1.42)*(replay?clamp(3.5-age):1);
  if(blend<=0)return null;
  return {x:site.x,z:site.z,y:site===signal?site.baseY+site.h:0,mix:blend*blend*(3-2*blend)};
}

function caseArt(g){
  g.box(0,0,0,.84,.42,.47,gold,.76);
  g.box(0,.12,0,.86,.045,.49,ink);
  g.box(0,-.01,0,.16,.46,.51,amber);
  for(const d of sides){
    g.box(.31*d,0,0,.06,.43,.5,shade);
    g.box(.31*d,.07,0,.085,.13,.53,sky);
    g.box(.11*d,.42,0,.04,.09,.08,ink);
  }
  g.box(0,.5,0,.24,.04,.08,steel);
}
function lookout(g){
  for(const side of sides){
    g.box(side*.164,0,0,.105,.62,.39,shade);
    g.box(side*.167,.61,0,.13,.065,.38,amber);
    g.box(side*.116,.67,0,.085,.63,.23,steel);
    g.box(side*.099,1.28,.1,.176,.16,.66,ink);
    g.box(side*.099,1.3,.425,.141,.12,.03,sky);
    g.box(side*.099,1.32,-.25,.09,.08,.13,shade);
  }
  g.box(0,0,0,.68,.11,.61,ink);
  g.box(0,.75,0,.43,.26,.24,amber);
  g.box(0,.79,-.126,.29,.16,.027,shade);
  g.box(0,1.2,0,.37,.092,.45,gold);
}
function footprint(g,x,z,side){
  const brown=0x5c3c32,edge=0xe1a76b;
  function patch(u,v,w,d,c){
    const xx=x+side*u,zz=z+v;
    const pt=(h,k)=>[xx+h*w/2,terrainHeight(xx+h*w/2,zz+k*d/2)+.114,zz+k*d/2];
    g.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),c);
  }
  patch(0,-.26,.325,.36,brown);patch(.038,.067,.46,.3,brown);
  patch(.193,-.155,.092,.23,edge);
  for(let i=0;i<4;i++)patch(-.185+i*.133,.347-.03*i,.121-.008*i,.158-.012*i,i?brown:edge);
}
function prints(g){
  const [a,b]=tracks.steps;
  for(let i=0;i<14;i++){
    const t=i/14;
    const sign=i%2?1:-1;
    footprint(g,a.x+(b.x-a.x)*t+.27*sign,a.z+(b.z-a.z)*t,sign);
  }
}
function receiver(g){
  g.box(0,0,0,.29,.31,.135,ink);
  g.box(-.091,.3,0,.028,.179,.028,amber);
  g.box(0,.133,0,.23,.132,.165,red);
  for(let i=0;i<3;i++)g.box(0,.03+i*.032,0,.184,.012,.156,steel);
}
function pad(g,field){
  const base=field?jade:amber;
  g.box(0,.106,0,9.22,.076,9.22,shade);
  for(const i of sides){
    g.floor(4.4*i,.191,0,.18,8.94,base);g.floor(0,.191,4.4*i,8.94,.18,base);
    g.floor(-.71+i*.96,.192,0,.48,4.58,ivory);
    for(const k of sides){
      g.box(i*4.43,.18,k*4.39,.34,.14,.38,ink);
      g.box(i*4.43,.32,k*4.39,.26,.12,.23,base);
    }
  }
  g.floor(-.71,.193,0,1.69,.51,ivory);
  g.floor(1.87,.192,2.07,1.54,.4,base);
  if(field){
    g.floor(1.26,.192,0,.35,4.36,base);
    for(const u of [1,-1])g.floor(2.64,.192,u,.35,1.46,base);
    for(const u of [0,-2.08])g.floor(1.87,.192,u,1.54,.4,base);
  }else{
    for(let j=0;j<12;j++)g.floor(2.39-j*.102,.192,1.74-j*.346,.42,.35,base);
  }
}

export function landingFields(g,x,z,size){
  for(const site of [helipad,returnPad]){
    if(site.x<x||site.z<z||site.x>=x+size||site.z>=z+size)continue;
    pad({
      floor:(u,y,v,...rest)=>g.floor(site.x+u,y,site.z+v,...rest),
      box:(u,y,v,...rest)=>g.box(site.x+u,y,site.z+v,...rest)
    },site===returnPad);
  }
}
// The two gables are also used as rigid parts during the roof collapse.
export function relayRoof(g,i){
  const pt=(x,z,h=0)=>[i*x,-x*signal.h*.48/signal.w+.064+h,z];
  g.quad(pt(0,-5.91),pt(6.42,-5.91),pt(6.42,5.91),pt(0,5.91),red);
  g.quad(pt(.28,-.45,.043),pt(5.18,-.45,.043),pt(5.18,.45,.043),pt(.28,.45,.043),ivory);
  g.quad(pt(3.42,-3.2,.044),pt(4.31,-3.2,.044),pt(4.31,3.2,.044),pt(3.42,3.2,.044),ivory);
}
function radio(g){
  // This empty country house can be recognised from either approach.
  g.box(0,0,0,.23,4.21,.26,ink);
  g.box(0,3.91,0,.24,.24,.27,red);
  for(const i of sides){
    g.box(i*1.02,1.51,0,1.9,.12,.16,ivory);
    for(let j=0;j<3;j++)g.box(i*(.6+j*.58),.97,0,.11,1.17,.19,steel);
    relayRoof(g,i);
  }
}

function buildBigfoot(group,part,root,carrying){
  const body=group(root,'Wacholder · Bigfoot');
  // Shapes overlap in the direction of the animated joints so the fur stays
  // continuous even when the character turns or drops onto a slope.
  const chest=part(body,'Shaggy coat',g=>{
    g.box(0,-.66,-.04,.92,.95,.71,fur,.64);
    g.box(0,-.17,.007,1.27,.66,.77,mane,.72);
    g.box(0,.1,-.12,1.08,.57,.65,fur);
    g.box(0,-.37,.35,.6,.65,.132,copper,.68);
    for(const i of sides)for(let j=0;j<4;j++){
      g.box(i*(.28+j*.106),-.34+.135*j,.344-.013*j,.164,.486,.166,j%2?mane:fur);
      g.box(i*(.249+j*.114),-.46+.097*j,-.43,.163,.68,.173,j%2?mane:fur);
      g.box(i*(.33+j*.061),-.77+.055*j,.182,.127,.36,.12,j%2?fur:mane);
    }
    g.box(0,.29,.11,1.06,.148,.857,ink);
    for(const i of sides)g.box(i*.293,.326,.543,.074,.09,.057,amber);
    g.box(0,.202,.56,.28,.235,.152,gold);
  });
  let led;
  if(carrying){
    const radio=part(chest,'Transmitter',receiver);
    radio.setLocalPosition(0,.282,.597);
    radio.setLocalEulerAngles(90,0,0);
    led=part(radio,'Beacon',g=>g.box(0,-.055,0,.184,.112,.13,red));
    led.setLocalPosition(0,.325,0);
  }
  const head=part(chest,'Brows and muzzle',g=>{
    g.box(0,.07,0,.788,.63,.67,fur);
    g.box(0,.64,-.041,.526,.156,.57,mane);
    for(const i of sides){
      g.box(.398*i,.23,.029,.132,.24,.223,copper);
      g.box(.345*i,.102,.238,.146,.458,.229,mane);
      g.box(.165*i,.312,.35,.20,.164,.102,coal);
      g.box(.188*i,.423,.373,.278,.105,.126,copper);
      g.box(.299*i,.478,.315,.134,.082,.15,copper);
    }
    g.box(0,.037,.306,.479,.269,.26,tawny);
    g.box(0,.135,.424,.368,.048,.041,coal);
    g.box(0,.233,.421,.262,.106,.116,ink);
    g.box(0,.34,.329,.084,.097,.085,mane);
  });
  head.setLocalPosition(0,.448,.275);
  const eyes=part(head,'Gaze',g=>{
    for(const i of sides){
      g.box(.146*i,.338,.412,.108,.064,.028,amber);
      g.box(.129*i,.345,.43,.032,.046,.016,ink);
    }
  });
  const limbs=sides.map(i=>{
    const leg=part(body,'Stride',g=>{
      g.box(0,-.436,0,.42,.51,.48,fur,.67);
      g.box(.019*i,-.742,.044,.354,.428,.38,mane);
      g.box(.016*i,-.867,.143,.486,.222,.779,coal);
      for(let j=0;j<4;j++)g.box((j-1.5)*.127,-.863,.54-j*.017,.112,.131,.161,copper);
    });
    const arm=part(chest,'Long arm',g=>{
      g.box(.083*i,-.462,0,.467,.727,.551,fur,.72);
      g.box(.052*i,.107,0,.424,.173,.439,copper);
      g.box(.164*i,-.931,.041,.369,.61,.479,mane);
      g.box(.136*i,-1.188,.146,.398,.398,.43,copper);
      for(let j=0;j<4;j++)g.box(.13*i,-1.337+Math.abs(j-2)*.034,.038+j*.086,.336,.147,.079,coal);
    });
    arm.setLocalPosition(.669*i,.208,0);
    leg.setLocalPosition(i*.265,-.737,-.02);
    return {arm,leg,i};
  });
  return function animate(t,actor,fall){
    const down=clamp(fall),stride=Math.sin(4.9*t)*(1-down);
    const bounce=Math.max(0,Math.sin(down*Math.PI));
    body.setLocalPosition(actor.x,actor.y+1.63+.073*stride*stride-down*1.17,actor.z+.46*down);
    body.setLocalEulerAngles(-90*down,(actor.heading||Math.PI)*DEG,3*stride);
    chest.setLocalEulerAngles(7+8*bounce,4*stride,0);
    head.setLocalEulerAngles(-4+5*Math.sin(t*2.4)*(1-down),-14*stride+down*16,4*Math.cos(2*t)*(1-down));
    eyes.enabled=down<.58&&t%4.7>.13;
    led?.setLocalScale(1+Math.sin(t*8)*.26,1,1);
    for(const {leg,arm,i} of limbs){
      leg.setLocalEulerAngles(22*stride*i+8*down,0,0);
      arm.setLocalEulerAngles(-18-27*stride*i-33*bounce,0,10*i+25*i*down);
    }
  };
}

export function createSummitArt(pc,app,root,material,Geometry){
  const group=(parent,name)=>{
    const node=new pc.Entity(name,app);parent.addChild(node);return node;
  };
  const part=(parent,name,draw)=>{
    const g=new Geometry();draw(g);return g.render(pc,app,parent,name,material);
  };
  let scene,owner,stamp='';
  const make=(id,build)=>{
    if(stamp===id)return;
    scene?.root.destroy();stamp=id;scene=null;
    if(!id)return;
    const parent=group(root,id);
    scene={root:parent,move:build(parent)};
  };
  function beacon(parent,to){
    const light=part(parent,'Signal lamp',g=>g.box(0,-.06,0,.167,.145,.136,0xff4e30));
    light.setLocalPosition(to.x,to.y,to.z);
    return t=>light.setLocalScale(1+Math.sin(t*9)*.35,1,1);
  }
  return function render(s){
    // A slot change may keep the same camera position and contract stage.
    // Rebind the animated pose and any supply crate to the loaded state.
    if(owner!==s){make('');owner=s;}
    const job=assignmentOf(s),task=job?.steps[s.profession.stage],time=s.time;
    if(distance(s,skyline.steps[0])<75||distance(s,hut)<75){
      make('Südkopf',parent=>{
        const p=skyline.steps[0],x=p.x-1.24,z=p.z+.76;
        const scope=part(parent,'Fernrohr',lookout);
        scope.setLocalPosition(x,terrainHeight(x,z)+.07,z);
        scope.setLocalEulerAngles(-6,10,0);
        const station=part(parent,'Wetterschutz S3',shelterArt);
        station.setLocalPosition(hut.x,terrainHeight(hut.x,hut.z),hut.z);
      });
    }else if((job===tracks||s.beastFall&&time-s.beastFall.at<150)&&distance(s,tracks.steps[1])<80){
      const step=job===tracks?s.profession.stage:4;
      make('Waldkante '+step,parent=>{
        if(step<2){part(parent,'Giant footprints',prints);return;}
        const actor=buildBigfoot(group,part,parent,step<=3);
        const next=tracks.steps[2];
        if(step===2)return t=>actor(t,forestActor(s,next),0);
        const fall=collarSite(s);
        return t=>actor(t,fall,s.stillCuts?1:(t-fall.at)/.79);
      });
    }else if(job?.art==='storm'&&task){
      const h=task.clue==='case'&&distance(s,helipad)<105,base=distance(s,signal)<165;
      make('H7 '+task.at+Number(h)+Number(base),parent=>{
        if(h){
          const box=part(parent,'Evidence',caseArt);
          box.setLocalPosition(task.x,.13,task.z);
        }
        if(!base||!task.air)return;
        if(task.air==='land'){
          const drop=s.stormDrop;
          if(s.profession.storm!=='rescue')return;
          const height=signal.baseY+signal.h;
          const tower=part(parent,'Südhof 5',radio);
          tower.setLocalPosition(signal.x,height,signal.z);
          const box=part(parent,'Cargo',caseArt);
          box.setLocalScale(2,2,2);
          if(!drop){
            box.setLocalPosition(signal.x,signal.baseY+.13,signal.door.z-1.2);
            return;
          }
          return t=>{
            const mix=clamp((t-drop.at)/1.45);
            box.setLocalPosition(drop.x+(signal.x-drop.x)*mix,drop.altitude*(1-mix*mix)+signal.baseY+.13,
              drop.z+(signal.door.z-drop.z-1.2)*mix);
          };
        }
        const height=signal.baseY+signal.h;
        const antenna=part(parent,'Südhof 5',radio);
        antenna.setLocalPosition(signal.x,height,signal.z);
        return beacon(parent,{x:signal.x,y:height+4.22,z:signal.z});
      });
    }else make('');
    scene?.move?.(time);
  };
}
