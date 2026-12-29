// Draws what climb.js knows: the path of boot prints up the highest mountain, the blue rope that is fixed beside it, and the people on it. Those who
// are near are whole people, and the others are dots of paint, so that from far away one sees a line of them on the ridge.
import * as THREE from 'three'
import { climb, climbers as everybody, pass, roped, whereabouts } from './climb.js'
import { COMMON, mat } from './paint.js'
import { skier } from './skier.js'

const BODIES = 14, // so many whole people at most
  SEEN = 190, // metres to them
  FINE = 26, // and to those with the fine shape
  GREETS = 16,
  BUMP = 0.75, // metres
  FAR = 5200, // metres to the path
  ROPE = 0.62 // metres from the middle of the path
const { abs, atan2, exp, hypot, max, min, sin } = Math
const ease = (rate, dt) => 1 - exp(-rate * dt),
  round = (a) => atan2(sin(a), Math.cos(a)),
  clamp = (v, a, b) => max(a, min(b, v))
const UP = new THREE.Vector3(0, 1, 0),
  ALONG = new THREE.Vector3(0, 0, 1),
  tips = new THREE.Quaternion()

// Suits of down, by the numbers of the palette in loadout.js: yellow, orange, red and blue. coat, trousers, hat, goggles, bag, gear, boots, gloves.
const SUITS = [
  [2, 2, 16, 20, 11, 7, 20, 21],
  [0, 0, 6, 20, 9, 7, 20, 21],
  [16, 21, 2, 20, 24, 7, 21, 21],
  [4, 4, 13, 20, 0, 7, 20, 21],
  [11, 11, 14, 20, 21, 7, 20, 21],
  [2, 21, 11, 20, 4, 7, 16, 21],
]
const SKINS = 5
const lookOf = (n) => ({ kind: 0, goofy: false, bag: true, hat: false, skin: (n * 7) % SKINS, colours: SUITS[(n * 5 + (n >> 2)) % SUITS.length] })
const DOTS = ['f7bd22', 'ff5520', 'ff8a3c', '3f74ea', 'c22f45', 'f7bd22'].map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255))

/* ---------- the path and the rope ---------- */
const PARTS = 4 // along it from one point to the next, so that the snow between them never stands out over it
const strips = (n) => {
  const at = [],
    ix = []
  for (let k = 0; k <= PARTS; k++) for (let i = 0; i <= n; i++) at.push(k / PARTS, (i / n) * 2 - 1, 0)
  for (let k = 0; k < PARTS; k++)
    for (let i = 0; i < n; i++) {
      const a = k * (n + 1) + i,
        b = a + n + 1
      ix.push(a, b, b + 1, a, b + 1, a + 1)
    }
  return [at, ix]
}
function along(line, n, keep) {
  const g = new THREE.InstancedBufferGeometry(),
    [at, ix] = strips(n),
    rows = [[], [], []],
    { pts } = line
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    if (!keep(a)) continue
    rows[0].push(a.x, a.z, b.x, b.z)
    rows[1].push(a.dx, a.dz, b.dx, b.dz)
    rows[2].push(a.s, b.s)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  for (const [k, i, n] of [['ab', 0, 4], ['way', 1, 4], ['far', 2, 2]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(rows[i]), n)) // prettier-ignore
  g.setIndex(ix)
  g.instanceCount = rows[2].length / 2
  return g
}
const START = `attribute vec4 ab,way;attribute vec2 far;varying vec2 w;varying vec3 q;varying float lit,vz;
void main(){float u=position.x;vec2 p=mix(ab.xy,ab.zw,u),d=normalize(mix(way.xy,way.zw,u)),r=vec2(-d.y,d.x);float h=hgt(p);vz=max(.5,-(viewMatrix*vec4(p.x,h,p.y,1.)).z);
 if(length(p-cameraPosition.xz)>${FAR}.||vz<=.5&&length(p-cameraPosition.xz)>12.){gl_Position=vec4(2.,2.,2.,1.);return;}float px=vz/foc,s=mix(far.x,far.y,u);vec4 gd=ground(p,0.);lit=gd.z*smoothstep(.05,.42,dot(vec3(gd.x,sqrt(max(.02,1.-dot(gd.xy,gd.xy))),gd.y),sun));`
