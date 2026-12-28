// The ropes that the resort hangs where a run goes past a cliff, and the signs that warn of one. tools/cliffs.js finds the places.
// There are few of them, so all are drawn in three goes, and only while one is near.
import * as THREE from 'three'
import { mat } from './paint.js'
import { HINTS } from './text.js'

const SEEN = 320, // metres
  HIGH = 1.28, // metres that a rope hangs over the snow at a pole
  SAG = 0.24, // and how much lower it is half way to the next
  HOLDS = 3, // metres a second. Whoever comes at a rope slower than this is held by it, and anybody else goes through it
  YELLOW = [1, 0.79, 0.16],
  BLACK = [0.12, 0.09, 0.15]
const { hypot, max, min, sin, cos } = Math

// What a rope does to somebody who has come from `x`, `z` to where `p` is. `lines` are the ropes, each as [x, z, x, z, ..] with the
// cliff to the left of the way that it goes. The answer is null when nothing was in the way, and otherwise says where, and whether it held.
export function crossed(lines, x, z, p, speed) {
  const ux = p.x - x,
    uz = p.z - z
  for (const l of lines)
    for (let i = 0; i < l.length - 2; i += 2) {
      const ax = l[i] - x,
        az = l[i + 1] - z
      const dx = l[i + 2] - l[i],
        dz = l[i + 3] - l[i + 1],
        reach = Math.abs(dx) + Math.abs(dz) + 2
      if (Math.abs(ax) > reach || Math.abs(az) > reach) continue
      const out = ux * -dz + uz * dx
      if (out <= 0) continue // along it, or on the way back to the run
      const t = (ax * -dz + az * dx) / out, // how far on the way the rope is
        along = ((ux * t - ax) * dx + (uz * t - az) * dz) / (dx * dx + dz * dz)
      if (t < 0 || t > 1 || along < 0 || along > 1) continue
      // Only the speed straight into it counts. The hill always pulls whoever leans on a rope along it, and must not pull them through.
      const long = hypot(dx, dz),
        into = (speed * out) / (long * hypot(ux, uz))
      return { x: x + ux * t, z: z + uz * t, nx: -dz / long, nz: dx / long, held: into < HOLDS }
    }
  return null
}

const LIT = `vec3 lit_(vec3 a,vec3 n,vec3 w){float s=smoothstep(-.25,.75,dot(n,sun));return fogc(mix(a*mix(c_deep,vec3(.75),.35)*1.05,a*mix(vec3(1.),c_lit,.7)*1.06,s),w);}
float near_(vec2 p){return smoothstep(${SEEN}.,${SEEN * 0.75}.,length(p-cameraPosition.xz));}`
const PLAIN = `varying vec4 c;void main(){gl_FragColor=c;}`

