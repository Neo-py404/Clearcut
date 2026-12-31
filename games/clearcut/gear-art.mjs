// Original pixel art drawn on a 32x28 grid; sharp at any tablet scale.
export function gearArt(id) {
  const c=document.createElement('canvas');
  c.width=32;c.height=28;c.className='gear-art';c.dataset.item=id;
  c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d'), ink='#171931',steel='#788eae',ice='#c5e4ed',snow='#fff7d6',pink='#f05b68',
    orange='#f38a40',gold='#ffcd69',blue='#2396c1',mint='#52ebbe',green='#379272',wood='#b66035';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const frame=(x,y,w,h,color)=>{rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,color);};
  g.fillStyle='#10152c66';g.beginPath();g.ellipse(16,24,11,2,0,0,7);g.fill();
  if(id==='mg'){
    frame(1,11,7,6,wood);frame(7,9,14,7,steel);
    frame(21,11,9,3,steel);frame(27,10,3,5,ink);
    rect(8,10,12,2,ice);rect(21,12,5,1,snow);
    frame(10,17,3,4,wood);frame(15,16,8,6,green);
    frame(11,6,7,2,steel);rect(18,10,3,3,gold);
    for(let i=0;i<4;i++){rect(14+i*2,14,1,4,gold);rect(15+i*2,15,1,3,ink);}
    rect(26,9,1,2,orange);
  }else if(['pistol','sniper','compact'].includes(id)){
    const pistol=id==='pistol', sniper=id==='sniper';
    frame(9,15,6,4,ink);rect(10,15,3,2,steel);
    for(let i=0;i<4;i++){frame(7-i,13+2*i,5,3,wood);rect(7-i,13+2*i,1,3,orange);}
    if(!pistol){
      frame(1,11,5,6,wood);frame(17,11,13,2,steel);frame(14,14,3,6,sniper?green:orange);
      if(sniper){frame(10,6,9,3,steel);frame(17,5,3,5,ink);rect(19,6,1,3,mint);}
    }
    frame(6,10,pistol?19:15,5,sniper?green:steel);
    rect(6,10,pistol?18:15,1,ice);rect(7,13,12,2,ink);
    for(let i=0;i<3;i++)rect(8+i*2,11,1,2,ink);
    if(!sniper)frame(pistol?22:18,8,2,1,orange);
  }else if(id==='take'){
    frame(10,4,12,6,'#174449');rect(12,6,8,4,ink);
    frame(2,12,28,8,'#22464f');frame(4,9,24,13,'#226359');
    rect(4,9,24,3,'#489e85');rect(6,10,20,1,gold);
    for(const x of [8,22]){rect(x,8,2,15,ink);rect(x,14,2,2,gold);}
    rect(12,14,8,4,snow);for(const x of [13,15,18])rect(x,15,1,2,ink);
  }else if(id==='bag'){
    frame(11,3,10,5,orange);rect(13,5,6,3,ink);
    frame(5,12,22,9,green);frame(7,7,18,16,'#137782');
    rect(7,7,18,3,mint);rect(8,10,16,2,'#33b4ad');
    frame(9,14,14,7,orange);rect(10,14,12,2,gold);
    frame(14,15,4,3,snow);rect(10,8,2,5,wood);rect(20,8,2,5,wood);
  }else if(id==='book'){
    frame(5,6,21,17,wood);frame(6,17,20,5,snow);
    frame(6,4,20,14,blue);rect(8,4,2,14,mint);rect(14,8,9,2,gold);
    rect(14,11,6,1,snow);rect(20,19,3,6,pink);
  }else if(id==='photo'){
    frame(7,5,22,16,blue);frame(3,9,21,16,snow);rect(5,10,17,11,blue);
    rect(15,11,4,4,gold);
    for(let i=0;i<6;i++)rect(5,20-i,17-2*i,1,green);
    rect(14,18,8,3,mint);
  }else if(id==='meal'||id==='pizza'){
    if(id==='pizza'){
      for(let y=0;y<17;y++){const w=Math.floor((17-y)*.58);rect(16-w,6+y,2*w+1,1,gold);}
      frame(6,5,21,3,orange);for(const pt of [[10,10],[18,11],[15,15]])rect(...pt,3,3,pink);
    }else{
      for(let row=0;row<12;row++){
        const x=11-Math.floor(row*.6),width=7+row;
        rect(x-1,9+row,width+2,5,ink);
        rect(x,11+row,width,3,wood);
        rect(x,10+row,width,2,green);
        rect(x,9+row,width,2,gold);
      }
      for(let row=0;row<12;row++){
        const x=11-Math.floor(row*.6),width=7+row;
        rect(x,6+row,width,3,gold);
        rect(x+2,6+row,width-4,2,snow);
      }
      rect(11,10,2,1,orange);rect(18,13,2,1,orange);rect(10,15,2,1,orange);
    }
  }else if(id==='water'){
    frame(10,8,12,15,blue);frame(12,5,8,4,ice);frame(12,3,8,2,blue);
    rect(10,13,12,6,snow);rect(15,14,2,4,blue);rect(14,16,4,2,blue);rect(11,9,2,4,ice);rect(12,20,7,1,mint);
  }else if(id==='tnt'){
    frame(5,5,22,18,'#ad3844');rect(6,6,16,3,pink);rect(23,6,3,16,wood);
    rect(5,10,22,9,snow);
    for(const x of [7,20]){rect(x,12,5,1,ink);rect(x+2,13,1,4,ink);}
    rect(14,12,1,5,ink);rect(17,12,1,5,ink);rect(15,13,1,2,ink);rect(16,14,1,2,ink);
  }else if(['pulse','flare','grenade'].includes(id)){
    const paint=id==='pulse'?blue:id==='flare'?orange:green;
    frame(12,4,10,2,steel);frame(20,5,2,9,ice);frame(12,6,7,3,steel);
    frame(10,9,11,13,paint);rect(9,12,13,8,paint);
    rect(12,9,2,11,id==='flare'?gold:mint);
    for(let i=0;i<3;i++)rect(9,12+i*3,13,1,ink);
    if(id==='pulse')rect(12,13,7,4,snow);
  }else if(id==='file'||id==='work'){
    for(let i=0;i<16;i++)frame(7+i,19-i,3,3,i<6?orange:steel);
    for(let i=0;i<9;i++)rect(14+i,12-i,1,1,ice);
    if(id==='work'){frame(20,4,6,5,ice);rect(23,4,3,3,ink);}
  }else if(id==='kit'){
    frame(12,5,8,5,steel);frame(5,8,22,14,pink);rect(6,9,20,2,'#ff9288');
    rect(14,11,4,10,snow);rect(11,14,10,4,snow);
  }else if(['ammo','fogRounds','pulseRounds'].includes(id)){
    for(let i=0;i<4;i++){frame(7+i*5,10,3,12,gold);rect(8+i*5,7,1,4,orange);rect(7+i*5,9,3,3,orange);rect(7+i*5,18,3,2,wood);}
    if(id!=='ammo'){
      const paint=id==='fogRounds'?ice:mint;
      rect(5,14,23,6,ink);rect(6,15,21,4,id==='fogRounds'?steel:blue);
      for(let i=0;i<3;i++)rect(8+i*7,16,4,2,paint);
      if(id==='fogRounds'){rect(6,5,9,2,snow);rect(13,3,12,2,ice);}
      else for(let i=0;i<5;i++)rect(17-i,4+i*2,4,2,mint);
    }
  }else if(id==='phone'){
    frame(9,2,14,23,steel);rect(10,3,12,21,ink);rect(11,5,10,15,blue);
    for(let i=0;i<6;i++)rect(12+i%2*5,7+Math.floor(i/2)*4,3,3,[mint,pink,orange,snow,pink,gold][i]);rect(14,22,4,1,ice);
  }else if(id==='radio'){
    frame(7,4,18,5,steel);rect(8,6,16,3,ink);rect(9,8,14,3,'#252947');
    for(const x of [6,23]){frame(x,7,3,10,steel);frame(x-1,14,5,9,orange);rect(x-1,15,2,6,gold);}
  }else if(id==='car-key'){
    frame(6,4,11,9,steel);rect(8,6,5,2,ink);rect(8,9,5,2,mint);
    frame(9,12,5,11,ice);rect(9,14,1,8,steel);
    frame(13,20,4,2,steel);frame(13,16,3,2,ice);
    frame(20,12,6,10,ink);rect(21,13,4,4,green);rect(22,14,2,1,mint);rect(21,19,4,2,steel);
    rect(17,8,2,2,gold);rect(19,9,2,2,steel);rect(21,10,2,2,ice);
  }else if(id==='cash'){
    frame(4,9,24,13,green);rect(5,16,22,3,mint);frame(5,6,23,12,mint);rect(7,8,19,8,green);
    rect(13,6,6,15,gold);rect(14,7,4,9,snow);
  }else if(id==='camera'){
    frame(10,5,8,5,steel);frame(4,9,24,12,steel);rect(5,11,22,9,ink);frame(12,10,9,9,blue);rect(14,12,5,5,ink);rect(15,12,2,2,ice);rect(23,10,3,2,gold);
  }else if(id==='heart'){
    for(let i=0;i<10;i++)rect(6+i,13+i,20-2*i,1,pink);
    rect(6,8,20,5,pink);rect(8,6,6,2,pink);rect(18,6,6,2,pink);rect(9,8,4,2,snow);
  }else if(id==='medal'){
    for(let i=0;i<7;i++){rect(6+i,4+i,5,3,pink);rect(20-i,4+i,5,3,blue);}
    frame(11,12,10,11,gold);rect(9,14,14,7,gold);rect(12,14,8,7,orange);
    rect(15,15,2,5,snow);rect(14,16,1,1,snow);rect(14,20,4,1,snow);
  }else if(id==='none'){
    frame(10,12,12,8,orange);for(let i=0;i<4;i++)frame(10+i*3,6+i%2,2,9,gold);frame(6,11,3,5,gold);
  }else {
    frame(6,7,20,16,wood);rect(6,8,20,5,orange);rect(14,7,4,16,gold);rect(19,16,5,4,snow);
  }
  return c;
}

export function itemRow(row,id){
  row.classList.add('gear-row');
  row.prepend(gearArt(id));
  return row;
}
