import {missions,supervisors} from './profession.mjs';

// Keep only an opaque key in the save. Rebuild prices, steps, recorded lines and
// speaker from the live contract book, including the second season.
const book=new Map();
export function shiftCall(id){
  if(typeof id!=='string'||!id.startsWith('work-'))return null;
  if(!book.size){
    for(const [role,jobs] of Object.entries(missions)){
      jobs.forEach((mission,index)=>{
        const key='work-'+role+'-'+index;
        book.set(key,{id:key,work:true,mission,who:supervisors[role],
          name:mission.title,text:mission.story});
      });
    }
  }
  return book.get(id)??null;
}

export function pendingShift(s){
  const p=s.profession;
  if(!p?.role||p.active||s.city.job||s.branches?.phase||s.film.scene!=='free'||
     s.film.lesson||s.jail||s.arrest||s.emergency||s.defeat||
     (s.rating!=='brutal'&&p.role!=='courier'))return null;
  // Kira gets the line for the two linked story missions. Radio side jobs
  // stay in the app so they never repeatedly displace the next chapter.
  if(s.rating==='brutal'&&s.nordglas?.stage!==6&&
      (s.nordglas?.stage||p.stormDone||Object.values(p.cleared).some(Boolean)))return null;
  return shiftCall('work-'+p.role+'-'+p.cleared[p.role]);
}
