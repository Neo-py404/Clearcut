export const tables=[
  {id:'park-mira',name:'Mira',title:'Parkschach · Mira',x:257,z:376,reward:25,
    invitation:'Du hast Weiss. Wenn du mich mattsetzt, gibt’s $25.'},
  {id:'park-kurt',name:'Kurt',title:'Parkschach · Kurt',x:260,z:376,reward:50,
    invitation:'Mira hat dir die Eröffnung gezeigt? Für ein Matt gegen mich gibt’s $50.'}
];
export const tableBounds=tables.map(({x,z})=>({x,z:z+.95,w:1.08,d:1.08}));

export function drawTables(g,detail){
  for(const {x,z} of tableBounds){
    const wood=0x804635,trim=0xe0a166;
    g.box(x,.12,z,.29,.64,.29,wood);
    g.box(x,.76,z,1.08,.12,1.08,trim);
    g.box(x,.88,z,.91,.02,.91,0x413442);
    g.box(x,.14,z-.95,.55,.43,.48,wood);
    if(!detail)continue;
    g.box(x,.9,z,.8,.01,.8,0xf5e4bc);
    for(let i=0;i<64;i++){
      const col=i%8,row=i>>3;
      if((row+col)%2)g.box(x+col*.1-.35,.91,z+row*.1-.35,.1,.005,.1,0x436760);
      if(row<2||row>5)g.box(x+col*.1-.35,.915,z+row*.1-.35,.065,row===1||row===6?.07:.13,.065,row<2?0x222338:0xfff6dd);
    }
  }
}
