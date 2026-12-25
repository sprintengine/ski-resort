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
const KEYS = Object.keys(LOOKS[0]).filter((k) => k !== 'stars')
export const U = {
  hT: { value: null },
  bT: { value: null },
  nT: { value: null },
  lane: { value: null },
  mT: { value: null },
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
    high = Math.sin(Math.PI * day),
    up = high * (0.36 + 0.27 * high), // low for most of the morning and the afternoon, so that shadows are long
    moon = hour > 18 || hour < 6.4
  const e = moon ? 0.42 : up,
    z = moon ? -0.45 : 1.75 - 2.75 * day
  U.sun.value.set(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e))
  U.glow.value = moon
    ? Math.max(sm(18, 18.7, hour), 1 - sm(5.8, 6.4, hour)) * (hour > 18 || hour < 6.4 ? 1 : 0)
    : sm(-0.03, 0.09, up)
  U.disc.value = moon ? U.glow.value : 1
}

const TILE = 96 // the picture of what the wind does to snow repeats every so many metres
const COMMON = `precision highp float;precision highp int;
uniform highp sampler2D hT;uniform highp sampler2D lane;uniform sampler2D bT,shA,shB,trk,nT;uniform float trkH,trkF,shMix,glow,disc;uniform vec2 res;uniform float foc,grain,stars,t;uniform vec3 sun,me;
${KEYS.map((k) => `uniform vec3 c_${k};`).join('')}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 h4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float hgt(vec2 p){vec2 q=clamp(p+${HALF}.,0.,${S - 2}.99);ivec2 i=ivec2(q);vec2 f=fract(q);float h=mix(mix(texelFetch(hT,i,0).r,texelFetch(hT,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hT,i+ivec2(0,1),0).r,texelFetch(hT,i+ivec2(1,1),0).r,f.x),f.y);return h-.3*length(max(abs(p)-${HALF - 4}.,0.));}
float dip,touch=0.;vec4 nz;
vec3 up3(vec2 g){return vec3(g.x,sqrt(max(.02,1.-dot(g,g))),g.y);}
vec4 laid(vec2 p,vec4 b,float s,float l){float o=smoothstep(960.,1015.,max(abs(p.x),abs(p.y)));nz=textureLod(nT,p/${TILE}.,l+2.4);dip=(b.z-.5)*(1.-o);b.xy=(b.xy*255.-128.)/127.*(1.-o);b.z=mix(smoothstep(.3,.66,s+(nz.z-.5)*.4+touch*.3),1.,o)*glow;return b;}
vec4 ground(vec2 p,float l){vec2 st=(p+${HALF}.5)/${S}.;return laid(p,textureLod(bT,st,l),mix(textureLod(shA,st,l).r,textureLod(shB,st,l).r,shMix),l);}
vec3 snow(vec2 p,vec4 g){vec2 st=(p+${HALF}.5)/${S}.;float off=1.-g.w;vec2 big=(textureLod(bT,st,5.).xy*255.-128.)/127.;vec4 wide=textureLod(nT,p/431.,0.);
 float d=dot(up3(g.xy+(nz.xy-.5)*mix(.12,1.25,off)),sun),b=dot(up3(big),sun),x=min(b,.4+.1*b)+(d-b)*1.5+dip*1.3+(wide.z-.5)*.5+touch*.22;
 float l=smoothstep(.02,.36,x)*g.z;vec3 s=mix(c_deep,c_shade,smoothstep(-.42,.36,x-.26*(1.-g.z)));vec3 c=mix(s,c_lit,l);c=mix(c,c_warm,.5*l*(1.-l)*4.*.6+.2*l*smoothstep(.45,.7,wide.w));
 float r=smoothstep(.22,.27,1.-sqrt(max(.02,1.-dot(g.xy,g.xy)))+(wide.w-.5)*.16+(nz.w-.5)*.1)*off;if(r>0.){vec4 k=textureLod(nT,vec2(p.x+p.y*.4,hgt(p)*.7)/70.,1.);float q=dot(up3(g.xy*.8+(k.xy-.5)*3.2),sun)-b+touch*.3;vec3 rk=mix(c_rockB,mix(c_rockA,c_warm,.25),smoothstep(-.3,.05,q)*(.3+.7*g.z));c=mix(c,rk,r*(1.-.85*smoothstep(.55,.6,k.z+touch*.1)));}
 vec4 k=textureLod(trk,st,0.);if(k.g>.6){float away=length(p-cameraPosition.xz),q=(k.r*255.-128.)/127.*${REACH.toFixed(1)},m=abs(abs(q)-.17),wd=.07+away*.0016;
  float on=smoothstep(0.,.12,trkH-8.-k.b*9.)*trkF*smoothstep(900.,350.,away)*smoothstep(.95,.6,(1.-k.g)*${REACH.toFixed(1)})*mix(1.,.55+.7*touch,smoothstep(.42,.6,textureLod(trk,st,2.5).g));c=mix(c,mix(c_deep,c_shade,.35*l),on*.8*(1.-smoothstep(wd,wd*1.5+.05,m)));c=mix(c,c_lit,on*l*.6*smoothstep(.34,.42,abs(q))*smoothstep(.62,.5,abs(q)));}
 vec2 e=p-me.xz;float hi=clamp(me.y,0.,9.),near=dot(e,e);if(near<400.){c=mix(c,c_deep,.5*exp(-near/(.3+hi*.12))*(1.-hi*.11));
  float sl=max(length(sun.xz),.01);vec2 to=-sun.xz/sl;float rise=max(.2,sun.y/sl-dot(g.xy,to)),a=dot(e,to)-hi/rise,w=abs(dot(e,vec2(-to.y,to.x))),t=a*rise/1.7;
  c=mix(c,mix(c_deep,c_shade,.15),.8*g.z*smoothstep(-.08,.02,t)*smoothstep(1.02,.92,t)*smoothstep(.06,-.04,w-mix(.2,.3,smoothstep(.35,.6,t))*(1.-.5*smoothstep(.78,.86,t)))*(1.-hi*.11));}
 return c;}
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
  U.trk.value = picture(data, S, S)
  // The small copies tell where a place is crossed so often that the tracks run into each other.
  U.trk.value.minFilter = THREE.LinearMipmapLinearFilter
  U.trk.value.generateMipmaps = true
}
const picture = (data, w, h, format = THREE.RGBAFormat, type = THREE.UnsignedByteType) => {
  const t = new THREE.DataTexture(data, w, h, format, type)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
// A square of smooth noise that meets itself at its edges, `n` cells wide. It has its own seed, because `rnd` is shared.
let grit = 11
const quilt = (n) => {
  const a = Float32Array.from({ length: n * n }, () => (grit = (grit * 16807) % 2147483647) / 2147483647)
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v),
      l = ((i % n) + n) % n,
      r = (l + 1) % n,
      p = (((j % n) + n) % n) * n,
      q = (p + n) % (n * n)
    return (a[p + l] * (1 - s) + a[p + r] * s) * (1 - t) + (a[q + l] * (1 - s) + a[q + r] * s) * t
  }
}
// What the wind does to snow: which way it slopes, and two kinds of blotches.
function drifts() {
  const n = 512,
    h = new Float32Array(n * n),
    d = new Uint8Array(n * n * 4),
    [A, B, C, D, E] = [9, 20, 6, 12, 25].map(quilt)
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const u = x / n,
        v = y / n,
        a = A(u * 9, v * 9),
        b = B(u * 20, v * 20),
        e = E(u * 25, v * 25),
        w = Math.sin(6.2832 * (13 * u + 41 * v) + a * 15 + b * 5)
      h[i] = a * 0.9 + b * 0.28 + 0.055 * (w + 0.3 * w * w) * sm(0.4, 0.8, C(u * 6, v * 6))
      d[i * 4 + 2] = 255 * (D(u * 12, v * 12) * 0.6 + e * 0.4)
      d[i * 4 + 3] = 255 * (C(u * 6 + 2.5, v * 6 + 1.5) * 0.6 + B(u * 20 + 7, v * 20) * 0.4)
    }
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const k = (n / TILE) * 255 * 0.5
      d[i * 4] = 127.5 + k * (h[y * n + ((x + n - 1) % n)] - h[y * n + ((x + 1) % n)])
      d[i * 4 + 1] = 127.5 + k * (h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x])
    }
  const t = picture(d, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  return t
}
// Adds the hollows of the ground to its picture, and works out how far across its run each groomed spot is.
function carve(world, ground) {
  const { H, runs } = world,
    d = ground.image.data,
    lane = new Uint16Array(S * S),
    best = new Float32Array(S * S).fill(99),
    r = 4
  for (let j = r; j < S - r; j++)
    for (let i = j * S + r; i < j * S + S - r; i++)
      d[i * 4 + 2] = 127.5 + 90 * (H[i] - (H[i - r] + H[i + r] + H[i - r * S] + H[i + r * S]) / 4)
  for (const { pts, w, name } of runs)
    for (let i = 1; i < pts.length - 1; i++) {
      if (name === 'black' && i > 280 && i < 767) continue // nobody grooms the moguls
      const [x, z] = pts[i],
        R = w + 4,
        tx = pts[i + 1][0] - pts[i - 1][0],
        tz = pts[i + 1][1] - pts[i - 1][1],
        l = Math.hypot(tx, tz)
      for (let c = Math.ceil(z - R); c <= z + R; c++)
        for (let a = Math.ceil(x - R); a <= x + R; a++) {
          if (Math.abs((a - x) * tx + (c - z) * tz) > l * 1.1) continue
          const across = ((a - x) * tz - (c - z) * tx) / l,
            k = (c + HALF) * S + a + HALF
          if (Math.abs(across) >= best[k]) continue
          best[k] = Math.abs(across)
          lane[k] = THREE.DataUtils.toHalfFloat(across)
        }
    }
  U.lane.value = picture(lane, S, S, THREE.RedFormat, THREE.HalfFloatType)
}
// The far mountains, seen all the way round from the middle of the resort. Each column of the picture walks outwards over
// a land of ridges, and keeps the slope and the distance of whatever shows above the land in front of it.
function range() {
  const W = 2048,
    T = 384,
    N = 200,
    land = quilt(64),
    d = new Uint8Array(W * T * 4),
    h = new Float32Array((W + 1) * N),
    far = Array.from({ length: N }, (_, k) => 3.5 * (16 / 3.5) ** (k / (N - 1)))
  for (let i = 0; i <= W; i++) {
    const a = (i / W - 0.5) * 2 * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a)
    for (let k = 0; k < N; k++) {
      const r = far[k],
        x = s * r + 40,
        z = c * r + 40
      let v = 0,
        w = 0.68,
        f = 0.25,
        g = 1
      for (let o = 0; o < 4; o++) {
        const q = 1 - Math.abs(2 * land(x * f + o * 7, z * f + o * 3) - 1)
        v += q * w * g
        g = 0.3 + 0.7 * q
        w *= 0.4
        f *= 2.1
      }
      h[i * N + k] = v * (0.5 + 2.3 * sm(4.5, 10, r) - 0.4 * sm(12, 16, r))
    }
  }
  for (let i = 0; i < W; i++) {
    const a = (i / W - 0.5) * 2 * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a)
    let y = 0
    for (let k = 1; k < N && y < T; k++) {
      const r = far[k],
        o = i * N + k,
        e = (h[o] - 1.5) / r,
        top = Math.min(T, Math.ceil(((e / Math.hypot(1, e) + 0.4) / 0.75) * T))
      if (top <= y) continue
      const out = (h[o - 1] - h[o]) / (r - far[k - 1]),
        side = (h[o] - h[o + N]) / ((r * 2 * Math.PI) / W),
        l = 1 / Math.hypot(out, side, 1),
        nx = (out * s + side * c) * l,
        nz = (out * c - side * s) * l
      for (; y < top; y++) d.set([127.5 + 127 * nx, 127.5 + 127 * nz, (255 * (r - 3.5)) / 12.5, 255], (y * W + i) * 4)
    }
    for (const n = Math.max(0, y - 1); y < T; y++) for (let j = 0; j < 3; j++) d[(y * W + i) * 4 + j] = d[(n * W + i) * 4 + j]
  }
  const t = picture(d, W, T)
  t.wrapS = THREE.RepeatWrapping
  return t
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
  carve(world, b)
  U.nT.value = drifts()
  U.mT.value = range()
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
// The colour of the sky from the ground up, and in the last number the way that brush strokes run there.
// Its noise goes round the horizon and meets itself, so that there is no seam.
const HEAVEN = `uniform sampler2D mT;
float pv(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 x=vec4(i,i+1.),k=floor(x.xzxz/n.x);vec4 X=x.xzxz-k*n.x,Y=x.yyww-k*n.y;return mix(mix(h1(vec2(X.x,Y.x)),h1(vec2(X.y,Y.y)),f.x),mix(h1(vec2(X.z,Y.z)),h1(vec2(X.w,Y.w)),f.x),f.y);}
float pf(vec2 p,vec2 n){return pv(p,n)*.53+pv(p*2.,n*2.)*.27+pv(p*4.,n*4.)*.13+pv(p*8.,n*8.)*.07;}
vec4 skyc(vec3 d){float e=d.y,turn=atan(d.x,d.z)/6.2831853+.5;vec2 round=vec2(9.,0.);
 float sweep=pf(vec2(turn*9.,e*4.),round);vec3 c=mix(c_low,c_mid,smoothstep(-.02,.24,e+.08*(sweep-.5)));c=mix(c,c_top,smoothstep(.16,.7,e+.25*(sweep-.5)));float way=2.82+(sweep-.5)*.5;
 float a=acos(clamp(dot(d,sun),-1.,1.));c=mix(c,c_sun,(.55*exp(-a*a*26.)+.2*exp(-a*3.4))*disc);
 vec2 st=floor(vec2(turn*440.,e*70.)),sf=fract(vec2(turn*440.,e*70.));c=mix(c,c_sun,stars*step(.985,h1(st))*smoothstep(.12,.4,e)*step(length(sf-.5),.3));
 vec2 many=vec2(18.,21.),q=vec2(turn*18.+t*.004,e*11.+turn*21.);float puff=pf(q,many),over=pf(q+vec2(.12,.42),many);
 float k=smoothstep(.565,.625,puff)*smoothstep(.1,.19,e)*(1.-smoothstep(.6,.85,e));c=mix(c,mix(c_cloudA,c_cloudB,smoothstep(-.02,.13,over-puff+.05)*.85),k*.95);
 c=mix(c,c_sun,(1.-smoothstep(.043,.047,a))*disc);
 vec4 g=texture2D(mT,vec2(turn,(e+.4)/.75));if(e<.34){vec2 m=g.xy*2.-1.;vec3 n=vec3(m.x,sqrt(max(.02,1.-dot(m,m))),m.y);vec2 away=normalize(d.xz);float far=g.z,high=1.5+e*mix(3.5,16.,far),f=pf(vec2(turn*160.,e*46.),vec2(160.,0.));
  float li=smoothstep(-.12,.04,dot(n-vec3(0.,1.,0.),normalize(sun+vec3(clamp(sun.x*4.,-1.,1.)*1.2,0.,-.3)))+.05+(f-.5)*.1);vec3 mc=mix(mix(c_deep,c_shade,.45),mix(c_lit,c_warm,.3),li*max(glow,.3));
  mc=mix(mc,mix(c_rockB,c_rockA,li*.8),smoothstep(.25,.33,1.-n.y+(pf(vec2(turn*400.,e*22.),vec2(400.,0.))-.5)*.5)*.8);mc=mix(mc,mix(c_treeB,c_deep,.45+.25*li),smoothstep(.62,.3,high+(f-.5)*.7)*.55);
  mc=mix(mc,c_haze,clamp(.1+far*.5+smoothstep(.03,-.12,e)*.4,0.,.92));c=mix(c,mc,smoothstep(.35,.65,g.w));
  if(g.w>.5)way=clamp(mod(atan(-dot(m,m)*1.3,dot(m,vec2(away.y,-away.x))*n.y),3.14159),.3,2.85);}
 return vec4(c,way/3.14159);}
