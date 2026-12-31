// Draws the villages of a real valley, the poles down its runs and its signposts. There are thousands of houses, but only a few
// shapes, which all of them share. Each shape comes at several levels of detail, and one level melts into the next as you come
// near, dot by dot, so that nothing ever pops in.
import * as THREE from 'three'
import { BRUSHF, LIGHT, mat, poster, RICH, wet } from './paint.js'
import { RELIEF, RELIEF_IN } from './daylight.js'
import { DETAIL, FACADE, FACADE_IN } from './facade.js'
import { bake, CHURCH, chimney, choose, FOOT, lamps, lantern, MADE, parts, pieces, SHAPES, speck } from './homes.js'
import { KIND, rise, roof } from './houses.js'
import { face, frame, letters, sheet, TALL, WIDE } from './boards.js'
import { gradeOf, lookOf, paints } from './signage.js'
const REC = 16, // numbers for each house
  // Where each level begins and ends, in metres from the eye.
  LEVELS = [
    { from: 0, to: 55, most: 120 }, // or what quality.js says
    { from: 55, to: 130, most: 160 },
    { from: 130, to: 400, most: 600 },
    { from: 400, to: 1300, most: 1500 },
    { from: 1300, to: 1e9 },
  ],
  MELT = 0.09 // the part of a distance over which one level turns into the next
const chance = (x, z, k) => {
  const v = Math.sin(x * 12.99 + z * 78.23 + k * 37.7) * 43758.5
  return v - Math.floor(v)
}

const HOUSE = `attribute vec4 nor,dir,col,cor,here,size,more,tone;attribute vec2 siz;uniform vec4 band;uniform vec3 walls;uniform float tall,snug;varying vec2 u,melt;varying vec4 c;${FACADE_IN}uniform vec3 porch;
 vec2 spin(vec2 p,vec2 r){return vec2(p.x*r.x+p.y*r.y,p.y*r.x-p.x*r.y);}
 void main(){gl_Position=vec4(2.,2.,2.,1.);u=vec2(-9.);float foot=snug>.5?hgt(here.xz)+here.y:here.y+more.y*(1.-nearby(here.xz)),d=length(vec3(here.x,foot,here.z)-cameraPosition);melt=vec2(band.x>0.?smoothstep(band.x*${1 - MELT},band.x,d):1.,smoothstep(band.y*${1 - MELT},band.y,d));if(melt.x<=0.||melt.y>=1.)return;
 float own=floor(col.w*255.+.5),kind=mod(own,8.),over=mod(floor(own/8.),2.),id=floor(own/16.);vec2 r=vec2(cos(here.w),sin(here.w));
 vec3 k=vec3(size.x,position.y<0.?more.x:position.y>tall?size.w:size.y,size.z),q=position*k;if(position.y>tall)q.y=tall*size.y+(position.y-tall)*size.w;vec2 past=max(abs(position.xz)-walls.xy,0.);if(position.y>walls.z||(cor.z<=0.&&cor.x==${DETAIL.ice}.))past.x=0.;q.xz-=sign(position.xz)*past*(k.xz-1.);
 vec3 n=nor.xyz/k;n.xz=spin(n.xz,r);n=normalize(n);vec3 w=vec3(here.x,foot,here.z);w.y+=q.y;w.xz+=spin(q.xz,r);float vz=-(viewMatrix*vec4(w,1.)).z,fore=vz*mix(.004,.0075,smoothstep(150.,800.,vz));
 vec3 a=col.rgb;float em=0.,home=cor.z<=0.&&cor.x>=${DETAIL.flats}.?more.w:step(.02,more.w);
 if(kind==${MADE.wood}.)a*=tone.rgb;else if(kind==${MADE.base}.)a*=mix(vec3(.74,.72,.8),vec3(1.),tone.w);else if(kind==${MADE.board}.)a=tone.rgb;
 else if(kind==${MADE.shutter}.){float p=fract(more.z*7.13);a*=p<.3?vec3(.33,.5,.38):p<.55?vec3(.66,.24,.2):p<.7?vec3(.3,.42,.66):p<.85?vec3(.5,.3,.22):vec3(.86,.8,.72);}
 else if(kind==${MADE.glass}.){float on=step(h1(vec2(id*3.7+1.,more.z*97.)),more.w),night=smoothstep(.04,.45,stars);a=mix(mix(vec3(.3,.29,.46),a,.34*on),mix(vec3(.12,.12,.27),a*vec3(1.05,1.,.95),on),night);em=mix(.45,1.,night*on);home=on;
  if(cor.z>0.&&vz>${LEVELS[3].from}.){if(night*on<.03)return;a=mix(vec3(.25,.18,.3),a,night);}}
 basked=sunlit(w,11.);float s=smoothstep(-.25,.75,dot(n,sun))*basked*mix(.25,1.,glow*textureLod(fS,vec3(st0(here.xz),0.),0.).r);vec3 low=a*mix(c_deep,vec3(.75),.35)*1.05;
 if(kind==${MADE.wood}.||kind==${MADE.base}.)low+=vec3(1.,.55,.2)*a*.3*stars*more.w*smoothstep(tall*size.y+1.,0.,q.y);
 vec3 e=mix(mix(low,a*mix(vec3(1.),c_lit,.7)*1.06,s),a,em);
 if(kind==${MADE.snow}.){float l=smoothstep(-.1,.55,dot(n,sun))*basked*mix(.2,1.,glow*textureLod(fS,vec3(st0(here.xz),0.),0.).r);e=mix(mix(c_deep,c_shade,smoothstep(-.7,.25,dot(n,sun)+n.y*.35)),c_lit,l);e=mix(e,c_warm,l*(1.-l)*1.2)*mix(vec3(1.),a+.02,.6);}
 if(cor.z<=0.){c=vec4(fogc(e,w),1.);kin=vec4(cor.x,id*3.7+floor(more.z*97.),home,s);if(cor.x>0.){lp=q;ln=nor.xyz/k;lt=dir.xyz;lv=w-cameraPosition;lv.xz=vec2(lv.x*r.x-lv.z*r.y,lv.z*r.x+lv.x*r.y);pool=q-porch*size.xyz;vec2 m=siz*32.;pane=vec4(cor.yw/127.,m.x*length(dir.xyz*k),m.y*k.y);}gl_Position=place(w,vec2(0.),fore+over*.5);return;}
 if(dot(n,normalize(cameraPosition-w))<.1)return;vec2 z2=siz*8.;vec3 t=dir.xyz*k;t.xz=spin(t.xz,r);
 float lamp_=vz>${LEVELS[3].from}.&&kind==${MADE.glass}.?1.:0.;if(vz<max(.9,z2.x*1.1))return;float px=foc/vz;vec2 z=along(w,t*z2.x);float zl=min(length(z),z2.x*px*1.5);vec2 f=zl>.01?normalize(z):vec2(1.,0.);
 vec2 sz=lamp_>.5?vec2(max(z2.x*px,2.8)):vec2(max(max(zl,z2.y*px),2.),max(z2.y*px,1.2));
 float o=cor.w/127.;c=vec4(fogc(e+(fract(o*7.7)-.5)*.09*(1.-lamp_),w),1.);u=lamp_>.5?vec2(-9.):vec2(cor.x,cor.y*.5+.5);
 gl_Position=place(w,f*(cor.x-.5)*sz.x+vec2(-f.y,f.x)*cor.y*sz.y*.5,.03+fore+.0005*vz+over*.55+lamp_*(1.+.002*vz));}`
