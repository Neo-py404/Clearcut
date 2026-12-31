// Fixed survey plots preserve the old hillside seed stream and keep the train,
// the Tannenweg, country drives and sight lines across each clearing open.
import { terrainHeight } from './island.mjs';

const stands={
  806:[
    527,393,18,527,374,8,537,371,9,538,393,9,538,404,16,
    520,382,14,527,385,18,539,398,17,536,382,17
  ],
  905:[
    589,337,17,577,341,15,590,322,10,599,328,17,578,356,18,596,318,18,
    576,345,13,591,328,11,562,330,16,581,335,8,567,330,12,595,327,13,
    563,336,12,580,347,10,569,358,13,579,352,10
  ],
  906:[
    542,368,8,561,391,15,564,388,11,590,389,8,582,380,18,597,375,13,
    583,369,16,597,395,14,566,378,14,576,403,13,587,408,10,565,384,12,
    583,391,10,575,384,11,589,394,18,
    575,376,18,583,385,16,564,396,17,560,395,13,579,367,10,571,375,14,
    572,361,16,593,371,15,568,370,9
  ],
  1004:[
    641,286,11,630,287,9,624,292,14,634,298,8,636,283,12,629,293,14,
    650,293,9,645,295,8
  ],
  1005:[
    629,311,14,640,309,14,602,323,18,610,323,15,612,333,16,611,328,8,
    632,341,11,623,333,14,643,351,10
  ],
  1006:[
    602,387,16,602,360,9,618,362,14,628,370,18,614,382,11,621,365,10,
    606,388,11,625,383,10,624,411,11,633,404,17,631,408,15,632,396,13,
    614,402,16,638,412,9,635,409,17,620,409,9,611,417,17,607,419,16,
    618,415,15,639,360,11,608,373,18,604,370,17,614,373,11
  ],
  1007:[
    639,425,14,647,420,13,643,421,11,624,430,8,619,421,13,633,430,13,
    616,442,11,605,456,16,611,459,13,601,466,15,606,448,9
  ]
};
export function addPines(props,cx,cz){
  const stand=stands[cx*100+cz];
  if(!stand)return;
  for(let i=0;i<stand.length;i+=3){
    const x=stand[i],z=stand[i+1],h=stand[i+2],tone=(x*31+z*17)%9;
    const kind=tone===7?'poplar':tone===8?'oak':'fir';
    props.push({id:'hill:'+cx+':'+cz+':pine-'+x+'-'+z,kind,x,y:terrainHeight(x,z),z,h,w:.54,d:.54,pine:tone});
  }
}

function lodge(id,name,x,z,facing,roof,accent){
  const y=terrainHeight(x,z+1.27*facing);
  const point={id:'pine:'+id,name,x,z:z+2.93*facing,kind:'forest'};
  const walls=[];
  function wall(u,v,w,d,h){
    walls.push({x:x+u,z:z+v*facing,w,d,h,y});
  }
  wall(0,-1.56,4.42,.22,3);
  for(const side of [-1,1])wall(side*2.1,.05,.22,3.3,3);
  if(id==='shop') wall(0,-.06,4.18,2.86,2.04);
  else if(id==='radio')wall(0,-.16,4.14,2.36,1.7);
  else wall(0,-.96,3.95,1.2,1.05);
  return {id,name,x,z,y,facing,roof,accent,walls,point,w:5.16,d:4.3};
}
export const ranger=lodge('station','Forstwache Tannenwald',610,367,-1,0x295d59,0x79edd3);
export const bell=lodge('bell','Glockenhütte',638,293,1,0xab3c36,0xffac51);
export const mast=lodge('radio','Funkhütte',631,423,1,0x324869,0x77bce6);
export const butcher=lodge('shop','Metzgerei Fink',543,387,-1,0x803247,0xff8059);
export const cabins=[ranger,bell,mast,butcher];

export function cabinFits(x,z,radius,clearance,boxHit){
  for(const house of cabins){
    if(Math.abs(x-house.x)>3+radius||Math.abs(z-house.z)>3+radius)continue;
    const foot=terrainHeight(x,z)+clearance;
    if(foot>house.y+1.18 && foot<house.y+4.47 && boxHit(x,z,radius,house))return false;
    for(const wall of house.walls)if(foot<wall.y+wall.h+.08&&boxHit(x,z,radius,wall))return false;
  }
  return true;
}

export function clipCabins(x,z,range,clip){
  for(const house of cabins){
    if(Math.abs(x-house.x)>range+3||Math.abs(z-house.z)>range+3)continue;
    clip(house,house.w,house.d,house.y+4.45,house.y+2.55);
    for(const wall of house.walls)clip(wall,wall.w,wall.d,house.y+wall.h);
  }
}

// Den entries describe small grazing loops, not teleports or random spawns.
// The pale stag only appears during the rescue and cannot be shot.
export const dens=[
  {id:'crown',kind:'stag',name:'Rothirsch',x:574,z:349,reach:2.4,height:1.67,photo:38,meat:96},
  {id:'snout',kind:'boar',name:'Wildschwein',x:534,z:398,reach:2.36,height:.99,photo:32,meat:66},
  {id:'spotted',kind:'doe',name:'Damhirsch',x:587,z:330,reach:1.98,height:1.48,photo:36,meat:85},
  {id:'silver',kind:'stag',name:'Weisser Hirsch',x:596,z:401,reach:0,height:1.71,rescue:true},
  {id:'pine',kind:'stag',name:'Berghirsch',x:640,z:315,reach:2.06,height:1.72,photo:41,meat:102},
  {id:'ridge',kind:'boar',name:'Keiler',x:629,z:435,reach:1.77,height:1.06,photo:39,meat:73},
  {id:'black',kind:'boar',name:'Wildschwein',x:550,z:374,reach:1.4,height:.95,photo:26,meat:61},
  {id:'hind',kind:'doe',name:'Hirschkuh',x:616,z:371,reach:1.12,height:1.41,photo:31,meat:73}
];
export const forestPins=[
  ...cabins.map(c=>c.point),
  {id:'pine:clearing',name:'Wildwechsel · Lichtung',x:574,z:352,kind:'forest'},
  {id:'pine:boar',name:'Wildschweine · Bahnwiese',x:534,z:395,kind:'forest'}
];
export const inWoods=(x,z)=>x>513&&x<668&&z>259&&z<465&&((x-599)**2/7100+(z-364)**2/12400<1.06);
