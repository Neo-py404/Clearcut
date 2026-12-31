// Westkai title screen. One unit is one pixel. No image sources or smoothing.
// Shapes are rasterised to integer spans even for diagonals and round edges.
export const W=384,H=288;
export const int=Math.floor;
export const mod=(n,m)=>((n%m)+m)%m;
export const wave=(t,s=1,phase=0)=>Math.sin(Math.PI*2*t/s+phase);
export function random(seed){
  let n=seed;
  return size=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return int(n/4294967296*size);};
}
export function tint(a,b,t){
  const c=[1,3,5].map(i=>{
    const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16);
    return Math.round(x+(y-x)*Math.min(1,Math.max(0,t))).toString(16).padStart(2,'0');
  });
  return '#'+c.join('');
}
const letters={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
  E:'1f10101e10101f',F:'1f10101e101010',G:'0e11101711110e',H:'1111111f111111',
  I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',
  Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f','0':'0e11131519110e','1':'040c040404040e',
  '2':'0e11010204081f','3':'0e11010601110e','4':'02060a121f0202','5':'1f101e0101110e',
  '6':'0608101e11110e','7':'1f010102040808','8':'0e11110e11110e','9':'0e11110f01020c'
};
export function board(width=W,height=H,image=document.createElement('canvas')){
  image.width=width;
  image.height=height;
  const c=image.getContext('2d');
  c.imageSmoothingEnabled=false;
  let color;
  function rect(ink,x,y,w=1,h=1){
    if(ink!==color)c.fillStyle=color=ink;
    c.fillRect(int(x),int(y),int(w),int(h));
  }
  function line(ink,...pts){
    let x=int(pts[0]),y=int(pts[1]);
    for(let i=2;i<pts.length;i+=2){
      const a=int(pts[i]),b=int(pts[i+1]),dx=Math.abs(a-x),dy=-Math.abs(b-y);
      const sx=x<a?1:-1,sy=y<b?1:-1;
      let err=dx+dy;
      while(true){
        rect(ink,x,y);
        if(x===a&&y===b)break;
        const e=err*2;
        if(e>=dy){err+=dy;x+=sx;}
        if(e<=dx){err+=dx;y+=sy;}
      }
    }
  }
  function poly(ink,...pts){
    let lo=height,hi=-1;
    for(let i=1;i<pts.length;i+=2){lo=Math.min(lo,int(pts[i]));hi=Math.max(hi,int(pts[i]));}
    for(let y=lo;y<hi;y++){
      const xs=[];
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const a=pts[i+1],b=pts[j+1];
        if((a>y)===(b>y))continue;
        xs.push(Math.round(pts[i]+(pts[j]-pts[i])*(y-a)/(b-a)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i+=2)rect(ink,xs[i-1],y,xs[i]-xs[i-1]);
    }
  }
  function disk(ink,x,y,r,h=r){
    for(let i=-h;i<=h;i++){
      const span=Math.round(r*Math.sqrt(1-(i/(h+.35))**2));
      rect(ink,x-span,y+i,span*2+1);
    }
  }
  function stamp(layer,x=0,y=0,flip=false){
    if(flip){c.save();c.translate(int(x)+layer.image.width,int(y));c.scale(-1,1);c.drawImage(layer.image,0,0);c.restore();}
    else c.drawImage(layer.image,int(x),int(y));
  }
  function sprite(x,y,palette,...rows){
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(palette[row[i]])rect(palette[row[i]],x+i,y+j);
    });
  }
  function text(label,x,y,ink,size=1,space=1){
    for(const char of label){
      const glyph=letters[char];
      if(glyph)for(let j=0;j<7;j++){
        const row=parseInt(glyph.slice(j*2,j*2+2),16);
        for(let i=0;i<5;i++)if(row&(16>>i))rect(ink,x+i*size,y+j*size,size,size);
      }
      x+=size*5+space;
    }
  }
  // Limited colour ramps with a small ordered transition between bands.
  function ramp(y1,y2,a,b,levels=10){
    for(let y=y1;y<y2;y++){
      const tone=levels*(y-y1)/(y2-y1),i=int(tone);
      rect(tint(a,b,Math.round(tone)/levels),0,y,width);
      const side=part=>part<.5?i+1:i;
      const ratio=Math.abs(tone-i-.5);
      if(ratio<.25){
        const ink=tint(a,b,side(tone-i)/levels);
        for(let x=(y%2)*2;x<width;x+=ratio<.11?4:8)rect(ink,x,y,ratio<.06?2:1);
      }
    }
  }
  function glow(x,y,r,ink,alpha=.2,h=r){
    const levels=5;
    c.save();
    for(let i=levels;i>0;i--){
      c.globalAlpha=alpha/levels;
      disk(ink,x,y,Math.round(r*i/levels),Math.round(h*i/levels));
    }
    c.restore();
    color=null;
  }
  function slice(b,x,y,w,h,dx,dy){
    c.drawImage(b.image,int(x),int(y),w,h,int(dx),int(dy),w,h);
  }
  return {image,rect,line,poly,disk,stamp,sprite,text,ramp,glow,slice,
    clear(){c.clearRect(0,0,width,height);},
    wash(alpha,draw){c.save();c.globalAlpha=alpha;draw();c.restore();color=null;}
  };
}
