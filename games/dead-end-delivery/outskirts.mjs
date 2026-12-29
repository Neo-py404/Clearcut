// Each plot has a fixed address and a public approach on the nearest road.
// Tuples are [foundation X, foundation Z, access X, access Z] in metres.
// Preserve their order within each hamlet when adding a new address.
const plots = {
  grat: [
    [240,760,232,726], [260,700,231,682], [190,750,178,726], [160,800,140,753], [250,790,210,772], [190,790,211,776], [200,820,220,795]
  ],
  klippe: [
    [780,100,752,57], [790,180,801,149], [810,210,818,176], [810,110,818,87]
  ],
  adler: [
    [160,700,137,672], [130,730,123,698], [80,720,96,700], [70,660,84,639], [80,610,107,569], [110,790,107,766], [60,780,68,757], [-30,720,-47,685], [30,770,48,742], [10,730,33,714], [20,620,-2,590], [-20,690,-38,671], [40,590,53,566]
  ],
  reben: [
    [-90,620,-119,606], [-130,680,-112,654], [-60,650,-26,633], [-50,620,-12,602], [-160,670,-118,644], [-140,630,-119,615], [-80,710,-72,684], [-100,590,-105,559], [-110,710,-90,673], [-40,590,-43,564], [-70,590,-70,567], [-170,600,-154,579]
  ],
  birken: [
    [180,670,213,657], [140,590,107,569], [110,600,123,560], [170,600,179,574], [290,610,268,589], [210,620,216,594]
  ],
  fels: [
    [330,610,334,580], [480,600,458,570], [450,610,440,585], [510,560,503,534], [350,520,303,508]
  ],
  wald: [
    [690,340,660,294], [650,380,645,336], [670,420,684,388], [710,380,671,367], [730,410,687,395], [670,460,705,443], [730,440,702,427], [570,420,551,392], [720,480,700,460], [650,530,651,498], [570,460,538,443], [680,520,671,493], [620,520,625,492], [710,510,686,480], [590,520,583,491]
  ],
  au: [
    [680,240,635,224], [690,280,661,260], [640,270,659,253], [620,180,584,167], [610,240,615,216], [590,270,574,248], [560,220,595,208], [560,180,581,160]
  ],
  kupfer: [
    [740,80,717,47], [650,110,663,79], [760,20,788,6], [620,100,625,75], [760,-10,777,-33], [700,-50,703,-80], [670,-40,697,-82], [730,-40,740,-65], [610,50,581,31], [810,30,787,16], [610,20,569,5]
  ],
  ufer: [
    [660,-70,667,-100], [630,-80,635,-109], [620,-240,600,-262], [610,-210,582,-228], [620,-180,583,-199], [580,-130,604,-151], [570,-160,591,-180]
  ],
  muehle: [
    [660,-280,629,-319], [700,-300,710,-332], [750,-330,720,-351], [630,-410,614,-460], [600,-420,588,-446], [640,-440,638,-467], [670,-310,679,-338], [670,-430,678,-461], [700,-380,731,-397], [570,-390,555,-411], [750,-370,729,-384], [630,-270,608,-283], [700,-420,710,-443], [760,-400,731,-414], [750,-430,707,-446], [580,-280,608,-293], [560,-320,574,-343]
  ],
  sued: [
    [270,-500,295,-541], [310,-500,315,-529], [370,-570,386,-595], [410,-520,409,-549], [380,-510,373,-540], [340,-500,337,-528], [230,-590,261,-604], [240,-620,276,-633], [260,-530,265,-561], [220,-530,216,-558], [340,-600,348,-625], [290,-610,280,-635], [290,-580,260,-594]
  ],
  deich: [
    [40,-520,22,-571], [80,-540,86,-565], [50,-550,53,-575], [110,-530,115,-555], [10,-530,-2,-555], [-20,-500,-33,-528], [190,-520,186,-552], [140,-450,130,-476], [100,-450,130,-476]
  ],
  licht: [
    [-330,-530,-311,-559], [-300,-520,-292,-543], [-370,-550,-379,-579], [-260,-520,-267,-545], [-220,-540,-229,-567], [-230,-510,-251,-554], [-410,-550,-396,-572], [-380,-520,-396,-572], [-180,-540,-174,-567], [-280,-490,-283,-541], [-140,-450,-114,-467]
  ]
};
export const hamlets = {
  grat:'Schiefergrat', klippe:'Klippenbucht', adler:'Adlerhöhe', reben:'Weinberg',
  birken:'Birkenau', fels:'Felsenpass', wald:'Waldheim', au:'Weidenau', kupfer:'Kupferrain',
  ufer:'Fischerdorf', muehle:'Alte Mühle', sued:'Südhof', deich:'Deichweg', licht:'Leuchtturmkap'
};
const villaNames = ['Villa Morgenrot','Villa Alba','Villa Luchs','Villa Sol','Villa Panorama',
  'Villa Mirador','Villa Aster','Villa Taube','Villa Silberhang','Villa Aurora','Villa Wolkenmeer',
  'Villa Rosé','Villa Palme','Villa Oliva','Villa Vento','Villa Aria','Villa Fels','Villa Mondsee'];
