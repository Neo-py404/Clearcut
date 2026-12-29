import { pocketLogo } from './pocket-art.mjs';

const tracks = {
  signal: { title:'Signalfolge', description:'Merke dir den Funkcode und gib ihn in derselben Reihenfolge ein.', max:25 },
  relay: { title:'Kaikurier', description:'Sammle Pakete und wechsle vor den Sperren die Spur.', max:100 }
};

export function loadPocketScores(raw) {
  const score = key => {
    const value = raw?.[key];
    return Number.isFinite(value) ? Math.min(tracks[key].max, Math.max(0, Math.floor(value))) : 0;
  };
  return { signal:score('signal'), relay:score('relay') };
}

export function mountPocketArcade(ui, selected) {
  const {state,body,node,button,panel,heading,changed} = ui;
  const app = node('section',null,'pocket-arcade');
  const scores = state.pocket ??= loadPocketScores();
  body.append(app);
  const track = Object.hasOwn(tracks, selected) ? tracks[selected] : null;
  if (!track) {
    app.classList.add('pocket-shelf');
    for (const [id,game] of Object.entries(tracks)) {
      const play = button('',()=>panel('arcade',id),null,'pocket-cartridge');
      const details = node('span',null,'pocket-cartridge-copy');
      details.append(node('strong',game.title),node('span',game.description),
        node('small',scores[id] ? 'Rekord · '+scores[id] : 'Noch kein Rekord'));
      play.append(pocketLogo(id),details,node('span','›','pocket-chevron'));
      play.setAttribute('aria-label',game.title);
      app.append(play);
    }
    return;
  }

  heading.textContent = track.title;
  app.dataset.track = selected;
  const stats = node('div',null,'pocket-stats');
  const points = node('b','0');
  const best = node('b',String(scores[selected]));
  const progress = node('b','–');
  for (const [label,value] of [['Punkte',points],['Rekord',best],['Runde',progress]]) {
    const stat = node('span',label);
    stat.append(value);
    stats.append(stat);
  }
  const screen = node('div',null,'pocket-screen');
  const status = node('p',track.description,'pocket-feedback');
  status.setAttribute('role','status');
  const controls = node('div',null,'pocket-controls');
  const start = button('Spielen',()=>begin(),null,'pocket-start');
  app.append(stats,screen,status,controls,start);

  let clock = 0, frame = 0, previous = 0, running = false, score = 0;
  const say = (copy, mood = '') => {
    if (status.textContent !== copy) status.textContent = copy;
    status.dataset.mood = mood;
  };
  const tally = amount => { score += amount; points.textContent = score; };
  function round(step, total) { progress.textContent = step+'/'+total; }
  function end(copy, mood) {
    running = false;
    cancelAnimationFrame(frame);
    if (score > scores[selected]) {
      scores[selected] = score;
      best.textContent = score;
      changed();
      copy += ' Neuer Rekord!';
    }
    say(copy,mood);
    start.textContent = 'Noch einmal';
    start.hidden = false;
    start.focus({preventScroll:true});
  }

  const uiGame = {screen,controls,node,button,say,tally,round,end,isRunning:()=>running};
  const game = selected === 'signal' ? signalGame(uiGame) : relayGame(uiGame);
  function animate(now) {
    if (!running) return;
    clock += document.hidden ? 0 : Math.max(0, Math.min(85, now - previous));
    previous = now;
    game.tick(clock);
    if (running) frame = requestAnimationFrame(animate);
  }
  function begin() {
    if (running) return;
    clock = score = 0;
    tally(0);
    running = true;
    start.hidden = true;
    game.begin();
    app.tabIndex = -1;
    app.focus({preventScroll:true});
    previous = performance.now();
    frame = requestAnimationFrame(animate);
  }
  function keydown(event) {
    if (!running || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!game.keys.includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) game.key(event.key);
  }
  body.addEventListener('keydown',keydown);
  return () => {
    running = false;
    cancelAnimationFrame(frame);
    body.removeEventListener('keydown',keydown);
  };
}

