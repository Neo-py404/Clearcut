// Local, unmodified Project Gutenberg editions. Only these three IDs resolve to files.
// Every world saves integer page numbers; the game never stores ebook text in a save.
export const books=[
  {id:22367,name:'Die Verwandlung',writer:'Franz Kafka',type:'Erzählung',year:1915,first:/^[ \t]*I\.$/m,art:'bug'},
  {id:74008,name:'Der Schimmelreiter',writer:'Theodor Storm',type:'Novelle',year:1888,first:/^Was ich zu/m,art:'sea'},
  {id:77182,name:'Wilhelm Tell',writer:'Friedrich Schiller',type:'Schauspiel',year:1804,first:/^[ \t]*Personen[.:]?$/m,art:'alp'}
];
export function loadReading(raw){
  const pages={};
  for(const {id} of books) {
    const page=raw?.pages?.[id];
    if(Number.isSafeInteger(page)&&page>=0&&page<2000)pages[id]=page;
  }
  return {pages,night:raw?.night===true,large:raw?.large===true};
}

// Split at paragraph or word boundaries, with stable page numbers as text size changes.
export function paginate(text,book){
  const all=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const start=all.indexOf('*** START OF THE PROJECT GUTENBERG EBOOK');
  const end=all.indexOf('*** END OF THE PROJECT GUTENBERG EBOOK');
  if(start<0||end<=start||!all.includes('START: FULL LICENSE'))throw Error('Incomplete local edition');
  const raw=all.slice(all.indexOf('\n',start),end).trim();
  const pos=raw.search(book.first);
  const body=raw.slice(pos<0?0:pos).trim();
  const pages=[],sections=[];
  let page='';
  const finish=()=>{if(page.trim())pages.push(page.trim());page='';};
  for(let paragraph of body.split(/\n\s*\n/)){
    paragraph=paragraph.trim();
    if(!paragraph)continue;
    const chapter=paragraph.match(/^(I{1,3}\.|(?:Erster|Zweiter|Dritter|Vierter|Fünfter) Aufzug\.)(?=\n|$)/);
    if(chapter){
      finish();sections.push({page:pages.length,label:chapter[0]});
    }
    if(book.art!=='alp')paragraph=paragraph.replace(/\s*\n\s*/g,' ');
    while(paragraph.length){
      if(page&&page.length+paragraph.length>1160&&page.length>540)finish();
      const cap=1160-page.length;
      let rest=paragraph;
      if(paragraph.length>cap){
        let split=Math.max(paragraph.lastIndexOf('. ',cap),paragraph.lastIndexOf('! ',cap),paragraph.lastIndexOf('? ',cap),paragraph.lastIndexOf('\n',cap));
        if(split<cap*.53)split=paragraph.lastIndexOf(' ',cap);
        split=split<=0?cap:split+1;
        rest=paragraph.slice(0,split);
      }
      page+=(page?'\n\n':'')+rest.trimEnd();
      paragraph=paragraph.slice(rest.length).trimStart();
      if(paragraph)finish();
    }
  }
  finish();
  if(!pages.length)throw Error('Empty edition');
  return {pages,sections};
}

