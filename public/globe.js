// The globe that you choose a mountain from. The places where you can ski shimmer on it. You turn it, come near to the Alps, and go down to a
// mountain, which model.js shows. earth.js reads the heights. The earth is only painted afresh when the globe
// moves. While it stands still there is one picture of it, and only the shimmer is drawn over that, so it does not warm a laptop.
import * as THREE from 'three'
import { AREAS } from './areas.js'
import { dabs, LONG } from './dabs.js'
import { compass, lonLat, spot, squared, STEEP, TALL } from './earth.js'
import { drawn } from './glyphs.js'
import { beside, dots, hand, model } from './model.js'
import { pad } from './pads.js'
import { facts, lastTime, titles } from './picker.js'
import { bristles, sample, THICK } from './relief.js'
import { fill, GLOBE } from './text.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  soft = (t) => t * t * t * (t * (t * 6 - 15) + 10),
  dive = (t) => t * t * (1.5 - 0.5 * t), // the same, but it is still going at the end, half as fast again as on average
  turned = (d) => ((((d + 180) % 360) + 360) % 360) - 180, // the short way round
  rad = Math.PI / 180
const FOV = 26,
  ALPS = [9.3, 46.35],
  CLOSE = { lon: 9.2, lat: 46.75, z: 1 }, // what you look at when you have come near to the Alps
  EUROPE = [3, 44], // and at first
  ASIA = [48, 42], // from here the mountains that only a helicopter goes up can all be seen, from Ireland to the Himalaya
  NEAR = 0.56, // from here on each mountain has its own name, and before that the Alps have one together
  FAR_TALL = 0.044, // how far a mountain of 4000 metres stands out of the globe, as a part of its radius: 70 times as high as it is
  NEAR_TALL = 0.0105, // and 17 times when you are near
  CLOSEST = 1.18,
  SPARKS = 44, // round each place
  SHIMMER = 1000 / 24, // milliseconds between two pictures while only the shimmer moves
  SMOOTH = 9, // and the least while the globe turns, so that a screen with 60 or 90 pictures a second gets all of them, and one with 120 half
  DIVE = 1.3 // seconds from the globe to a mountain
// The countries round the mountains of the Alps, and where their names stand.
const COUNTRIES = [
  [GLOBE.countries.ch, 8.5, 46.0],
  [GLOBE.countries.at, 13.6, 47.25],
  [GLOBE.countries.fr, 5.1, 46.35],
  [GLOBE.countries.it, 9.4, 45.2],
  [GLOBE.countries.de, 10.6, 48.25],
]
const MAPS = 6, // finer maps at most that lie on the map of the world
  SHOWN = AREAS.filter((a) => !a.hidden),
  // Mountains that are so close together that they share one name from far away. The others stand alone.
  alpine = (a) => a.data && Math.hypot(a.globe[0] - ALPS[0], a.globe[1] - ALPS[1]) < 6

/* ---------- the paint ---------- */
const WAYS = 8, // that strokes can lie in, half a turn in all
  DOTS = 256, // along each side of the picture of the strokes
  WIDE = 88, // dots of the screen that this picture covers, and somewhat more where they are small. A stroke is a quarter as long.
  EDGE = 0.7, // degrees over which a finer map goes over into the map of the world
  f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)
// Where things are on the ball, and what the maps say of a place. A finer map lies over that of the world, and has no edge that could be seen.
const LAND = `
uniform highp sampler2D worldH;uniform highp sampler2D worldA;uniform highp sampler2D partH;uniform highp sampler2D partA;uniform highp vec4 part;uniform highp vec2 cells;uniform float tall,rough;
const float PI=3.14159265;
vec3 ballAt(vec2 l){return vec3(cos(l.y)*sin(l.x),sin(l.y),cos(l.y)*cos(l.x));}
vec2 lonLat(vec3 p){return vec2(atan(p.x,p.z),asin(clamp(p.y,-1.,1.)));}
vec2 onWorld(vec2 l){return vec2(l.x/(2.*PI)+.5,.5-l.y/PI);}
vec2 onPart(vec2 l){return vec2((l.x-part.x)/(part.y-part.x),(part.w-l.y)/(part.w-part.z));}
float mine(vec2 l){vec2 a=min(l-part.xz,part.yw-l)/${f1(EDGE * rad)};return smoothstep(0.,1.,min(a.x,a.y));}
// px is how much of the ball one dot covers.
float high(vec2 l,float px){
  float k=0.,h=0.;
#ifdef PART
  k=mine(l);if(k>0.)h=textureLod(partH,onPart(l),max(0.,log2(px*cells.y))).r;
#endif
  return k<1.?mix(textureLod(worldH,onWorld(l),max(0.,log2(px*cells.x))).r,h,k):h;}
vec4 about(vec2 l,float px){
  float k=0.;vec4 a=vec4(0.);
#ifdef PART
  k=mine(l);if(k>0.)a=textureLod(partA,onPart(l),max(0.,log2(px*cells.y)));
#endif
  return k<1.?mix(textureLod(worldA,onWorld(l),max(0.,log2(px*cells.x))),a,k):a;}
// The mountains keep their shape, but a massif counts for more than the single needles on it.
float raised(vec2 l,float px){return mix(high(l,px),high(l,max(px,.0011)),.5);}
// How steep the ground is there, as it is shown.
vec2 slope(vec4 a){vec2 s=a.xy*2.-1.;return s/max(vec2(.03),1.-abs(s))*${f1(STEEP)}*tall;}
`
const GROUND = `${LAND}uniform vec3 eye;uniform float foc;attribute vec4 tile;uniform float step_;varying highp vec3 p;varying vec3 flow;varying float far;
void main(){
  vec2 l=(tile.xy+position.xy*tile.zw)*PI/180.;p=ballAt(l);
  float up=raised(l,step_)*tall;vec3 at=p*(1.+up);far=distance(at,eye);
  // Paint runs down the slopes. On the plains and over the water it lies in long soft curves.
  float c=cos(l.y),px=max(step_,far/foc*14.);vec3 east=vec3(cos(l.x),0.,-sin(l.x)),north=cross(p,east);
  vec2 s=slope(about(l,px));float a=.55*sin(l.x*3.1+1.7*sin(l.y*4.3))+.4*sin(l.y*9.+l.x*2.);
  vec2 way=mix(vec2(cos(a),sin(a)),normalize(s+1e-5),smoothstep(.06,.3,length(s)));if(dot(way,vec2(.8,-.6))<0.)way=-way;
  flow=east*way.x+north*way.y;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`
