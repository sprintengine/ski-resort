// Everything is painted with strokes that belong to the thing they paint.
import * as THREE from 'three'
import { S, HALF, rnd } from './world.js'
import { REACH } from './lines.js'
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
    lit: 'fdfaf2',
    warm: 'ffe9c4',
    shade: 'a3bce8',
    deep: '7f9cd8',
    top: '2f6fc4',
    mid: '6fa9e2',
    low: 'd8ecf5',
    haze: 'c3d8ee',
    sun: 'fffbe6',
    cloudA: 'ffffff',
    cloudB: 'b4c8e8',
    rockA: 'b3a69f',
    rockB: '5d6488',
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
const KEYS = Object.keys(LOOKS[0]).filter((k) => k !== 'stars')
export const U = {
  hT: { value: null },
  bT: { value: null },
  brush: { value: null },
  res: { value: new THREE.Vector2() },
  foc: { value: 1 },
  grain: { value: 1 },
  sun: { value: V3(0, 1, 0) },
  stars: { value: 0 },
  t: { value: 0 },
  me: { value: V3() },
  glow: { value: 1 },
  disc: { value: 1 },
  shA: { value: null },
  shB: { value: null },
  shMix: { value: 0 },
  trk: { value: null },
  trkH: { value: 8 },
  trkF: { value: 1 },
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
    up = 0.66 * Math.sin(Math.PI * day),
    moon = hour > 18 || hour < 6.4
  const e = moon ? 0.42 : up,
    z = moon ? -0.45 : 1.75 - 2.75 * day
  U.sun.value.set(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e))
  U.glow.value = moon
    ? Math.max(sm(18, 18.7, hour), 1 - sm(5.8, 6.4, hour)) * (hour > 18 || hour < 6.4 ? 1 : 0)
    : sm(-0.03, 0.09, up)
  U.disc.value = moon ? U.glow.value : 1
}

const COMMON = `precision highp float;precision highp int;
uniform highp sampler2D hT;uniform sampler2D bT,shA,shB,trk;uniform float trkH,trkF,shMix,glow,disc;uniform vec2 res;uniform float foc,grain,stars,t;uniform vec3 sun,me;
${KEYS.map((k) => `uniform vec3 c_${k};`).join('')}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 h4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.53+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.13+vn(p*8.7)*.07;}
float hgt(vec2 p){vec2 q=clamp(p+${HALF}.,0.,${S - 2}.99);ivec2 i=ivec2(q);vec2 f=fract(q);float h=mix(mix(texelFetch(hT,i,0).r,texelFetch(hT,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hT,i+ivec2(0,1),0).r,texelFetch(hT,i+ivec2(1,1),0).r,f.x),f.y);return h-.3*length(max(abs(p)-${HALF - 4}.,0.));}
vec4 ground(vec2 p,float l){vec4 b=textureLod(bT,(p+${HALF}.5)/${S}.,l);float o=smoothstep(960.,1015.,max(abs(p.x),abs(p.y)));b.xy=(b.xy*255.-128.)/127.*(1.-o);vec2 st=(p+${HALF}.)/${S}.;b.z=mix(mix(textureLod(shA,st,l).r,textureLod(shB,st,l).r,shMix),1.,o)*glow;return b;}
vec3 snow(vec2 p,vec4 g){vec3 n=vec3(g.x,sqrt(max(.02,1.-dot(g.xy,g.xy))),g.y);float d=dot(n,sun);float broad=fbm(p/38.);
 float l=smoothstep(.1,.46,d+(broad-.5)*.2)*g.z;
 vec3 s=mix(c_deep,c_shade,smoothstep(-.2,.35,d+(broad-.5)*.5));vec3 c=mix(s,c_lit,l);c=mix(c,c_warm,.62*l*(1.-l)*4.*.55);
 c=mix(c,c_shade,.16*(1.-g.w)*smoothstep(.45,.7,vn(p/9.)));
 float r=smoothstep(.2,.27,1.-n.y+(fbm(p/7.)-.5)*.2)*(1.-g.w);c=mix(c,mix(c_rockB,c_rockA,l*.8+.2*vn(p/2.)),r);
 vec4 k=textureLod(trk,(p+${HALF}.5)/${S}.,0.);if(k.g>.3){float away=length(p-cameraPosition.xz),q=(k.r*255.-128.)/127.*${REACH.toFixed(1)},m=abs(abs(q)-.17),wd=.07+away*.0016;
  float on=smoothstep(0.,.12,trkH-8.-k.b*9.)*trkF*smoothstep(900.,350.,away);c=mix(c,mix(c_deep,c_shade,.35+.4*l),on*.72*(1.-smoothstep(wd,wd*1.5+.05,m)));c=mix(c,c_lit,on*l*.5*smoothstep(.34,.42,abs(q))*smoothstep(.62,.5,abs(q)));}
 vec2 e=p-me.xz;float b=dot(e,e);float hi=clamp(me.y,0.,9.);c=mix(c,c_deep,.62*exp(-b/(.35+hi*.12))*(1.-hi*.07));return c;}
vec3 skyc(vec3 d){float e=d.y;vec3 c=mix(c_low,c_mid,smoothstep(-.02,.2,e+.03*(fbm(d.xz*4.)-.5)));c=mix(c,c_top,smoothstep(.14,.62,e));
 float a=acos(clamp(dot(d,sun),-1.,1.));c=mix(c,c_sun,(.55*exp(-a*a*26.)+.2*exp(-a*3.4))*disc);
 vec2 q=vec2(atan(d.x,d.z),e);float k=smoothstep(.56,.74,fbm(vec2(q.x*3.1+t*.004,q.y*15.)+9.))*smoothstep(.07,.2,e)*(1.-smoothstep(.5,.8,e));
 float under=smoothstep(.35,.7,fbm(vec2(q.x*3.1+t*.004,q.y*15.+.7)+9.));c=mix(c,mix(c_cloudA,c_cloudB,under),k*.8);
 c=mix(c,c_sun,(1.-smoothstep(.043,.047,a))*disc);
 vec2 st=floor(q*70.);float sr=h1(st);c=mix(c,c_sun,stars*step(.985,sr)*smoothstep(.12,.4,e)*step(length(fract(q*70.)-.5),.3));
 for(int i=0;i<3;i++){float f=float(i);vec2 m=vec2(q.x*(3.4+f*1.6)+f*17.+4.,f*5.);float rg=1.-abs(fbm(m)*2.-1.);float top=(.150-.055*f)*(.35+.9*rg*rg)+.035*(fbm(m*5.)-.5);top-=.012*f;
  if(e<top){float dl=fbm(m+vec2(.09,0.))-fbm(m-vec2(.09,0.))+.55*(fbm(vec2(q.x*26.+e*30.,e*22.+f))-.5);float li=smoothstep(-.1,.16,dl);float down=(top-e)/.12;vec3 mc=mix(mix(c_deep,c_shade,.45),mix(c_lit,c_warm,.35),li);mc=mix(mc,mix(c_rockB,c_rockA,li),smoothstep(.6,.75,fbm(vec2(q.x*40.,e*60.)))*.55);c=mix(mc,c_haze,clamp(.62-.13*f+down*.38,0.,.97));}}
 float ms=fbm(vec2(q.x*5.,e*34.));vec3 mist=mix(mix(c_haze,c_shade,.45),mix(c_haze,c_low,.55),smoothstep(.3,.7,ms));return mix(c,mist,smoothstep(.03,-.04,e+.03*(ms-.5)));}
vec3 fogc(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);float a=max(0.,dot(v/d,sun));return mix(c,mix(c_haze,c_low,.45*a*a*a),1.-exp(-pow(d/1500.,1.35)));}
`
const PLACE = `vec4 place(vec3 w,vec2 o,float bias){vec4 v=viewMatrix*vec4(w,1.);vec4 c=projectionMatrix*v;float z=min(v.z+bias,-.31);if(v.z>-.35)return vec4(2.,2.,2.,1.);c.z=(projectionMatrix[2][2]*z+projectionMatrix[3][2])/(-z)*c.w;c.xy+=o/res*2.*c.w;return c;}
vec2 along(vec3 w,vec3 d){vec3 v=(viewMatrix*vec4(w,1.)).xyz,e=mat3(viewMatrix)*d;float z=max(-v.z,.5);return foc*(e.xy/z+v.xy*e.z/(z*z));}
`
const BRUSHF = `uniform sampler2D brush;varying vec2 u;varying vec4 c;void main(){vec4 b=texture2D(brush,u);float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;gl_FragColor=vec4(c.rgb+(b.r-.5)*.085+h*.14,b.a*c.a);}`
const quadGeo = () => {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}
const mat = (vs, fs, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, ...(o.u || {}) },
    vertexShader: COMMON + PLACE + vs,
    fragmentShader: fs,
    side: THREE.DoubleSide,
    ...(o.p || {}),
  })