function signalGame({screen,controls,node,button,say,tally,round,end,isRunning}) {
  const keys = ['1','2','3','4'];
  const lanterns = keys.map(key=>node('span',key,'pocket-lantern'));
  const console = node('div',null,'pocket-signal');
  const lights = node('div',null,'pocket-lights');
  const code = node('span','Funk aus','pocket-code');
  const meters = node('div',null,'pocket-meters');
  meters.setAttribute('aria-hidden','true');
  lights.append(...lanterns);
  console.append(meters,lights,code);
  screen.append(console);
  const inputs = keys.map((key,index)=>button(key,()=>pick(index),null,'pocket-key'));
  for (const [index,input] of inputs.entries()) input.setAttribute('aria-keyshortcuts',keys[index]);
  controls.append(...inputs);
  let sequence, length, cursor, phase, since, now, flash, feedback;
  const setInput = active => { for (const input of inputs) input.disabled = !active; };
  function light(index, kind = '') {
    for (const [i,lamp] of lanterns.entries()) {
      const lit = i === index ? kind : '';
      if (lamp.dataset.lit !== lit) lamp.dataset.lit = lit;
    }
  }
  function play(at) {
    cursor = 0;
    phase = 'listen';
    since = at;
    round(length - 2,5);
    setInput(false);
    code.textContent = 'Empfang';
    say('Auf den Funkcode achten.');
  }
  function pick(index) {
    if (!isRunning() || phase !== 'input') return;
    if (index !== sequence[cursor]) {
      setInput(false);
      light(index,'bad');
      code.textContent = 'Signal verloren';
      const received = sequence.slice(0,length).map(item=>keys[item]).join(' · ');
      end('Der Funkcode war '+received+'.','bad');
      return;
    }
    tally(1);
    cursor++;
    flash = index;
    feedback = now + 165;
    code.textContent = cursor+' / '+length;
    light(index,'yes');
    if (cursor < length) return;
    if (length === sequence.length) {
      setInput(false);
      code.textContent = 'Verbindung steht';
      end('Alle fünf Funkcodes empfangen.','good');
      return;
    }
    setInput(false);
    phase = 'breath';
    since = now;
    say('Funkcode bestätigt.','good');
  }
  setInput(false);
  return {
    keys,
    key:key=>pick(keys.indexOf(key)),
    begin() {
      sequence = Array.from({length:7},()=>Math.floor(Math.random()*4));
      now = flash = feedback = 0;
      length = 3;
      light(-1);
      play(0);
    },
    tick(clock) {
      now = clock;
      if (phase === 'listen') {
        const age = Math.max(0,clock-since-480);
        const beat = Math.floor(age/690);
        const open = clock-since >= 480 && age%690 < 480;
        if (beat >= length) {
          light(-1);
          phase = 'input';
          code.textContent = '0 / '+length;
          say('Code eingeben · Tasten 1–4.');
          setInput(true);
        } else {
          light(open ? sequence[beat] : -1,'yes');
          const readout = open ? 'Kanal '+keys[sequence[beat]] : 'Empfang';
          if (code.textContent !== readout) code.textContent = readout;
        }
      } else if (phase === 'input') {
        light(now < feedback ? flash : -1,'yes');
      } else if (phase === 'breath' && now - since > 850) {
        length++;
        light(-1);
        play(now);
      }
    }
  };
}

const laneKeys = ['1','2','3','ArrowLeft','ArrowRight'];
const waveCount = 10;

