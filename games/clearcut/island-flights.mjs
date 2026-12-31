import {airports,haven,harbour,south,islandPort,lot,cabin,bundles,furniture,lookout,trolley,bags} from './outer-islands.mjs';

const price=320;
const paints=['Nordsee','Sonnenrot','Tannengrün','Zitronengelb'];
const interiors=['Küstenblau','Sandstein','Waldbeere'];
const stages=['','Terrasse','Wände','Dach'];
const near=(p,q,r)=>Math.abs(p.x-q.x)<r&&Math.hypot(p.x-q.x,p.z-q.z)<r;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const count=(n,max)=>Number.isSafeInteger(n)?clamp(n,0,max):0;
const lookup=id=>airports.find(a=>a.id===id);
const tell=(s,text)=>s.events.push({type:'notification',text});

export function loadIslands(data) {
  const d=data||{}, a=lookup(d.from), b=lookup(d.to), stage=count(d.stage,4);
  return {stage,mask:stage===4?0:count(d.mask,63)&((1<<(stage*2))-1),
    paint:count(d.paint,paints.length-1),decor:count(d.decor,interiors.length-1),
    flights:count(d.flights,1000000),built:stage===4&&d.built===true,
    bag:count(d.bag,2),jobs:count(d.jobs,1000000),view:d.view===true,
    ...(a&&b&&a!==b?{from:a.id,to:b.id}:{})};
}
export const saveIslands=s=>loadIslands(s.islands);
export function flightTicket(s) {
  const d=s.islands;
  if(!d?.from||s.crossing||s.inCar||s.interior)return null;
  const a=lookup(d.from),b=lookup(d.to);
  if(a&&b&&near(a,s,85))return {a,b};
  return null;
}
function pending(d) {
  const first=(d.stage-1)*2;
  return [first,first+1].filter(i=>!(d.mask&(1<<i)));
}
export function islandObjective(s) {
  const a=flightTicket(s);
  if(a)return {...a.a.gate,label:'Einsteigen · '+a.b.name};
  if(!s.islands||s.interior||s.inCar||s.swimming||s.z> -630)return null;
  const d=s.islands;
  const port=islandPort(s.x,s.z);
  if(port===harbour&&d.bag){
    const bag=bags[d.jobs%bags.length];
    return d.bag===1?{...bag,id:'air-bag',label:bag.name+' · Abholen'}:
      {...bag.stop,id:'air-deliver',label:bag.stop.name+' · Abgeben'};
  }
  if(port!==haven)return null;
  if(d.stage===0)return {...lot,label:'Haus bauen oder kaufen'};
  if(d.stage===4)return null;
  const left=pending(d);
  if(!left.length)return {...lot,label:stages[d.stage]+' bauen'};
  let i=left[0];
  if(left.length===2&&near(s,bundles[i+1],Math.hypot(s.x-bundles[i].x,s.z-bundles[i].z)))i++;
  const p=bundles[i];
  return {...p,id:'bundle-'+i,label:p.name+' holen · '+(2-left.length)+'/2'};
}
export function flightConnection(s,goal) {
  const a=islandPort(s.x,s.z),b=islandPort(goal.x,goal.z);
  if(a===b)return;
  const ticket=flightTicket(s);
  if(ticket)return {from:a,to:ticket.b,via:a.gate,hint:'Gate · '+ticket.b.name};
  return {from:a,to:b,via:a.desk,hint:'Check-in · '+b.name};
}

