// Paints the model that carve.js has made the shape of, and lights it.
import * as THREE from 'three'
import { BITS, LAYOUT, lay, ROSE, RUN, TABLE } from './carve.js'
import { RELIEF } from './daylight.js'

const LIGHT = `
uniform vec3 sun;uniform sampler2D land,ink;uniform vec4 box;uniform float blank;uniform vec4 roseA,roseB;uniform float lit,dim,sel;uniform int from;uniform vec2 mid;
attribute vec3 at,n;attribute vec4 more,horA,horB,paint;
const vec3 LIT=vec3(1.,.94,.885),WARM=vec3(1.,.70,.53),SHADE=vec3(.585,.56,.90),DEEP=vec3(.36,.33,.72),ROCKA=vec3(.87,.575,.51),ROCKB=vec3(.235,.205,.455),GOLD=vec3(1.,.83,.56);
bool isRun(){return paint.a>1.05&&paint.a<1.5;}
// Whether you can ski by here from the place that is pointed at.
bool leads(){return from>=0&&((int((paint.a-${RUN.toFixed(3)})/.3*${BITS}.+.5)>>from)&1)==1;}
bool isLamp(){return paint.a>1.8&&paint.a<1.95;}
// How much of the paint is there, from 0 to 1. A map of explorer mode is bare paper wherever nobody has been, and the edge of the paint is
// ragged, stroke by stroke. While a sheet is laid over a mountain, the paint goes from the middle outwards.
vec2 onSheet(vec3 p){return (p.xz-box.xy)*box.zw;}
float painted(vec3 p,float r){
  if(blank<=0.)return 1.;
  float seen=smoothstep(0.,.3,texture2D(land,onSheet(p)).r-.35+(r-.5)*.5),gone=blank*1.5-length(onSheet(p)-.5)*1.1;
  return max(seen,1.-smoothstep(0.,.3,gone+(r-.5)*.3));}
const vec3 PAPER=vec3(.945,.885,.775),PENCIL=vec3(.40,.33,.45);
// The paper still has the shape of the mountain, in one soft shade.
vec3 bare(float r){float d=dot(n,normalize(sun));return PAPER*mix(vec3(.66,.63,.74),vec3(1.03),smoothstep(-.3,.75,d+more.z*.12))+(fract(r*9.)-.5)*.02;}
vec3 lightOn(vec3 p,float r){
  vec3 big=vec3(more.x,sqrt(max(.02,1.-dot(more.xy,more.xy))),more.y);
  float d=dot(n,sun),b=dot(big,sun),hor=dot(horA,roseA)+dot(horB,roseB);
  float open=smoothstep(-.06,.05,sun.y/length(sun.xz)-hor+(fract(r*5.1)-.5)*.16);
  float x=min(b,.4+.1*b)+(d-b)*1.5+more.z*.12+(r-.5)*.2;
  float l=smoothstep(.13,.27,x)*open;
  // Pointing at a mountain sends the light over it, from the side that the sun is on.
  float way=.5+dot(p.xz-mid,normalize(sun.xz))/1.7,w=smoothstep(0.,1.,lit*1.7-(1.-way)*.7);
  l=min(1.,l+w*(.16+.2*smoothstep(-.35,.3,x)));
  vec3 c=mix(mix(DEEP,SHADE,smoothstep(-.5,.36,x-.2*(1.-open))),mix(vec3(.86,.77,.93),LIT,smoothstep(.22,.62,x+(r-.5)*.5)),l);
  c=mix(c,WARM,.75*l*(1.-l)*2.4*(.5+.5*r));
  // The ridges have a warm edge on the side that the sun is on.
  c=mix(c,WARM,.75*l*smoothstep(.3,.95,more.z+(r-.5)*.4));
  float rock=smoothstep(.38,.56,more.w+(fract(r*3.7)-.5)*.6)*(1.-min(1.,paint.a)*.6);
  float bit=fract(r*7.3);
  vec3 stone=mix(mix(ROCKB,vec3(.36,.29,.56),bit*(.35+.65*smoothstep(-.7,.1,x))),mix(ROCKA*mix(vec3(.72,.70,.86),vec3(1.06),bit),WARM,.35*r),smoothstep(-.02,.34,x)*(.12+.88*open));
  c=mix(c,stone,rock*.94);
  vec3 own=paint.rgb*mix(vec3(.62,.58,.92),vec3(1.22,1.1,.98),l);
  // The colours of the runs can be told apart in the shade as well.
  if(isRun())own=paint.rgb*mix(vec3(.84,.82,1.),vec3(1.12,1.04,1.),l);
  if(paint.a>2.5)c=mix(mix(SHADE,WARM,.35),LIT,smoothstep(-.35,.6,d));
  else c=paint.a>1.5?paint.rgb:mix(c,own,min(1.,paint.a));
  c=mix(c,c*mix(vec3(1.2,1.03,.94),vec3(1.06,.99,.93),l)+GOLD*.03,w);
  c+=(fract(r*11.)-.5)*(isRun()?.04:.085);
  if(isLamp())c*=.94+.3*lit;
  return mix(c,c*vec3(.62,.58,.78),dim);
}`
const EDGE = `varying vec4 c;void main(){gl_FragColor=c;}`
const FLAT = `varying vec4 c;${LIGHT}void main(){
  float k=painted(at,.5);
  vec3 blankHere=n.y<.05?PAPER*mix(vec3(.50,.45,.56),vec3(.74,.68,.70),smoothstep(-.4,.6,dot(n,normalize(sun)))):bare(.5);
  c=vec4(mix(blankHere,lightOn(at,.5),k),1.);gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`