// The strokes have soft edges near by. Further away they are plain, which costs much less.
const DOTS = `float dots=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));if(dots>=melt.x||dots<melt.y)discard;`
const SOFT = `${FACADE}${RELIEF_IN}${RELIEF}varying vec2 u,melt;varying vec4 c;void main(){${DOTS}
 if(u.x<-1.){gl_FragColor=facade(c.rgb);return;}vec4 b=laidOn(u,c.rgb);float a=smoothstep(.35,.7,b.a);if(a<.1)discard;gl_FragColor=vec4(b.rgb,a);}`
const HARD = `varying vec2 u,melt;varying vec4 c;void main(){${DOTS}gl_FragColor=vec4(c.rgb,1.);}`

// One shape that many things share. `begin`, `put` and `end` say which of them are drawn in the next picture.
// `make` bakes the shape. One that is `late` has none until `wake` is called.
function stock(
  scene,
  make,
  most,
  { from = 0, to = 1e9, tall = 1e6, soft = true, snug = false, walls = [1e6, 1e6, -1e6], porch = [0, -1e3, 0], late = false },
) {
  const g = new THREE.InstancedBufferGeometry(),
    list = new Float32Array(most * REC),
    data = new THREE.InstancedInterleavedBuffer(list, REC, 1),
    parts = { position: 3, nor: 4, dir: 4, col: 4, siz: 2, cor: 4 }
  data.setUsage(THREE.DynamicDrawUsage)
  ;['here', 'size', 'more', 'tone'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(data, 4, i * 4)))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9)
  g.instanceCount = 0
  let n = 0,
    first = true,
    baked = false
  // The page keeps no copy of a shape once it is on the graphics card, because all of them take 60 MB. `again` bakes it once more
  // after the graphics card has been lost.
  const fill = () => {
    const b = make()
    for (const [k, size] of Object.entries(parts)) {
      const all = b[k === 'position' ? 'at' : k]
      if (baked) {
        g.attributes[k].array = all
        continue
      }
      g.setAttribute(k, new THREE.BufferAttribute(all, size, !['position', 'cor'].includes(k)))
      g.attributes[k].onUpload(function () {
        this.array = null
      })
    }
    if (!baked) g.setIndex(b.ix)
    baked = first = true
  }
  if (!late) fill()
  const o = new THREE.Mesh(
    g,
    mat(HOUSE, soft ? SOFT : HARD, {
      u: {
        band: { value: new THREE.Vector4(from, to, 0, 0) },
        tall: { value: tall },
        snug: { value: snug ? 1 : 0 },
        walls: { value: new THREE.Vector3(...walls) },
        porch: { value: new THREE.Vector3(...porch) },
      },
      p: { alphaToCoverage: soft },
    }),
  )
  o.frustumCulled = false
  o.visible = false
  scene.add(o)
  return {
    o,
    list,
    wake: () => !baked && (fill(), true),
    again: () => baked && fill(),
    reach(from, to) {
      o.material.uniforms.band.value.set(from, to, 0, 0)
    },
    begin: () => (n = 0),
    put(rec) {
      if (n < most) list.set(rec, n++ * REC)
    },
    end() {
      g.instanceCount = n
      // Even an empty one is looked at once, so that its shape is on the graphics card long before it is needed.
      o.visible = baked && (n > 0 || first)
      if (baked) first = false
      if (!n) return
      data.clearUpdateRanges()
      data.addUpdateRange(0, n * REC)
      data.needsUpdate = true
    },
  }
}

