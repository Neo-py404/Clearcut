// All travel and terrain coordinates are in world metres. The runways are
// level across every 10 m terrain triangle they occupy, including the verges.
function stop(id,name,code,x,runZ,y,halfWidth,clearance) {
  const z=runZ+clearance;
  return {id,name,code,x,z,heading:id==='air-haven'?0:-1.68,y,runZ,halfWidth,apronZ:runZ+(id==='air-south'?13.5:16),
    desk:{id:id+'-desk',x:x-20,z,kind:'airport',name:name+' · Check-in',alias:'Inselflug Flughafen Flugzeug Terminal Airport '+code},
    gate:{id:id+'-gate',x,z,kind:'airport',name:'Gate '+code}};
}
export const south=stop('air-south','Flughafen Süd','WKS',171,-390,0,165,22);
// Accessible route between Metro, the airport bus and check-in. Keep this
// crossing east of the petrol pump. Wayfinding and the paint share its axis.
export const airwalk={x:south.desk.x+1,z:south.z+8,w:3.12};
export const harbour=stop('air-harbour','Flughafen Nordlicht','NOL',806,-885,2.5,144,30);
export const haven=stop('air-haven','Möwenholm','MÖH',-810,-799,2.5,56,30);
export const airports=[south,harbour,haven];
export const lot={id:'haven-house',kind:'home',name:'Möwenholm · Inselhaus',alias:'Haus kaufen oder bauen Insel',x:-808,z:-741};
export const cabin={x:lot.x,z:lot.z+8,y:haven.y,w:11,d:8};
// The beach house stays in the outdoor scene. Its roof must still affect
// weather, steps and sound even though crossing the threshold never teleports.
export function underCabinRoof(s){
  return s.islands?.stage===4&&!s.crossing&&!s.inCar&&!s.interior&&
    Math.abs(s.x-cabin.x)<5.33&&Math.abs(s.z-cabin.z)<4;
}
export const lookout={id:'haven-rock',kind:'peak',name:'Möwenfels',alias:'Insel Aussicht Panorama',x:-817,z:-850};
export const trolley={id:'air-trolley',kind:'airport',name:'Nordlicht · Gepäckdienst',alias:'Flughafen Job Koffer',x:812,z:-846};
export const bags=[
  {name:'Gelber Koffer',color:0xffbe50,x:828,z:-849,stop:{name:'Tower',x:762,z:-851},pay:48},
  {name:'Roter Koffer',color:0xd65341,x:817,z:-853,stop:{name:'Hangar Ost',x:899,z:-833},pay:60},
  {name:'Grüner Koffer',color:0x3ab28d,x:839,z:-847,stop:{name:'Hangar West',x:713,z:-833},pay:72}
];
export const outerPins=[...airports.map(a=>a.desk),lot,lookout,trolley];

function edge(a) {
  return 1+.054*Math.sin(3*a+.6)+.064*Math.cos(5*a)+.042*Math.sin(8*a);
}
// Soft sand shelf under water. Beyond 40 metres the normal deep sea takes over.
export function outerHeight(x,z) {
  if(z>-610||z< -1030)return -12.9;
  if(x>540) {
    const u=(x-806)/194, v=(z+863)/111, a=Math.atan2(v,u);
    const d=((u**4+v**4)**.25)/(1+.028*Math.sin(5*a)+.018*Math.cos(8*a));
    if(d>1)return Math.max(-12.9,-.9-(d-1)*34);
    const cliffs=Math.max(0,-v-.51)*12*Math.max(0,1-u*u);
    return -.9+Math.min(1,(1-d)*7)*(3.4+cliffs);
  }
  if(x< -642) {
    const u=x+810,v=z+775;
    const d=Math.hypot(u,v)/(106*edge(Math.atan2(v,u)));
    if(d>1)return Math.max(-12.9,-.9-(d-1)*32);
    const ridge=Math.max(0,1-((u+7)/48)**2-((v+76)/26)**2);
    return -.9+Math.min(1,(1-d)*3.55)*(3.4+ridge*17);
  }
  return -12.9;
}
function outline(house) {
  return Array.from({length:64},(_,i)=>{
    const a=i*Math.PI/32, c=Math.cos(a),s=Math.sin(a);
    if(house)return [-810+106*edge(a)*c,-775+106*edge(a)*s];
    const d=(1+.028*Math.sin(5*a)+.018*Math.cos(8*a))/((c**4+s**4)**.25);
    return [806+194*c*d,-863+111*s*d];
  });
}
export const outerShores=[{stop:harbour,points:outline(false)},{stop:haven,points:outline(true)}];
export function islandPort(x,z) {
  if(z< -640){
    if(x< -665&&z> -908&&x> -944)return haven;
    if(x>585&&z< -733&&z> -1008&&x<1020)return harbour;
  }
  return south;
}
export function outerRunway(x,z){
  if(z> -787)return false;
  const a=x>0?harbour:haven;
  return Math.abs(x-a.x)<=a.halfWidth && Math.abs(z-a.runZ)<=(x>0?12:7);
}
export const bundles=[
  {x:-847,z:-746,name:'Treibholz',type:'wood'},
  {x:-775,z:-756,name:'Bohlen',type:'wood'},
  {x:-780,z:-778,name:'Kalkstein',type:'stone'},
  {x:-832,z:-727,name:'Granit',type:'stone'},
  {x:-795,z:-764,name:'Fensterglas',type:'glass'},
  {x:-760,z:-743,name:'Dachblech',type:'metal'}
];
export function reservedOuter(x,z) {
  if(z> -703)return false;
  if(x>0)return Math.abs(x-harbour.x)<154&&Math.abs(z-harbour.runZ)<18 ||
    Math.abs(x-harbour.x)<120&&Math.abs(z-harbour.z)<39;
  return Math.abs(x-lookout.x)<9&&Math.abs(z-lookout.z)<11 ||
    Math.abs(x-haven.x)<95&&Math.abs(z-haven.runZ)<13 ||
    Math.abs(x-haven.x)<58&&z> -790&&z< -721;
}

