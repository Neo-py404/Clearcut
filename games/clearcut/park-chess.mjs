// A separate, untimed board. White sits at the bottom, a8 = 0.
const back=[4,2,3,5,6,3,2,4];
const value=[0,100,315,330,500,900,0];
const glyph=' ♟♞♝♜♛♚';
const names=['','Bauer','Springer','Läufer','Turm','Dame','König'];
const square=i=>'abcdefgh'[i%8]+(8-(i>>3));
const diagonal=[[1,1],[1,-1],[-1,-1],[-1,1]],straight=[[1,0],[-1,0],[0,1],[0,-1]];
const directions=[[],[],[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],
  diagonal,straight,straight.concat(diagonal),straight.concat(diagonal)];
const inside=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
export function newBoard(){
  return {b:[...back.map(x=>-x),...Array(8).fill(-1),...Array(32).fill(0),...Array(8).fill(1),...back],
    side:1,castle:15,ep:-1,quiet:0};
}
function attacked(b,i,by){
  const x=i%8,y=i>>3;
  for(const dx of [-1,1])if(inside(x+dx,y+by)&&b[i+8*by+dx]===by)return true;
  for(const [dx,dy] of directions[2])if(inside(x+dx,y+dy)&&b[i+8*dy+dx]===2*by)return true;
  for(const [dx,dy] of directions[5]){
    for(let n=1;inside(x+n*dx,y+n*dy);n++){
      const p=by*b[i+n*(8*dy+dx)];
      if(!p)continue;
      if(p===5||p===(dx&&dy?3:4)||p===6&&n===1)return true;
      break;
    }
  }
  return false;
}
export const inCheck=({b,side})=>attacked(b,b.indexOf(6*side),-side);
const rights={0:8,4:12,7:4,56:2,60:3,63:1};
export function playMove(pos,{from,to,promotion}){
  const {side}=pos,b=pos.b.slice(),piece=Math.abs(b[from]),target=b[to];
  if(piece===1&&to===pos.ep)b[to+side*8]=0;
  if(piece===6&&Math.abs(to-from)===2){
    const dir=Math.sign(to-from);
    b[from+(dir>0?3:-4)]=0;b[from+dir]=4*side;
  }
  b[to]=promotion?side*promotion:b[from];b[from]=0;
  return {b,side:-side,castle:pos.castle&~(rights[from]|rights[to]),
    ep:piece===1&&Math.abs(to-from)===16?(to+from)/2:-1,quiet:target||piece===1?0:pos.quiet+1};
}
export function moves(pos){
  const {b,side}=pos,result=[];
  for(let from=0;from<64;from++){
    const p=b[from]*side;
    if(p<=0)continue;
    const x=from%8,y=from>>3;
    function add(to){
      const move={from,to},next=playMove(pos,move);
      if(attacked(next.b,next.b.indexOf(6*side),-side))return;
      if(p===1&&(to<8||to>=56)){
        for(const promotion of [5,4,3,2])result.push({...move,promotion});
      }else result.push(move);
    }
    if(p===1){
      const next=from-side*8;
      if(!b[next]){
        add(next);
        if(y===(side===1?6:1)&&!b[next-side*8])add(next-side*8);
      }
      for(const dx of [-1,1])if(inside(x+dx,y-side)&&(side*b[next+dx]<0||next+dx===pos.ep))add(next+dx);
      continue;
    }
    for(const [dx,dy] of directions[p]){
      for(let n=1;inside(x+n*dx,y+n*dy);n++){
        const to=from+n*(8*dy+dx);
        if(b[to]*side>=1)break;
        add(to);
        if(p===2||p===6||b[to])break;
      }
    }
    if(p===6&&from===(side===1?60:4)&&!inCheck(pos)){
      for(const dir of [-1,1]){
        const rook=from+(dir>0?3:-4);
        if((pos.castle&rights[rook])&&b[rook]===4*side&&!b[from+dir]&&!b[from+2*dir]&&
          (dir>0||!b[from-3])&&!attacked(b,from+dir,-side))add(from+2*dir);
      }
    }
  }
  return result;
}
// Mira favours activity, Kurt also looks for the strongest reply.
export function reply(pos,options,hard){
  let best=-Infinity,pick;
  for(const m of options){
    const after=playMove(pos,m);
    const check=inCheck(after);
    let score=value[Math.abs(pos.b[m.to])]+(m.promotion?value[m.promotion]-100:0)+
      (check?35:0)-3*(Math.abs(m.to%8-3.5)+Math.abs((m.to>>3)-3.5))+Math.random()*(hard?9:46);
    if(hard||check){
      const answers=moves(after);
      if(!answers.length&&check)return m;
      let loss=0;
      for(const r of answers)loss=Math.max(loss,value[Math.abs(after.b[r.to])]+(r.promotion?800:0));
      if(hard)score-=loss;
    }
    if(score>best){best=score;pick=m;}
  }
  return pick;
}

