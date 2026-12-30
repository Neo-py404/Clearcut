import {OUTFIT_OPTIONS,outfitSet} from './cast-art.mjs';
import {closeUp} from './close-up.mjs';
import {useOutfit,wardrobePrices} from './habitat.mjs';
import {shopPrice,savingLabel} from './social-credit.mjs';
import {homeLifestyleAction,isClothesShop,wearSet} from './housing.mjs';
import {buildingFor} from './map.mjs';
import {streetGames} from './street.mjs';
import {sign} from './city-art.mjs';

const groups=[
  ['top','Jacken'],['hair','Haare'],['shoes','Schuhe'],['accessory','Extras']
];
const pigments={
  top:[0xeb4849,0x188d9a,0xffc340,0x8a539a,0x48b895,0x314669],
  shoes:[0xfff4dc,0xeb4849,0x4084b8,0xd78a32,0x29233b],
  hair:[0xe23a47,0x865338,0x573827,0x6e4134,0xb44659,0x47cda1],
  accessory:[0xf49d4b,0x696c8a,0x35c5ba,0xdc4057,0x8892af,0xe0bd64,0xed89a1]
};
const swatch=n=>'#'+n.toString(16).padStart(6,'0');

function sample(key,n,colour){
  const picture=document.createElement('canvas');
  picture.width=32;picture.height=28;
  picture.setAttribute('aria-hidden','true');
  const g=picture.getContext('2d'),ink='#0e1429',trim='#ffe7bd',shade='#19163264';
  const paint=swatch(colour??pigments[key][n]);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const block=(x,y,w,h,c=paint)=>{rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,c);};
  if(key==='top'){
    for(const a of [3,24]){block(a,8,5,14);rect(a,20,5,2,trim);}
    block(8,6,16,18);block(11,4,10,4);
    rect(13,4,6,4,ink);rect(15,8,2,15,trim);
    for(const a of [9,18]){rect(a,16,5,4,shade);rect(a,16,5,1,trim);}
    rect(8,22,16,2,shade);rect(20,10,3,2,'#66f5c7');
  }else if(key==='shoes'){
    block(4,8,12,12);block(10,12,12,9);block(16,15,12,6);
    rect(5,10,10,9,paint);rect(10,13,10,6,paint);rect(16,16,11,3,paint);
    for(let i=0;i<3;i++)rect(12+i*3,11+i*2,2,4,trim);
    rect(4,18,24,2,shade);block(3,20,26,3,trim);rect(5,11,3,4,shade);
  }else if(key==='hair'){
    block(9,9,14,15,'#e9a16d');rect(13,16,2,3,ink);rect(20,16,2,3,ink);
    if(n===5){
      for(let i=0;i<4;i++)block(11+i*2,2+(i%2)*2,4,9);
    }else{
      if(n===3)block(12,2,8,6);
      block(7,7,17,7);rect(10,5,11,4,paint);
      rect(7,11,n===0?21:17,3,n===0?'#ff6d56':shade);
      if(n===1)for(let i=0;i<5;i++)block(6+i*4,6+i%2*2,4,5);
      if(n===2){rect(8,13,4,5,paint);rect(12,12,5,3,paint);}
      if(n===4)block(6,11,19,4,'#ed8b71');
    }
  }else if(n===1){
    block(9,5,14,3);for(const a of [6,23]){block(a,8,3,9);block(a-1,13,5,9,'#7debd4');}
  }else if(n===2){
    block(4,11,24,2);for(const a of [5,18]){block(a,10,9,8);rect(a+1,11,3,3,trim);}
  }else if(n===3){
    block(17,12,6,13);block(6,6,20,9);rect(7,11,18,2,trim);rect(17,21,6,2,trim);
  }else if(n===4){
    for(let i=0;i<15;i++){rect(8+i,6+i,2,2,paint);rect(22-i,6+i,2,2,paint);}
  }else{
    block(12,3,8,4);block(7,7,18,17);block(9,12,14,9,shade);
    for(let j=0;j<3;j++)for(let i=0;i<4;i++)if((j+i)%2===0)rect(10+i*3,13+j*2,3,2,n===5?ink:trim);
  }
  return picture;
}

