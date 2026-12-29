// Himmelsgrat. Keep this independent of the island, map and game singletons.
// Physics and art use the same five-metre triangles, including cut trail banks.
const west=-1050, east=-440, minZ=420, maxZ=1060, sea=-.9;
export const alpineStep=5;
export const inAlps=(x,z)=>x>=west && x<=east && z>=minZ && z<=maxZ;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t) {
  const u=clamp(t);
  return u*u*(3-2*u);
}
const lerp=(a,b,t)=>a+(b-a)*t;
const dist2=(x,z)=>x*x+z*z;

// Canal joins Lichtbrück at full width. Its banks converge in the meadow.
export const alpineCanal=z=>10*(1-smooth((z-minZ)/30));
const coast=[
  [-840,420],[-600,420],
  [-575,441],[-580,462],[-544,478],[-522,516],[-536,533],[-507,558],[-480,559],
  [-455,608],[-477,642],[-458,659],[-464,696],[-489,729],[-463,768],[-482,785],[-475,837],
  [-507,852],[-517,884],[-562,896],[-558,922],[-590,968],[-616,974],[-626,1011],[-677,1036],
  [-717,1015],[-744,1044],[-795,1027],[-816,1001],[-862,1015],[-895,977],[-917,974],
  [-926,924],[-957,933],[-990,907],[-979,882],[-1024,862],[-1011,820],[-1035,776],
  [-1019,754],[-1040,708],[-1027,671],[-1009,660],[-1022,602],[-989,578],[-984,541],
  [-956,502],[-919,513],[-908,480],[-875,463],[-861,435]
];
const banks=Array.from({length:13},(_,i)=>{
  const z=450-5*Math.abs(6-i);
  return [-720+Math.sign(i-6)*alpineCanal(z),z];
});
export const alpineOutline=[coast[0],...banks,...coast.slice(1)];

// Surveyed knots are [easting, northing, elevation, optional stop id and title].
// A broad first bend leaves both the straight vehicle approach and lift pad level.
const knots=[
  [-660,420,0],[-660,444,0],[-660,464,0,'grat-tal','Talstation Lichtbrück'],
  [-653,486,1],[-615,510,7],[-579,542,13],[-563,576,22],[-554,620,33],
  [-528,660,42,'grat-birken','Birkentor'],[-521,702,52],[-536,730,62],[-552,762,72],
  [-543,791,80],[-550,828,89],[-580,859,98],[-612,876,109],[-646,903,119],
  [-681,916,128,'grat-laerchen','Goldlärchenalp'],[-733,920,142],[-784,913,156],
  [-829,887,168],[-878,859,179],[-899,821,190],[-900,781,201,'grat-adler','Adlerkanzel'],
  [-890,752,210],[-891,714,219],[-874,683,228],[-837,657,241],[-806,651,250],
  [-770,654,260,'grat-schnee','Schneepass'],[-732,652,270],[-703,666,278],[-683,690,287],
  [-673,717,295],[-678,742,303],[-689,772,312],[-720,801,324,'grat-eis','Gletscherauge'],
  [-753,808,335],[-784,793,345],[-796,769,353],[-795,745,360.5],[-780,728,368],
  [-764,728,372],[-756,750,372,'himmelsgrat','Himmelsgrat']
];
export const alpineSites=knots.filter(p=>p[3]).map(([x,z,,id,name])=>({id,x,z,name,kind:'peak'}));
const route=[], levels=[];
for(let i=0;i<knots.length-1;i++) {
  const p=knots[i-1]||knots[i], a=knots[i], b=knots[i+1], q=knots[i+2]||b;
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5);
  const segment=i<2 ? null : [0,1].map(axis=>[(b[axis]-p[axis])*.5,(q[axis]-a[axis])*.5]);
  let length=0;
  const start=route.length;
  for(let j=0;j<=count;j++) {
    const t=j/count;
    const coord=k=>!segment ? lerp(a[k],b[k],t) : lerp(a[k],b[k],smooth(t))+
      t*(1-t)*((1-t)*segment[k][0]-t*segment[k][1]);
    const x=coord(0),z=coord(1),prior=route.at(-1);
    if(j)length+=Math.hypot(x-prior.x,z-prior.z);
    if(j<count) {
      route.push({x,z});
      levels.push(length);
    }
  }
  for(let j=start;j<levels.length;j++)levels[j]=lerp(a[2],b[2],levels[j]/length);
}
route.push({x:-756,z:750});
levels.push(372);
export const alpineTrail=route;

const step=alpineStep, columns=(east-west)/step+1, rows=(maxZ-minZ)/step+1;
const field=new Float32Array(columns*rows);
const at=(x,z)=>((z-minZ)/step)*columns+(x-west)/step;

