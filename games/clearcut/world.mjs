import { nordLobby } from './nordglas-art.mjs';
import { filmReturn } from './film-return.mjs';
import { BLOCK, TILE, buildingsFor, buildingFor, doorsFor, doorstepAt, districtFor, places, propsFor, isWater, busStops, cityRoadWidth, greenLink, greenWalk, greenJunction, isCityFringe, skywalks } from './map.mjs';
import { districtDecor, districtCanopy } from './outskirts-art.mjs';
import {finDisplay} from './strand-art.mjs';
import {isSubmerged,waterDepth} from './dive.mjs';
import {diveDisplay} from './dive-art.mjs';
import {metroGates,metroPlatform} from './metro-art.mjs';
import {metroFloor,metroStops} from './metro.mjs';
import {fittingStage} from './boutique.mjs';
import {pressStage} from './bench-press.mjs';
import {projector,seatView} from './projection.mjs';
import { streetRescueLens } from './emergency.mjs';
import { gateX, inverRoute, helipad } from './inver.mjs';
import { operations, operationPoint } from './operation-sites.mjs';
import { bakeSunlight } from './lighting.mjs';
import { bakeAmbient } from './city-rays.mjs';
import { renderDistance } from './preferences.mjs';
import { addNeighbourhood, classroom, neighbourhoodKey } from './atlas-art.mjs';
import { venuesInBlock } from './city-atlas.mjs';
import { createIsland } from './island-art.mjs';
import {createSummitArt,arrivalView} from './summit-art.mjs';
import { clipPark } from './park-rides.mjs';
import { clipCabins } from './pinewood-sites.mjs';
import {hut,frame as hutFrame} from './ridge-hut.mjs';
import { createCrossingArt } from './crossing-art.mjs';
import {createOuterArt} from './outer-art.mjs';
import {nearbyFixtures} from './outer-islands.mjs';
import { tramTrack, trackHeight, waterSigns } from './licht-routes.mjs';
import { createTetherArt } from './tether-art.mjs';
import { createGardenArt } from './garden-art.mjs';
import { createGateArt, descentView } from './downhill.mjs';
import { voyageStage } from './voyage.mjs';
import { selectedCourse } from './skyway.mjs';
import { lathe, canopy, STREET_CLEARANCE } from './canopy.mjs';
import {hasSignal} from './crosswalk.mjs';
import { banner, concourses, crown, curtainWall, streetFront, streetPalette, terminalFacade,
  towerCanopy, towerColor, towerLobby, treeBed } from './skyline.mjs';
import { drawArchitecture, drawCityProp, drawDistrict, drawRoomDetails, drawStreetDetails, highStreetDisplay, facadeSign, sign as marketSign } from './city-art.mjs';
import { drawMarket, openMarket } from './underpass.mjs';
import { roomFor, worldHeight, clamp, nearbyProps } from './habitat.mjs';
import { sites, streetExit } from './premises.mjs';
import { createSceneLife } from './scene-life.mjs';
import { sampleCut, frameCut } from './moments.mjs';
import { transitCamera } from './transit-art.mjs';
import { stationCamera } from './rail-station.mjs';
import { sceneCamera, filmPoint, maskProgress } from './campaign.mjs';
import { navigationRoute } from './district-map.mjs';
import { createStreetClosure } from './opening-route.mjs';
import { createGroundTrail } from './trail.mjs';
import { streetPictures } from './shift-guide.mjs';
import { workIcon } from './shift-art.mjs';
import { advanceFootPhase, stumbleMix } from './on-foot.mjs';
import { createExhibits, detailedRoom, fixtureArt, detailRoom } from './room-art.mjs';
import { drainView } from './underworks-art.mjs';
import { chapterArt, environmentDetails } from './chapter-art.mjs';
import { verticalScenes, drawWard } from './vertical-art.mjs';
import { createCoastArt } from './extra-art.mjs';
import { createAtmosphere } from './street-art.mjs';
import { drawClouds, skyPalette, weatherDeck } from './weather-art.mjs';
import { addSurfaceDetail, streetMaterial, SURFACE, tagSurface } from './surface-detail.mjs';
import { ridgeRoad, terrainHeight } from './island.mjs';
import { lichtBlock, lichtBlocks, lichtSurface, canalDepth, inLicht } from './licht.mjs';
import { drawLichtBlock, drawLichtSkyline, createParkArt } from './licht-art.mjs';
import { distantAlps } from './alpen-art.mjs';
import { craneTarget, isFelled, propCondition } from './construction.mjs';
import { createConstruction } from './construction-art.mjs';
import { createHands, createThrowEffects } from './first-person.mjs';
import { focusStrength, sightDrop, overheadPitch, sightPitch } from './focus.mjs';
import { getObjective } from './simulation.mjs';
import { cashSpots } from './street.mjs';
import { objectiveProp, buildObjectiveProp } from './objective-art.mjs';
import { buildCabin, buildDashboard, vehicleStage } from './fleet-art.mjs';
import { chaseLens } from './vehicle-camera.mjs';
import {drawHarborSpan} from './harbor-span.mjs';
import { drawTables } from './park-tables.mjs';
import { drawParking } from './parking.mjs';
import { drawJumpLanes } from './handling.mjs';
import { createMirror } from './road-view.mjs';
import { createSurfaceRays } from './surface-rays.mjs';
import { closedSite } from './city-damage-art.mjs';
import { leaning, firingPoint } from './vehicle-sight.mjs';
import { types } from './fleet.mjs';

const TAU = Math.PI * 2;
const DEG = 360 / TAU;
const FOG = 0xffc393;
const INK = 0x302e46;
const CREAM = 0xffefc0;
const PAINT = [0xf4bc83, 0xea7862, 0x61b6ac, 0xe58c76, 0xeac592, 0x979aca];
const COAST = -270;

function tint(rgb, amount) {
  const channel = shift => Math.min(255, Math.round((rgb >> shift & 255) * amount));
  return channel(16) << 16 | channel(8) << 8 | channel(0);
}

// Each block batches its geometry and the surfaces that stay lit after dusk.
export class Geometry {
  positions = [];
  colors = [];
  indices = [];

  quad(a, b, c, d, bottom, top = bottom) {
    const i = this.positions.length / 3;
    this.positions.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], d[0],d[1],d[2]);
    const r=bottom>>16, g=bottom>>8&255, blue=bottom&255;
    const tr=top>>16, tg=top>>8&255, tb=top&255;
    this.colors.push(r,g,blue,255, r,g,blue,255, tr,tg,tb,255, tr,tg,tb,255);
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  floor(x, y, z, w, d, color) {
    if(this.rayStep && y<.25 && Math.max(w,d)>this.rayStep+.01){
      const nx=Math.ceil(w/this.rayStep),nz=Math.ceil(d/this.rayStep);
      for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
        this.floor(x-w/2+(a+.5)*w/nx,y,z-d/2+(b+.5)*d/nz,w/nx,d/nz,color);
      }
      return;
    }
    const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
    this.quad([l, y, a], [r, y, a], [r, y, b], [l, y, b], color);
  }

  box(x, y, z, w, h, d, color, baseShade = 1) {
    const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
    const wall = (x1, z1, x2, z2, shade) => {
      const top = tint(color, shade);
      this.quad([x1, y, z1], [x2, y, z2], [x2, y + h, z2], [x1, y + h, z1],
        tint(top, baseShade), top);
    };
    wall(l, a, r, a, 0.79);
    wall(l, b, r, b, 1);
    wall(l, a, l, b, 0.96);
    wall(r, a, r, b, 0.7);
    this.floor(x, y + h, z, w, d, tint(color, 1.1));
  }

  render(pc, app, parent, name, material) {
    const mesh = new pc.Mesh(app.graphicsDevice);
    mesh.setPositions(this.positions);
    mesh.setColors32(this.colors);
    mesh.setIndices(this.indices);
    mesh.update();
    const entity = new pc.Entity(name, app);
    entity.addComponent('render', {
      meshInstances: [new pc.MeshInstance(mesh, material, entity)],
      castShadows: false, receiveShadows: false
    });
    parent.addChild(entity);
    return entity;
  }

  renderTiles(pc, app, parent, name, material, size) {
    const group = new pc.Entity(name, app);
    parent.addChild(group);
    const tiles = new Map();
    // Each authored quad owns its four vertices. Group by centre and retain
    // the entire quad, so the engine uses the real bounds even at tile edges.
    for (let p = 0, c = 0; p < this.positions.length; p += 12, c += 16) {
      const v = this.positions;
      const x = Math.floor((v[p] + v[p+3] + v[p+6] + v[p+9]) / (4*size));
      const z = Math.floor((v[p+2] + v[p+5] + v[p+8] + v[p+11]) / (4*size));
      const key = x + '/' + z;
      let tile = tiles.get(key);
      if (!tile) { tile = new Geometry(); tiles.set(key, tile); }
      const i = tile.positions.length / 3;
      for (let j = 0; j < 12; j++) tile.positions.push(v[p+j]);
      for (let j = 0; j < 16; j++) tile.colors.push(this.colors[c+j]);
      tile.indices.push(i, i+1, i+2, i, i+2, i+3);
    }
    for (const [key, tile] of tiles) tile.render(pc, app, group, name + ' ' + key, material);
    return group;
  }
}

export function makeSky(pixel = false, weather = 'sun') {
  const sky = new Geometry();
  const palette = skyPalette(pixel, weather);
  const { gradient, ridge: colors } = palette;
  const [haze, horizon, low, mid, high, zenith] = gradient;
  // Bring only the outer seams in along the same sight lines. At the
  // eastern scale the upper diagonal is now 353 m inside the 370 m clip.
  const cap = 208;
  const band = [[-cap, haze], [-4, haze], [0, horizon], [16, low],
    [44, mid], [102, high], [cap, zenith]];
  const point = (angle, height, radius) => {
    const r = Math.abs(height) === cap ? cap : radius;
    return [Math.sin(angle) * r, height, Math.cos(angle) * r];
  };
  // A single background mesh for both layers of hills, clouds and the distant
  // harbour. Foreground blocks and the sea continue to occlude it normally.
  const panel = (a, b, y, h, r, color, top) => sky.quad(point(a, y, r), point(b, y, r),
    point(b, h, r), point(a, h, r), color, top);
  for (let i = 0; i < 96; i++) {
    const a = TAU * i / 96, b = TAU * (i + 1) / 96;
    // Only the unbroken gradient needs fewer segments. Keep the ridge
    // silhouettes full resolution and spend the saved faces on cloud edges.
    if (i % 2 === 0) for (let j = 1; j < band.length; j++) {
      const [y, bottom] = band[j - 1], [h, top] = band[j];
      panel(a, TAU * (i + 2) / 96, y, h, 240, bottom, top);
    }
    const ridge = t => 9 + 6 * Math.cos(6 * t) + 3.8 * Math.sin(13 * t) + 1.8 * Math.sin(27 * t);
    const island = t => Math.max(0.1, 3.7 + 3 * Math.sin(t * 9) + 1.9 * Math.cos(t * 32));
    sky.quad(point(a, -1, 196), point(b, -1, 196), point(b, ridge(b), 196),
      point(a, ridge(a), 196), colors[0], colors[1]);
    sky.quad(point(a, -3, 184), point(b, -3, 184), point(b, island(b), 184),
      point(a, island(a), 184), haze, colors[2]);
    // Leave a broad opening to the west over the ocean.
    if (Math.sin(a) > -0.25 && Math.sin(a * 5.2) > -0.45) {
      for (let j = 0; j < 3; j++) {
        const k = i * 3 + j, left = a + (b - a) * j / 3;
        const width = 0.012 + k % 4 * 0.0027;
        const height = 2.5 + (k * 7 % 11) * 0.71 + (k % 9 ? 0 : 4.5);
        panel(left, left + width, -1.8, height, 174, haze, colors[3]);
        if (k % 3 === 0) panel(left + 0.003, left + width - 0.002, height, height + 0.88, 174, 0x72628a);
        if (k % 9 === 0) panel(left + 0.007, left + 0.0082, height, height + 3.5, 174, 0x6c5b84);
        if (k % 2 === 0) panel(left + 0.003, left + 0.008, height - 1.4, height - 1.1, 173, 0xd2917e);
      }
    }
  }
  for (const bearing of [-1.9, -1.18]) {
    // Small shipping silhouettes far beyond the navigable buoys.
    const q = (x, w, y, h, c) => panel(bearing + x, bearing + x + w, y, y + h, 170, c);
    q(-0.052, 0.109, -1, 1.72, 0x45476c);
    q(-0.043, 0.023, 0.7, 1.3, 0xcb7060);
    q(-0.019, 0.026, 0.7, 1.5, 0x6e6787);
    q(0.009, 0.022, 0.7, 1.4, 0xa55473);
    q(0.031, 0.017, 0.7, 3.25, 0xf6c1a6);
    q(0.036, 0.004, 3.95, 1.6, 0x47476c);
  }
  drawClouds(sky, point, palette);
  sky.floor(0, cap, 0, 2*cap+2, 2*cap+2, zenith);
  return sky;
}

function celestial(night) {
  const sky = new Geometry();
  // A striped sun during the day, a crescent and an irregular star field at night.
  for (let i = -16; i < 16; i++) {
    if (!night && i < -4 && i % 3 === 0) continue;
    const side = (s, j) => {
      const r = Math.sqrt(256 - j * j);
      return night ? [-39 + (s > 0 ? r : r * 0.38 - 0.06), 44 + j * 0.69, 207] : [-37 + s * r, 29 + j, 207];
    };
    sky.quad(side(-1, i), side(1, i), side(1, i + 1), side(-1, i + 1), night ? 0xe1e5ff : 0xfff4bb);
  }
  if (night) for (let i = 0; i < 206; i++) {
    const angle = i * 2.39996, y = 22 + (i * 37.5 % 176);
    const size = i % 12 ? 0.25 : 0.47;
    const t = size / 202;
    const p = (u, v) => [Math.sin(angle + u) * 202, y + v, Math.cos(angle + u) * 202];
    sky.quad(p(-t, 0), p(t, 0), p(t, size * 2), p(-t, size * 2), i % 3 ? 0xaab5dd : 0xd7c2a0);
  }
  return sky;
}

function makeSea() {
  const sea = new Geometry();
  sea.floor(0, -0.97, 0, 3100, 3100, 0x255579);
  return sea;
}

// Waves tile in world space, so steering the camera cannot move the water.
// Only one patch around the boat or swimmer is submitted, even far offshore.
function seaRipples() {
  const mesh = new Geometry();
  for (let i = 0; i < 230; i++) {
    const cx = ((i * 199 + i * i * 7) % 701) * 0.1 - 35;
    const cz = ((i * 97 + 11 * i * i) % 709) * 0.1 - 35;
    const size = 0.32 + i % 11 * 0.13;
    const color = [0x2d93a4, 0x429eac, 0x60bebe, 0xc5e6c5, 0x206f88, 0x2a8697][i % 6];
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
      const px = cx + 70 * x, pz = cz + 70 * z;
      mesh.floor(px, 0, pz, size, 0.11 + i % 3 * 0.05, color);
      if (!(i % 4)) mesh.floor(px + size * 0.48, 0, pz + 0.21, size * 0.57, 0.14, color);
    }
  }
  return mesh;
}

function bowWave() {
  const mesh = new Geometry();
  for (let i = 0; i < 16; i++) for (const side of [-1, 1]) {
    const x = (1.08 + i * 0.22) * side;
    mesh.floor(x, 0, 0.92 - i * 0.62, 0.49 + i % 3 * 0.18, 0.42 + i % 2 * 0.2, i % 3 ? 0xc4f7dc : 0x65cecc);
    if (i > 5) mesh.floor(x * 0.65, 0, 1.1 - i * 0.62, 0.32, 0.21, 0x79cbc4);
  }
  return mesh;
}

function signalBuoy() {
  const mesh = new Geometry();
  mesh.box(0, 0, 0, 1.84, 0.32, 1.84, INK);
  mesh.box(0, 0.28, 0, 1.46, 0.33, 1.46, 0xffaa27);
  mesh.box(0, 0.61, 0, 0.72, 1.45, 0.72, 0xee493c);
  mesh.box(0, 1.03, 0, 0.79, 0.55, 0.79, CREAM);
  mesh.box(0, 2.04, 0, 0.92, 0.18, 0.92, INK);
  mesh.box(0, 2.2, 0, 0.54, 0.55, 0.54, 0xffd249);
  return mesh;
}

function ridgeSegment(g,x,z,detail) {
  for(let i=1;i<ridgeRoad.length;i++) {
    const [a,ha]=ridgeRoad[i-1], [b,hb]=ridgeRoad[i];
    const point=(dx,t,y)=>[x+dx,ha+(hb-ha)*t+y,z+a+(b-a)*t];
    const stripe=(dx,r,color,l=0,h=1,base=.054)=>g.quad(
      point(dx-r,l,base),point(dx+r,l,base),point(dx+r,h,base),point(dx-r,h,base),color);
    stripe(0,4.3,0x484954,0,1,.024);
    for(const side of [-1,1]) {
      g.quad(point(side*4.3,0,.024),[x+side*10,.079,z+a],[x+side*10,.079,z+b],
        point(side*4.3,1,.024),side<0?0x62864b:0x426b4a,0x8a9858);
      stripe(side*3.96,.11,0xf6e2b1);
      if(detail) {
        stripe(side*3.22,.43,0x42424d,0,1,.043);
        for(const t of [.12,.56]) stripe(side*4,.18,0xffc865,t,t+.12,.066);
      }
    }
    for(const t of [.06,.56]) stripe(0,.1,0xffce7e,t,t+.25);
  }
}