// Keep sets with identical jackets distinguishable even on the small grid.
function setSample(set){
  const rack=document.createElement('canvas');
  rack.width=80;rack.height=42;rack.className='wear-kit';
  rack.setAttribute('aria-hidden','true');
  const g=rack.getContext('2d');
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const wood='#ba7350',edge='#10162e',thread='#ffe1a0',fabric=swatch(set.pants);
  rect(0,4,80,4,edge);rect(1,4,78,2,wood);rect(1,4,78,1,thread);
  for(const x of [16,40]){
    rect(x-2,2,4,2,thread);rect(x+2,3,1,5,thread);rect(x,7,2,4,thread);
  }
  g.drawImage(sample('top',set.top,set.color),0,7);
  for(const x of [32,41]){
    rect(x,13,8,22,edge);rect(x+1,13,6,21,fabric);
    rect(x+1,15,1,17,'#ffffff42');rect(x+1,31,6,2,'#15133866');
  }
  rect(32,11,17,8,edge);rect(33,12,15,6,fabric);rect(39,12,3,2,thread);
  rect(0,36,80,5,edge);rect(1,36,78,3,wood);rect(1,36,78,1,thread);
  g.drawImage(sample('shoes',set.shoes),48,12);
  return rack;
}

// A small set in the existing PlayCanvas application. One model and one static
// mesh, no second WebGL context, no change to the world, heading or save.
function backdrop(g,shop){
  const gold=0xf3bd66, wall=0x233046,trim=0x162134;
  g.box(0,-.26,0,30,.26,22,0x26304a);
  g.box(0,0,-1.88,28,7,.3,trim);
  for(let i=-11;i<=11;i++){
    g.box(i*.63,.01,-1.67,.58,3.92,.055,i%2?wall:0x26374d);
    g.floor(i*.61,.002,.35,.54,3.95,i%2?0x303b53:0x28364a);
  }
  for(const side of [-1,1]){
    const x=side*1.62;
    g.box(x,0,-1.31,1.08,2.65,.53,0x101930);
    g.box(x,.14,-1.18,.99,2.32,.39,0x433752);
    for(const h of [.16,.54,1.95,2.4])g.box(x,h,-1.11,1.06,.065,.41,0x956450);
    g.box(x,1.76,-.965,.97,.032,.036,gold);
    for(let j=0;j<4;j++){
      const px=x-.331+j*.222;
      g.box(px,1.56,-.939,.024,.216,.04,gold);
      g.box(px,.82,-.932,.155,.79,.17,pigments.top[(j+(side>0?2:0))%6],.53);
      g.box(px,1.39,-.932,.192,.145,.185,pigments.top[(j+(side>0?2:0))%6]);
      g.box(px,1.04,-.812,.075,.049,.03,0xf3ddbd);
    }
    for(const v of [-1,1]){
      g.box(x+v*.225,2.016,-.933,.386,.23,.25,v*side>0?0x576980:0x9b694b);
      g.box(x+v*.225,2.086,-.803,.094,.046,.02,0xebdab5);
      g.box(x+v*.225,.23,-.98,.346,.21,.24,0x3b3a59);
    }
    g.box(side*.923,.2,-1.31,.23,2.56,.099,0x243f56);
    g.box(side*.923,.28,-1.242,.053,2.43,.048,0x70d9d2);
    g.box(side*.858,.26,-1.273,.021,2.5,.029,0x50808c);
  }
  g.box(0,.12,-1.48,1.85,2.47,.06,0x384a62);
  g.box(0,2.12,-1.34,1.64,.52,.066,0x12233c);
  sign(g,0,2.276,-1.297,shop?'STUDIO KIM':'WESTKAI',.028,gold,1);
  g.box(0,2.17,-1.278,.49,.012,.03,0x69e8cf);
  const ring=(radius,y,c)=>{
    for(let i=0;i<24;i++){
      const p=j=>[radius*Math.cos(j*Math.PI/12),y,radius*Math.sin(j*Math.PI/12)];
      const middle=[0,y,0];
      g.quad(middle,p(i),p(i+1),middle,c);
    }
  };
  ring(1.12,.014,0x18233c);ring(1.06,.018,gold);ring(1.033,.022,0x27545a);
  ring(.91,.028,0x2b6664);ring(.52,.032,0x21414d);
}