// Ignore the shared city boundary when measuring distance inland. The small
// canal is a separate hard-edged quay so a 20 m channel remains exactly 20 m.
function inland(x,z) {
  let inside=false, nearest=Infinity;
  for(let i=1;i<=coast.length;i++) {
    const [ax,az]=coast[i-1],[bx,bz]=coast[i%coast.length];
    if((az>z)!==(bz>z) && x<ax+(bx-ax)*(z-az)/(bz-az))inside=!inside;
    if(i===1)continue;
    const dx=bx-ax,dz=bz-az;
    const t=clamp(((x-ax)*dx+(z-az)*dz)/dist2(dx,dz));
    nearest=Math.min(nearest,dist2(x-ax-t*dx,z-az-t*dz));
  }
  return (inside?1:-1)*Math.sqrt(nearest);
}

// Secondary ridges, saddles and erosion channels break up the radial profile.
// Snow follows the slope, not the polygon boundary.
const profile=[[0,372],[16,372],[38,346],[66,317],[100,267],[140,209],[185,133],[225,61],[270,6],[302,0]];
function massif(x,z) {
  const u=x+756,v=z-750,r=Math.sqrt(dist2(u,v));
  let h=0;
  for(let i=1;i<profile.length;i++) {
    const [b,hb]=profile[i];
    if(r>b)continue;
    const [a,ha]=profile[i-1];
    h=lerp(ha,hb,(r-a)/(b-a));
    break;
  }
  const ridge=(dx,dz,slope,top)=>top-slope*(Math.abs(dx)*.57+Math.abs(dz)*.32+Math.abs(dx*.49+dz*.94)*.61);
  const spurs=Math.max(ridge(u+159,v+136,1.96,211),ridge(u+200,v-93,2.32,155),
    ridge(u-136,v-196,2.27,145),ridge(u-236,v-43,2.18,111));
  const folded=1-Math.abs(Math.sin(.048*u+.019*v+.81*Math.sin(.063*v)));
  const erosion=12*Math.sin(.083*u)*Math.sin(.057*v)+17*(folded-.38)+
    5*Math.sin(.23*u+.19*v)+4*Math.sin(.15*v-.14*u);
  const height=Math.max(h,spurs);
  return Math.min(361,Math.max(.1,height+erosion*smooth(height/73)*smooth((r-14)/45)));
}

function buildField() {
  for(let z=minZ;z<=maxZ;z+=step)for(let x=west;x<=east;x+=step) {
    const depth=inland(x,z);
    const edge=depth<=0 ? Math.max(-10,sea+depth*.22) :
      lerp(sea,massif(x,z),smooth(depth/46));
    field[at(x,z)]=depth>0 && z<490 ? edge*smooth((z-450)/40) : edge;
  }
  // Project only nearby vertices onto each centreline segment. Make the path
  // wide enough to include both wheels; blend the cut into the adjacent slope.
  const distances=new Float32Array(field.length).fill(Infinity), grades=new Float32Array(field.length);
  const radius=36;
  for(let i=1;i<route.length;i++) {
    const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
    const xmin=Math.floor((Math.min(a.x,b.x)-radius)/step)*step, xmax=Math.max(a.x,b.x)+radius;
    const zmin=Math.max(minZ,Math.floor((Math.min(a.z,b.z)-radius)/step)*step),zmax=Math.max(a.z,b.z)+radius;
    for(let z=zmin;z<=zmax;z+=step)for(let x=xmin;x<=xmax;x+=step) {
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/dist2(dx,dz)),k=at(x,z);
      const d=dist2(x-a.x-dx*t,z-a.z-dz*t);
      if(d>=distances[k] || d>=radius*radius)continue;
      distances[k]=d;
      grades[k]=lerp(levels[i-1],levels[i],t);
    }
  }
  for(let z=minZ;z<=maxZ;z+=step)for(let x=west;x<=east;x+=step) {
    const k=at(x,z);
    if(Number.isFinite(distances[k])) {
      const t=smooth((Math.sqrt(distances[k])-7)/(radius-7));
      field[k]=lerp(grades[k],field[k],t);
    }
    const pad=Math.sqrt(dist2(x+660,z-464)), summit=Math.sqrt(dist2(x+756,z-750));
    if(pad<24)field[k]*=smooth((pad-16)/8);
    if(summit<25)field[k]=lerp(372,field[k],smooth((summit-17)/8));
    if(z===minZ && x>=-840 && x<=-600)field[k]=0;
  }
}
buildField();

