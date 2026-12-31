// The street portal and the walkable scene share a single viaduct and stall
// layout. Keep Nela's counter on the historic quest axis for existing saves.
const ink=0x191b36, steel=0x364560, gold=0xffbb54, white=0xffefcf;
export const marketStalls=[
  {id:'dealer',name:'Nela',role:'Händlerin',x:0,z:2.9,w:3.55,trim:0xff99dc,cloth:0x8c418c,sign:'NELA',shelf:'Waffen',variant:5},
  {id:'market-brass',name:'Messing',role:'Munitionshändler',x:4,z:2.33,w:3.47,trim:0xffbc65,cloth:0xa44359,sign:'MUNITION',shelf:'Munition',variant:1},
  {id:'market-fog',name:'Nebel',role:'Hehlerin',x:-4,z:2.33,w:3.47,trim:0x68ffe6,cloth:0x227683,sign:'EXTRAS',shelf:'Extras',variant:10}
];
export function nearestStall(s){
  if(s.unit!=='night'||s.rating!=='brutal')return null;
  let closest=null,best=Infinity;
  for(const stall of marketStalls){
    const d=Math.hypot(s.x-stall.x,s.z-(stall.z-1.3));
    if(d<best && d<=(stall.id==='dealer'?3:2.5)){
      closest=stall;
      best=d;
    }
  }
  if(!closest||s.down?.[closest.id]?.until>s.time)return null;
  const seller=s.cast?.actors?.find(a=>a.id===closest.id);
  if(seller&&(seller.pose==='down'||seller.fleeUntil>s.time||seller.resistUntil>s.time))return null;
  return closest;
}
export function stallAction(s){
  const stall=nearestStall(s);
  if(!stall)return null;
  return {id:'supply',label:stall.id==='dealer'?'Schwarzmarkt':stall.shelf+' kaufen',
    detail:stall.name+' · '+(stall.id==='dealer'?'Waffen und Munition':stall.role),x:stall.x,z:stall.z-.43};
}

export function marketFixtures(item){
  for(const s of marketStalls){
    item('desk',s.x,s.z,s.w,1.1,1.01,s.cloth,s.id==='dealer'?'nightshop':s.id);
    item('shelf',s.x,s.z+1.77,s.w,.45,2.91,ink,'pegboard');
    for(const side of [-1,1])item('pillar',s.x+side*(s.w/2-.08),s.z+.51,.18,1.79,2.9,ink,'post');
  }
  for(const side of [-1,1]){
    item('pillar',side*6.64,2.61,.87,2.68,4.12,steel,'viaduct');
    item('box',side*6.73,-1.49,1.88,3.34,1.04,steel,'cargo');
    item('box',side*5.61,-4.64,2.38,1.23,.92,steel,'cargo');
  }
}

