// Short arcade rounds run on their own fixed clock while the city is paused.
// Physical controls are buttons first. Holding them works with touch or keys.
const clamp = (n,min,max) => Math.max(min,Math.min(n,max));
const prompts = {
  crane: ['Absetzen'],
  sail: ['Links','Rechts'],
  toss: ['Flacher','Steiler','Werfen'],
  net: ['Einholen'],
  sprint: ['Linker Fuss','Rechter Fuss'],
  rally: ['Links','Rechts'],
  lander: ['Links','Schub','Rechts'],
  beat: ['Bass','Snare','Glocke']
};
export const continuous = new Set(['sail','net','rally','lander']);
function finish(g,won,score) {
  g.done = true;
  g.won = won;
  g.score = Math.round(clamp(score,0,100));
}

export function liveRound(id,random) {
  if (!Object.hasOwn(prompts,id)) return null;
  const g = { id, buttons:prompts[id], keys:new Set(), t:0, hits:0, done:false, score:0, note:'', flash:0 };
  switch (id) {
    case 'crane':
      return Object.assign(g,{ crates:[{ x:160,w:96 }],x:160,direction:1 });
    case 'sail':
      return Object.assign(g,{ x:160,v:0,distance:0, gates:Array.from({length:8},(_,i) =>
        ({ x:160 + Math.round((random()-.5)*139), y:-10-i*98, passed:false })) });
    case 'toss':
      return Object.assign(g,{ angle:37,wind:Math.floor(random()*11)-5,target:157+Math.floor(random()*86),tries:0 });
    case 'net':
      return Object.assign(g,{ line:45,progress:0,phase:random()*Math.PI*2 });
    case 'sprint':
      return Object.assign(g,{ foot:0,finish:28,stumbles:0 });
    case 'rally':
      return Object.assign(g,{ x:160,ball:{ x:160,y:90,vx:random()<.5 ? 69 : -69,vy:-92 },misses:0 });
    case 'lander':
      return Object.assign(g,{ x:88+random()*145,y:33,vx:0,vy:0,fuel:100,pad:151+random()*19 });
    case 'beat':
      return Object.assign(g,{ notes:Array.from({length:15},(_,i)=>({
        at:1.9+i*.72,lane:Math.floor(random()*3),played:false
      })),misses:0 });
  }
}
function flash(g,note) { g.note=note; g.flash=.52; }
export function pressLive(g,key,pressed=true) {
  if (g.done || key<0 || key>=g.buttons.length) return;
  if (!pressed) { g.keys.delete(key); return; }
  if (continuous.has(g.id)) { g.keys.add(key); return; }
  if (g.id === 'crane' && !g.fall) {
    g.fall = { y:33, x:g.x, w:g.crates.at(-1).w };
  } else if (g.id === 'toss' && !g.ball) {
    if (key<2) g.angle=clamp(g.angle+(key ? 3 : -3),10,46);
    else {
      const a=g.angle*Math.PI/180;
      g.ball={ x:28,y:120,vx:Math.cos(a)*151+g.wind,vy:-Math.sin(a)*151 };
      g.tries++;
    }
  } else if (g.id === 'sprint') {
    if (g.foot === key) {
      g.hits++;
      g.foot=1-key;
      if (g.hits===g.finish) finish(g,true,100-g.stumbles*5-Math.max(0,g.t-6)*3);
    } else {
      flash(g,'Stolperer');
      g.stumbles++;
      g.hits=Math.max(0,g.hits-1);
    }
  } else if (g.id === 'beat') {
    const note=g.notes.find(n=>!n.played && n.lane===key && Math.abs(g.t-n.at)<=.24);
    if (note) {
      note.played=true;
      g.hits++;
      flash(g,Math.abs(g.t-note.at)<.09 ? 'Perfekt!' : 'Im Takt');
    } else {
      g.misses++;
      flash(g,'Daneben');
    }
  }
}
export function tickLive(g,dt) {
  if (g.done) return;
  g.t+=dt;
  g.flash=Math.max(0,g.flash-dt);
  const held=i=>Number(g.keys.has(i)), dir=held(1)-held(0);
  const b=g.ball;
  switch (g.id) {
    case 'crane': {
      if (!g.fall) {
        g.x+=g.direction*dt*(90+g.hits*17);
        if (g.x>260 || g.x<60) g.direction=g.x>260 ? -1 : 1;
        break;
      }
      const box=g.fall, prev=g.crates.at(-1);
      box.y+=dt*217;
      if (box.y < 114-g.hits*14) break;
      const left=Math.max(prev.x-prev.w/2,box.x-box.w/2);
      const w=prev.w-Math.abs(box.x-prev.x);
      if (w<9) { finish(g,false,g.hits*14); break; }
      g.crates.push({x:left+w/2,w});
      g.fall=null;
      g.x=g.direction===1 ? 60 : 260;
      if (++g.hits===6) finish(g,true,60+w/2.4);
      break;
    }
    case 'sail':
      g.v+=(dir*650-g.v*5)*dt;
      g.x=clamp(g.x+g.v*dt,18,302);
      for (const gate of g.gates) {
        gate.y+=dt*(64+g.hits*3);
        if (!gate.passed && gate.y>=122) {
          gate.passed=true;
          if (Math.abs(g.x-gate.x)<34) { g.hits++; flash(g,'Tor!'); }
          else flash(g,'Verpasst');
        }
      }
      if (g.gates.at(-1).passed) finish(g,g.hits>=6,g.hits*12.5);
      break;
    case 'toss':
      if (!b) break;
      b.x+=b.vx*dt;
      b.y+=b.vy*dt+52*dt*dt;
      b.vy+=104*dt;
      if (b.y>=120 && b.vy>0) {
        const diff=Math.abs(b.x-g.target);
        g.mark=b.x;
        g.ball=null;
        if (diff<16) finish(g,true,100-diff-8*(g.tries-1));
        else if (g.tries===5) finish(g,false,Math.max(0,50-diff));
        else flash(g,g.mark>g.target ? 'Zu weit' : 'Zu kurz');
      }
      break;
    case 'net':
      g.line=clamp(g.line+dt*(held(0)*71-34+Math.sin(g.t*2.7+g.phase)*13),0,100);
      if (g.line>=32 && g.line<=69) g.progress+=dt;
      if (g.progress>=6 || g.t>=12) finish(g,g.progress>=6,g.progress*100/g.t);
      break;
    case 'sprint':
      if (g.t>=12) finish(g,false,60*g.hits/g.finish);
      break;
    case 'rally':
      g.x=clamp(g.x+dir*175*dt,42,278);
      b.x+=b.vx*dt;
      b.y+=b.vy*dt;
      if (b.x<10 || b.x>310) { b.vx*=-1; b.x=clamp(b.x,10,310); }
      if (b.y<17) { b.vy=Math.abs(b.vy); b.y=17; }
      if (b.y>=130 && b.vy>0 && Math.abs(b.x-g.x)<39) {
        b.vy=-Math.abs(b.vy)-8;
        b.vx=clamp(b.vx+(b.x-g.x)*1.3,-112,112);
        b.y=129;
        if (++g.hits===6) finish(g,true,100-g.misses*20);
      } else if (b.y>156) {
        if (++g.misses>=3) finish(g,false,g.hits*10);
        else Object.assign(b,{x:g.x,y:89,vx:g.x<160 ? 72 : -72,vy:-92});
      }
      break;
    case 'lander': {
      const thrust=held(1) && g.fuel>0;
      if (thrust) g.fuel=Math.max(0,g.fuel-19*dt);
      g.vx+=((held(2)-held(0))*139-g.vx*2.2)*dt;
      g.vy+=(19-(thrust ? 46 : 0))*dt;
      g.x=clamp(g.x+g.vx*dt,20,300);
      g.y+=g.vy*dt;
      if (g.y<17) { g.y=17; g.vy=Math.max(g.vy,0); }
      if (g.y>=122) {
        g.y=122;
        const centered=Math.abs(g.x-g.pad)<33;
        const safe=centered && g.vy<32 && Math.abs(g.vx)<31;
        finish(g,safe,safe ? 100-g.vy-Math.abs(g.x-g.pad)*.72 : centered ? 30 : 0);
      }
      break;
    }
    case 'beat':
      for (const note of g.notes) if (!note.played && g.t>note.at+.24) {
        note.played=true;
        g.misses++;
      }
      if (g.t>g.notes.at(-1).at+.3) finish(g,g.hits>=10 && g.misses<=6,g.hits*100/(g.hits+g.misses));
      break;
  }
}
export function liveStatus(g) {
  switch (g.id) {
    case 'crane': return g.hits+' / 6 · Breite '+Math.round(g.crates.at(-1).w);
    case 'sail': return g.hits+' / 8 Tore';
    case 'toss': return g.angle+'° · Wind '+(g.wind>0 ? '+' : '')+g.wind+' · '+(5-g.tries)+' Würfe';
    case 'net': return Math.min(6,g.progress).toFixed(1)+' / 6 s · '+Math.max(0,Math.ceil(12-g.t))+' s übrig';
    case 'sprint': return g.hits+' / 28 · '+Math.max(0,Math.ceil(12-g.t))+' s';
    case 'rally': return g.hits+' / 6 · '+(3-g.misses)+' Bälle';
    case 'lander': return 'Sinken '+Math.max(0,Math.round(g.vy))+' · Seite '+Math.round(Math.abs(g.vx))+' · Tank '+Math.ceil(g.fuel)+' %';
    case 'beat': return g.hits+' / 15 · '+g.misses+' Fehler';
  }
}

