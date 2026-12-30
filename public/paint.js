// Everything is painted with strokes that belong to the thing they paint.
import * as THREE from 'three'
import { area } from './areas.js'
import { BONES } from './body.js'
import { AIR, BEAMS, CAST, caster, HAZE_OF, RELIEF, RELIEF_IN } from './daylight.js'
import { BODY, CLOTH } from './cloth.js'
import { CELL, S, HALF, rnd } from './world.js'
import { REACH } from './lines.js'
import { FACADE, FACADE_IN } from './facade.js'
import { DYES } from './loadout.js'
import { TILE } from './maps.js'
import { power } from './night.js'
import { hypot } from './sums.js'
import { blocks, firm, MOST, PLOT, shape, SHAPES } from './blocks.js'
const V3 = (...a) => new THREE.Vector3(...a),
  hex = (h) => {
    const c = parseInt(h, 16)
    return V3((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
  }
export const LOOKS = [
  {
    lit: 'fff0dd',
    warm: 'ffbd98',
    shade: '8f8bdc',
    deep: '6660bd',
    top: '33309a',
    mid: '9a5fae',
    low: 'f6a468',
    haze: 'c79cc4',
    sun: 'fff1cf',
    cloudA: 'f58f6c',
    cloudB: '7a4fa6',
    rockA: 'a9788c',
    rockB: '4a3f78',
    treeA: '5f7f86',
    treeB: '27305f',
    stars: 0.35,
  },
  {
    lit: 'fff7ea',
    warm: 'ffdfbe',
    shade: 'a9b4f0',
    deep: '6c84de',
    top: '2f74cf',
    mid: '64a5ea',
    low: 'cfe4f8',
    haze: 'b9cbf2',
    sun: 'fffbe6',
    cloudA: 'fffaf0',
    cloudB: 'aebdf0',
    rockA: 'aa9eb8',
    rockB: '5d62a4',
    treeA: '5f9080',
    treeB: '1f4358',
    stars: 0,
  },
  {
    lit: 'aab4ee',
    warm: '9c9fe6',
    shade: '4a4c9c',
    deep: '35377f',
    top: '11143f',
    mid: '2b2c78',
    low: '6d5fae',
    haze: '5553a0',
    sun: 'f3eeda',
    cloudA: '7f78c8',
    cloudB: '34337c',
    rockA: '5f5c98',
    rockB: '23234f',
    treeA: '3d5488',
    treeB: '141a45',
    stars: 1,
  },
]
// A place that is bigger than the ground kept ready has its ground in fields that wrap round, and a coarse map beyond them.
const AREA = area()
export const WRAPS = !!AREA.data
const SEEN = !!AREA.seen, // whether satellites have seen what is rock
  FLUTED = AREA.fluted,
  EDGE = HALF - 64,
  GAP = 64, // dots between the two maps of the rock
  f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`),
  // Where a place lies in the fields, counted in heights.
  GRID = WRAPS ? (p) => `(${p}*${1 / CELL}+vec2(${-AREA.west / CELL}.,${-AREA.north / CELL}.))` : (p) => `(${p}+${HALF}.)`,
  UV = WRAPS ? (p) => `((${GRID(p)}+.5)/${S}.)` : (p) => `((${p}+${HALF}.5)/${S}.)`,
  LESS = CELL > 1 ? `-${f1(Math.log2(CELL))}` : '', // the sharper copy of a picture to use where its dots are bigger
  HAZE = SEEN ? 24000 : WRAPS ? 8500 : 1500 // metres. The air is thin and clear on the highest mountains. The real mountains are far away, and have to be seen.
// How deep the ripples look that the wind makes in untouched snow. The real sun of noon shines straight across them, and they lie on
// every open slope there, so they are less deep, or the slopes would look striped. Below the tree line the woods and the houses keep the
// wind off, and it leaves hardly any: they were blue bands right across the meadows of the villages. `above` is how high the place is.
// The hills by the sea are low, and the wind has all of them.
const RIPPLES = WRAPS ? `mix(.12,.5,smoothstep(${AREA.sea ? '120.,380.' : '350.,750.'},above))` : '1.25'
export { HAZE, SEEN, UV }
const REACH_OF_HAZE = WRAPS ? 1900 : 1100 // metres. The sun lights up the haze as far as this.
const TREES = 1400 // metres. No tree is drawn beyond this where the ground wraps round.
const KEYS = Object.keys(LOOKS[0]).filter((k) => k !== 'stars')
// How rich the picture is. main.js sets it from what quality.js says, before the start or at any time after it.
export const RICH = { close: true, trees: 45, wood: 1, strokes: 200, many: 1, finest: 0, near: 1, far: Infinity, spare: false, fine: false, houses: 55, relief: 0, rays: 0, cast: 0, span: 150, flow: false, wilds: 0, deep: false, aniso: 2, ice: false, peak: 0 }
export function rich({ grain, close, trees, wood = 1, strokes, many = 1, finest = 0, near, far = Infinity, spare = false, fine = false, houses, relief = 0, rays = 0, cast = 0, span = 150, thick = 1, flow = false, wilds = 0, peak = 0, deep = false, aniso = 2, ice = false }) {
  U.grain.value = grain
  U.impasto.value = thick
  Object.assign(RICH, { close, trees, wood, strokes, many, finest, near, far, spare, fine, houses, relief, rays, cast, span, flow, wilds, deep, aniso, ice, peak })
  const now = defines()
  if (JSON.stringify(now) === JSON.stringify(chosen)) return
  chosen = now
  for (const m of all) {
    m.defines = { ...now }
    m.needsUpdate = true
  }
}
// What the shaders are told about the choice. They are made anew when that changes, so that whatever is left out costs nothing.
const all = new Set(),
  defines = () => ({
    ...(RICH.relief && { RELIEF: RICH.relief }),
    ...((RICH.rays || RICH.cast) && { AIRY: 1 }),
    ...(RICH.rays && { RAYS: 1 }),
    ...(RICH.cast && { CAST: 1 }),
    ...(RICH.deep && { DEEP: 1 }),
    ...(RICH.ice && { ICE: 1 }), // see ice.js
    ...(RICH.close && { TWO: 1 }), // two lots of strokes on the snow, see fresco.js
  })
let chosen = {}
export const U = {
  hT: { value: null },
  tall: { value: null },
  bT: { value: null },
  nT: { value: null },
  lane: { value: null },
  mT: { value: null },
  mAt: { value: new THREE.Vector2() },
  rocks: { value: null }, // where rock is bare: the map, and below it the land round it
  rockIn: { value: new THREE.Vector4() }, // how wide and high the two are
  rockAt0: { value: new THREE.Vector4() },
  rockAt1: { value: new THREE.Vector4() },
  brush: { value: null },
  res: { value: new THREE.Vector2() },
  inv: { value: new THREE.Matrix4() }, // from a spot of the picture to a place in the world
  foc: { value: 1 },
  grain: { value: 1 },
  sun: { value: V3(0, 1, 0) },
  stars: { value: 0 },
  t: { value: 0 },
  zoom: { value: 1 }, // less than 1 while a camera looks through a long lens, so that the strokes do not grow with the picture. It counts down to a half.
  me: { value: V3() },
  who: { value: new THREE.Vector4() }, // the middle of whoever the camera looks at, and whether trees in front of them give way
  glow: { value: 1 },
  disc: { value: 1 },
  lamps: { value: null }, // where the floodlights shine, seen from above, see `floodlit`
  lampsAt: { value: new THREE.Vector4() },
  power: { value: 0 },
  shades: { value: null },
  shMix: { value: 0 },
  air: { value: null }, // how high up the shadows reach, see daylight.js
  beams: { value: null }, // how much sun is in the haze, for this picture
  beamsM: { value: new THREE.Matrix4() },
  beamsI: { value: new THREE.Matrix4() },
  castT: { value: null }, // and the trees and houses near by, as the sun sees them
  castM: { value: new THREE.Matrix4() },
  castOn: { value: 0 },
  castWide: { value: 150 }, // metres along each side of the ground that this covers
  impasto: { value: 1 }, // how thick the paint is
  misty: { value: 1 }, // and how much haze there is for the sun to shine on
  trk: { value: null },
  trkH: { value: 8 },
  trkF: { value: 1 },
  // The tracks of the day round you, in three pictures from wear.js: how bright they are, and how much of the snow they cover. Then where the middle of
  // each picture is, and one part of its width.
  ...Object.fromEntries([0, 1, 2].flatMap((n) => [['worn' + n, { value: null }], ['wornAt' + n, { value: new THREE.Vector4() }]])),
  wornF: { value: 0 },
  freeze: { value: 0.5 }, // see conditions.js
  thaw: { value: 1.35 },
  combed: { value: 1 }, // less than 1 while new snow lies on the ridges of the groomer
  fH2: { value: null },
  crag: { value: new THREE.Vector4() }, // the middle of its square, half its width, and whether it is drawn, see fresco.js
  fAt2: { value: new THREE.Vector4() },
  ...Object.fromEntries(
    [0, 1].flatMap((n) => [
      ['fH' + n, { value: null }],
      ['fN' + n, { value: null }],
      ['fAt' + n, { value: new THREE.Vector4() }],
    ]),
  ),
  fS: { value: null },
  corner: { value: null },
  square: { value: new THREE.Vector2() }, // the first height of the ground that is kept ready
}
for (const k of KEYS) U['c_' + k] = { value: hex(LOOKS[0][k]) }
// The light through the day. Each hour names the look it has, and the hours between are blended.
const DAWN = {
  ...LOOKS[0],
  lit: 'ffe8e2',
  warm: 'ffb7a6',
  shade: '8f9ce0',
  deep: '6672bd',
  top: '3f5cb4',
  mid: 'a58acb',
  low: 'ffc3a2',
  haze: 'c4add6',
  cloudA: 'ffb09a',
  cloudB: '8d7cc4',
  stars: 0.1,
}
const HOURS = [
  [0, LOOKS[2]],
  [6.3, LOOKS[2]],
  [7.4, DAWN],
  [8.1, DAWN],
  [9.8, LOOKS[1]],
  [14.4, LOOKS[1]],
  [16.1, LOOKS[0]],
  [17.3, LOOKS[0]],
  [18.6, LOOKS[2]],
  [24, LOOKS[2]],
]
const sm = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
export function light(hour) {
  const i = Math.max(
      1,
      HOURS.findIndex((h) => h[0] >= hour),
    ),
    [a, A] = HOURS[i - 1],
    [b, B] = HOURS[i],
    f = sm(a, b, hour)
  for (const k of KEYS) U['c_' + k].value.copy(hex(A[k])).lerp(hex(B[k]), f)
  // Tracks build up through the day, and fresh snow covers them before the morning.
  U.trkH.value = hour < 6.5 ? hour + 24 : hour
  U.trkF.value = 1 - sm(25, 29.5, U.trkH.value)
  U.stars.value = A.stars + (B.stars - A.stars) * f
  // The sun crosses from one side of the valley to the other, and at night the moon stands over it.
  const day = (hour - 6.7) / 11,
    high = Math.sin(Math.PI * day),
    up = high * (0.36 + 0.27 * high), // low for most of the morning and the afternoon, so that shadows are long
    moon = hour > 18 || hour < 6.4
  const e = moon ? 0.42 : up,
    // The real sun of late winter comes up in the east-south-east, stands in the south at half past twelve, and goes down in the
    // west-south-west.
    z = moon ? -0.45 : WRAPS ? 1.25 - 2.37 * day : 1.75 - 2.75 * day
  U.sun.value.set(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e))
  U.glow.value = moon
    ? Math.max(sm(18, 18.7, hour), 1 - sm(5.8, 6.4, hour)) * (hour > 18 || hour < 6.4 ? 1 : 0)
    : sm(-0.03, 0.09, up)
  U.disc.value = moon ? U.glow.value : 1
  U.power.value = U.lamps.value ? power(hour) : 0
}

const W = WRAPS ? `&${S - 1}` : ''
// The coarse maps of the valley and of the land round it, and how much of the near ground there is at a place. Where there is
// neither a piece of ground nor a tree, forest is painted on.
const coarse = (
  n,
) => `float far${n}(vec2 p){vec2 m=vec2(textureSize(fH${n},0)),q=clamp((p-fAt${n}.xy)*fAt${n}.z,vec2(0.),m-1.01);ivec2 i=ivec2(q);vec2 f=fract(q);return mix(mix(texelFetch(fH${n},i,0).r,texelFetch(fH${n},i+ivec2(1,0),0).r,f.x),mix(texelFetch(fH${n},i+ivec2(0,1),0).r,texelFetch(fH${n},i+ivec2(1,1),0).r,f.x),f.y);}
vec2 st${n}(vec2 p){return ((p-fAt${n}.xy)*fAt${n}.z+.5)/vec2(textureSize(fH${n},0));}
`
// The finer map of a famous mountain, see tools/fine.js. It is there for whatever is far away, and comes a little later than the rest, so that the
// last number of `fAt2` is 0 until then. A shader may only look at sixteen pictures, so its slopes come from its heights.
const FINE = AREA.fine
  ? `uniform highp sampler2D fH2;uniform vec4 fAt2;${coarse(2)}float finer(vec2 p){if(fAt2.w<=0.)return 0.;vec2 a=p-fAt2.xy,b=fAt2.xy+(vec2(textureSize(fH2,0))-1.)/fAt2.z-p;return clamp(min(min(a.x,a.y),min(b.x,b.y))/200.,0.,1.)*fAt2.w;}
// How much rock satellites see there, how warm its colour is and how light, each from 0 to 1.
vec3 parts(ivec2 i){float k=texelFetch(fH2,i,0).g;return vec3(mod(k,16.),mod(floor(k/16.),16.),floor(k/256.))/15.;}
vec3 tinted(vec2 p){vec2 m=vec2(textureSize(fH2,0)),q=clamp((p-fAt2.xy)*fAt2.z,vec2(0.),m-1.01);ivec2 i=ivec2(q);vec2 f=fract(q);return mix(mix(parts(i),parts(i+ivec2(1,0)),f.x),mix(parts(i+ivec2(0,1)),parts(i+ivec2(1,1)),f.x),f.y);}
`
  : ''
const DISTANT = `uniform highp sampler2D fH0,fH1;uniform sampler2D fN0,fN1,corner;uniform mediump sampler2DArray fS;uniform vec4 fAt0,fAt1;vec4 away=vec4(0.);
uniform vec2 square;float nearby(vec2 p){vec2 k=(p-vec2(${AREA.west}.,${AREA.north}.)-square*${CELL}.)/${256 * CELL}.;if(min(k.x,k.y)<0.||max(k.x,k.y)>${S / 256}.)return 0.;return textureLod(corner,((p-vec2(${AREA.west}.,${AREA.north}.))/${256 * CELL}.+.5)/${S / 256}.,0.).r;}
${coarse(0)}${coarse(1)}float valley(vec2 p){vec2 a=p-fAt0.xy,b=fAt0.xy+(vec2(textureSize(fH0,0))-1.)/fAt0.z-p;return clamp(min(min(a.x,a.y),min(b.x,b.y))/400.,0.,1.);}
float farhgt(vec2 p){float k=valley(p);if(k>=1.)return far0(p);return k<=0.?far1(p):mix(far1(p),far0(p),k);}
${FINE}float awayhgt(vec2 p){${FINE && 'float k=finer(p);if(k>=1.)return far2(p);if(k>0.)return mix(farhgt(p),far2(p),k);'}return farhgt(p);}
vec4 farslope(vec2 p,float l){float k=valley(p);vec4 a=k>0.?vec4(textureLod(fN0,st0(p),max(0.,l-4.)).xyz,textureLod(fS,vec3(st0(p),0.),0.).r):vec4(0.),b=k<1.?vec4(textureLod(fN1,st1(p),max(0.,l-6.)).xyz,textureLod(fS,vec3(st1(p),1.),0.).r):vec4(0.);b=mix(b,a,k);b.xy=(b.xy*255.-128.)/127.;${FINE && 'k=finer(p)*smoothstep(5.,3.8,l);if(k>0.){float e=max(1./fAt2.z,exp2(l));vec2 d=vec2(far2(p-vec2(e,0.))-far2(p+vec2(e,0.)),far2(p-vec2(0.,e))-far2(p+vec2(0.,e)))/(2.*e);b.xy=mix(b.xy,d/sqrt(1.+dot(d,d)),k);}'}return b;}
`
// The snow of a road is trodden and a little dirty, with two ruts along the middle and a bright bank on either side.
const ROADS = `float road=smoothstep(.15,.75,k.a);if(road>0.){float gone=length(p-cameraPosition.xz),rut=(abs(textureLod(lane,st,0.).r)-.78)*3.4,bank=road*(1.-road)*4.;
  float seen=smoothstep(40.,160.,gone);c=mix(c,mix(c*mix(vec3(.68,.77,.93),vec3(.5,.6,.83),seen),c_shade,.18+.12*seen),road*(.72+.28*nz.w));c=mix(c,dot(c,vec3(.3,.55,.15))*vec3(.96,.965,1.03),.45*road);c=mix(c,mix(c_deep,c_shade,.55+.3*l),road*.5*exp(-rut*rut)*smoothstep(110.,40.,gone));c=mix(c,c*vec3(.86,.77,.7),road*.5*smoothstep(.56,.7,nz.z+touch*.2));c=mix(c,c_lit,.4*bank*l);}icy=smoothstep(.3,.7,k.b+.5-freeze+(wide.w-.5)*.2+touch*.2)*smoothstep(.03,.15,k.b);float gap=smoothstep(.3,.5,k.b)*smoothstep(.5,.95,off);if(gap>0.){icy*=1.-gap;float low=clamp(k.b*2.-1.,0.,1.);gap*=max(smoothstep(.02,.2,low),smoothstep(.05,.2,1.-sqrt(max(.02,1.-dot(g.xy,g.xy)))));vec3 blue=mix(mix(c_lit,c_top,.35)*vec3(.62,.93,1.02),mix(c_deep,c_top,.3)*vec3(.35,.8,1.1),smoothstep(0.,1.,low+(nz.z-.5)*.35))*(.72+.35*l+.25*touch);c=mix(c,blue,gap);k.b=0.;}`
// Slush: snow that is half water. It is grey and has no sparkle, and the water stands in its hollows and shows a little of the sky. `map` is
// where it freezes.
const SLUSH = (map) => `float mush=thaw<1.3?smoothstep(.3,.7,${map}+.5-thaw+(wide.w-.5)*.2+touch*.2)*smoothstep(.03,.15,${map}):0.;if(mush>0.){vec4 lump=textureLod(nT,p/23.,${WRAPS ? 'max(0.,faint+2.4)' : '0.'});float pool=smoothstep(.5,.68,lump.z+touch*.25);
  vec3 m=mix(c,vec3(dot(c,vec3(.3,.55,.15))),.6)*vec3(.7,.735,.775);m=mix(m,mix(c_shade,c_mid,.4)*vec3(.72,.78,.78),.62*pool);m=mix(m,c_lit,.16*l*smoothstep(.6,.75,lump.w+touch*.3));c=mix(c,m,.9*mush);}`
// The water of a stream, which chunks.js marks in the picture of the runs. It hangs as ice where the ground is a wall. The thin ones are
// left out far away, where they would flicker.
const STREAMS = `float wet=textureLod(lane,st,0.).r*.01;if(wet>.2){wet=smoothstep(.3,.5,wet+(nz.w-.5)*.12)*max(smoothstep(.8,.95,wet),smoothstep(1800.,700.,length(p-cameraPosition.xz)))*nearby(p);
  vec3 flow=mix(mix(c_deep,c_treeB,.45)*.8,c_mid,.2+.3*nz.z);flow=mix(flow,c_lit,.55*smoothstep(.6,.72,nz.w+touch*.25)*g.z);vec3 ice=mix(mix(c_shade,c_top,.35),c_lit,.25+.6*smoothstep(.35,.65,nz.x+touch*.3));
  c=mix(c,mix(flow,ice,wall(g.xy)),wet);}`
const FORESTS = `float wood=smoothstep(.25,.6,away.z+(nz.z-.5)*.7+touch*.25)*smoothstep(${TREES - 500}.,${TREES - 50}.,length(p-cameraPosition.xz));if(wood>0.)c=mix(c,mix(mix(c_treeB,c_treeA,.15+.5*l+.5*(nz.w-.5)),c,.12+.25*smoothstep(.5,.8,nz.w+touch*.4)),wood);`
// Rock that stands nearly upright. The pattern of the slopes is drawn as if from above, and would lie on a wall in level bands. A
// wall has a pattern of its own, which hangs down it, with snow only in a few of its gullies. Its strokes hang from where
// they start, and are as long as the drop between two of them, so that they cover it and do not stick out over its top.
const WALLS = `float wall(vec2 g){return smoothstep(.3,.55,1.-sqrt(max(.02,1.-dot(g,g))));}
vec4 hanging(vec2 p,vec2 g){vec2 a=abs(g)/max(.01,abs(g.x)+abs(g.y));float y=hgt(p)*.13,l=max(1.,faint+2.6);return textureLod(nT,vec2(p.y+31.,y)/90.,l)*a.x+textureLod(nT,vec2(p.x,y)/90.,l)*a.y;}
`
// The floodlights of the runs that are open in the evening. Whatever has its colour already is lit up here, on its way into the haze: snow
// gets a warm light of its own, which keeps its strokes and its shadows, and everything else only gets brighter. From far away the light is
// stronger and more golden, so that a run which is only a few metres wide is still a ribbon across the valley.
// There are no floodlights on the highest mountains, and their rock needs the room.
const FLOOD = `float lamplight(vec2 p){${SEEN ? 'return 0.;' : 'if(power<=0.)return 0.;vec2 q=(p-lampsAt.xy)*lampsAt.zw;if(min(q.x,q.y)<0.||max(q.x,q.y)>1.)return 0.;return textureLod(lamps,q,0.).r*power;'}}
vec3 flooded(vec3 c,vec2 p){float f=lamplight(p);if(f<=0.)return c;if(snowy<.5)return c*mix(vec3(1.),vec3(1.9,1.75,1.15),f);
 float v=dot(c,vec3(.35,.5,.15))/dot(c_lit,vec3(.35,.5,.15)),far=smoothstep(300.,1300.,distance(p,cameraPosition.xz));return mix(c,mix(vec3(.6,.5,.61),mix(vec3(1.,.95,.83),vec3(1.,.87,.58),far),smoothstep(.15,.85,v*.75+.4*f+.3*far)),min(1.,f*(1.+far)));}
`
// Where the land ends in the sea: long swells in the blue of the sky, with the light of the sun on them, and a line of white where they
// break. It is painted with the ground, so it stands as still as the rest of the picture.
const SEA = AREA.sea
  ? `float salt=smoothstep(-.25,-1.6,above);if(salt>0.){float l=max(0.,faint+1.5);vec4 a=textureLod(nT,vec2(p.x*.9+p.y*.35,p.y*.28-p.x*.12)/90.,l),b=textureLod(nT,vec2(p.y,p.x)/520.,max(0.,faint-1.)),f=textureLod(nT,vec2(p.x*2.1,p.y*.7)/90.,l);
  float swell=(a.x-.5)*.9+(b.z-.5)*.8+touch*.3,out_=smoothstep(200.,5200.,p.x-me.x);vec3 water=mix(mix(c_deep,c_top,.55)*.8,mix(c_top,c_mid,.5),clamp(.34+swell*1.1,0.,1.));water=mix(water,c_haze,.25*out_);
  water=mix(water,mix(c_lit,c_sun,.4),glow*.55*smoothstep(.62,.8,f.x+(b.w-.5)*.35+.18*dot(normalize(sun.xz),normalize(p-me.xz+.01))));
  float surf=(1.-smoothstep(.35,1.,salt))*smoothstep(.38,.56,f.z+touch*.2);c=mix(c,mix(water,c_lit*mix(.75,1.,g.z),max(surf,.7*smoothstep(.7,.78,f.w)*smoothstep(1.,.96,salt))),smoothstep(0.,.35,salt));}`
  : ''
export const COMMON = `precision highp float;precision highp int;
uniform highp sampler2D hT;uniform highp sampler2D lane;uniform sampler2D bT,trk,nT;uniform mediump sampler2DArray shades;uniform float trkH,trkF,freeze,thaw,shMix,glow,disc;uniform vec2 res;uniform float foc,grain,zoom,stars,t;uniform vec3 sun,me;
${SEEN ? '' : 'uniform sampler2D lamps;'}uniform vec4 lampsAt;uniform float power;
${KEYS.map((k) => `uniform vec3 c_${k};`).join('')}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 h4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
${WRAPS ? DISTANT : ''}float hgt(vec2 p){${WRAPS ? `float near=nearby(p),away=near<1.?awayhgt(p):0.;if(near<=0.)return away;vec2 q=${GRID('p')};ivec2 i=ivec2(floor(q));` : `vec2 q=clamp(p+${HALF}.,0.,${S - 2}.99);ivec2 i=ivec2(q);`}vec2 f=fract(q);float h=mix(mix(texelFetch(hT,i${W},0).r,texelFetch(hT,(i+ivec2(1,0))${W},0).r,f.x),mix(texelFetch(hT,(i+ivec2(0,1))${W},0).r,texelFetch(hT,(i+ivec2(1,1))${W},0).r,f.x),f.y);${WRAPS ? 'return mix(away,h,near);' : `return h-.3*length(max(abs(p)-${HALF - 4}.,0.));`}}
${AIR({
  uv: UV,
  inside: WRAPS ? (p) => `all(lessThan(abs((${p}-vec2(${AREA.west}.,${AREA.north}.))/${CELL}.-square-${S / 2}.),vec2(${S / 2 - 3}.)))` : (p) => `(max(abs(${p}.x),abs(${p}.y))<${HALF - 3}.)`,
  reach: REACH_OF_HAZE,
  thick: WRAPS ? 3200 : 1500,
})}${CAST}float dip,touch=0.,icy=0.;${FINE && 'vec3 stain=vec3(.5);'}${WRAPS ? 'float faint=-9.,above=0.;' : ''}vec4 nz;
${WRAPS ? WALLS : ''}
// How much ice there is at a place, without the ragged edge that snow() gives it. Skis hardly leave a track there.
float iceAt(vec2 p){float k=textureLod(trk,${UV('p')},0.).${WRAPS ? 'b*nearby(p)' : 'a'};return smoothstep(.3,.7,k+.5-freeze)*smoothstep(.03,.15,k);}
vec3 up3(vec2 g){return vec3(g.x,sqrt(max(.02,1.-dot(g,g))),g.y);}
${WRAPS ? `vec4 laid(vec2 p,vec4 b,float s,float l){float k=nearby(p);if(k<1.||distance(p,cameraPosition.xz)>${TREES - 500}.)away=farslope(p,l);nz=textureLod(nT,p/${TILE}.,l+2.4);dip=(b.z-.5)*k;b.xy=mix(away.xy,(b.xy*255.-128.)/127.,k);s=shaped(p,mix(away.w,s,k));b.z=smoothstep(.3,.66,s+(nz.z-.5)*.4+touch*.3)*glow;b.w*=k;return b;}` : `vec4 laid(vec2 p,vec4 b,float s,float l){float o=smoothstep(${EDGE}.,${HALF - 9}.,max(abs(p.x),abs(p.y)));nz=textureLod(nT,p/${TILE}.,l+2.4);dip=(b.z-.5)*(1.-o);b.xy=(b.xy*255.-128.)/127.*(1.-o);s=shaped(p,s);b.z=mix(smoothstep(.3,.66,s+(nz.z-.5)*.4+touch*.3),1.,o)*glow;return b;}`}
vec4 ground(vec2 p,float l){vec2 st=${UV('p')};return laid(p,textureLod(bT,st,l${LESS}),mix(textureLod(shades,vec3(st,0.),l${LESS}).r,textureLod(shades,vec3(st,1.),l${LESS}).r,shMix),l);}
// How much of a slope is rock, from the way that it faces. stone.js does the same sum for whoever skis there, so change both.
// Then what the rock there looks like, and how much snow lies on it.
${
  SEEN
    ? `uniform sampler2D rocks;uniform vec4 rockAt0,rockAt1,rockIn;vec2 onRock(vec2 p,vec4 at,vec2 n){return clamp((p-at.xy)*at.z,vec2(0.),n-1.)+.5;}
float bare(vec2 p,vec2 g,float wide){vec2 a=p-rockAt0.xy,b=rockAt0.xy+(rockIn.xy-1.)/rockAt0.z-p,all=vec2(textureSize(rocks,0));float k=clamp(min(min(a.x,a.y),min(b.x,b.y))/400.,0.,1.),
 m=mix(k<1.?textureLod(rocks,(onRock(p,rockAt1,rockIn.zw)+vec2(0.,rockIn.y+${GAP}.))/all,clamp(faint-6.,0.,5.)).r:0.,k>0.?textureLod(rocks,onRock(p,rockAt0,rockIn.xy)/all,clamp(faint-3.,0.,5.)).r:0.,k);
 ${FINE && 'float q=(1.-nearby(p))*finer(p);m=mix(m,stain.x+.08,q);wide=mix(wide,.5,.7*q);'}return max(smoothstep(.4,.56,m+(wide-.5)*.12+(nz.w-.5)*.24${FINE && '*(1.-.7*q)'}),smoothstep(.47,.53,1.-sqrt(max(.02,1.-dot(g,g))))${FLUTED ? `*smoothstep(${FLUTED[2].toFixed(1)},${FLUTED[3].toFixed(1)},distance(p,vec2(${FLUTED[0].toFixed(1)},${FLUTED[1].toFixed(1)})))` : ''});}`
    : `float bare(vec2 p,vec2 g,float wide){return smoothstep(.26,.31,1.-sqrt(max(.02,1.-dot(g,g)))+(wide-.5)*.12+(nz.w-.5)*.09${FINE && '+(stain.x-.42)*.42*(1.-nearby(p))*finer(p)'});}`
}
vec4 face(vec2 p,vec2 g){${WRAPS ? 'float up=wall(g);' : ''}vec4 k=textureLod(nT,vec2(p.x+p.y*.4,hgt(p)*.7)/70.,${WRAPS ? 'max(1.,faint+2.4+3.*up)' : '1.'});${WRAPS ? 'if(up>0.)k=mix(k,hanging(p,g),up);k.z-=.13*up;' : ''}return k;}
float lying(vec4 k,float more){return smoothstep(.55,.6,k.z+more);}
float snowy=0.;vec3 snow(vec2 p,vec4 g){vec2 st=${UV('p')};float off=1.-g.w;vec2 big=${WRAPS ? 'farslope(p,6.).xy' : '(textureLod(bT,st,5.).xy*255.-128.)/127.'};vec4 wide=textureLod(nT,p/431.,${WRAPS ? 'max(0.,faint+.2)' : '0.'});
 float d=dot(up3(g.xy+(nz.xy-.5)*mix(.12,${RIPPLES},off)),sun),b=dot(up3(big),sun),x=min(b,.4+.1*b)+(d-b)*1.5+dip*1.3+(wide.z-.5)*.5+touch*.22;
 float l=smoothstep(.02,.36,x)*g.z;vec3 s=mix(c_deep,c_shade,smoothstep(-.42,.36,x-.26*(1.-g.z)));
#ifdef DEEP
 // Snow is not solid. Light that falls on it comes out again a little further on, so the shade next to it glows in a clear blue.
 s=mix(s,min(vec3(1.),c_shade*vec3(.95,1.16,1.08)+.03),glow*(.32+.55*g.z)*smoothstep(-.75,.2,x));
#endif
 vec3 c=mix(s,c_lit,l);
#ifdef DEEP
 c+=vec3(-.05,.035,.06)*l*(1.-l)*4.*glow;
#endif
 c=mix(c,c_warm,.5*l*(1.-l)*4.*.6+.2*l*smoothstep(.45,.7,wide.w));
 ${FINE && 'float known=finer(p);stain=known>0.?tinted(p):vec3(.5);'}float r=bare(p,g.xy,wide.w)*off;if(r>0.){vec4 k=face(p,g.xy);float q=dot(up3(g.xy*.8+(k.xy-.5)*3.2),sun)-b+touch*.3;vec3 rk=mix(c_rockB,mix(c_rockA,c_warm,.25),smoothstep(-.3,.05,q)*(.3+.7*g.z));${FINE && `rk*=mix(vec3(1.),exp((stain.z-.5)*1.1)*(1.+(stain.y-.5)*vec3(.4,.05,-.5))*mix(${SEEN ? '.55' : '.62'},1.,nearby(p)),known);`}c=mix(c,rk,r*(1.-.85*lying(k,touch*.1)));}
 ${WRAPS ? STREAMS + FORESTS : ''}vec4 k=textureLod(trk,st,0.);${WRAPS ? 'k.gba*=nearby(p);' : ''}${WRAPS ? ROADS : 'icy=smoothstep(.3,.7,k.a+.5-freeze+(wide.w-.5)*.2+touch*.2)*smoothstep(.03,.15,k.a);'}
 ${SLUSH(WRAPS ? 'k.b' : 'k.a')}if(icy>0.){vec3 v=normalize(vec3(p.x,hgt(p),p.y)-cameraPosition);
#ifdef ICE
 float shine=0.;
#else
 float shine=pow(max(0.,dot(reflect(v,up3(g.xy)),sun)),20.)*g.z;
#endif
 float streak=smoothstep(.48,.62,textureLod(nT,vec2(p.x*4.,p.y*.6)/70.,0.).w);
 // It is snow that has frozen hard: still white, but a colder white, and grey-blue in soft patches where the loose snow has been scraped off it.
 float bright=dot(c,vec3(.3,.55,.15)),worn=smoothstep(.36,.66,wide.x*.45+nz.y*.4+touch*.12+.1);vec3 ice=mix(c,bright*vec3(.98,1.,1.05),.25+.5*l);ice=mix(ice,ice*vec3(.79,.855,.925),worn*(1.-.55*streak));ice=mix(ice,c_lit,.5*shine+.12*streak*l);c=mix(c,ice,icy);}if(k.g>.6){float away=length(p-cameraPosition.xz),q=(k.r*255.-128.)/127.*${REACH.toFixed(1)},m=abs(abs(q)-.17),wd=.07+away*.0016;
  float on=smoothstep(0.,.12,trkH-8.-k.b*9.)*trkF*smoothstep(900.,350.,away)*smoothstep(.95,.6,${WRAPS ? 'abs(q)' : `(1.-k.g)*${REACH.toFixed(1)}`})*mix(1.,.55+.7*touch,smoothstep(.42,.6,textureLod(trk,st,2.5).g));c=mix(c,mix(c_deep,c_shade,.35*l),on*.8*(1.-smoothstep(wd,wd*1.5+.05,m)));c=mix(c,c_lit,on*l*.6*smoothstep(.34,.42,abs(q))*smoothstep(.62,.5,abs(q)));}
 ${SEA}vec2 e=p-me.xz;float hi=clamp(me.y,0.,9.),near=dot(e,e);if(near<20.)c=mix(c,c_deep,.5*exp(-near/(.3+hi*.12))*(1.-hi*.11));
 snowy=1.;return c;}
${FLOOD}vec3 fogc(vec3 c,vec3 p){c=flooded(c,p.xz);vec3 v=p-cameraPosition;float d=length(v);float a=max(0.,dot(v/d,sun));c=mix(c,mix(c_haze,c_low,.45*a*a*a),1.-exp(-pow(d/${HAZE}.,1.35)));
#ifdef RAYS
 c=shone(c,p,1.);
#endif
 return c;}
`
// A corner that is behind you stays where it is, so that the graphics card can cut the shape off there. All four corners of a brush
// stroke are given the same place, so a stroke that is behind you shrinks to nothing.
const PLACE = `vec4 place(vec3 w,vec2 o,float bias){vec4 v=viewMatrix*vec4(w,1.);vec4 c=projectionMatrix*v;float z=min(v.z+bias,-.31);if(v.z>-.35)return c;c.z=(projectionMatrix[2][2]*z+projectionMatrix[3][2])/(-z)*c.w;c.xy+=o/res*2.*c.w;return c;}
vec2 along(vec3 w,vec3 d){vec3 v=(viewMatrix*vec4(w,1.)).xyz,e=mat3(viewMatrix)*d;float z=max(-v.z,.5);return foc*(e.xy/z+v.xy*e.z/(z*z));}
`
export const BRUSHF = `uniform sampler2D brush;uniform vec3 c_lit,c_deep,c_shade;${RELIEF_IN}varying vec2 u;varying vec4 c;${RELIEF}void main(){vec4 o=laidOn(u,c.rgb);gl_FragColor=vec4(o.rgb,o.a*c.a);}`
// The same for what is only drawn close to you, long before the finer map begins, where there is no room for one more picture.
const PLAIN = FINE ? COMMON.replace(FINE, 'const vec4 fAt2=vec4(1.);float far2(vec2 p){return 0.;}float finer(vec2 p){return 0.;}vec3 tinted(vec2 p){return vec3(.5);}') : COMMON
const quadGeo = () => {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}
export const mat = (vs, fs, o = {}) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, ...(o.u || {}) },
    defines: { ...chosen },
    vertexShader: (o.near ? PLAIN : COMMON) + PLACE + vs,
    fragmentShader: fs,
    side: THREE.DoubleSide,
    ...(o.p || {}),
  })
  all.add(m)
  m.addEventListener('dispose', () => all.delete(m))
  return m
}
export const wet = { transparent: true, depthWrite: false }
// What is only put into the world while somebody skis may need a shader that nobody has needed yet, and making one can take longer than ten
// pictures. So it stays out of sight until the card has it ready, which it sees to in the meantime.
export function ripen(gl, scene, cam) {
  const keyOf = (m) => `${JSON.stringify(m.defines)}${m.vertexShader}${m.fragmentShader}`,
    known = new Set([...all].map(keyOf))
  scene.addEventListener('childadded', ({ child }) =>
    child.traverse((o) => {
      const m = o.material
      if (!all.has(m) || !m.visible) return
      const key = keyOf(m)
      if (known.has(key)) return
      m.visible = false
      const done = () => {
        m.visible = true
        known.add(key)
      }
      gl.compileAsync(o, cam, scene).then(done, done)
    }),
  )
}
const add = (scene, geo, m, order) => {
  const o = new THREE.Mesh(geo, m)
  o.frustumCulled = false
  o.renderOrder = order
  scene.add(o)
  return o
}

// Tells every shader where the floodlights shine. `map` comes from `glow` in night.js.
export function floodlit({ w, h, x, z, wide, deep, data }) {
  const t = picture(data, w, h, THREE.RedFormat)
  t.unpackAlignment = 1
  U.lamps.value = t
  U.lampsAt.value.set(x - wide / w / 2, z - deep / h / 2, 1 / wide, 1 / deep)
}
export function setTracks(data) {
  U.trk.value = handOver(picture(data, S, S))
  // The small copies tell where a place is crossed so often that the tracks run into each other.
  U.trk.value.minFilter = THREE.LinearMipmapLinearFilter
  U.trk.value.generateMipmaps = true
}
// Lets go of the numbers of a picture once they are on the graphics card.
const handOver = (t) => {
  t.onUpdate = () => {
    t.onUpdate = null
    t.source.data.data = null
  }
  return t
}
const picture = (data, w, h, format = THREE.RGBAFormat, type = THREE.UnsignedByteType) => {
  const t = new THREE.DataTexture(data, w, h, format, type)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
function narrow(world, pictures) {
  const h = new THREE.DataTexture(world.H, S, S, THREE.RedFormat, THREE.FloatType)
  h.needsUpdate = true
  U.hT.value = h
  const tall = new THREE.DataTexture(world.T, S, S, THREE.RedFormat, THREE.FloatType)
  tall.needsUpdate = true
  U.tall.value = handOver(tall)
  const b = new THREE.DataTexture(world.B, S, S)
  b.minFilter = THREE.LinearMipmapLinearFilter
  b.magFilter = THREE.LinearFilter
  b.generateMipmaps = true
  b.anisotropy = 8
  b.needsUpdate = true
  U.bT.value = handOver(b)
  U.lane.value = handOver(picture(pictures.lane, S, S, THREE.RedFormat, THREE.HalfFloatType))
}
// Other ground in the place of the old one, for the test slope. `world` has its H, T and B, and `lane` and `trodden` are the pictures of it.
export function reground(world, lane, trodden) {
  for (const k of ['hT', 'tall', 'bT', 'lane', 'trk']) U[k].value.dispose()
  narrow(world, { lane })
  setTracks(trodden)
}
// A field on the graphics card that starts out empty, and is filled in pieces. `sizes` is how many smaller copies it has room for.
const field = (format, type, sizes = 1) => {
  const t = new THREE.DataTexture(null, S, S, format, type)
  if (sizes > 1) t.mipmaps = Array.from({ length: sizes }, (_, k) => ({ data: null, width: S >> k, height: S >> k }))
  t.source.dataReady = false
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (type !== THREE.FloatType) {
    t.magFilter = THREE.LinearFilter
    t.minFilter = sizes > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
  }
  t.needsUpdate = true
  return t
}
let fields
function wide({ far, rock, corners }) {
  fields = {
    height: field(THREE.RedFormat, THREE.FloatType),
    tall: field(THREE.RedFormat, THREE.FloatType),
    lane: field(THREE.RedFormat, THREE.HalfFloatType),
    ground: field(THREE.RGBAFormat, THREE.UnsignedByteType, 7),
    track: field(THREE.RGBAFormat, THREE.UnsignedByteType, 4),
  }
  fields.ground.anisotropy = 8
  U.hT.value = fields.height
  U.tall.value = fields.tall
  U.bT.value = fields.ground
  U.lane.value = fields.lane
  U.trk.value = fields.track
  far.forEach(({ w, h, x, z, cell, H, slopes }, n) => {
    const heights = new THREE.DataTexture(H, w, h, THREE.RedFormat, THREE.FloatType)
    heights.needsUpdate = true
    U['fH' + n].value = heights
    U['fN' + n].value = picture(slopes, w, h)
    U['fN' + n].value.minFilter = THREE.LinearMipmapLinearFilter
    U['fN' + n].value.generateMipmaps = true
    U['fAt' + n].value.set(x, z, 1 / cell, 0)
  })
  if (rock) {
    // Both in one picture, because a shader may only look at sixteen. What lies between them is like the edge beside it, for the small copies.
    const [a, b] = rock,
      w = Math.max(a.w, b.w + GAP),
      h = a.h + GAP + b.h,
      all = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) {
      const m = y < a.h + GAP / 2 ? a : b,
        row = Math.max(0, Math.min(m.h - 1, m === a ? y : y - a.h - GAP)) * m.w
      all.set(m.H.subarray(row, row + m.w), y * w)
      all.fill(m.H[row + m.w - 1], y * w + m.w, (y + 1) * w)
    }
    const seen = (U.rocks.value = picture(all, w, h, THREE.RedFormat))
    seen.minFilter = THREE.LinearMipmapLinearFilter
    seen.generateMipmaps = true
    seen.unpackAlignment = 1
    U.rockIn.value.set(a.w, a.h, b.w, b.h)
    rock.forEach(({ x, z, cell }, n) => U['rockAt' + n].value.set(x, z, 1 / cell, 0))
  }
  if (AREA.fine) {
    U.fH2.value = new THREE.DataTexture(new Float32Array(2), 1, 1, THREE.RGFormat, THREE.FloatType)
    U.fH2.value.needsUpdate = true
  }
  U.corner.value = picture(corners, S / 256, S / 256, THREE.RedFormat)
  U.corner.value.wrapS = U.corner.value.wrapT = THREE.RepeatWrapping
}
// The finer map has come.
export function finer({ w, h, x, z, cell, T }) {
  U.fH2.value.dispose()
  const t = (U.fH2.value = new THREE.DataTexture(T, w, h, THREE.RGFormat, THREE.FloatType))
  t.needsUpdate = true
  U.fAt2.value.set(x, z, 1 / cell, 1)
}
// What the ground that follows you needs from here.
export const tiles = (gl, plant, fell) => {
  const c = gl.getContext(),
    kinds = {
      height: [c.RED, c.FLOAT],
      tall: [c.RED, c.FLOAT],
      lane: [c.RED, c.HALF_FLOAT],
      ground: [c.RGBA, c.UNSIGNED_BYTE],
      track: [c.RGBA, c.UNSIGNED_BYTE],
    }
  const begin = () => {
    for (const f of Object.values(fields)) gl.initTexture(f)
  }
  begin()
  return {
    begin,
    plant,
    fell,
    // Straight to the graphics card, because three.js would ask it questions first, and wait for the answers.
    upload(name, level, x, y, w, h, data, from) {
      gl.state.activeTexture(c.TEXTURE0)
      gl.state.bindTexture(c.TEXTURE_2D, gl.properties.get(fields[name]).__webglTexture)
      c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL, false)
      c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      c.pixelStorei(c.UNPACK_ALIGNMENT, 1)
      c.texSubImage2D(c.TEXTURE_2D, level, x, y, w, h, ...kinds[name], data, from)
    },
    corners: () => (U.corner.value.needsUpdate = true),
    shaded: () => shadows,
    expect: (more) => (shadows.wanted = more),
  }
}
export function setup(world, pictures) {
  if (WRAPS) wide(world)
  else narrow(world, pictures)
  U.nT.value = picture(pictures.drifts, 512, 512)
  U.nT.value.wrapS = U.nT.value.wrapT = THREE.RepeatWrapping
  U.nT.value.minFilter = THREE.LinearMipmapLinearFilter
  U.nT.value.generateMipmaps = true
  U.nT.value.anisotropy = 8
  if (SEEN) {
    const { d, w, h, low, top } = pictures.range
    U.mT.value = picture(d, w, h)
    U.mAt.value.set(low, top - low)
  } else U.mT.value = picture(pictures.range, 2048, 384)
  U.mT.value.wrapS = THREE.RepeatWrapping
  const br = new THREE.DataTexture(pictures.brush, 128, 48)
  br.minFilter = THREE.LinearMipmapLinearFilter
  br.magFilter = THREE.LinearFilter
  br.generateMipmaps = true
  br.needsUpdate = true
  U.brush.value = br
}
// The colour of the sky from the ground up, and in the last number the way that brush strokes run there.
// Its noise goes round the horizon and meets itself, so that there is no seam.
// There are painted mountains along it, but not by the sea.
const HEAVEN = `uniform sampler2D mT;uniform vec2 mAt;
float pv(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 x=vec4(i,i+1.),k=floor(x.xzxz/n.x);vec4 X=x.xzxz-k*n.x,Y=x.yyww-k*n.y;return mix(mix(h1(vec2(X.x,Y.x)),h1(vec2(X.y,Y.y)),f.x),mix(h1(vec2(X.z,Y.z)),h1(vec2(X.w,Y.w)),f.x),f.y);}
float pf(vec2 p,vec2 n){return pv(p,n)*.53+pv(p*2.,n*2.)*.27+pv(p*4.,n*4.)*.13+pv(p*8.,n*8.)*.07;}
vec4 skyc(vec3 d){float e=d.y,turn=atan(d.x,d.z)/6.2831853+.5;vec2 round=vec2(9.,0.);
 float sweep=pf(vec2(turn*9.,e*4.),round);vec3 c=mix(c_low,c_mid,smoothstep(-.02,.24,e+.08*(sweep-.5)));c=mix(c,c_top,smoothstep(.16,.7,e+.25*(sweep-.5)));float way=2.82+(sweep-.5)*.5;
 float a=acos(clamp(dot(d,sun),-1.,1.));c=mix(c,c_sun,(.55*exp(-a*a*26.)+.2*exp(-a*3.4))*disc);
 vec2 st=floor(vec2(turn*440.,e*70.)),sf=fract(vec2(turn*440.,e*70.));c=mix(c,c_sun,stars*step(.985,h1(st))*smoothstep(.12,.4,e)*step(length(sf-.5),.3));
 vec2 many=vec2(18.,21.),q=vec2(turn*18.+t*.004,e*11.+turn*21.);float puff=pf(q,many),over=pf(q+vec2(.12,.42),many);
 float k=smoothstep(.565,.625,puff)*smoothstep(.1,.19,e)*(1.-smoothstep(.6,.85,e));c=mix(c,mix(c_cloudA,c_cloudB,smoothstep(-.02,.13,over-puff+.05)*.85),k*.95);
 c=mix(c,c_sun,(1.-smoothstep(.043,.047,a))*disc);
 vec4 g=texture2D(mT,vec2(turn,${SEEN ? '(e-mAt.x)/mAt.y' : `(e${WRAPS ? '*2.4' : ''}+.4)/.75`}));${AREA.sea ? 'g.w=0.;' : ''}if(e<.34){vec2 m=g.xy*2.-1.;vec3 n=vec3(m.x,sqrt(max(.02,1.-dot(m,m))),m.y);vec2 away=normalize(d.xz);float far=g.z,high=1.5+e*mix(3.5,16.,far),f=pf(vec2(turn*160.,e*46.),vec2(160.,0.));
  float li=smoothstep(-.12,.04,dot(n-vec3(0.,1.,0.),normalize(sun+vec3(clamp(sun.x*4.,-1.,1.)*1.2,0.,-.3)))+.05+(f-.5)*.1);vec3 mc=mix(mix(c_deep,c_shade,.45),mix(c_lit,c_warm,.3),li*max(glow,.3));
  mc=mix(mc,mix(c_rockB,c_rockA,li*.8),smoothstep(.25,.33,1.-n.y+(pf(vec2(turn*400.,e*22.),vec2(400.,0.))-.5)*.5)*.8);mc=mix(mc,${SEEN ? 'mix(c_rockB,mix(c_rockA,c_warm,.35),.35+.6*li),(1.-smoothstep(.82,.95,g.w+(f-.5)*.1))*.75' : 'mix(c_treeB,c_deep,.45+.25*li),smoothstep(.62,.3,high+(f-.5)*.7)*.55'});
  mc=mix(mc,c_haze,${SEEN ? '.12+.78*(1.-exp(-far*3.))' : 'clamp(.1+far*.5+smoothstep(.03,-.12,e)*.4,0.,.92)'});c=mix(c,mc,smoothstep(.35,.65,g.w));
  if(g.w>.5)way=clamp(mod(atan(-dot(m,m)*1.3,dot(m,vec2(away.y,-away.x))*n.y),3.14159),.3,2.85);${SEEN ? 'if(g.w>.5&&far>.22)way=2.95;' : ''}}
 return vec4(c,way/3.14159);}
`
// The sky is worked out into flat pictures, one after the other. Two of them are shown, and the first goes over into the second while the
// third is painted out of sight. So the clouds drift and the light changes without a jump.
// Where the real mountains stand on the horizon, half of its rows are for the narrow band that has them.
export const ROW = SEEN ? '(y<.06?(y+.3)/.72:.5+(y-.06)/1.88)' : '(y+.4)/1.4'
const skyRT = new THREE.WebGLArrayRenderTarget(SEEN ? 4096 : 2048, SEEN ? 1000 : 700, 3, { depthBuffer: false })
skyRT.texture.wrapS = THREE.RepeatWrapping
skyRT.texture.minFilter = skyRT.texture.magFilter = THREE.LinearFilter
U.skyT = { value: skyRT.texture }
U.skyAt = { value: V3(0, 1, 0) } // which two they are, and how much there is of the second
// Draws a shader over a whole picture, a strip at a time, so that no single frame pays for it all.
function plate(fragment, extra = {}) {
  const scene = new THREE.Scene()
  add(
    scene,
    new THREE.PlaneGeometry(2, 2),
    mat('varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', COMMON + fragment, {
      u: extra,
      p: { depthTest: false },
    }),
    0,
  )
  // `layer` is which picture of a pile of them it is.
  return (gl, target, from, to, layer = 0) => {
    const y = Math.floor(from * target.height),
      h = Math.ceil(to * target.height) - y
    target.scissorTest = true
    target.scissor.set(0, y, target.width, h)
    gl.setRenderTarget(target, layer)
    gl.render(scene, blank)
    gl.setRenderTarget(null)
  }
}
const blank = new THREE.Camera() // it stands where the real one does, for the plates that ask
// A phone has them half as wide, because every dot looks a long way towards the sun.
const SHADE = globalThis.matchMedia?.('(pointer: coarse)').matches ? S / 2 : S
// Two pictures in a pile count as one. A graphics card may let a shader look at no more than sixteen, and does not run one that wants more.
const pile = (w, h, more) => {
  const target = new THREE.WebGLArrayRenderTarget(w, h, 2, { depthBuffer: false })
  Object.assign(target.texture, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...more })
  return target
}
const shade = () =>
  pile(SHADE, SHADE, {
    ...(WRAPS && { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }),
    minFilter: THREE.LinearMipmapLinearFilter,
  })
// Which pictures of the shadows have been begun and which are being shown, and whether somebody waits for the next one.
const shadows = { begun: 0, done: 0, wanted: false }
export const move = ([c, r]) => U.square.value.set(c * 256, r * 256)
let paintSky, castShadow, castFar, shadeRT, paintAir, airRT
let behind = 0 // which of the two pictures of the shadows is out of sight
const STRIPS = 96
let strip = 0,
  moved = 0
const castSun = { value: V3(0, 1, 0) }
// Where the ground wraps round, a ray is followed over the ground near by, and then over the coarse map, because a mountain can
// shade a valley that is miles away.
const FARRAY = `float farray(vec3 o,vec2 d,float up,float s){float lit=1.;for(int i=0;i<44;i++){vec2 q=o.xz+d*s;lit=min(lit,clamp((o.y+s*up-farhgt(q))/(9.+s*.02)+.6,0.,1.));if(lit<=0.)break;s*=1.085;}return lit;}
`
// Close by, the height is blended between four cells. The nearest cell can be more than half a metre too high on a slope that
// falls away from the sun, and such a slope would be covered in stripes of its own shadow.
function wideShadows() {
  castShadow = plate(
    FARRAY +
      `uniform highp sampler2D tall;uniform vec3 from;varying vec2 v;float at(ivec2 i){return texelFetch(tall,i&${S - 1},0).r;}
      float blended(vec2 q){ivec2 i=ivec2(floor(q));vec2 f=fract(q);return mix(mix(at(i),at(i+ivec2(1,0)),f.x),mix(at(i+ivec2(0,1)),at(i+ivec2(1,1)),f.x),f.y);}void main(){vec2 c=v*${S}.-.5,p=square+mod(c-square,${S}.);float y=texelFetch(hT,ivec2(c),0).r+.25;float l=max(length(from.xz),.001);vec2 d=from.xz/l;float up=max(from.y,.05)/l,lit=1.,s=1.2;
      for(int i=0;i<64;i++){vec2 q=p+d*s;if(q.x<square.x+1.||q.y<square.y+1.||q.x>square.x+${S - 2}.||q.y>square.y+${S - 2}.)break;float h=s<16.?blended(q):texelFetch(tall,ivec2(floor(q+.5))&${S - 1},0).r;
      lit=min(lit,clamp((y+s*${f1(CELL)}*up-h)/(.25+s*${f1(CELL)}*.03)+.4,0.,1.));if(lit<=0.)break;s+=max(.7,s*.055);}
      vec2 w=(p-vec2(${-AREA.west / CELL}.,${-AREA.north / CELL}.))*${f1(CELL)};if(lit>0.)lit=min(lit,farray(vec3(w.x,y,w.y),d,up,260.));gl_FragColor=vec4(lit,0.,0.,1.);}`,
    { from: castSun, tall: U.tall },
  )
  // The coarse maps have shadows of their own, which are worked out a strip at a time in the picture that is being shown. The
  // sun moves so little between two of them that nobody sees the strips.
  const [w, h] = ['width', 'height'].map((k) => Math.max(U.fH0.value.image[k], U.fH1.value.image[k])),
    target = pile(w, h)
  U.fS.value = target.texture
  const own = [0, 1].map((n) => {
    const draw = plate(
        FARRAY +
          `uniform vec3 from;varying vec2 v;void main(){vec2 p=fAt${n}.xy+(v*vec2(textureSize(fH${n},0))-.5)/fAt${n}.z;float l=max(length(from.xz),.001);gl_FragColor=vec4(farray(vec3(p.x,farhgt(p)+4.,p.y),from.xz/l,max(from.y,.05)/l,${n ? 90 : 40}.),0.,0.,1.);}`,
        { from: castSun, fS: { value: null } },
      )
    return (gl, from, to) => draw(gl, target, from, to, n)
  })
  castFar = (gl, from, to) => own.forEach((draw) => draw(gl, from, to))
}
// Keeps the sky and the shadows up with the sun. A new set of shadows is drawn out of sight, and then faded in.
// How high up the shadow of everything reaches over a place: a ray goes towards the sun from there, and whatever it finds is lowered by
// as much as the ray has climbed.
function openAir() {
  const far = WRAPS
    ? `vec2 w=(p-vec2(${-AREA.west / CELL}.,${-AREA.north / CELL}.))*${f1(CELL)};s=max(s*${f1(CELL)},60.);for(int i=0;i<58;i++){top=max(top,farhgt(w+d*s)-s*up);s*=1.09;}`
    : ''
  paintAir = plate(
    `uniform highp sampler2D tall;uniform vec3 from;varying vec2 v;void main(){vec2 c=v*${S}.-.5,p=${WRAPS ? `square+mod(c-square,${S}.)` : 'c'};float top=texelFetch(hT,ivec2(c),0).r-30.,l=max(length(from.xz),.001);vec2 d=from.xz/l;float up=max(from.y,.05)/l,s=1.2;
    for(int i=0;i<88;i++){vec2 q=p+d*s${WRAPS ? '' : ''};if(min(q.x${WRAPS ? '-square.x' : ''},q.y${WRAPS ? '-square.y' : ''})<1.||max(q.x${WRAPS ? '-square.x' : ''},q.y${WRAPS ? '-square.y' : ''})>${S - 2}.)break;top=max(top,texelFetch(tall,ivec2(floor(q+.5))${WRAPS ? `&${S - 1}` : ''},0).r-s*${f1(CELL)}*up);s+=max(.9,s*.055);}
    ${far}gl_FragColor=vec4(top,0.,0.,1.);}`,
    { from: castSun, tall: U.tall, air: { value: null } },
  )
  airRT = new THREE.WebGLRenderTarget(S / 2, S / 2, {
    ...(WRAPS && { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }),
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    format: THREE.RedFormat,
    type: THREE.FloatType,
  })
  U.air.value = airRT.texture
}
function prepare() {
  if ((RICH.rays || RICH.cast) && !paintAir) openAir()
  if (!paintSky) {
    paintSky = plate(
      HEAVEN +
        `varying vec2 v;void main(){float a=(v.x-.5)*6.2831853,y=min(.9999,${SEEN ? 'v.y<.5?v.y*.72-.3:.06+(v.y-.5)*1.88' : 'v.y*1.4-.4'}),r=sqrt(1.-y*y);gl_FragColor=skyc(vec3(sin(a)*r,y,cos(a)*r));}`,
    )
    if (WRAPS) wideShadows()
    else
      castShadow = plate(
        `uniform highp sampler2D tall;uniform vec3 from;varying vec2 v;void main(){vec2 p=v*${S}.-.5;float y=texelFetch(hT,ivec2(p),0).r+.25;float l=max(length(from.xz),.001);vec2 d=from.xz/l;float up=max(from.y,.05)/l,lit=1.,s=1.2;
      for(int i=0;i<72;i++){vec2 q=p+d*s;if(q.x<1.||q.y<1.||q.x>${S - 2}.||q.y>${S - 2}.)break;ivec2 k=ivec2(q+.5);float h=texelFetch(tall,k,0).r;
      lit=min(lit,clamp((y+s*up-h)/(.25+s*.03)+.4,0.,1.));if(lit<=0.)break;s+=max(.9,s*.055);}gl_FragColor=vec4(lit,0.,0.,1.);}`,
        { from: castSun, tall: U.tall },
      )
    shadeRT = shade()
    U.shades.value = shadeRT.texture
  }
}
// Paints one strip of the shadows.
function draw(gl, k) {
  // The small copies of the picture are only needed once it is finished.
  shadeRT.texture.generateMipmaps = k === STRIPS - 1
  castShadow(gl, shadeRT, k / STRIPS, (k + 1) / STRIPS, behind)
  castFar?.(gl, k / STRIPS, (k + 1) / STRIPS)
  if (RICH.rays || RICH.cast) paintAir(gl, airRT, k / STRIPS, (k + 1) / STRIPS)
}
// How long one picture of the sky takes to go over into the next, in milliseconds. A phone paints them less often. It is quick after
// somebody has put the clock forward.
const DRIFT = globalThis.matchMedia?.('(pointer: coarse)').matches ? 8000 : 4000,
  QUICK = 900,
  skySun = V3() // where the sun was when the newest one was begun
let skyFrom = 0, // when the two that are shown began to blend
  skyLasts = DRIFT,
  hurry = false, // whether the one that is being painted has to be seen soon
  skyDone = 0 // how much of the third one is painted, in strips
function drift(gl, now) {
  const { value: at } = U.skyAt
  if (skyDone === STRIPS && now - skyFrom >= skyLasts) {
    at.set(at.y, 3 - at.x - at.y, 0)
    skyFrom = now
    skyDone = 0
    skyLasts = hurry ? QUICK : DRIFT
    hurry = false
  }
  if (skyDone === 0) skySun.copy(U.sun.value)
  else if (skySun.angleTo(U.sun.value) > 0.1) {
    // What has been painted of it is of another hour.
    skyDone = 0
    skySun.copy(U.sun.value)
    skyLasts = Math.min(DRIFT, now - skyFrom + QUICK)
    hurry = true
  }
  at.z = Math.max(at.z, Math.min(1, (now - skyFrom) / skyLasts))
  // All of it is there a little before it is needed.
  const due = Math.min(STRIPS, Math.max(skyDone + 1, Math.ceil(((now - skyFrom) / skyLasts) * 1.1 * STRIPS)), skyDone + 8)
  if (skyDone < due) paintSky(gl, skyRT, skyDone / STRIPS, due / STRIPS, 3 - at.x - at.y)
  skyDone = due
}
// The first two are both painted as the sky is now.
function cleared(now) {
  U.skyAt.value.set(0, 1, 0)
  skyFrom = now
  skyLasts = DRIFT
  hurry = false
  skyDone = 0
}
// Both pictures of the shadows are painted, so there is nothing left to blend.
function settled(now) {
  U.shMix.value = 1 - behind
  strip = 0
  moved = now
  shadows.done = ++shadows.begun
}
// Paints all of the shadows and the sky before the picture is shown, a few strips at a time, so that the page can draw and
// listen in between.
export async function develop(gl, breathe) {
  prepare()
  castSun.value.copy(U.sun.value)
  for (let n = 0; n < 2; n++) {
    for (let k = 0; k < STRIPS; k++) {
      draw(gl, k)
      paintSky(gl, skyRT, k / STRIPS, (k + 1) / STRIPS, n)
      if (k % 4 === 3) await breathe()
    }
    behind = 1 - behind
  }
  cleared(performance.now())
  settled(performance.now())
}
let airy = false // whether the picture of the shadows in the air has been painted since somebody wanted it
export function follow(gl, now, all) {
  prepare()
  if (airy !== !!(RICH.rays || RICH.cast)) {
    airy = !airy
    if (airy) paintAir(gl, airRT, 0, 1)
  }
  if (all) {
    castSun.value.copy(U.sun.value)
    for (let n = 0; n < 2; n++) {
      for (let k = 0; k < STRIPS; k++) draw(gl, k)
      paintSky(gl, skyRT, 0, 1, n)
      behind = 1 - behind
    }
    cleared(now)
    return settled(now)
  }
  drift(gl, now)
  // A picture that shows every shadow well has a new one all the time, each only a little further on, so that they creep and never jump.
  const { flow } = RICH,
    come = Math.min(1, (now - moved) / (flow ? 1500 : 900)) // how far the newest one has been faded in
  U.shMix.value = behind ? 1 - come : come
  if (come < 1) return
  if (strip === 0) shadows.done = shadows.begun
  // Nothing is worked out again until the sun has moved far enough to see.
  if (strip === 0 && !shadows.wanted && castSun.value.angleTo(U.sun.value) < (flow ? 0.0008 : 0.008)) return
  if (strip === 0) {
    castSun.value.copy(U.sun.value)
    shadows.begun++
  }
  for (let n = flow ? 3 : 1; n > 0 && strip < STRIPS; n--) draw(gl, strip++)
  if (strip === STRIPS) {
    strip = 0
    moved = now
    behind = 1 - behind
    U.shMix.value = behind
  }
}
// How far the picture opens to each side for each metre ahead, as seen from above. `f` is the way that the camera looks. Someone who
// looks steeply up or down sees all round, and the answer is 0.
function openTo(cam, f) {
  const up = Math.tan((cam.fov * Math.PI) / 360),
    open = Math.hypot(f.x, f.z) - up * Math.abs(f.y)
  return open > 0.2 ? (up * cam.aspect) / open : 0
}
// Stone seen from close by. It lies in tilted beds, which step back into ledges where snow stays, or stand out over a dark hollow.
// Across the beds it broke into blocks, each with a face of its own, and in the shadow of the ones that stand out beside it. `w` is
// the place and `n` the way that the ground faces. `rough` breaks up the edge of the snow, and `shelf` is how much of a ledge it is.
const STONE = `vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// The block that a place is in, as three numbers of its own, and how deep the place lies in the shadow of the block next to it.
vec4 chip(vec3 q,float wide){vec3 i=floor(q-.5),b=vec3(0.),c=b,s=b,u=b;float a=9.,o=9.;for(int k=0;k<8;k++){vec3 j=i+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(j),v=j+.15+.7*r-q;float e=dot(v,v);if(e<a){o=a;u=s;c=b;a=e;s=v;b=r;}else if(e<o){o=e;u=v;c=r;}}
 return vec4(b,(1.-smoothstep(0.,wide,dot(.5*(s+u),normalize(u-s))))*clamp((c.y-b.y)*2.5,0.,1.));}
// How far a place is under the bed above it, and how much it is the top of a bed that stands out.
vec2 bed(float y,float own,float soft){float i=floor(y),f=y-i,out_=h1(vec2(i+1.,own))-h1(vec2(i,own));return vec2(smoothstep(.45,1.,f)*smoothstep(.05,.5,out_),smoothstep(.78-soft,.86,f)*smoothstep(.05,.35,-out_));}
vec3 stone(vec3 w,vec3 n,float sunny,out float rough,out float shelf){float px=length(fwidth(w));vec3 a=abs(n);a/=a.x+a.y+a.z;
 vec3 q=vec3(w.x+w.y*.25,w.y-w.x*.16+w.z*.1,w.z-w.y*.2);vec3 bend=vec3(vn(q.zy*.7),vn(q.xz*.7+7.),vn(q.xy*.7+3.))-.5;
 vec4 A=chip(q*vec3(.3,.42,.3)+bend*.35,.22),B=chip(q*vec3(1.1,1.7,1.1)+bend*.4+A.xyz*3.,.3),C=chip(q*vec3(3.7,5.,3.7)+bend*.8,.3);
 vec4 T=texture2D(nT,w.zy/5.3)*a.x+texture2D(nT,w.xz/5.3)*a.y+texture2D(nT,w.xy/5.3)*a.z,V=texture2D(nT,w.zy/1.1)*a.x+texture2D(nT,w.xz/1.1)*a.y+texture2D(nT,w.xy/1.1)*a.z;
 float fine=1.-smoothstep(.03,.1,px),near=1.-smoothstep(.1,.4,px),y=q.y+bend.y*.7+A.x*1.3+(T.z-.5)*.5+(V.w-.5)*.12*near,upright=1.-smoothstep(.6,.82,n.y);
 vec2 D=bed(y*.62+.35*sin(y*1.1),floor(A.z*9.),px*.6)*upright*(1.-smoothstep(.25,1.2,px)),E=bed(y*2.7+B.x*2.+T.w*.8,floor(B.z*9.),px*2.)*upright*near*.75;shelf=max(D.y,E.y*.8)*smoothstep(.6,.9,T.w*1.8+(V.z-.5)*.9*near);float under=max(D.x,E.x*.75);
 rough=(B.x-.5)*.6+(T.z-.5)*.8;vec3 grain=((T.x-.5)*vec3(1.,.4,-1.)+(T.y-.5)*vec3(-.4,1.,.6))*1.1+((V.x-.5)*vec3(1.,.4,-1.)+(V.y-.5)*vec3(-.4,1.,.6))*1.2*near;
 vec3 m=normalize(n+(A.xyz-.5)*1.1+(B.xyz-.5)*1.25*near+(C.xyz-.5)*.95*fine+grain+vec3(0.,2.2*shelf-.9*under,0.));
 float hollow=max(under*.85,max(A.w*.6,max(B.w*.6*near,C.w*.45*fine))),l=smoothstep(.02,.7,dot(m,sun))*sunny*(1.-hollow),sky=clamp(.45+.65*m.y,0.,1.)*(1.-.75*hollow);
 vec3 base=mix(c_rockA,vec3(dot(c_rockA,vec3(.33))),.4)*(.86+(h1(vec2(floor(y*2.7+B.x*2.+T.w*.8),3.))-.5)*.2*near+(B.z-.5)*.16*near+(T.w-.5)*.4+(V.z-.5)*.45*fine);base=mix(base,base*vec3(1.14,.97,.78),smoothstep(.55,.8,T.z+(A.z-.5)*.3)*.6);
 return mix(mix(c_rockB*.55,base*mix(c_shade,vec3(1.),.3),.06+.9*sky),base*mix(vec3(1.),c_lit,.7)*1.3,l);}
`
const COAT = {
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
}
// Nobody grooms a road. Tyres have pressed two smooth ruts into it, with the fine lines of their tread, and beside them it is lumpy and full of
// footprints: in every square there is the print of a boot, or none.
const PAVED = `paved=smoothstep(.1,.5,textureLod(trk,st,0.).a*nearby(p));if(paved>0.&&d<50.){float across=textureLod(lane,st,0.).r,rut=(abs(across)-.78)*3.6,tyre=exp(-rut*rut)*step(abs(across),4.),wide=fwidth(across);
  m=mix(m,m*.35+(texture2D(nT,p/2.3+.13).xy-.5)*.5*(1.-tyre),paved);if(tyre>.05&&wide<.03)m+=normalize(p.yx-cameraPosition.zx+.01)*sin(across*70.)*.16*tyre*paved*smoothstep(.03,.012,wide);
  for(int i=0;i<2;i++){vec2 q=p/.62+float(i)*vec2(.5,.37),o=floor(q);vec4 r=h4(o+float(i)*57.);if(r.w<.45)continue;q=(fract(q)-.35-.3*r.xy)*.62;float a=r.z*6.2832;vec2 e=vec2(cos(a),sin(a));q=vec2(dot(q,e),dot(q,vec2(-e.y,e.x)))/vec2(.15,.055);float k=dot(q,q);
   if(k<2.6)m+=(e*q.x/.15*.06+vec2(-e.y,e.x)*q.y/.055*.06)*exp(-k*k)*k*.9*(1.-tyre)*paved*smoothstep(26.,12.,d);}}`
export const GRAIN_FAR = 78 // metres. The coat that `grain` lays over the ground ends there.
const CLOSE = `uniform sampler2D worn1;uniform vec4 wornAt1;uniform float wornF,combed;uniform vec3 inner;varying vec3 w;void main(){vec2 p=w.xz,hole=abs(p-inner.xy);float d=distance(w,cameraPosition);if(d>${GRAIN_FAR}.||max(hole.x,hole.y)<inner.z){gl_FragColor=vec4(0.);return;}float px=length(fwidth(p));${WRAPS ? 'faint=log2(max(.06,px));' : ''}
 // Beyond 50 m nobody can see the grain of the snow, but only stone, which is steep.
 vec2 st=${UV('p')};vec4 b=texture2D(bT,st);vec2 fall=(b.xy*255.-128.)/127.;if(d>50.&&dot(fall,fall)<.25){gl_FragColor=vec4(0.);return;}
 vec4 g=laid(p,b,mix(texture(shades,vec3(st,0.)).r,texture(shades,vec3(st,1.)).r,shMix),log2(max(.06,px)));float off=1.-g.w;
 vec2 m=(texture2D(nT,p/13.).xy-.5)*mix(.12,.75,off)+(texture2D(nT,p.yx/3.1+.37).xy-.5)*mix(.14,.6,off);
 // Many skis leave the snow of a run loose, in low heaps.
 float trod=wornF*step(.001,wornAt1.z)*textureLod(worn1,(p-wornAt1.xy)*wornAt1.z+.5,1.).g*smoothstep(.7,.95,g.w);m+=(texture2D(nT,p/5.3+.71).xy-.5)*.55*trod+(texture2D(nT,p.yx/1.7).xy-.5)*.3*trod;
 float paved=0.;${WRAPS ? PAVED : ''}
 // The ridges of the groomer, for as long as they are wider than a dot.
 if(g.w>.7){float at=textureLod(lane,st,0.).r,ph=at/.125,wide=fwidth(ph);if(wide<.55){vec2 x=vec2(textureLod(lane,st+vec2(1./${S}.,0.),0.).r,textureLod(lane,st+vec2(0.,1./${S}.),0.).r)-at;x*=${f1(1 / CELL)};float sure=length(x);x/=max(sure,.01);
  float K=smoothstep(.7,.95,g.w)*(1.-smoothstep(.12,.3,abs(sure-1.)))*(1.-smoothstep(.2,.55,wide))${WRAPS ? '' : '*(1.-.75*smoothstep(.3,.8,textureLod(trk,st,1.).g))'}*(1.-.8*trod)*combed*(1.-paved);m+=x*sin(ph*6.2832)*.5*K*(.6+.8*texture2D(nT,p/29.).z);}}
 vec3 n=up3(g.xy),n1=normalize(n+vec3(m.x,0.,m.y));float by=dot(n1,sun)-dot(n,sun),l=g.z;by=mix((n1.y-n.y)*1.2+by*.35,by,l)*smoothstep(50.,26.,d);
 float dark=clamp(-by*1.5,0.,.6),light=clamp(by*1.3,0.,.5)*(.35+.65*l);float f=lamplight(p);
#ifdef RELIEF
 dark*=.8;light*=.8;
#endif
vec4 frost=textureLod(trk,st,0.);
#ifdef ICE
 // Ice has no grain, and no ridges.
 float clear=1.-.92*smoothstep(.35,.6,frost.${WRAPS ? 'b*nearby(p)' : 'a'}+.5-freeze+(textureLod(nT,p/431.,0.).w-.5)*.2)*smoothstep(.03,.15,frost.${WRAPS ? 'b' : 'a'});
#else
 float clear=1.;
#endif
 // Slush has none either.
 if(thaw<1.3)clear*=1.-.85*smoothstep(.3,.7,frost.${WRAPS ? 'b*nearby(p)' : 'a'}+.5-thaw)*smoothstep(.03,.15,frost.${WRAPS ? 'b' : 'a'});dark*=clear;light*=clear;
 vec4 o=vec4(mix(mix(c_deep,c_shade,.45+.4*l),vec3(.62,.53,.64),f)*dark+mix(mix(c_shade,c_lit*1.02,l),vec3(1.,.97,.88),f)*light,dark+light);
 // Glints. Their grains get bigger further away, and none are left where one size takes over from the next, so that they do not all change there.
 float far=smoothstep(34.,12.,d)*clear*(1.-.8*paved);if(far*l>0.){float step_=max(0.,log2(px*1.6/.014)),part=fract(step_),cell=.014*exp2(floor(step_)),calm=step_>0.?smoothstep(0.,.2,part)*smoothstep(1.,.8,part):1.;vec2 q=p/cell;vec4 h=h4(floor(q));vec3 v=(w-cameraPosition)/d;
  float hit=smoothstep(.93,.99,dot(reflect(v,normalize(n1+(h.xyz-.5)*1.7)),sun))*smoothstep(.6,.85,n.y)*smoothstep(1.3,.5,length(inverse(mat2(dFdx(p),dFdy(p)))*(fract(q)-.5)*cell))*step(.6,h.w);o.rgb+=c_lit*hit*calm*far*l*.6;}
 float r=${SEEN ? 'off>.5' : 'dot(g.xy,g.xy)*off>.27'}?bare(p,g.xy,textureLod(nT,p/431.,0.).w)*off${WRAPS ? '*(1.-smoothstep(.3,.5,textureLod(trk,st,0.).b*nearby(p)))' : ''}:0.;if(r>0.){float rough,shelf;vec3 k=stone(w,n,g.z,rough,shelf);k=mix(k,mix(mix(c_deep,c_shade,.85),c_lit,l*smoothstep(-.1,.4,dot(n,sun))),smoothstep(.3,.5,shelf));float a=smoothstep(.35,.65,r*(1.-lying(face(p,g.xy),rough*.22))+rough*.25)*step(.001,r)*min(1.,r*4.);o=mix(o,vec4(k,1.),a*smoothstep(76.,45.,d));}
 gl_FragColor=vec4(o.rgb,o.a);}`
// The loose blocks round you. blocks.js knows where they lie.
function boulders(scene, world) {
  const FAR = 72, // metres. They are gone there, and at their full size 22 m before it.
    ROUND = Math.ceil(FAR / PLOT),
    KEEP = ROUND + 2
  let seed = 5
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const m = mat(
    `attribute vec4 rock,sort;varying vec3 w,o;void main(){float c=cos(sort.x),s=sin(sort.x);vec3 p=position*vec3(1.,sort.y,sort.z);p.xz=mat2(c,s,-s,c)*p.xz;o=p*rock.w;w=rock.xyz+o*smoothstep(${FAR}.,${FAR - 22}.,distance(rock.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    // The way that a face looks comes from the place within the block, because a place on the map is a number too big to be exact.
    COMMON +
      STONE +
      `varying vec3 w,o;void main(){vec3 n=normalize(cross(dFdx(o),dFdy(o)));if(dot(n,cameraPosition-w)<0.)n=-n;vec4 g=ground(w.xz,0.);float rough,shelf;vec3 c=stone(w,n,g.z,rough,shelf);float cap=smoothstep(.62,.8,n.y+rough*.5);c=mix(c,mix(mix(c_deep,c_shade,.8),c_lit,smoothstep(-.05,.4,dot(n,sun))*g.z),cap);gl_FragColor=vec4(fogc(c,w),1.);}`,
    // They come after the strokes, which lean a little towards you and would lie over the foot of them.
    { p: { transparent: true } },
  )
  // A ball that is cut flat on many sides. The small ones have fewer corners, as nobody can count them.
  const heap = (cuts, corners) => {
    const at = new THREE.IcosahedronGeometry(1, corners).attributes.position,
      g = new THREE.InstancedBufferGeometry(),
      v = V3()
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i)
      v.multiplyScalar(cuts.reduce((r, [n, d]) => Math.min(r, d / Math.max(0.01, v.dot(n))), 9))
      at.setXYZ(i, v.x, v.y, v.z)
    }
    g.setAttribute('position', at)
    const [a, b] = ['rock', 'sort'].map((name) => {
      const four = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
      four.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, four)
      return four
    })
    g.instanceCount = 0
    return { g, a, b, o: add(scene, g, m, 21.5) }
  }
  const heaps = Array.from({ length: SHAPES }, () => {
      const cuts = Array.from({ length: 13 }, () => [
        V3(dice() - 0.5, dice() - 0.5, dice() - 0.5).normalize(),
        0.5 + 0.4 * dice(),
      ])
      // And on all six sides, so that nothing of the ball is left.
      for (const side of [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)]) cuts.push([side, 0.9], [side.clone().negate(), 0.9])
      return [heap(cuts, 5), heap(cuts, 3)]
    }),
    all = heaps.flat(),
    plots = new Map() // the blocks of each plot near by, by its name
  let was = '',
    ground = world.made // another number each time that the test slope is made anew
  return (cam) => {
    for (const h of all) h.o.visible = RICH.close && h.g.instanceCount > 0
    if (!RICH.close) return
    if (ground !== world.made) {
      ground = world.made
      plots.clear()
      was = ''
    }
    const c = Math.floor(cam.position.x / PLOT),
      r = Math.floor(cam.position.z / PLOT)
    let made = 0
    for (let j = r - ROUND; j <= r + ROUND; j++)
      for (let i = c - ROUND; i <= c + ROUND; i++) {
        const key = `${i},${j}`
        // A few in each frame, so that nobody feels it when somebody is carried off to another place.
        if (made === 6 || plots.has(key) || !firm(world, i, j)) continue
        made++
        plots.set(key, { i, j, all: blocks(world, i, j) })
      }
    if (was === `${c},${r}` && !made) return
    was = `${c},${r}`
    for (const h of all) h.g.instanceCount = 0
    for (const [key, p] of plots) {
      const far = Math.max(Math.abs(p.i - c), Math.abs(p.j - r))
      if (far > KEEP) plots.delete(key)
      else if (far <= ROUND)
        for (const v of p.all) {
          const { g, a, b } = all[shape(v)],
            n = g.instanceCount * 4
          if (n === MOST * 4) continue
          a.setXYZW(n / 4, v[0], v[1], v[2], v[3])
          b.setXYZW(n / 4, v[4], v[5], v[6], 0)
          g.instanceCount++
        }
    }
    for (const h of all) {
      for (const four of [h.a, h.b]) {
        four.clearUpdateRanges()
        four.addUpdateRange(0, h.g.instanceCount * 4)
        four.needsUpdate = true
      }
      h.o.visible = h.g.instanceCount > 0
    }
  }
}