export function fittingStage(view,preview,shop,first,still){
  const stage=closeUp(view,'Studio Kim',g=>backdrop(g,shop),first);
  const {camera,model,eye,canvas}=stage;
  const angle=42*Math.PI/360;
  let prev=0,raf=0,rotation=-.19,target=-.19,at=-5000,paid=-5000,disposed=false;
  let height=3.2,shift=0,rise=0;
  const start=performance.now();
  function size(){
    const frame=canvas.getBoundingClientRect(),slot=preview.getBoundingClientRect();
    if(!slot.height||!frame.height)return;
    const scale=Math.max(2.59/slot.height,1.38/Math.max(1,slot.width));
    height=frame.height*scale;
    shift=((frame.left+frame.right-slot.left-slot.right)*.5)*scale;
    rise=((slot.top+slot.bottom-frame.top-frame.bottom)*.5)*scale;
    prev=0;
  }
  function frame(t){
    if(disposed)return;
    raf=requestAnimationFrame(frame);
    const passed=t-prev,elapsed=(t-start)/1000,purchase=t-paid;
    if(document.hidden || (prev&&passed<(purchase<930||t-at<470?25:55)))return;
    prev=t;
    const ease=still?1:1-Math.exp(-.016*passed);
    rotation+=(target-rotation)*ease;
    const bounce=still?0:Math.max(0,1-Math.abs(t-at-132)/182);
    const action=still?0:Math.sin(Math.min(1,purchase/880)*Math.PI);
    const z=height/(2*Math.tan(angle));
    eye.x=shift;eye.z=z-.13*bounce-.26*action;
    const y=1.07+rise;
    camera.setPosition(shift,y+.44,eye.z);
    camera.lookAt(shift,y,0);
    model.heading=rotation+.24*action;
    model.pose=action>.04?'wave':'idle';
    model.emotion=action>.04?'happy':'neutral';
    model.emotionAge=purchase/1000;
    stage.render(elapsed);
  }
  const resize=new ResizeObserver(size);
  resize.observe(preview);resize.observe(canvas);
  size();frame(start);
  return {
    dress(outfit,buy=false){
      model.outfit=outfit;
      at=performance.now();
      if(buy)paid=at;
    },
    turn(n){target+=n;at=performance.now()-450;},
    dispose(){
      if(disposed)return;
      disposed=true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      stage.dispose();
    }
  };
}