// The numbers that the painter needs for one house.
const WOODS = [
  [1, 1, 1],
  [0.72, 0.62, 0.6],
  [0.94, 0.84, 0.78],
  [0.6, 0.5, 0.52],
  [0.9, 0.9, 0.98],
  [1.14, 1.1, 1],
  [0.8, 0.66, 0.58],
]
// What the blocks of flats are painted with.
const PAINTS = ['f3ecdf', 'e9e2d6', 'f0e2c4', 'dcd8da', 'ecd9c2', 'd9cdbb', 'f6f1ea', 'e3cdb4', 'cfd6d4', 'e6c9a8'].map((c) => new THREE.Color().setHex(parseInt(c, 16), THREE.LinearSRGBColorSpace).toArray())
function record(h) {
  const { x, y, z, far, low, kind } = h,
    s = choose(h),
    k = chance(x, z, 1),
    barn = kind === 4,
    tone = kind === KIND.block ? PAINTS[Math.floor(k * PAINTS.length)] : WOODS[(barn ? [1, 3, 4, 6][Math.floor(k * 4)] : Math.floor(k * WOODS.length)) | 0],
    lit = barn ? 0 : kind === 3 ? 0.75 : chance(x, z, 2) < 0.12 ? 0.05 : 0.4 + 0.45 * chance(x, z, 3)
  return {
    shape: s.shape,
    lit,
    rec: Float32Array.of(
      ...[x, y, z, s.turn],
      ...s.size,
      ...[low / FOOT, far, chance(x, z, 4), lit],
      ...[...tone, chance(x, z, 5) < 0.6 ? 1 : chance(x, z, 6)],
    ),
  }
}

