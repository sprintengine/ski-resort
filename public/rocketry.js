// The rocket skis: a pair of them for every mountain, which hovers over the snow somewhere far from the runs until somebody finds it, the
// rockets on the feet of whoever wears them, and the fire that they leave behind. The fire is paint: broad strokes of yellow, orange and red
// that burn for a while and then stay on the snow, so that the whole way down can be seen from the other side of the valley. How they go is
// in ski.js, and where they are is in public/rockets, one small file for each mountain. tools/rockets.js has chosen the places.
import * as THREE from 'three'
import { RUNNER } from './body.js'
import { COMMON, mat, tint } from './paint.js'
import { beam, brushed, model, place } from './shapes.js'

const { atan2, ceil, cos, floor, hypot, max, min, PI, random, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (v, a = 0, b = 1) => min(b, max(a, v))
export const NEON = 'ff4a10', // what their skis are painted with
  PIECE = 3, // metres of the trail in one piece
  BURNS = 1200, // seconds for which it stays, or until there is no room left
  FAR = 380 // metres from which the hidden pair can be seen as a spark, if nothing is in the way
const HOT = 'ffd21e',
  NOZZLE = [0, 0.075, -0.8] // where the fire comes out, seen from the middle of a ski

// The five colours of the fire, from the coolest to the hottest. `h` is how hot it is, from 0 to 1.
const FIRE = `vec3 fire(float h){vec3 c=mix(vec3(.80,.07,.10),vec3(1.,.24,.05),smoothstep(.10,.24,h));c=mix(c,vec3(1.,.47,.04),smoothstep(.36,.46,h));c=mix(c,vec3(1.,.74,.07),smoothstep(.58,.68,h));return mix(c,vec3(1.,.95,.55),smoothstep(.86,.96,h));}`

/* ---------- the trail ---------- */
// Each piece is a stroke between two spots. Its edge is torn into tongues that point back along the way, and it burns while it is new.
const TRAIL_V = `attribute vec4 a,b,made;uniform float now;uniform vec2 ring;varying vec2 w,run;varying float q,age,on,px,lit,vz;
void main(){gl_Position=vec4(2.,2.,2.,1.);w=run=vec2(0.);q=age=on=px=lit=vz=0.;// Both ends have a time of their own, so that everything goes on smoothly from one piece to the next.
 age=now-mix(made.x,made.y,position.x);if(now<made.y-.01||age>=${BURNS}.)return;
 on=smoothstep(0.,60.,${BURNS}.-age)*smoothstep(0.,.06,mod(float(gl_InstanceID)-ring.x-1.+ring.y,ring.y)/ring.y);if(on<=0.)return;
 vec2 m=mix(a.xy,b.xy,position.x),side=normalize(mix(vec2(cos(a.z),-sin(a.z)),vec2(cos(b.z),-sin(b.z)),position.x));vec3 at=vec3(m.x,hgt(m),m.y);vz=-(viewMatrix*vec4(at,1.)).z;if(vz<-4.)return;vz=max(vz,1.);
 vec4 g=ground(m,0.);float ny=sqrt(max(.02,1.-dot(g.xy,g.xy)));vec3 l=normalize(vec3(side.x,-dot(g.xy,side)/ny,side.y)),e=normalize(at-cameraPosition);
 // From far away it is never thinner than two dots of the screen, or it would fall apart.
 px=vz/foc/max(.12,length(l-e*dot(l,e)));float wide=max(mix(a.w,b.w,position.x)*mix(.22,1.,smoothstep(0.,.32,age)),1.8*px);q=position.y*1.9;w=m+side*wide*q;run=vec2(made.z+position.x*made.w,wide);
 lit=g.z*smoothstep(.1,.46,dot(vec3(g.x,ny,g.y),sun));gl_Position=place(vec3(w.x,hgt(w)+.03,w.y),vec2(0.),.25+min(9.,.012*vz));}`,
  TRAIL_F = `${COMMON}${FIRE}varying vec2 w,run;varying float q,age,on,px,lit,vz;
void main(){float burn=exp(-age*.22),near=smoothstep(.5,.06,px),d=abs(q),x=q*run.y;
 // Tongues of it, which move while it burns. The strokes run along the way.
 float flow=run.x-min(age,14.)*1.6*burn,torn=mix(.5,vn(vec2(flow*.62-d*1.5,sign(q)*7.+q*1.3))*.62+vn(vec2(flow*1.9-d*2.2,q*3.+11.))*.38,near),hair=mix(.5,vn(vec2(run.x*.9,x*19.))*.6+vn(vec2(run.x*2.3,x*43.))*.4,near*smoothstep(90.,25.,vz)),blot=mix(.5,vn(vec2(run.x*.23+3.,x*.8)),smoothstep(2.5,.4,px));
 float edge=.5+.72*torn,in_=1.-d/edge,body=smoothstep(0.,.1+.1*(1.-near),in_+(hair-.5)*.34);
 float h=clamp(in_*.86+(blot-.5)*.72+(hair-.5)*.42+(torn-.5)*.3+.16*burn*(.6+.8*vn(vec2(flow*2.7,q*4.-age*3.)))+.05,0.,1.);
 vec3 c=mix(mix(vec3(1.,.27,.03),vec3(1.,.56,.05),smoothstep(.75,.2,d)),fire(h),smoothstep(1.2,.35,px));
 // The paint takes a little of the light, and what burns none of it.
 c*=mix(mix(.62,1.,max(glow,.25)*(.55+.45*lit)+.12),1.06,clamp(burn*1.6,0.,1.));
 float halo=burn*.55*exp(-3.2*max(0.,d-.5))*smoothstep(1.9,1.2,d),a=max(body*.96,halo);c=mix(vec3(1.,.42,.06),c,body);a*=on;
 if(a<.015)discard;// The haze takes less of it than of the snow, because it is meant to be seen from the other side of the valley.
 gl_FragColor=vec4(mix(c,fogc(c,vec3(w.x,cameraPosition.y,w.y)),.4),a);}`

/* ---------- the flames ---------- */
// Dabs of fire in the air. There are three kinds:
//   0  what comes out of a rocket, stretched along the way that it flies
//   1  a tongue that stands up from the snow and licks
//   2  a spark
const FLAME_V = `attribute vec4 from,way,born;uniform float now;varying vec2 u;varying float f,seed,heat,kind,dim;varying vec3 mist;
void main(){gl_Position=vec4(2.,2.,2.,1.);float age=now-born.x;if(age<0.||age>=born.y)return;f=age/born.y;seed=way.w;kind=born.z;heat=born.w;float k=kind<.5?3.2:kind<1.5?1.4:1.1,e=exp(-k*age);
 vec3 v=way.xyz*e,p=from.xyz+way.xyz*(1.-e)/k;if(kind>1.5){p.y-=2.2*age*age;v.y-=4.4*age;}else p.y+=(kind<.5?.9:.35)*age*age;p.xz+=.12*age*vec2(sin(seed*40.+age*9.),cos(seed*57.+age*8.));p.y=max(p.y,hgt(p.xz)+.02);
 float vz=-(viewMatrix*vec4(p,1.)).z;if(vz<.6||vz>900.)return;float px=foc/vz,size=from.w;vec2 z=along(p,kind<.5?v*.07:kind<1.5?vec3(0.,1.,0.):v*.03),d=length(z)>.001?normalize(z):vec2(0.,1.),sz;
 if(kind<.5)sz=vec2(size*(1.1+1.3*f)*px+length(z),size*(.8+.9*f)*px*(1.-.35*f));else if(kind<1.5)sz=vec2(size*(1.35+.5*sin(seed*30.+age*13.))*(1.-.5*f),size*.85*(1.-.4*f))*px;else sz=vec2(size*px+length(z),size*px*.6);
 sz=max(sz,vec2(1.3));u=position.xy;dim=smoothstep(.6,2.4,vz)*smoothstep(900.,600.,vz);vec2 o=d*(position.x-(kind<1.5&&kind>.5?0.:.5))*sz.x+vec2(-d.y,d.x)*position.y*sz.y*.5;mist=fogc(vec3(0.),p);gl_Position=place(p,o,.08);}`,
  FLAME_F = `precision highp float;uniform sampler2D brush,nT;varying vec2 u;varying float f,seed,heat,kind,dim;varying vec3 mist;${FIRE}
void main(){vec4 b=texture2D(brush,vec2(u.x,u.y*.5+.5));float n=texture2D(nT,vec2(u.x*.11-f*.12,u.y*.06)+seed*5.3).z,m=texture2D(nT,vec2(u.x*.3-f*.3,u.y*.16)+seed*3.7).w,a,h;
 if(kind<1.5){float x=kind<.5?1.-u.x:u.x,thin=kind<.5?mix(.95,.4,x*x):mix(1.,.05,pow(x,1.15)),r=abs(u.y+(n-.5)*(kind<.5?.9:1.9)*x)/thin,in_=1.-r;a=smoothstep(0.,.22,in_+(m-.5)*.8-.6*f*f)*smoothstep(0.,.08,u.x)*smoothstep(1.,.8,u.x)*(1.-smoothstep(.65,1.,f))*mix(.75,1.,b.a);h=heat*(1.-.75*f)*(.55+.6*in_)+(m-.5)*.45+.12*(1.-x);}
 else{a=b.a*(1.-f*f);h=heat*(1.-.5*f);}
 a*=dim;if(a<.02)discard;gl_FragColor=vec4(fire(clamp(h,0.,1.))*(1.+(b.r-.5)*.12)+mist*.2,a);}`

/* ---------- the glow ---------- */
// Light round something hot. It covers what is behind it as well as lighting it up, or nobody would see it on white snow by day. It is a ball of it in the air, or, with a `how.y` of 1, a pool of it on the snow. The ball fades out towards the snow, which would cut it off along a line.
const GLOW_V = `attribute vec4 at;attribute vec2 how;varying vec2 u;varying float k,low;
void main(){gl_Position=vec4(2.,2.,2.,1.);low=-9.;u=vec2(position.x*2.-1.,position.y);k=how.x;float vz=-(viewMatrix*vec4(at.xyz,1.)).z;if(k<=0.||vz<.4)return;
 if(how.y>.5){vec2 p=at.xz+u*at.w;k*=.62;gl_Position=place(vec3(p.x,hgt(p)+.04,p.y),vec2(0.),.3+.012*vz);return;}
 float r=max(at.w*foc/vz,5.);k*=smoothstep(.4,3.,vz);low=-(at.y-hgt(at.xz)+.15)/at.w;gl_Position=place(at.xyz,u*r,.5);}`,
  GLOW_F = `varying vec2 u;varying float k,low;void main(){float d=length(u);if(d>1.)discard;float s=1.-d;s*=smoothstep(low,low+.6,u.y);float a=s*s*.85*k;gl_FragColor=vec4(vec3(1.,.36,.06)*a+vec3(1.,.72,.30)*pow(s,5.)*.45*k,a*.9);}`,
  ADDS = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }

/* ---------- their shape ---------- */
const bends = (z) => 0.125 * (max(0, z - 0.7) / 0.337) ** 2 // how far the tip turns up, as body.js has it
// One of a pair, with +z towards its tip. `whole` has the ski as well, which is already there on the feet of somebody.
function shapeOf(whole, colour = NEON) {
  const out = [],
    at = [-0.76, -0.4, 0, 0.4, 0.7, 0.8, 0.88, 0.95, 1.0, 1.03],
    wide = [0.09, 0.1, 0.086, 0.1, 0.118, 0.114, 0.1, 0.076, 0.045, 0.02],
    along = (x, y, z) => [x, y + bends(z), z]
  if (whole)
    at.slice(1).forEach((z, i) => out.push(brushed(beam(along(0, 0, at[i]), along(0, 0, z + 0.01), (wide[i] + wide[i + 1]) / 2, 0.026, colour, whole === 'plain' ? 0 : 0.7), 0.2, 0.03, 1.4)))
  if (whole === 'plain') return out
  // Neon along both edges, and flames down the middle of the shovel.
  at.slice(1, 8).forEach((z, i) => {
    for (const s of [-1, 1]) out.push(brushed(beam(along(s * wide[i] * 0.47, 0.018, at[i]), along(s * wide[i + 1] * 0.47, 0.018, z), 0.014, 0.012, HOT, 1), 0.1, 0.012, 1))
  })
  out.push(brushed(beam(along(0, 0.018, 0.36), along(0, 0.018, 0.72), 0.03, 0.008, 'ffb01c', 1), 0.1, 0.014, 1))
  // The rocket sits behind the heel: a red tube with a yellow band, a round nose, three fins, and a dark nozzle that glows inside.
  const tube = (r0, r1, z0, z1, c, em = 0, sides = 14) => {
    const g = tint(new THREE.CylinderGeometry(r1, r0, z1 - z0, sides, 1).rotateX(PI / 2).translate(0, 0.078, (z0 + z1) / 2), c, em, [0, 0, 1])
    out.push(brushed(g, 0.09, 0.022, 1.6))
  }
  tube(0.056, 0.056, -0.68, -0.34, 'e8301a', 0.35)
  tube(0.058, 0.058, -0.6, -0.55, HOT, 1)
  tube(0.058, 0.058, -0.42, -0.4, HOT, 1)
  tube(0.056, 0.036, -0.34, -0.27, 'ff7a1a', 0.5)
  tube(0.036, 0.004, -0.27, -0.225, 'ffb43c', 0.6)
  tube(0.05, 0.036, -0.755, -0.68, '3a2f4a')
  tube(0.041, 0.03, -0.76, -0.7, 'fff0a0', 1)
  for (const a of [0, 1, -1]) {
    const [x, y] = [sin(a * 1.9), cos(a * 1.9)]
    if (a && y * 0.12 + 0.078 < 0.02) continue
    out.push(brushed(beam([x * 0.06, 0.078 + y * 0.06, -0.5], [x * 0.115, 0.078 + y * 0.115, -0.72], a ? 0.05 : 0.012, a ? 0.012 : 0.07, 'ffa01c', 0.6), 0.08, 0.02, 1.4))
  }
  out.push(brushed(beam([0, 0.02, -0.62], [0, 0.02, -0.4], 0.04, 0.03, '3a2f4a'), 0.08, 0.02, 1.2))
  return out
}
const shapes = new Map(),
  made = (whole, colour) => {
    const key = `${whole} ${colour}`
    if (!shapes.has(key)) {
      const it = model(shapeOf(whole, colour), 0.12, 0.024, 1.5)
      it.g.userData.onSnow = !whole
      shapes.set(key, it)
    }
    return shapes.get(key)
  }