`
const SKYF = `uniform sampler2D skyT;vec4 skyb(vec3 d){return texture2D(skyT,vec2(atan(d.x,d.z)/6.2831853+.5,(d.y+.4)/1.4));}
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
      HEAVEN +
        'varying vec2 v;void main(){float a=(v.x-.5)*6.2831853,y=min(.9999,v.y*1.4-.4),r=sqrt(1.-y*y);gl_FragColor=skyc(vec3(sin(a)*r,y,cos(a)*r));}',
    )
    castShadow = plate(
      `uniform highp sampler2D tall;uniform vec3 from;varying vec2 v;void main(){vec2 p=v*${S}.-.5;float y=texelFetch(hT,ivec2(p),0).r+.25;float l=max(length(from.xz),.001);vec2 d=from.xz/l;float up=max(from.y,.05)/l,lit=1.,s=1.2;
      for(int i=0;i<72;i++){vec2 q=p+d*s;if(q.x<1.||q.y<1.||q.x>${S - 2}.||q.y>${S - 2}.)break;ivec2 k=ivec2(q+.5);float h=texelFetch(tall,k,0).r;
      lit=min(lit,clamp((y+s*up-h)/(.25+s*.03)+.4,0.,1.));if(lit<=0.)break;s+=max(.9,s*.055);}gl_FragColor=vec4(lit,0.,0.,1.);}`,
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
      COMMON + SKYF + `varying vec3 d;void main(){gl_FragColor=vec4(skyb(normalize(d)).rgb,1.);}`,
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
      v = (k + 0.5) / n,
      y = v < 0.6 ? -0.34 + v : 0.26 + (v - 0.6) * 1.85, // most of them are for the mountains, where they are small
      r = Math.sqrt(1 - Math.min(1, y * y)),
      w = rnd(),
      p = k * 2.399963 + ((w * 31) % 1) * 0.012
    a.set([Math.cos(p) * r, y + ((w * 57) % 1) * 0.008, Math.sin(p) * r, w], i * 4)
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
   vec4 sk=skyb(d);float open=smoothstep(.12,.26,d.y),an=sk.a*3.14159+(s.w-.5)*mix(.3,.45,open);vec3 up=cross(d,e);vec3 f=e*cos(an)+up*sin(an);
   f=normalize(mix(f,ring*(dot(ring,f)<0.?-1.:1.),clamp(1.35*exp(-a*3.2),0.,1.)*open));
   vec2 r=normalize(along(w,f));float k=clamp(foc/900.,.6,1.6)*mix(.7,1.,grain)*(.75+.5*fract(s.w*7.3));if(a<.065)k*=.45;vec2 z=mix(vec2(22.,5.6),vec2(58.,13.),open)*k;
   vec3 col=sk.rgb+(s.w-.5)*.05+vec3(fract(s.w*91.)-.5,0.,.5-fract(s.w*91.))*.03;c=vec4(col,mix(.95,.8,open));u=vec2(position.x,position.y*.5+.5);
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
          `uniform float hole;varying vec3 w;varying vec2 l;void main(){if(max(abs(l.x),abs(l.y))<hole)discard;vec2 st=(w.xz+${HALF}.5)/${S}.;vec4 g=laid(w.xz,texture2D(bT,st),mix(texture2D(shA,st).r,texture2D(shB,st).r,shMix),log2(max(.06,length(fwidth(w.xz)))));vec3 c=snow(w.xz,g);c+=(vn(w.xz*vec2(5.,1.3))-.5)*.05;gl_FragColor=vec4(fogc(c,w),1.);}`,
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
     touch=r.z-.5;vec4 gd=ground(p,log2(cs));float K=0.,trough=0.;vec2 run=vec2(0.,1.);
     if(gd.w>.5&&cs<4.){vec2 st=(p+${HALF}.5)/${S}.;float at=textureLod(lane,st,0.).r;vec2 x=vec2(textureLod(lane,st+vec2(1./${S}.,0.),0.).r,textureLod(lane,st+vec2(0.,1./${S}.),0.).r)-at;float sure=length(x);x/=max(sure,.01);
      float pitch=.25*max(1.,exp2(floor(log2(cs/.16)+.5)));K=smoothstep(.7,.95,gd.w)*(1.-smoothstep(.12,.3,abs(sure-1.)))*smoothstep(4.,10.,length(along(vec3(p.x,hgt(p),p.y),vec3(x.x,0.,x.y)*pitch)))*min(1.,.55/sqrt(pitch));
      float ph=at/pitch*2.,to=floor(ph+.5);trough=mod(to,2.);p+=x*(to-ph)*min(pitch*.5,cs*1.1)*smoothstep(0.,.25,K);trough*=smoothstep(.12,.3,nz.w*.7+r.x*.45-.1);run=vec2(-x.y,x.x);}
     vec3 w=vec3(p.x,hgt(p),p.y);vec4 k=projectionMatrix*viewMatrix*vec4(w,1.);if(k.w<.5||abs(k.x)>k.w*1.15||abs(k.y)>k.w*1.2)return;
     float px=cs*foc/k.w;vec2 dn=normalize(gd.xy+vec2(.05,.11));
     float an=(nz.w-.5)*mix(3.,.7,gd.w)+(r.z-.5)*mix(.8,.3,gd.w);dn=mat2(cos(an),sin(an),-sin(an),cos(an))*dn;if(K>.01)dn=normalize(mix(dn,run*(dot(run,dn)<0.?-1.:1.)+(r.z-.5)*.12*dn.yx,min(1.,K*3.)));
     float e=cs*1.5;vec2 z=along(w,vec3(dn.x*e,hgt(p+dn*e)-w.y,dn.y*e));float zl=length(z);vec2 d=zl>.01?z/zl:vec2(1.,0.);
     vec2 sz=vec2(px*3.7,px*.7)*(.7+.6*r.w)*(.35+.65*f);sz.x*=mix(.55,1.,clamp(zl/(px*1.5),0.,1.))*(1.+.5*K);sz=clamp(sz,vec2(4.,1.7),vec2(96.,15.));
     vec3 col=snow(p,gd);col+=(r.z-.5)*.05+vec3(1.,.1,-.9)*(r.w-.5)*.035;col=mix(col,c_shade,smoothstep(.55,1.,nz.z*.75+r.x*.4)*.5);col=mix(col,c_warm,smoothstep(.6,1.,(1.-nz.z)*.75+r.y*.4)*.3*gd.z);
     col=mix(col,mix(c_deep,c_shade,.25+.6*gd.z),K*trough*(.28+.35*r.x));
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
export function forest(scene, trees) {
  const make = (K, fat, max) => {
    const pos = [],
      dir = [],
      cor = [],
      ix = []
    for (let i = 0; i < K; i++) {
      const core = i < K * 0.2,
        y = core ? 0.08 + 0.8 * rnd() : 0.06 + 0.94 * (1 - Math.pow(1 - i / K, 0.62)),
        tier = Math.abs((y * 7) % 1),
        r = (1.02 - y) * 0.23 * (core ? 0.25 : 0.55 + 0.4 * (1 - tier)),
        a = i * 2.4 + rnd(),
        len = (core ? 0.16 : 0.05 + 0.17 * (1 - y)) * fat,
        wid = (core ? 0.09 : 0.02 + 0.03 * (1 - y)) * fat,
        q = rnd()
      for (const c of [
        [0, -1],
        [1, -1],
        [1, 1],
        [0, 1],
      ]) {
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r, q)
        dir.push(core ? 0 : Math.cos(a), core ? 1 : -0.62, core ? 0 : Math.sin(a), core ? -1 : 1)
        cor.push(c[0], c[1], len, wid)
      }
      const b = i * 4
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3)
    }
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 4))
    g.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 4))
    g.setAttribute('cor', new THREE.Float32BufferAttribute(cor, 4))
    g.setIndex(ix)
    const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4),
      b = new THREE.InstancedBufferAttribute(new Float32Array(max), 1)
    g.setAttribute('tree', a)
    g.setAttribute('sd', b)
    g.instanceCount = 0
    add(
      scene,
      g,
      mat(
        `attribute vec4 dir,cor,tree;attribute float sd;varying vec2 u;varying vec4 c;void main(){float h=tree.w;float ca=cos(sd*40.),sa=sin(sd*40.);mat2 m=mat2(ca,sa,-sa,ca);vec3 o=position.xyz;o.xz=m*o.xz*(.85+.4*fract(sd*17.));o.x+=.006*sin(t*1.3+sd*30.)*o.y*o.y*2.;vec3 w=tree.xyz+o*h;vec4 kk=projectionMatrix*viewMatrix*vec4(w,1.);if(kk.w<5.||abs(kk.x)>kk.w*1.2||abs(kk.y)>kk.w*1.3){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 d=dir.xyz;d.xz=m*d.xz;
      vec2 z=along(w,d*h*.05);float px=foc/max(.1,-(viewMatrix*vec4(w,1.)).z)*h;vec2 e=length(z)>.001?normalize(z):vec2(0.,-1.);float fs=clamp(length(z)/(px*.05),.45,1.);
      vec3 n=normalize(vec3(d.x,.35,d.z));float q=fract(sd*13.+position.x*3.+cor.z*50.+dir.x*7.);float l=smoothstep(-.35,.8,dot(n,sun)+(q-.5)*.4);
      float sn=step(.46,q)*step(0.,dir.w);vec3 col=mix(mix(c_treeB,c_treeA,l*.75+q*.2),mix(c_shade,c_lit,l),sn*.92);if(dir.w<0.)col=c_treeB*.95;col+=(q-.5)*.06;c=vec4(fogc(col,w),1.);
      u=vec2(cor.x,cor.y*.5+.5);gl_Position=place(w,e*(cor.x-.35)*cor.z*px*fs*1.15+vec2(-e.y,e.x)*cor.y*max(cor.w*px*.55,.7),0.);}`
          .replaceAll('position.x*3.', 'pq*3.')
          .replace('void main(){', 'void main(){float pq=position.x+position.y;'),
        `uniform sampler2D brush;varying vec2 u;varying vec4 c;void main(){vec4 b=texture2D(brush,u);float a=smoothstep(.25,.6,b.a);if(a<.1)discard;float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;gl_FragColor=vec4(c.rgb+(b.r-.5)*.1+h*.14,a);}`,
        { p: { alphaToCoverage: true } },
      ),
      0,
    )
    return { g, a, b }
  }
  const hi = make(230, 0.8, 700),
    md = make(60, 1.45, 4000),
    lo = make(20, 2.4, trees.length)
  let lx = 1e9,
    lz = 0
  return (p) => {
    if (Math.hypot(p.x - lx, p.z - lz) < 6) return
    lx = p.x
    lz = p.z
    const c = [0, 0, 0],
      all = [hi, md, lo]
    for (const t of trees) {
      const q = (t[0] - p.x) ** 2 + (t[2] - p.z) ** 2,
        k = q < 85 * 85 && c[0] < 700 ? 0 : q < 330 * 330 && c[1] < 4000 ? 1 : 2,
        d = all[k],
        i = c[k]++
      d.a.array.set([t[0], t[1], t[2], t[3]], i * 4)
      d.b.array[i] = t[4]
    }
    all.forEach((d, k) => {
      d.g.instanceCount = c[k]
      d.a.needsUpdate = d.b.needsUpdate = true
    })
  }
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
// A body whose parts move: one shape and one coat of strokes for the whole of it. The colour of each corner holds the
// number of its colour, the light that reaches it, its glow and the number of its part. `plain` is a simpler shape, which
// throws the shadow.
export function figure(g, coatG, plain, bones, dyes) {
  const u = { bone: { value: bones }, dye: { value: dyes.map(hex) } },
    body = `uniform mat4 bone[${bones.length}];uniform vec3 dye[${dyes.length}];varying vec4 c;
 vec3 paint(vec4 k,vec3 n){vec3 d=dye[int(k.x)],a=lamp(d*k.y,n,k.z);float l=smoothstep(-.25,.6,dot(n,sun));a=mix(vec3(dot(a,vec3(.3,.55,.15))),a,mix(1.3,1.12,l)*(1.-k.z)+k.z);return a+d*c_shade*.1*max(0.,-n.y)+c_shade*.05*max(0.,n.y)*(1.-l);}`
  const o = new THREE.Group(),
    part = (geo, order, vs, fs, p) => {
      const m = new THREE.Mesh(geo, mat(LIGHT + body + vs, fs, { u, p }))
      m.frustumCulled = false
      m.renderOrder = order
      o.add(m)
    }
  // It is drawn after the strokes of the snow, so that they do not cover the skis.
  part(
    g,
    24,
    `attribute vec4 col;void main(){mat4 m=modelMatrix*bone[int(col.w)];vec4 w=m*vec4(position,1.);c=vec4(fogc(paint(col,normalize(mat3(m)*normal)),w.xyz),1.);gl_Position=place(w.xyz,vec2(0.),.05);}`,
    `varying vec4 c;void main(){gl_FragColor=c;}`,
    { transparent: true },
  )
  part(
    coatG,
    30,
    `attribute vec4 iCol,iPos;attribute vec3 iNor,iTan;attribute vec2 iSize;varying vec2 u;void main(){gl_Position=vec4(2.,2.,2.,1.);mat4 m=modelMatrix*bone[int(iCol.w)];vec4 w=m*vec4(iPos.xyz,1.);vec3 n=normalize(mat3(m)*iNor);float edge=dot(n,normalize(cameraPosition-w.xyz));if(edge<.03)return;
  float vz=-(viewMatrix*w).z;if(vz<.9)return;float px=foc/vz,wide=iSize.y*px,on=smoothstep(.6,1.8,wide)*smoothstep(.03,.3,edge);if(on<.02)return;vec2 z=along(w.xyz,mat3(m)*iTan*iSize.x);float zl=min(length(z),iSize.x*px*1.5);vec2 e=zl>.01?normalize(z):vec2(1.,0.);
  vec2 sz=vec2(max(zl,wide),wide);c=vec4(fogc(paint(iCol,n)+(fract(iPos.w*7.7)-.5)*.1*on,w.xyz),.95*on);u=vec2(position.x,position.y*.5+.5);
  gl_Position=place(w.xyz,e*(position.x-.5)*sz.x+vec2(-e.y,e.x)*position.y*sz.y*.5,.06+.0005*vz);}`,
    BRUSHF,
    wet,
  )
  // The shadow only ever makes the snow as dark as shade is, however many parts of the body lie over one another.
  part(
    plain,
    23,
    `attribute vec4 col;void main(){vec3 w=(modelMatrix*bone[int(col.w)]*vec4(position,1.)).xyz;vec2 d=sun.xz/max(sun.y,.36);vec2 q=w.xz-d*max(0.,w.y-hgt(w.xz));q=w.xz-d*max(0.,w.y-hgt(q));
  float y=hgt(q),lit=ground(q,0.).z*smoothstep(9.,2.,w.y-y)*smoothstep(90.,50.,distance(w,cameraPosition));vec3 p=vec3(q.x,y+.02,q.y);c=vec4(mix(vec3(1.),fogc(mix(c_deep,c_shade,.55),p),lit),1.);gl_Position=place(p,vec2(0.),.12);}`,
    `varying vec4 c;void main(){gl_FragColor=c;}`,
    {
      ...wet,
      blending: THREE.CustomBlending,
      blendEquation: THREE.MinEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    },
  )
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
    [0, 0.72, -0.2, 0, 1.3, 0.08, 0.42, 0],
    [0, 0.92, -0.34, 0, 1.24, -0.18, 0.28, 4],
    [0, 1.3, 0.1, 0, 1.58, 0.14, 0.32, 2],
    [-0.13, 1.4, 0.13, 0.13, 1.4, 0.13, 0.08, 5],
    ...[-1, 1].flatMap((s) => [
      [s * 0.14, 0.04, -0.75, s * 0.14, 0.06, 0.95, 0.1, 3],
      [s * 0.09, 0.76, -0.24, s * 0.15, 0.44, 0.14, 0.22, 1],
      [s * 0.15, 0.52, 0.14, s * 0.14, 0.06, -0.02, 0.2, 1],
      [s * 0.2, 1.2, 0.08, s * 0.4, 0.88, 0.36, 0.17, 0],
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
        `uniform vec3 dye[${outfits.length * 6}];attribute vec3 to;attribute vec4 cor,spot,how;varying vec2 u;varying vec4 c;void main(){
   vec3 n=vec3(how.x,sqrt(max(.01,1.-dot(how.xy,how.xy))),how.y),f=vec3(sin(spot.w),0.,cos(spot.w));f=normalize(f-n*dot(f,n));mat3 m=mat3(cross(n,f),n,f);float cr=cos(how.z),sr=sin(how.z);mat3 tip=mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.);m=m*tip;
   vec3 a=spot.xyz+m*position,b=spot.xyz+m*to,w=mix(a,b,.5);vec4 kk=viewMatrix*vec4(w,1.);if(kk.z>-1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float px=foc/-kk.z;vec2 z=along(w,b-a);float l=length(z);vec2 e=l>.001?z/l:vec2(0.,-1.);vec2 sz=vec2(max(l*1.3,cor.z*px),max(cor.z*px*1.25,.9));
   vec3 col=lamp(dye[int(how.w)*6+int(cor.w)],normalize(m*vec3(position.x*2.,.5,-.4)),0.);c=vec4(fogc(col,w),1.);u=vec2(cor.x,cor.y*.5+.5);
   gl_Position=place(w,e*(cor.x-.45)*sz.x+vec2(-e.y,e.x)*cor.y*sz.y*.5,.25+.007*-kk.z);}`,
      `uniform sampler2D brush;varying vec2 u;varying vec4 c;void main(){vec4 b=texture2D(brush,u);if(b.a<.35)discard;gl_FragColor=vec4(c.rgb+(b.r-.5)*.1,1.);}`,
      { u: { dye: { value: outfits.flatMap((o) => [...o, '332a78']).map(hex) } }, p: { transparent: true } },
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
// Loose dabs of paint, for the snow that flies off the skis: small flecks, and soft puffs, which are the ones that are round.
export function dabs(scene, max, order) {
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
      `attribute vec3 iPos,iTan;attribute vec2 iSize,iCol;varying vec2 u;varying vec4 c;varying float soft;void main(){gl_Position=vec4(2.,2.,2.,1.);if(iCol.y<.01)return;float vz=-(viewMatrix*vec4(iPos,1.)).z;if(vz<2.)return;float px=foc/vz;vec2 z=along(iPos,iTan*.2);float l=length(z);vec2 e=l>.001?z/l:vec2(1.,0.);vec2 sz=max(iSize*px,vec2(1.));soft=step(iSize.x,iSize.y*1.3);
   vec3 k=mix(mix(c_deep,c_shade,smoothstep(0.,.5,iCol.x)),c_lit,smoothstep(.45,1.,iCol.x)*(.35+.65*glow));c=vec4(fogc(k,iPos),iCol.y*smoothstep(2.,5.,vz));u=vec2(position.x,position.y*.5+.5);gl_Position=place(iPos,e*(position.x-.5)*sz.x+vec2(-e.y,e.x)*position.y*sz.y*.5,.05);}`,
      `uniform sampler2D brush;varying vec2 u;varying vec4 c;varying float soft;void main(){vec4 b=texture2D(brush,u);float r=length(u-.5)*2.+(b.r-.5)*.35;float a=mix(b.a,smoothstep(1.,.3,r),soft);gl_FragColor=vec4(c.rgb+(b.r-.5)*.09,a*c.a);}`,
      { p: wet },
    ),
    order,
  )
  return {
    P,
    D,
    Z,
    C,
    i: 0,
    put(p, d, tone) {
      const i = (this.i = (this.i + 1) % max)
      P.setXYZ(i, ...p)
      D.setXYZ(i, ...d)
      Z.setXY(i, 0, 0)
      C.setXY(i, tone, 0)
      return i
    },
    flush() {
      for (const a of [P, D, Z, C]) a.needsUpdate = true
    },
  }
}
// The lines that skis leave: a trough in the shade, with a light edge where the snow is pushed up. Each piece joins two
// places, which are given as [x, z, half the width, how deep] and the way across.
export function grooves(scene, max, order) {
  const g = quadGeo(),
    parts = ['from', 'to', 'across'].map((k) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(k, a)
      return a
    })
  g.instanceCount = 0
  add(
    scene,
    g,
    mat(
      `attribute vec4 from,to,across;varying vec2 w;varying float q,deep,lit,side,near;void main(){vec4 k=mix(from,to,position.x);vec2 r=normalize(mix(across.xy,across.zw,position.x));float vz=max(1.,-(viewMatrix*vec4(k.x,hgt(k.xy),k.y,1.)).z);float wide=max(k.z,.8*vz/foc);
   q=position.y*2.;w=k.xy+r*q*wide;near=smoothstep(45.,8.,vz);deep=k.w*sqrt(k.z/wide)*smoothstep(260.,120.,vz);vec4 gd=ground(k.xy,0.);lit=gd.z*smoothstep(.1,.46,dot(vec3(gd.x,sqrt(max(.02,1.-dot(gd.xy,gd.xy))),gd.y),sun));side=dot(r,sun.xz);
   gl_Position=place(vec3(w.x,hgt(w)+.02,w.y),vec2(0.),.1+.004*vz);}`,
      COMMON +
        `varying vec2 w;varying float q,deep,lit,side,near;void main(){float n=mix(.5,vn(w*9.)*.6+vn(w*23.)*.4,near),a=abs(q)+(n-.5)*.5,s=side*sign(q),t=smoothstep(1.12,.88,a),e=smoothstep(.95,1.12,a)*smoothstep(1.95,1.4,a+(n-.5)*.5);
   vec3 low=mix(c_deep,c_shade,clamp(.45-side*q*.5+(n-.5)*.7,0.,1.)),up=mix(c_shade,c_lit,lit*clamp(.75-s*.6+(n-.5)*.5,0.,1.));up=mix(up,c_warm,.2*lit*n);
   gl_FragColor=vec4(fogc(mix(up,low,t),vec3(w.x,cameraPosition.y,w.y)),deep*max(t*(.62+.25*lit),e*.8));}`,
      { p: wet },
    ),
    order,
  )
  let i = -1
  return (from, to, across) => {
    i = (i + 1) % max
    ;[from, to, across].forEach((v, k) => {
      parts[k].setXYZW(i, ...v)
      parts[k].addUpdateRange(i * 4, 4)
      parts[k].needsUpdate = true
    })
    g.instanceCount = Math.max(g.instanceCount, i + 1)
  }
}