const ink='#0c142e', cream='#fff0c5', amber='#ffbf45', mint='#5de7c1', red='#fe715b',
  blue='#347ca5', teal='#1b576d', lilac='#997cec', navy='#252e52', pink='#f1a17c';
export function paintLive(c,g) {
  const box=(x,y,w,h,color) => { c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
  const circle=(x,y,r,color) => { c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
  const text=(x,y,s,color,size=11) => {
    c.fillStyle=color;
    c.font='800 '+size+'px system-ui, sans-serif';
    c.textAlign='center';
    c.fillText(s,x,y);
  };
  const tile=(x,y,w,h,color) => { box(x,y,w,h,ink); box(x+1,y+1,w-2,h-2,color); box(x+2,y+2,w-4,1,cream); };
  const water=()=>{
    box(0,0,320,156,teal);
    for(let i=0;i<118;i++) box((i*47)%319,(i*73+g.t*47)%156,3+i%10,1,i%5 ? blue : mint);
  };
  box(0,0,320,156,pink);
  box(0,0,320,29,'#b088ae');
  box(0,29,320,23,'#e3938e');
  circle(252,43,24,cream);
  for(let i=0;i<17;i++) {
    const h=23+(i*89)%46;
    box(i*20,124-h,19,h,'#725977');
    for(let j=1;j<h-6;j+=7) box(i*20+5,126-h+j,7,2,j%3 ? '#aa7381' : '#ffb45e');
  }
  box(0,124,320,32,navy);
  if (g.id==='crane') {
    box(0,3,320,6,ink);
    for(let i=0;i<32;i++) box(i*10,5,5,3,amber);
    box(g.x-11,6,22,6,amber);
    for (const s of [-1,1]) box(g.x+s*8,11,1,22,ink);
    const crate=(x,y,w,color)=>{
      tile(x-w/2,y,w,14,color);
      for(let a=5;a<w-2;a+=7) box(x-w/2+a,y+4,2,8,ink);
    };
    g.crates.forEach((b,i)=>crate(b.x,128-i*14,b.w,i%2 ? red : mint));
    crate(g.x,g.fall?.y ?? 33,g.crates.at(-1).w,amber);
  } else if (g.id==='sail') {
    water();
    for(const gate of g.gates) {
      if (gate.y< -12 || gate.y>168) continue;
      for (const s of [-1,1]) {
        circle(gate.x+s*39,gate.y,7,ink);
        circle(gate.x+s*39,gate.y,5,red);
        box(gate.x+s*39-4,gate.y-1,8,2,cream);
      }
      for(let i=-28;i<34;i+=9) box(gate.x+i,gate.y,5,1,mint);
    }
    for(let i=0;i<8;i++) {
      box(g.x-i,109+i,2*i+1,2,cream);
      for(const s of [-1,1]) box(g.x+s*(6+i),136+i*3,3,2,cream);
    }
    tile(g.x-8,117,16,18,cream);
    box(g.x-5,120,10,7,navy);
    box(g.x-4,129,8,3,amber);
  } else if (g.id==='toss') {
    box(0,124,320,32,'#cb965e');
    box(g.target-16,121,32,7,mint);
    box(g.target+15,89,2,32,ink);
    box(g.target+17,89,15,9,red);
    if (g.mark) box(g.mark-2,129,4,6,red);
    for(let i=4;i<37;i+=5) box(27+i*Math.cos(g.angle*Math.PI/180),118-i*Math.sin(g.angle*Math.PI/180),3,3,cream);
    const {x,y}=g.ball ?? {x:28,y:120};
    circle(x,y,6,ink); circle(x,y,5,amber); circle(x-1,y-2,2,cream);
  } else if (g.id==='net') {
    water();
    box(0,0,72,70,ink);
    for(let i=0;i<8;i++) box(i*9,0,8,67,i%2 ? '#bc744f' : '#945948');
    const x=197+Math.sin(g.t*2.7+g.phase)*43,y=83+Math.cos(g.t*3)*18;
    for(let i=0;i<95;i++) box(50+(x-50)*i/95,18+(y-18)*i/95+Math.sin(i/30)*(100-g.line)*.35,2,1,cream);
    for(let i=0;i<10;i++) box(x-24+i,y-11+i,3,22-i*2,red);
    circle(x-2,y,12,amber); circle(x+6,y,9,amber); circle(x+8,y-3,2,ink);
    box(18,128,284,18,ink);
    box(20+280*.32,130,280*.37,14,mint);
    box(19+g.line*2.8,126,4,21,cream);
    box(20,149,280*Math.min(1,g.progress/6),3,amber);
  } else if (g.id==='sprint') {
    box(0,90,320,66,'#ad4e45');
    for(const y of [91,111,131,151]) box(0,y,320,2,cream);
    for(let i=0;i<7;i++) for(let j=0;j<2;j++) box(293+j*5,90+i*9,5,9,(i+j)%2 ? cream : ink);
    const x=18+g.hits*9.8;
    circle(x+3,88,7,'#874e41'); box(x-3,81,13,4,ink);
    box(x-5,95,12,14,mint); box(x-6,109,12,5,ink);
    for(const s of [-1,1]) {
      const leg=s*(g.foot ? 1 : -1);
      for(let i=0;i<9;i++) box(x+leg*i-2,113+i*(leg>0?.72:1.22),4,3,ink);
      box(x+leg*8-2,leg>0?121:125,9,4,amber);
      box(x+leg*6-5,98+leg*3,10,4,cream);
    }
    tile(95,20,130,24,navy);
    text(160,36,g.foot ? 'RECHTS ›' : '‹ LINKS',mint);
  } else if (g.id==='rally') {
    box(0,0,320,156,teal);
    for(let x=0;x<320;x+=32) box(x,0,1,156,blue);
    for(let y=0;y<156;y+=26) box(0,y,320,1,blue);
    box(0,7,320,5,cream);
    box(0,7,5,149,cream); box(315,7,5,149,cream);
    circle(160,73,28,blue); circle(160,73,25,teal);
    text(160,81,String(g.hits),mint,24);
    tile(g.x-35,134,70,10,red);
    circle(g.ball.x,g.ball.y,6,ink); circle(g.ball.x,g.ball.y,5,amber);
  } else if (g.id==='lander') {
    box(0,129,320,27,ink);
    tile(g.pad-44,131,88,17,mint); text(g.pad,144,'H',ink);
    const { x,y }=g;
    box(x-19,y+7,34,2,ink);
    box(x-9,y+4,2,4,ink); box(x+4,y+4,2,4,ink);
    box(x-26,y-3,20,3,ink); box(x-26,y-9,4,8,red);
    tile(x-12,y-9,26,15,amber);
    box(x+1,y-7,10,7,teal);
    box(x-1,y-13,2,5,ink);
    const rotor=22+Math.cos(g.t*27)*6;
    box(x-rotor,y-14,rotor*2,2,ink);
    if (g.keys.has(1)) for(let i=-2;i<=2;i++) box(x+i*5,y+11+Math.abs(i)*2,2,4,cream);
  } else if (g.id==='beat') {
    box(0,0,320,156,ink);
    const colors=[red,mint,amber];
    for(let i=0;i<3;i++) {
      box(17+i*97,0,92,156,navy);
      for(let j=0;j<6;j++) box(21+i*97,Math.round((g.t*70+j*26)%156),84,1,'#475072');
      tile(24+i*97,113,78,18,ink);
      box(28+i*97,121,70,2,colors[i]);
    }
    for(const n of g.notes) if (!n.played) {
      const y=122+(g.t-n.at)*79;
      if (y> -9) tile(38+n.lane*97,y-6,50,12,colors[n.lane]);
    }
  }
  if (g.flash>0) {
    box(106,5,108,20,ink);
    text(160,19,g.note,cream);
  }
}