const wet = { transparent: true, depthWrite: false }
const add = (scene, geo, m, order) => {
  const o = new THREE.Mesh(geo, m)
  o.frustumCulled = false
  o.renderOrder = order
  scene.add(o)
  return o
}

export function setTracks(data) {
  const t = new THREE.DataTexture(data, S, S)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  U.trk.value = t
}
export function setup(world) {
  const h = new THREE.DataTexture(world.H, S, S, THREE.RedFormat, THREE.FloatType)
  h.needsUpdate = true
  U.hT.value = h
  const tall = new THREE.DataTexture(world.T, S, S, THREE.RedFormat, THREE.FloatType)
  tall.needsUpdate = true
  U.tall = { value: tall }
  const b = new THREE.DataTexture(world.B, S, S)
  b.minFilter = THREE.LinearMipmapLinearFilter
  b.magFilter = THREE.LinearFilter
  b.generateMipmaps = true
  b.anisotropy = 8
  b.needsUpdate = true
  U.bT.value = b
  const w = 128,
    hh = 48,
    d = new Uint8Array(w * hh * 4),
    cl = (v) => Math.max(0, Math.min(1, v)),
    lane = Array.from({ length: hh }, () => [rnd(), rnd(), rnd()])
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (y / hh) * 2 - 1,
        L = lane[y],
        b = (L[0] + lane[Math.min(hh - 1, y + 1)][0]) / 2,
        s = 0.03 + L[1] * 0.1,
        e = 0.78 + L[2] * 0.2 - v * v * 0.12
      const a = cl((u - s) * 20) * cl((e - u) * 8) * cl((1 - Math.abs(v)) * 5) * (0.7 + 0.3 * b),
        i = (y * w + x) * 4
      d[i] = 255 * cl(0.5 + (b - 0.5) * 0.8 + (Math.abs(v) > 0.72 ? 0.16 : 0))
      d[i + 3] = 255 * a
    }
  const br = new THREE.DataTexture(d, w, hh)
  br.minFilter = THREE.LinearMipmapLinearFilter
  br.magFilter = THREE.LinearFilter
  br.generateMipmaps = true
  br.needsUpdate = true
  U.brush.value = br
}
const SKYF = `uniform sampler2D skyT;vec3 skyb(vec3 d){return texture2D(skyT,vec2(atan(d.x,d.z)/6.2831853+.5,(d.y+.4)/1.4)).rgb;}
`
// The sky is worked out once into a flat picture, and again while the light changes.
const skyRT = new THREE.WebGLRenderTarget(2048, 700, { depthBuffer: false, wrapS: THREE.RepeatWrapping })
U.skyT = { value: skyRT.texture }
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
  return (gl, target, from, to) => {
    const y = Math.floor(from * target.height),
      h = Math.ceil(to * target.height) - y
    target.scissorTest = true
    target.scissor.set(0, y, target.width, h)
    gl.setRenderTarget(target)
    gl.render(scene, blank)
    gl.setRenderTarget(null)
  }
}
const blank = new THREE.Camera()
const shade = () =>
  new THREE.WebGLRenderTarget(S, S, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    format: THREE.RedFormat,
  })
let paintSky, castShadow, front, behind
const STRIPS = 96
let strip = 0,
  moved = 0