/* ---------- light on the snow, and smoke ---------- */
const mesh = (scene, g, m, order) => {
  const o = new THREE.Mesh(g, m)
  o.frustumCulled = false
  o.renderOrder = order
  o.visible = false
  scene.add(o)
  return o
}
const copies = (g, most) => {
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(most * REC), REC, 1)
  data.setUsage(THREE.DynamicDrawUsage)
  ;['here', 'size', 'more'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(data, 4, i * 4)))
  g.instanceCount = 0
  return data
}
const GLOW = 200 // metres. No light lies on the snow beyond this, and no smoke rises.
// A patch of light that lies on the snow all round a house, and fades out a few metres from its walls.
function glow(scene) {
  const n = 12,
    p = [],
    ix = []
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      p.push((i / n) * 2 - 1, 0, (j / n) * 2 - 1)
      const k = j * (n + 1) + i
      if (i < n && j < n) ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1)
    }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(ix)
  const data = copies(g, 60)
  const m = mat(
    `attribute vec4 here,size,more;varying vec2 q,b;varying float on,seed;varying vec2 at;void main(){b=size.xy;q=position.xz*(size.xy+vec2(8.));float s=sin(here.w),k=cos(here.w);vec2 p=here.xz+vec2(q.x*k+q.y*s,q.y*k-q.x*s);at=p;seed=more.z;
     on=more.w*smoothstep(.04,.6,stars)*smoothstep(${GLOW}.,${GLOW * 0.6}.,length(here.xyz-cameraPosition));vec3 w=vec3(p.x,hgt(p)+.1,p.y);float vz=-(viewMatrix*vec4(w,1.)).z;gl_Position=place(w,vec2(0.),.25+.008*vz);}`,
    `uniform sampler2D nT;varying vec2 q,b,at;varying float on,seed;void main(){vec2 o=abs(q)-b;float d=length(max(o,vec2(0.)))+min(0.,max(o.x,o.y));float side=.7+.3*sin(q.x*1.7+seed*20.)*sin(q.y*1.7+seed*37.);
     float n=texture2D(nT,at/23.).z,a=on*side*exp(-max(d,0.)*.42)*smoothstep(8.,5.,d)*(.55+.9*smoothstep(.35,.65,n));gl_FragColor=vec4(1.,.7,.42,min(.8,a*.85));}`,
    { p: wet },
  )
  return { data, o: mesh(scene, g, m, 21) }
}
function smoke(scene) {
  const PUFFS = 14,
    p = [],
    ix = []
  for (let i = 0; i < PUFFS; i++) {
    for (const [x, y] of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ])
      p.push(x, y, i / PUFFS)
    ix.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k))
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(ix)
  const data = copies(g, 40)
  // `here` is the top of the chimney. The puffs rise from it, bend with the wind, swell and thin out.
  const m = mat(
    `attribute vec4 here,size,more;varying vec2 u;varying vec4 c;float bend(float e,float s){return sin(e*9.-t*.38+s*12.)*e*.9+e*e*3.;}
     void main(){float s=more.z,e=fract(position.z+t/15.+s*7.),big=pow(max(0.,sin(3.1416*min(1.,e+.08))),.7);vec3 w=here.xyz+vec3(bend(e,s),e*7.,.4*bend(e+.3,s)),d=normalize(vec3((bend(e+.06,s)-bend(e,s))/.42,1.,0.));
     float vz=-(viewMatrix*vec4(w,1.)).z;if(vz<1.){gl_Position=vec4(2.,2.,2.,1.);return;}float px=foc/vz;vec2 z=normalize(along(w,d));vec2 sz=vec2(1.6,.8*(.7+e))*big*px;
     vec3 a=mix(mix(c_shade,c_deep,.3),c_lit,.55+.3*fract(s*31.));c=vec4(fogc(a,w),.62*big*(1.-e*.7)*smoothstep(${GLOW}.,${GLOW * 0.7}.,vz));u=vec2(position.x,position.y*.5+.5);
     gl_Position=place(w,z*(position.x-.5)*sz.x+vec2(-z.y,z.x)*position.y*sz.y*.5,0.);}`,
    BRUSHF,
    { p: wet },
  )
  return { data, o: mesh(scene, g, m, 31) }
}
// The light in the air round a lantern.
function halos(scene) {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const data = copies(g, 60)
  const m = mat(
    `attribute vec4 here;varying vec2 u;varying float on;void main(){u=position.xy;float vz=-(viewMatrix*vec4(here.xyz,1.)).z;on=smoothstep(.04,.6,stars)*smoothstep(${GLOW}.,${GLOW * 0.5}.,vz)*(.92+.08*sin(t*7.+here.x*3.)*sin(t*4.3+here.z));
     if(vz<.4||on<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=place(here.xyz,u*max(foc/vz*1.1,3.),.25+.004*vz);}`,
    `varying vec2 u;varying float on;void main(){float d=length(u);if(d>1.)discard;float a=pow(1.-d,2.6)*.55+smoothstep(.22,.0,d)*.35;gl_FragColor=vec4(vec3(1.,.66,.3)*a*on,1.);}`,
    { p: { ...wet, blending: THREE.AdditiveBlending } },
  )
  return { data, o: mesh(scene, g, m, 31) }
}
const flush = ({ data, o }, n) => {
  o.geometry.instanceCount = n
  o.visible = n > 0
  data.clearUpdateRanges()
  data.addUpdateRange(0, n * REC)
  if (n) data.needsUpdate = true
}

