// The road and the illuminated cables share one grade over the shipping
// lane. This module has no map imports: terrain, pathfinding and art use it.
export const harborBridge={id:'harbor-bridge',x:-375,z:0,name:'Inverbrücke · Westkai – Lichtbrück',
  kind:'lookout',alias:'A7 Autobrücke Hafenbrücke Brücke zur Stadt Verbindung über das Meer'};
export const bridgeDeck=(x,z)=>x>=-480&&x<=-270&&Math.abs(z)<=6.15;
export const bridgeChannel=(x,z)=>x>=-411&&x<=-339&&Math.abs(z)<9;
export const deckY=x=>6.2*Math.sin(Math.PI*(x+480)/210)**2;
export function hitsGuardrail(x,z,r,y){
  return x>=-480-r&&x<=-270+r&&Math.abs(Math.abs(z)-6.02)<r+.18&&y<1.63;
}

const letters={
  A:[2,5,7,5,5],C:[7,4,4,4,7],H:[5,5,7,5,5],I:[7,2,2,2,7],
  K:[5,5,6,5,5],L:[4,4,4,4,7],T:[7,2,2,2,2]
};
function board(g,lit,x,y,side,label){
  const unit=.19,z=-side*2.46;
  g.box(x,y,z,.22,1.76,5.3,0x112a40);
  g.box(x+side*.128,y+.08,z,.046,1.6,5.12,0x15756f);
  let u=-.56-(label.length*4-1)*unit/2;
  for(const glyph of label){
    letters[glyph].forEach((row,i)=>{
      for(let j=0;j<3;j++)if(row&(4>>j)){
        const p=z-side*(u+(j+.5)*unit);
        const top=y+1.35-i*unit;
        lit.quad([x+side*.16,top,p],[x+side*.16,top,p-side*unit],[x+side*.16,top-unit,p-side*unit],[x+side*.16,top-unit,p],0xdfffd9);
      }
    });
    u+=4*unit;
  }
  for(let i=-2;i<=2;i++){
    lit.box(x+side*.165,y+1.18-.16*Math.abs(i),z-side*(1.67+i*.15),.03,.16,.18,0xffdb79);
  }
  lit.box(x+side*.165,y+.39,z-side*1.67,.031,.8,.16,0xffdb79);
}

// Two fixed meshes for the entire crossing. Cable fan, piers, studs, rails,
// gates and the lettering do not add a draw call per lamp or per span.
export function drawHarborSpan(g,lit){
  const stripe=(a,b,z,w,h,paint,to=g)=>{
    const y=deckY(a)+h,t=deckY(b)+h;
    to.quad([a,y,z],[b,t,z],[b,t,z+w],[a,y,z+w],paint);
  };
  const wall=(a,b,z,h,d,lo,hi=lo,to=g)=>{
    const y=deckY(a)+h,t=deckY(b)+h;
    to.quad([a,y,z],[b,t,z],[b,t+d,z],[a,y+d,z],lo,hi);
  };
  const ink=0x263553,metal=0x506079,light=0xe8dab5,red=0xc24839;
  for(let i=0;i<70;i++){
    const a=-480+3*i,b=a+3;
    stripe(a,b,-6.2,12.4,.044,i%9===5?0x474655:0x403f50);
    stripe(a,b,-6.17,12.34,-.65,ink);
    if(i%2===0)stripe(a,b,-.083,.166,.072,0xffca73);
    if(i%9===4)stripe(a,a+.13,-5.9,11.8,.065,0x272c40);
    for(const side of [-1,1]){
      stripe(a,b,side*4.53-.068,.136,.07,light);
      stripe(a,b,side*5.25-.51,1.02,.116,0x95959c);
      wall(a,b,side*4.74,.042,.072,metal);
      wall(a,b,side*6.16,-.65,1.09,ink,metal);
      wall(a,b,side*5.82,.05,.39,metal,0x9fa2aa);
      stripe(a,b,side*5.99-.17,.34,.44,0xb3b4ae);
      wall(a,b,side*5.97,1.03,.12,red,0xfb986f);
      stripe(a,b,side*5.97-.072,.144,1.15,0xfa9e67);
      g.box(a,deckY(a)+.43,side*5.97,.11,.62,.11,metal);
      if(i%2===0)lit.box(a,deckY(a)+.65,side*5.889,.24,.12,.08,side<0?0x80ead4:0xffb66c);
    }
    if(i%7===3){
      const s=i%2?1:-1,y=deckY(a);
      g.box(a,y+.19,s*5.96,.13,5.61,.13,ink);
      g.box(a,y+5.74,s*5.19,.22,.14,1.72,metal);
      lit.box(a,y+5.62,s*4.84,.26,.12,1.01,0xffe5a4);
    }
  }
  for(const d of [-1,1]){
    const x=-375+45*d,base=deckY(x);
    for(const s of [-1,1]){
      const z=6.32*s;
      g.box(x,-15,z,4.2,base+15,3.78,metal,.52);
      g.box(x,base-.69,z,1.73,22.9,1.23,red,.61);
      g.box(x,base+19.7,z,1.79,1.1,1.33,light);
      lit.box(x,base+22.3,z,.64,.31,.66,0xff5e41);
      for(let j=1;j<=6;j++)for(const k of [-1,1]){
        const end=x+k*(6+j*6.23),top=base+11.7+j*1.34,bottom=deckY(end)+1.17;
        g.quad([x,top,z],[end,bottom,z],[end,bottom+.24,z],[x,top+.24,z],0xe39165,light);
        g.quad([x,top,z],[end,bottom,z],[end,bottom,z-.12*s],[x,top,z-.12*s],light);
      }
    }
    for(const h of [9.6,17.6]){
      g.box(x,base+h,0,1.53,1.22,12.5,red,.61);
      lit.box(x,base+h-.13,0,.32,.095,9.4,0xffc07c);
    }
    board(g,lit,x+.9*d,base+7.86,d,d>0?'LICHT':'KAI');
  }
}