// Six sheets of canvas lie round the ball, as on a cube. Where two of them meet, one gives way to the other stroke by stroke. In the same
// way the strokes become twice as big when you go away, so there are always as many of them on the screen, and none of them slides about.
const EARTH = `precision highp float;${LAND}uniform mediump sampler2DArray dabs;uniform sampler2D colours;uniform vec3 sun,eye;uniform float foc,near,fine,coarse;uniform vec4 boxes[${MAPS}];varying highp vec3 p;varying vec3 flow;varying float far;
vec2 sheet(vec3 q,int f){vec3 v=f==0?q.yzx:f==1?q.zxy:q;return atan(v.xy/v.z);}
vec3 ball(vec2 s,int f,float side){vec3 v=normalize(vec3(tan(s),1.))*side;return f==0?v.zxy:f==1?v.yzx:v;}
const vec3 LIT=vec3(1.,.945,.88),WARM=vec3(1.,.70,.53),SHADE=vec3(.56,.55,.90),DEEP=vec3(.27,.25,.62);
vec3 sea(vec2 l,float r){
  float d=textureLod(colours,vec2(l.x/(2.*PI)+.5,.75-l.y/PI*.49),0.).r;
  vec3 c=mix(vec3(.36,.56,.80),vec3(.20,.34,.68),smoothstep(.06,.34,d));c=mix(c,vec3(.115,.16,.47),smoothstep(.32,.74,d));c=mix(c,vec3(.085,.105,.37),smoothstep(.74,.95,d));
  return c*(1.+(r-.5)*.2);}
// What is painted at a place, and the light on it. Every look at a map says how fine it has to be, because the card would only see the leap
// from one stroke to the next. r is a number of the stroke's own.
vec3 paint(vec3 q,float r,float px){
  vec2 l=lonLat(q);vec4 a=about(l,px*2.5);if(px*2.5<.0011)a=mix(a,about(l,.0011),.45);float h=high(l,px*2.5),wide=high(l,px*26.),m=sqrt(max(h,0.))*${f1(TALL)};
  vec2 s=slope(a);float steep=length(s),ball=dot(q,sun);
  vec3 east=normalize(vec3(q.z,0.,-q.x)),north=cross(q,east),n=normalize(q-(east*s.x+north*s.y)*rough);
  float d=dot(n,sun),x=ball*.55+(d-ball)*.8+.03+.16*near*smoothstep(.9,.2,steep)+(r-.5)*.08,l_=smoothstep(-.02,.56,x);
  // The ridges stand in the light, and the valleys between them are full of blue air.
  float ridge=clamp((h-wide)*tall*${f1(1 / 0.004)}*rough,-1.,1.);
  vec3 c;
  if(a.z>.5){
    vec3 raw=textureLod(colours,vec2(l.x/(2.*PI)+.5,.25-l.y/PI*.49),0.).rgb;float lum=dot(raw,vec3(.3,.55,.15)),dry=smoothstep(.02,.22,raw.r-raw.g*.93),white=smoothstep(.42,.72,min(raw.r,raw.b)),lat=abs(l.y)*180./PI;
    c=mix(vec3(.32,.45,.42),vec3(.60,.63,.50),smoothstep(.12,.42,lum));c=mix(c,mix(vec3(.70,.52,.42),vec3(.96,.80,.60),smoothstep(.3,.72,lum)),dry*smoothstep(52.,38.,lat));
    // Woods grow on the slopes, and above them there is snow, further down the further you are from the equator.
    float line=mix(5000.,1500.,smoothstep(22.,46.,lat))-1400.*smoothstep(46.,64.,lat);
    c=mix(c,vec3(.20,.33,.36),smoothstep(.25,.6,m/line)*smoothstep(24.,40.,lat)*.8);
    float snow=max(white,smoothstep(-.16,.16,m/line-1.+(r-.5)*.16+ridge*.08));
    vec3 rock=mix(vec3(.40,.31,.50),vec3(.68,.50,.52),r);c=mix(c,rock,smoothstep(.2,.7,m/line)*smoothstep(.5,1.4,steep*rough)*(1.-snow)*.6);
    c=mix(c,vec3(1.,.965,.94),snow);c=mix(c,rock,snow*smoothstep(1.3,2.6,steep*rough+(r-.5)*.8)*.55);
  }else{
    c=sea(l,r);vec3 v=normalize(eye-q);float shine=pow(max(0.,dot(normalize(sun+v),q)),26.);c+=vec3(1.,.72,.62)*shine*.2*(.6+.8*r);l_=smoothstep(-.25,.5,ball+.2*near);x=ball;
  }
  c*=mix(mix(DEEP,SHADE,smoothstep(-.5,.16,x)),LIT*1.07,l_);
  c=mix(c,c*vec3(1.22,.93,.82),l_*(1.-l_)*1.9);
  if(a.z>.5)c=ridge>0.?mix(c,c*vec3(1.14,1.06,.98)+.02,ridge*l_):mix(c,c*vec3(.70,.70,.93),-ridge*.75);
  // The air at the edge of the globe, and between you and what lies far behind the mountains.
  vec3 v=eye-q;float away=length(v),rim=1.-dot(q,v/away);
  c=mix(c,vec3(.64,.52,.86),.62*smoothstep(.55,1.,rim)*smoothstep(-.5,.5,ball));
  return mix(c,vec3(.72,.60,.88),near*.8*smoothstep(1.25,2.6,away/max(.05,length(eye)-1.)));}
// The stroke that lies over a spot: which sheet it is on, where, how big the picture is there that it comes from, and which way it runs.
struct Stroke{vec4 b;vec2 st;float side,size,way,lod,own;int f;};
Stroke over(vec3 q,int f,float px){
  Stroke o;o.f=f;o.side=(f==0?q.x:f==1?q.y:q.z)<0.?-1.:1.;o.st=sheet(q,f);vec2 d=sheet(q+normalize(flow)*.002,f)-o.st;
  o.way=mod(floor(atan(d.y,d.x)*${f1(WAYS / Math.PI)}+.5+${f1(WAYS * 2)}),${f1(WAYS)});float level=log2(px*fine/coarse),whole=floor(level);o.size=exp2(whole);
  // Between two strokes the picture of them is blurred. The number of a stroke has to be its own up to its edge.
  o.own=textureLod(dabs,vec3(o.st/o.size,o.way),0.).a;
  if(o.own<(level-whole)*1.02){o.size*=2.;o.own=textureLod(dabs,vec3(o.st/o.size,o.way),0.).a;}
  o.lod=log2(px*${f1(DOTS)}/o.size);o.b=textureLod(dabs,vec3(o.st/o.size,o.way),o.lod);return o;}
void main(){
  vec3 q=normalize(p);vec2 l=lonLat(q);
#ifdef PART
  if(mine(l)<=0.)discard;
#else
  // Here lies a finer map.
  for(int i=0;i<${MAPS};i++){vec2 a=min(l-boxes[i].xz,boxes[i].yw-l);if(min(a.x,a.y)>${f1(EDGE * rad * 0.12)})discard;}
#endif
  float px=far/foc*coarse;vec3 a=abs(q);int f=a.x>a.y&&a.x>a.z?0:a.y>a.z?1:2,g=f==0?(a.y>a.z?1:2):f==1?(a.x>a.z?0:2):(a.x>a.y?0:1);
  float most=max(a.x,max(a.y,a.z)),next=a.x+a.y+a.z-most-min(a.x,min(a.y,a.z)),t=smoothstep(.86,1.,next/most)*.5;
  Stroke o=over(q,f,px);if(t>o.own)o=over(q,g,px);
  vec3 c=paint(ball(o.st+(o.b.xy*2.-1.)*o.size*${LONG.toFixed(4)},o.f,o.side),o.b.a,px);c*=1.+(o.b.z-.5)*.5;c+=vec3(1.,.1,-.9)*(o.b.a-.5)*.028;
#ifdef RELIEF
  // Thick paint catches the light on the side of a stroke that faces it.
  vec2 to=sheet(q+sun*.001,o.f)-o.st;float up=(o.b.z-textureLod(dabs,vec3(o.st/o.size+normalize(to+1e-7)*max(1.,exp2(o.lod))*1.8/${f1(DOTS)},o.way),o.lod+.6).z)*.95,crisp=smoothstep(2.2,.8,o.lod),light=dot(c,vec3(.3,.55,.15));
  c=up>0.?c+(LIT*1.05-c*.9)*min(1.,up*3.)*light*light*.55*crisp:c*mix(vec3(1.),SHADE,min(.45,-up*2.6)*crisp);
#endif
#ifdef PART
  // The frontiers are drawn with a thin brush.
  float line=smoothstep(.45,.75,about(l,px).a);c=mix(c,vec3(.50,.22,.50),line*.55*near);
#endif
  gl_FragColor=vec4(c,1.);}`