/* ---------- the poles ---------- */
const COLOUR = {
    blue: [0.16, 0.36, 0.8],
    red: [0.86, 0.16, 0.12],
    black: [0.09, 0.07, 0.12],
    road: [0.95, 0.45, 0.16],
    lift: [0.17, 0.18, 0.42],
    marked: [0.76, 0.25, 0.05],
  },
  POLE = 1300 // metres. No pole is drawn beyond this.
const parsed = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
function markers(scene, poles, look) {
  const shaft = new THREE.CylinderGeometry(1, 1, 2.05, 7, 1, true).translate(0, 0.725, 0),
    top = new THREE.CylinderGeometry(1.25, 1.25, 0.3, 7).translate(0, 1.72, 0),
    n = shaft.attributes.position.count,
    all = [shaft, top],
    at = all.flatMap((g) => Array.from(g.attributes.position.array)),
    nor = all.flatMap((g) => Array.from(g.attributes.normal.array)),
    ix = [...shaft.index.array, ...Array.from(top.index.array, (i) => i + n)],
    kind = Array.from({ length: at.length / 3 }, (_, i) => (i < n ? 0 : 1))
  // They are kept by where they are, in squares of 400 m, and each square is one piece.
  const squares = new Map()
  for (const p of poles) {
    const key = [p.x, p.z].map((v) => Math.floor(v / 400)).join()
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push(p)
  }
  const m = mat(
      `attribute vec3 normal_,ink;attribute vec2 spot;attribute float cap;varying vec4 c;void main(){float d=length(spot-cameraPosition.xz),h=smoothstep(${POLE}.,${POLE * 0.8}.,d);if(h<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
       vec3 w=vec3(spot.x,hgt(spot),spot.y);float r=max(.075,.55*d/foc);w+=vec3(position.x*r,position.y*h,position.z*r);float s=smoothstep(-.25,.75,dot(normal_,sun));vec3 a=mix(ink,vec3(1.,.48,.24),cap);
       a=mix(a*mix(c_deep,vec3(.75),.35)*1.05,a*mix(vec3(1.),c_lit,.7)*1.06,s);c=vec4(fogc(a,w),1.);gl_Position=place(w,vec2(0.),.0015*-(viewMatrix*vec4(w,1.)).z);}`,
      `varying vec4 c;void main(){gl_FragColor=c;}`,
      { p: { transparent: true } }, // it is drawn after the strokes of the snow, which would cover it
    ),
    list = [...squares.values()].map((l) => {
      const g = new THREE.InstancedBufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
      g.setAttribute('normal_', new THREE.Float32BufferAttribute(nor, 3))
      g.setAttribute('cap', new THREE.Float32BufferAttribute(kind, 1))
      g.setIndex(ix)
      g.setAttribute('spot', new THREE.InstancedBufferAttribute(Float32Array.from(l.flatMap((p) => [p.x, p.z])), 2))
      g.setAttribute('ink', new THREE.InstancedBufferAttribute(Float32Array.from(l.flatMap((p) => (look.grades === 'alps' || !gradeOf(look, p.colour) ? COLOUR[p.colour] : parsed(gradeOf(look, p.colour)[0])))), 3))
      g.instanceCount = l.length
      const mid = ['x', 'z'].map((k) => l.reduce((a, p) => a + p[k], 0) / l.length)
      return {
        o: mesh(scene, g, m, 24),
        x: mid[0],
        z: mid[1],
        r: Math.max(...l.map((p) => Math.hypot(p.x - mid[0], p.z - mid[1]))) + 5,
      }
    })
  return (eye, sees, height) => {
    for (const s of list) {
      const d = Math.hypot(s.x - eye.x, s.z - eye.z) - s.r
      s.o.visible = d < POLE && sees(s.x, height(s.x, s.z), s.z, s.r * 1.5)
    }
  }
}

/* ---------- the signposts ---------- */
const SEEN = 420, // metres
  READ = 220 // metres from which the words are there