// Close by, one more coat lies over the ground: the grain of the snow, the ridges of the groomer, glints, and real stone. `lie` is how fresco.js
// lays a ring of the ground. The coat has to have the very same corners in the same places. When it had fewer, the painted ground stuck out
// through the stone of every cliff, in patches that came and went with each step. It also counts as a thousandth nearer than the ground, which
// is more than any card is wrong by. `inner` is the square that the next finer ring covers: its middle, and how far it reaches.
export const grain = (lie, u) =>
  mat(
    `varying vec3 w;${lie}void main(){w=lie();gl_Position=seen(w,.001);}`,
    PLAIN + STONE + CLOSE,
    { u, p: { ...COAT, side: THREE.FrontSide } },
  )
export function terrain(scene, world) {
  // The ground itself is in fresco.js, with the coat of `grain`. This is what lies on it.
  const rocks = boulders(scene, world)
  // The snow as the sun sees it. It lies a little lower there, so that no slope is covered in stripes of its own shadow.
  crust = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160, 160, 160).rotateX(-Math.PI / 2),
    mat('uniform vec2 mid;\n#ifndef CAST\nuniform float castWide;\n#endif\nvoid main(){float k=castWide/150.;vec2 p=mid+position.xz*k;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,hgt(p)-.6*k,p.y,1.);}', 'void main(){gl_FragColor=vec4(1.);}', {
      u: { mid: { value: new THREE.Vector2() } },
    }),
  )
  crust.frustumCulled = false
  return rocks
}
// One tree, a metre tall, made of boughs that each carry a pad of snow. `kind` is a slender fir, a broad one, a small
// bowed one or a bare larch, and `level` is how much of it there is: 0 is close by, and 6 is far away. Every level has the same boughs
// in the same places. The first five have strokes, and each has some of those of the one before it, see COATS. The first one has twice as
// many as a tree needs, for the richest picture.
const COATS = [2, 1, 0.6, 0.3, 0.16, 0, 0],
  FORMS = [0, 0, 0, 1, 2, 2, 3] // how finely the surfaces of each level are divided
