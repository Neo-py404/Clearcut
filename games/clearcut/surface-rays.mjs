// One optional, depth-tested pass. Each grid point follows a reflected ray
// through the local building shells and oriented vehicle hulls. Off-screen
// objects can reflect too, without a screen copy or a second scene camera.
import { BLOCK, buildingsFor, propsFor } from './map.mjs';
import { SEA_LEVEL } from './island.mjs';
import { lichtBlock, lichtBlocks } from './licht.mjs';
import { lichtFinish } from './licht-art.mjs';
import { reflectionHull } from './fleet-art.mjs';

const walls=16, cars=5, lamps=6, slots=walls+cars;
const vertex=`
precision highp float;
precision highp int;
attribute vec3 aPosition;
uniform mat4 matrix_viewInverse;
uniform mat4 matrix_projection;
varying vec4 tint;
varying vec3 worldPoint;
uniform vec3 view_position;
uniform vec2 sampleStep;
uniform vec4 lightSky;  // horizon sRGB, night
uniform vec4 weather;   // simulation time, rain, direct sun, daylight
uniform vec4 counts;    // building count, car count, range scale, water in range
uniform vec4 bounds[${slots}]; // centre XZ, half size XZ
uniform vec4 form[${slots}];   // height, window pitch, palette, shop | roof, sin, cos, lamps or negative water level
uniform vec4 paint[${slots}];  // swatch RGB, tower | body height
uniform vec4 trim[${walls}];   // luminous trim and Lichtbrück seed or Westkai tower pitch
uniform vec4 bulbs[${lamps}];  // position and strength

// Clip all three slabs with one reciprocal per axis. Return entry distance.
vec3 reciprocal(vec3 d){
    return (step(vec3(0.0),d)*2.0-1.0)/max(abs(d),vec3(.00001));
}
float intersectBox(vec3 p,vec3 inv,vec2 halfXZ,float h){
    vec3 a=(vec3(-halfXZ.x,0.,-halfXZ.y)-p)*inv;
    vec3 b=(vec3(halfXZ.x,h,halfXZ.y)-p)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float t=max(max(lo.x,lo.z),lo.y);
    return t>=0.0 && t<=min(min(hi.x,hi.z),hi.y) ? t : 999.0;
}

vec3 wall(vec3 p,int i,vec3 sky){
    vec2 size=bounds[i].zw;
    vec4 f=form[i];
    bool alongX=abs(p.z)*size.x>abs(p.x)*size.y;
    float side=sign(alongX?p.z:p.x);
    float face=(alongX?0.:2.)+max(side,0.);
    float across=(alongX?p.x:-p.z)*side;
    float width=(alongX?size.x:size.y)*2.;
    float col=(across/width+.5)*max(2.,floor(width/f.y));
    float row=p.y/3.1;
    bool tower=paint[i].w>.5;
    bool store=f.w>.5 && side<0.0 && row<1.;
    bool glowing=store||mod(floor(col)+4.*floor(row)+f.z+face,5.)<1.;
    float glass=tower||f.y>5. ? .87 : (row<1. ? .82 : .54);
    vec3 plaster=paint[i].rgb*mix(vec3(.39,.47,.71),vec3(.98),weather.w);
    if(!alongX)plaster*=.78;
    vec3 pane=mix(vec3(.09,.14,.26),sky,.25+weather.w*.14);
    // Reconstruct the staggered bays used by upperFloors in Lichtbrück.
    // Their seeded pattern follows the building, even across a canal.
    if(trim[i].w>0.){
        vec3 neon=trim[i].rgb;
        if(p.y>f.x-.35&&p.y<f.x-.18)return neon;
        if(p.y>4.7&&p.y<f.x-1.1){
            float span=f.x-5.8;
            float storeys=max(1.,round(span/(tower?3.65:3.25)));
            float bays=max(3.,round((width-2.)/(tower?2.47:3.17)));
            row=(p.y-4.7)*storeys/span;
            col=(across/(width-2.)+.5)*bays;
            float seed=trim[i].w+face*7.;
            if(col<0.||col>=bays){
                return tower&&abs(abs(across)-width*.5+.51)<.12?neon:plaster;
            }
            if(tower){
                uint code=uint(seed+397.*floor(row))*73244475u;
                uint bay=(code^(code>>16u))%uint(bays);
                glowing=((code&3u)!=0u||mod(floor(row),4.)==0.) && uint(col)==bay;
                if(glowing&&abs(fract(col)-.5)<.36&&fract(row)>.08&&fract(row)<.67){
                    return (bay&1u)!=0u?vec3(1.,.76,.5):vec3(.64,.86,.92);
                }
                return fract(row)<.79&&fract(col)>.1?pane:plaster;
            }
            glowing=mod(floor(col)+seed+floor(row)*7.,5.)==1.;
            glass=.66;
        }else if(p.y<4.7){
            if(abs(p.y-4.31)<.105)return neon;
            if(face==0.&&abs(across)<width*.4&&p.y>2.95&&p.y<3.1)return neon;
            if(p.y<.34||p.y>3.61)return plaster;
            float bay=floor((across/(width-1.)+.5)*2.*floor(width/6.));
            float c=mod(bay+face+f.z,4.);
            if(abs(p.y-3.12)<.085)return c==3.?neon:vec3(1.,.76,.53);
            return mix(pane,c==1.?vec3(.92,.52,.39):neon,p.y*.1);
        }
    }else if(tower&&p.y>6.31){
        // Westkai curtain walls use a single lit bay on selected floors.
        float bays=round(width/(-trim[i].w));
        col=(across/(width-.66)+.5)*bays;
        row=(p.y-6.31)*floor((f.x-8.)/3.3)/(f.x-8.);
        float bay=mod(floor(row)*11.+face*7.+f.z,bays);
        glowing=mod(floor(row)*7.+face+f.z,5.)<2.&&floor(col)==bay;
        glass=.71;
    }
    if(glowing)pane=mix(vec3(1.,.62,.27),vec3(1.,.9,.61),fract(row));
    bool window=abs(fract(col)-.5)<glass*.5 && fract(row)>(row<1. ? .16 : .30) && fract(row)<.82;
    return window?pane:plaster;
}

vec3 vehicle(vec3 p,int i){
    vec2 uv=abs(p.xz)/bounds[i].zw;
    float waist=paint[i].w, y=p.y/waist;
    vec3 lacquer=paint[i].rgb*(.6+.29*weather.w);
    if(form[i].w<0.){
        if(p.z<0.&&uv.y>.9&&uv.x<.25)return vec3(.12,.16,.25);
        if(y>.50&&y<.69)return vec3(.94,.87,.74);
        return y<1.?lacquer:vec3(.18,.26,.32);
    }
    if(y<.23)return vec3(.055,.057,.11);
    if(y>1.05 && p.y<form[i].x-.12)return vec3(.10,.20,.28);
    if(uv.y>.98 && uv.x>.45 && uv.x<.89 && y>.37 && y<.72){
        return p.z<0.?vec3(1.,.14,.08):vec3(1.,.88,.60)*(.45+.55*form[i].w);
    }
    if(uv.x>.97 && abs(uv.y-.60)<.18 && y<.59)return vec3(.10,.08,.15);
    return lacquer;
}

vec3 trace(vec3 p,vec3 d,vec3 sky){
    vec3 inv=reciprocal(d);
    float nearest=77.0;
    int hit=-1;
    vec3 contact=vec3(0.);
    for(int i=0;i<${walls};i++){
        if(float(i)>=counts.x)break;
        vec4 box=bounds[i];
        vec3 q=vec3(p.x-box.x,p.y,p.z-box.y);
        float t=intersectBox(q,inv,box.zw,form[i].x);
        if(t<nearest){
            hit=i;
            nearest=t;
            contact=q+d*t;
        }
    }
    for(int j=0;j<${cars};j++){
        if(float(j)>=counts.y)break;
        int i=${walls}+j;
        vec4 box=bounds[i];
        vec4 f=form[i];
        mat2 toBody=mat2(f.z,f.y,-f.y,f.z);
        vec3 q=p,r=d;
        q.xz=toBody*(q.xz-box.xy);
        q.y-=min(0.,f.w);
        r.xz=toBody*r.xz;
        float t=intersectBox(q,reciprocal(r),box.zw,f.x);
        if(f.w<0.&&t<nearest){
            // Intersect the diagonal slabs as well. The stern and bow in
            // fleet-art and strand-art have clipped, octagonal footprints.
            float bevel=box.z>.9 ? .62 : .32;
            float diagonal=box.z+box.w-bevel;
            vec3 corner=vec3(q.x+q.z,q.y,q.x-q.z);
            vec3 slope=vec3(r.x+r.z,r.y,r.x-r.z);
            t=max(t,intersectBox(corner,reciprocal(slope),vec2(diagonal),f.x));
            vec3 point=q+r*t;
            if(any(greaterThan(abs(point.xz),box.zw+.0001))||abs(point.x)+abs(point.z)>diagonal+.0001)continue;
        }
        if(t<nearest){
            hit=i;
            nearest=t;
            contact=q+r*t;
        }
    }
    vec3 result=sky;
    if(hit>=0){
        vec3 surface=hit<${walls}?wall(contact,hit,sky):vehicle(contact,hit);
        result=mix(surface,sky,smoothstep(24.,74.,nearest));
    }
    // Integrate narrow amber glints from actual lamp heads. A nearer
    // vehicle or building cuts off the shaft. Rain broadens its falloff.
    if(lightSky.w+weather.y>0.)for(int k=0;k<${lamps};k++){
        if(bulbs[k].w==0.)break;
        vec3 delta=bulbs[k].xyz-p;
        float t=dot(delta,d);
        if(t>0.&&t<nearest){
            vec3 miss=delta-d*t;
            miss.y*=.43;
            float r2=dot(miss,miss);
            float core=1.-smoothstep(.04,.34,r2);
            float halo=.35*(1.-smoothstep(.16,3.6,r2));
            result+=vec3(1.,.70,.3)*bulbs[k].w*(core+halo);
        }
    }
    return result;
}

void main(){
    bool sea=aPosition.y<-.4;
    tint=vec4(0.);
    worldPoint=vec3(0.);
    if(view_position.y<=aPosition.y){ gl_Position=vec4(2.,2.,2.,1.);return; }
    vec2 ndc=aPosition.xz*sampleStep-1.;
    vec3 cameraRay=vec3(ndc.x/matrix_projection[0][0],ndc.y/matrix_projection[1][1],-1.);
    vec3 ray=mat3(matrix_viewInverse)*cameraRay;
    float z=(aPosition.y-view_position.y)/min(-.00001,ray.y);
    gl_Position=matrix_projection*vec4(cameraRay*z,1.);
    worldPoint=view_position+ray*z;
    vec3 eyeRay=ray*z;
    float range=length(eyeRay);
    float end=(sea?94.:36.)*counts.z;
    if(range>=end)return;
    eyeRay/=range;
    float fresnel=1.+eyeRay.y, t=weather.x;
    vec2 uv=floor(worldPoint.xz*11.)/11.;
    float shimmer=sin(uv.x*7.8+uv.y*3.1+2.3*t)*sin(uv.y*14.3-1.72*t);
    float pool=sin(uv.x*1.27+uv.y*.79)+sin(uv.y*2.25-.35*uv.x)+.29*sin(uv.x*4.5+uv.y*6.1);
    float wet=smoothstep(-1.5,.91,pool);
    vec2 slope;
    float crest=0.;
    if(sea){
        // Stagger three wave bands so the sun breaks into short, drifting
        // crests rather than a repetitive crossing of two sine patterns.
        float swell=sin(uv.y*1.45+.38*uv.x+sin(uv.x*.66+t*.53)-1.25*t);
        float wave=sin(.64*uv.x+4.05*uv.y+t*1.45+1.82*swell);
        float chop=sin(uv.x*2.7-uv.y*1.39+t*.95+.74*wave);
        slope=vec2(.048*chop+.024*wave,.046*wave+.027*swell+.018*shimmer);
        crest=smoothstep(.7,.98,wave*.55+chop*.31+swell*.14);
    }else{
        slope=vec2(sin(8.*uv.x+3.*uv.y),sin(9.4*uv.y-2.7*uv.x))*(.015-.012*wet);
        slope+=weather.y*vec2(.004,.009)*shimmer;
    }
    vec3 dir=reflect(eyeRay,normalize(vec3(slope.x,1.,slope.y)));
    dir.y=max(dir.y,.006);
    vec3 deep=mix(vec3(.08,.10,.26),vec3(.22,.55,.82),weather.w);
    vec3 sky=mix(lightSky.rgb,deep,smoothstep(0.,.85,dir.y));
    vec3 orbit=mix(vec3(-37.,29.,207.),vec3(-39.,44.,207.),lightSky.w);
    float corona=max(0.,dot(normalize(dir),normalize(orbit)));
    vec3 sun=mix(vec3(1.,.8,.46),vec3(.64,.8,1.),lightSky.w);
    sky+=sun*weather.z*(.45*pow(corona,174.)+.82*smoothstep(.995,.999,corona));
    vec3 reflected=trace(worldPoint,dir,sky);
    float gleam=sea ? .33+.38*fresnel : mix(.064+.086*fresnel,.32+.37*fresnel,weather.y)*(.47+.62*wet);
    if(sea){
        reflected*=vec3(.69,.89,1.);
        reflected+=vec3(.36,.53,.62)*crest*(.24+weather.w*.76)*(.66+.34*corona);
    }
    tint=vec4(reflected,gleam*(1.-smoothstep(.52*end,end,range)));
}`;

