// One wall-mounted vault per branch. All pieces join the existing room
// geometry batch. Only opening and collecting swap its cached room variant.
const ink=0x182135,steel=0x425265,cream=0xffe8ba;
function wheel(g,x,y,z,r,t,color){
  for(let i=0;i<16;i++){
    const point=(j,n)=>[x+Math.sin(j*Math.PI/8)*n,y+Math.cos(j*Math.PI/8)*n,z];
    g.quad(point(i,r),point(i+1,r),point(i+1,r-t),point(i,r-t),color);
  }
}
function safe(g,room,sign){
  const {signal,trim}=room.branch;
  const x=-3.4,z=room.d/2-.44,active=room.branchPhase===2;
  g.box(x,0,z,2.87,2.98,.51,steel);
  g.box(x,.07,z-.25,2.64,2.8,.11,ink);
  g.box(x,3,z,2.87,.46,.55,ink);
  sign(g,x,3.065,z-.294,'TRESOR',.063,active?signal:cream);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)g.box(x+s*1.201,.41+j*.827,z-.373,.16,.31,.19,trim);
    g.box(x+s*1.354,.17,z-.326,.065,2.53,.06,active?signal:trim);
  }
  if(room.branchPhase>=2){
    const platform=active?signal:steel;
    for(let j=0;j<4;j++)g.box(x,.23+j*.537,z-.34,2-j*.27,.069,.08,steel);
    g.box(x,.53,z-.48,1.74,.37,.47,steel);
    g.box(x,.75,z-.737,1.62,.057,.048,platform);
    if(active){
      for(const s of [-1,1])g.box(x+s*.204,1.54,z-.48,.091,.22,.148,ink);
      g.box(x,1.7,z-.48,.49,.117,.161,cream);
      g.box(x,.92,z-.49,1.21,.67,.445,0x131827);
      g.box(x,.951,z-.698,1.16,.54,.09,trim);
      for(const s of [-1,1])g.box(x+s*.42,.915,z-.75,.073,.65,.061,ink);
      g.box(x,1.239,z-.766,.276,.109,.044,cream);
      g.floor(x,.032,z-1.04,1.76,.32,signal);
    }
    return;
  }
  g.box(x,.285,z-.335,1.98,2.26,.066,steel);
  wheel(g,x,1.39,z-.384,1.054,.136,trim);
  wheel(g,x,1.39,z-.396,.82,.042,signal);
  wheel(g,x,1.39,z-.454,.516,.094,cream);
  for(const s of [-1,1])for(let i=0;i<3;i++)
    g.box(x+s*(.43-.079*i),1.35+s*(.166+.121*i),z-.478,.138,.139,.063,cream);
  g.box(x,1.31,z-.48,1.04,.116,.069,cream);
  g.box(x,1.21,z-.517,.315,.32,.095,trim);
}
function canopy(g,b){
  const {signal,trim}=b;
  const roof=4.25;
  if(b.key==='mark'){
    for(let i=-4;i<=4;i++){
      const x=-3.4+i*.56,c=i%2?0x29877f:cream;
      g.box(x,roof-.38,5.78,.55,.19,1.01,c);
      g.box(x,roof-.58,5.355,.55,.224,.162,c);
      g.box(x,roof-.651,5.355,.348,.075,.158,c);
    }
  }else if(b.key==='bell'){
    for(let i=-3;i<=3;i++){
      const x=-3.4+i*.713,y=3.68-Math.abs(i)*.12;
      g.box(x,y+.075,5.66,.073,roof-y,.071,trim);
      g.box(x,y+.04,5.66,.324,.318,.33,trim);
      g.box(x,y-.025,5.66,.484,.094,.471,signal);
      g.box(x,y-.119,5.66,.131,.098,.143,cream);
    }
  }else{
    for(let i=-4;i<=4;i++){
      const x=-3.4+i*.55,y=3.54+((i+7)*3%5)*.105;
      g.box(x,y,5.77,.31,roof-y,.25,i%2?trim:signal);
      g.box(x,y-.06,5.77,.318,.071,.262,cream);
    }
  }
}
export function branchInterior(g,room,sign){
  const b=room.branch;
  const {signal,trim,floor}=b;
  safe(g,room,sign);
  canopy(g,b);
  // Broker's counter and the mechanical game directly above it.
  g.box(-3.4,1.37,1.636,.741,.29,.042,0x1c2638);
  for(let j=-2;j<=2;j++)g.box(-3.4+j*.132,1.41,1.604,.066,.045+((j+2)%3)*.069,.041,signal);
  for(const side of [-1,1]){
    g.box(-3.4+side*2.284,1.04,1.39,.11,.65,.108,trim);
    g.box(-3.4+side*2.027,1.04,1.396,.393,.55,.08,ink);
    for(let i=0;i<3;i++)g.box(-3.4+side*2.027,1.12+i*.154,1.342,.275,.09,.039,signal);
    g.floor(-3.4+side*1.02,.021,-.57,.057,3.31,trim);
    for(let i=-3;i<=3;i++){
      const x=side*(room.w/2-.242),z=i*1.77;
      if(b.key==='mark'){
        g.box(x,.285,z,.131,2.23,1.47,0x3b686d);
        g.box(x-side*.062,.418,z,.104,1.951,1.23,0x324958);
        g.box(x-side*.126,2.21,z,.057,.066,1.23,trim);
      }else if(b.key==='bell'){
        g.box(x,0,z,.176,3.89,.165,trim);
        for(const y of [.45,2.42,3.55])g.box(x,y,z,.252,.12,.24,steel);
      }else{
        for(let j=0;j<3;j++)g.box(x,.5+j*.887,z,.101,.67,1.41,(i+6+j)%3?steel:signal);
        g.box(x-side*.05,3.155,z,.057,.046,1.43,trim);
      }
    }
  }
  g.box(-3.4,.922,.95,4.72,.074,.042,room.branchPhase===1?signal:trim);
  g.floor(-3.4,.019,-.57,2.24,3.33,floor);
  for(let j=0;j<3;j++)g.floor(-3.4,.025,.435-j*.296,.52,.081,room.branchPhase===1?signal:trim);
  for(let j=0;j<5;j++)g.floor(3+j*.716,.018,-2.66,.61,3.042,j%2?floor:steel);
}