// Mesh dimensions and collision volumes share the same definitions.
function terminals(a) {
  const {desk:{x,z},y}=a;
  const w=a===harbour?27:a===south?17:6;
  const d=a===harbour?13:a===south?7:4;
  const h=a===harbour?6:4.25;
  const frame=[
    {role:'kiosk',x,z:z-2,y,w:3.6,h:1.06,d:1.16},
    {role:'back',x,z:z-d+.45,y,w:w-.3,h,d:.32},
    {role:'roof',x,z:z-d/2+.13,y:y+h,w:w+1.2,h:.64,d:d+1.9},
    {role:'pole',x:a.x+2.6,z:a.z+1.25,y,w:.32,h:3.54,d:.32},
    {role:'fuselage',x:a.x,z:a.apronZ,y,w:10.5,h:2.62,d:2.1},
    {role:'wing',x:a.x,z:a.apronZ,y:y+1.36,w:2.5,h:.32,d:13.6}
  ];
  for(const side of [-1,1]){
    frame.push({role:'column',x:x+side*(w/2-.42),z:z-.55,y,w:.36,d:.36,h});
    if(a!==haven)frame.push({role:'bench',x:x+side*w*.28,z:z-2.5,y,w:3.4,h:.84,d:.78});
  }
  if(a===harbour){
    for(const p of [trolley,...bags])frame.push({role:'belt',x:p.x,z:p.z-1.58,y,w:3.16,d:1.02,h:.66});
    frame.push({role:'tower',x:x-24,z:z-2,y,w:7.2,d:7.2,h:25});
    for(const side of [-1,1])frame.push({role:'hangar',x:a.x+side*93,z:a.z+5,y,w:32,d:26,h:11});
  }
  return frame;
}
for (const port of airports) port.frame=terminals(port);
const {x,y,z}=cabin;
export const plotSign={role:'sign',x:x-2.4,y,z:lot.z+1,w:1.68,h:1.56,d:.26};
export const walls=[
  {role:'wall',x,y,z:z+3.9,w:11,h:3.32,d:.2},
  ...[-1,1].flatMap(side=>[
    {role:'wall',x:x+5.4*side,y,z,w:.2,h:3.32,d:8},
    {role:'front',x:x+3.45*side,y,z:z-3.9,w:4.1,h:3.32,d:.2}
  ])
];
export const furniture=[
  {role:'bed',x:x-3.67,y,z:z+2.13,w:2.24,h:.75,d:2.85},
  {role:'paint',x:x+4.56,y,z:z-1.69,w:.96,h:1.14,d:2.95},
  {role:'chair',x:x+2.87,y,z:z+2.85,w:3.54,h:1.26,d:1.43}
];
const lots=[[plotSign],[plotSign],[plotSign],[plotSign,...walls],[plotSign,...walls,...furniture]];
const beacon=[{role:'beacon',x:lookout.x+2,z:lookout.z,y:18.4,w:.41,d:.41,h:3.86}];
export const ridgeFlag=beacon[0];
const empty=[];
export function nearbyFixtures(state,x,z,reach=18) {
  if(z> -325)return empty;
  if(Math.abs(x-lookout.x)<reach+3&&Math.abs(z-lookout.z)<reach+1)return beacon;
  if(Math.abs(x-cabin.x)<reach+6&&Math.abs(z-cabin.z)<reach+8)return lots[state?.islands?.stage]||lots[0];
  const a=z> -610?south:x>0?harbour:haven;
  return Math.abs(x-a.x)<reach+(a===harbour?111:34)&&Math.abs(z-a.z)<reach+23?a.frame:empty;
}
export function outerFits(state,x,z,r,clearance){
  if(z> -325)return true;
  const y=clearance+(z< -610?2.5:0);
  for(const p of nearbyFixtures(state,x,z,r+4)){
    if(p.role==='beacon'?clearance>p.h:y>p.y+p.h+.06||y+1.69<p.y)continue;
    if(Math.abs(x-p.x)<r+p.w/2&&Math.abs(z-p.z)<r+p.d/2)return false;
  }
  return true;
}
