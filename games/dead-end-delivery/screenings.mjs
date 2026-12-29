// Fixed catalogue. Only the selected local file is decoded inside the venue.
export const films=[
  {id:'caminandes',title:'Caminandes · Gran Dillama',button:'Caminandes · 2:26',file:'gran-dillama.mp4',
   display:'2:26',bookmark:'filmTime',credit:'© Blender Foundation · caminandes.com · CC BY-SA 3.0',license:'by-sa/3.0',
   source:'https://caminandes.com/'},
  {id:'spring',title:'Spring',button:'Spring · 7:44',file:'spring-2019.mp4',
   display:'7:44',bookmark:'springTime',credit:'Andy Goralczyk · © Blender Foundation · CC BY 4.0',license:'by/4.0',
   source:'https://studio.blender.org/projects/spring/pages/about/'}
];
export const showing=city=>films.find(f=>f.id===city?.cinemaFilm)||films[0];
// WebKit may report the requested time during a seek, then expose the
// initial frame for one event before presenting the requested frame. The
// projector and the transport have their own clocks and their own guards.
const cues=new WeakMap();
export function keepPlace(city,film,video){
  const now=video.currentTime;
  if(!city||!Number.isFinite(now)||video.readyState<1||video.seeking)return;
  const cue=cues.get(video);
  if(cue){
    if(!video.ended && cue.film===film && performance.now()<cue.until){
      if(now<.08 && cue.t>1)return;
      if(now>=cue.t-.05 && now<=cue.t+.05)return;
    }
    cues.delete(video);
  }
  city[film.bookmark]=video.ended?0:Math.floor(now);
}
export function cuePlace(city,film,video){
  const t=city?.[film.bookmark]||0;
  cues.delete(video);
  if(t<video.duration-1&&Math.abs(t-video.currentTime)>1){
    if(t>1)cues.set(video,{t,film,until:performance.now()+1800});
    video.currentTime=t;
  }
}