const target=(p,id,label,detail)=>({x:p.x,z:p.z,id:'island:'+id,label,detail});
export function islandAction(s,travelBlock) {
  if(!s.islands||s.z> -325||s.crossing||s.inCar||s.interior||s.onRoof||s.seat||s.swimming||s.jumpAge)return null;
  const port=islandPort(s.x,s.z),d=s.islands;
  const desk=near(s,port.desk,4),gate=near(s,port,4.25);
  let job;
  if(port===harbour){
    const bag=bags[d.jobs%bags.length];
    if(d.bag===1&&near(s,bag,3.4))return target(bag,'carry',bag.name+' nehmen','Ziel · '+bag.stop.name);
    if(d.bag===2&&near(s,bag.stop,4.2))return target(bag.stop,'deliver','Koffer abgeben',bag.stop.name+' · $'+bag.pay);
    if(gate||near(s,trolley,3.7)){
      job=d.bag?target(trolley,'stop-job','Schicht beenden','Ohne Lohn'):
        target(trolley,'start-job','Gepäckdienst · $'+bag.pay,bag.name+' → '+bag.stop.name);
      if(!gate)return job;
    }
  }
  if(desk||gate){
    const occupied=travelBlock(s);
    const ticket=flightTicket(s);
    if(gate){
      if(!ticket)return {...target(port,'find','Zum Check-in','Schalter · 20 m'),alternate:job};
      const board=target(port,'board','Einsteigen',occupied||'Flug nach '+ticket.b.name);
      board.disabled=!!occupied;
      return board;
    }
    const checkIn=to=>({...target(port.desk,'fly:'+to.id,'Flug · '+to.name,occupied||'Check-in · gratis'),disabled:!!occupied});
    const order=[harbour,haven,south].filter(a=>a!==port);
    if(port===haven)order.reverse();
    const goal=s.journal?.waypoint;
    if(goal&&order[1]===islandPort(goal.x,goal.z))order.reverse();
    if(ticket)return {...target(port.desk,'directions','Gate zeigen',ticket.b.name+' · 20 m'),
      alternate:target(port.desk,'cancel','Ticket stornieren','Kostenlos')};
    return {...checkIn(order[0]),alternate:checkIn(order[1])};
  }
  if(port!==haven)return null;
  if(near(s,lookout,3.72))return target(lookout,'view','Aussicht geniessen','Möwenfels');
  if(d.stage>0&&d.stage<4) {
    for(const i of pending(d))if(near(s,bundles[i],3.9)){
      const p=bundles[i];
      return target(p,'gather:'+i,p.name+' holen',stages[d.stage]+' · '+(2-pending(d).length)+'/2');
    }
  }
  if(near(s,lot,4)){
    if(d.stage===4)return {...target(lot,'door','Zur Haustür',d.built?'Selbst gebaut':'Dein Inselhaus'),
      alternate:target(lot,'summit','Zum Möwenfels','Aussichtspunkt')};
    if(s.plotOffer>s.time)return {...target(lot,'buy','Kauf bestätigen · $'+price,'Haus mit Einrichtung'),
      alternate:target(lot,'cancel-buy','Zurück','')};
    const buy=target(lot,'offer','Fertig kaufen · $'+price,'Inselhaus');
    if(d.stage===0)return {...target(lot,'build','Selber bauen','3 Bauabschnitte · kostenlos'),alternate:buy};
    const left=pending(d);
    return {...(left.length?target(lot,'locate','Material suchen',stages[d.stage]+' · '+(2-left.length)+'/2'):
      target(lot,'build',stages[d.stage]+' bauen','Bauabschnitt '+d.stage+'/3')),alternate:buy};
  }
  if(d.stage===4&&Math.abs(s.x-cabin.x)<5.4&&Math.abs(s.z-cabin.z)<3.9){
    const [bed,paint,chair]=furniture;
    if(near(s,paint,3.15))return target(paint,'paint','Fassade streichen',paints[(d.paint+1)%paints.length]);
    if(near(s,chair,3.1))return target(chair,'decor','Polster wechseln',interiors[(d.decor+1)%interiors.length]);
    if(near(s,bed,3.25))return target(bed,'rest','Ausruhen','Gesundheit auffüllen');
  }
  return null;
}
export function useIsland(s,id,board,cut) {
  // The simulation has already validated the exact current offer and distance.
  const d=s.islands, a=islandPort(s.x,s.z);
  const [,verb,value]=id.split(':');
  if(verb==='fly'){
    d.from=a.id;d.to=value;
    tell(s,'Bordkarte · '+a.code+' → '+lookup(value).code+' · Zum Gate');
  }else if(verb==='find'){
    s.journal.waypoint={...a.desk,label:'Zum Check-in'};
  }else if(verb==='directions'){
    tell(s,'Zum Flugzeug · Etwa 20 m nach Osten');
  }else if(verb==='start-job'){
    d.bag=1;
    if(s.journal.waypoint?.id===trolley.id||s.journal.waypoint?.id===harbour.desk.id)s.journal.waypoint=null;
    tell(s,bags[d.jobs%bags.length].name+' · Zum Gepäckband');
  }else if(verb==='carry'){
    d.bag=2;tell(s,'Gepäck an Bord · '+bags[d.jobs%bags.length].stop.name);
  }else if(verb==='deliver'){
    const bag=bags[d.jobs%bags.length];
    s.money+=bag.pay;
    d.jobs++;d.bag=0;
    tell(s,'Gepäck zugestellt · +$'+bag.pay);
  }else if(verb==='stop-job'){
    d.bag=0;tell(s,'Schicht beendet');
  }else if(verb==='view'){
    d.view=true;
    cut(s,'lookout',null,{heading:Math.atan2(cabin.x-s.x,cabin.z-s.z)});
    tell(s,'Möwenfels · Bis zum Horizont');
  }else if(verb==='summit'){
    s.journal.waypoint={...lookout,label:'Zum Möwenfels'};
  }else if(verb==='cancel'||verb==='board'){
    if(verb==='board'&&!board(s,'flight',d.to))return;
    if([a.desk.id,a.gate.id].includes(s.journal.waypoint?.id))s.journal.waypoint=null;
    delete d.from;delete d.to;
  }else if(verb==='offer'){
    if(s.money<price){tell(s,'Dir fehlen $'+(price-s.money)+' · Selber bauen ist gratis');return;}
    s.plotOffer=s.time+12;
  }else if(verb==='cancel-buy'){
    s.plotOffer=0;
  }else if(verb==='buy'||verb==='build'){
    s.plotOffer=0;
    if(verb==='buy'){
      if(s.money<price||d.stage>=4)return;
      s.money-=price;d.stage=4;
    }else{
      if(d.stage>=4||d.stage>0&&pending(d).length)return;
      d.stage++;
      d.built=d.stage===4;
    }
    if(s.journal.waypoint?.id===lot.id)s.journal.waypoint=null;
    if(d.stage===4){
      d.mask=0;
      tell(s,'Dein Inselhaus · Bett, Werkbank und Sofa warten drinnen');
    }else tell(s,stages[d.stage]+' · '+pending(d).map(i=>bundles[i].name).join(' + '));
  }else if(verb==='locate'){
    s.journal.waypoint=null;
    tell(s,'Folge der Spur · '+islandObjective(s).name);
  }else if(verb==='gather'){
    d.mask|=1<<Number(value);
    tell(s,bundles[value].name+' · '+(pending(d).length?'1/2':'2/2 · Zum Bauplatz'));
  }else if(verb==='door'){
    tell(s,'Geh hinein · Werkbank links, Bett rechts');
  }else if(verb==='paint'){
    d.paint=(d.paint+1)%paints.length;tell(s,'Fassade · '+paints[d.paint]);
  }else if(verb==='decor'){
    d.decor=(d.decor+1)%interiors.length;tell(s,'Einrichtung · '+interiors[d.decor]);
  }else if(verb==='rest'){
    s.health=100;tell(s,'Meeresluft · Gesundheit 100');
  }
  s.saveDue=true;
}