function marketArt(mesh,sign,x,z,detail,inside){
  const box=(a,y,b,w,h,d,c,q=.75)=>mesh.box(x+a,y,z+b,w,h,d,c,q);
  const floor=(a,y,b,w,d,c)=>mesh.floor(x+a,y,z+b,w,d,c);
  const front=(a,y,b,w,h,c,top=c)=>mesh.quad([x+a-w/2,y,z+b],[x+a+w/2,y,z+b],
    [x+a+w/2,y+h,z+b],[x+a-w/2,y+h,z+b],c,top);
  const lettering=(a,y,b,text,size,c)=>sign(mesh,x+a,y,z+b,text,size,c);
  const span=inside?66:24.1;
  // Twin flanged girders, broad concrete shoes and the alternating saffron
  // warning marks from Nela's call.
  for(const side of [-1,1]){
    const a=side*6.64;
    box(a,0,2.61,.87,3.77,2.68,steel);
    box(a,0,2.61,1.13,.48,2.84,ink);
    box(a,3.27,2.61,1.48,.46,2.97,ink);
    for(let j=0;j<5;j++)front(a,.62+j*.52,1.26,.58,.26,gold);
    box(a,2.94,1.224,.63,.202,.174,white);
  }
  box(0,3.85,2.69,span,.23,3.76,steel);
  floor(0,3.848,2.69,span,3.75,ink);
  for(const b of [.87,4.5]){
    box(0,3.44,b,span,.543,.24,0x41516f);
    for(const y of [3.416,3.961])box(0,y,b,span,.105,.43,ink);
    if(!detail)continue;
    for(let i=-11;i<=11;i++){
      if(inside)box(i*.988,3.51,b,.108,.458,.289,0x6d8292);
      else front(i*.988,3.51,b-.132,.108,.458,0x6d8292);
      front(i*.988,3.69,b-.146,.046,.046,white);
      const u=i*.988;
      mesh.quad([x+u+.05,3.518,z+b-.146],[x+u+.181,3.518,z+b-.146],
        [x+u+.919,3.96,z+b-.146],[x+u+.8,3.96,z+b-.146],0x2d344e,0x71839f);
    }
  }
  for(const b of [1.78,3.53])box(0,4.11,b,span,.121,.181,0x99a2ad);
  if(detail)for(let i=-17;i<=17;i++){
    if(inside)box(i*.661,4.064,2.69,.19,.069,2.329,ink);
    else floor(i*.661,4.101,2.69,.19,2.329,ink);
  }
  if(!inside){
    box(0,3.28,.608,6.367,.813,.26,ink);
    lettering(0,3.451,.464,'NACHTMARKT',.105,white);
    for(const side of [-1,1])front(side*2.676,3.436,.452,.193,.537,0xff72cb);
  }
  for(const s of marketStalls){
    const {x:a,z:b,w,trim,cloth}=s;
    box(a,0,b,w,.938,1.11,0x27223d);
    box(a,.93,b,w+.091,.082,1.183,0x744157);
    front(a,.27,b-.562,w-.22,.48,ink,cloth);
    for(const y of [.204,.788])front(a,y,b-.573,w-.13,.043,trim);
    box(a,0,b+1.77,w,2.65,.45,0x252a49);
    for(const side of [-1,1]){
      box(a+side*(w/2-.08),0,b+.51,.18,2.87,1.79,ink);
      front(a+side*(w/2-.08),1.13,b-.393,.067,1.534,trim);
    }
    if(!inside)box(a,2.843,b+.56,w+.09,.12,2.84,ink);
    for(let i=-6;i<=6;i++){
      const u=a+i*(w+.09)/13;
      if(inside)box(u,2.843,b+.56,(w+.09)/13,.12,2.84,i%2?cloth:ink);
      else if(detail&&i%2)floor(u,2.968,b+.56,(w+.09)/13,2.84,cloth);
      front(u,2.629,b-.872,(w+.09)/13,.331,i%2?cloth:trim);
    }
    box(a,2.456,b-.935,w*.762,.624,.13,ink);
    if(detail)lettering(a,2.563,b-1.013,s.sign,s.id==='dealer'?.088:.068,white);
    if(!inside&&detail){
      // Distant vendors hold their places across the street transition.
      const coat=s.id==='dealer'?0x642d71:s.cloth;
      box(a,1,b+1.11,.52,.49,.33,coat);
      box(a,1.487,b+1.08,.447,.393,.449,0xbc7454);
      box(a,1.841,b+1.08,.544,.16,.518,coat);
      for(const side of [-1,1]){
        front(a+side*.1,1.667,b+.848,.049,.08,ink);
        box(a+side*.291,1.057,b+1.002,.122,.361,.156,coat);
      }
    }
    if(!detail)continue;
    for(let k=0;k<5;k++){
      const width=(3-Math.abs(2-k))*.09;
      front(a,.309+k*.084,b-.587,width,.085,k===2?white:gold);
    }
    for(let level=0;level<3;level++){
      const y=1.096+level*.516;
      if(inside)box(a,y,b+1.43,w-.26,.038,.318,steel);
      front(a,y,b+1.262,w-.26,.027,trim);
      for(const side of [-1,1])for(let k=0;k<2;k++){
        const u=a+side*(.784+k*.401);
        if(inside)box(u,y+.04,b+1.391,.351,.29,.292,(k+level)%2?cloth:steel);
        else front(u,y+.04,b+1.245,.351,.29,(k+level)%2?cloth:steel);
        front(u,y+.131,b+1.238,.19,.057,white);
      }
    }
    for(const side of [-1,1]){
      const u=a+side*1.042;
      if(s.shelf==='Waffen'){
        box(u,1.01,b-.173,.943,.108,.549,ink);
        box(u,1.112,b-.164,.531,.154,.143,0x879aaf);
        box(u-.171,1.216,b-.164,.052,.127,.054,ink);
        box(u-.12,1.336,b-.164,.233,.071,.071,ink);
        front(u-.121,1.346,b-.204,.059,.041,0x6cfff7);
        box(u+.297,1.19,b-.164,.425,.063,.078,ink);
        box(u-.096,1.29,b-.164,.181,.057,.06,steel);
        front(u,1.034,b-.45,.445,.033,gold);
      }else if(s.shelf==='Munition'){
        box(u,1.011,b-.178,.827,.229,.512,0x38485a);
        for(let k=0;k<6;k++){
          const v=u-.319+.126*k;
          box(v,1.24,b-.247,.079,.178,.113,gold);
          box(v,1.418,b-.247,.057,.064,.094,0xff7844);
        }
        front(u,1.067,b-.437,.356,.061,white);
      }else{
        for(let k=-1;k<=1;k++){
          const v=u+k*.268;
          box(v,1.013,b-.159,.233,.266,.23,k?0x3a6c7f:0xb54e45);
          box(v,1.281,b-.159,.128,.09,.131,ink);
          front(v,1.083,b-.278,.218,.064,k?trim:gold);
        }
      }
    }
    const rug=inside?.004:.161;
    floor(a,rug,b-1.098,w-.213,.874,cloth);
    for(const d of [-1,1])floor(a,rug+.003,b-1.098+d*.371,w-.28,.048,trim);
  }
  if(!detail)return;
  // A string of colour-coded lamps follows the platform, above the aisle.
  for(let i=-7;i<=7;i++){
    const y=3.081+.211*Math.cos(1.5*i);
    if(inside){
      box(i,y,1.281,.038,3.89-y,.038,ink);
      box(i,y-.222,1.281,.159,.221,.17,i%3?gold:0xff90bb);
    }else{
      front(i,y,1.261,.038,3.89-y,ink);
      front(i,y-.222,1.196,.159,.221,i%3?gold:0xff90bb);
    }
    front(i,y-.161,1.19,.119,.119,white);
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const a=side*6.73,b=-2.591+i*1.104;
      box(a,0,b,1.88,.983,1.06,0x38405b);
      box(a,.949,b,1.923,.092,1.101,0x66506a);
      for(let j=0;j<3;j++){
        const u=a+side*(j-1)*.485;
        box(u,1.048,b,.416,.413,.574,j%2?0x427578:0xa04c42);
        front(u,1.198,b-.291,.219,.059,white);
      }
    }
    for(let i=0;i<2;i++){
      const a=side*(5+i*1.207);
      box(a,0,-4.64,1.178,.92,1.23,0x71434b);
      for(const f of [-1,1])box(a+f*.416,0,-4.64,.082,.986,1.262,ink);
    }
  }
  if(!inside){
    // The street pavement is higher than the separate walkable quay.
    floor(0,.146,-.535,16.45,12.37,0x413f57);
    floor(0,.149,1.34,15.18,7.12,0x29283f);
    for(const side of [-1,1]){
      floor(side*1.76,.152,-2.011,.074,7.71,gold);
      for(let i=0;i<7;i++)floor(side*1.61,.154,-4.96+i*.94,.191,.398,0xf2ba78);
      box(side*8.06,4.075,4.29,.164,2.75,.173,ink);
      box(side*8.06,6.67,2.88,.164,.187,3.125,steel);
      box(side*8.06,6.857,4.29,.177,.239,.175,0xff755d);
      for(const b of [-6.42,6.42]){
        box(side*5.156,1.13,b,6.491,.141,.12,steel);
        for(let i=0;i<4;i++)box(side*(1.963+2.086*i),0,b,.144,1.27,.141,steel);
      }
    }
    return;
  }
  // Open sides overlook the working docks. Distant warehouse lights and wet
  // reflections remain visible from the aisle even as the camera turns.
  floor(0,-.98,0,180,180,0x182946);
  // Twilight behind the dock roofs with distant tower aviation beacons.
  for(const side of [-1,1]){
    front(0,-1,side*61,124,30,0xff956b,0x353451);
    mesh.quad([x+side*61,-1,z-61],[x+side*61,-1,z+61],
      [x+side*61,29,z+61],[x+side*61,29,z-61],0xff956b,0x353451);
    for(let i=-12;i<=12;i++){
      const a=i*4.2,top=10.2+4.3*Math.sin(i*32.43);
      box(a,-1,side*44,3.93,top+1,4.2,0x4d496d);
      box(side*46,-1,a,3.93,top+1,4.2,0x4d496d);
      front(a,top-.67,side*41.83,3.73,.178,i%3?0xffc16e:0x87f5ee);
      for(let j=0;j<4;j++)front(a-.79+j*.45,top-2.44,side*41.81,.211,.528,0xecd998);
      if(i%2){
        box(a,top,side*44,.099,1.42,.117,steel);
        box(a,top+1.42,side*44,.23,.21,.21,0xff5954);
      }
    }
    for(const a of [-8.83,8.83]){
      box(a,0,side*3.2,.39,7.18,.364,ink);
      box(a,6.84,side*2.44,.23,.216,2.14,steel);
    }
  }
  // Leave clearance under the character contact shadows at .013.
  box(0,-.916,0,16.9,.91,13.474,0x50536a);
  for(let i=-7;i<=7;i++)for(let j=-5;j<=5;j++){
    const u=i*1.11,v=j*1.207;
    floor(u,0,v,1.104,1.2,(i+3*j)%3===0?0x383852:0x393b55);
  }
  for(const side of [-1,1]){
    floor(side*1.76,.005,-2.011,.063,7.71,gold);
    for(let i=0;i<7;i++)floor(side*1.61,.005,-4.96+i*.94,.191,.398,0xf2ba78);
    for(let i=-11;i<=11;i++){
      const u=i*3.31,h=5.1+3.7*Math.cos(i*11.4);
      box(u,-1,side*23.3,3.26,h+1,4.2,0x252e4b);
      box(side*31,-1,u,5.1,8.17+3.44*Math.sin(i*8.51),3.29,0x374267);
      const tone=i%3?0xffb55d:0x36dedf;
      for(let k=0;k<3;k++){
        const b=side*(21.11-k*.047);
        front(u,h*(.3+.221*k),b,1.912,.192,tone);
        floor(u,-.972,side*(10.2+k*.884),.831-.16*k,.633,i%3?0x824751:0x225475);
      }
    }
    for(let i=0;i<5;i++)box(side*8.17,0,i*2.997-6,.119,1.36,.12,steel);
    box(side*8.17,1.26,0,.139,.128,12.34,steel);
    box(side*8.17,.422,0,.113,.093,12.34,steel);
    for(const b of [-6.42,6.42]){
      box(side*5.156,1.13,b,6.491,.141,.12,steel);
      for(let i=0;i<4;i++)box(side*(1.963+2.086*i),0,b,.144,1.27,.141,steel);
    }
  }
  box(0,1.13,6.42,4.03,.141,.12,steel);
  for(let i=-3;i<=3;i++)floor(i*.412,.005,-5.821,.218,.624,0xddaa67);
}

export function drawMarket(g,sign,b,detail){
  marketArt(g,sign,b.x,b.z,detail,false);
}

export function openMarket(pc,app,root,Geometry,material,sign){
  const mesh=new Geometry();
  marketArt(mesh,sign,0,0,true,true);
  const node=mesh.render(pc,app,root,'Under the railway',material);
  const cars=new Geometry();
  for(let i=-2;i<=2;i++){
    const x=5.07*i;
    cars.box(x,.239,0,4.917,1.958,2.411,0x27637e);
    cars.box(x,2.138,0,4.922,.188,2.46,white);
    cars.box(x,.625,0,4.934,.176,2.465,0xe95262);
    for(let k=-2;k<=2;k++)cars.box(x+k*.934,1.031,0,.778,.79,2.43,k%2?0xffd78d:0xb6e9f7);
    for(const side of [-1,1])cars.box(x+side*1.619,0,0,.44,.323,2.18,ink);
  }
  const train=cars.render(pc,app,node,'Night line',material);
  let entered;
  return {node,update:s=>{
    entered??=s.time;
    const x=((s.time-entered+5.9)%15)*6-45;
    train.enabled=Math.abs(x)<42;
    train.setLocalPosition(x,4.228,2.69);
  }};
}