function swatch(array,n,color,detail){
  array[n]=(color>>16&255)/255;
  array[n+1]=(color>>8&255)/255;
  array[n+2]=(color&255)/255;
  array[n+3]=detail;
}

// Fixed storage bounds the tracing work even in the densest intersections.
// Rescan city blocks only when crossing a small cell or after demolition.
export function reflectionScene(buildingPaint) {
  const bounds=new Float32Array(slots*4),form=new Float32Array(slots*4);
  const paint=new Float32Array(slots*4),counts=new Float32Array(4);
  const trim=new Float32Array(walls*4);
  const bulbs=new Float32Array(lamps*4);
  const hulls=new Map(),vehicles=[],distance=new Float32Array(cars);
  let lastX,lastZ,sites,revision;
  function district(state,x,z){
    const cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK),near=[],lights=[];
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
      if(i>7||j< -7||j>7||i< -5&&!lichtBlock(i,j))continue;
      for(const b of buildingsFor(i,j)){
        if(state.siteDamage?.closed?.[b.id])continue;
        const dx=Math.max(0,Math.abs(b.x-x)-b.w/2),dz=Math.max(0,Math.abs(b.z-z)-b.d/2);
        if(dx*dx+dz*dz<78**2)near.push({b,d:dx*dx+dz*dz});
      }
      for(const p of propsFor(i,j))if(p.kind==='lamp'){
        const dx=p.x+(p.x-i*BLOCK>30?2:-2),h=i<=-9?p.h-.37:4.54;
        const d=(dx-x)**2+(p.z-z)**2;
        if(d<44**2)lights.push({x:dx,z:p.z,h,d});
      }
    }
    lights.sort((a,b)=>a.d-b.d);
    bulbs.fill(0);
    for(let i=0;i<Math.min(lamps,lights.length);i++){
      const {x,z,h,d}=lights[i];
      bulbs.set([x,h,z,1-d/(44*44)],i*4);
    }
    near.sort((a,b)=>a.d-b.d);
    counts[0]=Math.min(walls,near.length);
    for(let i=0;i<counts[0];i++){
      const {b}=near[i],n=i*4;
      const wide=b.kind==='shopping'||b.kind==='office';
      const store=b.landmark==='pizzeria'||b.landmark==='gym';
      bounds.set([b.x,b.z,b.w/2,b.d/2],n);
      form.set([b.h,wide?5.3:3.34,b.palette,store?1:0],n);
      const colors=b.style==='licht'?lichtFinish(b):null;
      swatch(paint,n,colors?colors[0]:buildingPaint(b),b.tower?1:0);
      const pitch=b.tower==='spire'||b.tower==='copper'?2.25:3.4;
      swatch(trim,n,colors?colors[4]:0,colors?b.seed:-pitch);
    }
  }
  function update(state,visible,compact=false){
    const x=Math.round(state.x/6)*6,z=Math.round(state.z/6)*6;
    if(x!==lastX||z!==lastZ||sites!==state.siteDamage||revision!==state.siteDamage?.revision){
      lastX=x;lastZ=z;sites=state.siteDamage;revision=sites?.revision;
      district(state,x,z);
    }
    let count=0;
    for(const v of visible){
      const d=(v.x-state.x)**2+(v.z-state.z)**2;
      if(d>38**2||count===cars&&d>=distance[cars-1])continue;
      if(!hulls.has(v.rideType))hulls.set(v.rideType,reflectionHull(v.rideType));
      const hull=hulls.get(v.rideType);
      if(!hull)continue;
      // Ignore airborne vehicles and vessels submerged under a bridge.
      if(hull.water ? !(v.y>SEA_LEVEL-.23&&v.y<-.3) : v.y>.65||v.y<-.3)continue;
      let j=Math.min(count,cars-1);
      while(j>0&&distance[j-1]>d){
        vehicles[j]=vehicles[j-1];distance[j]=distance[j-1];j--;
      }
      distance[j]=d;vehicles[j]=v;
      if(count<cars)count++;
    }
    vehicles.length=count;
    counts[1]=count;
    counts[2]=compact ? .72 : 1;
    counts[3]=state.x< -164||state.x>374||state.z< -254||state.z>374?1:0;
    for(let i=0;i<count;i++){
      const v=vehicles[i],shape=hulls.get(v.rideType),n=(walls+i)*4;
      bounds[n]=v.x;bounds[n+1]=v.z;
      bounds[n+2]=shape.w/2;bounds[n+3]=shape.len/2;
      form[n]=shape.roof;form[n+1]=Math.sin(v.heading||0);
      form[n+2]=Math.cos(v.heading||0);form[n+3]=shape.water?v.y:v.lights?1:0;
      swatch(paint,n,v.paint??shape.paint,shape.h);
    }
  }
  return {bounds,form,paint,trim,bulbs,counts,update};
}

