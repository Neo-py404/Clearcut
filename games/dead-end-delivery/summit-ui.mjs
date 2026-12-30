import {board,random} from './title-pixels.mjs';
import {workIcon} from './shift-art.mjs';
import {airHint,assignmentOf,courseTo,guardsDown,guardCount} from './summit.mjs';

// Keep the close-up on the right half. The phone overlays the title on the
// left and crops the outer edges of the painting in landscape.
export function summitCover(art){
  const b=board(192,72),{image,rect:r,line:l,disk:d,poly:p,glow:g}=b;
  const dark='#101629',shade='#263251',steel='#465475',light='#ffdf97',red='#fa6146',ice='#a7eeed';
  const wood=art==='tracks',villa=art==='skyline';
  const rand=random(villa?440:wood?712:106);
  image.setAttribute('aria-hidden','true');image.className='shift-art';
  b.ramp(0,58,wood?'#162746':villa?'#321b54':'#102452',wood?'#68b5aa':villa?'#ff996b':'#e39d8d',13);
  for(let i=0;i<32;i++)r('#ffffff89',rand(185),rand(27),1+rand(2),1);
  g(126,26,28,wood?ice:light,.39);
  d(wood?ice:light,126,26,18);
  for(let i=0;i<15;i++)r('#ffe0a557',rand(180),rand(17)+15,rand(27)+6);
  for(let j=0;j<2;j++)for(let x=0;x<211;x+=11+rand(16)){
    const y=25+rand(21)+j*10;
    p(j?shade:'#44547e',x-38,66,x,y,x+37,66);
    if(!j)l('#8d90aa',x-7,y+8,x,y,x+6,y+5);
  }
  r(shade,0,62,192,10);
  function fir(x,z,h,ink){
    r(ink,x-1,z-h*.57,3,h*.63);
    for(let j=0;j<3;j++){
      const y=z-h+j*h*.19,w=h*(.13+j*.03);
      p(ink,x,y,x-w,y+h*.47,x+w,y+h*.47);
    }
  }
  if(villa){
    for(let i=0;i<30;i++)fir(38+rand(152),63,10+rand(25),dark);
    p(dark,88,72,107,52,171,49,192,56,192,72);
    r('#5f435b',106,28,51,27);r('#957479',150,26,17,31);
    r(dark,102,26,63,3);r(light,101,25,64);
    r(shade,141,18,23,8);r(dark,137,16,32,3);r('#ef9682',137,16,32);
    r(light,144,20,15,5);r(shade,149,19,1,6);r(shade,154,19,1,6);
    r('#492c52',107,30,37,13);r(light,109,31,32,11);
    for(let i=0;i<4;i++)r('#ad5d5e',111+8*i,31,6,2);
    r(shade,119,30,1,12);r(shade,131,30,1,12);
    r(dark,123,34,4,4);r(dark,121,38,7,6);r('#ff953e',124,38,1,5);
    r(dark,103,43,43,3);r(light,103,43,43);
    l(dark,104,40,145,40);
    for(let i=0;i<8;i++)r(dark,105+i*5,40,1,4);
    r(dark,106,46,36,8);for(let i=0;i<4;i++)r('#ff996b',108+i*8,48,6,5);
    r(light,153,29,9,15);l(shade,157,28,157,44);l(shade,152,36,162,36);
    fir(167,59,43,dark);fir(96,66,22,dark);
    for(const k of [-1,1]){
      l('#fffaddbd',124+17*k,37,124+24*k,37);
      l('#fffaddbd',124,37+15*k,124,37+19*k);
    }
  }else if(wood){
    for(let j=0;j<3;j++){
      for(let x=0;x<193;x+=6+rand(7))fir(x,54+j*8,13+rand(17),['#377780','#214d62','#193145'][j]);
      r('#95edd732',0,49+j*7,192,4);
    }
    for(let i of [86,94,176,182])fir(i,73,39+rand(31),dark);
    p(dark,97,72,99,53,103,45,114,42,119,28,125,24,133,24,144,29,150,43,161,47,168,61,170,72);
    r(dark,121,30,25,19);r('#213248',121,31,18,10);
    p('#733e38',117,40,135,39,138,48,131,53,120,51);
    r(dark,119,40,12,3);r('#b86f4a',120,44,10);r(dark,120,47,12);
    r('#d2fff2',122,35,3,2);r(light,130,35,4,2);l(ice,103,45,114,42,119,28,125,24,133,24);
    p(shade,145,44,159,53,161,70,154,59,155,67,149,58);
    l('#6c777c',112,52,132,59,148,52);r('#682d38',128,58,9,8);r(red,129,59,7,4);
    g(132,60,12,red,.77);r('#ffe5bf',131,60,2,2);
  }else{
    for(let j=0;j<20;j++){
      const y=48+rand(18),x=6+rand(186);
      r(dark,x,y,8,72-y);r(light,x+3,y+3,2);
    }
    p('#ffe6af43',104,38,109,40,91,72,67,72);
    l(dark,87,18,169,15);l(ice,90,17,133,15);r(dark,125,16,4,11);
    p(dark,98,35,108,25,114,23,139,23,151,30,171,26,176,19,181,19,180,32,148,36,142,42,108,42,99,39);
    r(shade,119,26,20,13);p(ice,101,34,109,26,117,26,115,34);
    r('#67adc9',120,27,7,6);r('#67adc9',130,27,7,6);r(red,118,36,26,2);
    l(light,101,32,109,25,118,24);r(light,103,38,5,2);
    l(dark,112,42,112,46,137,46,137,42);l(dark,106,45,107,46,144,46);
    r(red,177,18,4,2);g(179,18,6,red,.55);r(light,178,18,2);
    l('#bcc3d0',122,43,128,53,134,43);r(dark,122,53,13,10);r('#c17050',123,54,11,7);
    r(light,127,54,2,7);r(light,123,57,11,1);
  }
  return image;
}