const castSun = { value: V3(0, 1, 0) }
// Keeps the sky and the shadows up with the sun. A new set of shadows is drawn out of sight, and then faded in.
export function follow(gl, now, all) {
  if (!paintSky) {
    paintSky = plate(
      'varying vec2 v;void main(){float a=(v.x-.5)*6.2831853,y=min(.9999,v.y*1.4-.4),r=sqrt(1.-y*y);gl_FragColor=vec4(skyc(vec3(sin(a)*r,y,cos(a)*r)),1.);}',
    )
    castShadow = plate(
      `uniform highp sampler2D tall;uniform vec3 from;varying vec2 v;void main(){vec2 p=v*${S}.-.5;float y=texelFetch(hT,ivec2(p),0).r+.25;float l=max(length(from.xz),.001);vec2 d=from.xz/l;float up=max(from.y,.05)/l,lit=1.,s=1.2;
      for(int i=0;i<72;i++){vec2 q=p+d*s;if(q.x<1.||q.y<1.||q.x>${S - 2}.||q.y>${S - 2}.)break;ivec2 k=ivec2(q+.5);float h=texelFetch(tall,k,0).r;
      lit=min(lit,clamp((y+s*up-h)/(.25+s*.03)+.7,0.,1.));if(lit<=0.)break;s+=max(.9,s*.055);}gl_FragColor=vec4(lit,0.,0.,1.);}`,
      { from: castSun, tall: U.tall },
    )
    front = shade()
    behind = shade()
  }
  // The small copies of the picture are only needed once it is finished.
  const draw = (k) => {
    behind.texture.generateMipmaps = k === STRIPS - 1
    castShadow(gl, behind, k / STRIPS, (k + 1) / STRIPS)
    paintSky(gl, skyRT, k / STRIPS, (k + 1) / STRIPS)
  }
  if (all) {
    castSun.value.copy(U.sun.value)
    for (let n = 0; n < 2; n++) {
      for (let k = 0; k < STRIPS; k++) draw(k)
      ;[front, behind] = [behind, front]
    }
    U.shA.value = behind.texture
    U.shB.value = front.texture
    U.shMix.value = 1
    strip = 0
    moved = now
    return
  }
  U.shMix.value = Math.min(1, (now - moved) / 900)
  if (U.shMix.value < 1) return
  // Nothing is worked out again until the sun has moved far enough to see.
  if (strip === 0 && castSun.value.angleTo(U.sun.value) < 0.008) return
  if (strip === 0) castSun.value.copy(U.sun.value)
  draw(strip++)
  if (strip === STRIPS) {
    strip = 0
    moved = now
    U.shA.value = front.texture
    U.shB.value = behind.texture
    U.shMix.value = 0
    ;[front, behind] = [behind, front]
  }
}
export function sky(scene) {
  add(
    scene,
    new THREE.PlaneGeometry(2, 2),
    mat(
      `uniform mat4 inv;varying vec3 d;void main(){vec4 p=inv*vec4(position.xy,1.,1.);d=p.xyz/p.w-cameraPosition;gl_Position=vec4(position.xy,.99999,1.);}`,
      COMMON + SKYF + `varying vec3 d;void main(){gl_FragColor=vec4(skyb(normalize(d)),1.);}`,
      { u: { inv: (U.inv = { value: new THREE.Matrix4() }) }, p: { depthWrite: false } },
    ),
    -10,
  )
  const n = 100003,
    a = new Float32Array(n * 4),
    g = quadGeo()
  let step = 61819
  for (let i = 0; i < n; i++) {
    const k = (i * step) % n,
      y = -0.34 + (1.34 * (k + 0.5)) / n,
      r = Math.sqrt(1 - Math.min(1, y * y)),
      p = k * 2.399963
    a.set([Math.cos(p) * r, y, Math.sin(p) * r, rnd()], i * 4)
  }
  g.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4))
  g.instanceCount = n
  add(
    scene,
    g,
    mat(
      SKYF +
        `attribute vec4 s;varying vec2 u;varying vec4 c;void main(){vec3 d=normalize(s.xyz);vec3 w=cameraPosition+d*4000.;vec4 q=projectionMatrix*viewMatrix*vec4(w,1.);if(q.w<0.||abs(q.x)>q.w*1.1||abs(q.y)>q.w*1.1){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec3 e=normalize(cross(vec3(0,1,0),d));float a=acos(clamp(dot(d,sun),-1.,1.));vec3 ring=normalize(cross(sun,d));if(dot(ring,e)<0.)ring=-ring;
   float an=(fbm(vec2(atan(d.x,d.z)*2.5,d.y*6.))-.5)*2.2+(s.w-.5)*.35+.05*sin(t*.5+s.w*40.);vec3 up=cross(d,e);vec3 f=e*cos(an)+up*sin(an);if(d.y<.1)f=mix(e*.5+up*(s.w-.5)*2.,f,smoothstep(.06,.12,d.y));
   f=normalize(mix(f,ring*(dot(ring,f)<0.?-1.:1.),clamp(1.35*exp(-a*3.2),0.,1.)));
   vec2 r=normalize(along(w,f));float k=clamp(foc/900.,.6,1.6)*mix(.7,1.,grain);if(d.y<.14)k*=.72;if(a<.065)k*=.45;vec2 z=vec2(30.,6.6)*k*(.75+.5*fract(s.w*7.3));
   vec3 col=skyb(d)+(s.w-.5)*.055+vec3(fract(s.w*91.)-.5,0.,.5-fract(s.w*91.))*.045;c=vec4(col,.95);u=vec2(position.x,position.y*.5+.5);
   gl_Position=place(w,r*(position.x-.5)*z.x+vec2(-r.y,r.x)*position.y*z.y*.5,0.);gl_Position.z=.99995*gl_Position.w;}`,
      BRUSHF,
      { p: wet },
    ),
    -9,
  )
}
export function terrain(scene, world) {
  const n = 160,
    rings = [],
    pg = new THREE.PlaneGeometry(n, n, n, n)
  pg.rotateX(-Math.PI / 2)
  for (let k = 0; k < 7; k++) {
    const s = 2 ** k,
      u = { mid: { value: new THREE.Vector2() }, s: { value: s }, hole: { value: k ? ((n / 2 - 5) * s) / 2 : 0 } }
    add(
      scene,
      pg,
      mat(
        `uniform vec2 mid;uniform float s;varying vec3 w;varying vec2 l;void main(){l=position.xz*s;vec2 p=mid+l;w=vec3(p.x,hgt(p),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        COMMON +
          `uniform float hole;varying vec3 w;varying vec2 l;void main(){if(max(abs(l.x),abs(l.y))<hole)discard;vec4 g=texture2D(bT,(w.xz+${HALF}.5)/${S}.);float o=smoothstep(960.,1015.,max(abs(w.x),abs(w.z)));g.xy=(g.xy*255.-128.)/127.*(1.-o);vec2 st=(w.xz+${HALF}.)/${S}.;g.z=mix(mix(texture2D(shA,st).r,texture2D(shB,st).r,shMix),1.,o)*glow;vec3 c=snow(w.xz,g);c+=(vn(w.xz*vec2(5.,1.3))-.5)*.05;gl_FragColor=vec4(fogc(c,w),1.);}`,
        { u },
      ),
      0,
    )
    rings.push({ u, s })
  }
  // Strokes: rings of world cells round the camera, each ring twice as coarse as the last. They are
  // drawn in tiles of 24 by 24, so that the tiles out of sight cost nothing.
  const N = 240,
    C = 24,
    corner = new Float32Array(C * C * 12),
    cell = new Float32Array(C * C * 8),
    idx = []
  for (let i = 0; i < C * C; i++) {
    const k = (i * 361) % (C * C),
      b = i * 4
    corner.set([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], i * 12)
    for (let j = 0; j < 4; j++) cell.set([k % C, Math.floor(k / C)], (b + j) * 2)
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  const tiles = () => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(corner, 3))
    g.setAttribute('s', new THREE.BufferAttribute(cell, 2))
    g.setIndex(idx)
    const a = new THREE.InstancedBufferAttribute(new Float32Array(200 * 2), 2)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('tile', a)
    return g
  }
  const bands = []
  for (let k = 0; k < 11; k++) {
    const u = {
      mid: { value: new THREE.Vector2() },
      inn: { value: new THREE.Vector2() },
      s: { value: 1 },
      first: { value: k ? 0 : 1 },
    }
    const g = tiles()
    const m = add(
      scene,
      g,
      mat(
        `attribute vec2 s,tile;uniform vec2 mid,inn;uniform float s_,first;varying vec2 u;varying vec4 c;`.replace('s_', 'cs') +
          `void main(){gl_Position=vec4(2.,2.,2.,1.);
     vec2 q=s+tile*${C}.;vec4 r=h4(q);vec2 p=(q+r.xy)*cs;float R=${N / 2}.*cs;vec2 a=abs(p-mid),b=abs(p-inn);float o=1.-smoothstep(.76,.9,max(a.x,a.y)/R);float i=first>.5?1.:smoothstep(.72,.86,max(b.x,b.y)/(R*.5));float f=min(o,i);if(f<.02)return;
     vec3 w=vec3(p.x,hgt(p),p.y);vec4 k=projectionMatrix*viewMatrix*vec4(w,1.);if(k.w<.5||abs(k.x)>k.w*1.15||abs(k.y)>k.w*1.2)return;
     float px=cs*foc/k.w;float lod=log2(max(1.,cs));vec4 gd=ground(p,lod);vec2 dn=gd.xy;float dl=length(dn);dn=dl>.02?dn/dl:vec2(0.,1.);
     float an=(vn(p/21.)-.5)*mix(3.4,.7,gd.w)+(r.z-.5)*mix(.8,.3,gd.w);dn=mat2(cos(an),sin(an),-sin(an),cos(an))*dn;
     float e=cs*1.5;vec2 z=along(w,vec3(dn.x*e,hgt(p+dn*e)-w.y,dn.y*e));float zl=length(z);vec2 d=zl>.01?z/zl:vec2(1.,0.);
     vec2 sz=vec2(px*3.7,px*.66)*(.7+.6*r.w)*(.35+.65*f);sz.x*=mix(.55,1.,clamp(zl/(px*1.5),0.,1.));sz=clamp(sz,vec2(4.,1.7),vec2(84.,14.));
     vec3 col=snow(p,gd);float v=r.z-.5;float pt=vn(p/vec2(5.,5.)+40.);col+=v*.05+vec3(1.,.1,-.9)*(r.w-.5)*.035;col=mix(col,c_shade,smoothstep(.55,1.,pt*.75+r.x*.4)*.3);col=mix(col,c_warm,smoothstep(.6,1.,(1.-pt)*.75+r.y*.4)*.28);
     c=vec4(fogc(col,w),.93*smoothstep(0.,.3,f));u=vec2(position.x,position.y*.5+.5);
     gl_Position=place(w,d*(position.x-.5)*sz.x+vec2(-d.y,d.x)*position.y*sz.y*.5,.2+.006*k.w);}`,
        BRUSHF,
        { u: { mid: u.mid, inn: u.inn, cs: u.s, first: u.first }, p: wet },
      ),
      20 - k,
    )
    bands.push({ u, m, g })
  }
  const f = V3(),
    fr = new THREE.Frustum(),
    pm = new THREE.Matrix4(),
    ball = new THREE.Sphere()
  return (cam) => {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (const r of rings) {
      const q = r.s * 2
      r.u.mid.value.set(Math.round(cam.position.x / q) * q, Math.round(cam.position.z / q) * q)
    }
    cam.getWorldDirection(f)
    f.y = 0
    f.normalize()
    const s0 = 0.055 * U.grain.value
    bands.forEach((b, k) => {
      const s = s0 * 2 ** k,
        R = (N / 2) * s
      b.m.visible = R < 5200
      b.u.s.value = s
      b.u.mid.value.set(cam.position.x + f.x * R * 0.55, cam.position.z + f.z * R * 0.55)
      b.u.inn.value.set(cam.position.x + f.x * R * 0.275, cam.position.z + f.z * R * 0.275)
      if (!b.m.visible) return
      const w = C * s,
        mx = b.u.mid.value.x,
        mz = b.u.mid.value.y,
        ix = b.u.inn.value.x,
        iz = b.u.inn.value.y,
        reach = R * 0.9,
        x0 = Math.floor((mx - reach) / w),
        z0 = Math.floor((mz - reach) / w),
        at = b.g.attributes.tile
      let n = 0
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 11; i++) {
          // Going round by remainder keeps neighbouring strokes overlapping in the same order as you move.
          const X = x0 + ((((i - x0) % 11) + 11) % 11),
            Z = z0 + ((((j - z0) % 11) + 11) % 11),
            cx = (X + 0.5) * w,
            cz = (Z + 0.5) * w
          if (Math.abs(cx - mx) > reach + w / 2 || Math.abs(cz - mz) > reach + w / 2) continue
          if (k && Math.max(Math.abs(cx - ix), Math.abs(cz - iz)) + w / 2 < R * 0.36) continue
          ball.center.set(
            cx,
            world.height(cx, cz) - 0.3 * Math.hypot(Math.max(0, Math.abs(cx) - HALF), Math.max(0, Math.abs(cz) - HALF)),
            cz,
          )
          ball.radius = w * 1.25 + 2
          if (fr.intersectsSphere(ball)) at.setXY(n++, X, Z)
        }
      at.needsUpdate = true
      b.g.instanceCount = n
      b.m.visible = n > 0
    })
  }
}
// One tree, a metre tall, made of boughs that each carry a pad of snow. `kind` is a slender fir, a broad one, a small
// bowed one or a bare larch, and `level` is how much of it there is: 0 is close by, and 3 is far away.
function treeShape(kind, level) {
  let seed = 31 + kind * 7
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    { sin, cos, max, sqrt, PI } = Math,
    at = [],
    nor = [],
    dir = [],
    cor = [],
    own = [],
    ix = []
  // A small tree bows over under the weight of its snow.
  const bow = (p) => {
    const t = kind === 2 ? max(0, p.y - 0.35) : 0
    return p.set(p.x + 1.05 * t * t, p.y - 0.62 * t * t, p.z)
  }
  // `what` is 0 for needles, 1 for snow and 2 for wood, and `dim` is how deep inside the tree it is.
  const vert = (p, n, d, c, what, q, dim) => {
    at.push(p.x, p.y, p.z)
    nor.push(n.x, n.y, n.z)
    dir.push(d.x, d.y, d.z)
    cor.push(...c)
    own.push(what, q, dim)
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
  const stroke = (p, d, n, len, wid, what, dim) => {
    const k = at.length / 3,
      q = dice()
    d = d.clone().normalize()
    for (const c of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ])
      vert(p, n, d, [...c, len, wid], what, q, dim)
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const twig = (a, b, wid, what = 2) => {
    const d = b.clone().sub(a)
    stroke(a.clone().addScaledVector(d, 0.5), d, V3(d.x, 0.4, d.z).normalize(), d.length() * 1.15, wid, what, 0)
  }
  if (kind === 3) {
    for (let i = 0; i < 6; i++) twig(V3(0, i / 6 - 0.02, 0), V3(0.012 * sin(i * 2), (i + 1) / 6, 0), 0.034 * (1.06 - i / 6))
    const n = [46, 26, 18, 12][level]
    for (let i = 0; i < n; i++) {
      const y = 0.16 + (0.78 * i) / n,
        a = i * 2.4,
        L = (0.27 * (1 - y) + 0.03) * (0.75 + 0.5 * dice()),
        out = (s, u) => V3(cos(a) * L * s, y + u * L, sin(a) * L * s)
      twig(out(0, 0), out(0.55, -0.16), 0.011)
      twig(out(0.5, -0.16), out(1, 0.05), 0.008)
      if (level) continue
      for (const s of [-1, 1])
        twig(out(0.6, -0.14), out(0.85, 0.08).add(V3(-sin(a) * s, 0, cos(a) * s).multiplyScalar(L * 0.28)), 0.005)
      if (i % 3 === 0) twig(out(0.1, -0.01), out(0.55, -0.12), 0.012, 1)
    }
  } else {
    const [tiers, per, wide, low] = [
        [[10, 10, 7][level], 4, 0.16, 0.13],
        [[8, 8, 6][level], [6, 6, 5][level], 0.27, 0.15],
        [[5, 5, 4][level], [5, 5, 4][level], 0.33, 0.2],
      ][kind],
      sides = [8, 6, 5, 4][level]
    // The dark middle, which shows wherever two boughs part.
    sheet(
      (u, v) => {
        const r = 0.004 + wide * [0.42, 0.42, 0.5, 0.4][level] * (1 - u)
        return bow(V3(cos(v * 2 * PI) * r, 0.07 + 0.9 * u, sin(v * 2 * PI) * r))
      },
      kind === 2 ? 4 : 1,
      sides,
      0,
      1,
      -1,
    )
    if (level === 3)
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
    if (level < 2) sheet((u, v) => V3(cos(v * 2 * PI) * 0.022, u * 0.16, sin(v * 2 * PI) * 0.022), 1, 5, 2, 0.4, -1)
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
        (u, v) => on(u * (level ? 1.03 : 0.93), (v * 2 - 1) * (level ? 1.1 : 0.92), -0.004),
        [4, 2, 1][level],
        [4, 2, 2][level],
        0,
        0.45,
      )
      sheet(snow, [5, 3, 2][level], [6, 4, 2][level], 1, rim)
      // Needles hang from the edge of the bough, and paint lies along the snow.
      const fringe = [22, 6, 0][level]
      for (let i = 0; i < fringe; i++) {
        const v = ((i + dice()) / fringe) * 2 - 1,
          t = 0.98 - 0.62 * v * v - 0.1 * dice(),
          p = on(t, v * 1.05, -0.006 - 0.012 * dice()),
          d = nose.clone().add(V3(-s * v * 0.8, -0.2 * dice(), c * v * 0.8))
        stroke(p, d, up, (0.05 + 0.24 * L) * (0.8 + 0.5 * dice()), (0.006 + 0.03 * L) * (level ? 2.4 : 1), 0, 0.2 * dice())
      }
      const marks = [28, 3, 0][level]
      for (let i = 0; i < marks; i++) {
        const u = 0.12 + 0.76 * dice(),
          v = 0.14 + 0.72 * dice(),
          p = snow(u, v),
          d = snow(u + 0.05, v).sub(snow(u - 0.05, v)),
          n = snow(u, v + 0.03)
            .sub(snow(u, v - 0.03))
            .cross(d)
            .normalize()
        stroke(p, d, n, L * 0.4 + 0.012, W * (level ? 0.3 : 0.16) + 0.002, 1, rim(u, v))
      }
    }
    for (let i = 0; i < tiers && level < 3; i++) {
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
    sheet(tip, level > 1 ? 1 : 3, level > 1 ? 3 : 6, 1, 0, -1)
  }
  const g = new THREE.InstancedBufferGeometry()
  for (const [k, a, s] of [
    ['position', at, 3],
    ['nor', nor, 3],
    ['dir', dir, 3],
    ['cor', cor, 4],
    ['own', own, 3],
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
  g.setIndex(ix)
  return g
}
export function forest(scene, trees) {
  const shape =
    LIGHT +
    `attribute vec3 nor,dir,own;attribute vec4 cor,tree;attribute float sd;varying vec2 u;varying vec4 c;void main(){float h=tree.w;
   float ca=cos(sd*40.),sa=sin(sd*40.);mat2 m=mat2(ca,sa,-sa,ca);vec3 o=position,n=nor,d=dir;
   o.xz*=(.86+.3*fract(sd*17.))*(1.+.17*sin(sd*90.+atan(o.z,o.x+.0001)*2.+o.y*9.));o.xz=m*o.xz;n.xz=m*n.xz;d.xz=m*d.xz;
   o.xz+=(vec2(fract(sd*23.),fract(sd*31.))-.5)*.16*o.y*o.y;o.x+=.006*sin(t*1.3+sd*30.)*o.y*o.y*2.;vec3 w=tree.xyz+o*h;float vz=max(.1,-(viewMatrix*vec4(w,1.)).z),px=foc/vz*h,q=own.y;
   float s=dot(n,sun),l=smoothstep(-.2,.5,s+(q-.5)*.22);vec3 col;
   vec3 white=mix(mix(c_deep,c_shade,smoothstep(-.7,.25,s+n.y*.35)),c_lit,l);white=mix(white,c_warm,l*(1.-l)*1.5);if(own.x>.5&&own.x<1.5)white=mix(white,mix(c_shade,c_deep,.35),.62*own.z);
   vec3 green=mix(c_treeB,c_treeA,(l*.62+q*.3)*(1.-own.z*.8))*mix(vec3(.8,1.08,1.02),vec3(1.),.35);
   if(own.x<.5)col=green*(1.-.3*own.z);else if(own.x<1.5)col=white;else col=lamp(vec3(.5,.29,.22),n,0.);
   if(own.x<1.5)col=mix(col,mix(green,white,.5),.55*smoothstep(260.,1000.,vz));
   float here=smoothstep(.27,.27+1.6/h,length(tree.xz-cameraPosition.xz)/h);if(cor.z==0.){c=vec4(fogc(col,w),here);u=vec2(-9.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);return;}
   col+=(q-.5)*.09;c=vec4(fogc(col,w),here);u=vec2(cor.x,cor.y*.5+.5);vec2 z=along(w,d*h*cor.z);float zl=length(z);vec2 e=zl>.01?z/zl:vec2(0.,-1.);
   vec2 sz=vec2(max(zl,cor.w*px),max(cor.w*px,1.));gl_Position=place(w,e*(cor.x-.5)*sz.x+vec2(-e.y,e.x)*cor.y*sz.y*.5*(own.x==1.?1.:1.25-.85*cor.x),h*(own.x>1.5?0.:.012));}`
  // Trees close by have strokes with soft edges, and the ones far away are plain shapes, which cost much less.
  const rich = mat(
    shape,
    `uniform sampler2D brush;varying vec2 u;varying vec4 c;void main(){vec4 b=texture2D(brush,u);float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;if(c.a<1.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>=c.a)discard;
   if(u.x<-1.){gl_FragColor=vec4(c.rgb,1.);return;}float a=smoothstep(.4,.7,b.a);if(a<.1)discard;gl_FragColor=vec4(c.rgb+(b.r-.5)*.1+h*.14,a);}`,
    { p: { alphaToCoverage: true } },
  )
  const plain = mat(shape, `varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,1.);}`)
  // Soft edges leave the picture a little see-through, and a pale page would shine round every stroke.
  document.querySelector('canvas').style.background = '#000'
  const FAR = [45, 110, 260]
  const kinds = [0, 1, 2, 3].map((kind) =>
    [0, 1, 2, 3].map((level) => {
      const g = treeShape(kind, level),
        a = new THREE.InstancedBufferAttribute(new Float32Array(trees.length * 4), 4),
        b = new THREE.InstancedBufferAttribute(new Float32Array(trees.length), 1)
      a.setUsage(THREE.DynamicDrawUsage)
      b.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute('tree', a)
      g.setAttribute('sd', b)
      g.instanceCount = 0
      return { g, a, b, o: add(scene, g, level < 2 || kind === 3 ? rich : plain, 0) }
    }),
  )
  // Trees that stand together are kept together. The place of a tree decides what kind it is.
  const CELL = 60,
    groves = new Map()
  for (const t of trees) {
    const v = Math.sin(t[0] * 12.99 + t[2] * 78.23) * 43758.5,
      k = v - Math.floor(v),
      key = [t[0], t[2]].map((a) => Math.floor(a / CELL)).join()
    if (!groves.has(key)) groves.set(key, { box: new THREE.Box3(), trees: [] })
    const grove = groves.get(key)
    grove.trees.push([...t, k < 0.05 ? 3 : t[3] < 6 && k < 0.5 ? 2 : k < 0.55 ? 0 : 1])
    for (const y of [0, t[3]]) for (const e of [-3, 3]) grove.box.expandByPoint(V3(t[0] + e, t[1] + y, t[2] + e))
  }
  for (const g of groves.values()) g.mid = g.box.getBoundingSphere(new THREE.Sphere())
  const view = new THREE.Frustum(),
    m = new THREE.Matrix4(),
    ball = new THREE.Sphere(),
    spot = V3()
  // Only the trees that are in the picture are drawn, so the ones close by can afford to be rich.
  scene.onBeforeRender = (_, __, cam) => {
    view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (const k of kinds) for (const d of k) d.g.instanceCount = 0
    const { x, y, z } = cam.position
    for (const { mid, trees } of groves.values()) {
      if (!view.intersectsSphere(mid)) continue
      const near = mid.center.distanceTo(cam.position) - mid.radius < FAR[0]
      for (const [a, b, c, h, sd, kind] of trees) {
        if (near && !view.intersectsSphere(ball.set(spot.set(a, b + h / 2, c), h * 0.62))) continue
        const far = Math.hypot(a - x, b - y, c - z),
          d = kinds[kind][far < FAR[0] ? 0 : far < FAR[1] ? 1 : far < FAR[2] ? 2 : 3],
          i = d.g.instanceCount++,
          to = d.a.array
        to[i * 4] = a
        to[i * 4 + 1] = b
        to[i * 4 + 2] = c
        to[i * 4 + 3] = h
        d.b.array[i] = sd
      }
    }
    for (const k of kinds)
      for (const { g, a, b, o } of k) {
        const n = g.instanceCount
        o.visible = n > 0
        for (const e of [a, b]) {
          e.clearUpdateRanges()
          e.addUpdateRange(0, n * e.itemSize)
          e.needsUpdate = true
        }
      }
  }
  return () => {}
}
// Solid things: a plain shape underneath, and strokes laid over its surface.
const LIGHT = `vec3 lamp(vec3 col,vec3 n,float em){float l=smoothstep(-.25,.75,dot(n,sun));vec3 s=col*mix(c_deep,vec3(.75),.35)*1.05;return mix(mix(s,col*mix(vec3(1.),c_lit,.7)*1.06,l),col,em);}`
const solid = mat(
  LIGHT +
    `attribute vec4 col;varying vec4 c;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);c=vec4(fogc(lamp(col.rgb,n,col.a),w.xyz),1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  `varying vec4 c;void main(){gl_FragColor=c;}`,
)
const coat = mat(
  LIGHT +
    `attribute vec4 iCol,iPos;attribute vec3 iNor,iTan;attribute vec2 iSize;varying vec2 u;varying vec4 c;void main(){gl_Position=vec4(2.,2.,2.,1.);vec4 w=modelMatrix*vec4(iPos.xyz,1.);vec3 n=normalize(mat3(modelMatrix)*iNor);if(dot(n,cameraPosition-w.xyz)<0.&&iPos.w<2.)return;
  vec3 d=mat3(modelMatrix)*iTan;float vz=-(viewMatrix*w).z;if(vz<max(.9,iSize.x*1.1))return;float px=foc/vz;vec2 z=along(w.xyz,d*iSize.x);float zl=min(length(z),iSize.x*px*1.5);vec2 e=zl>.01?normalize(z):vec2(1.,0.);float r=fract(iPos.w*7.7);
  float ln=iPos.w<2.?max(zl,iSize.y*px):zl*1.15;vec2 sz=vec2(max(ln,2.),max(iSize.y*px,iPos.w<2.?1.2:1.3));vec3 k=lamp(iCol.rgb,n,iCol.a)+(r-.5)*.09;c=vec4(fogc(k,w.xyz),.96);u=vec2(position.x,position.y*.5+.5);
  gl_Position=place(w.xyz,e*(position.x-.5)*sz.x+vec2(-e.y,e.x)*position.y*sz.y*.5,.03+.002*vz);}`,
  BRUSHF,
  { p: wet },
)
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
  ]) {
    const n = l.reduce((a, b) => a + b.attributes[k].array.length, 0),
      a = new Float32Array(n)
    let o = 0
    for (const b of l) {
      a.set(b.attributes[k].array, o)
      o += b.attributes[k].array.length
    }
    g.setAttribute(k, new THREE.BufferAttribute(a, s))
  }
  return g
}
export function coatGeo(g, len, wid, cover = 2.4) {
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
    k = Math.floor(k) + (rnd() < k % 1 ? 1 : 0)
    for (let j = 0; j < k; j++) {
      let u = rnd(),
        v = rnd()
      if (u + v > 1) {
        u = 1 - u
        v = 1 - v
      }
      q.copy(A).addScaledVector(B, u).addScaledVector(C, v)
      way.fromArray(w, i)
      if (Math.abs(way.dot(n)) > 0.9) way.set(way.y, way.z, way.x) // the end of a shape has no such way, so any will do
      t.copy(way)
        .addScaledVector(n, -way.dot(n))
        .normalize()
        .applyAxisAngle(n, (rnd() - 0.5) * 0.8)
      const z = 0.7 + 0.6 * rnd()
      out.push([
        q.x,
        q.y,
        q.z,
        rnd(),
        n.x,
        n.y,
        n.z,
        t.x,
        t.y,
        t.z,
        c[(i / 9) * 12],
        c[(i / 9) * 12 + 1],
        c[(i / 9) * 12 + 2],
        c[(i / 9) * 12 + 3],
        len * z,
        wid * z,
      ])
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return fromRows(out)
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
export function thing(g, coatG) {
  const a = new THREE.Mesh(g, solid),
    b = new THREE.Mesh(coatG, coat),
    o = new THREE.Group()
  a.frustumCulled = b.frustumCulled = false
  a.renderOrder = 0
  b.renderOrder = 30
  o.add(a, b)
  return o
}
// Something drawn on a canvas, hung in the world under the same light as everything else.
export function poster(canvas, w, h) {
  const map = new THREE.CanvasTexture(canvas)
  map.anisotropy = 8
  const m = mat(
    LIGHT +
      `varying vec2 v;varying vec4 k;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);k=vec4(fogc(lamp(vec3(1.),normalize(mat3(modelMatrix)*normal),.25),w.xyz),1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform sampler2D map;varying vec2 v;varying vec4 k;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*k.rgb,c.a);}`,
    { u: { map: { value: map } }, p: wet },
  )
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
  o.renderOrder = 31
  return o
}
export function coatOnly(g) {
  const b = new THREE.Mesh(g, coat)
  b.frustumCulled = false
  b.renderOrder = 30
  return b
}
// A crowd in the distance. Each person is a handful of strokes, and all of them are drawn in one go.
export function flock(scene, max, outfits) {
  const strokes = [
    [0, 0.68, -0.22, 0, 1.24, 0.1, 0.38, 0],
    [-0.08, 0.72, -0.16, -0.1, 1.2, 0.12, 0.2, 0],
    [0.08, 0.72, -0.16, 0.1, 1.2, 0.12, 0.2, 0],
    [0, 1.22, 0.12, 0, 1.56, 0.2, 0.27, 2],
    ...[-1, 1].flatMap((s) => [
      [s * 0.14, 0.04, -0.75, s * 0.14, 0.06, 0.95, 0.1, 3],
      [s * 0.09, 0.76, -0.24, s * 0.15, 0.44, 0.14, 0.2, 1],
      [s * 0.15, 0.52, 0.14, s * 0.14, 0.06, -0.02, 0.17, 1],
      [s * 0.2, 1.16, 0.08, s * 0.38, 0.84, 0.36, 0.13, 0],
      [s * 0.38, 0.9, 0.36, s * 0.32, 0.1, -0.55, 0.03, 2],
    ]),
  ]
  const from = [],
    to = [],
    cor = [],
    ix = []
  strokes.forEach((k, i) => {
    for (const c of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ]) {
      from.push(k[0], k[1], k[2])
      to.push(k[3], k[4], k[5])
      cor.push(c[0], c[1], k[6], k[7])
    }
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
  })
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(from, 3))
  g.setAttribute('to', new THREE.Float32BufferAttribute(to, 3))
  g.setAttribute('cor', new THREE.Float32BufferAttribute(cor, 4))
  g.setIndex(ix)
  const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4),
    how = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)
  at.setUsage(THREE.DynamicDrawUsage)
  how.setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('spot', at)
  g.setAttribute('how', how)
  g.instanceCount = 0
  add(
    scene,
    g,
    mat(
      LIGHT +
        `uniform vec3 dye[${outfits.length * 4}];attribute vec3 to;attribute vec4 cor,spot,how;varying vec2 u;varying vec4 c;void main(){
   vec3 n=vec3(how.x,sqrt(max(.01,1.-dot(how.xy,how.xy))),how.y),f=vec3(sin(spot.w),0.,cos(spot.w));f=normalize(f-n*dot(f,n));mat3 m=mat3(cross(n,f),n,f);float cr=cos(how.z),sr=sin(how.z);mat3 tip=mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.);m=m*tip;
   vec3 a=spot.xyz+m*position,b=spot.xyz+m*to,w=mix(a,b,.5);vec4 kk=viewMatrix*vec4(w,1.);if(kk.z>-1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float px=foc/-kk.z;vec2 z=along(w,b-a);float l=length(z);vec2 e=l>.001?z/l:vec2(0.,-1.);vec2 sz=vec2(max(l*1.3,cor.z*px),max(cor.z*px*1.25,.9));
   vec3 col=lamp(dye[int(how.w)*4+int(cor.w)],normalize(m*vec3(position.x*2.,.5,-.4)),0.);c=vec4(fogc(col,w),1.);u=vec2(cor.x,cor.y*.5+.5);
   gl_Position=place(w,e*(cor.x-.45)*sz.x+vec2(-e.y,e.x)*cor.y*sz.y*.5,.25+.007*-kk.z);}`,
      `uniform sampler2D brush;varying vec2 u;varying vec4 c;void main(){vec4 b=texture2D(brush,u);if(b.a<.35)discard;gl_FragColor=vec4(c.rgb+(b.r-.5)*.1,1.);}`,
      { u: { dye: { value: outfits.flat().map(hex) } }, p: { transparent: true } },
    ),
    29,
  )
  return {
    begin: () => (g.instanceCount = 0),
    put(x, y, z, yaw, n, roll, outfit) {
      const i = g.instanceCount++
      at.setXYZW(i, x, y, z, yaw)
      how.setXYZW(i, n[0], n[2], roll, outfit)
    },
    end: () => (at.needsUpdate = how.needsUpdate = true),
    count: () => g.instanceCount,
  }
}
// Loose dabs of paint: the spray off the skis, and the tracks they leave.
export function dabs(scene, max, order, bias) {
  const g = quadGeo(),
    at = (k, s) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(k, a)
      return a
    },
    P = at('iPos', 3),
    D = at('iTan', 3),
    Z = at('iSize', 2),
    C = at('iCol', 2)
  g.instanceCount = max
  add(
    scene,
    g,
    mat(
      `attribute vec3 iPos,iTan;attribute vec2 iSize,iCol;varying vec2 u;varying vec4 c;void main(){gl_Position=vec4(2.,2.,2.,1.);if(iCol.y<.01)return;float vz=-(viewMatrix*vec4(iPos,1.)).z;if(vz<2.)return;float px=foc/vz;vec2 z=along(iPos,iTan*.2);float l=length(z);vec2 e=l>.001?z/l:vec2(1.,0.);vec2 sz=vec2(${bias ? 'max(iSize.x*l/.2,2.)' : 'iSize.x*px'},max(iSize.y*px*${bias ? 'mix(.4,1.,smoothstep(30.,2.,vz))' : '1.'},1.));c=vec4(fogc(mix(c_deep,c_lit,iCol.x),iPos),iCol.y*smoothstep(2.,5.,vz));u=vec2(position.x,position.y*.5+.5);gl_Position=place(iPos,e*(position.x-.5)*sz.x+vec2(-e.y,e.x)*position.y*sz.y*.5,${bias}.+.05);}`,
      BRUSHF,
      { p: wet },
    ),
    order,
  )
  return {
    P,
    D,
    Z,
    C,
    max,
    i: 0,
    put(p, d, l, w, c, a) {
      const i = (this.i = (this.i + 1) % max)
      P.setXYZ(i, ...p)
      D.setXYZ(i, ...d)
      Z.setXY(i, l, w)
      C.setXY(i, c, a)
      return i
    },
    flush() {
      for (const a of [P, D, Z, C]) a.needsUpdate = true
    },
  }
}