// A sign grows with the distance, so that it can be read in good time: up to `most` times, which is less where houses are near.
const grown = (d, most) => Math.max(1, Math.min(most, d / 24))
function posts(scene, world, signs, houses, look) {
  const near = { soft: true, from: 0, to: 90, snug: true },
    far = { soft: false, from: 90, to: SEEN, snug: true },
    kit = (make, most) => [stock(scene, () => bake(make(true)), most, near), stock(scene, () => bake(make(false)), most, far)],
    frames = [1, 2, 3, 4].map((n) => kit((fine) => frame(n, fine, look), 12)),
    faces = [-1, 0, 1].map((way) => kit((fine) => face(way, fine, look), 24)),
    list = signs.map((s) => ({
      ...s,
      most: houses.some((h) => Math.hypot(h.x - s.x, h.z - s.z) < 25) ? 1.7 : 2.2,
      foot: Float32Array.of(s.x, 0, s.z, s.a, 1, 1, 1, 1, 1, 0, 0.5, 0, 0.9, 0.9, 0.9, 1),
      rows: s.rows.map((r, i) => {
        const c = parsed(paints(look, r)[0]),
          up = 1.5 + (s.rows.length - i - 0.5) * (TALL + 0.12)
        return { ...r, up, rec: Float32Array.of(s.x, up, s.z, s.a, 1, 1, 1, 1, 1, 0, 0.5, 0, ...c, 1) }
      }),
    }))
  // Only a few signs are near enough to read, so a few posters are enough for all of them. Two are painted in a frame at most.
  const sheets = Array.from({ length: 20 }, () => {
    const c = sheet(),
      o = poster(c, WIDE, TALL, true)
    o.visible = false
    scene.add(o)
    return { c, o, of: null }
  })
  const up = new THREE.Vector3(0, 1, 0),
    all = [...frames, ...faces].flat()
  const show = (eye, sees, height) => {
    for (const k of all) k.begin()
    const read = []
    for (const s of list) {
      const d = Math.hypot(s.x - eye.x, s.z - eye.z)
      if (d > SEEN || !sees(s.x, height(s.x, s.z) + 3, s.z, 5)) continue
      const big = (s.big = grown(d, s.most))
      s.foot.fill(big, 4, 8)
      for (const r of s.rows) {
        r.rec.fill(big, 4, 8)
        r.rec[1] = r.up * big
      }
      for (const k of [0, 1]) {
        if (k ? d < 70 : d > 92) continue
        frames[s.rows.length - 1][k].put(s.foot)
        for (const r of s.rows) faces[r.way + 1][k].put(r.rec)
      }
      // The words are only on the side that people come from.
      const front = (eye.x - s.x) * Math.sin(s.a) + (eye.z - s.z) * Math.cos(s.a) < 0
      if (front && d < READ) read.push(...s.rows.map((r) => ({ d, s, r })))
    }
    for (const k of all) k.end()
    read.sort((a, b) => a.d - b.d).splice(sheets.length)
    let fresh = 2
    for (const p of sheets) if (!read.some(({ r }) => r === p.of)) p.o.visible = false
    for (const { s, r } of read) {
      let p = sheets.find((p) => p.of === r)
      if (!p) {
        if (!fresh--) break
        p = sheets.find((p) => !read.some(({ r }) => r === p.of))
        p.of = r
        letters(p.c, r, look)
        p.o.material.uniforms.map.value.needsUpdate = true
      }
      p.o.visible = true
      p.o.scale.setScalar(s.big)
      p.o.position.set(0, r.up * s.big, -0.07 * s.big).applyAxisAngle(up, s.a)
      p.o.position.x += s.x
      p.o.position.y += height(s.x, s.z)
      p.o.position.z += s.z
      p.o.rotation.y = s.a + Math.PI
      // The paint of the board is drawn a little nearer than it is, and the words lie on top of it.
      p.o.position.lerp(eye, Math.min(0.5, 0.12 / p.o.position.distanceTo(eye) + 0.006))
    }
  }
  // The words may be lost with the graphics card too, so every poster is painted once more.
  const forget = () => sheets.forEach((p) => (p.of = null))
  return { all, show, forget }
}