// The inset previously submitted a full mesh and rejected most vertices
// after vertex shading. Share positions across four contiguous index ranges.
const W=216,H=144;
export const rayGrids=Object.freeze([[W,H],[144,96],[108,72],[72,24]]);
export function rayLod(inset,compact,wet,coast,pixels) {
  if(inset)return 3;
  if(compact||pixels<430000)return 2;
  // Dry roads return a faint sheen. Rain, sea and large displays keep
  // every sample, independently of the selected perspective.
  return wet||coast||pixels>1550000?0:1;
}
function projectedGrid(pc,device) {
  const stride=W+1,area=stride*(H+1);
  const position=new Float32Array(6*area);
  for(let plane=0;plane<2;plane++)for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
    const n=plane*area+j*stride+i;
    position[n*3]=i;
    position[n*3+1]=plane?SEA_LEVEL+.022:.006;
    position[n*3+2]=j;
  }
  const indices=new Uint16Array(rayGrids.reduce((n,[w,h])=>n+12*w*h,0));
  let cursor=0;
  const ranges=rayGrids.map(([w,h])=>{
    const base=cursor;
    for(let plane=0;plane<2;plane++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const n=plane*area+j*stride+i;
      indices[cursor++]=n;indices[cursor++]=n+1;indices[cursor++]=n+stride;
      indices[cursor++]=n+1;indices[cursor++]=n+stride+1;indices[cursor++]=n+stride;
    }
    return {base,size:6*w*h,step:new Float32Array([2/w,2/h])};
  });
  const mesh=new pc.Mesh(device);
  mesh.setPositions(position);
  mesh.setIndices(indices);
  mesh.update();
  return {mesh,ranges};
}