// The paint is as thick as it is on the slopes in the richest picture, see daylight.js. A small screen has too few dots to show that.
export const THICK = !globalThis.matchMedia?.('(pointer: coarse)').matches
const STROKE = `uniform float foc,drift;uniform vec2 res;varying vec4 c;varying vec2 u;varying float impasto;attribute vec3 dir;attribute vec4 size;${LIGHT}
void main(){
  float r=size.z;vec3 p=at;if(paint.a>2.5)p.x+=.07*sin(drift*.12+paint.a*9.);vec4 v=viewMatrix*vec4(p,1.),k=projectionMatrix*v;
  vec3 eye=normalize(cameraPosition-p);
  // Where the two ends are on the screen gives the way that the stroke runs, and how long it looks from here.
  vec4 a=projectionMatrix*viewMatrix*vec4(p-dir,1.),b=projectionMatrix*viewMatrix*vec4(p+dir,1.);
  vec2 d=(b.xy/max(b.w,.05)-a.xy/max(a.w,.05))*res*.25;float l=length(d),px=foc/max(k.w,.05);
  bool thin=size.w<0.;
  float broad=max(size.y*px*(thin||dir.x==0.?1.:mix(.45,1.,abs(dot(n,eye)))),thin?1.1:1.6)*.5;
  // A stroke on the far side of a ridge would stick out over the top of it. A tree gets narrower towards its tip.
  if(dir.x!=0.&&paint.a<1.5&&!thin)broad*=smoothstep(-.06,.1,dot(n,eye));
  if(dir.x==0.&&size.w==1.)broad*=1.2-position.x;
  float cover=abs(size.w);
  if(isRun()){bool on=leads();broad*=on?1.+.45*sel:1.-.2*sel;broad*=min(1.,res.y*2.2/px);cover*=on?1.:1.-.55*sel;}
  if(isLamp()&&cover<.5)cover*=1.+1.6*lit;
  vec3 hue=lightOn(p,r);
  float dry=painted(at,r);
  if(blank>0.){
    // A run that nobody has skied yet is a line of a pencil, and one that has been skied from its top to its end is painted with a full brush.
    if(isRun()){
      float skied=max(texture2D(ink,onSheet(at)).r,1.-blank),some=smoothstep(.2,.5,skied),whole=smoothstep(.7,.95,skied);bool rim=paint.r>.95;
      broad*=mix(rim?0.:.26,mix(.66,1.3,whole),some);cover*=mix(rim?0.:.8,mix(.8,1.,whole),some);hue=mix(PENCIL,hue,some);
      cover*=smoothstep(.4,.9,dry);
    }else if(dry<1.){
      // The ground has a few thin hatches where it is steep. Nothing else stands on bare paper.
      bool earth=dir.x!=0.&&paint.a<=.5&&!thin,side=n.y<.12;
      float hatch=earth&&!side?step(fract(r*17.),smoothstep(.12,.5,1.-n.y)*.5)*.5:0.;
      if(!side)broad*=mix(.2,1.,dry);
      hue=mix(PENCIL,hue,dry);cover*=mix(hatch,1.,dry);
    }
  }
  // Thick paint takes a broad brush, or nobody could see that it is thick. Bare paper keeps its thin lines.
  ${THICK ? 'impasto=.3;if(dir.x!=0.&&paint.a<=.5&&!thin&&dry>=1.){if(fract(r*23.)<.2)broad=0.;broad*=1.15+.5*smoothstep(.6,1.,fract(r*13.));l*=1.35;impasto=1.7;}' : ''}
  vec2 e=l>.01?d/l:vec2(1.,0.);l=max(l,thin?0.:broad);
  c=vec4(hue,cover);u=vec2(position.x*.5+.5,position.y*.5+.5);if(thin)u=vec2(-1.);
  vec4 near=projectionMatrix*vec4(v.xyz+normalize(-v.xyz)*(isRun()?.014:.004+size.y*.5),1.);
  k.z=near.z/near.w*k.w;
  gl_Position=k;gl_Position.xy+=(e*position.x*l+vec2(-e.y,e.x)*position.y*broad)/res*2.*k.w;
}`
export const BRUSHED = `${THICK ? '#define RELIEF 2\n#define SMALL 1.5,5.' : ''}
uniform sampler2D brush;uniform vec3 sun;varying vec4 c;varying vec2 u;varying float impasto;
const vec3 c_sun=vec3(1.,.83,.56),c_lit=vec3(1.,.94,.885),c_shade=vec3(.585,.56,.90),c_deep=vec3(.36,.33,.72);
${RELIEF}void main(){
  if(u.x<0.){gl_FragColor=c;return;}
  vec4 o=laidOn(u,c.rgb);gl_FragColor=vec4(o.rgb,o.a*c.a);}`