function street(g, x, z, coast, detail) {
  const cx = x / BLOCK, cz = z / BLOCK, district = districtFor(cx, cz);
  const port = district === 'coast' || district === 'docks';
  const downtown = district === 'center' || district === 'market';
  const edge=isCityFringe(cx,cz), park = district === 'park' || edge;
  const [asphalt,stone]=streetPalette[district] || [0x4a4959,0xb8aa88];
  const pavement = park ? 0x78955d : stone;
  const left = coast ? COAST : x, width = x + BLOCK - left;
  const west = cityRoadWidth(cx,cz,false) / 2, east = cityRoadWidth(cx+1,cz,false) / 2;
  const south = cityRoadWidth(cx,cz,true) / 2, north = cityRoadWidth(cx,cz+1,true) / 2;
  const padX = left + (width + west - east) / 2, padZ = z + (BLOCK + south - north) / 2;
  const base = g.colors.length;
  g.floor(left + width / 2,0,z + BLOCK / 2,width,BLOCK,asphalt);
  tagSurface(g, base, SURFACE.asphalt);
  const terrace = g.colors.length;
  if (edge) g.floor(padX,.078,padZ,width-west-east,BLOCK-south-north,0x64874e);
  else {
    g.box(padX,0,padZ,width-west-east,.07,BLOCK-south-north,tint(pavement,.86));
    g.floor(padX,.078,padZ,width-west-east-.18,BLOCK-south-north-.18,pavement);
  }
  tagSurface(g, terrace, park ? SURFACE.turf : SURFACE.paving);
  // Cut the four hard corners back to a rounded curb. All pieces are
  // flush overlays so wheels still follow the original street collision.
  if (!coast && !park && !['airfield','base','beach'].includes(district)) {
    const radius = downtown ? 3.2 : 2.35;
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const dx = sx === -1 ? west : east, dz = sz === -1 ? south : north;
      if (!dx || !dz) continue;
      const corner = [x+30+sx*(30-dx),.084,z+30+sz*(30-dz)];
      const point = (r,t) => [corner[0]-sx*(radius-r*Math.cos(t)),.084,corner[2]-sz*(radius-r*Math.sin(t))];
      for (let i=0;i<4;i++) {
        const a=i*Math.PI/8, b=a+Math.PI/8;
        g.quad(corner,point(radius,a),point(radius,b),corner,asphalt);
        g.quad(point(radius,a),point(radius-.21,a),point(radius-.21,b),point(radius,b),i%2?0xd7c4a6:0xae9b89);
      }
    }
  }
  if (coast) {
    const start=z===0?6.2:0, end=z===-60?53.8:60;
    g.box(COAST+.29,-1.1,z+(start+end)/2,.58,1.17,end-start,z<360 ? 0xe8b687 : 0xf5c682);
    if (!edge && z<360) for (let i=4;i<BLOCK;i+=8) {
      if(Math.abs(z+i)<6.2)continue;
      g.box(COAST+.5,0,z+i,.65,.91,.65,INK);
      g.box(COAST+.5,.91,z+i,.72,.18,.72,CREAM);
    }
  }
  // Each block owns one entire segment of each street. Missing segments
  // become connected lawns with a winding shared footpath, never crosswalks.
  if (greenJunction(cx,cz)) {
    const start = g.colors.length;
    g.floor(x,.095,z,17,17,0x71985c);
    tagSurface(g, start, SURFACE.turf);
    const inset=cz>=4 ? 0xb67650 : cz<0 ? 0x9e5757 : 0x487e76;
    const diamond=(r,y,color)=>g.quad([x-r,y,z],[x,y,z-r],[x+r,y,z],[x,y,z+r],color);
    diamond(4.1,.122,0xdbba89);
    diamond(3.1,.125,inset);
    diamond(2.76,.128,0xf3d19d);
    diamond(2.13,.131,inset);
    if (detail) for (const dx of [-1,1]) for (const dz of [-1,1]) {
      g.quad([x,.136,z],[x+dx*.42,.136,z],[x+dx*.92,.136,z+dz*.92],
        [x,.136,z+dz*.42],0xffdc9d);
    }
  }
  for (const horizontal of [false,true]) {
    const lane = horizontal ? south : west;
    const rect = (u,v,w,d,h,c) => horizontal ?
      g.floor(x+u,h,z+v,w,d,c) : g.floor(x+v,h,z+u,d,w,c);
    const line=(u,length,width,y,colour)=>{
      const start=g.colors.length;
      rect(u,0,length,width,y,colour);
      tagSurface(g,start,SURFACE.line);
    };
    if (greenLink(cx,cz,horizontal)) {
      const point = (p,v) => horizontal ? [p.x,.118,p.z+v] : [p.x+v,.118,p.z];
      const start = g.colors.length;
      const field=edge || (horizontal?isCityFringe(cx,cz-1):isCityFringe(cx-1,cz));
      rect(30,0,46.9,17,.094,field?0x678b50:park?0x78955d:0x71985c);
      tagSurface(g, start, SURFACE.turf);
      const walk=greenWalk(cx,cz,horizontal);
      for (let i=1;i<walk.length;i++) {
        const a=walk[i-1], b=walk[i];
        g.quad(point(a,-1.16),point(a,1.16),point(b,1.16),point(b,-1.16),0xdbba89);
      }
      continue;
    }
    if (!lane) continue;
    if(coast&&horizontal&&cz===0){
      for(let i=33;i<53;i+=7)line(i,3.3,.18,.018,0xffce7e);
      for(const s of [-1,1])rect(41.5,s*4.59,23,.14,.021,0xe5d1a7);
      continue;
    }
    if (edge) {
      if(!horizontal && ((x===420 && z===60) || (x===300 && z===420))) {
        ridgeSegment(g,x,z,detail);
        continue;
      }
      for (const s of [-1,1]) rect(30,s*(lane-.36),46,.14,.021,0xe5d1a7);
      for (let i=10;i<=50;i+=8) line(i,3.7,.15,.019,0xf2daad);
      continue;
    }
    if (horizontal && lane>6 && cz>=-5) for (const s of [-1,1]) {
      const v=s*(lane-1.16);
      rect(30,v,38,1.31,.013,port?0x995450:0x357378);
      rect(30,v-s*.71,38,.09,.018,port?0xe2b28b:0x99bdac);
      if (detail) for (const u of [18,30,42]) {
        rect(u,v,1.05,.134,.019,0xe4e0bd);
        for (let k=0;k<3;k++) rect(u+s*(.28+k*.17),v,.18,.8-.25*k,.0195,0xe4e0bd);
      }
    }
    for (let i=12;i<52;i+=7) line(i,3.35,.18,.018,0xffce7e);
    for (const sign of [-1,1]) {
      rect(30,sign*(lane-.42),46,.13,.016,0xbba298);
      if(detail && cz>=-5 && cz<6 && cx>-5) {
        // A shoulder on each side connects the paving and the road,
        // including where two different districts share the centreline.
        const stone=port?0x928477:downtown?0xdbbc9e:0xb5a780;
        const edge=sign*(lane+.21);
        rect(30,edge,41,.37,.113,stone);
        for(let k=0;k<10;k++) {
          const u=12+k*4;
          rect(u,edge,district==='market'?2.1:.17,.38,.128,
            district==='market'?0xa34d3e:port?0x594b50:0x887375);
        }
        if(district==='center') {
          rect(30,sign*(lane+1.76),39,.13,.112,0x7a7673);
          for(let k=0;k<10;k++) rect(12+k*4,sign*(lane+1.04),.065,1.35,.116,0x766b6b);
        }
        if(port) for(let k=0;k<5;k++) rect(24+k*3,sign*(lane-.49),1.74,.36,.059,0xffb153);
      }
      for (let j=1-lane;j<lane-.5;j+=1.25) rect(30+sign*21.8,j,2.14,.63,.021,0xe4cdb5);
      if (!detail || cz>=6 || cz< -5) continue;
      const across = (horizontal ? sign : -sign)*2.74;
      rect(30+20*sign,across,.31,Math.min(lane-1,4.45),.03,0xd2c5b3);
      if (downtown || port) {
        rect(30+15*sign,across,2,.28,.026,0xd2c5b3);
        for (let i=0;i<4;i++) rect(30+(15.6+i*.24)*sign,across,.25,1.54-i*.4,.027,0xd2c5b3);
      }
      if (lane>6 && !horizontal) {
        rect(30,sign*4.36,25,.08,.026,0x93878a);
        for (let i=-2;i<=2;i++) rect(30+i*6.24,sign*5.28,.13,1.84,.027,0xcab6a0);
      }
      rect(30-sign*17,sign*(lane-.77),1.12,.58,.032,0x29293b);
      for (let i=-2;i<=2;i++) rect(30-sign*17+i*.19,sign*(lane-.77),.064,.5,.038,0x716777);
    }
  }
  return {x,z,asphalt,stone,west,south,edge,park,district};
}

function palm(g, x, z, h) {
  const lean = Math.sin(x + z) * 0.72;
  const crown = x + lean;
  for (let i = 0; i < 5; i++) {
    const trunk = (a, f) => [x + f * lean + Math.cos(a) * 0.19, f * h, z + Math.sin(a) * 0.19];
    const a = i * TAU / 5, b = (i + 1) * TAU / 5;
    g.quad(trunk(a, 0), trunk(b, 0), trunk(b, 1), trunk(a, 1), 0x694858, i < 3 ? 0xab6d53 : 0x8c5052);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + lean, r = 2.35 + (i % 3) * 0.36;
    const leaf = (t, s, y) => [crown + Math.cos(a) * t - Math.sin(a) * s, h + y,
      z + Math.sin(a) * t + Math.cos(a) * s];
    const color = [0x2d7970, 0x488664, 0x1a605c][i % 3];
    const high = i % 3 * 0.4;
    const mid=leaf(r*.55,0,high+.23), tip=leaf(r,0,high-.98);
    for(const side of [-1,1]) {
      const edge=leaf(r*.54,side*.46,high);
      g.quad(leaf(0,0,0),leaf(r*.14,side*.18,.03),edge,mid,color,tint(color,1.21));
      g.quad(mid,edge,leaf(r*.86,side*.24,high-.61),tip,tint(color,1.21),color);
    }
  }
}

// Five-row lettering, built into the storefront, stays sharp at every scale.
const LETTERS = {
  7: [7, 1, 1, 2, 2],
  N: [5, 7, 7, 7, 5], V: [5, 5, 5, 5, 2], E: [7, 4, 6, 4, 7], R: [6, 5, 6, 5, 5],
  A: [2, 5, 7, 5, 5], F: [7, 4, 6, 4, 4], G: [7, 4, 5, 5, 7],
  I: [7, 2, 2, 2, 7], M: [17, 27, 21, 17, 17], O: [7, 5, 5, 5, 7],
  P: [7, 5, 7, 4, 4], S: [7, 4, 7, 1, 7], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7]
};

function coastGate(pc,app,parent,base,lights) {
  const g = new Geometry(), flash = new Geometry();
  const jade=0x206065, brass=0xffae38, red=0xe44039;
  for (const sign of [-1,1]) {
    const z=sign*6.62;
    g.box(0,0,z,1.55,1.05,1.16,0x79808a);
    g.box(0,.96,z,.65,5.6,.62,jade);
    g.box(0,6.54,z,.85,.21,.87,brass);
    g.box(0,1.08,z,.84,1.43,.94,INK);
    for(let i=0;i<3;i++)g.box(0,1.17+.43*i,z,.88,.21,.97,brass);
    // Raised arms at the city toll. The roadblock itself is beyond the ramp.
    for (let i=0;i<8;i++)g.box(.35,1.14+i*.57,sign*6.01,.21,.56,.25,i%2?CREAM:red);
    for(let i=0;i<13;i++){
      const x=i*2.4;
      g.box(x,.54,sign*6.97,.13,.87,.13,0x7d889a);
      g.box(x+1.2,.69,sign*6.97,2.4,.25,.125,0xadbaca);
      g.box(x,.86,sign*6.87,.11,.14,.09,brass);
    }
    for (let i=0;i<3;i++)g.box(2.4+2.1*i,.126,sign*3.53,.32,.02,5.5,brass);
    for(const offset of [3.26,3.74]){
      g.box(.27,4.9,sign*offset,.14,.59,.51,INK);
      flash.box(.35,5.08,sign*offset,.13,.2,.3,0x6bf3b7);
    }
    g.box(0,5.36,sign*4.96,.38,.47,3.45,jade);
    g.box(0,5.42,sign*5.15,.44,.19,2.63,brass);
  }
  g.box(0,5.83,0,.62,.39,13.31,jade);
  storefront((u,y,w,h,d,c)=>g.box(.29,y+1.96,-u+1.42,d,h,w,c),'INVER',0x77c7c8);
  storefront((u,y,w,h,d,c)=>g.box(.29,y+1.96,-u-3.92,d,h,w,c),'A7',brass);
  const beam=g.render(pc,app,parent,'Inver · Coastal road',base);
  const lamps=flash.render(pc,app,parent,'Inver · Warning lamps',lights);
  for(const part of [beam,lamps])part.setPosition(gateX,terrainHeight(gateX,0),0);
  return {beam,lamps};
}

function storefront(panel, label, color) {
  const size = label === 'GYM' ? 0.34 : 0.29;
  const width = (label.length * 4 - 1 + (label.includes('M') ? 2 : 0)) * size;
  const stroke = label === 'GYM' ? 0x8cc4b0 : 0xdd8f6c;
  const ground = label === 'GYM' ? 0x173f48 : 0x422837;
  panel(0, 3.38, width + 1.52, 2.02, 0.31, color);
  panel(0, 3.49, width + 1.28, 1.80, 0.35, ground);
  panel(0, 3.53, width + 1.04, 0.048, 0.37, stroke, stroke, true);
  panel(0, 5.19, width + 1.04, 0.057, 0.37, stroke, stroke, true);
  let left = -width / 2;
  for (const letter of label) {
    const cols = letter === 'M' ? 5 : 3;
    LETTERS[letter].forEach((row, y) => {
      for (let x = 0; x < cols; x++) {
        if (!(row & (1 << (cols - x - 1)))) continue;
        const from = x;
        while (x + 1 < cols && (row & (1 << (cols - x - 2)))) x++;
        const base = label === 'GYM' ? 4.46 : 4.32;
        panel(left + (from + x + 1) * size / 2, base + (1.5 - y) * size,
          (x - from + 1) * size, size, 0.39, label === 'GYM' ? 0xbbdcca : 0xf7cfa1, CREAM, true);
      }
    });
    left += (cols + 1) * size;
  }
}

import { hasAwning } from './parkour.mjs';
import { refuge, gateWidth, gateHeight } from './warehouse.mjs';

// Window displays use the existing two block meshes. Recesses, frames and
// painted details are at distinct depths so they hold up at a grazing angle.
function glazedBay(panel,u,y,w,h,lit,seed,kind,detail) {
  const wood=seed%2?0x713f3c:0x423953, warm=0xefd39e, shade=0x383451;
  const palette=seed%4;
  const colour=[0x4c8290,0xae5842,0x497465,0xa97559][palette];
  const warmth = [0xb97a57, 0xaa6b55, 0xc18b68, 0xac805f][palette];
  const base=lit?[warmth, 0xe6bb91]:[0x26273f,0x616e89];
  if(kind==='industrial'){
    // Upper strip glazing above a weathered ribbed plinth.
    panel(u,y,w,h,.048,0x364351,0x707f83);
    panel(u,y+h*.35,w-.17,h*.55,.067,base[0],base[1],lit,true);
    if(!detail)return;
    for(const i of [-1,0,1])panel(u+i*w*.235,y+h*.33,.052,h*.57,.09,0x283244);
    panel(u,y+h*.59,w,.068,.091,0x283244);
    for(let i=-2;i<=2;i++)panel(u+i*w*.16,y+.04,.044,h*.29,.072,0x4a5259);
    panel(u,y+h*.29,w,.074,.091,0x283244);
    return;
  }
  const home=kind==='house'||kind==='apartments';
  panel(u,y,w,h,.042,base[0],base[1],lit,true);
  if(!detail||w<1)return;
  const sill=y+.12*h;
  if(home){
    if(seed%4===1){
      // Venetian blinds with daylight slit beneath.
      const length=seed%3===1 ? .48 : .74;
      panel(u,y+h*(1-length),w-.05,h*length,.065,colour,tint(colour,.73));
      for(let i=0;i<4;i++)panel(u,y+h*(1-length+.103*i),w-.055,.032,.084,shade);
    }else{
      for(const sign of [-1,1]){
        const width=(sign===1&&seed%5===0 ? .34 : .15)*w;
        panel(u+sign*(w-width)/2,y,width,h,.066,wood,tint(colour,1.14));
        panel(u+sign*(w*.5-width*.77),y+.02,.042,h-.02,.081,colour);
      }
      if(seed%3===0){
        const dx=.21*w;
        panel(u+dx,sill,.075,.51,.073,wood);
        panel(u+dx,sill+.39,.26,.19,.084,0xfa9e55,warm,lit);
        panel(u+dx,sill+.53,.19,.12,.089,warm,0xffefd0,lit);
      }
    }
    if(seed%4===0||seed%5===3){
      panel(u,y-.094,w*.79,.23,.17,0x8f4136,0xc57048);
      for(let j=-1;j<=1;j++){
        const x=u+w*j*.23;
        panel(x,y+.121,w*.235,.13+Math.abs(j)*.09,.156,0x315347,0x529460);
        panel(x+.055*j,y+.22+Math.abs(j)*.065,.115,.09,.178,j?0xffdb77:0xfb7276);
      }
    }
  }else if(h>1.8&&(kind==='shop'||kind==='shopping'||kind==='cafe'||kind==='restaurant')){
    panel(u,sill,w-.16,.11,.072,wood,colour);
    // Different merchandise in each bay, seen from all street approaches.
    for(let i=-1;i<=1;i++){
      const x=u+i*.274*w;
      const c=[0xe58e4b,0xaf5162,0x559b94,0xf4d79e][(seed+i+4)%4];
      if(seed%3===0||kind==='cafe'){
        panel(x,sill+.11,.155,.37,.082,c,warm);
        panel(x,sill+.48,.078,.115,.087,c);
        panel(x,sill+.26,.155,.108,.093,0xf2da9c);
      }else if(seed%3===1){
        const clothes=kind==='shopping';
        panel(x,sill+.11,clothes ? .28 : .25,.48,.083,c);
        panel(x,sill+.42,.42,.18,.092,c);
        panel(x,sill+.6,.119,.078,.085,shade);
        panel(x,sill+.685,.18,.24,.084,warm);
      }else{
        for(let j=0;j<3;j++)panel(x+(j-1)*.127,sill+.11,.105,.21+((j+seed)%4)*.1,.083,j===1?c:colour);
      }
    }
    panel(u,y+h-.28,w-.13,.081,.079,0xffe3a1,0xfff8cb,true);
  }else if(seed%3===0){
    panel(u,y+.42,w*.85,.065,.068,shade);
    panel(u+w*.19,y+.49,w*.26,.36,.087,0x2d3040);
    panel(u+w*.19,y+.55,w*.22,.25,.093,0x4a879e,0x8dc7cc,lit);
  }
  if(seed%3!==1){
    panel(u-w*.21,y+h*.68,w*.26,.057,.113,lit?warm:0x8098b9);
    panel(u-w*.16,y+h*.74,w*.26,.047,.114,lit?warm:0x788caf);
  }
}

function depotSkin(panel,b,face,span,detail,seed){
  const stripe=[0xce5d43,0x5fa59d,0xd8a254,0x886b87,0x407e96][seed%5];
  const rr=b.h;
  panel(0,rr-.66,span,.41,.074,0x313e4e,stripe);
  panel(0,rr-.26,span,.085,.075,0xffd498);
  if(!detail)return;
  for(const side of [-1,1]){
    panel((span*.5-.28)*side,.12,.38,rr-.42,.123,0x485564,0x7c9094);
    for(let k=0;k<5;k++)panel((span*.5-.28)*side,.19+k*.17,.39,.158,.139,k%2?0x222939:0xf5b341);
  }
  if(face===0||span<9)return;
  // Painted loading bay numbers and a box or wave pictogram.
  const size=Math.min(.245,(rr-1.78)/8);
  const top=rr-.92;
  const left=-span*.29;
  const id=String(10+seed%89);
  const font=['75557','26227','71247','71717','55711','74717','74757','71122','75757','75717'];
  panel(left,top-size*7,9*size,7*size,.149,0x283444);
  for(let n=0;n<2;n++){
    const c=font[Number(id[n])];
    for(let k=0;k<5;k++)for(let j=0;j<3;j++)
      if((Number(c[k])>>j)&1)panel(left+(4*n-1-j)*size,top-size*(k+2),size,size,.16,0xffe39b);
  }
  const right=span*.28;
  panel(right,.32,Math.min(4,span*.25),.91,.146,stripe);
  for(let i=-2;i<=2;i++)panel(right+i*.325,.48,.188,.24+.13*((seed+i+3)%4),.16,0xffe5bf);
}