const make=(tag,cls,value)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(value!=null)n.textContent=value;
  return n;
};
function key(label,press,cls='lib-key'){
  const b=make('button',cls,label);
  b.type='button';
  b.addEventListener('click',press);
  return b;
}
export function mountLibrary({body,state,heading,changed},ctx){
  const prefs=state.reading??=loadReading();
  let active=null,abort=null,turn=null;
  function shelf(){
    active=null;
    turn=null;
    abort?.abort();
    heading.textContent=state.jail?'Gefängnisbibliothek':'Westkai liest';
    const grid=make('div','lib-shelf');
    for(const book of books){
      const b=key('',()=>read(book),'lib-tile');
      b.dataset.book=book.id;
      const cover=make('div','lib-cover lib-'+book.art);
      cover.append(make('span','',book.writer),make('strong','',book.name),make('i','lib-print'),make('small','',book.type+' · '+book.year));
      const at=prefs.pages[book.id];
      b.append(cover,make('span','lib-open',at==null?'Lesen  ›':'Weiter auf Seite '+(at+1)+'  ›'));
      grid.append(b);
    }
    body.replaceChildren(grid,make('p','lib-note','Vollständige Ausgaben von Project Gutenberg · Dein Lesezeichen bleibt in dieser Welt gespeichert.'));
    body.scrollTop=0;
  }
  async function read(book){
    abort?.abort();
    const request=abort=new AbortController();
    const cancel=key('Bücherregal',shelf);
    heading.textContent=book.name;
    body.replaceChildren(cancel,make('p','lib-note','Buch wird geöffnet …'));
    try{
      const resp=await fetch('./assets/books/pg'+book.id+'.txt',{signal:request.signal});
      if(!resp.ok)throw Error('Missing local book');
      const edition=paginate(await resp.text(),book);
      if(request.signal.aborted)return;
      active=book;
      reader(book,edition,cancel);
    }catch{
      if(request.signal.aborted)return;
      body.replaceChildren(cancel,make('p','lib-note','Diese Ausgabe ist gerade nicht verfügbar.'),key('Erneut öffnen',()=>read(book)));
    }
  }
  function reader(book,{pages,sections},cancel){
    const wrap=make('div','lib-reader');
    const bar=make('div','lib-row');
    const sheet=make('article','lib-paper');
    sheet.tabIndex=0;
    sheet.setAttribute('aria-label',book.name);
    let index=Math.min(prefs.pages[book.id]??0,pages.length-1);
    const night=key('Nacht',()=>{prefs.night=!prefs.night;style();changed();});
    const large=key('A⁺',()=>{prefs.large=!prefs.large;style();changed();});
    large.setAttribute('aria-label','Grosse Schrift');
    const style=()=>{
      sheet.classList.toggle('night',prefs.night);
      sheet.classList.toggle('large',prefs.large);
      large.setAttribute('aria-pressed',String(prefs.large));
      night.setAttribute('aria-pressed',String(prefs.night));
    };
    const jump=make('select','lib-key');
    jump.setAttribute('aria-label','Zu Seite springen');
    for(let i=0;i<pages.length;i++){
      const entry=sections.find(x=>x.page===i);
      jump.add(new Option((i+1)+' / '+pages.length+(entry?' · '+entry.label:''),String(i)));
    }
    jump.addEventListener('change',()=>go(Number(jump.value)));
    const controls=make('div','lib-row');
    const prev=key('‹ Zurück',()=>go(index-1));
    const next=key('Weiter ›',()=>go(index+1));
    const source=make('a','lib-source','Originaltext & Lizenz · Project Gutenberg #'+book.id);
    source.href='./assets/books/pg'+book.id+'.txt';
    source.target='_blank';
    source.rel='noopener';
    const find=make('input','lib-find');
    find.type='search';
    find.placeholder='Im Buch suchen';
    find.setAttribute('aria-label',find.placeholder);
    find.maxLength=70;
    const search=make('form','lib-search');
    const result=make('span','lib-result');
    result.setAttribute('role','status');
    const visit=make('button','lib-key','Finden');
    visit.type='submit';
    search.append(find,visit,result);
    search.addEventListener('submit',e=>{
      e.preventDefault();
      const query=find.value.trim().toLocaleLowerCase('de');
      if(!query){go(index);return;}
      const matches=[];
      pages.forEach((s,i)=>{if(s.toLocaleLowerCase('de').includes(query))matches.push(i);});
      if(!matches.length){result.textContent='Kein Treffer';return;}
      const target=matches.find(i=>i>index)??matches[0];
      go(target,query);
      result.textContent=matches.length===1?'1 Seite':matches.length+' Seiten';
    });
    function go(n,query){
      if(n<0||n>=pages.length||book!==active)return;
      index=n;
      sheet.replaceChildren();
      // The Schiller transcript marks emphasis with paired + and =.
      // Preserve the supplied edition, removing printer marks only for display.
      const value=book.art==='alp'?pages[n].replace(/([+=])([^+=\n]+)\1/g,'$2'):pages[n];
      const hit=query?value.toLocaleLowerCase('de').indexOf(query):-1;
      const mark=make('mark','',hit<0?'':value.slice(hit,hit+query.length));
      if(hit<0)sheet.textContent=value;
      else sheet.append(value.slice(0,hit),mark,value.slice(hit+query.length));
      jump.value=String(n);
      prev.disabled=n===0;
      next.disabled=n===pages.length-1;
      sheet.scrollTop=0;
      if(hit>=0)sheet.scrollTop=Math.max(0,mark.offsetTop-sheet.clientHeight/3);
      if(!query)result.textContent='';
      if(prefs.pages[book.id]!==n){prefs.pages[book.id]=n;changed();}
    }
    turn=dir=>go(index+dir);
    bar.append(cancel,night,large);
    controls.append(prev,jump,next);
    wrap.append(bar,search,sheet,controls,source);
    body.replaceChildren(wrap);
    body.scrollTop=0;
    style();go(index);
    ctx.effect?.('zip');
  }
  const pageKey=e=>{
    if(!turn||e.defaultPrevented||e.target.closest('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    e.preventDefault();turn(e.key==='ArrowRight'?1:-1);
  };
  body.addEventListener('keydown',pageKey);
  shelf();
  return ()=>{active=null;abort?.abort();body.removeEventListener('keydown',pageKey);};
}