// A pair that stands upright. `lift` is how high the tails are over the ground.
function pair(whole, colour) {
  const o = new THREE.Group()
  for (const s of [-1, 1]) {
    const one = place(made(whole, colour), 60, 30, FAR)
    one.rotation.set(-PI / 2, 0, s * 0.05, 'YXZ')
    one.position.set(s * 0.13, 0.76, 0)
    o.add(one)
  }
  return o
}

const instanced = (shape, names, most) => {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(shape.at, 3))
  g.setIndex(shape.ix)
  const parts = names.map(([name, n]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  })
  g.instanceCount = 0
  return { g, parts }
}
const QUAD = { at: [0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], ix: [0, 1, 2, 0, 2, 3] }
// `n` steps along and `m` across.
const grid = (n, m, at = [], ix = []) => {
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      at.push(i / n, (j / m) * 2 - 1, 0)
      const k = i * (m + 1) + j
      if (i < n && j < m) ix.push(k, k + 1, k + m + 2, k, k + m + 2, k + m + 1)
    }
  return { at, ix }
}

// Where somebody's fire has come to. Everybody who has rockets has one of these.
export const newBlaze = () => ({ last: null, slot: -1, run: 0, long: 0, jets: 0, licks: 0, power: 0 })

// Everything of it that is drawn. `room` is for how many pieces of the trail there is room, and `rich` how much fire there is in the air.
export function rocketry(scene, world, { room = 4000, rich = 1 } = {}) {
  const mesh = (g, m, order) => {
      const o = new THREE.Mesh(g, m)
      o.frustumCulled = false
      o.renderOrder = order
      scene.add(o)
      return o
    },
    now = { value: 0 },
    ring = { value: new THREE.Vector2(-1, room) },
    trail = instanced(grid(4, 8), [['a', 4], ['b', 4], ['made', 4]], room),
    MANY = 1500,
    flames = instanced(QUAD, [['from', 4], ['way', 4], ['born', 4]], MANY),
    GLOWS = 24,
    glows = instanced(grid(4, 4), [['at', 4], ['how', 2]], GLOWS),
    ways = mesh(trail.g, mat(TRAIL_V, TRAIL_F, { u: { now, ring }, p: { transparent: true, depthWrite: false } }), 23),
    pool = mesh(glows.g, mat(GLOW_V, GLOW_F, { p: ADDS }), 24),
    air = mesh(flames.g, mat(FLAME_V, FLAME_F, { u: { now }, p: { transparent: true, depthWrite: false } }), 39)
  let i = -1,
    k = -1,
    till = 0, // when the last flame is out
    lies = 0 // and when the last of the paint is gone
  const row = ({ g, parts }, n, rows) => {
    rows.forEach((r, j) => {
      parts[j].array.set(r, n * r.length)
      parts[j].addUpdateRange(n * r.length, r.length)
      parts[j].needsUpdate = true
    })
    g.instanceCount = max(g.instanceCount, n + 1)
  }
  function flame(p, v, size, life, kind, heat) {
    k = (k + 1) % MANY
    row(flames, k, [[p.x, p.y, p.z, size], [v.x, v.y, v.z, random()], [now.value, life, kind, heat]])
    till = max(till, now.value + life)
  }
  function glow(x, y, z, size, much, flat) {
    const n = glows.g.instanceCount
    if (n < GLOWS && much > 0) row(glows, n, [[x, y, z, size], [much, flat ? 1 : 0]])
  }
  const any = () => random() - 0.5,
    spot = V(),
    back = V(),
    fly = V()
  return {
    now,
    count: () => trail.g.instanceCount,
    glow,
    // The next picture begins. `at` is the time by which everything ages.
    step(at) {
      now.value = at
      glows.g.instanceCount = 0
      air.visible = till > at
      ways.visible = lies > at
    },
    // The fire on the snow under somebody at x and z. `power` is how hard their rockets push, and `high` how far they are over the snow.
    trail(who, x, z, power, high = 0) {
      if (power < 0.1 || high > 14) return void (who.last = null)
      const { last } = who
      if (!last || hypot(x - last.x, z - last.z) > 30) {
        who.last = { x, z, yaw: null, wide: 0.25, born: now.value }
        who.slot = -1
        return
      }
      const gone = hypot(x - last.x, z - last.z)
      if (gone < 0.15) return
      const yaw = atan2(x - last.x, z - last.z),
        wide = 1.05 + 0.5 * power + 0.2 * sin(who.run * 0.21) - 0.3 * clamp(high / 10)
      if (who.slot < 0) who.slot = i = ring.value.x = (i + 1) % room
      row(trail, who.slot, [[last.x, last.z, last.yaw ?? yaw, last.wide], [x, z, yaw, wide], [last.born, now.value, who.run, gone]])
      lies = max(lies, now.value + BURNS)
      // The end of the piece goes on with them until it is long enough, and then the next one begins there.
      if (gone < PIECE) return
      who.run += gone
      who.last = { x, z, yaw, wide, born: now.value }
      who.slot = -1
    },
    // What burns in the air: from both rockets of `o`, a body that somebody wears them on, who flies with `v`. `near` is how far the eye is from them.
    burn(who, o, v, power, dt, near) {
      if (near > 700) return
      const less = rich * (near > 150 ? 0.4 : 1),
        // Even when nobody fires them there is a small flame in each.
        idle = power < 0.05
      who.jets += dt * less * (idle ? 16 : 110 * power)
      back.set(0, 0, -1).transformDirection(o.matrixWorld)
      while (who.jets > 1) {
        who.jets--
        spot.set(...NOZZLE).applyMatrix4(o.bones[2 * RUNNER + (random() < 0.5 ? 0 : 1)]).applyMatrix4(o.matrixWorld)
        const t = random() * dt // they are spread over the way since the last picture
        spot.addScaledVector(v, -t)
        fly.copy(v).multiplyScalar(idle ? 0.96 : 0.8).addScaledVector(back, idle ? 1.2 : 6 + 5 * random())
        fly.x += any() * (idle ? 0.2 : 1.8)
        fly.y += (idle ? 0.15 : 0.3) + any() * (idle ? 0.2 : 1.4)
        fly.z += any() * (idle ? 0.2 : 1.8)
        if (!idle && random() < 0.16) flame(spot, fly.addScaledVector(back, 3).add(V(any() * 3, 1.5 + 2 * random(), any() * 3)), 0.04 + 0.05 * random(), 0.5 + 0.6 * random(), 2, 0.9)
        else flame(spot, fly, (idle ? 0.07 : 0.24 + 0.2 * random()) * (0.8 + 0.4 * power), idle ? 0.16 : 0.22 + 0.3 * random(), 0, 0.75 + 0.35 * random())
      }
      spot.set(0, 0.1, -0.8).applyMatrix4(o.matrixWorld)
      glow(spot.x, spot.y, spot.z, idle ? 0.5 : 1.3 + 1.2 * power + 0.25 * random(), idle ? 0.35 : 0.55 + 0.3 * power, false)
      const ground = world.height(spot.x, spot.z)
      if (spot.y - ground < 6) glow(spot.x, ground, spot.z, idle ? 1.6 : 4 + 0.5 * random(), (idle ? 0.25 : 0.7) * (1 - (spot.y - ground) / 6), true)
      if (idle || !who.last) return
      // Tongues stand up from the paint for the first moments.
      who.licks += dt * less * 170 * power * clamp(v.length() / 18, 0.12)
      while (who.licks > 1) {
        who.licks--
        const t = 0.05 + 0.75 * random() ** 1.5,
          [x, z] = [who.last.x - v.x * t + any() * 1.9, who.last.z - v.z * t + any() * 1.9]
        flame({ x, y: world.height(x, z) + 0.02, z }, V(v.x * 0.02, 0.5 + 0.8 * random(), v.z * 0.02), 0.16 + 0.36 * random() ** 1.5, 0.35 + 0.6 * random(), 1, 0.55 + 0.45 * random())
      }
    },
    // The rockets on the feet of `o`, a body from skier.js. They follow its bones.
    fit(o) {
      if (o.rockets) return void (o.rockets.visible = true)
      const both = (o.rockets = new THREE.Group())
      for (const s of [0, 1]) {
        const one = place(made(false, NEON), 40, 30, 500)
        one.matrixAutoUpdate = false
        one.matrix = o.bones[2 * RUNNER + s] // the very same one, so nobody has to copy it
        one.matrixWorldNeedsUpdate = true
        both.add(one)
      }
      o.add(both)
    },
    unfit: (o) => o?.rockets && (o.rockets.visible = false),
    pair,
    flame,
  }
}