function quayLimits(){
  const limits=new Float32Array(28);
  for(const {cx,cz} of lichtBlocks){
    const i=2*(cz+7);
    limits[i]=Math.min(limits[i],cx*BLOCK);
    limits[i+1]=Math.max(limits[i+1]||-Infinity,(cx+1)*BLOCK);
  }
  return limits;
}

const fragment=`
precision highp float;
varying vec4 tint;
varying vec3 worldPoint;
uniform vec2 quays[14];
uniform vec4 counts;

bool road(vec2 p){
    if(p.x>=-270.)return p.x<480. && p.y<480. && p.y>=(p.x<0.?-420.:-360.);
    if(p.y< -420. || p.y>=420. || p.x>=-480.)return false;
    vec2 bounds=quays[int(floor(p.y/60.))+7];
    if(p.x<bounds.x||p.x>=bounds.y)return false;
    // Same cut-outs as lichtSurface. Keep the bridges over the three canals.
    vec2 lane=abs(mod(p+30.,60.)-30.);
    bool north=abs(p.x+720.)<10.;
    bool east=abs(p.y+60.)<10.||abs(p.y-180.)<10.;
    return (!north&&lane.x<6.)||(!east&&lane.y<6.);
}
void main(){
    vec4 color=tint;
    if(counts.w>.5&&worldPoint.y>-.4&&!road(worldPoint.xz))color.a=0.;
    gl_FragColor=color;
}`;

