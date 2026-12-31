// The projector is loaded only in the auditorium. A separate, user-initiated
// screening can take over the same playhead with sound and transport controls.
import { showing,keepPlace,cuePlace } from './screenings.mjs';
// Match the physical matte and the video quad. The cinema has a taller
// ceiling than other rooms. Sprites, doors and camera collision keep their scale.
const printWidth=w=>Math.min(14.8,w*.86);
// Fit the actual wall quad from the chosen seat. A front corner seat can
// be closer to the near edge than to the centre by several metres.
export function seatView(wall,seat,first,aspect,viewportHeight){
  const half=printWidth(wall.w)/2;
  // The shoulder camera leans in from the aisle at very oblique seats.
  // First person stays at the selected seat, including the corner chairs.
  const edge=first?0:Math.max(0,(Math.abs(seat.x)-3)/7);
  const eye=[seat.x*(1-.38*edge),first?1.65:3.3,Math.max(-wall.z,seat.z-(first?0:2.7+edge*3))];
  const depth=wall.z-wall.d/2-.14-eye[2];
  const left=wall.x-half-eye[0],right=left+2*half;
  const yaw=(Math.atan2(left,depth)+Math.atan2(right,depth))/2;
  const sx=Math.sin(yaw),sz=Math.cos(yaw);
  const bottom=.69-eye[1],top=bottom+half*9/8;
  const near=depth*sz+Math.min(left*sx,right*sx);
  const pitch=(Math.atan2(bottom,near)+Math.atan2(top,near))/2;
  const up=Math.sin(pitch),forward=Math.cos(pitch);
  const usable=Math.min(.68,Math.max(.42,1-178/viewportHeight));
  let tangent=0;
  for(const x of [left,right])for(const y of [bottom,top]){
    const distance=x*sx+depth*sz, z=distance*forward+y*up;
    tangent=Math.max(tangent,Math.abs(x*sz-depth*sx)/(aspect*.9*z),
      Math.abs(y*forward-distance*up)/(usable*z));
  }
  return {eye,aim:[eye[0]+sx*forward,eye[1]+up,eye[2]+sz*forward],
    fov:Math.atan(tangent)*360/Math.PI};
}
export function projector(pc,app,parent,room){
  const wall=room.fixtures.find(f=>f.kind==='screen');
  if(!wall)return null;
  const video=document.createElement('video');
  video.playsInline=true;
  video.muted=video.defaultMuted=true;
  video.loop=true;
  video.setAttribute('playsinline','');
  // WebKit advances an unattached video clock without decoding a picture.
  // Keep its single decoder in the viewport beneath the opaque game canvas.
  const inline=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent);
  if(inline){
    video.setAttribute('aria-hidden','true');
    // WebKit also scales its decoded frames to the element's layout size.
    video.style.cssText='position:fixed;left:0;top:0;width:auto;height:auto;z-index:-1;pointer-events:none';
  }
  let texture,material,screen,disposed=false,ready=false;
  let last=-1,held=true,blocked=false,loaded=null,cued=false;
  const width=printWidth(wall.w),height=width*9/16,half=width/2;
  function build(){
    const device=app.graphicsDevice;
    texture=new pc.Texture(device,{
      name:'Cinema print',width:video.videoWidth,height:video.videoHeight,
      format:pc.PIXELFORMAT_SRGBA8||pc.PIXELFORMAT_RGBA8,
      mipmaps:false,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,
      addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
    });
    texture.setSource(video);
    material=new pc.StandardMaterial();
    material.useLighting=material.useSkybox=material.useFog=material.useTonemap=false;
    material.diffuse=new pc.Color(0,0,0);
    material.emissive=new pc.Color(1,1,1);
    material.emissiveMap=texture;
    material.cull=pc.CULLFACE_NONE;
    material.update();
    const mesh=new pc.Mesh(device);
    const visible=Math.min(height,width*video.videoHeight/video.videoWidth);
    mesh.setPositions([half,0,0,-half,0,0,-half,visible,0,half,visible,0]);
    mesh.setUvs(0,[0,1,1,1,1,0,0,0]);
    mesh.setIndices([0,1,2,0,2,3]);
    mesh.update();
    screen=new pc.Entity('Lichtspielhaus',app);
    screen.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material,screen)],castShadows:false,receiveShadows:false});
    parent.addChild(screen);
    screen.setLocalPosition(wall.x,.69+(height-visible)/2,wall.z-wall.d/2-.14);
  }
  function clearPrint(){
    video.onerror=video.onloadedmetadata=null;
    screen?.destroy();material?.destroy();texture?.destroy();
    screen=material=texture=null;
    ready=cued=false;last=-1;
  }
  function stop(){
    held=true;
    if(!video.paused)video.pause();
  }
  function project(city){
    if(disposed||blocked||held||document.hidden)return;
    if(!loaded){
      const film=loaded=showing(city);
      video.onloadedmetadata=()=>{
        if(!disposed&&film===loaded){
          // A walk-in joins a show already in progress. Preserve deliberate
          // rewinds and exact bookmarks; a menu screening always has transport.
          const time=city[film.bookmark]||0;
          cuePlace(city,film,video,!time&&!city.screened?film.walkIn:time);
          cued=true;
        }
      };
      video.onerror=()=>{if(film===loaded)blocked=true;};
      video.src='./assets/'+film.file;
      video.play()?.catch(()=>{if(film===loaded&&!held&&!disposed)blocked=true;});
      if(inline&&!video.isConnected)document.body.append(video);
    }
    // WebKit can expose the first frame before dispatching loadedmetadata.
    // Do not save that frame over the user's bookmark.
    if(!cued||video.readyState<2||!video.videoWidth||video.seeking)return;
    const sample=Math.floor(video.currentTime*24);
    if(last===sample)return;
    try {
      if(!ready){build();ready=true;}
      else texture.upload();
      last=sample;
      keepPlace(city,loaded,video);
      city.screened=true;
    } catch {
      // Keep the illustrated curtain and the explicit watch button available
      // when a codec, texture format or browser policy prevents in-world video.
      if(screen)screen.enabled=false;
      stop();blocked=true;
    }
  }
  return {
    update(city,active){
      if(!active){if(!held)stop();return;}
      if(loaded&&loaded!==showing(city)){
        stop();
        clearPrint();
        loaded=null;
        blocked=false;
      }
      if(held){
        held=false;
        if(loaded&&!blocked){
          const film=loaded;
          if(video.readyState>0)cuePlace(city,film,video);
          video.play()?.catch(()=>{if(loaded===film&&!held&&!disposed)blocked=true;});
        }
      }
      project(city);
    },
    pause:stop,
    dispose(){
      disposed=true;
      stop();
      clearPrint();
      // The detached element is muted and has no listeners, live texture,
      // parent or future user. A synchronous load() here makes WebKit wait
      // for decoder teardown while the street should already be playable.
      video.remove();
      video.removeAttribute('src');
      loaded=null;
    }
  };
}

