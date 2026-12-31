import { icon } from './ui-art.mjs';
// New worlds are local and per mode. The former slot-four archive, global
// preferences, album and saves in the other mode are never replacement targets.
export function worldName(value){
  if(typeof value!=='string')return '';
  // Imported saves may have control characters or bidirectional overrides.
  const plain=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ');
  return Array.from(plain.trim().replace(/\s+/g,' ')).slice(0,24).join('').trim();
}

export const difficultyOf=value=>['easy','normal','hard'].includes(value)?value:'normal';

// The last successful save is a preference, never a new save file. A link
// to a particular world has priority, as do legacy city bookmarks.
export const recentKey=night=>'studyflow-westkai-recent-'+(night?'night':'day');
export function preferredWorld(params,night,slotKey,read){
  const requested=params.get('slot');
  if(/^[1-4]$/.test(requested))return requested;
  if(params.get('stadt')==='lichtbrueck')return '4';
  try{
    const last=read(recentKey(night));
    if(/^[1-4]$/.test(last)&&JSON.parse(read(slotKey(night,last)))?.version===1)return last;
  }catch{ /* In private mode the browser may reject even storage reads. */ }
  return '1';
}

export function readWorlds(storage,slotKey,night){
  return Array.from({length:4},(_,i)=>{
    const number=String(i+1), key=slotKey(night,number);
    const raw=storage.getItem(key), manual=storage.getItem(key+'-manual');
    let data;
    try { data=JSON.parse(raw); } catch { /* Show an explicit recovery label. */ }
    return {key,number,night,raw,manual,data,used:raw!==null||manual!==null};
  });
}

export function replaceWorld(storage,slotKey,snapshot,fresh){
  const {key,night,number,raw,manual}=snapshot;
  if(!/^[1-4]$/.test(number)||slotKey(night,number)!==key||fresh?.version!==1||
    fresh.film?.scene!==(night?'ward':'shift'))throw Error('Invalid new world');
  if(storage.getItem(key)!==raw||storage.getItem(key+'-manual')!==manual)return false;
  // setItem replaces atomically, so quota errors cannot erase a previous save.
  // Keep the original in memory until the optional manual save is removed too.
  const next=JSON.stringify(fresh);
  storage.setItem(key,next);
  if(manual!==null){
    try { storage.removeItem(key+'-manual'); }
    catch(error){
      if(storage.getItem(key)===next){
        if(raw===null)storage.removeItem(key);
        else storage.setItem(key,raw);
      }
      throw error;
    }
  }
  return true;
}

export function worldChooser({opener,dialog,slots,slotKey,scenes,nightMode,prepare,launch}){
  const get=id=>dialog.querySelector('#world-'+id);
  const list=get('list'),proceed=get('proceed'),cancel=get('cancel'),note=get('note'),name=get('name');
  let choice=null;
  function describe(slot){
    if(!slot.used)return 'Freier Platz';
    if(slot.raw===null)return 'Manuelle Sicherung';
    if(slot.data?.version!==1)return 'Unbekannter Spielstand';
    const scene=slot.data.film?.scene;
    const stage=scene==='free'?'Freies Spiel':scenes[scene]?.[1]||(slot.night?'Westkai':'Pizzaschicht');
    const cash=Number.isFinite(slot.data.money)?' · $'+Math.floor(slot.data.money):'';
    return stage+cash;
  }
  function choose(slot){
    choice=slot;
    for(const button of list.children)button.setAttribute('aria-pressed',String(button.value===slot?.number));
    proceed.hidden=!choice;
    if(!choice){
      note.textContent='Alle vier Plätze sind belegt. Wähle die Welt, die du ersetzen möchtest.';
      return;
    }
    const discards=slot.manual!==null?' samt manueller Sicherung':'';
    const old=worldName(slot.data?.worldName);
    note.textContent=slot.used?'Welt '+slot.number+(old?' «'+old+'»':'')+discards+' wird endgültig gelöscht. Die anderen Welten bleiben erhalten.':
      'Deine neue Welt startet auf Platz '+slot.number+'.';
    proceed.textContent=slot.used?'Welt '+slot.number+' löschen und neu starten':'Auf Platz '+slot.number+' starten';
    proceed.classList.toggle('danger',slot.used);
  }
  function show(stale=false){
    const night=nightMode();
    if(!stale)name.value='';
    get('mode').textContent='Westkai  /  '+(night?'Brutal':'Kinderfreundlich');
    list.replaceChildren();
    try {
      const worlds=readWorlds(window.localStorage,slotKey,night);
      for(const slot of worlds){
        const button=document.createElement('button');
        button.className='world-option';
        button.value=slot.number;
        button.type='button';
        const num=document.createElement('b'),info=document.createElement('span');
        const title=worldName(slot.data?.worldName);
        num.textContent=title?slot.number+' · '+title:'Welt '+slot.number;
        if(title)num.title=title;
        info.textContent=describe(slot);
        const badge=document.createElement('span');
        badge.className='slot-picture';
        badge.setAttribute('aria-hidden','true');
        badge.dataset.state=slot.used?'occupied':'empty';
        badge.append(icon(slot.used?(night?'moon':'sun'):'add'));
        button.append(badge,num,info);
        button.addEventListener('click',()=>choose(slot));
        list.append(button);
      }
      choose(worlds.find(s=>s.number===slots.value&&!s.used)||worlds.find(s=>!s.used)||null);
      if(stale)note.textContent='Der Spielstand hat sich geändert. Prüfe die Auswahl noch einmal.';
    } catch {
      proceed.hidden=true;choice=null;
      note.textContent='Kein Zugriff auf die lokalen Welten. Bitte prüfe den Browserspeicher.';
    }
    if(!dialog.open)dialog.showModal();
    cancel.focus({preventScroll:true});
  }
  opener.addEventListener('click',()=>show());
  cancel.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{choice=null;list.replaceChildren();});
  proceed.addEventListener('click',()=>{
    if(!choice||!dialog.open||choice.night!==nightMode())return;
    const selected=choice;
    let fresh;
    try {
      fresh=prepare(selected.night,worldName(name.value));
      if(!replaceWorld(window.localStorage,slotKey,selected,fresh.save)){show(true);return;}
    }catch{
      note.textContent='Neue Welt konnte nicht gespeichert werden. Prüfe den freien Speicherplatz.';
      return;
    }
    dialog.close();
    launch(selected.number,fresh.state);
  });
}