export function createSurfaceRays(pc,app,parent,buildingPaint){
  const scene=reflectionScene(buildingPaint);
  const sky=new Float32Array(4),weather=new Float32Array(4);
  const material=new pc.ShaderMaterial({
    uniqueName:'WestkaiReflectedLight',
    attributes:{aPosition:pc.SEMANTIC_POSITION},
    vertexGLSL:vertex,fragmentGLSL:fragment
  });
  material.blendType=pc.BLEND_NORMAL;
  material.depthWrite=false;
  material.cull=pc.CULLFACE_NONE;
  material.setParameter('bounds[0]',scene.bounds);
  material.setParameter('form[0]',scene.form);
  material.setParameter('paint[0]',scene.paint);
  material.setParameter('trim[0]',scene.trim);
  material.setParameter('bulbs[0]',scene.bulbs);
  material.setParameter('quays[0]',quayLimits());
  material.setParameter('counts',scene.counts);
  material.setParameter('lightSky',sky);
  material.setParameter('weather',weather);
  material.update();
  const mesh=new pc.Entity('Street and harbour reflections',app);
  const device=app.graphicsDevice;
  const {mesh:grid,ranges}=projectedGrid(pc,device),range=grid.primitive[0];
  let asphalt=true,coast=false,compactGrid=false;
  const selectGrid=camera=>{
    const lod=rayLod(camera?.flipFaces,compactGrid,weather[1],coast,device.width*device.height);
    const {base,size,step}=ranges[lod];
    range.base=asphalt?base:base+size;
    range.count=asphalt&&coast?size*2:size;
    material.setParameter('sampleStep',step);
  };
  app.scene.on('prerender',selectGrid);
  selectGrid();
  const layer=new pc.MeshInstance(grid,material,mesh);
  layer.cull=false;
  mesh.addComponent('render',{meshInstances:[layer],castShadows:false,receiveShadows:false});
  parent.addChild(mesh);
  return {
    update(state,visible,compact){
      scene.update(state,visible,compact);
      // The two surfaces are contiguous index ranges. Inland, and again
      // offshore, omit the invisible half in both cameras without a rebuild.
      asphalt=state.x>=-1010&&state.x<=530&&state.z>=-470&&state.z<=530&&
        (state.x>=-320||state.x<=-430);
      compactGrid=compact;
      coast=!!scene.counts[3];
      const fog=app.scene.fog.color;
      sky[0]=fog.r;sky[1]=fog.g;sky[2]=fog.b;sky[3]=state.night?1:0;
      weather[0]=state.time;
      weather[1]=state.weather==='rain'?1:0;
      weather[2]=state.weather==='sun'?(state.night ? .55 : 1):0;
      weather[3]=Math.min(1,Math.max(0,(fog.g-.2)*2));
    },
    destroy(){app.scene.off('prerender',selectGrid);mesh.destroy();material.destroy();}
  };
}
