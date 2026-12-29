// An open-front former weather station on the Südkopf path. Coordinates
// are shared by navigation, collision, cover and the near-field mesh.
export const hut={x:46,z:523,w:7.26,d:5.44,eave:3.58,apex:4.88};
const piece=(x,z,w,d,h)=>({x:hut.x+x,z:hut.z+z,w,d,h});
export const frame=[
  piece(0,-2.02,6.26,.24,3.6),         // board wall
  piece(-1.59,-1.43,2.19,.87,1.14),    // radio
  piece(1.54,-1.42,2.02,.74,.57),      // bench
  ...[-1,1].flatMap(s=>[
    piece(s*3.02,-.91,.20,2.18,2.6),
    piece(s*3.02,-1.99,.27,.29,3.62),
    piece(s*3.02,2.13,.27,.29,3.62)
  ])
];
export const inHut=(x,z)=>Math.abs(x-hut.x)<2.93&&z>hut.z-1.96&&z<hut.z+2.04;
export function underCover(s){
  return !s.inCar&&!s.interior&&!s.onRoof&&!s.jumpAge&&!s.climb&&!s.swimming&&
    !(s.altitude>1)&&inHut(s.x,s.z);
}

// The handset works only from inside the shelter. A successful tap on
// the carrier lets the normal dispatch clock retire one search level.
export function stationSignal(s){
  const ready=underCover(s)&&!s.aiming&&!(s.lastShot>s.time-1.2);
  const signal=.5+.5*Math.sin((s.time%90)*2.23);
  const target=[.48,.69,.32,.58][s.stars]??.5;
  if(!ready)return {disabled:true,label:'Funkgerät',detail:s.aiming?'Waffe senken':'Unter das rote Dach'};
  if(s.stars>3)return {disabled:true,label:'Funkstille',detail:'Warte auf Stufe 3'};
  const wait=s.profession.retryAt>s.time;
  return {label:'Kira anfunken',detail:wait?'Signal suchen …':'Gold treffen · '+s.stars+'×',
    disabled:wait,meter:signal,target,tolerance:.205,radio:true};
}

export function shelterArt(g){
  const beam=0x382936,timber=0x804639,oak=0xb86c45,pine=0xd99157,night=0x222437;
  const trim=0xf8d492,gold=0xffbd40,white=0xffefd1,teal=0x79f7c5,ink=0x171d2f;
  // Galvanised feet reach the ground on both the high and low sides.
  for(const side of [-1,1]){
    for(const z of [-1.99,2.13]){
      g.box(side*3.02,-.83,z,.27,4.46,.29,timber,.61);
      g.box(side*3.02,-.84,z,.34,1.53,.35,0x4a4859);
      g.box(side*3.02,.67,z,.34,.07,.35,trim);
      g.box(side*3.02,3.08,z,.35,.13,.36,oak);
    }
    for(let j=0;j<11;j++){
      const y=-.61+j*.291;
      g.box(side*3.02,y,-.91,.17,.285,2.15,j%3===1?pine:oak,.85);
    }
    g.box(side*3.02,3.34,0,.24,.21,5.27,beam);
    // Layered red roof, bright fascia and a dark wood underside.
    for(let step=0;step<9;step++){
      const h=hut.eave+.139*step;
      const w=(hut.w-step*.78)*.5;
      g.box(side*w*.5,h,0,w,.157,hut.d,step%2?0xad3936:0xc84a38,.82);
      g.box(side*(w-.20),h+.13,0,.404,.044,hut.d+.045,step%2?0xdf573c:0xf47143);
      g.box(side*(w-.2),h-.064,2.704,.42,.067,.12,trim);
      g.floor(side*(w-.20),h-.07,0,.425,hut.d,0x582e30);
    }
    // Front corner braces, two small warm lanterns.
    for(let n=0;n<5;n++)g.box(side*(2.84-.155*n),2.62+.14*n,2.13,.24,.29,.185,oak);
    g.box(side*2.55,2.54,2.16,.08,.67,.09,beam);
    g.box(side*2.55,2.60,2.19,.34,.32,.31,gold);
    g.box(side*2.55,2.65,2.36,.21,.20,.045,white);
    for(const y of [2.56,2.92])g.box(side*2.55,y,2.19,.39,.067,.38,night);
  }
  g.box(0,hut.apex-.19,0,1.032,.19,hut.d+.13,0xf78350);
  g.box(0,-.87,-2.02,6.26,4.4,.22,beam);
  for(let j=0;j<14;j++)g.box(0,-.58+j*.288,-1.935,5.87,.275,.11,j%3===0?0x934b38:timber,.88);
  g.box(0,3.37,2.16,6.39,.22,.24,beam);
  // The station has an easily recognised white lightning bolt.
  g.box(0,3.02,2.36,1.25,.81,.13,0x893530);
  g.box(0,3.11,2.44,1.075,.64,.085,0xd94a35);
  for(const [x,y,w] of [[.09,.43,.23],[-.03,.31,.28],[0,.23,.47],[.076,.13,.21],[-.02,.035,.139]])
    g.box(x,3.13+y,2.493,w,.116,.041,white);
  // Brick stove bench, cushions and an enamel mug.
  for(const x of [.77,2.29])g.box(x,-.54,-1.44,.201,1.04,.61,beam);
  g.box(1.54,.46,-1.42,2.02,.122,.74,pine,.64);
  g.box(1.43,.582,-1.42,.93,.074,.64,0x34686a);
  g.box(2.17,.582,-1.33,.172,.18,.178,0xc8e1d9);
  g.box(2.17,.764,-1.33,.14,.014,.145,0x5c3945);
  // The bench and shortwave radio have separate physical footprints.
  for(const x of [-2.48,-.69])g.box(x,-.60,-1.44,.132,1.53,.67,beam);
  g.box(-1.59,.94,-1.43,2.19,.136,.87,pine,.8);
  g.box(-1.49,1.08,-1.39,1.23,.65,.53,night);
  g.box(-1.58,1.19,-1.105,.89,.44,.056,0x404955);
  g.box(-1.62,1.41,-1.068,.58,.148,.03,0x225058);
  for(let i=0;i<6;i++)g.box(-1.86+i*.096,1.43,-1.046,.032,.034+(i%3)*.029,.022,teal);
  for(const x of [-1.83,-1.65,-1.47,-1.29])g.box(x,1.235,-1.047,.09,.09,.05,x===-1.29?gold:trim);
  g.box(-1.919,1.718,-1.31,.033,.7,.033,ink);
  g.box(-1.919,2.4,-1.31,.057,.07,.057,trim);
  g.box(-2.33,1.074,-1.39,.23,.4,.21,0xb23830);
  g.box(-2.33,1.45,-1.39,.24,.079,.22,white);
  // Pinned contour map and route string on the wall.
  g.box(1.54,1.33,-1.825,1.76,1.14,.071,beam);
  g.box(1.54,1.41,-1.78,1.61,.99,.038,trim);
  for(let i=0;i<8;i++){
    g.box(1+i*.148,1.72+.16*Math.sin(i*.75),-1.749,.158,.33,.036,0x6fa781);
    g.box(1+i*.148,1.89+.132*Math.cos(i*.9),-1.719,.159,.037,.032,0xbb4238);
  }
  for(const x of [.84,2.24])g.box(x,2.28,-1.715,.077,.073,.076,0xa82e26);
}