function facade(g, b, face, detail) {
  const { x, z, w, d, h, landmark } = b;
  const alongX = face < 2;
  const sign = face % 2 ? 1 : -1;
  const span = alongX ? w : d;
  const depth = alongX ? d / 2 : w / 2;
  const point = (u, y, offset) => alongX
    ? [x + u * sign, y, z + sign * (depth + offset)]
    : [x + sign * (depth + offset), y, z - u * sign];
  function panel(u, y, width, height, offset, color, top, illuminated = false, glass = false) {
    const l = u - width / 2, r = u + width / 2;
    const surface = illuminated ? g.lights : g;
    surface.quad(point(l, y, offset), point(r, y, offset),
      point(r, y + height, offset), point(l, y + height, offset), color, top);
    if(glass&&!illuminated)tagSurface(g,g.colors.length-16,SURFACE.glass);
  }
  const store = (face === 0 || face === 2) && ['pizzeria', 'gym'].includes(landmark);
  const accent = landmark === 'pizzeria' ? 0xbf4b43 : landmark === 'gym' ? 0x326b67
    : landmark ? 0xff983b : [0x276469, 0xb14d45, 0x464365][b.palette % 3];
  const wideGlass = b.kind === 'shopping' || b.kind === 'office';
  const industrial=b.kind==='warehouse'||b.kind==='hangar';
  const address=Math.abs(Math.round(x*37+z*23));
  const cols = Math.max(2, Math.floor(span / (wideGlass ? 5.3 : 3.34)));
  const spacing = span / cols;
  if (b.tower) curtainWall(g,b,face,span,panel,detail);
  const rows = b.tower ? 2 : Math.floor(h / 3.1);
  for (let row = 0; row < rows; row++) {
    if (store && row > 0) continue;
    for (let col = 0; col < cols; col++) {
      const center = (col + .5) * spacing - span / 2;
      const y = row * 3.1;
      const entrance = row === 0 && face === 0 && Math.abs(center) < spacing * .51;
      if (entrance && Math.abs(center) < .1) continue;
      const u = center + (entrance ? Math.sign(center) * .51 : 0);
      const lit = (col + row * 4 + b.palette + face) % 5 === 0 || store;
      const width = spacing * (wideGlass ? 0.87 : row ? 0.54 : 0.82) - (entrance ? 1.02 : 0);
      const base = y + (row ? .95 : .5);
      const depth=industrial?'industrial':b.kind;
      // Keep the small props on the two floors readable from the street.
      const dressed=detail&&!b.tower&&!b.civic&&!store&&row<2;
      glazedBay(panel,u,base,width,y+2.52-base,lit,address+17*face+col+7*row,depth,dressed);
      if (detail) {
        panel(u, y + 2.45, width + 0.22, 0.14, 0.059, 0x63455a);
        panel(u, base, 0.078, y + 2.45 - base, 0.124, INK);
        panel(u, base - 0.14, width + 0.19, 0.14, 0.065, CREAM);
      }
    }
  }
  if(industrial&&!b.civic)depotSkin(panel,b,face,span,detail,address);
  const entry = b.door;
  if (entry && (alongX ? entry.normalZ : entry.normalX) === sign) {
    const u = alongX ? (entry.x - x) * sign : -(entry.z - z) * sign;
    // The actual hinged leaf belongs to scene-life. Keep only its recessed
    // shadow, jambs and transom here so opening it reveals a single void.
    panel(u,.06,1.43,2.46,.063,0x141523,0x080d19);
    for (const side of [-1,1]) {
      panel(u+side*.802,.07,.174,2.54,.116,tint(accent,.52),accent);
      g.quad(point(u+side*.715,.07,.063),point(u+side*.715,.07,.116),
        point(u+side*.715,2.51,.116),point(u+side*.715,2.51,.063),INK);
    }
    panel(u,2.52,1.88,.18,.116,accent,CREAM);
  }
  if (store) storefront(panel, landmark === 'gym' ? 'GYM' : face === 2 ? 'SOFIA' : 'PIZZA', accent);
  if (!detail || b.tower) return;
  if (hasAwning(b,face)) {
    const stripes = store ? 17 : 11;
    for (let i = 0; i < stripes; i++) {
      const size = (span - 1) / stripes;
      const left = -span / 2 + 0.5 + size * i;
      const color = i % 2 ? CREAM : accent;
      g.quad(point(left, 2.76, 1.03), point(left + size, 2.76, 1.03),
        point(left + size, 3.3, 0.025), point(left, 3.3, 0.025), color);
      panel(left + size / 2, 2.5, size, 0.26, 1.03, tint(color, 0.88));
    }
  }
}

function buildingPaint(b) {
  const {h,palette}=b;
  return b.tower ? towerColor(b) : b.civic === 'hospital' ? 0xe1dfcb : b.civic === 'justice' ? 0x72808b :
    b.kind === 'shopping' || h > 35 ? 0x728ba0 : b.kind === 'warehouse' ?
      [0xae6d50,0x717d85,0x427877,0x5e6681,0xa48462,0x927672][palette%6] : PAINT[palette % PAINT.length];
}

function building(g, b, detail) {
  const { x, z, w, d, h, palette } = b;
  const paint=buildingPaint(b);
  g.floor(x + 0.84, 0.092, z - 1.15, w + 2.33, d + 2.95, 0x806477);
  const walls = g.colors.length;
  g.box(x, 0, z, w, h, d, paint, 0.65);
  if (!b.tower && !b.civic && h < 25 && /^(pizzeria|house|warehouse|gym|apartments|shop|garage)$/.test(b.kind))
    tagSurface(g, walls, SURFACE.bond, 16);
  g.box(x, h - 0.1, z, w + 0.5, 0.35, d + 0.5, 0xf1c9a4);
  if (!b.tower) g.floor(x, h + 0.27, z, w - 0.42, d - 0.42, 0x995f64);
  if (b.roof === 'gable') {
    const a = z - d / 2, c = z + d / 2, l = x - w / 2, r = x + w / 2;
    const y = h + 0.22, peak = y + 1.6;
    g.quad([l, y, a], [l, y, c], [x, peak, c], [x, peak, a], 0x754958, 0xa46b62);
    g.quad([r, y, c], [r, y, a], [x, peak, a], [x, peak, c], 0x5d4053, 0x90605c);
    g.quad([l, y, a], [r, y, a], [x, peak, a], [x, peak, a], paint);
    g.quad([r, y, c], [l, y, c], [x, peak, c], [x, peak, c], paint);
  } else if (b.roof === 'terrace') {
    g.box(x, h + 0.21, z - d * 0.43, w * 0.89, 0.49, 0.2, CREAM);
    g.box(x - w * 0.39, h + 0.21, z, 0.2, 0.49, d * 0.86, CREAM);
  }
  if (b.tower) {
    crown(g,b);
    towerLobby(g,b,detail);
  } else if (h > 7) g.box(x + 1.1, h + 0.26, z + 1.4, w * 0.45, 1.7, d * 0.37, paint);
  for (let face = 0; face < 4; face++) facade(g, b, face, detail);
  if (!detail) return;
  if (h > 8 && palette % 2 === 0) {
    g.box(x - 3, h + 0.26, z - 2.5, 0.1, 4.65, 0.1, INK);
    for (const y of [3, 3.62, 4.24]) g.box(x - 3, h + y, z - 2.5, 1.8, 0.09, 0.09, INK);
  }
}

// Inland silhouettes for fast travel and rooftops. The batch sits inside the
// normal blocks, so nearby geometry hides it without switching whole tiles.
// It uses the same addresses as collisions and the street-level renderer.
export function makeDistantCity(closed) {
  const g = new Geometry();
  for (let cz = -TILE; cz <= TILE; cz++) for (let cx = -5; cx <= TILE; cx++) {
    const left = Math.max(COAST, cx * BLOCK), width = (cx + 1) * BLOCK - left;
    const x = left + width / 2, z = (cz + 0.5) * BLOCK;
    const district = districtFor(cx, cz);
    const runway = cz === -7 && district === 'airfield';
    const ground = { airfield: 0x838290, base: 0x7c8668, beach: 0xe5c78a, park: 0x739c68,
      docks: 0x928b8e, coast: 0x86a19c, market: 0xbc8e71 }[district] ?? 0xbca38a;
    if (runway) {
      g.floor(x, -0.32, z, width, 26, 0x555765);
      for (const side of [-1, 1]) g.floor(x, -0.32, z + 21.5 * side, width, 17, 0x7c9472);
    } else {
      g.floor(x, -0.58, z, width, BLOCK, 0x424358);
      const l = cityRoadWidth(cx,cz,false)/2, r = cityRoadWidth(cx+1,cz,false)/2;
      const s = cityRoadWidth(cx,cz,true)/2, n = cityRoadWidth(cx,cz+1,true)/2;
      g.floor(x+(l-r)/2,-.23,z+(s-n)/2,width-l-r,BLOCK-s-n,isCityFringe(cx,cz)?0x64874e:ground);
    }
    for (const b of buildingsFor(cx, cz)) {
      if(closed?.[b.id]||b.civic==='nightMarket')continue;
      const paint = b.tower ? towerColor(b) : PAINT[b.palette % PAINT.length];
      g.box(b.x, -0.38, b.z, b.w - 0.5, b.h, b.d - 0.5, paint, 0.63);
      g.floor(b.x, b.h - 0.18, b.z, b.w - 0.91, b.d - 0.91, 0x985d69);
      if (b.tower) {
        crown(g,b,true);
        for(let y=12;y<b.h-2;y+=14) g.box(b.x,y,b.z,b.w-.35,1.43,b.d-.35,0xb1bbc7);
      }
    }
  }
  return g;
}

export function makeBlock(cx, cz, detail, state,rayLight=false) {
  const g = new Geometry();
  if(rayLight)g.rayStep=detail?(rayLight==='deep'?1.6:2.5):6;
  g.lights = new Geometry();
  if(lichtBlock(cx,cz)){
    drawParking(g,cx,cz,detail);
    drawLichtBlock(g,cx,cz,detail,state);
    return g;
  }
  const x = cx * BLOCK, z = cz * BLOCK;
  const coast = x < COAST;
  const district=districtFor(cx,cz);
  const roads = cz === -7 && cx >= 0 ? null : street(g, x, z, coast, detail);
  drawDistrict(g, cx, cz, detail);
  concourses(g,cx,cz,detail);
  drawStreetDetails(g, cx, cz, detail);
  drawJumpLanes(g,cx,cz,detail);
  drawParking(g,cx,cz,detail);
  if(cx===4&&cz===6)drawTables(g,detail);
  addNeighbourhood(g,cx,cz,detail,state);
  for (const stop of busStops) if (Math.floor(stop.x / BLOCK) === cx && Math.floor(stop.z / BLOCK) === cz) {
    const { x, z } = stop;
    g.floor(x, 0.146, z, 2.26, 2.26, 0x213347);
    g.floor(x, 0.165, z, 2.08, 2.08, 0x137773);
    g.floor(x, 0.181, z, 1.58, 0.33, 0xffe396);
    for (const side of [-1, 1]) g.floor(x + side * 0.57, 0.181, z, 0.38, 1.62, 0xffe396);
  }
  const houses = buildingsFor(cx, cz);
  for (const b of houses) {
    if(state?.siteDamage?.closed[b.id]){closedSite(g,b,detail);continue;}
    if(b.civic==='nightMarket'){drawMarket(g,marketSign,b,detail);continue;}
    building(g, b, detail);
    drawArchitecture(g, b, detail);
    if(b.district==='airfield') terminalFacade(g,b,detail);
    if (detail) {
      districtDecor(g,b);
      streetFront(g,b);
    }
  }
  for (const p of propsFor(cx, cz)) {
    if (p.kind === 'crane' || p.id?.startsWith('strand:') || !propCondition(state,p)) continue;
    if(detail && p.kind==='lamp' && !hasSignal(p)) banner(g,p,district);
    if(detail && p.kind==='tree') treeBed(g,p,district);
    if (['bin', 'box', 'beacon', 'cart', 'railPier', 'railLift'].includes(p.kind) || drawCityProp(g, p, detail)) continue;
    if (p.kind === 'tree') {
      if (coast || district === 'coast' || district === 'beach') palm(g, p.x, p.z, p.h);
      else canopy(g, { ...p, y:terrainHeight(p.x,p.z), kind: ['poplar','fir','oak'][Math.abs(Math.round(p.x+p.z))%3] },'street',detail&&!isCityFringe(cx,cz));
      continue;
    }
    const color = p.kind === 'planter' ? 0xa9554d : 0x4c4960;
    g.box(p.x, 0.1, p.z, p.w, p.h, p.d, color, 0.62);
    if (p.kind === 'planter') {
      g.box(p.x, p.h, p.z, p.w * 0.74, 0.3, p.d * 0.72, 0x4d8672);
      for (const i of [-0.35, 0, 0.35]) g.box(p.x + i, p.h + 0.28, p.z + i, 0.18, 0.14, 0.22, i ? 0xfa6956 : 0xffc155);
    } else {
      g.box(p.x, p.h - 0.1, p.z, p.w + 0.02, 0.11, p.d + 0.02, 0xffcf65);
    }
  }
  addSurfaceDetail(g, roads, houses, detail, state, buildingPaint);
  return g;
}

export function makeLichtDistance(includeAlps = true,closed){
  const g=new Geometry();
  const cuts=[0,6,10,50,54,60];
  for(const {cx,cz,park} of lichtBlocks){
    for(let i=1;i<cuts.length;i++)for(let j=1;j<cuts.length;j++){
      const x=cx*60+(cuts[i]+cuts[i-1])/2, z=cz*60+(cuts[j]+cuts[j-1])/2;
      const type=lichtSurface(x,z);
      if(type!=='canal')g.floor(x,-.37,z,cuts[i]-cuts[i-1],cuts[j]-cuts[j-1],
        type==='land'?park?0x477058:0x797478:0x373b52);
    }
  }
  drawLichtSkyline(g,closed);
  if (includeAlps) distantAlps(g);
  return g;
}

// A single high-altitude layer. The shallow shelves follow the playable
// canal grid. The low cloud banks and glints have world-space parallax, and
// never enter the batches used when walking or driving at street level.
export function makeHighCoast(){
  const g=new Geometry();
  let seed=714;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const {cx,cz} of lichtBlocks){
    for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
      if(lichtBlock(cx+a,cz+b))continue;
      const x=(cx+.5)*60+a*30,z=(cz+.5)*60+b*30;
      const p=(along,out,level)=>[x+a*out+b*along,level,z+b*out-a*along];
      for(let i=-30;i<30;i+=10){
        const length=7+rand()*9;
        g.quad(p(i,0,-.34),p(i+10,0,-.34),p(i+10,length,-.58),p(i,length,-.58),0x75b9ae,0x286487);
        g.quad(p(i,-.7,.47),p(i+10,-.7,.47),p(i+10,1,.44),p(i,1,.44),0xf2cc99);
      }
    }
  }
  for(let i=0;i<1800;i++){
    const x=-1600+rand()*1500,z=-540+rand()*1150;
    if(inLicht(x,z)||x> -300||z>415&&x> -1050&&x< -435)continue;
    const w=2+rand()**3*20;
    g.floor(x,-.14,z,w,.62+rand()*1.66,i%5===0?0xffdda6:i%2?0x4d99ba:0x316c8b);
  }
  const bank=(x,y,z,r)=>{
    // Stagger the shelves of each cloud. A long shadow and a warm
    // sunward edge read even at tablet pixel resolution.
    for(let k=-3;k<=3;k++){
      const w=r*(.34+rand()*.65),d=r*(.13+rand()*.18);
      const cx=x+k*r*.33,cz=z+(rand()-.5)*r*.48,h=y+(3-Math.abs(k))*3+rand()*5;
      g.box(cx,h-7,cz,w,6,d,0xc897ac,.82);
      g.box(cx-w*.06,h-1,cz+d*.14,w*.93,2.5,d*.84,0xffceaf,.88);
      g.floor(cx-w*.08,h+1.6,cz+d*.26,w*.78,d*.54,0xffedce);
    }
  };
  for(const b of [[-1005,136,346,55],[-1096,114,198,91],[-439,132,285,79],[-334,92,138,96],
    [-600,214,-180,134],[-1130,208,-214,175],[-1248,167,546,85],[-548,108,516,52],
    [-884,152,461,27],[-932,214,80,36],[-311,219,-159,94],[-1245,201,73,127]])bank(...b);
  return g;
}

// Rebuild at most one block per frame while moving. The differing thresholds
// keep detail stable when the player drives along a streaming boundary.
export function streamBlocks(pc, app, root, material, bright, scheduler=globalThis) {
  const loaded = new Map();
  let lastRevision, lastDamage, rayLight=false, oldAtlas,oldDay,oldChange,oldSeason,oldWalks;
  let compact = false, replan = false;
  let missingTrees = new Map();
  const changedSites = new Set();
  let anchorX = Infinity, anchorZ = Infinity, pending = [], radius = 138, arrival = 0;
  // Only prepare CPU geometry in spare time. GPU uploads stay in update().
  // One slot bounds memory, and an absent or late idle callback costs at
  // most one frame for distant scenery. Immediate cover is never deferred.
  let idle=null, prepared=null;
  function cancelPreparation() {
    if (idle!==null) scheduler.cancelIdleCallback?.(idle);
    idle=null;
    prepared=null;
  }
  function build({cx,cz,detail},state) {
    const block=makeBlock(cx,cz,detail,state,rayLight);
    if (rayLight) bakeSunlight(block,cx,cz,state);
    if (rayLight==='deep' && detail) bakeAmbient(block,cx,cz,state);
    return block;
  }
  function prepare(state) {
    const job=pending.at(-1);
    if (!job || !scheduler.requestIdleCallback || prepared || idle!==null) return;
    idle=scheduler.requestIdleCallback(deadline=>{
      if (job!==pending.at(-1)) return;
      idle=null;
      if (deadline.timeRemaining() >= (rayLight==='deep' && job.detail ? 9 : 5)) prepared=build(job,state);
    });
  }
  function plan(x, z) {
    cancelPreparation();
    pending = [];
    anchorX = x;
    anchorZ = z;
    const distanceSquared = (cx, cz) => {
      const dx = Math.max(0, Math.abs(x - (cx + 0.5) * BLOCK) - BLOCK / 2);
      const dz = Math.max(0, Math.abs(z - (cz + 0.5) * BLOCK) - BLOCK / 2);
      return dx*dx + dz*dz;
    };
    const retainedRadius = radius + 16;
    const retainedSquared = retainedRadius ** 2;
    const radiusSquared = radius ** 2;
    for (const [key, old] of loaded) {
      if (distanceSquared(old.cx, old.cz) <= retainedSquared) continue;
      old.entity.destroy();
      loaded.delete(key);
    }
    // Tiles touching the square bounds are candidates. The circle test below
    // keeps the previous hysteresis and the same order of geometry uploads.
    const startX = Math.max(-16, Math.ceil((x - retainedRadius) / BLOCK) - 1);
    const endX = Math.min(TILE, Math.floor((x + retainedRadius) / BLOCK));
    const startZ = Math.max(-TILE, Math.ceil((z - retainedRadius) / BLOCK) - 1);
    const endZ = Math.min(TILE, Math.floor((z + retainedRadius) / BLOCK));
    for (let cz = startZ; cz <= endZ; cz++) {
      for (let cx = startX; cx <= endX; cx++) {
        if(cx< -5 && !lichtBlock(cx,cz))continue;
        const squared = distanceSquared(cx, cz);
        if (squared > retainedSquared) continue;
        const key = cx + '/' + cz;
        const old = loaded.get(key);
        if (!old && squared > radiusSquared) continue;
        const detailRange = compact ? (old?.detail ? 8 : 4) : (old?.detail ? 64 : 47);
        const detail = squared < detailRange*detailRange;
        if (old?.detail !== detail || old.rayLight!==rayLight) pending.push({ key, cx, cz, detail, distance: Math.sqrt(squared) });
      }
    }
    // If the player watches a distant site change, replace its solid mesh
    // before rebaking neighbouring shadows. Never show an intact tower
    // for a few frames after the last frame of its demolition.
    pending.sort((a,b)=>+changedSites.has(a.key)-+changedSites.has(b.key)||b.distance-a.distance);
    changedSites.clear();
  }
  return {
    setOptions(sunlight, simplify) {
      if (rayLight === sunlight && compact === simplify) return;
      if (rayLight !== sunlight) anchorX = Infinity;
      rayLight = sunlight;
      compact = simplify;
      replan = true;
    },
    update(x, z, nextRadius,state,behindFilm=false) {
      if (oldAtlas!==state.atlas || oldDay!==state.day || oldChange!==state.atlasRevision ||
          oldSeason!==state.marketSeason || oldWalks!==state.walksRevision) {
        for (const b of loaded.values()) {
          if (b.neighbourhood!==neighbourhoodKey(b.cx,b.cz,b.detail,state)) b.detail=null;
        }
        oldSeason=state.marketSeason; oldWalks=state.walksRevision;
        oldAtlas=state.atlas; oldChange=state.atlasRevision; oldDay=state.day;
        replan=true;
      }
      const construction = state.construction;
      if (construction !== lastDamage || construction?.revision !== lastRevision) {
        // Compare both directions so changing slots or restoring a grown tree
        // repairs the correct batch as well as removing a newly fallen tree.
        const next = new Map();
        for(const site of Object.values(state.siteDamage?.closed??{})){
          next.set(site.id,Math.floor(site.x/BLOCK)+'/'+Math.floor(site.z/BLOCK));
        }
        for (const tree of Object.values(construction?.trees || {})) {
          if (isFelled(state,tree.id)) next.set(tree.id,Math.floor(tree.x/BLOCK)+'/'+Math.floor(tree.z/BLOCK));
        }
        function invalidate(key) {
          const old = loaded.get(key);
          if (old) { old.detail=null; changedSites.add(key); replan=true; }
          if (!rayLight) return;
          // A felled tree or destroyed building can also shade the next tile.
          const [cx,cz]=key.split('/').map(Number);
          for(const block of loaded.values()){
            if(block.cx<cx-3||block.cx>cx+1||block.cz<cz-1||block.cz>cz+2)continue;
            block.detail=null;
            replan=true;
          }
        }
        for (const [id,key] of missingTrees) if (!next.has(id)) invalidate(key);
        for (const [id,key] of next) if (!missingTrees.has(id)) invalidate(key);
        missingTrees = next;
        lastRevision = construction?.revision;
        lastDamage = construction;
      }
      const delta = Math.hypot(anchorX - x, anchorZ - z);
      const moving=!replan && delta>7 && delta<BLOCK && nextRadius===radius;
      if (replan || delta > 7 || nextRadius !== radius) {
        radius = nextRadius;
        plan(x, z);
        arrival = delta > BLOCK ? Math.max(4, pending.filter(p => p.distance < 30).length) : 0;
        replan = false;
      }
      if (moving && pending.at(-1)?.distance>34 && scheduler.requestIdleCallback) {
        prepare(state);
        return;
      }
      // Prebuild a long-distance arrival under the film, one upload at a
      // time. If playback stops early, draw any remaining cover immediately.
      const budget = behindFilm ? 1 : Math.max(1,arrival);
      for (let i = 0; pending.length && i < budget; i++) {
        const job = pending.pop();
        if(arrival)arrival--;
        const { key, cx, cz, detail } = job;
        const block = prepared ?? build(job,state);
        cancelPreparation();
        const entity = block.render(pc, app, root, key, material);
        if (block.lights.indices.length) block.lights.render(pc, app, entity, key + ' windows', bright);
        loaded.get(key)?.entity.destroy();
        loaded.set(key, { entity, detail, rayLight, cx, cz, neighbourhood:neighbourhoodKey(cx,cz,detail,state) });
      }
      prepare(state);
    },
    destroy() {
      cancelPreparation();
      pending=[];
      loaded.clear();
    },
    get pending() { return pending.length; },
    get size() { return loaded.size; }
  };
}