// The night round the globe is painted in circles about it, with a few stars. A warm light lies round its edge.
const SKY = `uniform vec2 res;uniform vec3 globe;varying vec2 q;
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(q-globe.xy)*vec2(res.x/res.y,1.);float far=length(p)/globe.z,turn=atan(p.y,p.x),a=abs(turn);
  float broad=vn(vec2(a*5.+far*2.,far*26.))*.6+vn(vec2(a*11.-far*3.,far*58.))*.4,fine=vn(vec2(a*30.,far*190.));
  float out_=max(0.,far-1.)+(broad-.5)*.1;
  vec3 c=mix(vec3(.225,.19,.52),vec3(.085,.075,.31),smoothstep(0.,.75,out_));
  c=mix(c,vec3(.33,.30,.66),smoothstep(.62,.8,broad)*.3);
  c=mix(c,vec3(.80,.50,.66),.62*exp(-max(0.,out_)*13.));c=mix(c,vec3(1.,.72,.55),.5*exp(-max(0.,out_)*42.)*smoothstep(-.8,.9,(p.y-p.x)/max(.001,length(p))));
  vec2 g=p*7.,cell=floor(g);float star=h1(cell+3.);vec2 s=g-cell-.25-.5*vec2(h1(cell+11.),h1(cell+29.));
  float dab=length(s*vec2(1.,1.+star));c=mix(c,vec3(1.,.88,.62),step(.72,star)*step(1.12,far)*(smoothstep(.055,.03,dab)+.28*smoothstep(.2,.05,dab)*(.4+broad)));
  c+=(fine-.5)*.05;gl_FragColor=vec4(c,1.);}`
// Gold that glitters over the places where you can ski: a soft light for each of them, and dabs that come and go.
const GOLD = `uniform float time,wide,tall,near,px;uniform vec3 eye;uniform vec2 res;uniform float lit[${SHOWN.length}],there[${SHOWN.length}];attribute vec4 at,seed;attribute float which,cold;varying vec2 q;varying float a;varying float kind,ice;
void main(){
  ice=cold;
  float on=lit[int(which)],glow=step(1.5,seed.w);kind=glow;
  vec3 up=at.xyz,east=normalize(vec3(up.z,0.,-up.x)),north=cross(up,east),p=up*(1.+at.w*tall*.8+.0008);
  float r=sqrt(seed.y)*wide*(1.+.35*on),t=seed.x*6.2832;
  if(glow<.5)p+=east*cos(t)*r*1.25+north*sin(t)*r+up*wide*.25*seed.z;
  vec4 k=projectionMatrix*viewMatrix*vec4(p,1.);
  float beat=glow>.5?.72+.28*sin(time*1.7+which*1.9):pow(max(0.,sin(time*(1.1+1.3*seed.z)+seed.w*40.)),3.);
  float big=glow>.5?wide/k.w*foc_*2.1*(1.+.25*on):px*(4.6+mix(8.,10.,near)*seed.z)*(.45+.55*beat)*(1.+.3*on);
  a=beat*smoothstep(.02,.22,dot(up,normalize(eye-p)))*(glow>.5?mix(.62,.95,near)+.3*on:1.)*there[int(which)];
  q=position.xy;gl_Position=k;gl_Position.xy+=position.xy*big/res*2.*k.w;}`.replace('uniform float time', 'uniform float foc_,time')
// Where only a helicopter goes, it is the blue of a glacier.
const GLITTER = `varying vec2 q;varying float a;varying float kind,ice;void main(){
  float d=length(q);
  if(kind>.5){float g=smoothstep(1.,0.,d);gl_FragColor=vec4(mix(mix(vec3(1.,.47,.06),vec3(1.,.82,.36),g),mix(vec3(.05,.55,1.),vec3(.55,.95,1.),g),ice),g*g*g*a);return;}
  // Four points, as a glint has.
  vec2 s=abs(q);float star=max(smoothstep(.13,.02,s.x)*smoothstep(1.,.1,s.y),smoothstep(.13,.02,s.y)*smoothstep(1.,.1,s.x)),core=smoothstep(.36,.12,d),halo=smoothstep(.9,.1,d)*.4;
  gl_FragColor=vec4(mix(mix(vec3(1.,.66,.16),vec3(.25,.75,1.),ice),mix(vec3(1.,.97,.82),vec3(.93,1.,1.),ice),max(core,star)),max(max(core,star),halo)*a);}`