// The hidden pair, at `at`, which is [x, z, yaw]. It hovers over the snow and turns, until somebody `takes` it. Then their own skis stand there.
export function hidden(scene, world, fx, [x, z, yaw]) {
  const y = world.height,
    o = fx.pair('whole'),
    own = new Map()
  let left = null,
    glint = 0,
    there = true
  o.position.set(x, y(x, z), z)
  o.scale.setScalar(1.12)
  scene.add(o)
  return {
    x,
    z,
    get there() {
      return there
    },
    // Whether they still hover there. `gear` is the colour of the skis that somebody has left behind, or nothing.
    show(on, gear) {
      there = o.visible = on
      if (left) left.visible = false
      left = null
      if (!gear) return
      if (!own.has(gear)) {
        const skis = pair('plain', gear)
        scene.add(skis)
        own.set(gear, skis)
      }
      left = own.get(gear)
      left.visible = true
      left.position.set(x, y(x, z) - 0.32, z)
      left.rotation.y = yaw
    },
    step(t, dt, eye) {
      if (!there) return
      const far = hypot(eye.x - x, eye.z - z)
      o.visible = far < FAR
      if (far > FAR) return
      const h = y(x, z), // the finer ground may have come only now
        up = h + 0.42 + 0.09 * sin(t * 1.7)
      o.position.y = up
      o.rotation.y = yaw + t * 0.7
      const fade = clamp((FAR - far) / 120),
        beat = 0.85 + 0.15 * sin(t * 2.9)
      fx.glow(x, up + 0.95, z, 2.3 * beat, 0.55 * fade, false)
      fx.glow(x, h, z, 3.6 * beat, 0.8 * fade, true)
      glint += far < 130 ? dt * 34 : 0
      while (glint > 1) {
        glint--
        const s = random() < 0.5 ? -1 : 1,
          a = o.rotation.y
        if (random() < 0.85) fx.flame({ x: x + s * 0.145 * cos(a) + 0.09 * sin(a), y: up, z: z - s * 0.145 * sin(a) + 0.09 * cos(a) }, V((random() - 0.5) * 0.3, -1.6, (random() - 0.5) * 0.3), 0.12, 0.2 + 0.12 * random(), 0, 1)
        else fx.flame({ x: x + (random() - 0.5) * 0.9, y: h + 0.05, z: z + (random() - 0.5) * 0.9 }, V((random() - 0.5) * 0.5, 1.6 + 1.4 * random(), (random() - 0.5) * 0.5), 0.045, 0.8 + 0.7 * random(), 2, 0.8)
      }
    },
  }
}