export function mountBoutique(tools,{world,target,effect}){
  const {body,heading,button,node,state:s,close,changed,message,routeButton}=tools;
  const shop=isClothesShop(s),closet=homeLifestyleAction(s)?.id==='home:wardrobe';
  const store=buildingFor('b:1:0:store');
  const still=s.stillCuts||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menu=body.closest('dialog');
  const sets=closet&&s.rating==='brutal'?s.locker.sets.map(outfitSet):[];
  let key=sets.length?'sets':'top',selected=sets.length?0:s.outfit.top,drag=null,busy=false,timer;
  heading.textContent=shop?'Studio Kim':closet?'Kleiderschrank':'Anprobe';
  menu.classList.add('fitting');
  const frame=node('div',null,'wear-stage'),controls=node('section',null,'wear-panel');
  const tabs=node('div',null,'wear-tabs'),grid=node('div',null,'wear-grid');
  const action=node('div',null,'wear-action'),record=node('div',null,'wear-record');
  const balance=node('span'),picked=node('strong'),receipt=node('div',null,'wear-receipt');
  receipt.hidden=true;receipt.setAttribute('role','status');
  frame.setAttribute('aria-label','3D-Anprobe · Zum Drehen ziehen');
  frame.setAttribute('role','group');
  const turns=node('div',null,'wear-turns');
  for(const direction of [-1,1]){
    const turn=button(direction<0?'↶':'↷',()=>stage.turn(direction*Math.PI/2));
    turn.setAttribute('aria-label',direction<0?'Nach links drehen':'Nach rechts drehen');
    turns.append(turn);
  }
  frame.append(turns,receipt);
  record.append(picked,balance);
  controls.append(tabs,grid,record,action);
  body.append(controls,frame);
  const stage=world.fittingRoom(frame,shop,{...s.outfit},still);
  frame.addEventListener('pointerdown',e=>{
    if(drag||e.target.closest('button')||e.button!==0)return;
    frame.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX};
  });
  frame.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    stage.turn((e.clientX-drag.x)*Math.PI*2/frame.clientWidth);
    drag.x=e.clientX;
  });
  frame.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.id)drag=null;});

  const available=i=>key==='sets'||s.clothes[key].includes(i)||key==='accessory'&&i===4;
  const wearingItem=i=>key==='sets'?s.outfit.set===sets[i].id&&s.outfit.shoes===sets[i].shoes&&
    s.outfit.accessory===sets[i].accessory:s.outfit[key]===i&&!(key==='top'&&s.outfit.set);
  function apply(quote){
    const owned=available(selected);
    if(busy || !menu.open || !body.contains(grid) || wearingItem(selected))return;
    if(key==='sets'){
      const first=!s.locker.changed;
      if(!wearSet(s,sets[selected].id))return draw();
      changed();
      draw(true);
      effect?.('select');
      receipt.textContent=first?'✓ Kleiderwechsel geschafft':'✓ Outfit angezogen';
      receipt.hidden=false;
      clearTimeout(timer);
      timer=setTimeout(()=>{receipt.hidden=true;},1800);
      return;
    }
    if(!isClothesShop(s)&&(!owned||homeLifestyleAction(s)?.id!=='home:wardrobe'))return;
    if(!owned&&quote!==shopPrice(s,wardrobePrices[key]))return draw();
    if(!useOutfit(s,key,selected)){message('Hier nicht verfügbar.');return;}
    changed();
    busy=!owned;
    draw(true);
    effect?.(owned?'select':'coin');
    if(!owned){
      receipt.replaceChildren(sample(key,selected),node('span','Gekauft · −$'+quote));
      receipt.hidden=false;
      timer=setTimeout(()=>{receipt.hidden=true;busy=false;updateAction();},still?620:1250);
    }
  }
  function updateAction(){
    action.replaceChildren();
    if(key==='sets'){
      const set=sets[selected];
      picked.textContent=set.name+' · '+OUTFIT_OPTIONS.shoes[set.shoes];
      balance.textContent=(selected+1)+' / '+sets.length;
      if(s.highStreet?.laundry?.top===set.top)action.append(node('span','Jacke in der Wäscherei'));
      else if(wearingItem(selected))action.append(button('Outfit ansehen',close,'shirt','gold'));
      else action.append(button('Outfit anziehen',apply,'shirt','gold'));
      return;
    }
    const name=OUTFIT_OPTIONS[key][selected];
    const owned=available(selected);
    const prize=key==='accessory'&&!owned&&streetGames.find(game=>game.bag===selected);
    const washing=key==='top'&&s.highStreet?.laundry?.top===selected;
    const price=shopPrice(s,wardrobePrices[key]);
    picked.textContent=name+(owned||prize?'':savingLabel(wardrobePrices[key],price));
    balance.textContent='$'+s.money;
    if(washing)action.append(node('span','In der Wäscherei'));
    else if(prize)action.append(button('Zu '+prize.name,()=>target(prize),'pin'));
    else if(wearingItem(selected)){
      if(shop||closet)action.append(button('Outfit ansehen',close,'shirt','gold'));
      else action.append(routeButton({...store.door,id:store.id,name:store.name},'Zum Laden'));
    }else if(shop||owned&&closet){
      const afford=owned||price<=s.money;
      const yes=button(owned?'Anziehen':afford?'Kaufen · $'+price:'Es fehlen $'+(price-s.money),()=>apply(price),'shirt','gold');
      yes.disabled=!afford||busy;
      action.append(yes);
    }else if(owned){
      const flat=buildingFor(s.apartments?.[0]);
      if(flat?.door)action.append(routeButton({...flat.door,id:flat.id,name:flat.name},'Zum Schrank'));
      else action.append(node('span','Am Kleiderschrank anziehen'));
    }else action.append(routeButton({...store.door,id:store.id,name:store.name},'Zum Laden · $'+price));
  }
  function draw(confirmed=false){
    const items=key==='sets'?sets.map(set=>set.name):OUTFIT_OPTIONS[key];
    grid.classList.toggle('wear-sets',key==='sets');
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.slot===key));
    grid.replaceChildren();
    items.forEach((name,i)=>{
      const owned=available(i),wearing=wearingItem(i);
      const reward=key==='accessory'&&!owned&&i>=5;
      const detail=wearing?'An':key==='sets'?OUTFIT_OPTIONS.shoes[sets[i].shoes]:owned?'Im Schrank':reward?'Gewinn':'$'+shopPrice(s,wardrobePrices[key]);
      const b=button('',()=>{
        if(selected===i)return;
        selected=i;
        refresh();
        effect?.('select');
      });
      b.dataset.choice=i;
      if(key==='sets')b.append(setSample(sets[i]));
      else b.append(sample(key,i));
      b.append(node('span',name),node('small',detail));
      b.setAttribute('aria-label',name+' · '+detail);
      b.classList.toggle('wearing',wearing);
      grid.append(b);
    });
    grid.scrollTop=0;
    refresh(confirmed);
  }
  function refresh(confirmed){
    for(const item of grid.children)item.setAttribute('aria-pressed',String(+item.dataset.choice===selected));
    const preview={...s.outfit};
    if(key==='sets'){
      const {top,shoes,accessory,id}=sets[selected];
      Object.assign(preview,{top,shoes,accessory,set:id});
    }else{
      preview[key]=selected;
      if(key==='top')delete preview.set;
    }
    stage.dress(preview,confirmed);
    updateAction();
  }
  for(const [slot,label] of sets.length?[['sets','Outfits'],...groups]:groups){
    const tab=button(label,()=>{
      if(slot===key)return;
      key=slot;selected=slot==='sets'?0:s.outfit[slot];
      draw();
    });
    tab.dataset.slot=slot;
    if(slot==='sets')tab.prepend(sample('top',0,sets[0].color));
    else tab.prepend(sample(slot,slot==='accessory'?1:0));
    tabs.append(tab);
  }
  draw();
  return ()=>{
    clearTimeout(timer);
    stage.dispose();
    menu.classList.remove('fitting');
  };
}
