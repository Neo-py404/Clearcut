// An independent quay city in the western sea. Addresses are stable across saves.
// A district can reach the water without crossing a bridge, but the road graph
// crosses each channel only on the orthogonal streets.
import { parkByBlock } from './parks.mjs';
import { branchAt } from './bank-branches.mjs';
export const lichtDistricts = {
  spires:'Lichtbrück · Kronenviertel', tide:'Lichtbrück · Flutmarkt',
  garden:'Lichtbrück · Kirschgärten', foundry:'Lichtbrück · Kupferring',
  alpen:'Himmelsgrat'
};
const rows = [
  [-13,-11],[-15,-10],[-15,-9],[-16,-9],[-16,-10],[-16,-9],[-15,-9],
  [-16,-9],[-16,-9],[-16,-9],[-15,-9],[-16,-10],[-15,-10],[-14,-11]
];
export const lichtBlocks = [];
const cells = new Map(), addresses = new Map();
const key = (i,j) => i*32+j;
export const lichtBlock = (i,j) => i>=-16 && i<=-9 && j>=-7 && j<7 ? cells.get(key(i,j)) : undefined;
export const lichtAddress = id => addresses.get(id);
export const inLicht = (x,z) => x>=-960 && x< -480 && z>=-420 && z<420 && !!lichtBlock(Math.floor(x/60),Math.floor(z/60));
export const canalAxis = (x,z) => Math.abs(x+720)<10 ? 'z' : Math.abs(z+60)<10 || Math.abs(z-180)<10 ? 'x' : '';
export function lichtSurface(x,z) {
  if(!inLicht(x,z))return 'sea';
  const north=Math.abs(x+720)<10;
  const east=Math.abs(z+60)<10 || Math.abs(z-180)<10;
  const streetX=Math.abs(x-Math.round(x/60)*60)<6;
  const streetZ=Math.abs(z-Math.round(z/60)*60)<6;
  if(north||east) return !north && streetX || !east && streetZ ? 'bridge' : 'canal';
  return streetX||streetZ?'street':'land';
}
// Only feet on the deck use this test. The hull corridor below it stays
// open. Probe the rendered side of the bridge, including coastal half spans.
export const bridgeInset=.22;
export function touchesBridgeRail(x,z,radius,height) {
  if(height>.94||x> -479||x< -961||z>421||z< -421)return false;
  const width=10+radius;
  const vertical=Math.abs(x+720)<width,other=z>60?180:-60;
  if(vertical===(Math.abs(z-other)<width))return false;
  const u=vertical?z:x,v=vertical?x+720:z-other;
  const street=Math.round(u/60)*60;
  const rail=street+(u<street?-1:1)*(6-bridgeInset);
  if(Math.abs(u-rail)>=.205+radius)return false;
  const segment=side=>(vertical?lichtSurface(-720+side,rail):lichtSurface(rail,other+side))==='bridge';
  // Either of the two ten-metre halves can end at the seam. Count the tip
  // as solid while the player overlaps it, even from the open water side.
  return v<radius&&segment(-1)||v> -radius&&segment(1);
}
// Road decks stay at street level. Boat poses descend into each covered
// passage, with a continuous approach even at a half-bridge on the coast.
export function canalDepth(x,z) {
  const axis=canalAxis(x,z);
  if(!axis || x< -980 || x> -460 || z< -440 || z>440)return 0;
  const u=axis==='x'?x:z, centre=Math.round(u/60)*60;
  const d=Math.abs(u-centre);
  if(d>=15)return 0;
  const deck=offset=>axis==='x'?lichtSurface(centre+offset,z):lichtSurface(x,centre+offset);
  // At a river mouth the deck ends at the grid line. Rise six metres
  // sooner on its open-water side rather than staying under empty sea.
  const side=u<centre?-1:1;
  const reach=deck(side)==='bridge'?15:deck(-side)==='bridge'?9:0;
  if(d>=reach)return 0;
  const t=Math.min(1,(reach-d)/7.5);
  return t*t*(3-2*t);
}
export const lichtPorts=[
  {id:'west',name:'Westkai · Inselkai',x:-267,z:16},
  {id:'east',name:'Lichtbrück · Tor zur Stadt',x:-487,z:16}
];
const highlights = new Map([
  ['-11/0',['Nadel aus Licht','office',256,28]],
  ['-12/1',['Zwillingskrone','office',214,24]],
  ['-13/1',['Helioturm','office',174,13]],
  ['-12/-1',['Atlas-Haus','apartments',177,16]],
  ['-11/-1',['Meridian','office',193,28]],
  ['-10/0',['Theater am Strom','cinema',21]],
  ['-9/1',['Binnenmarkt','shopping',16]],
  ['-13/-3',['Sägewerk 12','warehouse',12]],
  ['-14/-4',['Kupferbogen','garage',9]],
  ['-11/-4',['Stromspeicher','office',40]],
  ['-10/5',['Hotel Morgenrot','apartments',49]],
  ['-12/6',['Gipfelstation Süd','station',11]],
  ['-15/0',['Zum Salzfass','restaurant',7]],
  ['-10/-2',['Dreiklang','arcade',12]],
  ['-14/3',['Glashaus','cafe',8]],
  ['-10/2',['Bäckerei am Ufer','shop',7]],
  ['-12/2',['Blaue Stunde','restaurant',11]],
  ['-13/4',['Atelier 44','shop',9]],
  ['-11/5',['Sportforum','gym',18]]
]);
const streetNames=['Drosselweg','Walzergasse','Kupferallee','Funkenweg','Am Kran','An der Schleuse','Südkanal','Stadtbogen','Orionplatz','Herzogkai','Nordkanal','Kirschallee','Panoramaweg','Bergstrasse'];
const trades={
  spires:['office','office','apartments','restaurant','shop','office','cafe','office'],
  tide:['shop','cafe','apartments','restaurant','office','shop','garage','apartments'],
  garden:['house','cafe','apartments','house','shop','house','apartments','restaurant'],
  foundry:['warehouse','garage','office','shop','apartments','warehouse','restaurant','office']
};
const speciesPool={spires:['lime','copper','maple'],tide:['palm','willow','lime'],garden:['cherry','cedar','maple','pine'],foundry:['copper','pine','lime']};
const dimensions={bench:[2.3,.7,.88],tree:[.59,.59,6],bush:[1.15,1.15,.87],bin:[.75,.7,1.1],lamp:[.25,.25,5],ladder:[1.12,.38,5]};
for(let j=-7;j<=6;j++){
  const [a,b]=rows[j+7];
  for(let i=a;i<=b;i++){
    const id=i+'/'+j, x=i*60,z=j*60, seed=(i+19)*571+(j+9)*967;
    let cursor=seed*3937;
    const roll=()=>((cursor=(Math.imul(cursor,1664525)+1013904223)>>>0)/4294967296);
    const district=j>=3?'garden':j<=-3?'foundry':i>=-10||i<=-15?'tide':'spires';
    const block={cx:i,cz:j,seed,district,park:parkByBlock.has(id),buildings:[],props:[]};
    cells.set(key(i,j),block);
    lichtBlocks.push(block);
    const species=speciesPool[district];
    const prop=(kind,u,v,height,buildingId)=>{
      const [w,d,h]=dimensions[kind];
      block.props.push({id:'licht:'+i+':'+j+':'+block.props.length,kind,x:x+u,z:z+v,w,d,h:height??h,
        species:species[Math.floor(roll()*species.length)],buildingId});
    };
    if(!block.park){
      const special=highlights.get(id);
      const count=!special && roll()<.62?2:1;
      for(let n=0;n<count;n++){
        const address='b:licht:'+i+':'+j+':'+n;
        const choices=trades[district];
        let kind=special?.[1] || choices[Math.floor(roll()*choices.length)];
        const civic=address==='b:licht:-14:0:1'?'police':address==='b:licht:-10:-1:0'?'hospital':'';
        if(civic)kind=civic==='police'?'police':'clinic';
        const office=kind==='office'||kind==='apartments';
        const h=special?.[2] ?? (office ? district==='spires'?55+Math.floor(roll()*94):16+Math.floor(roll()*48):6+Math.floor(roll()*6));
        const tower=office && h>=42;
        const w=count===2?14+Math.floor(roll()*2):special?30:22+Math.floor(roll()*8);
        const d=special?26:16+Math.floor(roll()*11);
        const bx=x+(count===2?20+n*20:30),bz=z+30+Math.round(roll()*4-2);
        const name=address==='b:licht:-12:-2:0'?'Nordglas · An der Schleuse 9':civic==='police'?'Wache am Stadtbogen':civic?'Spital Südkanal':
          special?.[0] || streetNames[j+7]+' '+(2*(i+16)+n+1);
        const branch=branchAt(address);
        const building={id:address,kind,district,x:bx,z:bz,w,d,h,seed:seed+21*n,palette:Math.floor(roll()*6),
          tower,civic,crownHeight:special?.[3]??(tower?4+Math.floor(roll()*9):0),roof:'flat',style:'licht',
          name:branch?branch.name+' · '+name:name,
          door:{x:bx,z:bz-d/2-1.16,normalX:0,normalZ:-1}};
        addresses.set(address,building);
        block.buildings.push(building);
        prop('ladder',bx-x,bz-z+d/2+.24,h+.85,address);
      }
    } else {
      // Leave a central cross open for the tram stop, street games and park visitors.
      for(const u of [17,43])for(const v of [17,43]){
        prop('tree',u,v,5+roll()*5);
        prop('tree',u<30?u+5:u-5,v<30?v+3:v-3,4.8+roll()*3);
        prop('bush',u,v<30?v+5:v-5);
        prop('bush',u+1.6,v<30?v+5.2:v-5.2);
      }
      prop('bench',19,34);
      prop('bench',41,26);
      const site=parkByBlock.get(id);
      block.props.push({kind:'parkGame',id:site.id,site,x:site.x,z:site.z+2.4,h:3.5,w:3.6,d:2.5});
    }
    prop('lamp',12,12);
    prop('lamp',48,48);
    prop('bin',45,12);
    prop('bench',16,48);
    if(block.park)block.props.push(parkByBlock.get(id).plot);
    else {
      prop('tree',12,47,4.8+roll()*3);
      prop('tree',48,13.9,4.2+roll()*3);
      if(seed%3)prop('bush',14.8,12);
    }
  }
}
export const lichtBuildings = [...addresses.values()];
export const lichtOutline = [
  ...rows.flatMap(([a],i)=>[[a*60,(i-7)*60],[a*60,(i-6)*60]]),
  ...rows.flatMap(([,b],i)=>[[(b+1)*60,(i-7)*60],[(b+1)*60,(i-6)*60]]).reverse()
];