// Shorten the camera arm at buildings, using the same rectangles as movement.
const indoorCeiling = 5.55;
// Clip the entire boom to the inside of a room, including its near plane.
// A high camera can still see over furniture, but never over an exterior wall.
export function roomEye(room, x, z, ex, ey, ez, avoidProps = true, insert = false) {
  const mx = room.w / 2 - .39, mz = room.d / 2 - .39;
  // No back wall at the quay entrance. Keep the camera behind the player.
  if(room.kind==='night'&&ez<z&&z<0&&Math.abs(x)<2.5&&Math.abs(ex)<3.45) return [ex,clamp(ey,.35,4.4),ez];
  const dx = ex - x, dz = ez - z;
  let t = Math.min(1, dx ? (Math.sign(dx)*mx - x) / dx : 1, dz ? (Math.sign(dz)*mz - z) / dz : 1);
  if (avoidProps) for (const f of room.fixtures) {
    if (f.h < (insert?.71:1.4)) continue;
    const a = (f.x - f.w/2 - .13 - x)/(dx || 1e-9), b = (f.x + f.w/2 + .13 - x)/(dx || 1e-9);
    const c = (f.z - f.d/2 - .13 - z)/(dz || 1e-9), d = (f.z + f.d/2 + .13 - z)/(dz || 1e-9);
    const entry = Math.max(Math.min(a,b),Math.min(c,d));
    if (entry > 0 && entry < t && entry <= Math.min(Math.max(a,b),Math.max(c,d))
      && 1.25 + (ey - 1.25)*entry < f.h + (insert?.86:.16)) t = entry;
  }
  if(room.kind==='metro'){
    const cx=clamp(x+dx*Math.max(0,t),-mx,mx);
    const cz=clamp(z+dz*Math.max(0,t),-mz,10.018);
    return [cx,clamp(ey,metroFloor(cz)+.74,cz>=5.2?3.1:7.76),cz];
  }
  // The inset service door, glass and crash bar project into the hall.
  // Reserve eye relief at the door even when walking into the wall.
  const maxZ=room.kind==='service'&&!avoidProps?room.d/2-1.03:mz;
  return [clamp(x + dx*Math.max(0,t), -mx, mx), clamp(ey,.35,indoorCeiling-.38),
    clamp(z + dz*Math.max(0,t), -mz, maxZ)];
}

const guidewaySegments = tramTrack.slice(1).map((b, i) => {
  const a = tramTrack[i];
  return { a, b, dx: b.x - a.x, dz: b.z - a.z, lengthSquared: (b.s - a.s) ** 2,
    left: Math.min(a.x,b.x), right: Math.max(a.x,b.x), near: Math.min(a.z,b.z), far: Math.max(a.z,b.z) };
});

function pointSegmentDistanceSquared(x, z, dx, dz, lengthSquared) {
  const t = clamp((x*dx + z*dz) / lengthSquared, 0, 1);
  return (x - t*dx) ** 2 + (z - t*dz) ** 2;
}

function guidewayCeiling(x, z, dx, dz, distance, height, baseY) {
  // Include the intermittent lighting hardware under the guideway slab.
  const underside = trackHeight - 1.34;
  const clear = underside - baseY - 0.27;
  if (height <= clear || baseY + 1.74 >= underside || distance <= 0) return Infinity;
  const buffer = 4.8;
  const reach = distance + buffer;
  if (x > -540 + reach || x < -840 - reach || z < -reach || z > 360 + reach) return Infinity;
  const ax = dx*distance, az = dz*distance, lengthSquared = ax*ax + az*az;
  const ex = x + ax, ez = z + az;
  let nearestSquared = buffer*buffer;
  for (const s of guidewaySegments) {
    if (x < s.left - reach || x > s.right + reach || z < s.near - reach || z > s.far + reach) continue;
    const qx = s.a.x - x, qz = s.a.z - z;
    const cross = ax*s.dz - az*s.dx;
    if (Math.abs(cross) > 1e-8) {
      const alongArm = (qx*s.dz - qz*s.dx) / cross;
      const alongTrack = (qx*az - qz*ax) / cross;
      if (alongArm >= 0 && alongArm <= 1 && alongTrack >= 0 && alongTrack <= 1) return clear;
    }
    nearestSquared = Math.min(nearestSquared,
      pointSegmentDistanceSquared(qx, qz, ax, az, lengthSquared),
      pointSegmentDistanceSquared(s.b.x - x, s.b.z - z, ax, az, lengthSquared),
      pointSegmentDistanceSquared(-qx, -qz, s.dx, s.dz, s.lengthSquared),
      pointSegmentDistanceSquared(ex - s.a.x, ez - s.a.z, s.dx, s.dz, s.lengthSquared)
    );
  }
  if (nearestSquared >= buffer*buffer) return Infinity;
  // Lower gradually as the arm approaches the edge of the rail deck.
  const deckHalfWidth = 1.78; // Includes clearance for the near clip plane.
  const t = clamp((buffer - Math.sqrt(nearestSquared)) / (buffer - deckHalfWidth), 0, 1);
  return height - (height - clear)*t*t*(3 - 2*t);
}

// A close exterior lens would otherwise be filled by the player's head.
export const closeCameraObstructsAvatar=(arm,inCar,seat)=>!inCar && !seat && arm<2.2;

export function cameraDistance(x, z, dx, dz, distance, height, baseY, state, chase = false) {
  let limit = distance, ceiling = guidewayCeiling(x, z, dx, dz, distance, height, baseY);
  const cx = Math.floor(x / BLOCK), cz = Math.floor(z / BLOCK);
  const rx = 1 / (dx || 1e-8), rz = 1 / (dz || 1e-8);
  function clip(b, w, d, top, bottom = 0) {
    const x0 = (b.x - w / 2 - x - 0.24) * rx, x1 = (b.x + w / 2 - x + 0.24) * rx;
    const z0 = (b.z - d / 2 - z - 0.24) * rz, z1 = (b.z + d / 2 - z + 0.24) * rz;
    const entry = Math.max(Math.min(x0, x1), Math.min(z0, z1));
    const exit = Math.min(Math.max(x0, x1), Math.max(z0, z1));
    if (exit <= 0 || entry >= limit || entry >= exit || baseY >= top) return;
    if (bottom > 0 && entry < 2.6 && baseY + 1.74 < bottom) {
      // The walking lens can tuck under an awning. A bus roof cannot.
      if (chase) return;
      // A player under a tree or beach umbrella needs a view *below* the
      // canopy. A short but high arm would still look through its top.
      ceiling = Math.min(ceiling, bottom - baseY - 0.18);
      if(bottom-baseY<4.3) limit = Math.min(limit, 4.2);
      return;
    }
    const rise = Math.max(0.01, height - 1.05) / distance;
    const from = Math.max(entry, (bottom - baseY - 1.05) / rise, 0);
    if (from < exit && baseY + 1.05 + rise * from < top) limit = Math.min(limit, Math.max(0.18, from));
  }
  if(z< -325)for(const p of nearbyFixtures(state,x,z,distance+3))clip(p,p.w,p.d,p.y+p.h,p.y);
  if(x>523&&x<659&&z>270&&z<445)clipCabins(x,z,limit,clip);
  if(x>140&&x<400&&z>270&&z<440)clipPark(x,z,limit,clip,state);
  if(Math.abs(z-hut.z)<limit+4&&Math.abs(x-hut.x)<limit+4){
    const y=terrainHeight(hut.x,hut.z);
    clip(hut,hut.w,hut.d,y+hut.apex,y+hut.eave-.1);
    for(const p of hutFrame)clip(p,p.w,p.d,y+p.h);
  }
  for(const gate of metroStops){
    if(Math.abs(x-gate.x)>limit+2||Math.abs(z-gate.gateZ)>limit+2)continue;
    const ground=terrainHeight(gate.x,gate.gateZ);
    clip({x:gate.x,z:gate.gateZ},3.18,2.71,ground+3.14,ground);
  }
  for(const walk of skywalks) clip(walk,walk.w,walk.d,walk.top,walk.bottom);
  if(x< -480)for(const marker of waterSigns){
    if(Math.abs(x-marker.x)>limit+1||Math.abs(z-marker.z)>limit+1)continue;
    clip(marker,1.23,.23,3.38);
  }
  for (let i = cx - 1; i <= cx + 1; i++) {
    for (let j = cz - 1; j <= cz + 1; j++) {
      for(const p of venuesInBlock(i,j))if(p.kind==='workshop'){
        clip({x:p.x,z:p.siteZ},2.93,1.37,p.type==='board'?1.25:2.88);
        if(p.type==='board')for(const sign of [-1,1])clip({x:p.x+sign*4.5,z:p.siteZ+.55},2.8,2.4,2.15);
      }
      for (const b of buildingsFor(i, j)) {
        const roof=(b.baseY??0)+b.h;
        clip(b,b.w,b.d,roof+(b.roof==='gable'?1.86:.41));
        if(!b.style&&baseY<6.7&&Math.abs(x-b.x)<limit+b.w*.5+1&&Math.abs(z-b.z+b.d*.5)<limit+2.4){
          const fascia=facadeSign(b);
          if(fascia){
            const {board,canopy}=fascia;
            clip(board,board.w,board.d+.18,board.bottom+board.h,board.bottom);
            clip(canopy,canopy.w,canopy.d+.14,canopy.bottom+canopy.h,canopy.bottom);
          }
        }
        if(baseY<2.88 && Math.abs(x-b.x)<limit+b.w*.5+1 && Math.abs(z-b.z+b.d*.5)<limit+2.3) {
          const sign=towerCanopy(b)??districtCanopy(b);
          if(sign)clip(sign,sign.w,sign.d,sign.top,sign.bottom);
        }
        // The bank sign projects beyond the main facade. Keep a street
        // camera below the actual shallow entrance canopy when it crosses it.
        if (b.civic === 'bank' && baseY < 2.73) {
          const front=b.z-b.d/2;
          clip({x:b.x,z:front-.79},b.w-.42,1.62,2.97,2.73);
        }
        // The striped valance projects a metre beyond the wall. Constrain
        // the eye below it, especially at the narrow gym / bakery approach.
        if(!b.style && baseY<3.3 && Math.abs(x-b.x)<b.w/2+limit+1.4 && Math.abs(z-b.z)<b.d/2+limit+1.4) {
          const face=z>b.z?1:0;
          if(hasAwning(b,face))clip({x:b.x,z:b.z+(face?1:-1)*(b.d/2+.52)},b.w-1,1.04,3.3,2.5);
          if(x<b.x&&hasAwning(b,2))clip({x:b.x-b.w/2-.52,z:b.z},1.04,b.d-1,3.3,2.5);
        }
        if(b.h>7 && baseY>=roof-1 && (!b.style || b.style==='licht')) {
          clip({x:b.x+1.1,z:b.z+1.4},b.w*.45,b.d*.37,roof+(b.crownHeight||2));
        }
      }
      if ((Math.abs(i) > TILE || Math.abs(j) > TILE) && i> -8) {
        // Only visit hillside plots a camera arm could reach in Tannenwald.
        if(i<8||i>10||j<4||j>7||Math.abs(x-i*BLOCK-30)>limit+35||Math.abs(z-j*BLOCK-30)>limit+35)continue;
      }
      for (const p of propsFor(i, j)) {
        if (!propCondition(state,p)) continue;
        if (p.h < 1.9 || Math.abs(x - p.x) > limit + 4 || Math.abs(z - p.z) > limit + 4) continue;
        if (p.kind === 'ladder') continue;
        const foot=p.y||0;
        if(chase && p.kind==='lamp') continue; // let thin posts pass instead of snapping the whole boom
        if(chase && (p.kind==='tree'||p.kind==='oak'||p.kind==='poplar'||p.kind==='fir')){
          const ox=p.x-x, oz=p.z-z;
          const weight=1-(ox*ox+oz*oz)/20.25;
          if (weight>0) {
            if (typeof chase==='object') chase.side+=(ox*dz-oz*dx)*weight*2.45;
            // Near the trunk sweep out around the canopy, never zoom into
            // the driver on a single frame as a row of foliage passes.
            continue;
          }
        }
        clip(p, p.w, p.d, foot+p.h);
        if (p.kind==='lamp') {
          // Light heads and fabric extend well beyond the narrow pole.
          const side=p.x-Math.round(p.x/BLOCK)*BLOCK>0?1:-1;
          if(hasSignal(p))clip(p,1.28,1.28,3.76,2.61);
          else clip({x:p.x+.61*side,z:p.z},1.33,.15,4.13,2.32);
        }
        if (p.kind === 'tree') {
          const diameter=Math.max(3.5,p.h*.91+.3);
          clip(p,diameter,diameter,foot+p.h+.3,foot+Math.min(STREET_CLEARANCE,p.h*.77)-.12);
        } else if(p.pine!==undefined){
          const width=.34+p.h*(.322+p.pine%3*.05);
          const skirt=p.pine===7?.39:p.pine===8?.42:.25;
          clip(p,width,width,foot+p.h+.22,foot+p.h*skirt-.08);
        } else if (['oak','poplar','fir'].includes(p.kind)) clip(p, 3.5, 3.5, foot+p.h + 0.3, foot+2.35);
        if (p.kind === 'parasol') clip(p, 4.1, 4.1, p.h, 2.06);
      }
    }
  }
  return { limit, ceiling };
}

// The walking camera checks walls and tall props. A phone close-up sits
// much lower and can also look through an open door leaf or a parked cab.
// Work in Milo's local XZ plane and use the whole arm, including its lift.
function phoneMasks(s,height,life){
  const masks=[];
  const cover=(x,z,r)=>masks.push({x:x-s.x,z:z-s.z,r:r+.22});
  if(!s.onRoof){
    const cx=Math.floor(s.x/BLOCK),cz=Math.floor(s.z/BLOCK);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)for(const b of doorsFor(i,j)){
      const door=b.door;
      if(!door||Math.abs(door.x-s.x)>6||Math.abs(door.z-s.z)>6||height>(b.baseY??0)+2.35)continue;
      // Same hinge and sweep as the rendered 1.35 m leaf. Include the
      // closed edge for an incoming call while the door is still moving.
      const t=clamp(2.35-Math.hypot(door.x-s.x,door.z-s.z),0,1);
      const slide=b.kind==='warehouse',angle=slide?0:86/DEG*t*t*(3-2*t);
      const x=door.x-.675-(slide?1.42*t:0),z=door.z+.67;
      for(let k=0;k<=3;k++){
        cover(x+.45*k*Math.cos(angle),z-.45*k*Math.sin(angle),.24);
        if(t)cover(door.x-.675+.45*k,z,.22);
      }
    }
    for(const p of nearbyProps(s,5))if(p.h<1.9&&p.h>.86&&propCondition(s,p))
      cover(p.x,p.z,Math.min(1.48,Math.hypot(p.w,p.d)/2));
    const vehicle=v=>{
      if(!v||v.visible===false||Math.abs(v.x-s.x)>8||Math.abs(v.z-s.z)>8)return;
      const data=types[v.rideType];
      if(!data||data.radius<.45)return;
      const dx=Math.sin(v.heading||0),dz=Math.cos(v.heading||0);
      for(const t of [-data.axle,0,data.axle])cover(v.x+dx*t,v.z+dz*t,data.radius);
    };
    vehicle(s.parked);
    for(const v of s.fleet??[])vehicle(v);
    for(const v of life?.traffic??[])vehicle(v);
    for(const a of life?.people??[])if(a.visible!==false&&!a.animal&&Math.abs(a.x-s.x)<4&&Math.abs(a.z-s.z)<4)
      cover(a.x,a.z,.41);
  }
  return (dx,dz,limit)=>{
    for(const p of masks){
      const along=p.x*dx+p.z*dz,side=p.x*dz-p.z*dx;
      if(along<=0||along>=limit+p.r||Math.abs(side)>=p.r)continue;
      limit=Math.min(limit,Math.max(.18,along-Math.sqrt(p.r*p.r-side*side)));
    }
    return limit;
  };
}

// Check the whole dolly once per shot direction. The same free shoulder is
// used throughout the lift, including next to an indoor wall or bookcase.
function phoneArm(state,height,room,life) {
  const distance=3.42, level=1.5;
  const clear=!room&&phoneMasks(state,height,life);
  let best = { limit: -1 };
  for (const step of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const heading = state.heading + step * Math.PI / 4;
    const dx=Math.sin(heading-.25),dz=Math.cos(heading-.25);
    let limit;
    if(room){
      const [x,,z]=roomEye(room,state.x,state.z,state.x+dx*distance,level,state.z+dz*distance,true,true);
      limit=Math.hypot(x-state.x,z-state.z);
    }else limit=clear(dx,dz,cameraDistance(state.x,state.z,dx,dz,distance,level,height,state).limit);
    if (limit > best.limit) best = { heading, limit, dx, dz };
    if (limit >= distance-.001) break;
  }
  return best;
}
export function handsetView(state,height,room,aspect,arm) {
  const level=1.5;
  const {dx,dz,limit,heading}=arm??phoneArm(state,height,room);
  const move=clamp(state.handsetMix??1,0,1);
  // Account for the actual unoccupied width. A fixed crop hides the face
  // behind the UI in portrait or cuts the hand off on smaller tablets.
  const gap=clamp(state.handsetGap??.53,.18,.94);
  const half=clamp(.60/(aspect*gap),aspect>2?1.12:.99,1.91);
  const reach=Math.min(Math.max(.12,limit),2.61+(1-move)*.81+Math.max(0,half-1)*.92);
  const fov=Math.min(76,2*DEG*Math.atan((half+.25*(1-move))/reach));
  const side=(1-gap*(aspect>2?.98:.92))*aspect*reach*Math.tan(fov/(2*DEG));
  return {heading,fov,
    eye:[state.x+dx*reach,height+level,state.z+dz*reach],
    aim:[state.x+dz*side,height+1.29,state.z-dx*side]};
}

// A marker can be several metres from the player and still sit right in
// front of a wall-shortened camera. Limit its apparent height in the frame.
export function markerScale(size, depth, halfFovSlope, primary) {
  return depth < 1.1 ? 0 : Math.min(size, depth * halfFovSlope * (primary ? .16 : .095) / 1.24);
}