function relayGame({screen,controls,node,button,say,tally,round,end,isRunning}) {
  const canvas = node('canvas',null,'pocket-course');
  canvas.width = 216;
  canvas.height = 116;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Drei Spuren am Kai');
  const paint = canvas.getContext('2d');
  const shield = node('p','♥ ♥ ♥','pocket-shield');
  shield.setAttribute('aria-label','3 Reserven');
  screen.append(canvas,shield);
  const names = ['Links','Mitte','Rechts'];
  const inputs = names.map((name,index)=>button(name,()=>move(index),null,'pocket-key'));
  for (const [index,input] of inputs.entries()) input.setAttribute('aria-keyshortcuts',String(index+1));
  controls.append(...inputs);
  let lane = 1, wave = 0, life = 3, since = 0, parcel = 1, block = 0, feedback = '';
  const setInput = active => { for (const input of inputs) input.disabled = !active; };
  function move(next) {
    if (!isRunning()) return;
    lane = Math.max(0,Math.min(2,next));
    for (const [index,input] of inputs.entries()) input.setAttribute('aria-pressed',String(index === lane));
  }
  function nextWave(at) {
    since = at;
    round(wave+1,waveCount);
    say('Paket '+names[parcel].toLowerCase()+' · Sperre '+names[block].toLowerCase());
  }
  function rect(color,x,y,w,h) {
    paint.fillStyle = color;
    paint.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function draw(proportion) {
    if (!paint) return;
    rect('#222746',0,0,216,116);
    rect('#ffe1a9',165,13,14,14);
    rect('#c78973',0,19,216,18);
    rect('#a06d72',0,23,216,12);
    for (let i=0;i<15;i++) {
      const height = 5 + (i*17)%13;
      rect('#2f3049',i*15,36-height,12,height);
      rect('#ffd386',i*15+4,33-height,2,2);
    }
    const wobble = Math.floor(proportion*18);
    for (let y=35;y<116;y++) {
      const scale = (y-35)/81;
      const edge = 57 - scale*48;
      rect('#20213a',edge,y,216-edge*2,1);
      rect(y%7<3 ? '#f4a974':'#8c5e6b',edge-3,y,3,1);
      rect(y%7<3 ? '#f4a974':'#8c5e6b',216-edge,y,3,1);
      if ((y+wobble)%14<5) {
        rect('#776c89',90-16*scale,y,2,1);
        rect('#776c89',125+16*scale,y,2,1);
      }
    }
    const y = 37 + 63*proportion;
    const width = 6 + 13*proportion;
    const position = track => 108 + (track-1)*(18+45*proportion);
    const px = position(parcel), bx = position(block);
    rect('#bf7942',px-width/2,y-width*.74,width,width*.74);
    rect('#ffda79',px-width/2,y-width*.8,width,width*.56);
    rect('#fff0bb',px-1,y-width*.8,3,width*.68);
    rect('#f86a67',bx-width/2,y-width*.65,width,width*.65);
    rect('#ffdbe1',bx-width/2,y-width*.54,width,width*.15);
    rect('#d84560',bx-width/2,y-width*.22,width,width*.22);
    const x = 108 + (lane-1)*63;
    const color = feedback === 'bad' ? '#ff7276' : '#8ff6cb';
    rect('#181229',x-13,99,26,8);
    rect(color,x-9,92,18,8);
    rect(color,x-5,85,10,15);
    rect('#2e6e83',x-4,87,8,4);
    rect('#ffe1a9',x-8,94,3,3);
    rect('#ffe1a9',x+5,94,3,3);
    if (feedback === 'good') {
      rect('#ffe4a8',x-15,87,4,4);
      rect('#ffe4a8',x+12,84,3,6);
    }
  }
  setInput(false);
  draw(0);
  return {
    keys:laneKeys,
    key:key=>move(key === 'ArrowLeft' ? lane-1 : key === 'ArrowRight' ? lane+1 : Number(key)-1),
    begin() {
      life = 3;
      wave = block = 0;
      parcel = 1;
      feedback = '';
      shield.textContent = '♥ ♥ ♥';
      shield.setAttribute('aria-label','3 Reserven');
      setInput(true);
      move(1);
      nextWave(0);
      draw(0);
    },
    tick(at) {
      const duration = 1850 - wave*65;
      const age = at-since;
      if (age < duration) { draw(age/duration); return; }
      if (!feedback) {
        if (lane === block) {
          life--;
          shield.textContent = Array.from({length:3},(_,i)=>i<life?'♥':'♡').join(' ');
          shield.setAttribute('aria-label',life+' Reserven');
          say('Sperre erwischt.','bad');
          feedback = 'bad';
        } else if (lane === parcel) {
          tally(10);
          say('Paket gesichert · +10','good');
          feedback = 'good';
        } else {
          say('Paket verpasst.');
          feedback = 'miss';
        }
        draw(1);
      }
      if (age < duration+390) return;
      wave++;
      if (!life || wave === waveCount) {
        setInput(false);
        end(life ? 'Ziel am Kai erreicht.' : 'Alle Reserven verbraucht.',life ? 'good' : 'bad');
        return;
      }
      feedback = '';
      parcel = (parcel + 1 + Math.floor(Math.random()*2))%3;
      block = (parcel + 1 + Math.floor(Math.random()*2))%3;
      nextWave(at);
    }
  };
}
