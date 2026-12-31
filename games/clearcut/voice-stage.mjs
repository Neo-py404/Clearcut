// Original pixel portraits. The jacket, headset and replacement eye pick up
// the same colours as the people on the street. No images are downloaded.
const outfits={
  mina:[0,'251d34','2675a3','ff4e55','cap'],
  vera:[1,'625371','33395b','ffbf65','bun'],
  unit:[1,'182137','275974','4ff5dc','relay'],
  mara:[0,'9b4d41','9267ad','ffdd91','bun'],
  juri:[2,'5c342f','374d72','ffa55b','specs'],
  kira:[1,'452c53','226b72','64fbd0','bob'],
  nela:[2,'261d38','663674','ffc357','hood'],
  tobi:[3,'241c29','396490','83deff','curly'],
  sofia:[1,'412039','db4941','ffe8c8','baker'],
  mabel:[0,'c66738','3b8d94','ffbd6a','chef'],
  desk:[3,'211738','304570','88faff','phones'],
  rosi:[2,'c7a9c0','728bb0','ed93b5','bun'],
  police:[1,'49283b','343d6a','ffcd57','police'],
  kenan:[3,'1e2034','727e9d','f2b35d','beard'],
  nico:[2,'252039','248aa5','ffd74e','bike'],
  host:[3,'31203f','75427f','ff86b3','phones'],
  teacher:[0,'64334d','445577','b2edcb','teacher'],
  town1:[1,'3b203e','b74863','ffb365','curly'],
  town2:[2,'252439','7b659d','ffcd73','bob'],
  town3:[0,'a25233','316886','52e3c1','band'],
  town4:[1,'5e5869','72536b','f6bc88','beard'],
  guard:[2,'292138','394a70','e0ad58','police'],
  rescue:[3,'241c2e','26868d','ff7061','rescue']
};
const tones=[['ffcf9d','e19371','b86555'],['f6af7d','ce7059','ad524a'],
  ['c77b56','aa5442','773f3c'],['975642','743a37','572d35']];
const skyline=[['394585','db7a85','ffbc77'],['255771','4fadb1','f7c982'],
  ['38366e','884b88','ff8785'],['304378','597cb0','89d9e0']];