function treeShape(kind, level) {
  const form = FORMS[level],
    most = kind === 3 ? Math.max(COATS[4], COATS[level]) : COATS[level]
  let seed = 31 + kind * 7
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    { sin, cos, max, sqrt, PI } = Math,
    at = [],
    nor = [],
    dir = [],
    cor = [],
    own = [],
    ix = [], // the triangles of the surfaces
    over = [] // those of the strokes, which come after them
  // Numbers from 0 to 1 that are spread evenly however many of them you take.
  const turn = (i) => (i * 0.618034) % 1
  // A small tree bows over under the weight of its snow.
  const bow = (p) => {
    const t = kind === 2 ? max(0, p.y - 0.35) : 0
    return p.set(p.x + 1.05 * t * t, p.y - 0.62 * t * t, p.z)
  }
  // `what` is 0 for needles, 1 for snow and 2 for wood, and `dim` is how deep inside the tree it is. `rank` is from 0 to 1 and says in
  // which order strokes go as the tree gets further away, the highest first, and from 1 to 2 for the ones that only the first level has.
  // Whatever always stays has -1.
  const vert = (p, n, d, c, what, q, dim, rank = -1) => {
    at.push(p.x, p.y, p.z)
    nor.push(n.x, n.y, n.z)
    dir.push(d.x, d.y, d.z)
    cor.push(...c)
    own.push(what, q, dim, rank)
  }
  const sheet = (f, nu, nv, what, dim, up = 1) => {
    const from = at.length / 3,
      still = V3(),
      q = dice()
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = j / nv,
          p = f(u, v),
          a = f(u + 0.02, v).sub(f(u - 0.02, v)),
          b = f(u, v + 0.02).sub(f(u, v - 0.02))
        vert(
          p,
          b.cross(a).normalize().multiplyScalar(up),
          still,
          [0, 0, 0, 0],
          what.call ? what(u, v) : what,
          q,
          dim.call ? dim(u, v) : dim,
        )
        if (i < nu && j < nv) {
          const k = from + i * (nv + 1) + j
          ix.push(k, k + 1, k + nv + 2, k, k + nv + 2, k + nv + 1)
        }
      }
  }
  const stroke = (p, d, n, len, wid, what, dim, rank) => {
    const k = at.length / 3,
      q = dice()
    if (rank >= most) return
    d = d.clone().normalize()
    for (const c of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ])
      vert(p, n, d, [...c, len, wid], what, q, dim, rank)
    over.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const twig = (a, b, wid, rank, what = 2) => {
    const d = b.clone().sub(a)
    stroke(a.clone().addScaledVector(d, 0.5), d, V3(d.x, 0.4, d.z).normalize(), d.length() * 1.15, wid, what, 0, rank)
  }
  if (kind === 3) {
    for (let i = 0; i < 6; i++) twig(V3(0, i / 6 - 0.02, 0), V3(0.012 * sin(i * 2), (i + 1) / 6, 0), 0.034 * (1.06 - i / 6), -1)
    const n = 46
    for (let i = 0; i < n; i++) {
      const y = 0.16 + (0.78 * i) / n,
        a = i * 2.4,
        rank = turn(i),
        L = (0.27 * (1 - y) + 0.03) * (0.75 + 0.5 * dice()),
        out = (s, u) => V3(cos(a) * L * s, y + u * L, sin(a) * L * s)
      twig(out(0, 0), out(0.55, -0.16), 0.011, rank ** 2)
      twig(out(0.5, -0.16), out(1, 0.05), 0.008, rank ** 2)
      for (const s of [-1, 1])
        twig(out(0.6, -0.14), out(0.85, 0.08).add(V3(-sin(a) * s, 0, cos(a) * s).multiplyScalar(L * 0.28)), 0.005, 0.3 + 0.7 * rank)
      if (i % 3 === 0) twig(out(0.1, -0.01), out(0.55, -0.12), 0.012, 0.3 + 0.7 * rank, 1)
    }
  } else {
    const [tiers, per, wide, low] = [
        [10, 4, 0.16, 0.13],
        [8, 6, 0.27, 0.15],
        [5, 5, 0.33, 0.2],
      ][kind],
      sides = [8, 6, 5, 4][form]
    // The dark middle, which shows wherever two boughs part.
    sheet(
      (u, v) => {
        const r = 0.004 + wide * [0.42, 0.42, 0.42, 0.4][form] * (1 - u)
        return bow(V3(cos(v * 2 * PI) * r, 0.07 + 0.9 * u, sin(v * 2 * PI) * r))
      },
      kind === 2 ? 4 : 1,
      sides,
      0,
      1,
      -1,
    )
    if (form === 3)
      // From far away a tree is a few skirts, each with snow on its shoulders and needles below.
      for (let i = 0; i < 4; i++) {
        const f = i / 4,
          top = low + (0.98 - low) * f + 0.27,
          wave = Array.from({ length: 5 }, () => 0.75 + 0.5 * dice())
        sheet(
          (u, v) => {
            const k = Math.round(v * 5) % 5,
              r = (wide * (1 - f * 0.86) + 0.01) * (u < 0.1 ? 0.1 : (u < 0.9 ? 0.72 : 1.08) * wave[k]),
              a = ((k + i * 0.5) / 5) * 2 * PI
            return bow(V3(cos(a) * r, Math.min(1, top) - (0.3 - 0.1 * f) * u * (0.8 + 0.25 * wave[k]), sin(a) * r))
          },
          2,
          5,
          (u, v) => (u < 0.1 || (u < 0.9 && wave[Math.round(v * 5) % 5] > 0.95) ? 1 : 0),
          0,
          -1,
        )
      }
    if (form < 3) sheet((u, v) => V3(cos(v * 2 * PI) * 0.022, u * 0.16, sin(v * 2 * PI) * 0.022), 1, 5, 2, 0.4, -1)
    const bough = (y, a, L, W, load) => {
      const c = cos(a),
        s = sin(a),
        drop = L * (0.42 + 0.26 * dice()),
        skew = (dice() - 0.5) * 0.5,
        shape = (t) => (t < 0.6 ? 0.3 + 0.7 * sin((t / 0.6) * (PI / 2)) : sqrt(max(0, 1 - ((t - 0.6) / 0.47) ** 2)))
      // A place on the bough: how far out it is, how far to the side, and how high above the needles.
      const on = (t, v, lift) => {
        const side = W * shape(t) * v + skew * L * t * t,
          out = 0.01 + L * t * (1 - 0.12 * v * v)
        return bow(V3(c * out - s * side, y + 0.12 * L * t - drop * t * t - 0.42 * W * v * v + lift, s * out + c * side))
      }
      const round = (t, v) => sqrt(max(0, 1 - v * v * 0.96)) * sqrt(max(0, 1 - Math.abs(t * 2 - 1) ** 3)),
        snow = (u, v) => on(0.14 + 0.82 * u, (v * 2 - 1) * 0.82, load * round(u, v * 2 - 1)),
        rim = (u, v) => max(0, max(Math.abs(v * 2 - 1), u) * 2.6 - 1.6),
        nose = V3(c, -0.75, s),
        up = V3(c * 0.6, 0.55, s * 0.6).normalize()
      sheet(
        (u, v) => on(u * [0.95, 0.98, 1.03][form], (v * 2 - 1) * [0.95, 1, 1.1][form], -0.004),
        [4, 2, 1][form],
        [4, 2, 2][form],
        0,
        0.45,
      )
      sheet(snow, [5, 3, 2][form], [6, 4, 2][form], 1, rim)
      // Needles hang from the edge of the bough, and paint lies along the snow.
      const fringe = 22,
        marks = 28
      const needle = (v, rank) => {
        const t = 0.98 - 0.62 * v * v - 0.1 * dice(),
          p = on(t, v * 1.05, -0.006 - 0.012 * dice()),
          d = nose.clone().add(V3(-s * v * 0.8, -0.2 * dice(), c * v * 0.8))
        stroke(p, d, up, (0.05 + 0.24 * L) * (0.8 + 0.5 * dice()), 0.006 + 0.03 * L, 0, 0.2 * dice(), rank)
      }
      const dab = (rank) => {
        const u = 0.12 + 0.76 * dice(),
          v = 0.14 + 0.72 * dice(),
          p = snow(u, v),
          d = snow(u + 0.05, v).sub(snow(u - 0.05, v)),
          n = snow(u, v + 0.03)
            .sub(snow(u, v - 0.03))
            .cross(d)
            .normalize()
        stroke(p, d, n, L * 0.4 + 0.012, W * 0.16 + 0.002, 1, rim(u, v), rank)
      }
      for (let i = 0; i < fringe; i++) needle(((i + dice()) / fringe) * 2 - 1, turn(i) ** 1.5)
      for (let i = 0; i < marks; i++) dab(turn(i))
      if (most <= 1) return
      // The ones on top of that take no numbers away from the next bough.
      const kept = seed
      for (let i = 0; i < fringe; i++) needle(((i + dice()) / fringe) * 2 - 1, 1 + turn(i))
      for (let i = 0; i < marks; i++) dab(1 + turn(i))
      seed = kept
    }
    for (let i = 0; i < tiers && form < 3; i++) {
      const f = i / (tiers - 1),
        n = Math.round(per + (3 - per) * f * f)
      for (let j = 0; j < n; j++) {
        const L = (wide * (1 - f) + 0.03) * (0.78 + 0.42 * dice()),
          y = low + (0.93 - low) * f ** 0.92 + (dice() - 0.5) * 0.05
        bough(y, i * 1.3 + ((j + (dice() - 0.5) * 0.35) / n) * 2 * PI, L, (L * (2.1 + 0.7 * dice())) / n, 0.012 + 0.16 * L)
      }
    }
    // The tip has a small cap of its own.
    const tip = (u, v) => {
      const r = 0.026 * sqrt(max(0, 1 - u * u)) * (kind === 2 ? 1.6 : 1)
      return bow(V3(cos(v * 2 * PI) * r, 0.92 + 0.08 * u, sin(v * 2 * PI) * r))
    }
    sheet(tip, form > 1 ? 1 : 3, form > 1 ? 3 : 6, 1, 0, -1)
  }
  const g = new THREE.InstancedBufferGeometry()
  for (const [k, a, s] of [
    ['position', at, 3],
    ['nor', nor, 3],
    ['dir', dir, 3],
    ['cor', cor, 4],
    ['own', own, 4],
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
  g.setIndex([...ix, ...over])
  return { g, solid: ix.length }
}
// The woods beyond the trees that are kept one by one, as far as you can see from a chair. The coarse map says where there is forest, and one simple tree
// stands in each square of a grid there. Nobody has to keep them: the grid goes along with you by whole squares, and the number of a square
// decides where in it the tree stands, how tall it is, and whether there is one. There are up to three grids round each other, and
// in each the squares are twice as big as in the one before, and the trees stand for more and more of their neighbours.
const WILDS = { step: 13, from: 86, to: 186, parts: 24 } // the first grid: metres along a square, and squares from you to its two edges
function wilds(scene) {
  const { step, from: near, to: far, parts } = WILDS,
    corners = [],
    lists = Array.from({ length: parts }, () => [])
  for (let j = -far; j < far; j++)
    for (let i = -far; i < far; i++) {
      const d = Math.hypot(i + 0.5, j + 0.5)
      if (d < near || d > far) continue
      const n = corners.length / 4
      // Its top, its left end, the middle of its foot and its right end.
      for (let k = 0; k < 4; k++) corners.push(i, j, k, 0)
      lists[Math.floor((Math.atan2(j + 0.5, i + 0.5) / 2 / Math.PI + 1) * parts) % parts].push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
  const ix = [],
    first = [0]
  // Twice over, so that any part of the round is one piece of the list.
  for (const l of [...lists, ...lists]) {
    for (const i of l) ix.push(i)
    first.push(ix.length)
  }
  const position = new THREE.BufferAttribute(new Int16Array(corners), 4),
    index = new THREE.BufferAttribute(new Uint32Array(ix), 1),
    f = V3()
  const grids = [0, 1, 2].map((k) => {
    const g = new THREE.BufferGeometry(),
      size = step * 2 ** k,
      mid = { value: new THREE.Vector2() }
    g.setAttribute('position', position)
    g.setIndex(index)
    const o = add(
      scene,
      g,
      mat(
        `uniform vec2 mid;varying vec3 a,b;varying vec4 u;void main(){gl_Position=vec4(2.,2.,2.,1.);vec2 cell=mid+position.xy;vec4 r=h4(mod(cell,4096.));vec2 p=(cell+.15+.7*r.xy)*${f1(size)};
     float d=distance(p,cameraPosition.xz),on=smoothstep(${f1(size * near * 1.02)},${f1(size * near * 1.14)},d)*(1.-smoothstep(${f1(size * far * 0.84)},${f1(size * far * 0.98)},d));if(on<=0.)return;
     vec4 k=farslope(p,${5 + k}.);if(k.z<.22+.4*r.z)return;float h=(13.+11.*r.w)*${f1([1, 1.15, 1.35][k])}*on,wide=${f1([0.2, 0.27, 0.36][k])};
     int n=int(position.z+.5);float hand=n==1?-1.:n==3?1.:0.;vec3 q=vec3(hand*wide,n==0?1.:n==2?0.:.02,0.);
     vec3 w=vec3(p.x,hgt(p)-.06*h,p.y),off=normalize(w-cameraPosition),side=normalize(vec3(-off.z,0.,off.x));w+=(side*q.x+vec3(0.,q.y,0.))*h;
     vec3 m=normalize(side*hand*.8+vec3(0.,.45,0.)-.5*normalize(vec3(off.x,0.,off.z)));float s=dot(m,sun),l=smoothstep(-.2,.5,s+(r.z-.5)*.22)*smoothstep(.3,.66,k.w)*glow;
     vec3 white=mix(mix(c_deep,c_shade,smoothstep(-.7,.25,s+m.y*.35)),c_lit,l),green=mix(c_treeB,c_treeA,l*.62+r.x*.3)*mix(vec3(.8,1.08,1.02),vec3(1.),.35);
     // Far away they take on the colour that the forest has where it is only painted.
     vec3 all=mix(green,white,.36+.12*hand*sign(dot(side,sun)));float away_=mix(.55,.9,smoothstep(1400.,5000.,d));a=fogc(mix(green*.85,all,away_),w);b=fogc(mix(white,all,away_),w);u=vec4(q.xy,h,r.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        `varying vec3 a,b;varying vec4 u;void main(){float tier=fract(u.y*(3.2+u.w)-abs(u.x)*(1.5+u.w)+u.w*3.);gl_FragColor=vec4(mix(a,b,tier*tier*.85+.05),1.);}`,
        { u: { mid } },
      ),
      0,
    )
    return { o, g, size, mid }
  })
  return (cam) => {
    cam.getWorldDirection(f)
    const open = openTo(cam, f),
      half = open ? Math.atan(open) + 0.1 : Math.PI,
      way = Math.atan2(f.z, f.x) + 2 * Math.PI,
      [a, b] = [way - half, way + half].map((v) => Math.floor((v / 2 / Math.PI) * parts)),
      at = a % parts
    grids.forEach(({ o, g, size, mid }, k) => {
      o.visible = k < RICH.wilds
      mid.value.set(Math.floor(cam.position.x / size), Math.floor(cam.position.z / size))
      if (b - a < parts - 1) g.setDrawRange(first[at], first[at + b - a + 1] - first[at])
      else g.setDrawRange(0, first[parts])
    })
  }
}
// A stroke that is nearly level with you would be drawn across the whole picture, so it is left out, and none is ever drawn much
// longer than it is. A tree between the camera and `who` gives way, and so does one whose branches they are under, while its shadow stays.
// `most` is how many trees of one kind may be drawn at once. The answer plants more trees, and fells them again.
let wood, crust, near, paintBeams, beamsRT
export function forest(scene, trees, most = trees.length) {
  // What is left of the height of one where the ground is only a coarse map, or too far away for trees.
  const SHRUNK = WRAPS ? `*nearby(tree.xz)*(1.-smoothstep(${TREES - 250}.,${TREES}.,length(tree.xz-cameraPosition.xz)))` : ''
  const shape =
    LIGHT +
    `attribute vec3 nor,dir;attribute vec4 cor,own,tree;attribute float sd;uniform vec4 who;uniform vec3 coat;varying vec2 u;varying vec4 c;void main(){float h=tree.w${SHRUNK};
   // The further away a tree is, the fewer strokes it has, and the wider each of them is. One by one they get smaller until they are gone,
   // so that nobody sees one go. Close by, the richest picture has up to coat.z times as many, and they are finer.
   float full=1.,wider=1.;if(cor.z>0.&&own.w>=0.){float away=distance(tree.xyz,cameraPosition),q=clamp(pow(coat.x/away,1.5),.12,coat.z);full=clamp((q*1.3*(own.x>1.5?1.:1.-smoothstep(.7,.97,away/coat.y))-own.w)/(.3*q),0.,1.);if(full<.02){gl_Position=vec4(2.,2.,2.,1.);return;}wider=pow(own.x>1.5?min(q,1.):q,own.x<.5?-.6:-.3);}
   float ca=cos(sd*40.),sa=sin(sd*40.);mat2 m=mat2(ca,sa,-sa,ca);vec3 o=position,n=nor,d=dir;
   o.xz*=(.86+.3*fract(sd*17.))*(1.+.17*sin(sd*90.+atan(o.z,o.x+.0001)*2.+o.y*9.));o.xz=m*o.xz;n.xz=m*n.xz;d.xz=m*d.xz;
   o.xz+=(vec2(fract(sd*23.),fract(sd*31.))-.5)*.16*o.y*o.y;o.x+=.006*sin(t*1.3+sd*30.)*o.y*o.y*2.;vec3 w=tree.xyz+o*h;float vz=max(.1,-(viewMatrix*vec4(w,1.)).z),px=foc/vz*h,q=own.y;
   basked=sunlit(w,max(3.5,h*.45));float s=dot(n,sun),l=smoothstep(-.2,.5,s+(q-.5)*.22)*basked;vec3 col;
   vec3 white=mix(mix(c_deep,c_shade,smoothstep(-.7,.25,s+n.y*.35)),c_lit,l);white=mix(white,c_warm,l*(1.-l)*1.5);if(own.x>.5&&own.x<1.5)white=mix(white,mix(c_shade,c_deep,.35),.62*own.z);
   vec3 green=mix(c_treeB,c_treeA,(l*.62+q*.3)*(1.-own.z*.8))*mix(vec3(.8,1.08,1.02),vec3(1.),.35);
   if(own.x<.5)col=green*(1.-.3*own.z);else if(own.x<1.5)col=white;else col=lamp(vec3(.5,.29,.22),n,0.);
   if(own.x<1.5)col=mix(col,mix(green,white,.5),.55*smoothstep(260.,1000.,vz));
   float here=smoothstep(.27,.27+1.6/h,length(tree.xz-cameraPosition.xz)/h);
   if(who.w>0.&&vz<60.){vec2 a=who.xz-cameraPosition.xz,b=tree.xz-cameraPosition.xz;float far=dot(a,b)/max(dot(a,a),.01),k=clamp(far,0.,1.),y=(mix(cameraPosition.y,who.y,k)-tree.y)/h,r=.3*h*clamp(1.05-y,0.,1.)+.25,past=smoothstep(1.,1.3,far);if(y<1.05)here*=1.-who.w*(1.-smoothstep(r-.6*past,r+mix(1.2,.3,past),length(b-a*k)));}
   if(here<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(cor.z==0.){c=vec4(fogc(col,w),here);u=vec2(-9.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);return;}
   if(vz<max(.9,cor.z*h*1.1)){gl_Position=vec4(2.,2.,2.,1.);return;}col+=(q-.5)*.09;c=vec4(fogc(col,w),here);u=vec2(cor.x,cor.y*.5+.5);vec2 z=along(w,d*h*cor.z);float zl=min(length(z),cor.z*px*1.5);vec2 e=zl>.01?normalize(z):vec2(0.,-1.);
   float wd=cor.w*wider*px;vec2 sz=vec2(max(zl,wd),max(wd,1.))*full;gl_Position=place(w,e*(cor.x-.5)*sz.x+vec2(-e.y,e.x)*cor.y*sz.y*.5*(own.x==1.?1.:1.25-.85*cor.x),h*(own.x>1.5?0.:.012));}`
  // While a tree goes over from one shape to the next, both of them are drawn. The one that comes takes the dots that the other one leaves,
  // so it never changes at once. `melt` is how much there is of the one that comes, and less than 0 for the one that goes. Leaving out dots
  // costs time, so all other trees are drawn without.
  const both = (vs, fs, o) => [
    mat(vs, fs, o),
    mat(
      vs.replace('void main(){', 'attribute float melt;varying float f;void main(){f=melt;'),
      fs.replace(
        'void main(){',
        'varying float f;void main(){float dots=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));if(f>0.?dots>=f:dots<-f)discard;',
      ),
      o,
    ),
  ]
  // Metres up to which a tree has all of its strokes, and at which the last ones are gone.
  const coat = { value: V3() },
    // Whether the edges in the picture are smooth. Then a tree can give way without a pattern of dots.
    soft = !!document.querySelector('canvas').getContext('webgl2')?.getContextAttributes()?.antialias
  // Trees close by have strokes with soft edges, and the ones far away are plain shapes, which cost much less.
  const rich = both(
    shape,
    `uniform sampler2D brush;uniform vec3 c_lit,c_deep,c_shade;${RELIEF_IN}varying vec2 u;varying vec4 c;${RELIEF}void main(){vec4 b=u.x<-1.?vec4(c.rgb,1.):laidOn(u,c.rgb);float a=u.x<-1.?1.:smoothstep(.4,.7,b.a);
   if(c.a<1.){float dots=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));a*=${soft}?clamp(c.a+(dots-.5)*.25,0.,1.):step(dots,c.a);}if(a<.1)discard;gl_FragColor=vec4(b.rgb,a);}`,
    { u: { coat }, p: { alphaToCoverage: true } },
  )
  const plain = both(shape, `varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,1.);}`, { u: { coat } })
  // Soft edges leave the picture a little see-through, and a pale page would shine round every stroke.
  document.querySelector('canvas').style.background = '#000'
  // Beyond that, where there is little to spare, a tree is two triangles that always face you: a side in the light and one out of it.
  // The snow lies on it in tiers, as long as anybody could tell them apart.
  const mark = both(
    LIGHT +
      `attribute vec4 tree;attribute float sd,larch;varying vec3 a,b;varying vec4 u;void main(){float h=tree.w${SHRUNK};vec3 w=tree.xyz,away=w-cameraPosition;float vz=max(.1,-(viewMatrix*vec4(w,1.)).z);
     vec3 side=normalize(vec3(-away.z,0.,away.x));w+=(side*position.x*(.86+.3*fract(sd*17.))+vec3(0.,position.y,0.))*h;vec3 n=normalize(side*sign(position.z)*.8+vec3(0.,.45,0.)-.5*normalize(vec3(away.x,0.,away.z)));
     float q=fract(sd*7.),s=dot(n,sun),l=smoothstep(-.2,.5,s+(q-.5)*.22)*sunlit(w,max(3.5,h*.45));vec3 white=mix(mix(c_deep,c_shade,smoothstep(-.7,.25,s+n.y*.35)),c_lit,l);white=mix(white,c_warm,l*(1.-l)*1.5);
     vec3 green=mix(c_treeB,c_treeA,l*.62+q*.3)*mix(vec3(.8,1.08,1.02),vec3(1.),.35),haze=mix(green,white,.5);if(larch>.5){green=lamp(vec3(.5,.29,.22),n,0.);white=haze=mix(green,white,.35);}
     float far=.55*smoothstep(260.,1000.,vz);a=fogc(mix(green*.8,haze,far),w);b=fogc(mix(white,haze,far),w);u=vec4(position.xy,smoothstep(7.,16.,foc/vz*h),q);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    `varying vec3 a,b;varying vec4 u;void main(){float tier=fract(u.y*(3.2+u.w)-abs(u.x)*(1.5+u.w)+u.w*3.);gl_FragColor=vec4(mix(a,b,mix(.34,tier*tier*.85+.05,u.z)),1.);}`,
  )
  const marks = [0.16, 0.27, 0.32, 0.1].map((w, kind) => {
    const g = new THREE.InstancedBufferGeometry(),
      low = kind === 3 ? 0.3 : 0.14
    // `z` is which side a corner belongs to.
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, -1, -w, low, -1, 0, 0.03, -1, 0, 1, 1, 0, 0.03, 1, w, low, 1], 3))
    g.setAttribute('larch', new THREE.Float32BufferAttribute(Array(6).fill(kind === 3 ? 1 : 0), 1))
    return g
  })
  const PLAIN = 6, // the level without boughs, and the marks come after it
    MELT = 0.4, // seconds in which one shape goes over into the next
    list = (size) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size)
      a.setUsage(THREE.DynamicDrawUsage)
      return a
    }
  const make = (kind, level) => {
    const { g: whole, solid } = level <= PLAIN ? treeShape(kind, level) : { g: marks[kind], solid: 0 },
      paints = level > PLAIN ? mark : COATS[level] || kind === 3 ? rich : plain
    // The second one is for the trees that are melting.
    return paints.map((paint, i) => {
      const g = i ? new THREE.InstancedBufferGeometry() : whole
      if (i) {
        g.setIndex(whole.index)
        for (const k of Object.keys(whole.attributes)) if (k !== 'tree' && k !== 'sd') g.setAttribute(k, whole.attributes[k])
      }
      const a = list(4),
        b = list(1),
        c = i ? list(1) : null
      g.setAttribute('tree', a)
      g.setAttribute('sd', b)
      if (c) g.setAttribute('melt', c)
      g.instanceCount = 0
      const o = [add(scene, g, paint, 0)]
      // The surfaces of a tree hide much of what is behind them, and a card finds that out sooner if they are drawn without the paint
      // of the strokes. The nearest levels need the paint, because they give way before the camera.
      if (level > 1 && solid && paints === rich) {
        const flat = new THREE.InstancedBufferGeometry()
        flat.setIndex(g.index)
        for (const [k, v] of Object.entries(g.attributes)) flat.setAttribute(k, v)
        flat.setDrawRange(0, solid)
        g.setDrawRange(solid, Infinity)
        o.unshift(add(scene, flat, plain[i], 0))
      }
      return { n: 0, a, b, c, o }
    })
    },
    // The first level is only made when somebody chooses a picture that has it.
    kinds = [0, 1, 2, 3].map((kind) => [...COATS, null].map((_, level) => (level ? make(kind, level) : []))),
    all = kinds.flat(2)
  const stand = (d, x, y, z, h, sd, melt) => {
    if (d.n === most) return
    const i = d.n++,
      to = d.a.array
    to[i * 4] = x
    to[i * 4 + 1] = y
    to[i * 4 + 2] = z
    to[i * 4 + 3] = h
    d.b.array[i] = sd
    if (d.c) d.c.array[i] = melt
  }
  // Trees that stand together are kept together, six numbers for each. The place of a tree decides what kind it is.
  const GROVE = WRAPS ? 64 : 60,
    groves = new Map(),
    fresh = new Set(),
    keyOf = (t) => [t[0], t[2]].map((a) => Math.floor(a / GROVE)).join()
  const plant = (trees) => {
    for (const t of trees) {
      const v = Math.sin(t[0] * 12.99 + t[2] * 78.23) * 43758.5,
        k = v - Math.floor(v),
        key = keyOf(t)
      if (!groves.has(key)) groves.set(key, { box: new THREE.Box3(), trees: [] })
      const grove = groves.get(key)
      fresh.add(grove)
      grove.trees.push(t[0], t[1], t[2], t[3], t[4], (WRAPS ? t[5] : k < 0.05) ? 3 : t[3] < 6 && k < 0.5 ? 2 : k < 0.55 ? 0 : 1)
      for (const y of [0, t[3]]) for (const e of [-3, 3]) grove.box.expandByPoint(V3(t[0] + e, t[1] + y, t[2] + e))
    }
    for (const g of fresh) g.mid = g.box.getBoundingSphere(new THREE.Sphere())
    fresh.clear()
  }
  plant(trees)
  const beyond = WRAPS && wilds(scene)
  const view = new THREE.Frustum(),
    m = new THREE.Matrix4(),
    ball = new THREE.Sphere(),
    spot = V3()
  const seen = []
  let turn = 0
  // Only the trees that are in the picture are drawn, so the ones close by can afford to be rich.
  scene.onBeforeRender = (_, __, cam) => {
    view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    if (WRAPS) beyond(cam)
    for (const d of all) d.n = 0
    const { x, y, z } = cam.position,
      now = performance.now() / 1000,
      // A level ends where the next one has all the strokes that are still to be seen, see `full` in the shader.
      FAR = [...COATS.slice(1, 5).map((c) => Math.min(RICH.strokes, RICH.trees * (1.3 / c) ** (2 / 3))), RICH.strokes, RICH.strokes * 1.4]
    FAR[2] = Math.max(FAR[2], RICH.finest)
    if (RICH.many <= 1) FAR[0] = 0
    else if (!kinds[0][0].length)
      kinds.forEach((k, kind) => {
        k[0] = make(kind, 0)
        all.push(...k[0])
      })
    coat.value.set(RICH.trees, RICH.strokes, RICH.many)
    turn++
    seen.length = 0
    for (const grove of groves.values()) {
      if (!view.intersectsSphere(grove.mid)) continue
      grove.away = grove.mid.center.distanceTo(cam.position) - grove.mid.radius
      if (!WRAPS || grove.away <= TREES) seen.push(grove)
    }
    // The nearest come first, because whatever they hide costs next to nothing after them.
    seen.sort((a, b) => a.away - b.away)
    for (const grove of seen) {
      const { trees } = grove,
        near = grove.away < FAR[1]
      // For each tree: its shape, the one it had before, when it changed, and the last picture that it was in.
      if (grove.state?.length !== (trees.length / 6) * 4) grove.state = new Float64Array((trees.length / 6) * 4).fill(-1)
      const { state } = grove
      for (let j = 0; j < trees.length; j += 6) {
        const a = trees[j],
          b = trees[j + 1],
          c = trees[j + 2],
          h = trees[j + 3],
          sd = trees[j + 4]
        if (near && !view.intersectsSphere(ball.set(spot.set(a, b + h / 2, c), h * 0.62))) continue
        const far = hypot(a - x, b - y, c - z)
        if (WRAPS && far > TREES) continue
        // Where there is little to spare, a wood gets thinner further away. Its trees go one by one, and nobody can run into those.
        if (WRAPS && RICH.wood < 1 && sd > 1 - (1 - RICH.wood) * Math.min(1, Math.max(0, far - 60) / 120)) continue
        // They become marks one by one, and not all along a line.
        const end = RICH.far * (0.85 + 0.3 * ((sd * 13.7) % 1)),
          shapes = kinds[trees[j + 5]],
          i = (j / 6) * 4,
          // More than half of the trees are a little plainer than the others, from 40 m on. The richest picture can spare the most,
          // and gives them none beyond 260 m, where the other pictures have none at all.
          plainer = !WRAPS || sd < 0.4 || far < 40 ? 0 : RICH.many > 1 ? 3 : 1,
          at = (far) => {
            if (far > end) return PLAIN + 1
            const k = FAR.findIndex((d) => far < d)
            return k < 0 ? PLAIN : k < 4 ? Math.min(4, k + plainer) : plainer > 1 && far > 260 ? PLAIN - 1 : k
          }
        // It gets plainer a little later than it would get finer, or one right on the line would go to and fro.
        let level = at(far)
        if (level > state[i]) level = Math.max(state[i], at(far / 1.06))
        // One that was not in the last picture has the right shape at once. Nor does it begin to change while it still does.
        if (state[i + 3] !== turn - 1) state.set([level, level, -1e9], i)
        // Two levels with the same surfaces look the same where one takes over from the other, so nothing has to melt.
        else if (state[i] !== level && FORMS[level] === FORMS[state[i]] && level <= PLAIN) state.set([level, level, -1e9], i)
        else if (state[i] !== level && now - state[i + 2] >= MELT) state.set([level, state[i], now], i)
        state[i + 3] = turn
        const melt = (now - state[i + 2]) / MELT
        if (!(melt < 1)) stand(shapes[state[i]][0], a, b, c, h, sd)
        else {
          stand(shapes[state[i]][1], a, b, c, h, sd, Math.max(0.001, melt))
          stand(shapes[state[i + 1]][1], a, b, c, h, sd, -Math.max(0.001, melt))
        }
      }
    }
    for (const { n, a, b, c, o } of all) {
      for (const one of o) {
        one.geometry.instanceCount = n
        one.visible = n > 0
      }
      for (const e of c ? [a, b, c] : [a, b]) {
        e.clearUpdateRanges()
        e.addUpdateRange(0, n * e.itemSize)
        e.needsUpdate = true
      }
    }
  }
  wood = { shapes: kinds.map((k) => k[4][0].o[0].geometry), groves }
  // Where the ground follows you, no grove belongs to two pieces of it.
  return { plant, fell: (trees) => trees.forEach((t) => groves.delete(keyOf(t))) }
}
// Solid things: a plain shape underneath, and strokes laid over its surface.
export const LIGHT = `vec3 lamp(vec3 col,vec3 n,float em){float l=smoothstep(-.25,.75,dot(n,sun))*basked;vec3 s=col*mix(c_deep,vec3(.75),.35)*1.05;return mix(mix(s,col*mix(vec3(1.),c_lit,.7)*1.06,l),col,em);}`
const SOLID = (at) => [
  LIGHT +
    `attribute vec4 col;varying vec4 c;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);basked=sunlit(w.xyz,3.);c=vec4(fogc(lamp(col.rgb,n,col.a),w.xyz),1.);gl_Position=${at};}`,
  `varying vec4 c;void main(){gl_FragColor=c;}`,
]
const solid = mat(...SOLID('projectionMatrix*viewMatrix*w'))
// The same for the walls of a house, which have planks, stones and rooms behind their windows. `porch` is where its lantern hangs.
const NOWHERE = V3(0, -1e3, 0)
const housed = mat(
  LIGHT +
    `${FACADE_IN}attribute vec4 col,mark;attribute vec2 span;attribute vec3 grain_;uniform vec3 porch;varying vec4 c;void main(){vec4 w=modelMatrix*vec4(position,1.);mat3 r=mat3(modelMatrix);vec3 n=normalize(r*normal);basked=sunlit(w.xyz,9.);c=vec4(fogc(lamp(col.rgb,n,col.a),w.xyz),1.);
  kin=vec4(mark.x,mark.w,1.,smoothstep(-.25,.75,dot(n,sun))*basked);pane=vec4(mark.yz,span);lp=position;ln=normal;lt=grain_;lv=(w.xyz-cameraPosition)*r;pool=lp-porch;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `${FACADE}varying vec4 c;void main(){gl_FragColor=facade(c.rgb);}`,
  { u: { porch: { value: NOWHERE } }, p: { alphaToCoverage: true } },
)
function atHome(_, __, ___, g) {
  housed.uniforms.porch.value = g.userData.porch || NOWHERE
  housed.uniformsNeedUpdate = true
}
// The same, for things that stand in the snow and are thin. It is drawn after the strokes of the snow, which would cover them,
// and a little nearer, as its own strokes are, so that the two sink into the snow together.
const onSnow = mat(...SOLID('place(w.xyz,vec2(0.),.0015*-(viewMatrix*w).z)'), { p: { transparent: true } })
const COATED = [
  LIGHT +
    `attribute vec4 iCol,iPos;attribute vec3 iNor,iTan;attribute vec2 iSize;varying vec2 u;varying vec4 c;void main(){gl_Position=vec4(2.,2.,2.,1.);vec4 w=modelMatrix*vec4(iPos.xyz,1.);vec3 n=normalize(mat3(modelMatrix)*iNor);if(dot(n,cameraPosition-w.xyz)<0.&&iPos.w<2.)return;
  vec3 d=mat3(modelMatrix)*iTan;float vz=-(viewMatrix*w).z;if(vz<max(.9,iSize.x*1.1))return;float px=foc/vz;vec2 z=along(w.xyz,d*iSize.x);float zl=min(length(z),iSize.x*px*1.5);vec2 e=zl>.01?normalize(z):vec2(1.,0.);float r=fract(iPos.w*7.7);
  float ln=iPos.w<2.?max(zl,iSize.y*px):zl*1.15;vec2 sz=vec2(max(ln,2.),max(iSize.y*px,iPos.w<2.?1.2:1.3));basked=sunlit(w.xyz,3.);dither=.3+.4*r;vec3 k=lamp(iCol.rgb,n,iCol.a)+(r-.5)*.09;c=vec4(fogc(k,w.xyz),.96);u=vec2(position.x,position.y*.5+.5);
  gl_Position=place(w.xyz,e*(position.x-.5)*sz.x+vec2(-e.y,e.x)*position.y*sz.y*.5,.03+.002*vz);}`,
  BRUSHF,
]
const coat = mat(...COATED, { p: wet })
// Gives a shape its colour. `em` makes it glow, and `along` is the way that its brush strokes run.
export const tint = (g, c, em = 0, along = [0, 1, 0]) => {
  g = g.index ? g.toNonIndexed() : g
  const n = g.attributes.position.count,
    k = hex(c),
    a = new Float32Array(n * 4),
    w = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    a.set([k.x, k.y, k.z, em], i * 4)
    w.set(along, i * 3)
  }
  g.setAttribute('col', new THREE.BufferAttribute(a, 4))
  g.setAttribute('along', new THREE.BufferAttribute(w, 3))
  g.deleteAttribute('uv')
  return g
}
export const join = (l) => {
  const g = new THREE.BufferGeometry()
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['col', 4],
    ['along', 3],
    // What facade.js paints on a piece. Most things have none of it.
    ...(l.some((b) => b.attributes.mark)
      ? [
          ['mark', 4],
          ['span', 2],
        ]
      : []),
  ]) {
    const a = new Float32Array(l.reduce((n, b) => n + b.attributes.position.count, 0) * s)
    let o = 0
    for (const b of l) {
      if (b.attributes[k]) a.set(b.attributes[k].array, o)
      o += b.attributes.position.count * s
    }
    g.setAttribute(k, new THREE.BufferAttribute(a, s))
  }
  return g
}
// Strokes have a random sequence of their own, so that a new shape never moves anything on the mountain.
let seed = 7
const any = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(any() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export const coatGeo = (g, len, wid, cover = 2.4) => fromRows(shuffle(scatter(g, len, wid, cover)))
// Lays strokes all over a shape, as a list. `wild` is how far they stray from the way that the shape gives them.
export function scatter(g, len, wid, cover, wild = 0.8) {
  const p = g.attributes.position.array,
    c = g.attributes.col.array,
    w = g.attributes.along.array,
    A = V3(),
    B = V3(),
    C = V3(),
    n = V3(),
    t = V3(),
    q = V3(),
    way = V3(),
    out = []
  for (let i = 0; i < p.length; i += 9) {
    A.fromArray(p, i)
    B.fromArray(p, i + 3).sub(A)
    C.fromArray(p, i + 6).sub(A)
    n.crossVectors(B, C)
    const area = n.length() / 2
    if (area < 1e-7) continue
    n.normalize()
    let k = (area * cover) / (len * wid)
    k = Math.floor(k) + (any() < k % 1 ? 1 : 0)
    for (let j = 0; j < k; j++) {
      let u = any(),
        v = any()
      if (u + v > 1) {
        u = 1 - u
        v = 1 - v
      }
      q.copy(A).addScaledVector(B, u).addScaledVector(C, v)
      way.fromArray(w, i)
      if (Math.abs(way.dot(n)) > 0.9 * way.length()) way.set(way.y, way.z, way.x) // the end of a shape has no such way, so any will do
      t.copy(way)
        .addScaledVector(n, -way.dot(n))
        .normalize()
        .applyAxisAngle(n, (any() - 0.5) * wild)
      const z = 0.7 + 0.6 * any(),
        at = (i / 9) * 12
      out.push([q.x, q.y, q.z, any(), n.x, n.y, n.z, t.x, t.y, t.z, c[at], c[at + 1], c[at + 2], c[at + 3], len * z, wid * z])
    }
  }
  return out
}
export function fromRows(out) {
  const h = quadGeo()
  let o = 0
  for (const [k, s] of [
    ['iPos', 4],
    ['iNor', 3],
    ['iTan', 3],
    ['iCol', 4],
    ['iSize', 2],
  ]) {
    const a = new Float32Array(out.length * s)
    out.forEach((r, i) => {
      for (let j = 0; j < s; j++) a[i * s + j] = r[o + j]
    })
    h.setAttribute(k, new THREE.InstancedBufferAttribute(a, s))
    o += s
  }
  h.instanceCount = out.length
  return h
}
// Whatever lies along the ground for a long way, such as a railway with its banks of snow, is in the shadow of a mountain as
// the ground is, and its snow is as blue there.
const shaded = (code) => code.replace(/lamp\((\w+)\.rgb,n,\w+\.a\)/, 'mix(mix($1.rgb*mix(c_deep,vec3(.75),.35)*1.05,mix(c_deep,c_shade,.7),smoothstep(.7,.88,$1.b)),$&,ground(w.xz,0.).z)')
let shadedSolid, shadedCoat
export function inShade(o) {
  shadedSolid ||= mat(...SOLID('projectionMatrix*viewMatrix*w').map(shaded))
  shadedCoat ||= mat(shaded(COATED[0]), COATED[1], { p: wet })
  for (const m of o.children) m.material = m.material === coat ? shadedCoat : m.material === solid ? shadedSolid : m.material
  return o
}
const things = new Set()
// Something with a shader of its own that throws a shadow as well.
export const casts = (mesh) => things.add(mesh)
export function thing(g, coatG) {
  const late = g.userData.onSnow,
    walls = !!g.attributes.mark,
    a = new THREE.Mesh(g, walls ? housed : late ? onSnow : solid),
    b = new THREE.Mesh(coatG, coat),
    o = new THREE.Group()
  a.frustumCulled = b.frustumCulled = false
  a.renderOrder = late ? 24 : 0
  if (walls) {
    g.setAttribute('grain_', g.attributes.along) // the shaders have a function that is called along
    a.onBeforeRender = atHome
  }
  b.renderOrder = 30
  o.add(a, b)
  things.add(a)
  return o
}
// Many copies of one plain shape in a single go, for things that are too far away for strokes. Each has a place, a way that it is
// turned and a tilt, and whatever is below the middle of the shape can be stretched, so that a pylon can be of any height.
export function copies(scene, shape, max) {
  const g = new THREE.InstancedBufferGeometry(),
    [at, how] = ['at', 'how'].map((k, i) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * (4 - 2 * i)), 4 - 2 * i)
      a.setUsage(THREE.DynamicDrawUsage)
      return g.setAttribute(k, a) && a
    })
  for (const k of ['position', 'normal', 'col']) g.setAttribute(k, shape.attributes[k])
  g.instanceCount = 0
  const o = add(
    scene,
    g,
    mat(
      LIGHT +
        `attribute vec4 col,at;attribute vec2 how;varying vec4 c;void main(){float ct=cos(how.x),st=sin(how.x),cy=cos(at.w),sy=sin(at.w);mat3 m=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,ct,st,0.,-st,ct);
   vec3 p=position;if(p.y<0.)p.y*=how.y;vec3 w=at.xyz+m*p;basked=sunlit(w,3.);c=vec4(fogc(lamp(col.rgb,normalize(m*normal),col.a),w),1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying vec4 c;void main(){gl_FragColor=c;}`,
    ),
    0,
  )
  return {
    begin: () => (g.instanceCount = 0),
    put(x, y, z, yaw, tilt = 0, stretch = 1) {
      const i = g.instanceCount
      if (i === max) return
      g.instanceCount++
      at.setXYZW(i, x, y, z, yaw)
      how.setXY(i, tilt, stretch)
    },
    end() {
      o.visible = g.instanceCount > 0
      for (const a of [at, how]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, g.instanceCount * a.itemSize)
        a.needsUpdate = true
      }
    },
    count: () => g.instanceCount,
  }
}
// The shadow only ever makes the snow as dark as shade is, however many parts of the body lie over one another.
const DARKEN = {
  ...wet,
  blending: THREE.CustomBlending,
  blendEquation: THREE.MinEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
}
// Where the shadow of a corner falls, for a body that is there as much as `on` says, and how it fades between two distances. `high` is how far
// up it fades. The light goes on down from the corner until it meets the snow, and every corner has to stay on its own ray: one that was put
// anywhere else pulled the shadow out into a big triangle, which came and went with every hollow and edge. On firm snow it comes further forward,
// so that it also lies on what `grooves` puts on top. `up` is how high the corner is over the snow, and `fall` how far the light goes down. Where
// the hill falls away nearly as steeply as the light, that would be for ever, so the shadow fades before.
const onSnowOf = (
  w,
  on,
  reach,
  high = '9.,2.',
) => `vec3 w=${w},d=vec3(sun.x,0.,sun.z)/max(sun.y,.36);d.y=1.;float y=hgt(w.xz),up=max(0.,w.y-y),a=0.,over=up,fall=0.,under=up;w.y=y+up;
  for(float i=1.;i<8.&&under>0.;i++){a=fall;over=under;fall=up*i*(.33+.04*i);vec3 q=w-d*fall;under=q.y-hgt(q.xz);}
  if(under<0.){float b=fall;for(int i=0;i<2;i++){fall=mix(a,b,over/(over-under));vec3 q=w-d*fall;float h=q.y-hgt(q.xz);if(h>0.){a=fall;over=h;}else{b=fall;under=min(h,-1e-4);}}}
  lies=vec4(w-d*fall,.15+.03*fall);vec4 k=ground(lies.xz,0.);float lit=k.z*${on}*smoothstep(${high},up)*smoothstep(${reach},distance(w,cameraPosition))*smoothstep(4.,2.6,fall/max(up,.1));
  dark=vec4(fogc(mix(c_deep,c_shade,.55),lies.xyz),lit);gl_Position=place(lies.xyz+vec3(0.,.02,0.),vec2(0.),.12+.4*k.w+.08*fall);`
// Between two corners of which one is on this side of an edge and the other far below it, the shadow hangs in the air or runs through the
// hill. There is none to be seen there.
const LAID = `varying vec4 dark,lies;`,
  LIES = `${COMMON}${LAID}void main(){float lit=dark.a*smoothstep(2.,1.,abs(lies.y-hgt(lies.xz))/lies.w);if(lit<=0.)discard;gl_FragColor=vec4(mix(vec3(1.),dark.rgb,lit),1.);}`
// The shadow of something that flies, which is too quick for the picture that everything else has its shadow in. Put it where the thing is.
let flown
export function shadowOf(g) {
  const m = new THREE.Mesh(
    g,
    (flown ||= mat(
      `${LAID}void main(){${onSnowOf('(modelMatrix*vec4(position,1.)).xyz', '1.', '620.,400.', '70.,20.')}}`,
      LIES,
      { p: DARKEN },
    )),
  )
  m.frustumCulled = false
  m.renderOrder = 23
  return m
}
// One body whose parts move, for you and your friends: `g` is a shape from body.js, and the plainer `plain` throws the shadow.
export const CLOTHES = { cloth: { value: 1 } } // 0 leaves out the folds, for a machine that has enough to do
export function figure(g, plain, bones, dyes) {
  const u = { ...CLOTHES, bone_: { value: bones }, dye: { value: dyes.map(hex) }, bag: { value: 1 } },
    who = `uniform mat4 bone_[${bones.length}];uniform vec3 dye[${dyes.length}];uniform float bag;float bagged(){return bag;}mat3 turn;vec3 spot;${LAID}
mat4 bone(int b){return bone_[b];}vec3 joint(int b){return bone_[b][3].xyz;}vec3 paintOf(int d){return dye[d];}
`,
    o = new THREE.Group(),
    part = (geo, order, vs, fs, p) => {
      const m = new THREE.Mesh(
        geo,
        mat(
          `${who}${order === 24 ? '#define CLOSE\n' : ''}${BODY}void main(){turn=mat3(modelMatrix);spot=modelMatrix[3].xyz;${vs}}`,
          fs,
          { u, p },
        ),
      )
      m.frustumCulled = false
      m.renderOrder = order
      o.add(m)
    }
  // It is drawn after the strokes of the snow, so that they do not cover the skis.
  part(g, 24, `body();gl_Position=place(at,vec2(0.),.05);`, COMMON + CLOTH, { transparent: true })
  part(plain, 23, `body();${onSnowOf('at', '1.', '90.,50.')}`, LIES, DARKEN)
  o.wear = (dyes, bag = true) => {
    u.dye.value = dyes.map(hex)
    u.bag.value = bag ? 1 : 0
  }
  return o
}
// Something drawn on a canvas, hung in the world under the same light as everything else. What is on a `sign` has to be read, so no
// shade and no night makes it dark.
// The paint of a board is drawn a little nearer than it is, and more so from far away, where it would lie over the words on it.
const NEARER = 'float far=distance(w.xyz,cameraPosition);w.xyz=mix(w.xyz,cameraPosition,min(.5,.12/far+.006));'
const hung = new WeakMap()
export function poster(canvas, w, h, sign = false) {
  // What hangs in two places is only once on the graphics card.
  const map = hung.get(canvas) || new THREE.CanvasTexture(canvas)
  hung.set(canvas, map)
  map.anisotropy = sign ? 16 : 8 // the painter takes as much as there is
  const m = mat(
    LIGHT +
      `varying vec2 v;varying vec4 k;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);vec3 l=lamp(vec3(1.),normalize(mat3(modelMatrix)*normal),.25);${sign ? 'l=max(l,vec3(.84,.84,.88));' : ''}k=vec4(fogc(l,w.xyz),1.);${sign ? '' : NEARER}gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform sampler2D map;varying vec2 v;varying vec4 k;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*k.rgb,c.a);}`,
    { u: { map: { value: map } }, p: sign ? { transparent: true } : wet },
  )
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
  o.renderOrder = sign ? 32 : 31
  return o
}
// The windows of a cabin. They let through whoever stands behind them, and show more of the sky the flatter they are seen, with a pale streak or two
// where they catch the light.
let clear = null
export function glass(g) {
  clear ??= mat(
    `varying vec3 n,w,l;void main(){vec4 p=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;w=p.xyz;l=position;gl_Position=projectionMatrix*viewMatrix*p;}`,
    COMMON +
      `varying vec3 n,w,l;void main(){vec3 v=normalize(w-cameraPosition),m=normalize(n);float a=1.-abs(dot(v,m));vec3 r=reflect(v,m);vec3 sky=mix(c_low,c_mid,smoothstep(0.,.6,abs(r.y)));float k=fract((l.x+l.z+l.y*.55)*.62);float s=smoothstep(.1,.14,k)*smoothstep(.26,.22,k)+.6*smoothstep(.3,.32,k)*smoothstep(.37,.35,k);gl_FragColor=vec4(fogc(mix(sky,c_lit,.35*s),w),.17+.5*a*a*a+.25*s);}`,
    { p: wet },
  )
  const o = new THREE.Mesh(g, clear)
  o.renderOrder = 31
  return o
}
export function coatOnly(g) {
  const b = new THREE.Mesh(g, coat)
  b.frustumCulled = false
  b.renderOrder = 30
  return b
}
// Everybody else, near and far, in a few goes. Where the parts of a body are comes from a picture with a row for each pose: the first ones
// are poses that anybody can take, and two of them can be blended, and the others belong to whoever is close by. Another picture has a
// row of colours for each look. `kinds` has the shapes of each kind of rider, from the finest to the plainest. Everyone is the same
// body at every distance, so nobody changes when they come near.
const LEVELS = [16, 70, 220] // metres. From here on the next plainer shape is enough, when `near` in quality.js is 1.
const FAR = 1450 // metres. Nobody is drawn beyond this.
export function riders(scene, kinds, { max, poses, looks }) {
  const wide = BONES * 4, // three rows of a matrix for each part, and after them the place of each once more
    data = new Float32Array(poses * wide * 4),
    T = new THREE.DataTexture(data, wide, poses, THREE.RGBAFormat, THREE.FloatType),
    paints = new Uint8Array(looks * DYES.length * 4),
    P = new THREE.DataTexture(paints, DYES.length, looks),
    u = { ...CLOTHES, bones: { value: T }, dyes: { value: P } },
    sphere = new THREE.Sphere(new THREE.Vector3(), 1.6),
    seen = new THREE.Frustum(),
    eye = new THREE.Vector3(),
    all = []
  T.needsUpdate = P.needsUpdate = true
  const who = (
      define,
    ) => `uniform highp sampler2D bones;uniform sampler2D dyes;attribute vec4 iAt,iHow,iRow;mat3 turn;vec3 spot;varying float there;${LAID}