// The audience sees both the front and back of the seats, but only one side
// of the fabric and wall trim. Fold single quads for those parts instead of
// stacking hundreds of intersecting boxes behind the curtains.
function facing(g,x,y,z,w,h,bottom,top=bottom){
  const l=x-w/2,r=x+w/2;
  g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],bottom,top);
}

export function auditorium(g,x,z,w){
  const red=0xb6314c,shade=0x5a1b3a,deep=0x270f2e,light=0xde525c,brass=0xedac5c;
  const width=printWidth(w),height=width*9/16,clear=width/2;
  facing(g,x,0,z,w,.53,deep);
  facing(g,x,.47,z-.08,width+.42,height+.45,0x0c172c);
  facing(g,x,.32,z-.114,width+.31,.073,brass);
  facing(g,x,height+1.02,z-.114,width+.33,.048,brass);
  facing(g,x,height+1.13,z-.015,w,.44,shade,deep);
  for(const side of [-1,1]){
    const drape=Math.max(.21,(w-width-.33)/2);
    const n=Math.ceil(drape/.44);
    const step=drape/n;
    const edge=(k,h)=>[x+side*(clear+.165+k*step),h,z-.011-(k%2)*.124];
    for(let k=0;k<n;k++)g.quad(edge(k,.1),edge(k+1,.1),edge(k+1,height+1.28),edge(k,height+1.28),k%2?shade:deep,k%2?light:red);
    facing(g,x+side*(clear+.165+drape/2),.115,z-.156,drape,.067,brass);
    for(let k=0;k<9;k++)facing(g,x+side*(clear+.11),1.15+k*.92,z-.113,.048,.091,0xffdb8c);
    g.box(x+side*(w/2-.614),.114,z-.261,.846,1.31,.52,0x161627);
  }
}

export function aisle(g,w,d){
  const brass=0xc7834c;
  g.floor(0,.018,0,w-.24,d-.23,0x2f243e);
  g.floor(0,.021,0,2.075,d-.48,0x82243e);
  for(const edge of [-1,1]){
    const side=edge*(w/2-.24);
    for(const z of [-8.1,-4.2,-.3,3.6,7.5]){
      const trim=(depth,y,h,width,c,t=c)=>{
        const x=side-edge*depth,a=z-width/2,b=z+width/2;
        g.quad([x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],c,t);
      };
      trim(0,0,9.74,.6,0x211a34);
      trim(.05,6.71,1.83,.44,0x492642);
      trim(.064,6.84,1.57,.24,0xcf7540,0xffd7a4);

      trim(.05,1.46,1.44,.44,0x55304d);
      trim(.064,1.58,1.21,.31,0xffa959,0xffeaba);
    }
    // One uninterrupted brass rail per wall, independent of the sconces.
    const rail=(height,thickness,color)=>g.quad(
      [side-edge*.069,height,-d/2],[side-edge*.069,height,d/2],
      [side-edge*.069,height+thickness,d/2],[side-edge*.069,height+thickness,-d/2],color);
    rail(4.81,.075,brass);
    rail(4.57,.12,0x20172f);
    for(const x of [.907,.966])g.floor(edge*x,.024,0,.027,d-.55,brass);
    for(let i=0;i<4;i++) {
      const z=-5.97+i*3.2;
      g.floor(edge*6,.026,z,9.54,1.295,0x201c32);
      g.floor(edge*1.17,.029,z,.17,.05,0xffd786);
      g.floor(edge*1.17,.031,z+.1,.17,.05,0xffd786);
    }
  }
}

export function cinemaSeat(g,x,z,w,d,h){
  g.box(x,.25,z-d*.39,w*.927,.99,.163,0xad384d,.55);
  g.floor(x,h+.017,z,w*.89,.725,0xa1314c);
  for(const side of [-1,1]){
    const px=x+side*w*.431;
    g.quad([px-.074,.626,z-.23],[px+.074,.626,z-.23],[px+.074,.49,z+.39],[px-.074,.49,z+.39],0x191728,0x392740);
  }
  if(Math.abs(x)<3||Math.abs(x)>9)facing(g,x,.91,z-d*.512,.076,.061,0xf5b359);
}