export function portrait(canvas,index,role='vera'){
  const [skin,hair,coat,accent,style]=outfits[role];
  const [light,shade,deep]=tones[skin];
  const wide=canvas.width===112,g=canvas.getContext('2d',{willReadFrequently:wide});
  const x=wide?56:24,y=wide?13:1;
  const ink='17152f',paper='fff1d5',steel='496486',night='24203e';
  const box=(u,v,w,h,c)=>{g.fillStyle='#'+c;g.fillRect(u,v,w,h);};
  const c=skyline[role==='unit'?1:index%4];
  if(wide){
    const sky=g.createLinearGradient(0,0,0,49);
    for(let i=0;i<3;i++)sky.addColorStop(i/2,'#'+c[i]);
    g.fillStyle=sky;g.fillRect(0,0,112,64);
    for(let k=0;k<3;k++){
      box(76-k*2,13+k*2,14+k*4,22-k*4,'ffe9aa');
    }
    for(let i=0;i<9;i++)box((i*61)%99,(i*41)%27,1+(i%3)*4,1,i%2?c[1]:paper);
    for(let i=0;i<17;i++){
      const u=i*7,h=10+(i*13+index*3)%24;
      box(u,52-h,7,h,i%2?'454873':'373863');
      if(i%3===1)box(u+2,46-h,1,6,'373863');
      for(let j=0;j<h-3;j+=4)box(u+(j%3)+1,54-h+j,2,1,j%3?c[2]:c[1]);
    }
    box(0,51,112,13,'222448');
    for(let i=0;i<18;i++)box((7+i*13)%111,52+i%10,2+i%4,1,i%3?'414273':c[1]);
    box(0,46,112,2,ink);
    for(let i=0;i<6;i++)box(2+21*i,45,3,20,ink);
  }else box(0,0,48,48,c[0]);
  g.save();g.translate(x,y);
  const both=(u,v,w,h,col)=>{box(u,v,w,h,col);box(-u-w,v,w,h,col);};
  const voluminous=['bob','bun','curly','hood','teacher','phones'].includes(style);
  if(style==='bun') {box(-8,0,15,11,ink);box(-6,1,11,7,hair);box(-7,6,14,2,accent);}
  if(voluminous){
    box(-17,13,34,25,ink);box(-15,11,30,26,hair);
    both(13,21,2,14,hair);
  }
  // Coat silhouette, collar, neck and angled shoulders.
  box(-19,40,38,15,ink);box(-23,44,46,12,ink);box(-25,48,50,10,ink);
  box(-13,37,26,10,ink);box(-17,42,34,11,coat);box(-21,46,42,7,coat);
  both(11,41,5,2,accent);box(-7,32,14,11,ink);box(-5,31,10,10,deep);
  box(-5,38,10,4,shade);box(-4,41,8,4,paper);box(-2,45,4,7,night);
  both(5,38,4,7,coat);both(6,43,2,4,accent);both(4,46,2,3,accent);
  if(style==='rescue'){box(-15,44,3,7,paper);box(-17,46,7,3,paper);}
  if(style==='relay'){box(-14,43,6,6,ink);box(8,43,6,6,ink);box(-13,44,4,4,'ff9861');box(9,44,4,4,accent);}
  box(-11,8,22,28,ink);box(-14,11,28,21,ink);box(-9,33,18,5,ink);
  box(-12,12,24,19,shade);box(-10,29,20,5,shade);box(-8,32,16,4,shade);
  box(-11,13,20,17,light);box(-9,28,16,5,light);box(-7,31,13,3,light);
  both(13,21,3,7,ink);both(12,22,3,4,shade);both(12,24,2,2,deep);
  box(-1,24,2,3,shade);box(-1,26,3,1,deep);box(7,26,3,1,shade);
  box(-11,6,22,7,ink);box(-14,10,28,6,ink);box(-10,7,19,8,hair);
  box(-13,11,25,4,hair);both(10,12,3,8,hair);
  box(-10,14,5,3,hair);box(-6,14,3,2,hair);box(-7,9,8,1,'aa7270');
  if(voluminous){
    both(12,12,3,8,hair);box(-11,12,3,8,hair);box(-15,11,2,5,accent);
    both(12,27,2,3,accent);
    if(style==='bob')both(10,30,5,5,hair);
    if(style==='curly'||role==='host')for(let i=-2;i<=2;i++){
      const j=4+Math.abs(i)*2;
      box(i*6-4,j,8,9,ink);box(i*6-3,j+1,6,8,hair);box(i*6-2,j+1,3,1,'814e59');
    }
  }
  if(style==='beard'){box(-9,31,18,4,hair);box(-7,33,14,4,hair);both(8,26,3,7,hair);both(3,28,5,2,hair);}
  if(style==='hood'){both(14,16,4,22,coat);box(-11,5,22,3,coat);both(11,8,4,8,coat);box(-4,8,7,2,accent);}
  if(style==='band')box(-13,12,26,3,accent);
  if(['chef','baker','cap','bike','police','rescue'].includes(style)){
    const cook=['chef','baker'].includes(style),color=cook||style==='rescue'?paper:style==='cap'?accent:coat;
    box(-13,5,26,9,ink);box(-9,3,18,3,ink);box(-11,6,22,7,color);box(-8,4,16,6,color);
    box(-14,11,28,4,ink);box(-13,12,26,2,cook||style==='rescue'?accent:night);
    if(cook){box(-15,4,30,5,ink);box(-14,5,28,5,paper);box(-9,2,18,7,paper);box(-4,0,8,2,paper);}
    else{box(-2,6,5,5,style==='police'?accent:paper);box(-1,7,3,3,style==='rescue'?accent:coat);}
    if(style==='cap'){box(-16,12,16,2,accent);box(-17,14,21,2,ink);box(-9,6,4,2,'ff9570');}
  }
  both(3,18,6,2,hair);both(3,21,6,4,paper);both(4,20,3,5,ink);
  both(5,21,1,1,paper);both(8,21,1,2,ink);
  if(['specs','teacher'].includes(style)){
    both(2,19,9,1,night);both(2,19,1,6,night);both(10,20,1,5,night);both(3,25,7,1,night);
    box(-2,21,4,1,night);
  }
  if(style==='phones'||role==='police'){
    both(14,18,3,10,ink);both(15,20,2,6,accent);box(-15,27,2,4,ink);box(-13,30,8,2,ink);
  }
  if(style==='relay'){
    box(3,11,11,16,ink);box(5,12,9,14,steel);box(2,17,13,7,ink);
    box(4,19,9,3,accent);box(5,19,2,2,paper);
    box(15,6,2,16,ink);box(14,5,4,3,accent);box(13,17,4,8,'ffbc5c');
    box(7,14,6,1,'ffbc5c');box(6,24,1,2,ink);box(9,24,1,2,ink);
    box(4,27,7,3,steel);box(8,29,2,4,ink);
  }
  if(role==='mara'||role==='mina')box(8,27,1,1,deep);
  box(-3,29,6,1,ink);box(2,28,2,1,ink);
  g.restore();
  // Retain the still so only the mouth, eye blink and meter need redrawing.
  if(!wide)return;
  const still=g.getImageData(0,0,112,64);
  return (level,t)=>{
    g.putImageData(still,0,0);
    if(t%3800>3660){
      box(x-9,y+20,6,5,light);box(x-9,y+22,6,1,ink);
      if(style!=='relay'){box(x+3,y+20,6,5,light);box(x+3,y+22,6,1,ink);}
    }
    if(level>.08){
      const v=1+Math.round(level*3);
      box(x-3,y+29,6,v,ink);
      if(v>2){box(x-2,y+29,4,1,paper);box(x-2,y+28+v,4,1,style==='relay'?accent:'c35865');}
    }
  };
}
