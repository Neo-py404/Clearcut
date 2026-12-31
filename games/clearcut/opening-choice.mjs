import {shiftArt} from './shift-art.mjs';

// The first decision belongs to the world. A reload can reopen this prompt,
// but it cannot replay an old movie or credit a second shift.
export function rentChoice(dialog,choose){
  const paths=dialog.querySelectorAll('[data-path]');
  for(const b of paths){
    b.prepend(shiftArt(b.dataset.path==='bank'?'robber':'courier',1));
    b.addEventListener('click',e=>{
      if(!dialog.open||e.timeStamp<openedAt+280)return;
      choose(b.dataset.path);
    });
  }
  let openedAt=0;
  dialog.addEventListener('cancel',event=>event.preventDefault());
  return ()=>{
    if(dialog.open)return;
    openedAt=performance.now();
    dialog.showModal();
    // Retire a held confirm key. Only a focused choice accepts keyboard input.
    const title=dialog.querySelector('h2');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
  };
}
