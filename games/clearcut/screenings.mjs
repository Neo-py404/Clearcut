// Fixed catalogue. Only the selected local file is decoded inside the venue.
export const films=[
  {id:'caminandes',title:'Caminandes · Gran Dillama',button:'Caminandes · 2:26',file:'gran-dillama.mp4',walkIn:32,
   display:'2:26',bookmark:'filmTime',credit:'© Blender Foundation · caminandes.com · CC BY-SA 3.0',license:'by-sa/3.0',
   source:'https://caminandes.com/'},
  {id:'spring',title:'Spring',button:'Spring · 7:44',file:'spring-2019.mp4',walkIn:66,
   display:'7:44',bookmark:'springTime',credit:'Andy Goralczyk · © Blender Foundation · CC BY 4.0',license:'by/4.0',
   source:'https://studio.blender.org/projects/spring/pages/about/'},
  {id:'eilpaket',title:'Das Eilpaket',button:'Das Eilpaket · 0:32',file:'eilpaket.mp4',walkIn:0,
   display:'0:32',bookmark:'parcelTime',credit:'Stummfilm · Eine Komödie aus Westkai'}
];
export const showing=city=>films.find(f=>f.id===city?.cinemaFilm)||films[0];
export const nextFilm=city=>films[(films.indexOf(showing(city))+1)%films.length];
// WebKit may report the requested time during a seek, then expose the
// initial frame for one event before presenting the requested frame. The
// projector and the transport have their own clocks and their own guards.
const cues=new WeakMap();
// The initial bookmark seek can finish *after* a user has tapped restart.
// Until playback has really begun, ignore that one superseded position.
export function rewindPrint(city,film,video){
  city[film.bookmark]=0;
  const prior=cues.get(video);
  if(prior?.film===film&&prior.t>1&&performance.now()<prior.until){
    cues.set(video,{film,t:0,superseded:prior.t,until:performance.now()+1400});
  }else if(!prior?.superseded)cues.delete(video);
  if(video.readyState>=1)video.currentTime=0;
}
export function keepPlace(city,film,video){
  const now=video.currentTime;
  if(!city||!Number.isFinite(now)||video.readyState<1||video.seeking)return;
  const cue=cues.get(video);
  if(cue){
    if(!video.ended && cue.film===film && performance.now()<cue.until){
      if(cue.superseded && Math.abs(now-cue.superseded)<1.5){
        cues.delete(video);
        video.currentTime=0;
        return;
      }
      if(now<.08 && cue.t>1)return;
      if(now>=cue.t-.05 && now<=cue.t+.05)return;
    }
    cues.delete(video);
  }
  city[film.bookmark]=video.ended?0:Math.floor(now);
}
export function cuePlace(city,film,video,t=city?.[film.bookmark]||0){
  cues.delete(video);
  if(t<video.duration-1&&Math.abs(t-video.currentTime)>1){
    if(t>1)cues.set(video,{t,film,until:performance.now()+1800});
    video.currentTime=t;
  }
}
