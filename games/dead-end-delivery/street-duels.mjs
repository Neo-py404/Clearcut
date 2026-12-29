import { injureHero } from './injuries.mjs';
import { civilianTarget, claimWallet } from './neighbours.mjs';
import { canTalkTo } from './street.mjs';
import { dispatchStreetDuel, recordRobbery } from './patrol.mjs';
import { cut } from './moments.mjs';

const callDelay = 1.65;

function callWitness(actor) {
  if (typeof actor?.id !== 'string' || !actor.id || typeof actor.name !== 'string' ||
      !Number.isFinite(actor.x) || !Number.isFinite(actor.z)) return null;
  return {id:actor.id.slice(0,112),name:actor.name.slice(0,80),x:actor.x,z:actor.z,
    adult:true,visible:true};
}

export function saveStreetDuelCall(s) {
  const call = s.streetDuelCall;
  const actor = callWitness(call?.actor);
  if (!actor || !Number.isFinite(call.dispatchAt)) return null;
  return { actor, detain:call.detain === true,
    remaining:Math.max(0,Math.min(callDelay,call.dispatchAt-s.time)) };
}

export function loadStreetDuelCall(saved, time) {
  const actor = callWitness(saved?.actor);
  if (!actor || !Number.isFinite(saved.remaining)) return null;
  return { actor, detain:saved.detain === true,
    dispatchAt:time+Math.max(0,Math.min(callDelay,saved.remaining)) };
}

function canFaceOpponent(s, actor) {
  return civilianTarget(s,actor) && canTalkTo(s,actor) && !s.interior && !s.defeat &&
    !s.detained && !s.arrest && s.knockedAt == null && !s.streetDuelCall;
}

export function beginStreetDuel(s, actor) {
  const pending = s.streetResistance;
  if (!pending || pending.actor !== actor || pending.started || s.time >= pending.until ||
      !canFaceOpponent(s,actor)) return null;
  pending.started = true;
  s.aiming = s.scoped = false;
  s.speed = 0;
  return { kind:'street', opponent:actor, name:actor.name, variant:actor.variant,
    difficulty:s.difficulty, style:pending.profile.style };
}

function leaveFaceOff(s, pending) {
  const {actor} = pending;
  const claim = claimWallet(s,actor,pending);
  delete s.streetResistance;
  delete actor.streetResistance;
  actor.counter = null;
  s.aiming = s.scoped = false;
  s.saveDue = true;
  return claim;
}

function callPatrol(s, actor, detain) {
  const text = detain ? 'Hallo, Polizei? Ich wurde überfallen. Ich bin noch hier.' :
    'Hallo, Polizei? Jemand hat gerade versucht, mich auszurauben.';
  s.streetDuelCall = { actor, detain, dispatchAt:s.time+callDelay };
  if (actor.visible && actor.pose !== 'down' && !actor.interior) {
    if (detain) s.heading = Math.atan2(actor.x-s.x,actor.z-s.z);
    actor.pose = 'phone';
    actor.atEar = true;
    actor.talkUntil = actor.fleeUntil = 0;
    actor.resistUntil = s.time+3.2;
    actor.task = 'Ruft die Polizei';
    cut(s,'street-call',actor,{priority:true});
    s.events.push({type:'subtitle',speaker:actor.name,person:actor.id,text});
  }
}

export function disengageStreetDuel(s, actor) {
  const pending = s.streetResistance;
  if (!pending || pending.actor !== actor || pending.started) return false;
  leaveFaceOff(s,pending);
  callPatrol(s,actor,false);
  return true;
}

// Duel stamina starts at 100 even if the player was already hurt in the city.
// Use the same conversion for the result card and the actual return to play.
export function streetHealthAfter(health,damage) {
  if (!Number.isFinite(damage) || damage <= 0) return health;
  return Math.min(health, Math.max(1,health-Math.round(Math.min(damage,100)*.38)));
}

export function settleStreetDuel(s, opponent, {won=false,fled=false,damage=0} = {}) {
  const pending = s.streetResistance;
  if (!pending?.started || pending.actor !== opponent) return null;
  const canPay = leaveFaceOff(s,pending);
  if (!canPay) return null;
  const outcome = won && !fled ? 'won' : fled ? 'fled' : 'lost';
  if (Number.isFinite(damage) && damage > 0) {
    s.health = streetHealthAfter(s.health,damage);
    injureHero(s,damage>=60?'arm':'bruise',26);
  }
  if (outcome !== 'won') {
    callPatrol(s,opponent,outcome === 'lost');
    return {outcome,amount:0};
  }
  const amount = pending.cash;
  s.money += amount;
  opponent.resistUntil = 0;
  opponent.fleeUntil = s.time+5.4;
  opponent.emotion = 'afraid';
  opponent.emotionAge = 0;
  opponent.reactionUntil = s.time+6;
  opponent.pose = 'run';
  opponent.task = 'Sucht Schutz';
  recordRobbery(s,{name:opponent.name,brave:true,shop:false});
  cut(s,'give-in',opponent,{priority:true});
  s.events.push({type:'subtitle',speaker:opponent.name,person:opponent.id,
    text:`Gut. Hier ist mein Portemonnaie. Lass mich gehen. +$${amount}`});
  return {outcome,amount};
}

export function updateStreetDuel(s) {
  if (s.rating !== 'brutal') {
    delete s.streetDuelCall;
    return;
  }
  const pending = s.streetResistance;
  if (pending && !pending.started && (s.time >= pending.until || !canFaceOpponent(s,pending.actor))) {
    disengageStreetDuel(s,pending.actor);
  }
  const call = s.streetDuelCall;
  if (!call || s.time < call.dispatchAt) return;
  delete s.streetDuelCall;
  delete call.actor.atEar;
  dispatchStreetDuel(s,callWitness(call.actor),{detain:call.detain});
  s.saveDue = true;
}