const QUAD = () => new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
// The ground is made of square tiles, and how high each corner stands is in the maps. Only the tiles that can be seen are drawn.
function tiles({ west, east, south, north }, size) {
  const [cols, rows] = [Math.round((east - west) / size), Math.round((north - south) / size)],
    [w, h] = [(east - west) / cols, (north - south) / rows]
  return Array.from({ length: cols * rows }, (_, i) => {
    const at = [west + (i % cols) * w, south + Math.floor(i / cols) * h, w, h],
      mid = spot(at[0] + w / 2, at[1] + h / 2)
    return { at, mid, half: Math.max(...[0, 1, 2, 3].map((k) => Math.acos(clamp(dot(mid, spot(at[0] + (k & 1) * w, at[1] + (k >> 1) * h)), -1, 1)))) }
  })
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function mesh(n) {
  const at = [],
    index = []
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) at.push(i / n, j / n, 0)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
    }
  return { at: new THREE.Float32BufferAttribute(at, 3), index }
}
const picture = (levels, format, type) => {
  const t = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height, format, type)
  t.mipmaps = levels
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}
function paint(gl, { maps, places }, colours) {
  const scene = new THREE.Scene(),
    gold = new THREE.Scene(),
    brush = { value: bristles() },
    strokes = dabs(gl, { dots: DOTS, layers: WAYS, brush, anisotropy: 1 }),
    maps_ = Object.entries(maps).map(([name, m]) => ({ ...m, name, H: picture(m.heights, THREE.RedFormat, THREE.HalfFloatType), A: picture(m.abouts, THREE.RGBAFormat, THREE.UnsignedByteType) })),
    world = maps_.find((m) => m.name === 'world'),
    parts = maps_.filter((m) => m !== world),
    box = (m) => new THREE.Vector4(m.west * rad, m.east * rad, m.south * rad, m.north * rad),
    shared = {
      dabs: { value: strokes.texture },
      colours: { value: colours },
      worldH: { value: world.H },
      worldA: { value: world.A },
      boxes: { value: Array.from({ length: MAPS }, (_, i) => (parts[i] ? box(parts[i]) : new THREE.Vector4(9, 9, 9, 9))) },
      sun: { value: new THREE.Vector3() },
      eye: { value: new THREE.Vector3() },
      near: { value: 0 },
      tall: { value: 0.03 }, // how much of the radius of the globe one unit of height is
      rough: { value: 1 }, // how much the light makes of the slopes
      fine: { value: 100 }, // dots of the screen that the picture of the strokes covers
      coarse: { value: 1 }, // how many dots of the screen one dot of the picture has to do for
      foc: { value: 1 },
      res: { value: new THREE.Vector2(1, 1) },
      globe: { value: new THREE.Vector3(0.5, 0.5, 0.4) }, // its middle and its radius on the screen
    },
    shimmer = {
      ...{ eye: shared.eye, res: shared.res, near: shared.near, tall: shared.tall, foc_: shared.foc },
      time: { value: 2 },
      wide: { value: 0.02 },
      px: { value: 1 },
      lit: { value: SHOWN.map(() => 0) },
      there: { value: SHOWN.map(() => 1) }, // whether it is of the kind that is looked for
    }
  const add = (to, g, vertexShader, fragmentShader, uniforms, order, more = {}) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...more }))
    m.frustumCulled = false
    m.renderOrder = order
    to.add(m)
    return m
  }
  const flat = new THREE.PlaneGeometry(2, 2),
    still = { depthTest: false, depthWrite: false },
    wet = { transparent: true, depthWrite: false, side: THREE.DoubleSide }
  add(scene, flat, 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.9999,1.);}', SKY, shared, 5, { depthWrite: false })
  // The sky comes last, where nothing else is. Under the paint there is a plain ball, which hides whatever is behind it.
  add(scene, new THREE.SphereGeometry(0.997, 160, 90), 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'void main(){gl_FragColor=vec4(.2,.19,.45,1.);}', shared, 4)
  const grounds = maps_.map((m) => {
    const part = m !== world,
      all = tiles(m, part ? 1 : 15),
      // The corners stand close together when you are near, and further apart when you are not.
      sizes = (part ? [THICK ? 60 : 42, 12] : [THICK ? 48 : 34]).map((n) => {
        const { at, index } = mesh(n),
          g = new THREE.InstancedBufferGeometry(),
          tile = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(THREE.DynamicDrawUsage)
        g.setAttribute('position', at)
        g.setIndex(index)
        g.setAttribute('tile', tile)
        return { g, tile, step: ((m.east - m.west) / Math.round((m.east - m.west) / (part ? 1 : 15)) / n) * rad }
      }),
      uniforms = {
        ...shared,
        ...{ partH: { value: m.H }, partA: { value: m.A }, part: { value: box(m) }, step_: { value: 1 } },
        cells: { value: new THREE.Vector2(world.rows / Math.PI, m.rows / ((m.north - m.south) * rad)) },
      },
      o = add(scene, sizes[0].g, GROUND, EARTH, uniforms, part ? 2 : 3, { defines: { ...(part && { PART: 1 }), ...(THICK && { RELIEF: 1 }) } })
    return { o, all, sizes, part, uniforms }
  })
  const g = new THREE.InstancedBufferGeometry(),
    at = [],
    seed = [],
    which = [],
    cold = []
  SHOWN.forEach((a, i) => {
    const up = squared(places[a.id].high)
    for (let k = 0; k <= SPARKS; k++) {
      at.push(...spot(...a.globe), up)
      seed.push(...(k ? [Math.random(), Math.random(), Math.random(), Math.random()] : [0, 0, 0, 2]))
      which.push(i)
      cold.push(a.wild ? 1 : 0)
    }
  })
  g.setAttribute('position', QUAD())
  g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [k, l, n] of [
    ['at', at, 4],
    ['seed', seed, 4],
    ['which', which, 1],
    ['cold', cold, 1],
  ])
    g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(l), n))
  g.instanceCount = which.length
  const canvas = { value: null }
  add(gold, flat, 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', 'uniform sampler2D picture;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(picture,q).rgb,1.);}', { picture: canvas }, 0, still)
  add(gold, g, GOLD, GLITTER, shimmer, 1, { ...wet, depthTest: false })
  return {
    ...{ scene, gold, shared, shimmer, picture: canvas },
    // Finds out which tiles can be seen from there.
    look(cam) {
      const far = cam.position.length(),
        over = cam.position.toArray().map((v) => v / far),
        edge = Math.acos(Math.min(1, 1 / far)) + Math.acos(1 / (1 + shared.tall.value * 2.7)), // where the highest mountains sink behind the horizon
        ball = new THREE.Sphere(),
        sight = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      for (const { o, all, sizes, uniforms } of grounds) {
        const { g, tile, step } = sizes[shared.near.value > 0 || sizes.length === 1 ? 0 : 1]
        let n = 0
        for (const { at, mid, half } of all) {
          if (Math.acos(clamp(dot(mid, over), -1, 1)) - half > edge) continue
          ball.center.fromArray(mid)
          ball.radius = half + shared.tall.value * 2.7
          if (sight.intersectsSphere(ball)) tile.array.set(at, 4 * n++)
        }
        tile.needsUpdate = true
        o.geometry = g
        o.visible = n > 0
        g.instanceCount = n
        uniforms.step_.value = step
      }
    },
    free() {
      for (const s of [scene, gold])
        s.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
        })
      for (const { sizes } of grounds) for (const { g } of sizes) g.dispose()
      for (const t of [strokes, colours, brush.value, ...maps_.flatMap((m) => [m.H, m.A])]) t.dispose()
    },
  }
}

/* ---------- turning it ---------- */
const load = () => {
  const painter = new Worker(new URL('./earth.js', import.meta.url), { type: 'module' })
  return new Promise((done, failed) => {
    painter.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done(data))
    painter.onerror = (e) => failed(new Error(e.message || GLOBE.noGlobe))
    painter.postMessage({})
  }).finally(() => painter.terminate())
}
const make = (tag, className, ...inside) => {
  const o = Object.assign(document.createElement(tag), { className })
  o.append(...inside)
  return o
}