export function stormOffer(tools,job,launch){
  const {node,button}=tools;
  const offer=button('Sonderflug',launch);
  offer.classList.add('storm-offer');
  offer.replaceChildren(workIcon('rotor'),node('strong',job.title),node('span','+$'+job.pay));
  offer.setAttribute('aria-label',job.title+' starten · '+job.pay+' Dollar');
  return offer;
}

// Supplement the existing objective strip only at the relevant point. This
// never changes camera, weapon, progress, or the player's chosen waypoint.
export function summitHud(parent){
  let marker,icon,copy,iconId,previous,shield;
  function hide(){if(marker&&!marker.hidden)marker.hidden=true;}
  function show(id,label,x,y,ready=false,angle=null){
    if(!marker){
      marker=document.createElement('div');
      marker.id='summit-cue';marker.setAttribute('aria-hidden','true');
      icon=document.createElement('i');copy=document.createElement('span');
      marker.append(icon,copy);parent.append(marker);
    }
    if(iconId!==id){iconId=id;icon.replaceChildren(workIcon(id));}
    if(previous!==label){previous=label;copy.textContent=label;}
    marker.classList.toggle('confirmed',ready);
    marker.classList.toggle('guiding',angle!=null);
    marker.classList.toggle('aligned',angle!=null&&Math.abs(angle)<3);
    if(angle!=null)marker.style.setProperty('--course',angle.toFixed(1)+'deg');
    marker.hidden=false;
    marker.style.left=(x*100).toFixed(2)+'%';
    marker.style.top=(y*100).toFixed(2)+'%';
  }
  return function update(s,world,visible,aim){
    if(shield)shield.hidden=true;
    if(!visible||s.interior||s.journal?.waypoint)return hide();
    const job=assignmentOf(s);
    const t=job?.steps[s.profession.stage];
    if(!t)return hide();
    if(t.air&&s.inCar&&s.rideType==='helicopter'){
      const label=airHint(s,t);
      const radius=t.air==='land'?11:25;
      const gap=Math.hypot(t.x-s.x,t.z-s.z);
      const close=t.air!=='launch'&&gap<=radius;
      const guiding=!close&&t.air!=='launch';
      const bearing=guiding?Math.round(gap)+' m · ':'';
      return show('rotor',bearing+label+' · '+Math.round(s.altitude)+' m',.5,.755,close,
        guiding?courseTo(s,t):null);
    }
    if(!t.tycoon&&!t.beast)return hide();
    const count=guardsDown(s.profession),guarded=t.tycoon&&count<guardCount;
    const actor=guarded?(aim?.sentry!=null?aim:world.people.find(a=>a.visible&&a.sentry!=null)):
      world.people.find(a=>a.visible&&(t.beast?a.beast:a.tycoon));
    if(!actor||s.inCar)return hide();
    const dx=actor.x-s.x,dz=actor.z-s.z,meters=Math.hypot(dx,dz);
    if(meters>(t.beast?36:151))return hide();
    if(t.tycoon&&meters<100)return show('map','Zurück zum Fernrohr',.5,.67);
    if(guarded&&s.scoped){
      const boss=world.people.find(a=>a.tycoon&&a.protected&&a.visible);
      const foot=boss&&world.projectSpot(boss,0);
      if(foot&&foot.x>.14&&foot.x<.86&&foot.y>.18&&foot.y<.76){
        if(!shield){
          shield=document.createElement('span');
          shield.id='summit-shield';
          shield.textContent='Viktor geschützt';
          parent.append(shield);
        }
        shield.hidden=false;
        shield.style.left=(foot.x*100).toFixed(2)+'%';
        shield.style.top=(foot.y*100+3).toFixed(2)+'%';
      }
    }
    const forward=Math.sin(world.cameraBearing)*dx+Math.cos(world.cameraBearing)*dz;
    const p=world.projectSpot(actor,t.beast?3.1:2.13);
    if(forward<0||p.x<.08||p.x>.92||p.y<.11||p.y>.89){
      const side=dx*Math.cos(world.cameraBearing)-dz*Math.sin(world.cameraBearing);
      const turn=p.x>=.08&&p.x<=.92&&forward>0?p.y<.11?'↑':'↓':side>0?'←':'→';
      return show('target',turn+' '+(guarded?'Wachen '+count+'/'+guardCount:t.target),turn==='←'?.25:turn==='→'?.75:.5,
        turn==='↑'?.35:turn==='↓'?.74:.46);
    }
    const locked=aim?.id===actor.id&&(!t.tycoon||s.life.item==='sniper'&&s.scoped);
    const hint=t.beast?'Bigfoot':s.life.item!=='sniper'?'Sniper wählen':!s.scoped?'Visier · 6×':
      guarded?'Wachen '+count+'/'+guardCount:'Viktor · 5/5';
    show('target',hint+' · '+Math.floor(meters)+' m',Math.max(.18,Math.min(.82,p.x)),Math.max(.19,p.y-.028),locked);
    marker.classList.toggle('balcony',!!t.tycoon);
  };
}