// Builds everything. `breathe` lets the page draw and listen between two pieces of work. The answer has `draw`, which is called for
// every frame, and `again`, which is called when the graphics card has been lost and is back.
export async function hamlet(scene, world, { houses, poles, signs }, breathe, look = lookOf()) {
  const before = new Set(scene.children)
  world.build(houses.map((h) => ({ x: h.x, z: h.z, reach: Math.hypot(h.w, h.d) / 2 + 1, parts: parts(h) })))
  world.build(
    signs.map(({ x, y, z, a, rows }) => ({
      x,
      z,
      w: WIDE - 0.4,
      d: 0.2,
      a,
      low: y - 1,
      top: y + 1.6 + rows.length * (TALL + 0.12),
      reach: WIDE,
    })),
  )
  const all = houses.map((h) => ({ ...h, ...record(h) })),
    levels = []
  // A big building keeps its detail until it is further away.
  const bands = SHAPES.map(({ w, d }) => {
    const k = Math.max(1, Math.min(1.8, Math.hypot(w, d) / 14)),
      ends = [0, LEVELS[0].to, LEVELS[1].to * k, LEVELS[2].to * k, LEVELS[3].to]
    return LEVELS.slice(0, 4).map((_, l) => ({ from: ends[l], to: ends[l + 1] }))
  })
  for (let l = 0; l < 4; l++) {
    levels.push([])
    for (const [i, s] of SHAPES.entries()) {
      const { most } = LEVELS[l],
        { from, to } = bands[i][l],
        broad = l === 1 ? 1.5 : l === 2 ? 1.9 : s.w * s.d > 400 ? 1.35 : 1,
        // What stands out from the walls of a chalet, and lies lower than its eaves, is not stretched with it. A balcony is as deep as it was
        // made on every house. Nor is what stands out at the gables, or the roof of a long barn would end metres away from its wall.
        walls = s.style === 'church' ? undefined : s.style === 'block' ? [s.w / 2, s.d / 2, 1e6] : [s.w / 2, s.d / 2, s.style === 'barn' ? -1e6 : s.h - 1],
        forever = i === CHURCH && l === 3 // there are few churches, and their towers show from far away
      levels[l].push(
        stock(scene, () => bake(pieces(i, l), broad), most, {
          from,
          to: forever ? 1e9 : to,
          tall: s.h,
          soft: l < 2,
          walls,
          porch: lantern(s),
          late: l === 0,
        }),
      )
      await breathe()
    }
  }
  // The finest shapes are only made when a picture is rich enough to show them, one in a frame, so that the game does not stop for them.
  // Until all of them are there, and always on a phone, the next plainer ones begin right in front of you.
  const ends = bands.map((b) => [b[1].to, b[2].to])
  // A plainer picture shows less of a house, so there the plainest shape begins nearer by. The one before it does not, because the edges
  // of a roof show the difference from far away. It goes by the choice of the player, and not by how many dots there are right now, or
  // the houses would change whenever the picture gets sharper.
  let finest = -1,
    reach = 1
  const finer = () => {
    const more = RICH.houses > 0 && levels[0].some((s) => s.wake()),
      to = more ? 0 : RICH.houses,
      most = RICH.spare ? 0.3 : 1, // how far the finer shapes reach
      near = Math.min(most, Math.max(0.5, RICH.near))
    if (to === finest && near === reach) return
    finest = to
    reach = near
    for (const i of SHAPES.keys()) {
      const b = bands[i]
      b[0].to = b[1].from = to
      b[1].to = b[2].from = ends[i][0] * most
      b[2].to = b[3].from = ends[i][1] * near
      for (const l of [0, 1, 2, 3]) levels[l][i].reach(b[l].from, l === 3 && i === CHURCH ? 1e9 : b[l].to)
    }
  }
  // Every house of the valley, all of the time, in a few big squares.
  const plain = { w: 9, d: 10, h: 5.5 },
    shape = () => bake(speck(plain), 1, lamps(plain)),
    big = new Map()
  for (const h of all) {
    if (h.shape === CHURCH) continue
    const key = [h.x, h.z].map((v) => Math.floor(v / 3200)).join()
    if (!big.has(key)) big.set(key, [])
    big.get(key).push(h)
  }
  const specks = [...big.values()].map((l) => {
    const s = stock(scene, shape, l.length, { from: LEVELS[4].from, tall: plain.h, soft: false })
    s.begin()
    for (const h of l) {
      const { front } = SHAPES[h.shape],
        [span, long] = front ? [h.d, h.w] : [h.w, h.d],
        r = h.rec.slice()
      r.set([span / plain.w, h.wall / plain.h, long / plain.d, roof(span) / roof(plain.w)], 4)
      // From so far away a flat roof is a low one, and the walls take the colour of the paint although their shape is made of wood.
      if (h.kind === KIND.block) {
        r[7] = 0.12
        r.set([r[12] * 1.6, r[13] * 2.5, r[14] * 3.3], 12)
      }
      s.put(r)
    }
    s.end()
    const mid = l.reduce((a, h) => a.add(new THREE.Vector3(h.x, h.y, h.z)), new THREE.Vector3()).divideScalar(l.length)
    return { ...s, mid, r: Math.max(...l.map((h) => mid.distanceTo(new THREE.Vector3(h.x, h.y, h.z)))) + 30 }
  })
  // Houses that stand together are looked at together.
  const lanes = new Map()
  for (const h of all) {
    const key = [h.x, h.z].map((v) => Math.floor(v / 128)).join()
    if (!lanes.has(key)) lanes.set(key, { list: [], box: new THREE.Box3() })
    const lane = lanes.get(key)
    lane.list.push(h)
    lane.box.expandByPoint(new THREE.Vector3(h.x, h.y, h.z))
    h.r = Math.hypot(h.w, h.d, h.wall + rise(h) + h.low) * 0.6 + 3
  }
  for (const l of lanes.values()) {
    l.ball = l.box.getBoundingSphere(new THREE.Sphere())
    l.ball.radius += 40
  }
  const towers = all.filter((h) => h.shape === CHURCH),
    warm = glow(scene),
    puffs = smoke(scene),
    airs = halos(scene),
    hung = SHAPES.map(lantern),
    marks = markers(scene, poles, look),
    boards = posts(scene, world, signs, houses, look),
    view = new THREE.Frustum(),
    m = new THREE.Matrix4(),
    ball = new THREE.Sphere(),
    sees = (x, y, z, r) => view.intersectsSphere((ball.center.set(x, y, z), (ball.radius = r), ball))
  const mine = scene.children.filter((o) => !before.has(o)),
    shapes = [...levels.flat(), ...specks, ...boards.all]
  let baking = 0
  const again = async () => {
    baking++
    for (const o of mine) o.visible = false
    boards.forget()
    for (const s of shapes) {
      s.again()
      await breathe()
    }
    baking--
  }
  const draw = (cam, night) => {
    if (baking) return
    view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    const eye = cam.position
    finer()
    for (const l of levels) for (const s of l) s.begin()
    let lights = 0,
      fires = 0,
      lamplight = 0
    for (const { ball: b, list } of lanes.values()) {
      const off = b.center.distanceTo(eye) - b.radius
      if (off > LEVELS[3].to || !view.intersectsSphere(b)) continue
      for (const h of list) {
        const d = Math.hypot(h.x - eye.x, h.y - eye.y, h.z - eye.z)
        if (d > LEVELS[3].to || !sees(h.x, h.y + h.wall / 2, h.z, h.r)) continue
        for (let l = 0; l < 4; l++) {
          const { from, to } = bands[h.shape][l]
          if (to && d >= from * (1 - MELT) - 1 && d <= to + 1) levels[l][h.shape].put(h.rec)
        }
        if (d > GLOW || !h.lit) continue
        if (night > 0.04 && lights < 60) {
          const i = lights++ * REC,
            turned = SHAPES[h.shape].front
          warm.data.array.set(
            [h.x, h.y, h.z, h.rec[3], (turned ? h.d : h.w) / 2, (turned ? h.w : h.d) / 2, 0, 0, 0, 0, h.rec[10], h.lit],
            i,
          )
        }
        if (night > 0.04 && hung[h.shape] && lamplight < 60) {
          const [u, y, v] = hung[h.shape],
            a = h.rec[3],
            [p, q] = [u * h.rec[4], v * h.rec[6]]
          airs.data.array.set(
            [h.x + p * Math.cos(a) + q * Math.sin(a), h.y + y * h.rec[5], h.z - p * Math.sin(a) + q * Math.cos(a)],
            lamplight++ * REC,
          )
        }
        if (h.rec[10] < 0.4 && h.shape !== CHURCH && h.kind !== KIND.block && fires < 40) {
          const s = SHAPES[h.shape],
            [u, y, v] = chimney(s),
            a = h.rec[3],
            [p, q] = [u * h.rec[4], v * h.rec[6]]
          puffs.data.array.set(
            [
              h.x + p * Math.cos(a) + q * Math.sin(a),
              h.y + h.wall + (y - s.h) * h.rec[7] + 0.4,
              h.z - p * Math.sin(a) + q * Math.cos(a),
            ],
            fires * REC,
          )
          puffs.data.array[fires++ * REC + 10] = h.rec[10]
        }
      }
    }
    for (const h of towers) {
      const d = Math.hypot(h.x - eye.x, h.z - eye.z)
      if (d > LEVELS[3].to && sees(h.x, h.y, h.z, 40)) levels[3][CHURCH].put(h.rec)
    }
    for (const l of levels) for (const s of l) s.end()
    flush(warm, lights)
    flush(puffs, fires)
    flush(airs, lamplight)
    for (const s of specks)
      s.o.visible = s.mid.distanceTo(eye) + s.r > LEVELS[4].from * (1 - MELT) && sees(s.mid.x, s.mid.y, s.mid.z, s.r)
    marks(eye, sees, world.height)
    boards.show(eye, sees, world.height)
  }
  return { draw, again }
}