export function mountParkChess(container,{game,complete}){
  let pos=newBoard(),legal=moves(pos),selected=-1,count=0,timer,closed=false,previous;
  const repeats=new Map();
  const el=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
  const root=el('section','park-match'),board=el('div','garden-chess'),aside=el('div','park-notes');
  const status=el('p',''),promote=el('div','park-promote');
  status.setAttribute('role','status');
  aside.append(el('strong','',game.name+' · $'+game.reward+' bei Sieg'),status,promote);
  root.append(board,aside);container.append(root);
  const cells=pos.b.map((_,i)=>{
    const cell=el('button','');
    cell.type='button';
    cell.onclick=()=>{
      if(closed||pos.side!==1)return;
      promote.replaceChildren();
      const picks=legal.filter(m=>m.from===selected&&m.to===i);
      if(picks.length>1){
        status.textContent='Bauern umwandeln';
        for(const m of picks){
          const button=el('button','',names[m.promotion]);
          button.type='button';button.onclick=()=>turn(m);promote.append(button);
        }
        return;
      }
      if(picks.length)return turn(picks[0]);
      selected=pos.b[i]>0&&selected!==i?i:-1;
      paint();
    };
    board.append(cell);return cell;
  });
  function paint(){
    const check=inCheck(pos);
    cells.forEach((cell,i)=>{
      const p=pos.b[i],kind=Math.abs(p);
      cell.textContent=glyph[kind];
      const can=selected!==-1&&legal.some(m=>m.from===selected&&m.to===i);
      cell.className=[((i>>3)+i)%2?'dark':'',p>0?'white':'',i===previous?.to||i===previous?.from?'last':'',
        i===selected?'selected':'',can?'legal':'',check&&p===6*pos.side?'check':''].join(' ');
      cell.setAttribute('aria-label',square(i)+(p?(p>0?' Weiss ':' Schwarz ')+names[kind]:'')+(can?' · Ziel':''));
    });
    status.textContent=(check?'Schach! ':'')+(pos.side<0?game.name+' überlegt …':selected<0?'Du spielst Weiss. Wähle eine Figur.':'Wähle ein markiertes Feld.');
  }
  function turn(m){
    if(closed)return;
    previous=m;pos=playMove(pos,m);selected=-1;legal=moves(pos);
    promote.replaceChildren();paint();
    const key=[pos.side,pos.castle,pos.ep,...pos.b].join(',');
    repeats.set(key,(repeats.get(key)||0)+1);
    if(pos.side<0)count++;
    const rest=pos.b.filter(p=>p&&Math.abs(p)!==6);
    if(!legal.length||pos.quiet>=100||repeats.get(key)>=3||!rest.length||(rest.length===1&&[2,3].includes(Math.abs(rest[0])))){
      closed=true;
      const mate=!legal.length&&inCheck(pos);
      status.textContent=mate?(pos.side<0?'Schachmatt! +$'+game.reward:game.name+' gewinnt durch Matt.'):'Remis. Gut gespielt!';
      if(mate&&pos.side<0)timer=setTimeout(()=>complete({moves:count,text:'Schachmatt! +$'+game.reward}),1050);
      return;
    }
    if(pos.side<0)timer=setTimeout(()=>turn(reply(pos,legal,game.reward>25)),530);
  }
  paint();
  return ()=>{closed=true;clearTimeout(timer);};
}
