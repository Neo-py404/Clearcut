// Reuse a single pointer-free label. Only a new speaker or line changes
// the DOM contents. Projection is sampled separately from audio and input.
export function createBubbles(s,world,hud) {
  const bubble=document.createElement('div');
  bubble.id='street-bubble';
  bubble.hidden=true;
  bubble.setAttribute('aria-hidden','true');
  hud.append(bubble);
  let speech, previous, lastText, shape, tip, next=0, px=0, py=0;
  const hide=()=>{
    if(!bubble.hidden)bubble.hidden=true;
    if(previous?.speechBubble)previous.speechBubble=false;
  };
  function speaker(event) {
    if(!event.person || !event.text || event.radio || event.caller)return;
    const actor=world.people.find(a=>a.id===event.person) || s.extraPeople?.find(a=>a.id===event.person);
    if(actor)speech={actor,at:s.time,until:s.time+Math.max(2.4,Math.min(7,event.text.length/13))};
  }

  function draw(blocked,menu) {
    if(speech && (s.time>speech.until || s.time<speech.at || !speech.actor.visible ||
       !world.people.includes(speech.actor) && !s.extraPeople?.includes(speech.actor)))speech=null;
    const chat=s.pavement;
    if(blocked || hud.hidden || s.inCar || s.onTrain || s.busRide || s.swimming || s.defeat ||
       s.arrest || s.emergency || s.film.talking || s.film.keypad || s.handsetOpen ||
       (!speech && (!chat || chat.joined || !chat.speaker || s.interior || s.customCast ||
         !world.people.includes(chat.speaker) || s.time-chat.at<.25)))return hide();
    const actor=speech?.actor || chat.speaker;
    if(!actor.visible || actor.pose==='down' || actor.animal || actor.interior && actor.interior!==s.interior ||
       (actor.x-s.x)**2+(actor.z-s.z)**2>19*19)return hide();
    // For directed lines the full caption is already in the conversation
    // panel or subtitle area. A small animated bubble identifies its owner.
    const text=speech?'':chat.line;
    const changed=actor!==previous || lastText!==text;
    if(!changed && s.time<next && !bubble.hidden)return;
    next=s.time+.04;
    const lift=actor.pose==='sit'?1.61:actor.kind==='child'?1.6:2.09;
    const p=world.projectSpot(actor,lift);
    const x=Math.round(p.x*innerWidth), y=Math.round(p.y*innerHeight)-8;
    // projectSpot and projectActor reuse a vector. Behind the camera, the
    // projected head lies below the chest instead of above it.
    if(x<18 || x>innerWidth-18 || y>innerHeight-68 || y<35 ||
       world.projectActor(actor).y*innerHeight<=y+8)return hide();
    const max=Math.min(216,Math.floor(innerWidth*.44));
    if(changed || !shape || shape.max!==max || shape.mobile!==(innerWidth<650)) {
      if(previous && previous!==actor)previous.speechBubble=false;
      previous=actor;
      lastText=text;
      if(text)bubble.textContent=text;
      else bubble.replaceChildren(document.createElement('i'),document.createElement('i'),document.createElement('i'));
      bubble.classList.toggle('speaking',!text);
      bubble.dataset.person=actor.id;
      bubble.hidden=false;
      shape={w:bubble.offsetWidth,h:bubble.offsetHeight,max,mobile:innerWidth<650};
    }
    const {w,h}=shape;
    let u=Math.max(7,Math.min(innerWidth-7-w,Math.round(x-w/2)));
    let v=y-h;
    if(!speech){
      const face=world.projectSpot(s,1.65);
      const mx=face.x*innerWidth,my=face.y*innerHeight;
      const pad=Math.min(41,innerWidth*.046);
      if(v+h>my-pad && v<my+pad && u+w>mx-pad && u<mx+pad){
        const edge=x<mx?Math.floor(mx-pad)-w:Math.ceil(mx+pad);
        if(edge>6 && edge+w<innerWidth-6 && x-edge>=12 && x-edge<=w-12)u=edge;
      }
    }
    if(menu && v+h+7>menu.y && v<menu.y+menu.h+6 && u<menu.x+menu.w+8 && u+w>menu.x-8) {
      const left=menu.x-w-10, right=menu.x+menu.w+10;
      if(left>=7 && x-left>=12 && x-left<=w-12)u=left;
      else if(right+w<=innerWidth-7 && x-right>=12 && x-right<=w-12)u=right;
      else if(menu.y-y>-28)v=menu.y-h-10;
      else return hide();
    }
    // When the two pedestrians line up in depth, raise the label just
    // above the listener as well. Keep the tail aimed at the nearer face.
    if(!speech){
      const other=world.projectSpot(actor===chat.a?chat.b:chat.a,1.87);
      const ox=other.x*innerWidth,oy=other.y*innerHeight;
      if(ox>u-22 && ox<u+w+22 && oy<v+h+6 && oy>v-50 && oy-h>104)v=Math.round(oy-h-7);
    }
    if(v<8 || x-u<10 || u+w-x<10 || v<102 && (u+w>innerWidth-360 || u<170))return hide();
    if(bubble.hidden || changed || Math.abs(u-px)+Math.abs(v-py)>1) {
      px=u;py=v;
      bubble.style.transform='translate3d('+u+'px,'+v+'px,0)';
      if(tip!==x-u){
        tip=x-u;
        bubble.style.setProperty('--tip',tip+'px');
      }
    }
    if(!actor.speechBubble)actor.speechBubble=true;
    if(bubble.hidden)bubble.hidden=false;
  }
  return {draw,speaker,stop(){speech=null;hide();}};
}