const BACK = `varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.9999,1.);}`,
  FLOOR = `varying vec2 q;uniform vec3 sun;void main(){q=position.xy;vec3 p=vec3(position.x*2.3-sun.x*.35,-.3,position.y*2.3-sun.z*.35);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
const GLOW = `varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(.09,.055,.24,.72*smoothstep(1.,.45,d));}`
// A calm evening, in the colours of the picture behind the title: indigo above, and the last light low down behind the peaks.
const SKY = `uniform vec2 res;uniform float horizon;varying vec2 q;
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(q-vec2(.5,horizon))*vec2(res.x/res.y,1.),s=mat2(.985,.174,-.174,.985)*p;
  float soft=vn(s*vec2(2.2,15.)+3.)*.6+vn(s*vec2(5.,34.))*.4,y=p.y+(soft-.5)*.05;
  vec3 c=mix(vec3(.40,.27,.60),vec3(.215,.18,.53),smoothstep(.02,.2,y));c=mix(c,vec3(.12,.105,.41),smoothstep(.14,.5,y));c=mix(c,vec3(.075,.065,.29),smoothstep(.4,.9,y));
  c=mix(c,vec3(.90,.46,.45),.5*exp(-pow((y-.012)/.062,2.)));
  float lean=p.y-p.x*.05,streak=smoothstep(.57,.74,vn(vec2(p.x*2.3+1.7,lean*44.))*.5+vn(vec2(p.x*5.+9.,lean*105.))*.3+vn(vec2(p.x*16.,lean*260.))*.2);
  c=mix(c,vec3(1.,.47,.30),streak*.72*smoothstep(.0,.05,p.y)*smoothstep(.24,.05,p.y));
  c=mix(c,vec3(.10,.08,.31),smoothstep(.0,-.12,p.y));
  vec2 fine=s*1000.;c+=(vn(fine/vec2(210.,5.))-.5)*.022+(vn(fine/vec2(330.,26.))-.5)*.022;
  gl_FragColor=vec4(c,1.);}`

let seed = 3
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function bristles() {
  const w = 128,
    h = 48,
    d = new Uint8Array(w * h * 4),
    lane = Array.from({ length: h }, () => [rnd(), rnd(), rnd()])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (y / h) * 2 - 1,
        [p, q, r] = lane[y],
        b = (p + lane[Math.min(h - 1, y + 1)][0]) / 2,
        i = (y * w + x) * 4,
        ends = clamp((u - 0.03 - q * 0.1) * 20, 0, 1) * clamp((0.78 + r * 0.2 - v * v * 0.12 - u) * 8, 0, 1)
      d[i] = 255 * clamp(0.5 + (b - 0.5) * 0.8 + (Math.abs(v) > 0.72 ? 0.16 : 0), 0, 1)
      // How high the paint stands, most of all at the sides and where the brush was lifted.
      d[i + 1] = 255 * clamp(0.34 + (b - 0.5) * 0.5 + 0.4 * clamp((Math.abs(v) - 0.5) * 3, 0, 1) + 0.45 * clamp((u - 0.56 - r * 0.2 + v * v * 0.12) * 5, 0, 1), 0, 1) * ends * clamp((1 - Math.abs(v)) * 6, 0, 1)
      d[i + 3] = 255 * ends * clamp((1 - Math.abs(v)) * 5, 0, 1) * (0.7 + 0.3 * b)
    }
  const t = new THREE.DataTexture(d, w, h)
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

// A surface is drawn from corner to corner, and a stroke is drawn as a small square that faces you.
function geometry({ count, index, ...data }) {
  const g = index ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry(),
    Kind = index ? THREE.BufferAttribute : THREE.InstancedBufferAttribute
  for (const [k, n] of Object.entries(LAYOUT)) g.setAttribute(k, new Kind(data[k], n))
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1))
  else {
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.instanceCount = count
  }
  return g
}
// How each part is drawn. The glow must be drawn before the table is, so it does not count as something that can be seen through.
const HOW = {
  sky: { vertexShader: BACK, fragmentShader: SKY, depthWrite: false, depthTest: false },
  glow: { vertexShader: FLOOR, fragmentShader: GLOW, blending: THREE.CustomBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide },
  surface: { vertexShader: FLAT, fragmentShader: EDGE, side: THREE.DoubleSide },
  strokes: { vertexShader: STROKE, fragmentShader: BRUSHED, transparent: true, depthWrite: false, side: THREE.DoubleSide },
}
// What the light has to know about a mountain whose middle is at `x` and `z`.
const lightOf = (shared, x, z) => ({
  ...shared,
  lit: { value: 0 },
  dim: { value: 0 },
  sel: { value: 0 },
  from: { value: -1 },
  mid: { value: new THREE.Vector2(x, z) },
  // For explorer mode: how much of a blank sheet lies over it, and what has been painted on that, see sheet.js.
  ...{ blank: { value: 0 }, land: { value: null }, ink: { value: null }, box: { value: new THREE.Vector4() } },
})
const sharedBy = () => ({
  brush: { value: bristles() },
  sun: { value: new THREE.Vector3(0.5, 0.5, 0.5) },
  roseA: { value: new THREE.Vector4() },
  roseB: { value: new THREE.Vector4() },
  foc: { value: 1 },
  drift: { value: 0 },
  horizon: { value: 0.6 }, // how far up the screen the sky begins
  res: { value: new THREE.Vector2(1, 1) },
})
// The smallest model that there can be. Whoever draws it once has all the shaders of a mountain ready on the graphics card, and they stay there
// until it is let go of. A card can take half a second to prepare them, which would be in the middle of the way to the mountain.
export function sample() {
  const scene = new THREE.Scene(),
    shared = sharedBy(),
    uniforms = lightOf(shared, 0, 0),
    flat = new THREE.PlaneGeometry(2, 2),
    none = Object.fromEntries(Object.entries(LAYOUT).map(([k, n]) => [k, new Float32Array(3 * n)])),
    shapes = { sky: flat, glow: flat, surface: geometry({ ...none, count: 3, index: new Uint32Array([0, 1, 2]) }), strokes: geometry({ ...none, count: 1 }) }
  for (const k in HOW) {
    const m = new THREE.Mesh(shapes[k], new THREE.ShaderMaterial({ uniforms, ...HOW[k] }))
    m.frustumCulled = false
    scene.add(m)
  }
  return { scene, free: () => (letGo(scene), shared.brush.value.dispose()) }
}
function letGo(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
}
// Builds the whole model, with one thing to light up for each mountain.
export function relief({ maps, made, tall }) {
  const scene = new THREE.Scene(),
    blocks = lay(maps, tall),
    shared = sharedBy(),
    all = [] // the numbers that go to the graphics card, see feed
  const add = (g, kind, uniforms, order) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, ...HOW[kind] }))
    m.frustumCulled = false
    m.renderOrder = order
    scene.add(m)
    if (kind === 'surface' || kind === 'strokes') all.push(...Object.values(g.attributes).map((a) => [a, m.material]))
  }
  const flat = new THREE.PlaneGeometry(2, 2),
    wood = lightOf(shared, 0, 0)
  add(flat, 'sky', shared, -3)
  add(flat, 'glow', shared, -2)
  add(geometry(made.table.surface), 'surface', wood, 0)
  add(geometry(made.table.strokes), 'strokes', wood, 1)
  blocks.forEach((b, i) => {
    b.light = lightOf(shared, b.x, b.z)
    b.light.box.value.set(b.x - b.half, b.z - b.deep, 0.5 / b.half, 0.5 / b.deep)
    add(geometry(made.mountains[i].surface), 'surface', b.light, 0)
    add(geometry(made.mountains[i].strokes), 'strokes', b.light, 2)
  })
  const { sun, roseA, roseB } = shared
  return {
    scene,
    tall,
    far: TABLE,
    blocks,
    shared,
    // The lamp stands to the left of whoever is looking, so that the light moves over the slopes as the table turns.
    shine(yaw) {
      const a = yaw - 1.62,
        up = 0.42
      sun.value.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up))
      const f = ((((Math.atan2(sun.value.z, sun.value.x) / 2 / Math.PI) * ROSE) % ROSE) + ROSE) % ROSE,
        w = Array.from({ length: ROSE }, (_, k) => Math.max(0, 1 - Math.min(Math.abs(f - k), ROSE - Math.abs(f - k))))
      roseA.value.fromArray(w, 0)
      roseB.value.fromArray(w, 4)
    },
    // Sends the numbers to the graphics card a few at a time, or it would stand still for all 20 MB of them with the first picture. `rest` is
    // waited for in between. Three.js sends whatever belongs to a mesh before it finds that there is nothing to draw.
    async feed(gl, cam, rest) {
      const few = new THREE.Scene()
      let size = 0
      for (const [a, material] of all) {
        const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('at', a), material)
        m.frustumCulled = false
        few.add(m)
        size += a.array.byteLength
        if (size < 1e6) continue
        await rest()
        gl.render(few, cam)
        few.clear()
        size = 0
      }
      await rest()
      gl.render(few, cam)
    },
    free() {
      letGo(scene)
      shared.brush.value.dispose()
    },
  }
}