// Render submerged vertices below the water plane. The terrain triangles
// run NW-SE, so this matches the mesh diagonal on steep ridges as well.
export function alpineBed(x,z) {
  if(!inAlps(x,z))return -10;
  const u=(x-west)/step,v=(z-minZ)/step;
  const col=Math.min(columns-2,Math.floor(u)),row=Math.min(rows-2,Math.floor(v));
  const tx=u-col,tz=v-row,k=row*columns+col;
  const a=field[k],c=field[k+columns+1];
  return tx>tz ? (1-tx)*a+(tx-tz)*field[k+1]+tz*c :
    (1-tz)*a+(tz-tx)*field[k+columns]+tx*c;
}
export function alpineWater(x,z) {
  if(!inAlps(x,z))return true;
  if(z===minZ && (x< -840 || x> -600))return true;
  return (z<450 && Math.abs(x+720)<alpineCanal(z)) || alpineBed(x,z)<sea;
}
export function alpineHeight(x,z) {
  if(z<=450 && alpineWater(x,z))return sea;
  return Math.max(sea,alpineBed(x,z));
}

function cableOffset(x,z) {
  const t=clamp(((x+660)*-96+(z-464)*286)/dist2(-96,286));
  return Math.sqrt(dist2(x+660+96*t,z-464-286*t));
}

// Shared centreline clearance for decoration, colliders and the lift.
export function trailClear(x,z,radius) {
  const rr=radius*radius;
  for(let i=1;i<route.length;i++) {
    const a=route[i-1],b=route[i];
    if(Math.abs(x-a.x)>radius+8 || Math.abs(z-a.z)>radius+8)continue;
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/dist2(dx,dz));
    if(dist2(x-a.x-t*dx,z-a.z-t*dz)<rr)return false;
  }
  return true;
}

const markers=alpineSites.map((site,i)=>{
  // Move each post to the outside of the walking line. Leave the cable
  // platforms open and put the solar ring along the summit's eastern rim.
  const [x,z]=[[-646,461],[-521,658],[-680,923],[-907,781],[-770,647],[-716,807],[-741,750]][i];
  const summit=i===alpineSites.length-1;
  return {id:'flag:'+site.id,kind:'flag',species:summit?'sunring':'waypost',number:i+1,x,z,
    y:alpineHeight(x,z),w:summit?3.6:.52,d:summit?2.4:.52,h:summit?12.8:3.66};
});
export const teaHut={id:'hut:himmelsgrat',kind:'kiosk',species:'teahouse',x:-745,y:alpineHeight(-745,755),z:755,
  w:4.45,d:2.75,h:3.65,name:'Teestube am Sonnenring'};
const propCache=new Map();
export function alpineProps(cx,cz) {
  if(cx*60>=east || (cx+1)*60<=west || cz*60>=maxZ || (cz+1)*60<=minZ)return [];
  const key=cx+'/'+cz;
  if(propCache.has(key))return propCache.get(key);
  const props=markers.filter(p=>Math.floor(p.x/60)===cx && Math.floor(p.z/60)===cz);
  if(Math.floor(teaHut.x/60)===cx&&Math.floor(teaHut.z/60)===cz)props.push(teaHut);
  let seed=Math.imul(cx+41,155693)^Math.imul(cz+3,917623);
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<28 && props.length<10;i++) {
    const x=cx*60+3.8+random()*52.4,z=cz*60+3.8+random()*52.4;
    const y=alpineHeight(x,z);
    if(y<.08 || z<453 || cableOffset(x,z)<11 || dist2(x+660,z-464)<22**2 ||
      dist2(x+756,z-750)<24**2 || !trailClear(x,z,6.3))continue;
    const slope=Math.hypot(alpineHeight(x-1,z)-alpineHeight(x+1,z),alpineHeight(x,z-1)-alpineHeight(x,z+1))*.5;
    const roll=random();
    let species,kind;
    // The westernmost half-cell has no construction save address. Use
    // coastal rocks there rather than trees whose damage cannot be restored.
    if(cx===-18 || y>260 || slope>2.1 || roll<.13) {
      kind='rock'; species=y>277?'ice':'slate';
    } else if(roll<.36 || y>219) {
      kind='shrub'; species=y>156?'juniper':'alpenrose';
    } else if(y<54 && roll<.64) {
      kind='poplar'; species='birch';
    } else if(y<95 && roll<.76) {
      kind='oak'; species='rowan';
    } else {
      kind='fir'; species=y>167?'stonepine':roll>.68?'spruce':'larch';
    }
    const rock=kind==='rock', bush=kind==='shrub';
    const h=rock?1.48+random()*3.18 : bush?.84+random()*.9 : 6.15+random()*5.56;
    const w=rock?h*.87:bush?1.36:.48+random()*.21;
    if(props.some(p=>dist2(p.x-x,p.z-z)<((p.w+w)*.5+4.2)**2))continue;
    props.push({id:'hill:'+cx+':'+cz+':a'+i,kind,species,x,y,z,w,d:w,h,turn:random()*Math.PI*2});
  }
  propCache.set(key,props);
  return props;
}