function geometry(data, index, instanced) {
  const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry()
  for (const [k, [a, n, each]] of Object.entries(data))
    g.setAttribute(k, new (each ? THREE.InstancedBufferAttribute : THREE.BufferAttribute)(Float32Array.from(a), n))
  g.setIndex(index)
  if (instanced) g.instanceCount = instanced
  return g
}
// A pole with stripes. Each copy has a place, a height and a width.
function poles(spots) {
  const at = [],
    nor = [],
    ink = [],
    ix = [],
    N = 7,
    BANDS = 5
  for (let b = 0; b < BANDS; b++)
    for (let i = 0; i < N; i++) {
      const k = at.length / 3
      for (const [u, y] of [
        [i, b],
        [i + 1, b],
        [i + 1, b + 1],
        [i, b + 1],
      ]) {
        const a = (u / N) * Math.PI * 2
        at.push(cos(a), y ? y / BANDS : -0.35, sin(a))
        nor.push(cos(a), 0, sin(a))
        ink.push(...(b % 2 ? BLACK : YELLOW))
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  return new THREE.Mesh(
    geometry({ position: [at, 3], nor: [nor, 3], ink: [ink, 3], spot: [spots.flat(), 4, true] }, ix, spots.length),
    mat(
      `${LIT}attribute vec3 nor,ink;attribute vec4 spot;varying vec4 c;void main(){float h=near_(spot.xy),d=length(spot.xy-cameraPosition.xz);if(h<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
       vec3 w=vec3(spot.x,hgt(spot.xy),spot.y);float r=max(spot.w,.6*d/foc);w+=vec3(position.x*r,position.y*spot.z*h,position.z*r);c=vec4(lit_(ink,nor,w),1.);gl_Position=place(w,vec2(0.),.0015*-(viewMatrix*vec4(w,1.)).z);}`,
      PLAIN,
      { p: { transparent: true } }, // it is drawn after the strokes of the snow, which would cover it
    ),
  )
}
// The rope from pole to pole and the small flags on it. `hit` is where somebody has just gone through, and how much it still swings.
function strings(lines, hit) {
  const ab = [],
    how = [],
    ix = [],
    PARTS = 6,
    corner = (l, i, t, side, drop, tone) => {
      ab.push(l[i], l[i + 1], l[i + 2], l[i + 3])
      how.push(t, side, drop, tone)
      return how.length / 4 - 1
    }
  for (const l of lines)
    for (let i = 0; i < l.length - 2; i += 2) {
      for (let k = 0; k < PARTS; k++) {
        const [a, b, c, d] = [
          [k, -1],
          [k + 1, -1],
          [k + 1, 1],
          [k, 1],
        ].map(([u, side]) => corner(l, i, u / PARTS, side, 0, 0))
        ix.push(a, b, c, a, c, d)
      }
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7
        ix.push(
          corner(l, i, t - 0.022, 0, 0, 1 + (k % 2)),
          corner(l, i, t + 0.022, 0, 0, 1 + (k % 2)),
          corner(l, i, t, 0, 0.3, 1 + (k % 2)),
        )
      }
    }
  return new THREE.Mesh(
    geometry({ position: [ab.flatMap((_, i) => (i % 4 ? [] : [0, 0, 0])), 3], ab: [ab, 4], how: [how, 4] }, ix),
    mat(
      `${LIT}uniform vec4 hit;attribute vec4 ab,how;varying vec4 c;void main(){vec2 p=mix(ab.xy,ab.zw,how.x),d=normalize(ab.zw-ab.xy);float h=near_(p);if(h<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
       vec3 w=vec3(p.x,mix(hgt(ab.xy),hgt(ab.zw),how.x)+(${HIGH}-${SAG * 4}*how.x*(1.-how.x)-how.z)*h,p.y);
       float free=4.*how.x*(1.-how.x),wind=sin(t*2.3+p.x*.7+p.y*.4)*(.05*free+.25*how.z),shake=hit.w*free*exp(-length(p-hit.xy)*.35)*sin(hit.z*9.);w.xz+=vec2(-d.y,d.x)*(wind+shake*.7);w.y+=abs(shake)*.25;
       float vz=-(viewMatrix*vec4(w,1.)).z,px=foc/max(vz,.5);vec2 e=normalize(along(w,vec3(d.x,0.,d.y))+vec2(1e-4,0.));
       vec3 a=how.w>1.5?vec3(${BLACK}):vec3(${YELLOW});c=vec4(lit_(a,normalize(vec3(0.,.5,0.)+sun),w),1.);gl_Position=place(w,vec2(-e.y,e.x)*how.y*max(.028*px,.7),.0015*vz);}`,
      PLAIN,
      { u: { hit: { value: hit } }, p: { transparent: true } },
    ),
  )
}
const WIDE = 1.15, // metres
  TALL = 1.6
function painted() {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = 368
  c.height = 512
  const round = (r, fill) => {
    g.fillStyle = fill
    g.beginPath()
    g.arc(184, 184, r, 0, Math.PI * 2)
    g.fill()
  }
  round(180, '#1e1726')
  round(166, '#ffca29')
  g.fillStyle = '#1e1726'
  g.beginPath()
  g.moveTo(158, 70)
  g.lineTo(210, 70)
  g.lineTo(199, 222)
  g.lineTo(169, 222)
  g.fill()
  g.beginPath()
  g.arc(184, 268, 25, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.roundRect(4, 388, 360, 120, 22)
  g.fill()
  g.fillStyle = '#ffca29'
  g.font = '700 88px Inter, system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(HINTS.cliffSign, 184, 453)
  const map = new THREE.CanvasTexture(c)
  map.anisotropy = 8
  return map
}
function boards(signs) {
  return new THREE.Mesh(
    geometry(
      { position: [[-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3], here: [signs.flat(), 3, true] },
      [0, 1, 2, 0, 2, 3],
      signs.length,
    ),
    mat(
      // Whoever leaves the run looks along `here.z`, so the front of the board faces them.
      `${LIT}attribute vec3 here;varying vec2 q;varying vec4 c;varying float back;void main(){float h=near_(here.xy);if(h<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 f=vec2(sin(here.z),cos(here.z)),r=vec2(-f.y,f.x);
       vec3 w=vec3(here.x,hgt(here.xy)+1.05*h+position.y*${TALL}*h,here.y);w.xz+=r*position.x*${WIDE / 2}*h-f*.07;q=vec2(position.x*.5+.5,position.y);back=step(0.,dot(f,w.xz-cameraPosition.xz));
       c=vec4(lit_(vec3(1.),normalize(vec3(-f.x,.3,-f.y)),w),1.);gl_Position=place(w,vec2(0.),.05+.002*-(viewMatrix*vec4(w,1.)).z);}`,
      `uniform sampler2D map;varying vec2 q;varying vec4 c;varying float back;void main(){vec4 a=texture2D(map,q);if(a.a<.5)discard;gl_FragColor=vec4((back>.5?a.rgb:vec3(.42,.38,.46))*c.rgb,1.);}`,
      { u: { map: { value: painted() } }, p: { transparent: true } },
    ),
  )
}

// Puts them all up. `lines` and `signs` are what cliffs.json holds. `through` hears of whoever goes through a rope.
export function hang(scene, { ropes: lines = [], signs = [] }, through = () => {}) {
  const hit = new THREE.Vector4(),
    spots = []
  for (const l of lines) for (let i = 0; i < l.length; i += 2) spots.push([l[i], l[i + 1], 1.6, 0.045])
  for (const [x, z] of signs) spots.push([x, z, 2.4, 0.05])
  if (!spots.length) return { draw() {}, swing() {}, cross() {} }
  const all = [poles(spots), ...(lines.length ? [strings(lines, hit)] : []), ...(signs.length ? [boards(signs)] : [])]
  all.forEach((o, i) => {
    o.frustumCulled = false
    o.renderOrder = 24 + i * 0.1
    scene.add(o)
  })
  return {
    draw(eye) {
      const near = spots.some(([x, z]) => hypot(x - eye.x, z - eye.z) < SEEN)
      for (const o of all) o.visible = near
    },
    swing(dt) {
      hit.z += dt
      hit.w = max(0, hit.w * (1 - min(1, dt * 1.6)))
    },
    // Called after each step that somebody has made from `x`, `z`. `over` is how high they are above the snow.
    cross(me, x, z, over) {
      if (over > HIGH) return
      const speed = hypot(me.v.x, me.v.z),
        at = crossed(lines, x, z, me.p, speed)
      if (!at) return
      const into = me.v.x * at.nx + me.v.z * at.nz
      if (at.held) {
        me.p.x = at.x - at.nx * 0.05
        me.p.z = at.z - at.nz * 0.05
        me.v.x -= max(0, into) * at.nx
        me.v.z -= max(0, into) * at.nz
      } else {
        me.v.multiplyScalar(0.85)
        hit.set(at.x, at.z, 0, 1)
        through()
      }
    },
  }
}