// Reuse the phone artwork as a single coloured mesh. Adjacent pixels of
// the same colour share a quad. The work happens once on a step change.
function workSign(id) {
  const image = workIcon(id);
  const pixels = image.getContext('2d').getImageData(0, 0, 24, 24).data;
  const g = new Geometry();
  const strip = (x,y,w,h,z,paint) => {
    const l=(x-12)*.07, r=l+w*.07, t=(12-y)*.07, b=t-h*.07;
    g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],paint);
  };
  for (const [edge,z,ink] of [[-2,0,0xffbb4c],[-1,.028,0x132139]]) {
    strip(edge+2,edge,20-2*edge,1,z,ink);
    strip(edge+1,edge+1,22-2*edge,1,z,ink);
    strip(edge,edge+2,24-2*edge,20-2*edge,z,ink);
    strip(edge+1,22-edge,22-2*edge,1,z,ink);
    strip(edge+2,23-edge,20-2*edge,1,z,ink);
  }
  for(let i=0;i<4;i++)strip(8+i,26+i,8-i*2,1,0,0xffbb4c);
  const color = i=>pixels[i+3]<200 ? -1 : (pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
  for(let y=0;y<24;y++)for(let x=0;x<24;){
    const start=x, ink=color((y*24+x++)*4);
    while(x<24 && color((y*24+x)*4)===ink)x++;
    if(ink>=0)strip(start,y,x-start,1,.06,ink);
  }
  return g;
}

function marker(kind) {
  const ground = new Geometry(), sign = new Geometry();
  const color = kind === 'target' || kind === 'sailing' ? 0xffb434 :
    kind === 'operation' ? 0xff8060 :
    kind === 'food' || kind === 'delivery' ? 0xff8743 : 0x6ce8c1;
  const icons = {
    food: [14, 31, 21, 14, 4],
    gym: [0, 17, 31, 17, 0],
    market: [10, 31, 21, 17, 31],
    delivery: [4, 14, 31, 17, 21],
    courier: [31, 21, 21, 17, 31],
    lookout: [4, 14, 21, 4, 4],
    operation: [6, 12, 31, 6, 12],
    harbor: [4, 14, 4, 21, 14],
    target: [14, 17, 21, 17, 14],
    sailing: [4, 6, 15, 31, 14]
  };
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24, b = (i + 1) * TAU / 24;
    const ring = (t, r) => [Math.cos(t) * r, 0.11, Math.sin(t) * r];
    ground.quad(ring(a, 1.37), ring(b, 1.37), ring(b, 1.63), ring(a, 1.63), color);
  }
  const diamond = (r, z, paint) => {
    sign.quad([-r, 0, z], [0, -r, z], [r, 0, z], [0, r, z], paint);
  };
  diamond(1.24, 0, color);
  diamond(1.05, 0.028, INK);
  (icons[kind] || icons.lookout).forEach((row, y) => {
    for (let x = 0; x < 5; x++) {
      if (row & (1 << x)) {
        const l = (x - 2.5) * 0.19, b = (1.5 - y) * 0.19;
        sign.quad([l, b, 0.06], [l + 0.19, b, 0.06], [l + 0.19, b + 0.19, 0.06], [l, b + 0.19, 0.06], CREAM);
      }
    }
  });
  return { ring: ground, sign };
}

// A hollow, double-sided gate is readable from both flight directions.
function airGate() {
  const mesh = new Geometry();
  const at = (i, r) => [Math.cos(i * TAU / 32) * r, Math.sin(i * TAU / 32) * r, 0];
  for (let i = 0; i < 32; i++) {
    const strip = (a, b, color) => mesh.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), color);
    strip(0.91, 0.93, INK);
    strip(0.93, 1, i % 8 < 2 ? CREAM : 0xff9242);
    strip(1, 1.02, INK);
  }
  return mesh;
}

// The late-loading GLBs use a lit vertex-colour shader, unlike our painted
// streets. The rear camera can be the first to see it. Submit one triangle
// with zero area on the title frame so the driver prepares the program before
// the player can enter a car. No pixels, placeholder models or asset waits.
function warmStreetProps(pc, app, camera, material) {
  // The first car with transparent windows can be just outside a door.
  // Compile its blended variant on the same zero-area mesh as the lit props.
  const glass = material.clone();
  glass.blendType = pc.BLEND_NORMAL;
  glass.opacity = .28;
  glass.depthWrite = false;
  glass.update();
  const paint = new pc.StandardMaterial();
  paint.useMetalness = true;
  paint.metalness = 0;
  paint.gloss = .85;
  paint.glossInvert = true;
  paint.diffuseVertexColor = true;
  paint.cull = pc.CULLFACE_NONE;
  paint.update();
  const mesh = new pc.Mesh(app.graphicsDevice);
  mesh.setPositions([0,0,-1, 0,0,-1, 0,0,-1]);
  mesh.setNormals([0,0,1, 0,0,1, 0,0,1]);
  mesh.setColors32([1,1,1,255, 1,1,1,255, 1,1,1,255]);
  mesh.setIndices([0,1,2]);
  mesh.update();
  const prop = new pc.Entity('Street material warmup', app);
  prop.addComponent('render', {
    meshInstances: [new pc.MeshInstance(mesh, paint, prop), new pc.MeshInstance(mesh, glass, prop)],
    castShadows: false, receiveShadows: false
  });
  camera.addChild(prop);
  app.once('postrender', () => {
    prop.destroy();
    paint.destroy();
    glass.destroy();
  });
}