// `stage` holds the canvas. `picked` is a promise of where somebody wants to ski, see model.js. `near(id, start)` hears of each place to
// start that is looked at, and `left()` of going back to the globe.
export async function globe(stage, { near = () => {}, left = () => {} } = {}) {
  const [shape, about, colours] = await Promise.all([load(), facts(), new THREE.TextureLoader().loadAsync('globe/colours.webp')]),
    canvas = stage.querySelector('canvas'),
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }),
    made = paint(gl, shape, Object.assign(colours, { flipY: false })),
    ahead = sample(), // the shaders of the mountains, see relief.js
    { shared, shimmer } = made,
    still = new THREE.WebGLRenderTarget(1, 1, { samples: 4 }), // the picture of the earth that the shimmer is drawn over
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 12),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    el = make('div', 'earth'),
    view = { lon: EUROPE[0], lat: EUROPE[1], z: 0 }, // z goes from the whole globe, at 0, to the Alps, at 1
    spin = { lon: 0, lat: 0 },
    push = { x: 0, y: 0, in: 0 },
    keys = new Set(),
    finger = hand(),
    tips = new Map(),
    range = { far: 5, near: 0.2, first: 0.2 }, // how far the camera stands from what it looks at
    lately = lastTime()
  made.picture.value = still.texture
  gl.autoClear = false
  let open = false,
    going = 0,
    last = 0,
    stale = true, // whether the earth has to be painted again
    trip = null, // the way to somewhere
    lit = null,
    aimed = null,
    dragged = false,
    pinch = null,
    mountain = null, // the one that was looked at last: { id, el, ready }
    down = null, // the one that you are on the way to, or at
    cover = null, // the last picture of the globe, while it goes on towards a mountain that is not there yet
    group = AREAS.find((a) => a.id === lately?.id)?.wild ? 'wild' : 'resorts', // which kind of mountain is shown
    was = false, // whether the names of the mountains can be seen
    picked
  const pick = new Promise((done) => (picked = done))

  /* ---------- what can be chosen ---------- */
  const stops = []
  function stop(o) {
    const b = make('button', `stop ${o.kind}`, ...o.inside),
      s = { ...o, o: b, p: spot(...o.globe), x: 0, y: 0, seen: false, side: 0 }
    b.type = 'button'
    b.onfocus = () => {
      if (!b.matches(':focus-visible') && !pad.on) return
      light(s)
      if (!s.seen && !trip) fly({ lon: s.globe[0], lat: clamp(s.globe[1], -50, 50), z: view.z })
    }
    b.onblur = () => lit === s && !down && light(null)
    b.onclick = (e) => (e.detail === 0 || !dragged) && choose(s)
    stops.push(s)
    return s
  }
  const together = SHOWN.filter(alpine),
    lands = [...new Set(together.map((a) => a.where.split(', ').at(-1)))],
    alps = stop({
      ...{ kind: 'region', group: 'resorts', globe: ALPS, ids: together.map((a) => a.id) },
      inside: [make('b', '', GLOBE.alps), make('em', '', fill(GLOBE.places, { n: together.length, countries: lands.slice(0, -1).join(', '), last: lands.at(-1) }))],
    })
  for (const a of SHOWN) stop({ kind: `${alpine(a) ? 'place' : 'place alone'}${a.wild ? ' wild' : ''}`, group: a.wild ? 'wild' : 'resorts', globe: a.globe, ids: [a.id], id: a.id, near: alpine(a), up: squared(shape.places[a.id].high), inside: titles(a, about[a.id]) })
  const names = COUNTRIES.map(([name, ...at]) => ({ o: make('i', 'country', name), p: spot(...at) })),
    away = make('button', 'back', drawn('back'), GLOBE.whole),
    // The two kinds of mountain: with lifts and runs, and those where there is nothing but a helicopter.
    kinds = Object.entries(GLOBE.groups).map(([k, text]) => {
      const b = make('button', k, drawn(k === 'wild' ? 'heli' : 'lift'), text)
      b.type = 'button'
      b.onclick = () => sort(k)
      return Object.assign(b, { kind: k })
    }),
    groups = make('div', 'groups', ...kinds),
    hint = make('p', 'hint')
  away.type = 'button'
  away.onclick = () => back()
  for (const c of names) c.o.ariaHidden = 'true'
  groups.role = 'group'
  groups.ariaLabel = GLOBE.kinds
  el.append(groups, ...names.map((c) => c.o), ...stops.map((s) => s.o), hint, away)
  stage.append(el)

  function light(s) {
    if (lit === s) return
    lit = s
    for (const k of stops) k.o.classList.toggle('lit', k === s)
    el.classList.toggle('over', !!s)
    wake()
  }
  function say(text) {
    hint.textContent = text || ''
    hint.classList.toggle('on', !!text)
  }
  // Only what can be seen from here can be come to. Whistler is on the other side at first, and the globe turns to it when it gets the focus.
  function reachable() {
    was = view.z > NEAR
    for (const s of stops) s.o.disabled = s.group !== group || (s === alps ? was : !!s.near && !was)
    for (const b of kinds) b.ariaPressed = b.kind === group
    away.hidden = !was
    el.classList.toggle('near', was)
  }
  const home = () => ({ lon: (group === 'wild' ? ASIA : EUROPE)[0], lat: (group === 'wild' ? ASIA : EUROPE)[1], z: range.first })
  // Shows the other kind of mountain. The globe turns to where they are.
  function sort(k) {
    if (down || !open || k === group) return
    group = k
    light(null)
    reachable()
    say(GLOBE.about[k])
    fly(home())
    fetchAll()
  }
  // Goes to the Alps, or down to a mountain.
  function choose(s) {
    if (down || !open) return
    say()
    if (s === alps) {
      const by = document.activeElement === s.o || pad.on
      fly(CLOSE, 1.7, () => by && first(together).o.focus({ preventScroll: true, focusVisible: true }))
    } else visit(s.id)
  }
  // The one that is chosen when nobody points at any.
  const main = () => (group === 'wild' ? stops.find((s) => s.group === group) : alps)
  const first = (all) => stops.find((s) => s.id === (all.some((a) => a.id === lately?.id) ? lately.id : all[0].id))
  function fly(to, long = 1.4, then, by = soft) {
    spin.lon = spin.lat = 0
    trip = { t: calm.matches ? 1 : 0, long, then, by, from: { ...view }, to: { ...to, lon: view.lon + turned(to.lon - view.lon) } }
    wake()
  }

  /* ---------- a mountain ---------- */
  // The shapes of the mountains, as they come from the server. They are small, so all of them are fetched while you look at the globe.
  const texts = new Map()
  function textOf(id, priority = 'high') {
    if (!texts.has(id)) {
      const text = fetch(`relief/${id}.json`, { priority }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`relief/${id}.json ${r.status}`))))
      texts.set(id, text)
      text.catch(() => texts.delete(id)) // the network may come back
    }
    return texts.get(id)
  }
  async function fetchAll() {
    if (navigator.connection?.saveData || !open) return
    // The one from last time is likely to be the next one too, so it is even worked out.
    const kind = group,
      again = SHOWN.find((a) => a.id === lately?.id)
    if (again && !down && !mountain) fetchOf(again.id)
    for (const a of SHOWN.filter((a) => !a.wild === (kind !== 'wild'))) {
      if (!open || kind !== group) return // somebody is at a mountain, which needs the network for itself, or looks at the other kind
      await textOf(a.id, 'low').catch(() => {})
    }
  }
  // Every piece of work for a mountain waits for the next picture, and for the end of the way there, or the globe would not move smoothly.
  const rest = () =>
    new Promise((done) => {
      const look = () => (trip && down && open ? setTimeout(look, 30) : done())
      if (document.hidden) setTimeout(look, 30) // there are no pictures then
      else requestAnimationFrame(() => setTimeout(look))
    })
  // Begins to work a mountain out, so that it is there by the time that you are. Only one is kept.
  function fetchOf(id) {
    if (mountain?.id === id) return mountain
    const old = mountain,
      o = make('div', 'model peak')
    o.hidden = true
    o.tabIndex = -1
    stage.append(o)
    const ready = model(o, null, { id, gl, rest, text: textOf(id).catch(() => null), back: rise, near: (id, start) => !open && near(id, start), picked: (where) => picked(where) })
    // The old one goes afterwards, because the shaders that both of them have are kept that way.
    Promise.allSettled([ready, old?.ready]).then(([, before]) => {
      before.value?.free()
      old?.o.remove()
    })
    ready.catch(() => mountain?.o === o && (mountain = null))
    return (mountain = { id, o, ready })
  }
  function visit(id) {
    if (down || !open) return
    const s = stops.find((s) => s.id === id)
    if (s.near && view.z < NEAR) view.z = Math.max(view.z, 0.3)
    light(s)
    say()
    el.inert = true
    down = { id, from: { lon: view.lon, lat: view.lat, z: s.near ? 1 : range.first } }
    const { ready } = fetchOf(id)
    let there = false,
      model = null
    const land = () => {
      if (there && model) return show(model)
      if (there) melt(0) // it still has to come
    }
    ready.then(
      (m) => {
        model = m
        land()
      },
      (e) => {
        console.error(e)
        down = null
        cover?.remove()
        cover = null
        el.inert = false
        say(GLOBE.failed)
        fly(s.near ? CLOSE : { ...view, z: range.first })
      },
    )
    fly({ lon: s.globe[0], lat: s.globe[1], z: s.near ? 1.42 : 0.86 }, DIVE, () => {
      there = true
      land()
    }, dive)
  }
  // The picture that is on the screen now stays there for a moment, and gives way to the next one. On the way down it goes on coming nearer as fast
  // as the globe did. The browser moves it by itself, so nothing that is still being done for the mountain can hold it up. While the mountain
  // has not come it does not give way yet, and `show` lets it go.
  function melt(scale) {
    if (calm.matches) return
    const c = make('canvas', 'melt')
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
    canvas.after(c)
    if (scale) return void c.animate({ opacity: [1, 0], scale: [1, scale] }, { duration: 750, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }).finished.finally(() => c.remove())
    const fast = (Math.log(range.far / range.near) * (view.z - down.from.z) * 1.5) / DIVE,
      to = clamp(1 + fast * 0.4, 1.15, 2)
    c.animate([{ scale: 1, easing: 'cubic-bezier(0.2, 0.6, 0.45, 1)' }, { scale: to, offset: 0.2, easing: 'ease-out' }, { scale: to * 1.12 }], { duration: 6000, fill: 'forwards' })
    cover = c
  }
  function show(m) {
    if (!cover) {
      draw() // a canvas only keeps its picture until the end of the frame
      melt(0)
    }
    const c = cover
    cover = null
    c?.animate({ opacity: [1, 0] }, { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.5, 1)', fill: 'forwards' }).finished.finally(() => c.remove())
    open = false
    el.hidden = true
    mountain.o.hidden = false
    m.show()
    mountain.o.focus({ preventScroll: true })
  }
  // Back up from a mountain to where you came from.
  function rise() {
    if (!down) return
    const { id, from } = down
    left()
    mountain.ready.then((m) => {
      m.draw()
      melt(0.75)
      m.hide()
      mountain.o.hidden = true
      el.hidden = false
      open = true
      down = null
      el.inert = false
      stale = true
      const s = stops.find((s) => s.id === id)
      light(null)
      fly(from, 1.3, () => pad.on && s.o.focus({ preventScroll: true, focusVisible: true }))
      draw()
      if (!pad.on) stage.focus({ preventScroll: true })
    })
  }
  // One step back. The answer says whether there was one.
  function back() {
    if (down) {
      if (open) return false
      rise()
      return true
    }
    if (view.z <= NEAR) return false
    fly(home(), 1.4, () => pad.on && main().o.focus({ preventScroll: true, focusVisible: true }))
    return true
  }

  /* ---------- the camera ---------- */
  function size() {
    const w = stage.clientWidth || innerWidth,
      h = stage.clientHeight || innerHeight,
      foc = h / 2 / Math.tan((FOV * rad) / 2),
      small = Math.min(h, w)
    gl.setPixelRatio(dots(w, h))
    gl.setSize(w, h, false)
    gl.getDrawingBufferSize(shared.res.value)
    sharpen(shared.coarse.value)
    cam.aspect = w / h
    // The whole globe fits on the screen, and a little less of it is there at first. The Alps go from one side to the other.
    range.far = Math.hypot(1, foc / (small * 0.43))
    range.near = Math.max((0.09 * foc) / (w * 0.8), (0.043 * foc) / (h * 0.62))
    const { z } = view,
      wide = Math.min(h * 0.74, w * 0.6) // the radius that the globe has at first
    for (view.z = 0; view.z < NEAR; view.z += 0.005) {
      place()
      if (foc / Math.sqrt(cam.position.lengthSq() - 1) > wide) break
    }
    range.first = view.z
    tabs = [groups.offsetLeft - groups.offsetWidth / 2, groups.offsetTop, groups.offsetLeft + groups.offsetWidth / 2, groups.offsetTop + groups.offsetHeight]
    view.z = z
    stale = true
  }
  function sharpen(coarse) {
    shared.coarse.value = coarse
    still.setSize(Math.round(shared.res.value.x / coarse), Math.round(shared.res.value.y / coarse))
    stale = true
  }
  // A computer that cannot keep up paints fewer dots while the globe turns, and all of them again once it stands still.
  let haste = 1,
    pace = 0
  function keepUp(took, moves) {
    if (!moves) {
      pace = 0
      if (shared.coarse.value > 1) sharpen(1)
      return
    }
    if (took < 200) pace = pace ? mix(pace, took, 0.12) : 16
    if (pace > 21 && haste < 2) {
      haste *= Math.SQRT2
      pace = 16
    }
    // On the way down to a mountain nobody can count them.
    const to = down ? Math.max(haste, Math.SQRT2) : haste
    if (shared.coarse.value !== to) sharpen(to)
  }
  const target = new THREE.Vector3(),
    out = new THREE.Vector3(),
    up = new THREE.Vector3(),
    side = new THREE.Vector3(),
    away_ = () => range.far * (range.near / range.far) ** view.z
  function place() {
    const { z, lon, lat } = view,
      over = spot(lon, lat),
      { north } = compass(lon, lat),
      d = away_(),
      // You look from the south, so that the mountains stand up in front of you, and from near by even more from the side.
      tip = mix(0.5, 0.95, ss(0.3, 1, z)),
      onto = mix(0.35, 1, ss(-0.05, 0.4, z))
    target.fromArray(over).multiplyScalar(onto)
    out.fromArray(over).multiplyScalar(Math.cos(tip))
    up.fromArray(north)
    out.addScaledVector(up, -Math.sin(tip))
    cam.position.copy(target).addScaledVector(out, d)
    cam.up.copy(up)
    cam.near = Math.max(0.002, d * 0.1)
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    shared.near.value = ss(0.42, 0.72, z)
    // The light comes from the left, over your shoulder, however the globe is turned. When you are near, it comes low from the side, so that
    // one half of each mountain lies in the shade.
    side.setFromMatrixColumn(cam.matrixWorld, 0)
    up.setFromMatrixColumn(cam.matrixWorld, 1)
    shared.sun.value.copy(out).multiplyScalar(mix(0.7, 0.42, shared.near.value)).addScaledVector(side, mix(-0.66, -0.86, shared.near.value)).addScaledVector(up, mix(0.4, 0.3, shared.near.value)).normalize()
    shared.eye.value.copy(cam.position)
    shared.foc.value = shared.res.value.y / 2 / Math.tan((FOV * rad) / 2)
    // From far away the mountains are higher still, or nobody could see them.
    shared.tall.value = mix(FAR_TALL, NEAR_TALL, ss(0.1, 0.85, z))
    shared.rough.value = mix(0.4, 0.8, ss(0.1, 0.85, z))
    shared.fine.value = WIDE * gl.getPixelRatio() ** 0.65
    cam.updateMatrixWorld()
    made.look(cam)
    const mid = target.set(0, 0, 0).project(cam)
    shared.globe.value.set(mid.x * 0.5 + 0.5, mid.y * 0.5 + 0.5, 0.5 / Math.tan((FOV * rad) / 2) / Math.sqrt(Math.max(0.0001, cam.position.lengthSq() - 1)))
    const each = Math.max(0.0001, cam.position.length() - 1) / (shared.foc.value / gl.getPixelRatio()) // the size of a pixel on the ground
    shimmer.px.value = gl.getPixelRatio()
    shimmer.wide.value = Math.max(0.0021, each * mix(17, 30, shared.near.value))
    return each
  }
  let grain = 0.001
  function draw() {
    if (stale) {
      grain = place()
      gl.setRenderTarget(still)
      gl.clear()
      gl.render(made.scene, cam)
      gl.setRenderTarget(null)
      stale = false
      name()
    }
    gl.clear()
    gl.render(made.gold, cam)
  }

  /* ---------- the names ---------- */
  const point = new THREE.Vector3()
  let tabs = [0, 0, 0, 0] // where the two buttons for the kinds are
  function put(s, high) {
    point.fromArray(s.p).multiplyScalar(1 + high)
    const facing = point.dot(target.copy(cam.position).sub(point).normalize())
    point.project(cam)
    return [(point.x * 0.5 + 0.5) * el.clientWidth, (0.5 - point.y * 0.5) * el.clientHeight, facing]
  }
  function name() {
    if (down) return // they have gone, and come back when you do
    if (view.z > NEAR !== was) reachable()
    const w = el.clientWidth,
      h = el.clientHeight,
      taken = [],
      screen = [8, 8, w - 8, h - 8],
      ring = 13
    if (was) {
      taken.push([0, 0, 190, 76])
      for (const { o, ...c } of names) {
        const [x, y] = put(c, 0.006),
          [a, b] = [o.offsetWidth / 2, o.offsetHeight / 2],
          near = clamp(x, Math.min(a + 10, x + 90), Math.max(w - a - 10, x - 90)) // one that has nearly left the screen comes back
        o.hidden = dot(spot(view.lon, view.lat), alps.p) < 0.97 // nobody needs them in Canada
        if (o.hidden) continue
        o.style.transform = `translate(${near - a}px,${y - b}px)`
        taken.push([near - a, y - b, near + a, y + b])
      }
    }
    const mine = []
    taken.push(tabs)
    for (const s of stops) {
      const [x, y, facing] = put(s, (s.up || 1) * 0.8 * shared.tall.value)
      s.seen = !s.o.disabled && facing > 0.1 && x > 0 && x < w && y > 0 && y < h
      // What is on the other side waits at the edge of the screen that is nearer to it, so that a game pad finds it there.
      ;[s.x, s.y] = s.seen ? [x, y] : [turned(s.globe[0] - view.lon) < 0 ? 0 : w, h * 0.4]
      s.o.classList.toggle('far', !s.seen)
      if (s.seen) mine.push(s)
    }
    for (const s of mine) taken.push([s.x - ring, s.y - ring, s.x + ring, s.y + ring])
    for (const s of stops) {
      if (s.seen) {
        // It keeps away from the gold, and from far away also from the mountains that stand there.
        const gap = s.near ? 4 : h * (s === alps ? 0.062 : 0.035),
          at = beside({ x: s.x, y: s.y, w: s.o.offsetWidth + 2 * gap, h: s.o.offsetHeight + 2 * gap }, taken, screen, s.side)
        s.side = at.side
        taken.push(at.box)
        s.o.style.transform = `translate(${s.x + at.at[0] + gap}px,${s.y + at.at[1] + gap}px)`
      } else s.o.style.transform = `translate(${s.x}px,${s.y}px)`
    }
  }
  const box = () => el.getBoundingClientRect()
  // Where on the globe a spot of the screen is, or nothing beside it.
  const ray = new THREE.Raycaster(),
    ball = new THREE.Sphere(new THREE.Vector3(), 1)
  function ground(x, y) {
    const b = box()
    ray.setFromCamera(new THREE.Vector2(((x - b.x) / b.width) * 2 - 1, 1 - ((y - b.y) / b.height) * 2), cam)
    return ray.ray.intersectSphere(ball, point) && point.toArray()
  }
  // The place that is pointed at. From far away that can be anywhere in the Alps.
  function under(x, y, slack) {
    const b = box(),
      off = (s) => Math.hypot(s.x + b.x - x, s.y + b.y - y),
      near = stops.filter((s) => s.seen && off(s) < slack).sort((p, q) => off(p) - off(q))[0]
    if (near || was) return near || null
    const p = ground(x, y)
    return p && alps.seen && p.reduce((sum, v, i) => sum + v * alps.p[i], 0) > Math.cos(0.13) ? alps : null
  }

  /* ---------- the clock ---------- */
  // How near the camera may come. The map is only fine enough for a close look where there is somewhere to ski.
  const most = () => {
    const p = spot(view.lon, view.lat)
    return mix(CLOSEST, 0.52, ss(0.09, 0.2, Math.min(...stops.map((s) => Math.acos(clamp(dot(p, s.p), -1, 1))))))
  }
  function frame(now) {
    going = 0
    if (!open || cover) return
    const moves = trip || finger.down || pinch || push.x || push.y || push.in || keys.size || spin.lon || spin.lat || stale
    // The shimmer is slow, so it does not need every picture that the screen could show.
    if (now - last < (moves ? SMOOTH : SHIMMER - 2)) return wake()
    keepUp(now - last, moves)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.long)
      const t = trip.by(trip.t)
      for (const k in view) view[k] = mix(trip.from[k], trip.to[k], t)
      stale = true
      if (trip.t === 1) {
        const { then } = trip
        trip = null
        draw() // the names have to be there before one of them can have the focus
        then?.()
        if (!open || cover) return
      }
    } else if (!down) {
      const x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) - push.x,
        y = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0) + push.y,
        nearer = (keys.has('+') ? 1 : 0) - (keys.has('-') ? 1 : 0) + push.in,
        fast = Math.min(70, (grain / rad) * 620)
      if (!finger.down) {
        spin.lon += ((x * fast) / Math.max(0.4, Math.cos(view.lat * rad)) - spin.lon) * ease(x ? 9 : 3.2, dt)
        spin.lat += (y * fast * 0.7 - spin.lat) * ease(y ? 9 : 3.2, dt)
        const least = (grain / rad) * 4 // slower than a few pixels a second nobody sees it move
        if (!x && Math.abs(spin.lon) < least) spin.lon = 0
        if (!y && Math.abs(spin.lat) < least) spin.lat = 0
        turn(spin.lon * dt, spin.lat * dt)
      }
      if (nearer) zoom(nearer * dt * 0.7)
      if (view.z > most() + 0.002) {
        view.z = mix(view.z, most(), ease(5, dt))
        stale = true
      }
    }
    SHOWN.forEach((a, i) => {
      const { value } = shimmer.lit,
        to = lit?.ids.includes(a.id) ? 1 : 0
      value[i] = calm.matches ? to : value[i] + (to - value[i]) * ease(6, dt)
      if (Math.abs(value[i] - to) < 0.01) value[i] = to
      else busy = true
      const all = shimmer.there.value,
        on = !a.wild === (group !== 'wild') ? 1 : 0
      all[i] = calm.matches || Math.abs(all[i] - on) < 0.01 ? on : all[i] + (on - all[i]) * ease(5, dt)
      if (all[i] !== on) busy = true
    })
    if (!calm.matches) shimmer.time.value += dt
    else shimmer.time.value = 2.2
    draw()
    // Whoever has asked for less motion has gold that lies still, and then nothing has to be drawn at all.
    if (!calm.matches || busy || trip || moves) wake()
  }
  function wake() {
    if (going || !open) return
    if (performance.now() - last > 200) last = performance.now() - 40 // after a rest the first step is a short one
    going = requestAnimationFrame(frame)
  }
  function turn(lon, lat) {
    if (!lon && !lat) return
    view.lon = turned(view.lon + lon)
    view.lat = clamp(view.lat + lat, -62, 78)
    stale = true
  }
  function zoom(by) {
    const z = clamp(view.z + by, 0, Math.max(view.z, most()))
    if (z === view.z) return
    view.z = z
    stale = true
    say()
    wake()
  }

  /* ---------- hands ---------- */
  const end = new AbortController(),
    on = (to, what, f, more) => to.addEventListener(what, f, { signal: end.signal, ...more }),
    spread = () => {
      const [a, b] = tips.values()
      return Math.hypot(a.x - b.x, a.y - b.y) || 1
    },
    stopOf = (e) => stops.find((s) => s.o === e.target.closest?.('.stop'))
  on(el, 'pointerdown', (e) => {
    if (e.target.closest('.back, .groups') || down) return
    if (e.pointerType !== 'mouse') {
      tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (tips.size === 2) {
        pinch = spread()
        aimed = null
        trip = null
        el.setPointerCapture(e.pointerId)
        return
      }
    }
    if (e.button || !finger.start(e)) return
    el.setPointerCapture(e.pointerId)
    dragged = false
    spin.lon = spin.lat = 0
    aimed = stopOf(e) || under(e.clientX, e.clientY, e.pointerType === 'mouse' ? 26 : 40)
    if (e.pointerType !== 'mouse') light(aimed)
    if (aimed?.id) fetchOf(aimed.id)
    wake()
  })
  let trail = []
  on(el, 'pointermove', (e) => {
    if (down) return
    if (tips.has(e.pointerId)) tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch) {
      const now = spread()
      zoom(Math.log(now / pinch) / Math.log(range.far / range.near))
      pinch = now
      return
    }
    const by = finger.move(e)
    if (by) {
      if (e.pointerType !== 'mouse') light(null)
      trip = null
      say()
      const k = grain / rad,
        lon = (-by.dx * k) / Math.max(0.4, Math.cos(view.lat * rad)),
        lat = by.dy * k
      turn(lon, lat)
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { lon, lat, t: e.timeStamp }]
      wake()
    } else if (!finger.down && e.pointerType === 'mouse') {
      const s = stopOf(e) || under(e.clientX, e.clientY, 26)
      light(s)
      if (s?.id) fetchSoon(s.id)
    }
  })
  // Resting on a mountain for a moment is enough to begin with it.
  let soon = 0,
    waits = null
  function fetchSoon(id) {
    if (waits === id || mountain?.id === id) return
    waits = id
    clearTimeout(soon)
    soon = setTimeout(() => {
      waits = null
      if (lit?.id === id && open && !down) fetchOf(id)
    }, 180)
  }
  for (const what of ['pointerup', 'pointercancel'])
    on(el, what, (e) => {
      const was = finger.end(e)
      if (tips.delete(e.pointerId) && pinch) {
        if (tips.size < 2) pinch = null
        for (const id of tips.keys()) finger.end({ pointerId: id })
        return
      }
      if (!was || down) return
      dragged = !was.press
      if (was.press) return void (aimed && choose(aimed))
      const first = trail[0],
        long = first && (e.timeStamp - first.t) / 1000,
        most = e.pointerType === 'mouse' ? 40 : 70 // a mouse has a wide screen to cross, and would throw the globe about
      if (was.speed && long > 0.01 && !calm.matches) for (const k of ['lon', 'lat']) spin[k] = clamp(trail.reduce((sum, p) => sum + p[k], 0) / long, -most, most)
      trail = []
      wake()
    })
  on(el, 'pointerleave', (e) => e.pointerType === 'mouse' && !down && !finger.down && light(null))
  on(
    el,
    'wheel',
    (e) => {
      e.preventDefault()
      if (down) return
      trip = null
      // The spot under the mouse stays under it.
      const from = ground(e.clientX, e.clientY)
      zoom(clamp(-e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.006 : 0.0011))
      place()
      const to = from && ground(e.clientX, e.clientY)
      if (!to) return
      const [a, b] = [lonLat(from), lonLat(to)]
      turn(clamp(turned(a[0] - b[0]), -8, 8), clamp(a[1] - b[1], -8, 8))
    },
    { passive: false },
  )
  const NEARER = { '+': '+', '=': '+', '-': '-', _: '-' }
  on(window, 'keydown', (e) => {
    if (!open || down || stage.inert || e.metaKey || e.ctrlKey || e.altKey) return
    const key = NEARER[e.key] || (/^Arrow/.test(e.key) && e.key)
    if (key) {
      e.preventDefault()
      trip = null
      keys.add(key)
      say()
      return wake()
    }
    if (e.repeat) return
    if (e.key === 'Escape' && back()) e.preventDefault()
    // Enter goes on from wherever you are, without looking for a button first.
    if (e.key === 'Enter' && document.activeElement === stage) {
      e.preventDefault()
      const s = lit || stops.find((s) => s.id === lately?.id && s.group === group) || main()
      choose(s)
    }
  })
  on(window, 'keyup', (e) => keys.delete(NEARER[e.key] || e.key))
  on(window, 'blur', () => keys.clear())
  on(window, 'resize', () => {
    if (stage.inert) return // the picture is stretched for the moment that is left
    const near = Math.abs(view.z - range.first) < 0.02 && !trip
    size()
    if (near) view.z = range.first
    wake()
  })
  // Some browsers throw a still picture away while the page is out of sight.
  on(document, 'visibilitychange', () => {
    if (document.hidden) return
    stale = true
    wake()
  })

  size()
  view.z = range.first
  reachable()
  place()
  await Promise.all([made.scene, made.gold, ahead.scene].map((s) => gl.compileAsync(s, cam)))
  // A graphics card only finishes a shader when something is drawn with it, so everything is drawn once while the title is still in front of it.
  gl.render(ahead.scene, cam)
  draw()
  return {
    picked: pick,
    show() {
      open = true
      size()
      say(GLOBE[pad.on ? 'pad' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'])
      // It comes round from the west, so that everybody sees that it turns.
      if (!calm.matches) Object.assign(view, { lon: home().lon - 75, lat: 30, z: 0 })
      fly(home(), 2.6)
      setTimeout(fetchAll, 2700)
      draw()
    },
    spin(x, y, nearer = 0) {
      if (down) return open ? undefined : mountain.ready.then((m) => m.spin(x, y))
      if (!x && !y && !nearer && !push.x && !push.y && !push.in) return
      Object.assign(push, { x, y, in: nearer })
      if (x || y || nearer) trip = null
      wake()
    },
    back,
    choose: () => choose(main()),
    sort,
    visit,
    // Lets go of everything. The canvas must be out of sight by then.
    free() {
      open = false
      end.abort()
      cancelAnimationFrame(going)
      clearTimeout(soon)
      mountain?.ready.then((m) => m.free())
      made.free()
      ahead.free()
      still.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    ...{ view, gl, stops },
    get mountain() {
      return mountain
    },
    get steady() {
      return !trip && !stale
    },
    // Ends the way that the globe is on, without the pictures in between.
    finish() {
      if (trip) trip.t = 1
      frame(last + 1000)
    },
  }
}