// A trench that many boots have trodden, with the prints of the last ones in it and what they threw up along its sides. Far away it is one line,
// which never gets thinner than the eye can follow. It is a little wider on the side away from the rope, where people pass each other.
const path = (line) =>
  new THREE.Mesh(
    along(line, 4, () => true),
    mat(
      `${START}float wide=max(1.25,1.15*px);q=vec3(position.y*wide,s,wide);w=p+r*q.x;gl_Position=place(vec3(w.x,hgt(w)+.04,w.y),vec2(0.),.12+.006*vz);}`,
      COMMON +
        `varying vec2 w;varying vec3 q;varying float lit,vz;
void main(){float px=vz/foc,near=smoothstep(70.,14.,vz),mid=smoothstep(420.,60.,vz),n=vn(w*2.1),f=vn(w*9.),a=abs(q.x+.1+(vn(vec2(q.y*.4,3.))-.5)*.2*mid)-.15,e=.07+.8*px;
 float floor_=1.-smoothstep(.4+.12*(n-.5)-e,.4+.12*(n-.5)+e,a),bank=smoothstep(.36,.5,a)*(1.-smoothstep(.55,.8+.3*(n-.5),a));
 // One print after the other, left and right, each a little out of line.
 float dark=0.,rim=0.;for(int side=0;side<2;side++){float o=float(side),k=q.y/.62+o*.5,i=floor(k);vec2 j=h4(vec2(i,o*7.+3.)).xy-.5;vec2 c=vec2((fract(k)-.5)*.62+j.x*.16,q.x-(o-.5)*.32-j.y*.12);float l=length(c/vec2(.17,.075));dark=max(dark,smoothstep(1.12,.72,l));rim=max(rim,smoothstep(1.7,1.25,l)*smoothstep(.95,1.2,l));}
 dark*=near*floor_;rim*=near*floor_;
 vec3 shade=mix(c_deep,c_shade,.5+.35*n),low=mix(shade,c_lit,clamp(lit*(.34+.3*(f-.5)),0.,1.)),up=mix(mix(c_deep,c_shade,.9),c_lit,clamp(lit*(.92+.25*(f-.5)),0.,1.));
 vec3 c=mix(low,up,clamp(bank*(1.-floor_)+rim*.5,0.,1.));c=mix(c,mix(c_deep,c_shade,.22),dark*.8);
 float al=max(floor_*.9,bank*.75*mid),line=min(.85,1.5*.45/max(px*1.15,.45));vec3 thin=mix(c_deep,c_shade,.45);
 float gone=smoothstep(.35,1.1,px);c=mix(c,thin,gone);al=mix(al,line*(1.-smoothstep(.55,1.,abs(q.x)/q.z)),gone)*smoothstep(${FAR}.,${FAR * 0.6}.,vz);if(al<.02)discard;gl_FragColor=vec4(fogc(c,vec3(w.x,cameraPosition.y,w.y)),al);}`,
      { p: { transparent: true, depthWrite: false } },
    ),
  )
// It is held by a stake every 24 m, and lies on the snow between two of them.
const HANGS = 24
const rope = (line) =>
  new THREE.Mesh(
    along(line, 1, (p) => roped(line, p.s)),
    mat(
      `${START}vec2 c=p+r*(${ROPE}+.1*sin(s*.31)+.07*sin(s*.93));float k=abs(fract(s/${HANGS}.)-.5)*2.;vec3 at=vec3(c.x,hgt(c)+.05+.5*pow(k,7.),c.y);vec2 e=normalize(along(at,vec3(d.x,(hgt(p+d)-h),d.y))+vec2(1e-4,0.));
 q=vec3(position.y,s,smoothstep(1500.,700.,vz));gl_Position=place(at,vec2(-e.y,e.x)*position.y*max(.014/px,.62),.06+.004*vz);}`,
      COMMON + `varying vec2 w;varying vec3 q;varying float lit,vz;void main(){float twist=.5+.5*sin((q.y*14.+q.x*1.2)*2.);vec3 a=mix(vec3(.05,.2,.72),vec3(.16,.42,.98),.35+.65*twist*smoothstep(25.,6.,vz));a*=mix(.62,1.08,lit*(.6-.4*q.x));gl_FragColor=vec4(fogc(a,vec3(w.x,cameraPosition.y+1.,w.y)),q.z);}`,
      { p: { transparent: true, depthWrite: false } },
    ),
  )