mat4 row_(int b,float r){int y=int(r+.5);b*=3;return transpose(mat4(texelFetch(bones,ivec2(b,y),0),texelFetch(bones,ivec2(b+1,y),0),texelFetch(bones,ivec2(b+2,y),0),vec4(0.,0.,0.,1.)));}
mat4 bone(int b){mat4 m=row_(b,iRow.x);return iRow.z>0.?m*(1.-iRow.z)+row_(b,iRow.y)*iRow.z:m;}
vec3 joint(int b){b+=${BONES * 3};vec3 p=texelFetch(bones,ivec2(b,int(iRow.x+.5)),0).xyz;return iRow.z>0.?mix(p,texelFetch(bones,ivec2(b,int(iRow.y+.5)),0).xyz,iRow.z):p;}
vec3 paintOf(int d){return texelFetch(dyes,ivec2(d,int(iHow.w+.5)),0).rgb;}
float bagged(){return texelFetch(dyes,ivec2(0,int(iHow.w+.5)),0).a;}
void stand(){there=iRow.w;spot=iAt.xyz;vec3 n=vec3(iHow.x,sqrt(max(.01,1.-dot(iHow.xy,iHow.xy))),iHow.y),f=vec3(sin(iAt.w),0.,cos(iAt.w));f=normalize(f-n*dot(f,n));float c=cos(iHow.z),s=sin(iHow.z);turn=mat3(cross(n,f),n,f)*mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
${define}
${BODY}`,
    // Whoever comes and goes does so as a grid of dots, as the trees do.
    fading = `varying float there;void veil(){if(there<1.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>=there)discard;}`
  const level = (shape, order, define, vs, fs, p) => {
    const g = new THREE.InstancedBufferGeometry()
    for (const k of ['position', 'normal', 'col']) g.setAttribute(k, shape.attributes[k])
    g.setIndex(shape.index)
    const parts = ['iAt', 'iHow', 'iRow'].map((k) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(k, a)
      return a
    })
    g.instanceCount = 0
    const o = add(scene, g, mat(who(define) + `void main(){stand();${vs}}`, fs, { u, p, near: true }), order)
    o.visible = false
    const l = { g, parts, o }
    all.push(l)
    return l
  }
  // Whoever is far away is never thinner than the screen can show, or they would flicker, and seem to come and go as the view turns.
  const SHOW = `body();float vz=-(viewMatrix*vec4(spot,1.)).z;at+=mat3(r0,r1,cross(r0,r1))*nq*max(0.,.75*vz/foc-.045)*smoothstep(60.,140.,vz);gl_Position=place(at,vec2(0.),.05+.006*max(0.,vz-20.));`,
    SHADE = `body();${onSnowOf('at', 'there', '170.,110.')}`,
    PAINT = COMMON + fading + CLOTH.replace('void main(){', 'void main(){veil();'),
    ranks = kinds.map(([fine, plain, far, dots]) => [
      level(fine, 24, '#define CLOSE', SHOW, PAINT, { transparent: true }),
      level(plain, 24, '#define CLOSE', SHOW, PAINT, { transparent: true }),
      ...[far, dots].map((shape) =>
        level(shape, 24, '#define FAR', SHOW, PAINT.replace('precision highp int;', 'precision highp int;\n#define FAR\n'), {
          transparent: true,
        }),
      ),
      ...[plain, far].map((shape) => level(shape, 23, '', SHADE, LIES, DARKEN)),
    ])
  const one = ({ g, parts: [a, b, c] }, o) => {
    const i = g.instanceCount
    if (i === max) return
    g.instanceCount++
    a.setXYZW(i, o.x, o.y, o.z, o.yaw)
    b.setXYZW(i, o.n[0], o.n[2], o.roll, o.look)
    c.setXYZW(i, o.row, o.next, o.blend, o.there)
  }
  let changed = false
  const project = new THREE.Matrix4()
  return {
    // Keeps a pose in a row, given as the matrices of its parts.
    pose(row, matrices) {
      const to = row * wide * 4
      for (let b = 0; b < BONES; b++) {
        const e = matrices[b].elements
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) data[to + b * 12 + r * 4 + k] = e[k * 4 + r]
        for (let r = 0; r < 3; r++) data[to + (BONES * 3 + b) * 4 + r] = e[12 + r]
      }
      changed = true
    },
    // Keeps the colours of a look, as loadout.js gives them, and whether there is a bag.
    look(row, dyes, bag = true) {
      dyes.forEach((c, i) => {
        const v = hex(c)
        paints.set([v.x * 255, v.y * 255, v.z * 255, bag ? 255 : 0], (row * DYES.length + i) * 4)
      })
      P.needsUpdate = true
    },
    // Begins a new picture, as `cam` sees it.
    begin(cam) {
      for (const { g } of all) g.instanceCount = 0
      seen.setFromProjectionMatrix(project.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      eye.copy(cam.position)
    },
    // Whether anything of a person at a place can be in the picture: 2 for the body, 1 for only the shadow, and 0 for nothing. `about` is
    // how many metres round them count as the body.
    sees(x, y, z, about = 1.6) {
      sphere.center.set(x, y + 0.9, z)
      const far = sphere.center.distanceTo(eye)
      if (far > FAR) return 0
      sphere.radius = about
      if (seen.intersectsSphere(sphere)) return 2
      sphere.radius = 14
      return far < 170 && seen.intersectsSphere(sphere) ? 1 : 0
    },
    // Draws somebody: { x, y, z, yaw, n, roll, kind, look, row, next, blend, there }.
    put(o) {
      const what = this.sees(o.x, o.y, o.z)
      if (!what) return
      const far = sphere.center.distanceTo(eye),
        fine = far / RICH.near,
        rank = ranks[o.kind || 0]
      if (what === 2) one(rank[fine < LEVELS[0] ? 0 : fine < LEVELS[1] ? 1 : fine < LEVELS[2] ? 2 : 3], o)
      if (far < 170) one(rank[fine < 30 ? 4 : 5], o)
    },
    end() {
      if (changed) T.needsUpdate = true
      changed = false
      for (const { g, parts, o } of all) {
        o.visible = g.instanceCount > 0
        for (const a of parts) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, g.instanceCount * 4)
          a.needsUpdate = o.visible
        }
      }
    },
    count: () => all.map(({ g }) => g.instanceCount),
  }
}
// The lamps of the floodlights, each one a bright spot with a soft ring of light round it. From far away they are small dots. `spots` are
// [x, y, z], one after another, and can be changed at any time.
export function halos(scene, spots) {
  const g = quadGeo(),
    a = new THREE.InstancedBufferAttribute(spots, 3)
  g.setAttribute('head', a)
  g.instanceCount = spots.length / 3
  const o = add(
    scene,
    g,
    mat(
      `attribute vec3 head;varying vec2 u;varying float k;void main(){gl_Position=vec4(2.,2.,2.,1.);float vz=-(viewMatrix*vec4(head,1.)).z;if(vz<.5)return;float r=max(2.4*foc/vz,3.);k=power*exp(-pow(vz/${HAZE}.,1.35))*smoothstep(1.,6.,vz);u=vec2(position.x*2.-1.,position.y);gl_Position=place(head,u*r,.6);}`,
      `varying vec2 u;varying float k;void main(){float d=length(u);if(d>1.)discard;float s=1.-d;gl_FragColor=vec4((vec3(1.,.8,.5)*s*s*s*.75+vec3(1.,.95,.82)*smoothstep(.24,.12,d))*k,0.);}`,
      { p: { ...COAT, polygonOffset: false } },
    ),
    31,
  )
  return () => {
    o.visible = U.power.value > 0
    a.needsUpdate = true
  }
}
// The snow that flies off the skis. Whoever throws a bit of it says where, how fast, how big and for how long, and the graphics card works out
// its way through the air from that, so thousands of them cost the processor nothing. There are three kinds:
//   0  a fleck, which is one dab of paint that flies on and falls
//   1  a cloud of the finest snow. The air stops it almost at once, so it hangs where it was thrown, spreads out and frays. The sun lights
//      one side of it, and the other is in the shade
//   2  a handful of grains, stretched along the way that they fly, which comes apart as it goes. Many of them make a sheet of powder
// `now` counts the seconds by which they age. `seen` is the chest of whoever plays: what comes between it and the eye is thin.
export const FLY = [
  [1.3, 8], // how much the air holds each kind back, and how hard it falls, in metres a second every second
  [2.9, 1.1],
  [1.9, 6.5],
]
export function dabs(scene, max, order) {
  const g = quadGeo(),
    parts = ['from', 'way', 'born'].map((k, i) => {
      const n = [4, 4, 4][i],
        a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(k, a)
      return a
    }),
    now = { value: 0 },
    seen = { value: new THREE.Vector3() }
  g.instanceCount = 0
  const o = add(
    scene,
    g,
    mat(
      `attribute vec4 from,way,born;uniform float now;uniform vec3 seen;varying vec2 u;varying vec4 c;varying vec3 lamp;varying float kind,high,f,seed;
   const vec2 FLY[3]=vec2[3](${FLY.map(([k, g]) => `vec2(${k.toFixed(2)},${g.toFixed(2)})`)});
   void main(){gl_Position=vec4(2.,2.,2.,1.);float age=now-born.x;if(age<0.||age>=born.y)return;f=age/born.y;kind=born.z;seed=way.w;int n=int(kind+.5);float size=from.w,tone=born.w,k=FLY[n].x,e=exp(-k*age),fall=FLY[n].y/k;
   vec3 v=way.xyz*e;v.y-=fall*(1.-e);vec3 p=from.xyz+way.xyz*(1.-e)/k;p.y-=fall*(age-(1.-e)/k);float hold=1.;
   if(n==1){size*=.55+2.5*sqrt(f);p.xz+=.25*age*vec2(sin(seed*40.+age*1.7),cos(seed*57.+age*1.3));p.y=max(p.y,hgt(p.xz)+.16*size);}
   float vz=-(viewMatrix*vec4(p,1.)).z;if(vz<1.2)return;float px=foc/vz;
   if(n>0){vec3 l=seen-cameraPosition,q=p-cameraPosition;float far=length(l),t=dot(q,l)/far;if(t>0.&&t<far+.3)hold=mix(.16,1.,smoothstep(.35,1.5,length(q-l*t/far)*far/max(t,1.)-size*.2));}
   vec2 z=along(p,v*.2);float l=length(z);vec2 d=l>.001?z/l:vec2(1.,0.),sz;
   if(n==0)sz=vec2(size*(1.5-.6*f)+length(v)*.008,size*(.8-.3*f))*px;else if(n==1){d=vec2(cos(seed*6.28),sin(seed*6.28));sz=vec2(size)*px;}else sz=vec2(size*(1.+.9*f)*px+l*.45,size*(.75+1.1*f)*px);
   sz=max(sz,vec2(1.));u=vec2(position.x,position.y);vec2 o=d*(position.x-.5)*sz.x+vec2(-d.y,d.x)*position.y*sz.y*.5;
   high=1.;if(n==1)high=(p.y+dot(vec3(o/px,0.)*mat3(viewMatrix),vec3(0.,1.,0.))-hgt(p.xz))/size;
   // The light on it: how much sun there is at this place, and from which side it comes in the picture.
   vec3 s=(viewMatrix*vec4(sun,0.)).xyz;lamp=vec3(dot(s.xy,d),dot(s.xy,vec2(-d.y,d.x)),s.z);float lit=n==0?glow:ground(p.xz,1.).z;
   c=n==0?vec4(mix(mix(c_deep,c_shade,smoothstep(0.,.5,tone)),c_lit,smoothstep(.45,1.,tone)*(.35+.65*glow)),.95*(1.-f*f*f*f)):vec4(lit,tone,0.,(n==1?.68:.95)*hold*smoothstep(0.,n==1?.1:.03,f));c.a*=smoothstep(1.2,4.,vz);gl_Position=place(p,o,.05);}`,
      `uniform sampler2D brush,nT;uniform vec3 c_lit,c_shade,c_deep;varying vec2 u;varying vec4 c;varying vec3 lamp;varying float kind,high,f,seed;
   void main(){vec4 b=texture2D(brush,vec2(u.x,u.y*.5+.5));if(kind<.5){gl_FragColor=vec4(c.rgb+(b.r-.5)*.09,b.a*c.a);return;}
   vec2 q=vec2(u.x*2.-1.,u.y);float a,light;
   if(kind<1.5){float r=length(q);if(r>1.)discard;
    // Lumps in it that turn over slowly. Where they are thin it frays first.
    vec2 at=q*.085+seed*7.3;vec4 m=texture2D(nT,at+f*.03),k=texture2D(nT,q*.24+seed*3.1-f*.05);float lump=(m.z-.5)*1.5+(k.z-.5)*.8+(k.w-.5)*.35,thick=1.-r*r+lump*.9-.75*f;
    a=smoothstep(0.,.75,thick)*(1.-f)*(1.-.35*f)*smoothstep(-.02,.3,high);
    vec3 up=normalize(vec3(q*1.05+(m.xy-.5)*1.3+(k.xy-.5)*.9,.55));light=.56+.5*dot(up,lamp)+.22*lump;light+=.35*max(0.,-lamp.z)*(1.-smoothstep(0.,.8,thick));}
   else{float thin=1.-abs(q.y),ends=smoothstep(0.,.25,u.x)*smoothstep(1.,.55,u.x);vec2 at=vec2(u.x*.5,q.y*.34)+seed*5.7;float grain=texture2D(nT,at*1.9).z*.55+texture2D(nT,at*.6+.3).w*.6;
    a=smoothstep(.52+.36*f,.66+.36*f,grain+.5*thin*ends)*smoothstep(0.,.35,thin)*ends*(1.-f*f);light=.22+1.1*(grain-.5)+.35*lamp.y*q.y+.55*c.y+.2*f;}
   if(a<.01)discard;light=clamp(light,0.,1.)*c.x;gl_FragColor=vec4(mix(mix(c_deep,c_shade,.55+.45*smoothstep(0.,.35,light)),c_lit,smoothstep(.18,.85,light))+(b.r-.5)*.04,a*c.a);}`,
      { u: { now, seen }, p: wet },
    ),
    order,
  )
  let i = -1,
    till = 0 // when the last of them is gone
  return {
    now,
    seen,
    get flying() {
      return till > now.value
    },
    // `p` and `d` have x, y and z. A `tone` near 0 is dark, and for a fleck it is stone.
    put(p, d, size, life, kind, tone) {
      i = (i + 1) % max
      const [from, way, born] = parts
      from.setXYZW(i, p.x, p.y, p.z, size)
      way.setXYZW(i, d.x, d.y, d.z, Math.random())
      born.setXYZW(i, now.value, life, kind, tone)
      for (const a of parts) {
        a.addUpdateRange(i * 4, 4)
        a.needsUpdate = true
      }
      g.instanceCount = Math.max(g.instanceCount, i + 1)
      till = Math.max(till, now.value + life)
    },
    step(dt) {
      now.value += dt
      o.visible = till > now.value
      if (!o.visible && g.instanceCount) {
        // There is nothing left of them, so the count begins afresh, and nobody can ski for so long that it gets coarse.
        i = -1
        g.instanceCount = now.value = till = 0
      }
    },
  }
}
// The tracks that people leave in the snow. Each piece joins two spots, as `mark` in tracks.js gives them: two bands beside the middle of
// the way, each with a trough and a bank of what was pushed out of it. Everything between the two spots is blended, so a snowplough
// widens and a skid begins without a corner. The oldest pieces fade to make room for new ones, and `now` is the time that they all fade by.
// They write their depth, because a bank stands in front of the trench behind it when you look along the snow. The banks
// sink flat within some seconds and a newer track lies nearer, so that it cuts through the ones that it crosses.
export function tracks(scene, max, order) {
  const across = [-1, -0.83, -0.72, -0.56, -0.32, 0, 0.32, 0.56, 0.72, 0.83, 1],
    g = new THREE.InstancedBufferGeometry(),
    at = [],
    ix = []
  across.forEach((q, i) => {
    at.push(0, q, 0, 1, q, 0)
    if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2)
  })
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(ix)
  const parts = ['a0', 'b0', 'a1', 'b1', 'made'].map((k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(k, a)
    return a
  })
  g.instanceCount = 0
  const now = { value: 0 },
    ring = { value: new THREE.Vector2(-1, max) } // the newest piece, and how many there may be
  // How high the snow lies `q` metres from the middle: the troughs are below nothing and the banks above it. Its edges are never sharper
  // than a dot of the screen, `px` metres wide, or they would show as a row of dots.
  // Deep snow falls in at the edges of a track, and what flew out of it lies beside it in clods: `rim` is how far to the sides that reaches.
  const BANK = `float rim(vec4 s){return s.y+.1+.16*(s.y-s.x)+1.05*s.z+2.6*max(0.,s.z-.08);}float px;float bank(float q,vec4 s,float n){float a=abs(q),w=s.y-s.x,d=s.z,e=max(.012+.01*n+.1*w,.9*px),t=smoothstep(s.x-e,s.x+e,a)*(1.-smoothstep(s.y-e,s.y+e,a)),r=max(.03+.12*w+.42*d,1.3*px),k=a-s.y-r*.75,i=s.x-a-r*.5,side=1.+s.w*sign(q);
   return d*(-t+.9*side*(.45+1.1*n)*exp(-k*k/(r*r*.42))+.3*step(.05,s.x)*exp(-i*i/(r*r*.4)));}`
  add(
    scene,
    g,
    mat(
      `attribute vec4 a0,b0,a1,b1,made;uniform float now;uniform vec2 ring;varying vec2 w,r,run;varying vec4 s;varying float across,on,lit,vz,icy_;${BANK}
   void main(){gl_Position=vec4(2.,2.,2.,1.);float age=now-made.x;on=smoothstep(0.,max(.01,made.y*.4),made.y-age)*smoothstep(0.,.2,mod(float(gl_InstanceID)-ring.x-1.+ring.y,ring.y)/ring.y);if(on<=0.)return;
   vec4 a=mix(a0,a1,position.x),b=mix(b0,b1,position.x);icy_=iceAt(a.xy);vz=-(viewMatrix*vec4(a.x,hgt(a.xy),a.y,1.)).z;if(vz<-3.||vz>420.)return;vz=max(1.,vz);
   s=vec4(a.zw,b.zw);r=normalize(b.xy);vec4 gd=ground(a.xy,0.);float ny=sqrt(max(.02,1.-dot(gd.xy,gd.xy)));
   // How much snow a dot of the screen covers from one side of the track to the other. It is far more where the track crosses a slope that is
   // seen from low down, and a line thinner than that would fall apart into dots.
   vec3 l=normalize(vec3(r.x,-dot(gd.xy,r)/ny,r.y)),e=normalize(vec3(a.x,hgt(a.xy),a.y)-cameraPosition);px=vz/foc/max(.08,length(l-e*dot(l,e)));float q=across=position.y*max(rim(s),1.3*px);run=vec2(made.z+position.x*made.w,q);w=a.xy+r*q;on*=smoothstep(420.,240.,vz);
   lit=gd.z*smoothstep(.1,.46,dot(vec3(gd.x,ny,gd.y),sun));
   // A bank that is lower than a few dots stands up for nobody, and its far side would only shine through the near one here and there.
   float up=max(0.,bank(q,s,.5))*smoothstep(60.,25.,vz)*smoothstep(.9,.3,px/s.z)*exp(-age*.25);gl_Position=place(vec3(w.x,hgt(w)+.012+up,w.y),vec2(0.),.03+.002*vz+.04/(1.+age*.1));}`,
      COMMON +
        `varying vec2 w,r,run;varying vec4 s;varying float across,on,lit,vz,icy_;${BANK}
   void main(){float loose=smoothstep(.07,.16,s.z)*smoothstep(50.,12.,vz),q=across+sign(across)*loose*smoothstep(.1,s.y,abs(across))*((vn(w*2.3)-.5)*.13+(vn(w*8.)-.5)*.1+(vn(w*21.)-.5)*.04);px=length(vec2(dFdx(across),dFdy(across)));float wide=s.y-s.x,close=smoothstep(60.,8.,vz),soft=smoothstep(.04,.11,s.z),plain=mix(.5,1.,smoothstep(.003,.024,s.z)),skid=smoothstep(.12,.5,wide);
   // Snow that has been pushed aside lies in lumps, and what has slid over it leaves streaks along the way.
   float n=mix(.5,vn(w*3.6)*.55+vn(w*13.)*.45,close),streak=mix(.5,vn(vec2(run.y*42.,run.x*1.7))*.6+vn(vec2(run.y*95.,run.x*3.))*.4,close*skid);
   float e=max(.01,px*.6),h=bank(q,s,n),dh=(bank(q+e,s,n)-bank(q-e,s,n))/(2.*e)+(streak-.5)*.4*skid,to=dot(r,sun.xz),tilt=to*dh;
   // The side of a trench that is towards the sun throws its shadow into it.
   float steep=max(.12,sun.y)/max(.05,abs(to)),reach=min(1.9*s.z/steep,.6),dark=0.;for(int i=1;i<5;i++){float t=reach*float(i)*.25;dark=max(dark,bank(q+sign(to)*t,s,.5)-h-t*steep);}dark=smoothstep(0.,.35*s.z,dark)*lit;
   float fine=smoothstep(3.,8.,wide/px),lo=smoothstep(0.,-mix(1.,.7,fine)*s.z,h),hi=smoothstep(.06*s.z,mix(.8,.42,fine)*s.z,h),sun1=clamp(lit*(1.-dark),0.,1.);
   vec3 blue=mix(c_deep,c_shade,.4+.4*n),low=mix(blue,c_lit,clamp(sun1*(mix(.52,.3,soft)-tilt*.9+(streak-.5)*.7*skid),0.,1.)),up=mix(mix(c_deep,c_shade,.85),c_lit,clamp(sun1*(.88-tilt*1.1+(n-.5)*.3),0.,1.));up=mix(up,c_warm,.15*sun1*n);low=mix(low,c_deep,dark*.45*soft);
   // The floor of a trough is broken snow, with a groove from each ski in it.
   if(loose>0.){float g=(abs(across)-.17)/.06,crumbs=vn(w*9.)*.6+vn(w*23.)*.4;low=mix(low,mix(c_shade,c_lit,clamp(sun1*.5+.42*crumbs,0.,1.)),loose*(.12+.6*smoothstep(.45,.75,crumbs)));low=mix(low,c_deep,.3*loose*exp(-g*g));}
   float side=clamp(abs(tilt)*.9,0.,.6)*(1.-lo)*(1.-hi),a=max(max(lo*mix(.62,.9,soft),hi*mix(.8,.95,soft)),max(side,dark*.7*soft))*plain;
   // Far away the bands are thinner than a dot of the screen, and only their tone is left.
   // A single line is far thinner than what it is painted on.
   float thin=smoothstep(5.,2.2,wide/px),only=s.x<.05?smoothstep(s.y+max(.05,1.3*px),s.y,abs(across)):1.;a=mix(a,min(.6,2.2*wide/max(px*1.3,s.y))*mix(.5,.8,soft)*plain*only,thin);vec3 c=mix(mix(low,up,clamp(hi+side*(1.-lo),0.,1.)),blue,thin);
   a*=on*smoothstep(1.,.86,abs(across)/max(rim(s),1.3*px));// Clods beside the track, each with a lit side and a dark one.
   if(loose>0.){float past=smoothstep(s.y+.04,s.y+.16,abs(q)),lies=smoothstep(rim(s),s.y+.1,abs(across))*(1.+.7*s.w*sign(q))*loose*on,at=vn(w*7.5+3.)+.35*vn(w*17.),lump=past*smoothstep(1.06-.3*lies,1.12-.3*lies,at)*step(.01,lies);
    if(lump>0.){float dx=vn(w*7.5+3.+sun.xz*.35)+.35*vn(w*17.+sun.xz*.8)-at;c=mix(c,mix(mix(c_deep,c_shade,.8),c_lit,clamp(lit*(.55-dx*2.4),0.,1.)),lump);a=max(a,.85*lump);}}
   // Ice does not give way. Each edge only scratches a thin line into it, and one that slides sideways scrapes it a little.
   if(icy_>0.){float half_=max(.011,.75*px),line=smoothstep(half_*1.6,half_*.4,abs(abs(across)-(s.x+s.y)*.5))*min(1.,.014/half_)*(1.-skid),scrape=skid*smoothstep(s.x-.02,s.x+.02,abs(across))*smoothstep(s.y+.02,s.y-.02,abs(across))*smoothstep(.35,.7,streak);
    c=mix(c,mix(c_shade,c_deep,.25),icy_);a=mix(a,on*(.42*line+.2*scrape),icy_);}
   if(a<.01)discard;gl_FragColor=vec4(fogc(c,vec3(w.x,cameraPosition.y,w.y)),a);}`,
      { u: { now, ring }, p: { transparent: true } },
    ),
    order,
  )
  let i = -1,
    most = max,
    total = 0
  return {
    now,
    count: () => g.instanceCount,
    total: () => total, // how many there have been since the beginning
    // How many pieces there may be, which is less than there is room for on a machine that has enough to do.
    limit(n) {
      most = ring.value.y = Math.min(max, n)
      g.instanceCount = Math.min(g.instanceCount, most)
    },
    // `slot` is the number of a piece whose place this one takes, or less than 0 for a new one. The answer is the number that it has.
    put(from, to, born, life, run, long, slot = -1) {
      if (slot < 0 || slot >= most) {
        slot = ring.value.x = i = (i + 1) % most
        total++
      }
      const [a0, b0, a1, b1, made] = parts
      a0.setXYZW(slot, from[0], from[1], from[2], from[3])
      b0.setXYZW(slot, from[4], from[5], from[6], from[7])
      a1.setXYZW(slot, to[0], to[1], to[2], to[3])
      b1.setXYZW(slot, to[4], to[5], to[6], to[7])
      made.setXYZW(slot, born, life, run, long)
      for (const a of parts) {
        a.addUpdateRange(slot * 4, 4)
        a.needsUpdate = true
      }
      g.instanceCount = Math.max(g.instanceCount, slot + 1)
      return slot
    },
    // Takes away every piece that ends at a place for which `gone(x, z)` is true, because something has flattened the snow there.
    wipe(gone) {
      const [, , to, , made] = parts
      for (let k = 0; k < g.instanceCount; k++) {
        if (made.array[k * 4 + 1] === 0 || !gone(to.array[k * 4], to.array[k * 4 + 1])) continue
        made.array[k * 4 + 1] = 0
        made.addUpdateRange(k * 4, 4)
        made.needsUpdate = true
      }
    },
  }
}

// The grooves that everybody's skis have worn into the track of a drag lift, from `pts`, a list of numbers with two for each point of its
// middle. Two people go up side by side, each `seat` metres from the middle. The snow between the grooves stands higher than the ground, and
// their floor is the ground, so that whoever is pulled stands down in them. The answer has to be called with the place of the eye.
const PIECES = 24 // points of the track in one mesh
export function grooves(scene, pts, seat) {
  const n = pts.length / 2,
    shapes = [[], []],
    all = []
  // Close by there are enough lines along it for the shape of each groove. Further away it is flat.
  const fine = [0, 0.16, 0.24, 0.31, 0.36, 0.4, 0.45, 0.52, 0.58, 0.65, 0.7, 0.74, 0.79, 0.86, 0.98, 1.15, 1.45, 2]
  for (const [k, half] of [fine, [0, 0.7, 2]].entries()) {
    const across = [...half.slice(1).map((q) => -q).reverse(), ...half],
      at = across.flatMap((q) => [0, q, 0, 1, q, 0]),
      ix = across.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2])
    shapes[k] = { at: new THREE.Float32BufferAttribute(at, 3), ix }
  }
  // Each point: where it is, and which way is across, to the right of whoever goes up.
  const rows = Array.from({ length: n }, (_, i) => {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)],
        [dx, dz] = [pts[b * 2] - pts[a * 2], pts[b * 2 + 1] - pts[a * 2 + 1]],
        l = hypot(dx, dz) || 1
      return [pts[i * 2], pts[i * 2 + 1], -dz / l, dx / l]
    }),
    // How far along it is, and how much of the grooves there is, which begin and end gently.
    far = rows.map((_, i) => [i * 2, Math.min(1, Math.min(i, n - 1 - i) / 3)])
  // How high the snow is `q` metres across. No edge is sharper than a dot of the screen, `px` metres wide.
  const SHAPE = `float worn(float q,float px,float n){float a=abs(q),e=max(.026,px),g=abs(abs(a-${f1(seat)})-.17),w=.06+.03*n,bed=smoothstep(1.95,1.05,a)*(.075+.05*n)+.05*exp(-pow((a-1.12)/.2,2.))-.03*exp(-pow((a-${f1(seat)})/.3,2.));return bed*smoothstep(w-e,w+e,g);}`
  const paint = mat(
    `attribute vec4 a0,a1,run;varying vec2 w,r;varying float q,s,on,lit,vz;${SHAPE}
   void main(){vec4 a=mix(a0,a1,position.x);w=a.xy;r=normalize(a.zw);q=position.y;s=mix(run.x,run.z,position.x);on=mix(run.y,run.w,position.x);vec4 g=ground(w,0.);float ny=sqrt(max(.02,1.-dot(g.xy,g.xy)));
   lit=g.z*smoothstep(.1,.46,dot(vec3(g.x,ny,g.y),sun));w+=r*q;vec3 p=vec3(w.x,hgt(w),w.y);vz=max(1.,-(viewMatrix*vec4(p,1.)).z);
   p.y+=.012+worn(q,0.,.5)*on*smoothstep(60.,35.,distance(p,cameraPosition));gl_Position=place(p,vec2(0.),.02+.003*vz);}`,
    COMMON +
      `varying vec2 w,r;varying float q,s,on,lit,vz;${SHAPE}
   void main(){float px=length(vec2(dFdx(q),dFdy(q))),d=distance(vec3(w.x,cameraPosition.y,w.y),cameraPosition),there=on*smoothstep(420.,260.,d);if(there<.01)discard;
   float close=smoothstep(50.,8.,d),n=mix(.5,vn(vec2(q*2.,s*.6))*.6+vn(w*7.)*.4,close),streak=mix(.5,vn(vec2(q*38.,s*.5))*.6+vn(vec2(q*90.,s*1.1))*.4,close);
   float e=max(.012,px*.6),h=worn(q,px,n),dh=(worn(q+e,px,n)-worn(q-e,px,n))/(2.*e),to=dot(r,sun.xz),tilt=to*dh;
   // The side of a groove that is towards the sun throws its shadow into it.
   float steep=max(.12,sun.y)/max(.05,abs(to)),dark=0.;for(int i=1;i<5;i++){float t=.09*float(i);dark=max(dark,worn(q+sign(to)*t,px,n)-h-t*steep);}dark=smoothstep(0.,.05,dark)*lit;
   float g=abs(abs(abs(q)-${f1(seat)})-.17),deep=1.-smoothstep(.05,.05+max(.05,px),g),polish=smoothstep(.62,.3,abs(abs(q)-${f1(seat)}))*(1.-deep),sun1=clamp(lit*(1.-dark),0.,1.);
   vec3 blue=mix(c_deep,c_shade,.35+.4*n),low=mix(blue,c_lit,clamp(sun1*(.3-tilt*.7+(streak-.5)*.5),0.,1.)),up=mix(mix(c_deep,c_shade,.85),c_lit,clamp(sun1*(.86-tilt*1.1+(n-.5)*.3)-.16*polish*(.4+streak),0.,1.));low=mix(low,c_deep,dark*.4+.5*(1.-lit)*(1.-.5*streak));up=mix(up,c_warm,.14*sun1*n);
   // Where no sun comes, the edges still catch the sky.
   up=mix(up,c_lit,(1.-lit)*.22*smoothstep(.17,.08,g));
   // Far away a groove is thinner than a dot of the screen, and only its tone is left.
   float thin=smoothstep(.05,.16,px),a=max(deep*mix(.92,.75,smoothstep(40.,200.,d)),smoothstep(1.95,1.2,abs(q))*mix(.35,.8,clamp(abs(tilt)*1.4+polish*.5+.2,0.,1.)));
   a=mix(a,.5*smoothstep(1.1,.7,abs(q)),thin);vec3 c=mix(mix(up,low,deep),mix(blue,c_lit,.35*lit),thin);a*=there;if(a<.01)discard;gl_FragColor=vec4(fogc(c,vec3(w.x,cameraPosition.y,w.y)),a);}`,
    { p: { transparent: true } },
  )
  for (let from = 0; from < n - 1; from += PIECES) {
    const many = Math.min(PIECES, n - 1 - from),
      own = (rows, more) =>
        new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: many }, (_, i) => [...rows[from + i + more], ...(rows === far ? rows[from + i + 1] : [])]).flat()), 4),
      four = { a0: own(rows, 0), a1: own(rows, 1), run: own(far, 0) },
      [mx, mz] = rows[from + (many >> 1)]
    const meshes = shapes.map(({ at, ix }) => {
      const g = new THREE.InstancedBufferGeometry()
      g.setAttribute('position', at)
      for (const k in four) g.setAttribute(k, four[k])
      g.setIndex(ix)
      g.instanceCount = many
      const o = add(scene, g, paint, 21.4)
      o.visible = false
      return o
    })
    all.push({ mx, mz, meshes })
  }
  return ({ x, z }) => {
    for (const { mx, mz, meshes } of all) {
      const d = hypot(mx - x, mz - z) - PIECES
      meshes[0].visible = d < 60
      meshes[1].visible = d >= 60 && d < 420
    }
  }
}

// Snow that a machine has just combed, as strips over the painted ground. Each strip is a list of { x, z, yaw, t }, and only what was
// combed by the second `gone` of the machine's work is there. It is the colour of the ground below, without the tracks in it, and
// with ridges along it, which get wider far away, so that they can still be seen. `fresh` goes to 0 as the strips wear off, and new snow
// covers them.
export function combed(scene, strips, wide) {
  const at = [],
    ix = [],
    ACROSS = [-1, -0.33, 0.33, 1]
  for (const all of strips)
    all.forEach(({ x, z, yaw, t }, i) => {
      const n = at.length / 6
      for (const q of ACROSS) at.push(x + (Math.cos(yaw) * q * wide) / 2, z - (Math.sin(yaw) * q * wide) / 2, (q * wide) / 2, Math.min(i, all.length - 1 - i) * 2, t, yaw)
      if (i) for (let j = 0; j < 3; j++) ix.push(n + j - 4, n + j, n + j - 3, n + j, n + j + 1, n + j - 3)
    })
  const g = new THREE.BufferGeometry(),
    all = new THREE.InterleavedBuffer(new Float32Array(at), 6),
    u = { gone: { value: 0 }, fresh: { value: 1 }, trkF: { value: 0 } }
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(all, 3, 0))
  g.setAttribute('how', new THREE.InterleavedBufferAttribute(all, 3, 3))
  g.setIndex(ix)
  const o = add(
    scene,
    g,
    mat(
      `attribute vec3 how;varying vec3 w,h;varying float q;void main(){q=position.z;h=how;w=vec3(position.x,hgt(position.xy),position.y);float vz=-(viewMatrix*vec4(w,1.)).z;gl_Position=place(w+vec3(0.,.012,0.),vec2(0.),.05+.006*max(0.,vz));}`,
      PLAIN +
        `uniform float gone,fresh,combed;varying vec3 w,h;varying float q;
   // How high the ridges stand, and how steep they are, for a dot of the screen that is px metres wide.
   vec2 ridges(float px){float m=max(0.,log2(px/.045)),f=smoothstep(.2,.8,fract(m)),p=.2*exp2(floor(m)),a=6.2832*q/p,b=a*.5;return mix(vec2(cos(a),sin(a)),vec2(cos(b),sin(b)),f)*smoothstep(3.4,1.6,m);}
   void main(){if(h.y>gone)discard;float d=distance(w,cameraPosition),side=${(wide / 2).toFixed(2)}-abs(q),px=fwidth(q),there=fresh*combed*(1.-smoothstep(11.,13.,trkH)*step(trkH,16.7))*smoothstep(1.,6.,h.x+4.*vn(vec2(q*3.,h.x*.5)))*smoothstep(0.,max(.22,px),side)*smoothstep(900.,600.,d);if(there<.01)discard;
   vec2 st=${UV('w.xz')};float l=log2(max(.06,length(fwidth(w.xz))));${WRAPS ? 'faint=l;above=w.y;' : ''}vec4 gd=laid(w.xz,texture2D(bT,st),mix(texture(shades,vec3(st,0.)).r,texture(shades,vec3(st,1.)).r,shMix),l);
   vec3 c=snow(w.xz,gd);vec2 r=ridges(px);float n=vn(vec2(h.x*.7,q*7.)),lit=gd.z,tilt=dot(vec2(cos(h.z),-sin(h.z)),normalize(sun.xz))*r.y;
   c=mix(c,mix(c_deep,c_shade,.45+.4*lit),clamp(-r.x*.75-tilt*.5,0.,1.)*(.3+.3*n));c=mix(c,c_lit,clamp(r.x*.6+tilt*.6,0.,1.)*(.1+.25*lit)*(.5+n));
   // The snow lies the way that the machine went, so one strip looks brighter than the next.
   c*=1.+.045*sin(h.z-atan(w.x-cameraPosition.x,w.z-cameraPosition.z)+1.57);
   // A little snow is left standing where two strips meet.
   c=mix(c,c_lit,.35*lit*exp(-pow((side-.3)/.1,2.))*smoothstep(.3,.1,px));c=mix(c,mix(c_deep,c_shade,.6),.4*exp(-pow((side-.12)/.09,2.))*smoothstep(.3,.1,px));
   gl_FragColor=vec4(fogc(c+(n-.5)*.03,w),there*mix(.86,.7,smoothstep(100.,500.,d)));}`,
      { u, p: { ...wet, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } },
    ),
    21.2,
  )
  return { o, u, drop: () => (scene.remove(o), g.dispose(), o.material.dispose()) }
}
// The light of lamps. `pools` is what lies on the snow in front of a machine and behind it, and `glints` are the lamps as somebody sees
// them, who may be on the other side of the valley, so they never get smaller than a few dots.
export function lamps(scene, max) {
  const many = (g, sizes) => {
      g.instanceCount = 0
      return sizes.map(([k, n]) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n)
        a.setUsage(THREE.DynamicDrawUsage)
        g.setAttribute(k, a)
        return a
      })
    },
    floor = new THREE.InstancedBufferGeometry(),
    grid = new THREE.PlaneGeometry(26, 52, 10, 20).rotateX(-Math.PI / 2).translate(0, 0, 12),
    dots = quadGeo(),
    shine = { ...wet, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }
  floor.setAttribute('position', grid.attributes.position)
  floor.setIndex(grid.index)
  const [spot] = many(floor, [['at', 4]]),
    [where, tone] = many(dots, [['at', 4], ['tone', 4]])
  const pool = add(
    scene,
    floor,
    mat(
      `attribute vec4 at;varying vec2 v;varying vec3 w;varying float on;void main(){float c=cos(at.z),s=sin(at.z);v=position.xz;vec2 p=at.xy+vec2(c*v.x+s*v.y,-s*v.x+c*v.y);w=vec3(p.x,hgt(p),p.y);on=at.w;float vz=-(viewMatrix*vec4(w,1.)).z;gl_Position=place(w+vec3(0.,.02,0.),vec2(0.),.1+.012*max(0.,vz));}`,
      COMMON +
        `varying vec2 v;varying vec3 w;varying float on;
   float beam(vec2 p,float open){float d=max(p.y,.01);return smoothstep(open,open*.25,abs(p.x)/(d+1.6))*smoothstep(0.,2.5,p.y)*exp(-d*.075)*smoothstep(35.,22.,d);}
   void main(){float a=.62*(beam(v-vec2(-1.,4.),.5)+beam(v-vec2(1.,4.),.5))+.5*beam(vec2(v.x,-v.y-3.6),.95)*smoothstep(-13.,-7.,v.y);if(a<.004)discard;
   float n=vn(w.xz*1.7)*.5+vn(w.xz*vec2(5.,1.3))*.5,d=distance(w,cameraPosition);a=on*a*(.8+.4*n)*exp(-pow(d/${HAZE}.,1.35));gl_FragColor=vec4(vec3(1.,.8,.47)*a,1.);}`,
      { p: shine },
    ),
    21.3,
  )
  const glint = add(
    scene,
    dots,
    mat(
      `attribute vec4 at,tone;varying vec2 u;varying vec4 c;void main(){gl_Position=vec4(2.,2.,2.,1.);float vz=-(viewMatrix*vec4(at.xyz,1.)).z;if(vz<1.)return;float px=foc/vz,s=max(at.w*px,6.+6.*tone.a);u=vec2(position.x*2.-1.,position.y);c=vec4(tone.rgb*tone.a*mix(1.,exp(-pow(vz/${HAZE}.,1.35)),.6)*smoothstep(1.,4.,vz),1.);gl_Position=place(at.xyz,u*s,1.2+.004*vz);}`,
      `varying vec2 u;varying vec4 c;void main(){float r=length(u);if(r>1.)discard;gl_FragColor=vec4(c.rgb*(.6*pow(1.-r,2.)+smoothstep(.3,.12,r)),1.);}`,
      { p: shine },
    ),
    41,
  )
  const put = (g, list) => {
    const i = g.instanceCount
    if (i === max) return
    g.instanceCount++
    for (const [a, v] of list) a.setXYZW(i, ...v)
  }
  return {
    begin: () => (floor.instanceCount = dots.instanceCount = 0),
    pool: (x, z, yaw, on) => put(floor, [[spot, [x, z, yaw, on]]]),
    glint: (x, y, z, size, r, g, b, on) => on > 0.02 && put(dots, [[where, [x, y, z, size]], [tone, [r, g, b, on]]]),
    end() {
      pool.visible = floor.instanceCount > 0
      glint.visible = dots.instanceCount > 0
      for (const [a, g] of [[spot, floor], [where, dots], [tone, dots]]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, g.instanceCount * 4)
        a.needsUpdate = g.instanceCount > 0
      }
    },
  }
}

// The beams in the haze and the shadows with a shape, which have to be there before the picture is drawn. `solids(x, z, r)` are the parts of the houses near a place.
export function castNear(gl, cam, solids) {
  if (RICH.rays && U.glow.value > 0) {
    if (!paintBeams) {
      paintBeams = plate(HAZE_OF(REACH_OF_HAZE))
      beamsRT = new THREE.WebGLRenderTarget(...BEAMS, { depthBuffer: false, format: THREE.RedFormat })
      U.beams.value = beamsRT.texture
    }
    U.beamsM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    U.beamsI.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse)
    blank.position.copy(cam.position)
    blank.updateMatrixWorld()
    paintBeams(gl, beamsRT, 0, 1)
  }
  if (!RICH.cast && !near) return
  near ||= caster({ U, trees: wood, solids, things, ground: crust })
  near.draw(gl, cam.position, U.glow.value > 0 ? RICH.cast : 0, RICH.span, RICH.flow)
}