const layouts = {
  villa: [20,16,9.6,'Villa'], lodge:[16,14,8,'Chalet'], cottage:[13,12,6.4,'Landhaus'], terrace:[14,14,8.5,'Stadthaus']
};
const villas = {grat:3,klippe:2,adler:6,reben:2,birken:1,wald:2,kupfer:2};
export const countryHomes = [];
const blocks = new Map(), byAddress = new Map(), clearings = new Map();
const bucket=(x,z)=>x*64+z;
function push(table,key,b) {
  if(!table.has(key)) table.set(key,[]);
  table.get(key).push(b);
}
let villaIndex=0;
for(const [district,rows] of Object.entries(plots)) rows.forEach(([x,z,ax,az],i)=>{
  const high=['grat','adler','fels','wald','birken','kupfer'].includes(district);
  const village=['ufer','sued','muehle','au','wald'].includes(district);
  const style=i<villas[district] ? 'villa' : village && i%3!==1 ? 'terrace' : high ? 'lodge' : 'cottage';
  const [w,d,height,title]=layouts[style], number=i+1;
  const seed=Math.abs(x*19+z*17+i*7);
  const name=style==='villa' ? villaNames[villaIndex++]+' · '+hamlets[district] :
    title+' '+hamlets[district]+' '+number;
  const home={id:'b:land:'+district+':'+number,x,z,w,d,h:height+(seed%3)*.52,
    kind:'house', name, district, style, number, seed, palette:seed%6,
    roof:style==='villa'?'flat':'gable', door:{x,z:z-d/2-.85,normalX:0,normalZ:-1},
    lane:[{x,z:z-d/2},{x,z:z-11},{x:ax,z:az}]};
  countryHomes.push(home);
  byAddress.set(home.id,home);
  push(blocks,bucket(Math.floor(x/60),Math.floor(z/60)),home);
  for(let u=Math.floor((Math.min(x,ax)-16)/60);u<=Math.floor((Math.max(x,ax)+16)/60);u++)
    for(let v=Math.floor((Math.min(z,az)-16)/60);v<=Math.floor((Math.max(z,az)+16)/60);v++)
      push(clearings,bucket(u,v),home);
});
const empty=[];
export const countryBlock=(cx,cz)=>blocks.get(bucket(cx,cz))||empty;
export const countryAddress=id=>byAddress.get(id) || null;
import { inLicht, lichtBlock, lichtDistricts } from './licht.mjs';
import { inAlps, alpineWater } from './alpen.mjs';
export function localDistrict(x,z) {
  if(inLicht(x,z))return lichtDistricts[lichtBlock(Math.floor(x/60),Math.floor(z/60)).district];
  if(inAlps(x,z)&&!alpineWater(x,z))return 'Himmelsgrat';
  if(x> -183 && x< -117 && z>54 && z<126) return 'Kanalhof';
  if(x>26 && x<168 && z> -8 && z<32) return 'Innenstadt · Marktgasse';
  if(x<=480 && x>=-270 && z<=480 && z>=-420) return '';
  const cx=Math.floor(x/60),cz=Math.floor(z/60);
  let name='',near=75**2;
  for(let i=cx-1;i<=cx+1;i++) for(let j=cz-1;j<=cz+1;j++) for(const b of countryBlock(i,j)) {
    const d=(x-b.x)**2+(z-b.z)**2;
    if(d<near) { near=d; name=hamlets[b.district]; }
  }
  return name || (z>480?'Nordgebirge':z< -420?'Südküste':'Ostpass');
}
export function countryAt(x,z) {
  return clearings.get(bucket(Math.floor(x/60),Math.floor(z/60)))?.find(b=>
    Math.abs(x-b.x)<=b.w/2 && Math.abs(z-b.z)<=b.d/2);
}
export function outsideGardens(p) {
  if (!p.id.startsWith('hill:')) return true;
  const nearby=clearings.get(bucket(Math.floor(p.x/60),Math.floor(p.z/60)));
  return !nearby?.some(b=>{
    if(Math.abs(p.x-b.x)<b.w/2+4 && Math.abs(p.z-b.z)<b.d/2+5) return true;
    const [,a,c]=b.lane,dx=c.x-a.x,dz=c.z-a.z;
    const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)<3+p.w*.5;
  });
}