// The stakes: short poles of metal with a loop of orange.
function stakes(line) {
  const g = new THREE.InstancedBufferGeometry(),
    at = []
  for (const [a, b] of line.ropes)
    for (let k = Math.ceil(a / HANGS); k * HANGS < b; k++) {
      const p = line.pts[Math.round((k * HANGS) / 3)]
      if (p) at.push(p.x - p.dz * ROPE, p.z + p.dx * ROPE)
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(Float32Array.from(at), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = at.length / 2
  return new THREE.Mesh(
    g,
    mat(
      `attribute vec2 spot;varying vec3 q,at;void main(){vec3 w=vec3(spot.x,hgt(spot)-.1+position.y*.82,spot.y);float vz=-(viewMatrix*vec4(w,1.)).z;if(vz<.3||vz>260.){gl_Position=vec4(2.,2.,2.,1.);return;}q=vec3(position.xy,vz);at=w;gl_Position=place(w,vec2(position.x*max(.022*foc/vz,.6),0.),.05+.004*vz);}`,
      COMMON + `varying vec3 q,at;void main(){float loop=step(.72,q.y)*step(q.y,.86);vec3 c=mix(mix(vec3(.42,.43,.6),vec3(.86,.88,.97),smoothstep(-.6,.5,q.x)),vec3(1.,.36,.14),loop);gl_FragColor=vec4(fogc(c,at),smoothstep(260.,180.,q.z));}`,
      { p: { transparent: true } },
    ),
  )
}

/* ---------- the people ---------- */
function dots(n) {
  const g = new THREE.InstancedBufferGeometry(),
    at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    ink = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)
  at.setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setAttribute('at', at)
  g.setAttribute('ink', ink)
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = 0
  const o = new THREE.Mesh(
    g,
    mat(
      `attribute vec4 at;attribute vec3 ink;varying vec2 q;varying vec3 c;varying float al;void main(){vec3 w=at.xyz;float vz=-(viewMatrix*vec4(w,1.)).z;al=at.w*smoothstep(3200.,2200.,vz);if(vz<1.||al<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float m=foc/vz;q=position.xy;vec4 gd=ground(w.xz,0.);c=fogc(ink*mix(vec3(.55,.5,.78),vec3(1.),gd.z*smoothstep(-.1,.3,sun.y)),w);gl_Position=place(w,vec2(position.x*max(.34*m,1.1),(position.y*1.82+.0)*max(m,1.5)),.2+.004*vz);}`,
      `varying vec2 q;varying vec3 c;varying float al;void main(){vec2 p=vec2(q.x*(q.y>.8?2.1:q.y<.45?1.35:1.),(q.y-.5)*2.);float d=pow(abs(p.x),3.)+pow(abs(p.y),8.);if(d>1.)discard;vec3 a=c*(q.x>.25?.72:1.08);if(q.y>.8)a=mix(a,vec3(.98,.9,.84),.4);if(q.y<.09)a*=.3;gl_FragColor=vec4(a,al);}`,
      { p: { transparent: true } },
    ),
  )
  return { o, at, ink }
}

// `world` is the mountain. The answer has `step`, which is called on every frame with the place of the eye, the skier as { x, y, z, speed }, the
// clock that everybody shares and the time since the last frame. It answers null for a mountain that nobody climbs.
export async function climbers(scene, world, id, breathe = async () => {}) {
  const line = climb(id, world.downs || [])
  if (!line) return null
  const parts = [path(line), rope(line), stakes(line)],
    all = everybody(line).map((who) => ({ who, look: lookOf(who.n), at: {}, shaken: 0, wave: 0, waves: 0, met: false, gaze: 0, body: null, yaw: null })),
    far = dots(all.length),
    places = all.map((o) => o.at),
    bodies = []
  parts.push(far.o)
  parts.forEach((o, i) => {
    o.frustumCulled = false
    o.renderOrder = 24.2 + i * 0.1
    scene.add(o)
  })
  for (let i = 0; i < BODIES; i++) {
    const body = skier(all[i].look, true)
    body.visible = false
    scene.add(body)
    bodies.push({ body, of: null })
    await breathe()
  }
  const near = []
  return {
    line,
    all,
    step(eye, you, sec, dt) {
      near.length = 0
      let n = 0
      for (const o of all) whereabouts(line, o.who, sec, o.at)
      pass(places)
      for (const o of all) {
        const { at } = o
        o.d = hypot(at.x - eye.x, at.z - eye.z)
        if (o.d > 3300) continue
        at.y = world.height(at.x, at.z)
        if (o.d < SEEN && at.there > 0.5) near.push(o)
      }
      near.sort((a, b) => a.d - b.d)
      near.length = min(near.length, BODIES)
      // Whoever has gone too far away gives their body to somebody else.
      for (const b of bodies)
        if (b.of && !near.includes(b.of)) {
          b.of.body = b.of = null
          b.body.visible = false
        }
      for (const o of near) {
        if (!o.body) {
          const b = bodies.find((b) => !b.of)
          b.of = o
          o.body = b.body
          b.body.wear(o.look)
          o.yaw = o.at.yaw
        }
        show(o, you, sec, dt)
      }
      for (const o of all) {
        if (o.d > 3300 || o.body || o.at.there <= 0) continue
        far.at.setXYZW(n, o.at.x, o.at.y - 0.05, o.at.z, o.at.there)
        far.ink.setXYZ(n++, ...DOTS[SUITS.indexOf(o.look.colours)])
      }
      far.o.geometry.instanceCount = n
      far.at.needsUpdate = far.ink.needsUpdate = true
    },
    // For the camera in your hand.
    list: () => near.filter((o) => o.body).map((o) => ({ kind: 'climber', p: [o.at.x, o.at.y + 0.95, o.at.z], tall: 1.8 })),
  }
  function show(o, you, sec, dt) {
    const { at, body } = o,
      away = hypot(you.x - at.x, you.z - at.z)
    // Whoever is run into rocks on their feet for a moment, and that is all.
    if (away < BUMP && abs(you.y - at.y) < 1.6 && you.speed > 1.5 && o.shaken <= 0) o.shaken = 1
    if (away < GREETS && !o.met) Object.assign(o, { met: true, waves: 2.2 })
    else if (away > 50) o.met = false
    o.waves = max(0, o.waves - dt)
    o.wave += ((o.waves > 0 ? 1 : 0) - o.wave) * ease(6, dt)
    o.yaw += round(at.yaw - o.yaw) * ease(3, dt)
    const to = round(atan2(you.x - at.x, you.z - at.z) - o.yaw),
      sees = away < GREETS + 6 && abs(to) < 1.7 ? clamp(to, -1, 1) : 0
    o.gaze += (sees - o.gaze) * ease(4, dt)
    body.visible = true
    body.fine(o.d < FINE)
    body.position.set(at.x, at.y, at.z)
    body.quaternion.setFromAxisAngle(UP, o.yaw)
    if (o.shaken > 0) {
      o.shaken = max(0, o.shaken - dt / 0.9)
      body.quaternion.multiply(tips.setFromAxisAngle(ALONG, 0.25 * o.shaken * sin(o.shaken * 14)))
    }
    // How the snow rises in front of them and to their left, so that both feet are on it.
    const [fx, fz] = [sin(o.yaw), Math.cos(o.yaw)],
      ahead = (world.height(at.x + fx * 0.5, at.z + fz * 0.5) - world.height(at.x - fx * 0.5, at.z - fz * 0.5)) / 1,
      left = (world.height(at.x + fz * 0.4, at.z - fx * 0.4) - world.height(at.x - fz * 0.4, at.z + fx * 0.4)) / 0.8
    body.pose({ stance: 'climbing', pole: at.going, stride: at.gone / 0.77, rope: at.going === 1 ? at.side : 0, ground: { ahead, left, long: 0.5 }, time: sec % 1000, wave: o.wave, gaze: o.gaze })
  }
}
