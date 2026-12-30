// A single public reputation for all districts. Relationship history stays
// personal, so a good reputation never erases what happened to a character.
export function trustScore(s) {
  const value=s?.life?.reputation;
  return Number.isFinite(value)?Math.max(0,Math.min(100,Math.trunc(value))):45;
}

export function changeTrust(s,amount,reason='') {
  if(!s?.life||!Number.isFinite(amount))return 0;
  const before=trustScore(s),after=Math.min(100,Math.max(0,before+Math.trunc(amount)));
  if(after===before)return 0;
  s.life.reputation=after;
  s.saveDue=true;
  if(reason)s.events?.push({type:'notification',text:reason+' · '+(after>before?'+':'')+(after-before)+' Social Credits'});
  return after-before;
}

export function standing(s){
  const score=trustScore(s);
  return score<20?'Gefürchtet':score<35?'Misstrauen':score<60?'Unbekannt':score<80?'Willkommen':'Vertrauensperson';
}

export const trusted=s=>trustScore(s)>=60;
export const wary=s=>trustScore(s)<35;

// Shop prices and player funds use whole dollars. Round the saving once,
// after any story contribution, and never make a paid item free.
export function shopDiscount(s){
  const score=trustScore(s);
  return score>=80?20:score>=60?10:0;
}
export function shopPrice(s,base){
  return base<=1?base:base-Math.round(base*shopDiscount(s)/100);
}
export function savingLabel(base,price){
  return price<base?' · SC-Rabatt −$'+(base-price)+' (statt $'+base+')':'';
}
export function trustBenefit(s){
  const points=trustScore(s);
  if(points<35)return {icon:'heart',next:35,label:'Neue Kontakte sind vorsichtig',benefit:'Offeneres Kennenlernen'};
  if(points<60)return {icon:'heart',next:60,label:'Du lernst die Leute im Viertel kennen',benefit:'10 % Rabatt, Wasser und Leihjacken'};
  if(points<80)return {icon:'water',next:80,label:'10 % Rabatt, Wasser bei Durst und Leihjacken',benefit:'20 % Rabatt und ein Imbiss bei Hunger'};
  return {icon:'meal',next:100,label:'20 % Rabatt, Imbiss, Wasser und Leihjacken',benefit:'Höchster Ruf'};
}
