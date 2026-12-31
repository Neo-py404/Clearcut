// Drag the same inventory entries as the accessible tap -> slot workflow.
// Pointer capture keeps a second thumb or a release outside the dialog from
// assigning the wrong item. No ghost or document listener survives the menu.
export function bindBeltDrag({box,items,buttons,canPin,choose,assign,art}){
  const panel=box.closest('dialog');
  let drag=null;
  function hit(event){
    return buttons.findIndex(node=>{
      const b=node.getBoundingClientRect();
      return event.clientX>=b.left-2&&event.clientX<=b.right+2&&
             event.clientY>=b.top-3&&event.clientY<=b.bottom+3;
    });
  }
  function finish(event){
    if(!drag||drag.pointer!==event.pointerId)return;
    const {ghost,source,item}=drag;
    const index=ghost&&event.type==='pointerup'?hit(event):-1;
    drag=null;
    if(source.hasPointerCapture(event.pointerId))source.releasePointerCapture(event.pointerId);
    if(!ghost)return;
    ghost.remove();
    box.classList.remove('pin-drag');
    source.classList.remove('lifting');
    for(const b of buttons)b.classList.remove('pin-over');
    // The details pane can grow by a full row when a drink or first-aid
    // item is selected. Never shift the targets under a moving finger.
    choose(item);
    if(index!==-1)assign(index);
  }
  for(const item of items) {
    if(!canPin(item.id))continue;
    const control=item.slot;
    control.classList.add('can-pin');
    control.addEventListener('contextmenu',e=>e.preventDefault());
    control.addEventListener('pointerdown',e=>{
      if(drag||!e.isPrimary||e.button!==0)return;
      drag={pointer:e.pointerId,source:control,item,x:e.clientX,y:e.clientY};
      control.setPointerCapture(e.pointerId);
    });
    control.addEventListener('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(!drag.ghost){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
        box.classList.add('pin-drag');
        control.classList.add('lifting');
        const ghost=document.createElement('span');
        ghost.setAttribute('aria-hidden','true');
        ghost.className='pin-ghost';
        ghost.append(art(item.id));
        box.append(ghost);
        drag.ghost=ghost;
      }
      e.preventDefault();
      const index=hit(e);
      for(let i=0;i<buttons.length;i++)buttons[i].classList.toggle('pin-over',index===i);
      // A transformed dialog is the containing block during the opening animation.
      const rect=panel.getBoundingClientRect();
      const relative=getComputedStyle(panel).transform!=='none';
      const x=e.clientX-(relative?rect.left:0),y=e.clientY-(relative?rect.top:0);
      drag.ghost.style.transform='translate3d('+Math.round(x-26)+'px,'+Math.round(y-61)+'px,0)';
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])control.addEventListener(event,finish);
  }
}