export const flightDuration=(a,b)=>18+Math.hypot(b.x-a.x,b.runZ-a.runZ)/78;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function position(a,b,t) {
  // Departure and arrival mirror each other. The approach stays aligned with
  // the physical runway while the middle section curves around the ridge.
  const side=Math.sign(b.x-a.x), blend=.15;
  const end=t>.5, port=end?b:a, u=end?1-t:t;
  const y0=a.y,y1=b.y;
  if(u<blend){
    const f=u/blend,run=port===haven?47:74;
    const stage=ease(clamp(f/.75,0,1));
    return {x:port.x+(end?-side:side)*run*f*(.4+.6*f),z:mix(port.apronZ,port.runZ,stage),y:port.y};
  }
  const f=(t-blend)/(1-2*blend);
  const shoulder=.21,up=ease(clamp(Math.min(f,1-f)/shoulder,0,1));
  const overhead=94+16*Math.sin(Math.PI*f);
  const start=a.x+side*(a===haven?47:74),stop=b.x-side*(b===haven?47:74);
  return {x:mix(start,stop,.48*f+.52*ease(f)),z:mix(a.runZ,b.runZ,ease(f)),
    y:mix(end?y1:y0,overhead,up)};
}
export function flightPose(r) {
  const t=r.phase, at=v=>position(r.from,r.to,clamp(v,0,1));
  const p=at(t), prev=at(t-.001), next=at(t+.001);
  const yaw=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  p.heading=yaw(prev,next);
  p.pitch=clamp(Math.atan2(next.y-prev.y,Math.hypot(next.x-prev.x,next.z-prev.z)),-.24,.31);
  p.roll=p.y>4?clamp((yaw(at(t-.02),prev)-yaw(next,at(t+.02)))*1.8,-.34,.34):0;
  return p;
}