export function createWorld(pc, app) {
  const root = new pc.Entity('Clearcut', app);
  app.root.addChild(root);
  function child(name) {
    const entity = new pc.Entity(name, app);
    root.addChild(entity);
    return entity;
  }
  function painted(fog) {
    const mat = new pc.StandardMaterial();
    // Colors above are sRGB swatches. Decode once before fog and disable
    // diffuse/ambient contribution to avoid adding white to vertex colors.
    mat.vertexColorGamma = true;
    mat.diffuse = new pc.Color(0, 0, 0);
    mat.emissive = new pc.Color(1, 1, 1);
    mat.emissiveVertexColor = true;
    mat.useLighting = false;
    mat.useSkybox = false;
    mat.useTonemap = false;
    mat.useFog = fog;
    mat.cull = pc.CULLFACE_NONE;
    mat.update();
    return mat;
  }
  const material = painted(true), background = painted(false), lights = painted(true), skyLights = painted(false);
  const cityWindows = painted(true);
  const groundTrail = createGroundTrail(pc,app,root,lights,Geometry,navigationRoute);
  const horizons = {
    sunset: new pc.Color(1, (FOG >> 8 & 255) / 255, (FOG & 255) / 255),
    pixel: new pc.Color(0.57, 0.58, 0.63)
  };
  const camera = child('Chase camera');
  const targetPoint = new pc.Vec3(), screenPoint = new pc.Vec3();
  camera.addComponent('camera', { clearColor: horizons.sunset, nearClip: 0.14, farClip: 370, fov: 56 });
  warmStreetProps(pc, app, camera, material);
  const mirror=createMirror(pc,app,child,camera);
  Object.assign(app.scene.fog, { type: pc.FOG_LINEAR, color: horizons.sunset, start: 40, end: 132 });
  app.scene.ambientLight = new pc.Color(0.71, 0.69, 0.77);
  const sun = child('Evening sunlight');
  sun.addComponent('light', { type: 'directional', color: new pc.Color(1, 0.88, 0.72), intensity: 1.35, castShadows: false });
  sun.setLocalEulerAngles(46, 153, 0);
  const outdoors = child('City');
  const streetClosure=createStreetClosure(pc,app,outdoors,material,Geometry);
  const skies = {
    sunset: weatherDeck(pc, app, outdoors, background, false, makeSky),
    pixel: weatherDeck(pc, app, outdoors, background, true, makeSky)
  };
  skies.pixel.enabled = false;
  const daylight = celestial(false).render(pc, app, outdoors, 'Sun', skyLights);
  const starlight = celestial(true).render(pc, app, outdoors, 'Moon and stars', skyLights);
  makeSea().render(pc, app, outdoors, 'Sea', material);
  const harborSteel=new Geometry(),harborBeacons=new Geometry();
  drawHarborSpan(harborSteel,harborBeacons);
  const spanRoad=harborSteel.render(pc,app,outdoors,'Inver · road bridge',material);
  const spanLights=harborBeacons.render(pc,app,outdoors,'Inver · bridge lights',lights);
  const ripples = seaRipples().render(pc, app, outdoors, 'Waves', material);
  const wake = bowWave().render(pc, app, outdoors, 'Foam', material);
  const buoy = signalBuoy().render(pc, app, outdoors, 'Tide station', lights);
  const streets = streetMaterial(pc, app.graphicsDevice, painted(true));
  const blocks = streamBlocks(pc, app, outdoors, streets.material, cityWindows);
  const fins=finDisplay(pc,app,outdoors,Geometry,material);
  const underwater=diveDisplay(pc,app,outdoors,Geometry,material);
  const metroSigns=metroGates(pc,app,outdoors,Geometry,material);
  const updateIsland = createIsland(pc,app,outdoors,material,Geometry,lights);
  const updateSummit=createSummitArt(pc,app,outdoors,material,Geometry);
  const updateCoastArt = createCoastArt(pc,app,outdoors,material,Geometry);
  const atmosphere = createAtmosphere(pc,app,outdoors,material,lights,Geometry);
  const parkArt = createParkArt(pc,app,outdoors,material,lights,Geometry);
  const gardens = createGardenArt(pc,app,outdoors,material,lights,Geometry);
  const descentGates=createGateArt(pc,app,outdoors,lights,Geometry);
  let distantCity, distantLicht, highCoast;
  let lastSites, damageRevision, cityKey='', lichtKey='';
  const life = createSceneLife(pc, app, root, outdoors, material, lights, Geometry);
  let reflections,compactReflections=false;
  const exhibit = createExhibits(app);
  const worksite = createConstruction(pc,app,outdoors,material,Geometry);
  const crossings = createCrossingArt(pc,app,outdoors,material,lights,Geometry);
  const updateOuter=createOuterArt(pc,app,outdoors,material,Geometry,terrainHeight);
  const rescueLine = createTetherArt(pc,app,outdoors,lights,Geometry);
  const hands = createHands(pc,app,camera,material,Geometry,lights);
  const thrown = createThrowEffects(pc,app,outdoors,lights,Geometry);
  const driverRig=child('Driver grip');
  let cockpit, gauge, instrumentKey,steeringWheel;
  function updateCockpit(state, first) {
    const charter=state.crossing?.mode==='flight';
    const active = first && (charter||state.inCar && state.rideType !== 'skate');
    if (cockpit) cockpit.enabled = active;
    if (!active) return;
    const type=charter?'plane':state.rideType, paint=charter?0x117a8e:state.parked.paint;
    const stage = charter?0:vehicleStage(state.parked.damage), crush=charter?1:state.parked.crush||1;
    const key = type + '/' + paint + '/' + stage + '/' + crush;
    if (key !== instrumentKey) {
      cockpit?.destroy();
      instrumentKey = key;
      const dash = new Geometry(), needle = new Geometry(),spokes=new Geometry();
      buildDashboard(dash,type,paint,stage,crush,spokes);
      buildCabin(dash,type,paint);
      cockpit = dash.render(pc, app, outdoors, 'Dashboard', material);
      steeringWheel=spokes.positions.length ? spokes.render(pc,app,cockpit,'Steering',material) : null;
      steeringWheel?.setLocalPosition(0,-.488,.601);
      needle.box(0, -0.008, 0, 0.009, 0.079, 0.005, 0xff7641);
      needle.box(0, -0.008, -0.004, 0.016, 0.016, 0.008, CREAM);
      gauge = needle.render(pc, app, cockpit, 'Speed', lights);
      gauge.setLocalPosition(0, -0.382, 0.71);
    }
    cockpit.setLocalPosition(camera.getPosition());
    cockpit.setLocalEulerAngles(charter?-state.crossing.pitch*DEG:0, state.heading * DEG, charter?state.crossing.roll*DEG:state.bank * 0.46);
    driverRig.setLocalPosition(camera.getPosition());
    driverRig.setLocalEulerAngles(0,state.heading*DEG+180,-state.bank*.46);
    steeringWheel?.setLocalEulerAngles(0,0,(state.steering||0)*14);
    const speed=charter?Math.sin(state.crossing.phase*Math.PI)*.9:Math.abs(state.speed)/types[type].max;
    gauge.setLocalEulerAngles(0, 0, -115 + 230 * clamp(speed,0,1));
  }
  // Keep the six temporary pickups in the pool so a crowded street never
  // needs to allocate a new GPU mesh in the middle of an encounter.
  const cash = Array.from({length:cashSpots.length+6},(_,index) => {
    const mesh = new Geometry();
    mesh.box(0, 0.22, 0, 0.51, 0.12, 0.33, 0x8de9ab);
    for (const [y,colour] of [[1.16,0x133739],[1.2,0x7affbd]]) {
      const z=colour===0x133739 ? .025 : 0;
      for(const row of [-.19,0,.19]) mesh.box(0,y+row,z,.34,.075,.048,colour);
      mesh.box(-.135,y+.095,z,.07,.2,.05,colour);
      mesh.box(.135,y-.095,z,.07,.2,.05,colour);
      mesh.box(0,y,z,.046,.61,.048,colour);
    }
    return mesh.render(pc, app, outdoors, 'cash-'+index, lights);
  });
  const fireScene = buildingFor('b:0:0:1');
  let plumes;
  function plume(_,i) {
    const mesh = new Geometry();
    if(i<5) {
      const flame=[[0,0,0],[.14,1,0],[.45,.76,1],[.68,.39,2],[1,0,3]];
      lathe(mesh,0,0,0,2.35,.58,i,7,flame,[0xffd741,0xff9224,0xff5613,0xd53519],.25,.16);
      lathe(mesh,.09,.14,-.3,1.65,.39,i,6,flame,[0xffffce,0xffee83,0xffcf38,0xff9819],-.27,.19);
      for(let k=0;k<4;k++)mesh.box(Math.sin(i+k*3)*.44,1.6+.35*k,-.29,.05,.094,.05,0xffda58);
    } else {
      const puff=[[0,0,0],[.22,.82,0],[.55,1,1],[.82,.76,2],[1,0,3]];
      const ash=[0x403b49,0x665a68,0x817688,0xa0939c];
      lathe(mesh,0,-1.4,0,2.84,1.3,i,8,puff,ash,.45,.12);
      lathe(mesh,-.85,-.6,-.26,1.76,.89,i,7,puff,ash,.08,.18);
      lathe(mesh,.78,-.78,-.42,1.85,.95,i,7,puff,ash,.15,.17);
    }
    return mesh.render(pc,app,outdoors,'rescue-'+i,lights);
  }
  function updateFire(state) {
    const stage=voyageStage(state), t=state.time;
    const roof=stage?.pulse&&buildingFor(stage.roof);
    const b=roof||fireScene;
    const active=roof ? Math.hypot(state.x-b.x,state.z-b.z)<185 :
      state.city?.job==='rescue' && !state.city.leg && Math.hypot(state.x-b.x,state.z-b.z)<106;
    if(!plumes && !active)return;
    plumes??=Array.from({length:11},plume);
    const x=roof?stage.x-2.6:b.x-4;
    const z=roof?stage.z-.74:b.z-b.d/2-1.25;
    const base=roof?b.h+.27:2.93;
    const strength=roof?1-.67*(state.voyage.active.charge||0)/stage.pulse.length:1;
    for(let i=0;i<plumes.length;i++) {
      const item=plumes[i];
      item.enabled=active;
      if(!active)continue;
      if(i<5){
        item.setPosition(x+(i-2)*(roof?.48:.73),base,z);
        item.setLocalScale(strength,strength*(1.1+.31*Math.sin(t*9+i*3)+.24*Math.sin(t*5+i)),strength);
      } else {
        const age=(t*.24+i/6)%1, size=strength*(.7+age)*Math.min(1,(1-age)*4,age*11);
        item.setLocalScale(size,size,size);
        item.setPosition(x+age*age*5,base+1.39+age*12,z+.1+.3*Math.sin(t+i));
        item.setEulerAngles(0,t*15+i*36,0);
      }
    }
  }
  const markers = [...places,...operations.map(operationPoint)].map(place => {
    const { ring, sign } = marker(place.kind);
    const ground = ring.render(pc, app, outdoors, place.id + ' zone', lights);
    const level=place.kind==='operation'?terrainHeight(place.x,place.z):0;
    ground.setPosition(place.x, level, place.z);
    return { place, ground, level, icon: sign.render(pc, app, outdoors, place.id, lights) };
  });

  const returns = filmReturn(camera);
  let heading = 0, drive = 0, arm = Infinity;
  let footPhase = 0, footWeight = 0;
  let style = 'sunset', bearing = 0, lastState, roomNode, renderedRoom = null, updateChapter, insertActive=false;
  let cameraMode = 'third', orbit = 0, elevation = 0, zoom = 1, quality = 1, viewDistance = 0, stickBearing;
  let eyePitch=0, lensZoom=0;
  let lightKey = '', waypoint = null;
  const roomClear = new pc.Color(0.12, 0.13, 0.17);
  function setCameraMode(next,draw=true) {
    returns.reset();
    cameraMode = next;
    arm = Infinity;
    if (draw&&lastState) update(lastState, 0);
  }
  let cinema, streetDelay = 0;
  function renderRoom(room) {
    streetDelay = 0;
    cinema?.dispose();
    cinema=null;
    roomNode?.destroy();
    updateChapter = null;
    roomNode = null;
    renderedRoom = room;
    if (!room) { exhibit(null); return; }
    if(room.kind==='night'){
      exhibit(null);
      const market=openMarket(pc,app,root,Geometry,background,marketSign);
      roomNode=market.node;
      updateChapter=market.update;
      return;
    }
    if(room.kind==='metro'){
      exhibit(null);
      const station=metroPlatform(pc,app,root,Geometry,background,room);
      roomNode=station.node;
      updateChapter=station.update;
      return;
    }
    const { w, d, wallColor, floorColor, fixtures } = room;
    const mesh = new Geometry();
    mesh.floor(0, 0, 0, w, d, floorColor);
    mesh.floor(0, 0.012, -d / 2 + 1, 1.65, 1.6, 0xd3a270);
    const h = room.kind==='cinema'?10.1:indoorCeiling;
    mesh.floor(0, h, 0, w, d, tint(wallColor, 1.12));
    mesh.box(0, 0, d / 2, w, h, 0.24, wallColor, .86);
    if(room.id==='b:licht:-12:-2:0'&&room.kind==='lobby')nordLobby(mesh);
    const strongroom=room.kind==='vault';
    const depot=room.id===refuge;
    const span=strongroom?4.08:depot?gateWidth:1.7, lintel=strongroom?3.5:depot?gateHeight:2.46;
    mesh.box(0, lintel, -d / 2, span, h-lintel, .24, wallColor);
    for (const side of [-1, 1]) {
      mesh.box(side * w / 2, 0, 0, 0.24, h, d, wallColor, .83);
      mesh.box(side * (w + span) / 4, 0, -d / 2, (w - span) / 2, h, 0.24, wallColor, .86);
      mesh.box(side*(w/2-.14),h-.29,0,.14,.28,d-.24,tint(wallColor,.73));
      mesh.box(0,h-.29,side*(d/2-.14),w-.43,.28,.14,tint(wallColor,.73));
      for(let row=-1; row<=1; row++) {
        mesh.floor(side*w*.24,h-.035,row*d*.27,1.24,.51,tint(wallColor,.62));
        mesh.floor(side*w*.24,h-.044,row*d*.27,1.12,.39,0xfff2d8);
      }
    }
    const custom = detailedRoom(room);
    if(!strongroom&&!depot){
      mesh.box(0,0,-d/2-.11,1.733,2.48,.061,0x090d18);
      mesh.box(0,2.26,-d/2,1.79,.24,.257,wallColor);
    }
    for (const f of fixtures) {
      // The bank fixture stays solid for movement. chapterArt cuts the
      // aperture into the front and draws the contents behind the wheel.
      if(f.tag==='vault-gate'||f.kind==='charger')continue;
      if (custom && fixtureArt(mesh,f,room)) continue;
      const { kind, x, z, w, d, h, color } = f;
      const trim = tint(color, 1.18);
      if(kind==='shower') {
        mesh.box(x,0,z,w,.105,d,0xc8eef0);
        mesh.box(x,.105,z+d/2-.062,w,h-.105,.116,color);
        mesh.box(x-w*.5+.055,.105,z,.11,h-.105,d,0x3b7691);
        mesh.box(x+w*.5-.055,.105,z,.11,h-.105,d,0x438399);
      } else if (kind === 'table' || kind === 'desk') {
        for (const side of [-1, 1]) {
          mesh.box(x + side * w * 0.36, 0, z, 0.15, h, d * 0.77, tint(color, 0.68));
        }
        mesh.box(x, h - 0.11, z, w, 0.11, d, trim);
      } else if (kind === 'shop-display') {
        highStreetDisplay(mesh,f);
      } else if (kind === 'wardrobe') {
        mesh.box(x,0,z,w,h,d,color,.62);
        const face=z>0?-1:1;
        for(const side of [-1,1]){
          mesh.box(x+side*w*.236,.09,z+face*d*.51,w*.456,h-.19,.05,side<0?trim:color,.8);
          mesh.box(x+side*w*.236,.26,z+face*(d*.51+.031),w*.34,h-.54,.027,side<0?0x986d4c:0x7e553c,.86);
          mesh.box(x+side*w*.065,h*.43,z+face*(d*.51+.06),.048,.23,.07,0xffcf7a);
        }
        mesh.box(x,h-.09,z,w+.06,.092,d+.095,trim);
      } else if (kind === 'shelf') {
        mesh.box(x, 0, z, w, h, d, tint(color, 0.55));
        for (const level of [0.3, 0.63, 0.94]) {
          mesh.box(x, h * level, z - d * 0.03, w, 0.065, d * 1.06, trim);
        }
      } else if (kind === 'bed' || kind === 'sofa') {
        mesh.box(x, 0, z, w, h * 0.56, d, tint(color, 0.68));
        mesh.box(x, h * 0.56, z, w * 0.86, h * 0.32, d * 0.9, color);
        mesh.box(x, h * 0.56, z + d * 0.37, w, h * 0.44, d * 0.26, trim);
      } else {
        mesh.box(x, 0, z, w, h, d, color);
        mesh.box(x, h - 0.045, z, w, 0.045, d, trim);
      }
    }
    if (room.food) mesh.floor(room.food.x, 0.02, room.food.z, 1.45, 1.25, 0xe49756);
    if (custom) { detailRoom(mesh,room); environmentDetails(mesh,room); }
    else drawRoomDetails(mesh, room);
    classroom(mesh,room);
    drawWard(mesh,room);
    roomNode = room.kind==='tunnel'?mesh.renderTiles(pc,app,root,room.name,background,42):
      mesh.render(pc, app, root, room.name, background);
    exhibit(room,roomNode);
    if(room.kind==='cinema')cinema=projector(pc,app,roomNode,room);
    updateChapter = chapterArt(pc,app,roomNode,background,Geometry,room);
  }
  function setStyle(next) {
    if (!Object.hasOwn(horizons, next) || next === style) return;
    style = next;
    const pixel = style === 'pixel';
    skies.sunset.enabled = !pixel;
    skies.pixel.enabled = pixel;
    lightKey = '';
    camera.camera.clearColor = horizons[style];
    Object.assign(app.scene.fog, { color: horizons[style], start: pixel ? 52 : 40, end: pixel ? 146 : 132 });
    material.emissive.set(pixel ? 0.79 : 1, pixel ? 0.86 : 1, 1);
    material.update();
    sun.light.intensity = pixel ? 1.04 : 1.35;
    if (lastState) update(lastState, 0);
    app.renderNextFrame = true;
  }
  const route = marker('target');
  const routeIcon = route.sign.render(pc, app, outdoors, 'Selected destination', lights);
  let paintedStep='', paintedIcon='';
  function updateRouteArt(state, step, goal) {
    if(step===paintedStep)return;
    paintedStep=step;
    const pictures=step && streetPictures(state,goal);
    const id=pictures?.ids?.[pictures.stage] || '';
    if(id===paintedIcon)return;
    paintedIcon=id;
    const g=id ? workSign(id) : route.sign;
    const mesh=routeIcon.render.meshInstances[0].mesh;
    mesh.setPositions(g.positions);
    mesh.setColors32(g.colors);
    mesh.setIndices(g.indices);
    mesh.update();
  }
  const seaIcon = marker('sailing').sign.render(pc, app, outdoors, 'Water route', lights);
  const below = new Geometry();
  for(const u of [-1,1]) {
    below.quad([0,0,1.65],[u*1.07,0,-1],[u*.77,0,-1],[0,0,0],0xffdd72);
    below.quad([0,.01,1],[u*.77,.01,-1],[0,.01,-.51],[0,.01,.3],0x68efdb);
  }
  const markerBelow=below.render(pc,app,outdoors,'Underpass heading',lights);
  const routeGround = route.ring.render(pc, app, outdoors, 'Arrival zone', lights);
  const gate = airGate().render(pc, app, outdoors, 'Air checkpoint', background);
  let westGate, westPad;
  function updateInver(state, room) {
    const visible=!room&&inverRoute(state)&&Math.abs(state.x-gateX)<160&&Math.abs(state.z)<140;
    if(visible&&!westGate)westGate=coastGate(pc,app,outdoors,background,lights);
    if(westGate){
      westGate.beam.enabled=visible;
      westGate.lamps.enabled=visible&&Math.floor(state.time*2.5)%2===0;
    }
    if(!room&&state.inverLandedAt!=null&&!westPad){
      const pad=new Geometry();
      for(const sign of [-1,1]){
        pad.box(sign*1.35,.116,0,.55,.02,4.1,CREAM);
        pad.box(sign*3.6,.116,0,.18,.02,7.32,0xffad21);
        pad.box(0,.116,sign*3.6,7.2,.02,.18,0xffad21);
      }
      pad.box(0,.116,0,2.19,.02,.52,CREAM);
      westPad=pad.render(pc,app,outdoors,'Westkai · H',background);
      westPad.setPosition(helipad.x,terrainHeight(helipad.x,helipad.z),helipad.z);
    }
    if(westPad)westPad.enabled=!room&&Math.abs(state.x-helipad.x)<100&&Math.abs(state.z-helipad.z)<100;
  }
  let itemKey, item;
  let markerX, markerZ, markerDoor;
  function updateTarget(state, objective, active, range, pixel, eye, forward, slope) {
    const airborne = !!active?.altitude;
    const showItem = range < 32 && !airborne && !waypoint;
    const key = showItem ? objectiveProp(state, objective) : null;
    if (key && itemKey !== key) {
      item?.destroy();
      const geo = new Geometry();
      buildObjectiveProp(geo, key);
      item = geo.render(pc, app, outdoors, 'Collect · ' + key, lights);
      itemKey = key;
    }
    if (item) item.enabled = !!key && range > 0.85;
    buoy.enabled = (active?.vehicle === 'boat' && active.auto || active?.boat) && range < 110;
    if (buoy.enabled) {
      buoy.setPosition(active.x, -0.86 + Math.sin(state.time * 1.8) * 0.1, active.z);
      buoy.setEulerAngles(0, 0, Math.sin(state.time * 1.1) * 4);
    }
    const job=active?.cityStep||active?.id?.startsWith?.('contract:')||active?.id?.startsWith?.('career:');
    const arrival=active?.id==='inver'?58:job?Math.min(4,active.radius||3.75):2.2;
    const visible = range < 108 && range > arrival && !airborne && !key && (!buoy.enabled || range > 28);
    const destination = active?.vehicle === 'boat'||active?.boat ? seaIcon : routeIcon;
    routeIcon.enabled = visible && destination === routeIcon;
    seaIcon.enabled = visible && destination === seaIcon;
    routeGround.enabled = range < 92 && !airborne;
    gate.enabled = airborne && range < 225 && state.inCar && state.rideType === active.vehicle;
    if (gate.enabled) {
      const size = active.vehicle === 'plane' ? 12 : 7;
      // The lower edge matches the minimum altitude. A hovering supply drop
      // uses a horizontal target over the landmark instead of a fly-through.
      const drop = active.vehicle === 'helicopter';
      gate.setLocalScale(size, size, size);
      gate.setPosition(active.x, active.altitude + (drop ? 0 : size), active.z);
      gate.setEulerAngles(drop ? 90 : 0, drop ? 0 : Math.atan2(state.x - active.x, state.z - active.z) * DEG, 0);
    }
    if (range >= 108 || airborne) return;
    const ground = active.boat?-.84:active.roof?(buildingFor(active.roof)?.h||0)+.28:terrainHeight(active.x,active.z);
    const size = clamp(range / 16, 0.65, 2.7)*(active.id==='licht-noa'?.66:1);
    const bob = Math.sin(state.time * 3) * 0.16;
    const apron=active.kind==='airport'||active.id?.startsWith?.('air-');
    routeGround.setPosition(active.x,ground+(apron ? .17 : .07),active.z);
    const footprint = active.vehicle ? clamp((active.radius || 4) / 3, 1.35, 4) : 1;
    routeGround.setLocalScale(footprint, 1, footprint);
    if (item?.enabled) {
      const scale = clamp(range / 10, 1.05, 2.45);
      item.setPosition(active.x, ground + 1.75 + scale * 0.34 + bob, active.z);
      item.setLocalScale(scale, scale, scale);
      item.setEulerAngles(0, state.time * 51, 0);
    } else if (destination.enabled) {
      if (active.x !== markerX || active.z !== markerZ) {
        markerX = active.x;
        markerZ = active.z;
        markerDoor = doorstepAt(markerX, markerZ);
      }
      // A rotating diamond spans up to 1.24 times its scale. Leave the ring
      // and interaction point at the door and clear the projecting shop sign.
      const door = !active.roof && !active.vehicle && !active.boat && markerDoor;
      const nominal = door ? Math.min(size, .28 + range * .046) : size;
      const offset = 1.24 * nominal + .55;
      const sx=markerX+(door?door.normalX*offset:0), sy=ground+2.4+nominal+bob, sz=markerZ+(door?door.normalZ*offset:0);
      const depth=(sx-eye.x)*forward.x+(sy-eye.y)*forward.y+(sz-eye.z)*forward.z;
      const signSize=markerScale(nominal,depth,slope,true);
      if(!signSize){destination.enabled=false;return;}
      if(destination===routeIcon)updateRouteArt(state,job?(active.cityStep||active.id):'',active);
      destination.setPosition(sx,sy,sz);
      destination.setLocalScale(signSize, signSize, signSize);
      destination.setEulerAngles(pixel && !state.inCar ? -32 : 0, bearing * DEG + 180, 0);
    }
  }

  function updateLight(state, room, radius) {
    if(isSubmerged(state)){
      const key=state.night?'night-reef':'day-reef';
      if(lightKey===key)return;
      lightKey=key;
      const fog=state.night?new pc.Color(.016,.115,.207):new pc.Color(.035,.302,.41);
      Object.assign(app.scene.fog,{color:fog,start:1.6,end:state.night?21:30});
      camera.camera.clearColor=fog;
      daylight.enabled=starlight.enabled=false;
      material.emissive.set(state.night?.47:.85,state.night?.73:.97,1);
      material.update();
      streets.light(material, state.weather);
      return;
    }
    const hour = Math.round(state.hour * 12) / 12;
    const air = room ? 0 : Math.round(Math.max(state.altitude,worldHeight(state)) / 10) * 10;
    // The city has a continuous low-detail mesh. Fade back to the rural
    // stream radius near its boundary to keep unbuilt island chunks hidden.
    const edge = Math.min(state.x-COAST,480-state.x,state.z+420,480-state.z);
    const reserve = room ? 0 : Math.round(clamp((edge-40)/104,0,1)*20)*4;
    const west=room ? 0 : Math.round(clamp((-state.x-230)/225,0,1)*24)/24;
    // Keep the low clouds beyond Kupferkopf instead of slicing its slope.
    const east=room||state.x<=420 ? 0 : Math.round(Math.min(1,(state.x-420)/160)*16)/16;
    const key = [hour, !!room, style, state.weather, radius, air, reserve,!!state.scoped,west,east].join('/');
    if (key === lightKey) return;
    lightKey = key;
    const rise = clamp((hour - 5) / 2.8, 0, 1);
    const set = clamp((21.4 - hour) / 3.4, 0, 1);
    const day = Math.min(rise, set);
    const twilight = Math.max(0, 1 - Math.abs(hour - 19.3) / 2.05,
      0.65 * (1 - Math.abs(hour - 6.3) / 1.8));
    const cloud = state.weather === 'rain' ? 0.65 : state.weather === 'cloud' ? 0.82 : 1;
    const v = day * cloud;
    const pixel = style === 'pixel';
    const glow = twilight * cloud;
    const fog = new pc.Color(0.15 + v * (pixel ? 0.48 : 0.60) + glow * 0.19,
      0.20 + v * (pixel ? 0.50 : 0.45) + glow * 0.03, 0.33 + v * (pixel ? 0.44 : 0.36) + glow * 0.04);
    const localRange = Math.min(viewDistance?275:235, radius + (viewDistance?Math.min(26,reserve):reserve) +
      Math.min(100, Math.max(0,state.altitude)*3));
    // From Himmelsgrat the actual skyline used to disappear in the haze.
    // Fade in the existing distant mesh, never stream extra city blocks.
    const ridge=west*clamp((air-175)/165,0,1);
    const viewRange = localRange + west * (Math.max(390,radius*2.9)-localRange)+ridge*760;
    const skyScale=1+west*1.65+ridge*2.9+east*.2;
    skies[style].setWeather(state.weather);
    skies[style].setLocalScale(skyScale,skyScale,skyScale);
    Object.assign(app.scene.fog, { color: fog, start:state.scoped ? 112:Math.hypot(radius*(.35+.19*west),air*.77),
      end:state.scoped&&!west?230:Math.hypot(viewRange,air) });
    camera.camera.clearColor = room ? roomClear : fog;
    if (room) {
      material.emissive.set(1, 0.98, 0.98);
      background.emissive.set(1, 1, 1);
    } else {
      material.emissive.set(0.49 + 0.50 * v + glow * 0.085,
        0.57 + 0.42 * v - glow * 0.05, 0.73 + 0.27 * v - glow * 0.075);
      background.emissive.set(0.20 + 0.80 * v + glow * 0.20,
        0.26 + 0.74 * v - glow * 0.07, 0.44 + 0.56 * v - glow * 0.12);
    }
    daylight.enabled = !state.night && state.weather === 'sun';
    starlight.enabled = state.night && state.weather !== 'rain';
    // Signs and windows share their original per-block batch. During the day
    // the enamel reads as paint, and at night it brightens against the facade.
    const signLight = .97 - day * .22;
    cityWindows.emissive.set(signLight, signLight, signLight);
    skyLights.emissive.set(cloud, cloud, cloud);
    skyLights.update();
    cityWindows.update();
    material.update();
    streets.light(material, state.weather,v,glow,1-day);
    background.update();
    sun.light.intensity = 0.42 + v * 1.04;
  }

  const vertical=verticalScenes(pc,app,root,Geometry,background,cameraDistance);
  let phoneLift;
  function update(state, dt, wildlifePrint=false) {
    lastState = state;
    const { x, z, inCar, time } = state;
    const room = roomFor(state);
    if(!state.handsetOpen||room!==renderedRoom)phoneLift=null;
    if (room !== renderedRoom) renderRoom(room);
    cinema?.update(state.city,app.autoRender);
    updateChapter?.(state);
    outdoors.enabled = !room;
    updateInver(state,room);
    if (!room) updateCoastArt(state);
    const radius = renderDistance(quality,viewDistance);
    updateLight(state, room, radius);
    if(!room)streets.move(state);
    const blend = dt > 0 ? 1 - Math.exp(-13 * dt) : 1;
    const footSpeed = inCar || state.seat || state.jumpAge || state.swimming || state.climb
      || state.onTrain || state.plunge ? 0 : Math.abs(state.speed || 0);
    const footRun = state.footwork?.run ?? clamp((footSpeed - 4.35)/2.75,0,1);
    footWeight = state.footwork?.weight ?? footWeight+(Math.min(1,footSpeed/3.2)-footWeight)*blend;
    footPhase = state.footwork?.phase ?? advanceFootPhase(footPhase,footSpeed,footWeight,footRun,Math.min(.15,dt||0));
    const turn = state.heading - heading;
    heading = inCar ? heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * blend : state.heading;
    const diving=isSubmerged(state);
    const near = room||diving ? .055 : .18;
    const far=diving?34:room?105:x< -230?(worldHeight(state)>164?2020:1080):370;
    if (camera.camera.nearClip !== near || camera.camera.farClip!==far) {
      camera.camera.nearClip = near;
      camera.camera.farClip = far;
    }
    const placeEye = (ex,ey,ez,avoid=true) => {
      if (room) camera.setPosition(...roomEye(room,x,z,ex,ey,state.metro?.ride?Math.max(ez,5.91):ez,avoid));
      else camera.setPosition(ex,ey,ez);
    };
    drive += (Number(inCar) - drive) * blend;
    const pixel = style === 'pixel';
    const hook = craneTarget(state);
    const focus=state.talkTarget;
    const height = worldHeight(state);
    const device=app.graphicsDevice;
    const portrait=clamp(2-2*device.width/device.height,0,1);
    const frameView=sampleCut(state,cameraMode);
    let lowObstacles;
    const rentCall=state.film.talking&&state.film.scene==='ward';
    // Stay on the phone side and leave the other side free for Vera's portrait.
    const reaction=rentCall&&room&&frameView&&!frameView.blocked&&sceneCamera(state,frameView);
    const insert=drainView(state,portrait)||(reaction?{
      eye:roomEye(room,x,z,...reaction.eye),aim:reaction.aim,fov:reaction.fov+portrait*13
    }:!rentCall&&frameView&&frameCut(state,frameView,height,portrait,([ex,ey,ez],aim,survey)=>{
      if(survey){
        // Reject a line through a third person or parked car rather than
        // hiding that subject. Remain on the selected side if traffic moves.
        const rx=ex-x,rz=ez-z,span2=rx*rx+rz*rz;
        const focusY=clamp(aim[1]-height-.15,.26,1.24);
        const masks=(a,r,h)=>{
          if(!a||a.visible===false||a===frameView.m.partner||
            (a.id!=null&&a.id===frameView.m.partner?.id))return false;
          const at=((a.x-x)*rx+(a.z-z)*rz)/span2;
          if(at<.1||focusY+(ey-height-focusY)*Math.min(1,at)>h)return false;
          return Math.hypot(a.x-x-Math.min(1,at)*rx,a.z-z-Math.min(1,at)*rz)<r;
        };
        for(const a of life.people)if(masks(a,.45,2))return [x,height+1,z];
        if(!room){
          // An eye close to the pavement can see a dog behind a bin as
          // completely occluded. Test the actual moved/tipped props once,
          // only when surveying a new low-angle move.
          if(Math.min(ey-height,focusY)<1.05){
            lowObstacles??=nearbyProps(state,8).filter(p=>p.h<1.9&&p.h>.2&&propCondition(state,p));
            for(const p of lowObstacles)if(masks(p,Math.hypot(p.w,p.d)/2+.12,(p.y||0)+p.h-height+.18))return [x,height+1,z];
          }
          const masksVehicle=car=>{
            if(!car||Math.abs(car.x-x)>20||Math.abs(car.z-z)>20||car===frameView.m.vehicle)return false;
            const v=types[car.rideType];
            // Survey the cab and the rear as well. The middle of a passing
            // bus can be metres away while the lens is inside its window.
            if(!v||v.axle<.4)return masks(car,v?v.radius+.31:1.24,2.16);
            const h=v.axle>1.6?3.12:2.16;
            if(masks(car,v.radius+.21,h))return true;
            const dx=Math.sin(car.heading||0)*v.axle,dz=Math.cos(car.heading||0)*v.axle;
            return masks({x:car.x+dx,z:car.z+dz,visible:car.visible},v.radius+.27,h)||
              masks({x:car.x-dx,z:car.z-dz,visible:car.visible},v.radius+.27,h);
          };
          for(const a of life.traffic)if(masksVehicle(a))return [x,height+1,z];
          if(!inCar&&masksVehicle(state.parked))return [x,height+1,z];
          for(const car of state.fleet){
            if(masksVehicle(car))return [x,height+1,z];
          }
        }
      }
      if(room)return roomEye(room,x,z,ex,ey,ez,true,true);
      const span=Math.hypot(ex-x,ez-z)||.01,dx=(ex-x)/span,dz=(ez-z)/span;
      const {limit,ceiling}=cameraDistance(x,z,dx,dz,span,ey-height,height,state);
      const a=x+dx*limit,b=z+dz*limit;
      return [a,Math.max(terrainHeight(a,b)+.38,Math.min(height+ceiling,ey)),b];
    }));
    insertActive=!!insert||!!frameView?.eyeLevel;
    const atWindow=leaning(state);
    let first = !insert && (cameraMode === 'first'||state.scoped||atWindow) && !state.defeat && !state.emergency && state.knockedAt==null && !state.arrest && !state.plunge &&
      !state.handsetOpen && !hook && (!focus||!inCar&&!state.seat) && !state.film.talking && !state.rideView && maskProgress(state)>=1;
    const seat = state.seat;
    const px = seat?.x ?? x, pz = seat?.z ?? z;
    const wide = inCar && (state.rideType === 'plane' || state.rideType === 'helicopter');
    const waterbus=state.crossing?.mode==='water';
    const offshore = waterbus || inCar && (state.rideType === 'boat'||state.rideType==='jetski');
    const under=offshore?canalDepth(x,z):0;
    markerBelow.enabled=under>.18;
    if(markerBelow.enabled){
      markerBelow.setPosition(x,.36,z);
      markerBelow.setEulerAngles(0,state.heading*DEG,0);
    }
    const craft = wide || offshore;
    bearing = stickBearing ?? ((first ? seat?.heading ?? state.heading : heading) + (pixel && !room && !first && !state.aiming && !inCar && !craft ? 0.32 : 0) +
      (first && !inCar && !seat ? 0 : orbit));
    if(atWindow)bearing=state.heading+state.windowYaw;
    const dx = Math.sin(bearing), dz = Math.cos(bearing);
    camera.camera.fov = pixel && !craft ? 44 + 14 * portrait : 57 + 16 * portrait;
    const scale = zoom * (wide ? 1.45 : 1);
    const distance = (craft ? (wide ? 13.6 : 11) + portrait : pixel ? 10.1 + drive * 3.8 + portrait * 1.6 : 4.8 + drive * 4.5 + portrait * 1.05) * scale;
    const eye = Math.max(.75, (craft ? 5.8 + portrait : pixel ? 9.25 + drive * 2.6 + portrait : 2.65 + drive * 1.85 + portrait * 0.85) * scale + elevation * (pixel?10:5));
    let obstructed=false;
    let figureState = state;
    if(state.emergency) {
      const e=state.emergency, age=state.time-e.since;
      if(e.phase==='surgery'||e.phase==='sleep'){
        // Milo opens his eyes at the pillow. The ward uses the same geometry
        // as the playable discharge, so scene cuts line up with the bed.
        const breath=Math.sin((state.time-e.began)*2.3);
        camera.camera.fov=62+18*portrait;
        camera.setPosition(2.15,1.46+.017*breath,4.24);
        camera.lookAt(2.15+.045*breath,1.37,1.76);
      }else if(e.phase==='release'){
        camera.camera.fov=56+14*portrait;
        placeEye(-.3+.11*age,2.45,4.73+.22*age);
        camera.lookAt(-.2,.98,.64);
      }else{
        // Ease out towards the approaching crew instead of cutting to a
        // fixed camera which can hide the medic behind the player.
        const v=e.call?.vehicle, base=state.heading+.63;
        const target=v?Math.atan2(v.x-px,v.z-pz)-.29:base;
        const mix=v&&!room&&!state.stillCuts?clamp((state.time-e.began-1.5)/4,0,1):0;
        const a=v?.gate?(v.gate===1?Math.PI-.67:-.67):v?.air?base:base+mix*Math.atan2(Math.sin(target-base),Math.cos(target-base));
        const vx=-Math.sin(a), vz=-Math.cos(a);
        const lift=v?.air?clamp((state.time-e.began)/2,0,1):0;
        const rise=room?2.32:2.83+1.04*mix+(v?.gate?1.6*lift:0);
        const span=room?3:4.55+.98*mix+(v?.gate?9.5:4.9)*lift;
        camera.camera.fov=50+14*portrait+18*lift;
        if(!room&&!v?.air&&!state.onRoof&&!state.swimming){
          const shot=streetRescueLens(state,height,cameraDistance,a,span,rise,mix);
          placeEye(...shot.eye);
          camera.lookAt(...shot.aim);
        }else{
          const range=room?span:cameraDistance(px,pz,vx,vz,span,rise,height,state).limit;
          placeEye(px+vx*range,height+rise,pz+vz*range);
          camera.lookAt(px-vx*mix*1.98,height+.46+(v?.gate?4.87:2.93)*lift,pz-vz*mix*1.98);
        }
      }
    } else if(state.doorPuzzle) {
      const door=state.doorPuzzle.entry, a=Math.atan2(door.x-px,door.z-pz);
      camera.camera.fov=42;
      placeEye(px-Math.sin(a)*1.6,height+1.52,pz-Math.cos(a)*1.6);
      camera.lookAt(door.x,height+1.13,door.z);
    } else if (insert) {
      camera.camera.fov=insert.fov;
      camera.setPosition(...insert.eye);
      camera.lookAt(...insert.aim);
    } else if (state.arrest?.camera) {
      const shot=state.arrest.camera;
      camera.camera.fov=shot.fov||54;
      placeEye(...shot.eye);
      camera.lookAt(...shot.aim);
    } else if (state.defeat || state.knockedAt!=null) {
      const age=state.defeat ? state.time-state.defeat.at : 0;
      const a=state.heading+.63+Math.min(age,12)*.065, span=3+Math.min(age*.125,1);
      const vx=-Math.sin(a),vz=-Math.cos(a), rise=(room?2.35:4.75)+Math.min(age*.56,7);
      const range=room ? span : cameraDistance(px,pz,vx,vz,span,rise,height,state).limit;
      camera.camera.fov=49;
      placeEye(px+vx*range,height+rise,pz+vz*range);
      camera.lookAt(px,height+.54,pz);
    } else if (state.rideView && state.wheelUntil>state.time && !state.handsetOpen) {
      const {x,y,z}=state.rideView;
      camera.camera.fov=65;
      camera.setPosition(x,y,z);
      if(state.rideView.look){
        camera.camera.fov=state.rideView.fov;
        camera.lookAt(...state.rideView.look);
      }else camera.lookAt(x+1,y-3,z-14);
    } else if(!first&&room?.kind==='cinema'&&focus?.seatId&&!focus.leftSeat&&focus.pose==='sit'&&!state.handsetOpen){
      // See over the seat back and keep Milo out of the line to the face.
      const turn=focus.seatTurn??focus.screenBearing??0;
      const side=turn<0?-1:1;
      const angle=side*Math.max(.5,Math.min(1.07,Math.abs(turn)*.62));
      const first=angle+side*.12,second=angle-side*1.21;
      const gap=yaw=>Math.hypot(focus.x+Math.sin(yaw)*1.67-px,focus.z+Math.cos(yaw)*1.67-pz);
      const yaw=gap(first)>.92?first:second;
      const u=Math.sin(yaw),v=Math.cos(yaw);
      placeEye(focus.x+u*1.89,height+1.91,focus.z+v*1.89);
      camera.camera.fov=52+14*portrait;
      camera.lookAt(focus.x-v*.31,(focus.y??height)+1.10,focus.z+u*.31);
    } else if (!first && focus && !state.handsetOpen && !inCar && !state.film.talking) {
      const angle=Math.atan2(focus.x-px,focus.z-pz);
      const u=Math.sin(angle), v=Math.cos(angle);
      const near=Math.hypot(focus.x-px,focus.z-pz)<2.1;
      const back=focus.animal?-.28:near?1.16:1.45,side=focus.animal?2.44:near?1.06:.78;
      const span=Math.hypot(back,side);
      const arm=(sign)=>{
        const ax=(-u*back+v*side*sign)/span,az=(-v*back-u*side*sign)/span;
        const reach=room?span:cameraDistance(px,pz,ax,az,span,2,height,state).limit;
        return {ex:px+ax*reach,ez:pz+az*reach,reach,sign};
      };
      let shot=arm(focus.animal?-1:1);
      if(shot.reach<span*.8){
        const other=arm(-shot.sign);
        if(other.reach>shot.reach+.2)shot=other;
      }
      camera.camera.fov=54+12*portrait;
      placeEye(shot.ex,height+(focus.animal?1.23:near?2.04:1.88),shot.ez);
      if(focus.animal)camera.lookAt(.33*px+.67*focus.x,(focus.y??height)+.83,.33*pz+.67*focus.z);
      else camera.lookAt(focus.x+v*.16*shot.sign,(focus.y??height)+1.36,focus.z-u*.16*shot.sign);
    } else if (hook) {
      const cx=(hook.baseX + hook.x) / 2, cz=(hook.baseZ + hook.z) / 2;
      camera.camera.fov = 58 + 18 * portrait;
      camera.setPosition(cx-14,37,cz-24);
      camera.lookAt(cx,4.9,cz);
    } else if (diving) {
      // Clip the chase arm to the seabed, not to the surface where the
      // ordinary collision ray lives. Camera selection and heading survive.
      let arm=first?0:3.47*clamp(zoom,.82,1.24);
      const ey=Math.min(-1.29,height+(first?.43:clamp(1.52+elevation*2,.36,2.67)));
      while(arm>.1&&waterDepth(x-dx*arm,z-dz*arm)<-ey-.47)arm-=.49;
      arm=Math.max(0,arm);
      obstructed=arm<1.1;
      const side=obstructed?0:.53;
      const ex=x-dx*arm+dz*side,ez=z-dz*arm-dx*side;
      camera.camera.fov=(first?72:63)+11*portrait;
      camera.setPosition(ex,ey,ez);
      if(first||obstructed)camera.lookAt(ex+dx*8,ey-1.34-elevation*6,ez+dz*8);
      else camera.lookAt(x+dx*.73,height+.02-elevation*1.32,z+dz*.73);
    } else if (offshore && (under>0 || inLicht(x,z))) {
      const arm=(9.5-4*under)*zoom, boom=Math.max(5,8+elevation*4+under*14);
      camera.setPosition(x-dx*arm,boom,z-dz*arm);
      camera.camera.fov=60+portrait*14;
      camera.lookAt(x+dx*1.75,.07,z+dz*1.75);
    } else if(state.downhill){
      const shot=descentView(state,first,zoom);
      bearing=shot.angle;
      camera.camera.fov=(first?72:60)+portrait*8;
      camera.setPosition(...shot.eye);
      camera.lookAt(...shot.look);
    } else if (state.swing?.course) {
      const course=selectedCourse(state),ax=course.dx,az=course.dz;
      bearing=course.angle;
      camera.camera.fov=(first?75:65)+portrait*10;
      const arm=first?0:10;
      const slope=course.drop*clamp(state.swing.d/22,0,1);
      camera.setPosition(x-ax*arm,height+1.55+arm*(slope+.24),z-az*arm);
      camera.lookAt(x+ax*24,height+1.1-24*slope,z+az*24);
    } else if (state.crossing?.mode==='flight') {
      const {pitch,phase}=state.crossing;
      const sky=Math.sin(Math.PI*phase);
      const yaw=state.heading+orbit+(first?0:.34+.19*sky);
      const ax=Math.sin(yaw),az=Math.cos(yaw);
      bearing=yaw;
      camera.camera.fov=(first?76:57)+portrait*11;
      if(first){
        const u=x+Math.sin(state.heading)*3,v=z+Math.cos(state.heading)*3;
        camera.setPosition(u,height+2.12,v);
        camera.lookAt(u+ax*12,height+1.42+12*clamp(pitch-elevation,-1,1),v+az*12);
      }else{
        const arm=(19+portrait*6+sky*4)*clamp(zoom,.92,1.36);
        const lift=Math.max(4,9+sky*9+elevation*8);
        camera.setPosition(x-ax*arm,height+lift,z-az*arm);
        camera.lookAt(x+ax*1.7,height+1.6,z+az*1.7);
      }
    } else if (state.crossing || state.swing) {
      const ride=state.crossing, f=state.swing;
      const sea=ride?.mode==='strait', gondola=ride?.mode==='cable';
      const y=height+1.49;
      const yaw=heading+orbit+(first?0:sea?.92:gondola?1.06:ride?.mode==='tram'?.72:.22);
      bearing=yaw;
      const ax=Math.sin(yaw),az=Math.cos(yaw);
      camera.camera.fov=first?73:f?64+8*portrait:56+10*portrait;
      if(first){
        camera.setPosition(x,y,z);
        camera.lookAt(x+ax*4,y+clamp(-elevation*4,-3.5,3.5),z+az*4);
      }else{
        let radius=(sea?13:gondola?9.6:ride?11:pixel?10:7)*zoom;
        const eye=Math.max(1.1,(sea?5.7:ride?4.3:6.2)+elevation*6);
        if(!sea&&!gondola)radius=cameraDistance(x,z,-ax,-az,radius,eye,height,state).limit;
        const ex=x-ax*radius,ez=z-az*radius;
        const ground=terrainHeight(ex,ez);
        camera.setPosition(ex,Math.max(height+eye,ground+1.4),ez);
        camera.lookAt(x,y+(f&&f.phase==='reel'?1:0),z);
      }
    } else if (state.ferry) {
      const yaw=orbit+.95+.22*Math.sin(state.ferry.phase*5.86);
      const range=(first?3.42:9.9)*zoom;
      const clearance=Math.max(0,Math.min(1,(Math.abs(z)-18)/22));
      const camY=first?2.5:Math.max(2,Math.min(3.12+clearance*8,4.3+elevation*6));
      camera.camera.fov=first?68:53+9*portrait;
      camera.setPosition(x-Math.sin(yaw)*range,camY,z-Math.cos(yaw)*range);
      camera.lookAt(x,1.13,z);
    } else if (state.railDeck || state.onTrain || state.busRide) {
      const shot=state.railDeck?stationCamera(state,first):transitCamera(state,first,portrait,orbit,elevation,zoom);
      camera.camera.fov=shot.fov;
      camera.setPosition(...shot.eye);
      camera.lookAt(...shot.aim);
    } else if (state.handsetOpen && !inCar && !seat) {
      // During the paused lift the camera changes focal length, not side.
      if(!phoneLift||phoneLift.x!==x||phoneLift.z!==z||phoneLift.face!==state.heading)
        phoneLift={x,z,face:state.heading,arm:phoneArm(state,height,room,life)};
      const shot = handsetView(state,height,room,device.width/device.height,phoneLift.arm);
      // Turn only the rendered pose, leaving walking and aim unchanged.
      if (shot.heading !== state.heading) figureState = { ...state, heading: shot.heading };
      camera.camera.fov=shot.fov;
      placeEye(...shot.eye);
      camera.lookAt(...shot.aim);
    } else if(state.leap&&state.aiming&&!state.arrest&&!state.defeat){
      const arc=state.stillCuts?0:focusStrength(state);
      const swing=state.leap.side*(first?arc:.37+arc*.63);
      const back=(first?Math.min(1,arc*1.65)*3.52:3.23+.46*arc);
      const side=swing*Math.min(1.51,device.width/device.height*.99);
      const ox=dx*-back+dz*side,oz=dz*-back-dx*side;
      const dist=Math.hypot(ox,oz)||.001;
      const eyeY=height+state.jumpY+1.61;
      const rise=(first?.52*arc:.84-.27*arc);
      const aimD=state.film.scene==='raid'?3.56:room?6.11:12.11;
      if(room)placeEye(px+ox,eyeY+rise,pz+oz);
      else{
        const {limit,ceiling}=cameraDistance(px,pz,ox/dist,oz/dist,dist,eyeY-height+rise,height,state);
        const k=Math.min(1,limit/dist);
        placeEye(px+ox*k,Math.min(height+ceiling,eyeY+rise),pz+oz*k);
      }
      const eyePos=camera.getPosition();
      first=Math.hypot(eyePos.x-px,eyePos.z-pz)<1.83;
      const fall=(.48+eyePitch*9)/13.89+sightDrop(state);
      camera.camera.fov=65+10*portrait-5*arc;
      camera.lookAt(px+dx*aimD,eyeY-fall*(aimD-.11),pz+dz*aimD);
      if(arc)camera.rotateLocal(0,0,-arc*state.leap.side*4.8);
    } else if (seat&&room?.kind==='cinema'&&!state.handsetOpen) {
      const shot=seatView(room.fixtures.find(f=>f.kind==='screen'),seat,first,device.width/device.height,innerHeight);
      camera.camera.fov=shot.fov;
      camera.setPosition(...shot.eye);
      camera.lookAt(...shot.aim);
    } else if (first&&atWindow) {
      const edge=firingPoint(state),eye=height+1.61;
      camera.camera.fov=67+portrait*10;
      placeEye(edge.x+dx*.11,eye,edge.z+dz*.11,false);
      camera.lookAt(edge.x+dx*14,eye-.48-eyePitch*9-sightDrop(state)*13.89,edge.z+dz*14);
    } else if (first) {
      camera.camera.fov = state.scoped && state.aiming ?
        (state.life.item==='sniper'?12.55+2.48*portrait:36.6+6.9*portrait) : 67 + 10 * portrait;
      // Lean back between the rails, easing into the existing first-person
      // view at both landings without changing pitch, heading or camera mode.
      const grip=state.climb?.grip||0;
      const front=inCar?0:.11-grip*(.54+.43*portrait);
      const lean=grip&&!state.stillCuts?grip*(state.climb.up?4.7:-3.4):0;
      const eyeY = height + (inCar ? wide ? 1.94 : 1.45 : state.swimming ? Math.max(.55,-.61-height) : seat ? 1.28 :
        1.61-(state.aiming?0:.46*(state.coverMix||0))) + state.jumpY;
      const weight=!inCar && !state.stillCuts && !state.jumpAge && !seat && !state.aiming && !state.swimming ? footWeight : 0;
      const step=-Math.cos(footPhase*TAU*2-1.05)*weight*(.014+.009*footRun);
      const sway=Math.cos(footPhase*TAU)*weight*(.011+.014*footRun);
      const motion = inCar && !craft ? (state.rideLift || 0) + (state.stillCuts ? 0 :
        ((state.rideBounce || 0) - (state.rideLift || 0))*.56) : 0;
      placeEye(px + dx * front, eyeY + step + motion, pz + dz * front, false);
      camera.lookAt(px + dx * 14, eyeY + motion + lean - 0.48 - eyePitch * 9 - sightDrop(state)*13.89, pz + dz * 14);
      if(weight>.01)camera.translateLocal(sway,0,0);
      if(frameView?.eyeLevel) {
        const dip=Math.sin(Math.PI*frameView.t)**2;
        camera.rotateLocal(-6*dip,0,1.4*dip);
      }
    } else if (room?.id===refuge && state.film.scene==='raid' && state.aiming && !sceneCamera(state)) {
      // Keep the service passage beside Milo's shoulder. The usual high
      // indoor boom can put the two green table lamps across this sight.
      const arm=Math.min(2.22,1.94*zoom),side=.87;
      camera.camera.fov=58+portrait*11;
      placeEye(px-dx*arm+dz*side,1.982+elevation*1.12,pz-dz*arm-dx*side);
      camera.lookAt(px+dx*4.2,1.399-elevation*1.95,pz+dz*4.2);
    } else if (room) {
      const metro=room.kind==='metro';
      const market=room.kind==='night';
      const underground = room.kind==='tunnel'||metro;
      camera.camera.fov = (underground?67:62) + 10 * portrait;
      // A short camera arm against the back wall needs a lower eye.
      // Keep both Milo's shoulders and the projection in the composition.
      const screenLook=room.kind==='cinema'?clamp((dz-.4)*1.7,0,1)*clamp(1-Math.abs(elevation)*2,0,1):0;
      const rear=screenLook ? clamp(1-(pz-room.spawn.z)/2.1,0,1)*screenLook:0;
      const bankLook=room.kind==='bank'&&state.film.scene==='bag'?
        clamp((dz-.25)*1.65,0,1)*clamp(1-Math.abs(elevation)*1.7,0,1):0;
      const top = (metro?height:0) + clamp((pixel && !underground ? 4.15 : metro?z>4?2.15:2.78:3.13) * zoom + elevation * 2.52-rear*(pixel?1.21:.46)-bankLook*(pixel?1.73:.73), 1.7, 5.1);
      const dist = (pixel ? 4.9 : 3.85) * zoom;
      const shot = sceneCamera(state);
      if(shot?.fov)camera.camera.fov=shot.fov+portrait*13;
      const blend = (a, b) => shot ? a * (1 - shot.mix) + b * shot.mix : b;
      placeEye(blend(shot?.eye[0], px - dx * dist + bankLook*1.78), blend(shot?.eye[1], market?Math.min(top,3.12):top), blend(shot?.eye[2], pz - dz * dist));
      const eyePos = camera.getPosition();
      const pull = clamp(1 - Math.hypot(eyePos.x-px,eyePos.z-pz) / 2.4,0,1);
      // At a wall the eye can sit almost over the player's head. Pull
      // the focal point back with the arm to keep the backpack in frame.
      const lead = (market?3.43:underground?2.14:.92) + .47*pull + screenLook*1.83 + bankLook*3.12
        - (underground||market?0:1.15*pull*pull);
      // Let the projection, the aisle and Milo share the frame. Drop this
      // composition as soon as the player looks away from the screen.
      const theatreLift=screenLook?screenLook*clamp(1-(pz-2.1)/6,0,1)*
        (top-.93+(3.36-top)*clamp((lead+Math.hypot(eyePos.x-px,eyePos.z-pz))/Math.max(1,9.45-eyePos.z),0,1)):0;
      camera.lookAt(blend(shot?.aim[0], px + dx * lead), blend(shot?.aim[1], (metro?height:0) + (market?1.72:underground?1.36:.93) + theatreLift + bankLook*.61 + Math.max(0,-elevation-.57)*1.35), blend(shot?.aim[2], pz + dz * lead));
    } else if (inCar && !craft) {
      const lens = chaseLens(state,{distance,eye,height,arm,dx,dz,pixel,dt,
        fov:camera.camera.fov, aspect:device.width/device.height},cameraDistance);
      arm = lens.arm;
      streets.protectView(state.x,lens.centerY,state.z,lens.radius);
      camera.camera.fov=lens.fov;
      camera.setPosition(lens.x,lens.y,lens.z);
      camera.lookAt(lens.aimX,lens.aimY,lens.aimZ,dx,0,dz);
    } else {
      const { limit, ceiling } = cameraDistance(px, pz, -dx, -dz, distance, eye, height,state);
      arm = Math.min(limit, dt > 0 ? arm + 10 * dt : distance);
      // A wall immediately behind the player can pin the camera inside
      // their backpack. Look through the same shoulder until there is
      // room to show the body again, preserving the chosen camera mode.
      obstructed=closeCameraObstructsAvatar(arm,inCar,seat);
      const lead=!inCar && !seat ? Math.max(0,1.9-arm) : 0;
      const look = arm * (craft ? 0.55 : pixel ? 0.19 + drive * 0.09 : 0.39 + drive * 0.21)+lead;
      const base = height + state.jumpY * 0.43 - (state.seaJump?.y||0)*.43;
      // As the camera pulls in, lower the pixel view on the same arc. A
      // nine-metre eye over a two-metre arm looks straight through shop signs.
      const slope=clamp((arm-1.95)/Math.max(.1,distance-1.95),0,1);
      const pixelEye=Math.min(eye,1.62+Math.max(0,eye-1.62)*slope);
      let eyeY = Math.min(height + ceiling, base + (pixel ? pixelEye : Math.min(eye, 1.8 + arm * 0.6)));
      if(obstructed)eyeY=Math.min(eyeY,base+1.62);
      if(!craft && (px>360 || px< -246 || pz>410 || pz< -390)) {
        // Keep the camera clear of the uphill bank when looking downhill.
        for(const f of [.4,.7,1]) {
          const land=terrainHeight(px-dx*arm*f,pz-dz*arm*f);
          eyeY=Math.max(eyeY,base+1+(land-base-.45)/f);
        }
      }
      const lift=Math.max(0,-elevation-(pixel?.54:.2))*arm*1.1;
      const arrival=wide&&arrivalView(state,elevation);
      const mix=arrival?.mix||0;
      const gaze=(look+.32)*(1-mix);
      const y=base+(state.swimming?.36:wide?1.6:1.05)+lift+lead*.21;
      camera.setPosition(px-dx*arm+dz*mix*9,eyeY+mix*20,pz-dz*arm-dx*mix*9);
      camera.lookAt(px+dx*gaze+((arrival?.x??px)-px)*mix*.19,
        y+((arrival?.y??y)-y)*mix*.43,pz+dz*gaze+((arrival?.z??pz)-pz)*mix*.19);
    }
    const magnify=!insert&&!focus&&!state.handsetOpen&&!state.rideView&&!state.defeat&&!state.emergency&&!state.arrest;
    const targetZoom=magnify&&state.viewZoom?1:0;
    lensZoom+= (targetZoom-lensZoom)*(state.stillCuts||!magnify?1:1-Math.exp(-dt*21));
    if(Math.abs(targetZoom-lensZoom)<.001)lensZoom=targetZoom;
    if(lensZoom>0)camera.camera.fov=2*DEG*Math.atan(Math.tan(camera.camera.fov/(2*DEG))/(1+.75*lensZoom));
    const stumble=!insert&&!focus&&!state.stillCuts?stumbleMix(state):0;
    if(stumble && first) {
      camera.translateLocal(0,-.64*stumble,0);
      camera.rotateLocal(-13*stumble,0,state.footwork.side*6*stumble);
    }
    // The driver recoils into the belt, followed by a shorter suspension
    // rebound. This only affects the camera, never steering or aim.
    if(inCar&&state.rideImpact&&!state.stillCuts&&!insert&&!state.rideView&&!atWindow){
      const {at,force,side}=state.rideImpact, age=state.time-at;
      if(age>=0&&age<.48){
        const jolt=(force||0)*Math.exp(-age*8)*Math.sin(age*28);
        camera.translateLocal(0,-.065*jolt,-.22*jolt);
        camera.rotateLocal(-4.2*jolt,0,(side||.38)*3.1*jolt);
      }
    }
    returns.track(state,dt,px,height,pz,first,!!insert||!!focus||state.film.talking,
      (ex,ey,ez,avoid)=>{
        if(!room&&avoid){
          const vx=ex-x,vz=ez-z,span=Math.hypot(vx,vz);
          if(span>.001){
            const {limit,ceiling}=cameraDistance(x,z,vx/span,vz/span,span,ey-height,height,state);
            ex=x+vx*limit/span;
            ez=z+vz*limit/span;
            ey=Math.max(terrainHeight(ex,ez)+.38,Math.min(height+ceiling,ey));
          }
        }
        placeEye(ex,ey,ez,avoid);
      });
    if(vertical(state,camera,height,portrait)){first=false;obstructed=false;}
    mirror(state,height,!!room||!!insert||!!state.rideView||!!state.storyClip||atWindow||
      first && (Math.cos(orbit)<.76 || Math.abs(elevation)>.52),first);
    updateCockpit(state, first&&!atWindow);
    hands(state,!wildlifePrint&&first&&!seat?.number&&state.crossing?.mode!=='flight',driverRig,frameView?.eyeLevel?frameView.t:null);
    if (!room) thrown(state,first);
    // The shutter captures one frame through the player's own lens. Omit
    // Milo's back and guidance overlay without changing bearing or viewpoint.
    life.update(figureState, dt, camera.getPosition(), first||obstructed||wildlifePrint||!!state.rideView, quality,frameView,camera);
    rescueLine(state,life.kometSocket());
    parkArt(state);
    gardens(state);
    descentGates(state);
    if(diving)atmosphere.reset();
    else atmosphere(state,camera.getPosition(),quality,dt);
    const objective = wildlifePrint?null:getObjective(state);
    const active = wildlifePrint?null:state.film.scene==='approach'||state.film.directed&&!state.film.arrived&&['evade','hideout'].includes(state.film.scene)||state.swing?.course || state.downhill ? objective : waypoint ?? objective;
    streetClosure(state);
    groundTrail(state,room,state.emergency||insert||state.crossing||state.swing||state.onRoof||state.downhill?null:active,room&&!insert&&!state.emergency?filmPoint(state):null);
    if (room) {
      // Stage the actual exit while the player crosses the bank. Use the
      // flight budget of one tile per turn, never the indoor coordinates.
      // Early exits still synchronously finish nearby cover below.
      if (dt > 0 && state.interior === sites.bank &&
          (state.film.scene === 'leave' || state.film.scene === 'service')) {
        streetDelay -= dt;
        if (streetDelay <= 0) {
          const door = streetExit(state.interior, state.unit);
          blocks.update(door.x, door.z, radius, state, true);
          streetDelay = blocks.pending ? .065 : Infinity;
        }
      }
      return;
    }
    reflections?.update(state,life.visibleVehicles,compactReflections);
    const position = camera.getPosition();
    // The low horizon belongs near sea level even when climbing an office
    // tower. The sun and moon are effectively at infinity and follow the eye.
    const skyY = position.y - clamp(position.y-4,0,183)*.88;
    skies[style].setPosition(position.x, skyY, position.z);
    if (daylight.enabled) daylight.setPosition(position.x, position.y, position.z);
    if (starlight.enabled) starlight.setPosition(position.x, position.y, position.z);
    const nearCity = x>COAST-260 && x<740 && z>-680 && z<740;
    // The skyline has a separate, low-detail copy of the same towers.
    // Replace only the affected city's batch and only on a real state change.
    if(state.siteDamage!==lastSites||state.siteDamage?.revision!==damageRevision){
      lastSites=state.siteDamage;
      damageRevision=lastSites?.revision;
      const ids=Object.keys(lastSites?.closed??{}).filter(k=>k.startsWith('b:'));
      const west=ids.filter(k=>!k.startsWith('b:licht:')).join('/'),east=ids.filter(k=>k.startsWith('b:licht:')).join('/');
      if(cityKey!==west){distantCity?.destroy();distantCity=null;cityKey=west;}
      if(lichtKey!==east){distantLicht?.destroy();distantLicht=null;lichtKey=east;}
    }
    if (nearCity && !distantCity) {
      distantCity = makeDistantCity(state.siteDamage?.closed).renderTiles(pc, app, outdoors, 'Distant city', material, 240);
    }
    if (distantCity) distantCity.enabled=nearCity;
    const nearLicht=x< -216 && z> -760;
    if(nearLicht&&!distantLicht){
      distantLicht=makeLichtDistance(false,state.siteDamage?.closed).renderTiles(pc,app,outdoors,'Lichtbrück skyline',material,240);
      // The mountain panorama is usually visible as a whole from higher
      // ground. Keep one draw for it and cull the city tiles independently.
      const alps=new Geometry();
      distantAlps(alps);
      alps.render(pc,app,distantLicht,'Alps panorama',material);
    }
    if(distantLicht)distantLicht.enabled=nearLicht;
    const high=nearLicht&&height>215&&z>410;
    if(high&&!highCoast)highCoast=makeHighCoast().render(pc,app,outdoors,'High coast',material);
    if(highCoast)highCoast.enabled=high;
    blocks.update(x, z, radius,state);
    worksite.update(state);
    crossings.update(state,first);
    updateOuter(state,first,position);
    updateIsland(state,radius+(state.crossing?.mode==='flight'?94:0),quality>1&&!compactReflections);
    updateSummit(state);
    fins(state,quality>1&&!compactReflections);
    underwater(state);
    metroSigns(state);
    spanRoad.enabled=spanLights.enabled=x<65&&x>-890&&Math.abs(z)<460;
    ripples.enabled = !diving && (x < COAST + 48 || x > 480 || z < -420 || z > 480);
    if (ripples.enabled) ripples.setPosition(Math.round(x / 70) * 70 + Math.sin(time * 0.84) * 0.38,
      -0.861, Math.round(z / 70) * 70 + Math.cos(time * 0.62) * 0.27);
    const stroke=state.swimming&&!diving&&Math.abs(state.speed)>.6;
    wake.enabled = stroke || offshore && !state.seaJump && under<.18 && Math.abs(state.speed) > 1;
    if (wake.enabled) {
      wake.setPosition(x, x < COAST || x > 480 || z < -420 || z > 480 ? -.78 : .16, z);
      wake.setEulerAngles(0, state.heading * DEG + (state.speed < 0 ? 180 : 0), 0);
      if(stroke)wake.setLocalScale(.208+.023*Math.cos(time*5),1,.137+.019*Math.sin(time*5));
      else wake.setLocalScale((state.rideType==='jetski'?.64:1) + 0.024 * Math.sin(time * 11), 1, Math.min(1.35, Math.abs(state.speed) / 12));
    }
    updateFire(state);
    cash.forEach((entity, index) => {
      const spot = cashSpots[index] ?? state.cashDrops?.[index-cashSpots.length];
      if(!spot || spot.until<=time){ entity.enabled=false;return; }
      const { id, x: spotX, z: spotZ } = spot;
      entity.enabled = !insert && !state.collectedCash.includes(id) && Math.hypot(x - spotX, z - spotZ) < 45;
      if (!entity.enabled) return;
      entity.setPosition(spotX, terrainHeight(spotX,spotZ)+Math.sin(time * 3) * 0.075, spotZ);
      entity.setEulerAngles(pixel ? -22 : 0, bearing * DEG + 180, 0);
    });

    const range = active ? Math.hypot(active.x - x, active.z - z) : Infinity;
    const forward=camera.forward, slope=Math.tan(camera.camera.fov*Math.PI/360);
    updateTarget(state, objective, active, insert || active?.journey || state.scoped || state.crossing || state.swing?.course || state.downhill ? Infinity : range, pixel, position,forward,slope);
    for (const { place, ground, icon, level } of markers) {
      const distanceTo = Math.hypot(place.x - x, place.z - z);
      const primary = place.id === objective?.id;
      if (insert || state.scoped || place.id === active?.id ||
          (routeGround.enabled && Math.abs(place.x-active.x)<1.9 && Math.abs(place.z-active.z)<1.9)) { ground.enabled = icon.enabled = false; continue; }
      if ((place.hiddenUnlessObjective && !primary) ||
          (place.kind==='operation'&&(state.rating!=='brutal'||state.film.scene!=='free'||state.stars))) {
        ground.enabled = icon.enabled = false;
        continue;
      }
      ground.enabled = distanceTo < 86;
      icon.enabled = distanceTo > 2.4 && distanceTo < (primary ? 118 : 61);
      if (!icon.enabled) continue;
      const nominal = (primary ? 1.25 : 0.9) * Math.max(0.43, Math.min(2.2, distanceTo / 17));
      const sy=level+1.88+nominal+Math.sin(time*2.5)*.15;
      const depth=(place.x-position.x)*forward.x+(sy-position.y)*forward.y+(place.z-position.z)*forward.z;
      const size=markerScale(nominal,depth,slope,primary);
      if(!size){icon.enabled=false;continue;}
      icon.setPosition(place.x,sy,place.z);
      icon.setLocalScale(size, size, size);
      icon.setEulerAngles(pixel ? -32 : 0, bearing * DEG + 180, 0);
    }
  }
  return {
    update, setStyle, setCameraMode, camera, people: life.people,
    prepareLanding(state) {
      if(state.interior)return false;
      blocks.update(state.x,state.z,renderDistance(quality,viewDistance),state,true);
      return blocks.pending>0;
    },
    prepareReturn:(id,s)=>returns.prepare(id,s,app.graphicsDevice.width/app.graphicsDevice.height),
    setVisible(value) { root.enabled=!!value; },
    pauseScreen(){ cinema?.pause(); },
    fittingRoom(frame,shop,outfit,still){
      return fittingStage({pc,app,world:this,Geometry,material:background},frame,shop,outfit,still);
    },
    pressRoom(outfit,home){
      return pressStage({pc,app,world:this,Geometry,material:background},outfit,home);
    },
    stageDuel(site,opponent) {
      const restore=life.standAside(site,opponent);
      const hidden=[camera,routeIcon,routeGround,markerBelow,seaIcon,...cash];
      for(const {ground,icon} of markers)hidden.push(ground,icon);
      const active=hidden.filter(entity=>entity.enabled);
      for(const entity of active)entity.enabled=false;
      return ()=>{
        for(const entity of active)entity.enabled=true;
        restore();
      };
    },
    get ambient() { return life.traffic; },
    reset(nextState) {
      returns.reset();
      life.reset();
      atmosphere.reset();
      // The title may have already uploaded this exact layout. A layout
      // from another slot can have the same address and revision number.
      if (!nextState || roomFor(nextState) !== renderedRoom) renderRoom(null);
      arm = Infinity;
      lensZoom=0;
    },
    projectActor(actor) {
      targetPoint.set(actor.x, (actor.y || 0) + (actor.pose === 'sit' ? 0.78 : 1.15), actor.z);
      return camera.camera.worldToScreen(targetPoint, screenPoint, 1, 1);
    },
    projectSpot(actor, lift = 0) {
      targetPoint.set(actor.x, (actor.y || 0) + lift, actor.z);
      return camera.camera.worldToScreen(targetPoint, screenPoint, 1, 1);
    },
    airSight(s) {
      if(!s.police?.air||s.interior||s.inCar||s.film.scene!=='free'||s.rating!=='brutal')return;
      return overheadPitch(s,worldHeight(s),camera.getPosition(),camera.forward);
    },
    groundPoint(u,v) {
      if (!lastState) return null;
      const eye=camera.getPosition(), forward=camera.forward, right=camera.right, up=camera.up;
      const half=Math.tan(camera.camera.fov*Math.PI/360), ratio=app.graphicsDevice.width/app.graphicsDevice.height;
      const a=(2*u-1)*half*ratio,b=(1-2*v)*half;
      const dy=forward.y+right.y*a+up.y*b;
      if (dy>-.04) return null;
      const t=(worldHeight(lastState)-eye.y)/dy;
      const x=eye.x+(forward.x+right.x*a+up.x*b)*t;
      const z=eye.z+(forward.z+right.z*a+up.z*b)*t;
      return t>0 && Math.hypot(x-lastState.x,z-lastState.z)<25 ? {x,z} : null;
    },
    setView(yaw, pitch, scale, heldBearing) {
      stickBearing = heldBearing;
      eyePitch=sightPitch(pitch);
      orbit = yaw; elevation = clamp(pitch, -0.95, 1.3); zoom = clamp(scale, 0.64, 1.75);
    },
    setQuality(value,rayLight=false,compact=false,distance=0,surfaceRays=false) {
      quality=value;
      streets.setQuality(value,compact);
      if(distance!==viewDistance)lightKey='';
      viewDistance=distance;
      streetDelay = 0;
      blocks.setOptions(rayLight,compact);
      compactReflections=compact;
      if(surfaceRays&&rayLight==='deep'&&!app.graphicsDevice.isWebGPU){
        reflections??=createSurfaceRays(pc,app,outdoors,buildingPaint);
      }else if(reflections){
        reflections.destroy();
        reflections=null;
      }
    },
    setWaypoint(value) { waypoint = value; },
    get pending() {
      // A staged street must not show a loading indicator indoors.
      return outdoors.enabled ? blocks.pending : 0;
    },
    get style() { return style; },
    get cameraBearing() { return bearing; },
    get insertActive() { return insertActive; },
    get chunks() { return blocks.size; },
    get assetStatus() { return life.assetStatus; },
    destroy() {
      blocks.destroy();
      cinema?.dispose();
      worksite.destroy();
      crossings.destroy();
      atmosphere.destroy();
      reflections?.destroy();
      life.destroy();
      root.destroy();
      streets.destroy();
      material.destroy();
      background.destroy();
      lights.destroy();
      skyLights.destroy();
    }
  };
}
