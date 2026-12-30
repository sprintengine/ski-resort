// Where the snow lands that skis have thrown. Each bit of it is a stroke of the brush that lies on the ground and points the way that it flew,
// so the strokes beside a track fan out from every turn. The harder the turn, the more of them there are and the further they reach, see
// bank.js. What is in the air is still the spray of the game. It is only on the test slope for now, see README.md.
import * as THREE from 'three'
import { energy, lasts, reach } from './bank.js'
import { COMMON, mat } from './paint.js'

const MANY = 16000,
  { abs, atan2, exp, max, min, random, sign, sin } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x))

const VERTEX = `attribute vec4 from,size,more;uniform float now;uniform vec2 ring;varying vec2 u,w,way;varying float lit,on,tone,seed,flat_;
  void main(){gl_Position=vec4(2.,2.,2.,1.);u=w=way=vec2(0.);lit=on=tone=seed=flat_=0.;float age=now-size.z,life=size.w;if(age<0.||age>=life)return;
   // The oldest ones make room for new ones, and none of them goes all at once.
   on=smoothstep(0.,.12,age)*(1.-smoothstep(.55,1.,age/life))*smoothstep(0.,.15,mod(float(gl_InstanceID)-ring.x-1.+ring.y,ring.y)/ring.y);if(on<=0.)return;
   float vz=-(viewMatrix*vec4(from.x,hgt(from.xy),from.y,1.)).z;if(vz<-2.||vz>150.)return;vz=max(vz,.6);on*=smoothstep(150.,90.,vz);
   way=from.zw;vec2 side=vec2(way.y,-way.x);
   // It is laid on from where it comes down to its far end, and is never thinner than a dot or two.
   float wide=max(size.y,1.6*vz/foc);w=from.xy+way*size.x*(position.x-.5)*smoothstep(-.1,.16,age)+side*wide*.5*position.y;on*=mix(.55,1.,size.y/wide);
   vec4 g=ground(w,0.);lit=g.z*smoothstep(.1,.46,dot(vec3(g.x,sqrt(max(.02,1.-dot(g.xy,g.xy))),g.y),sun));u=position.xy;tone=more.x;seed=more.y;flat_=smoothstep(70.,20.,vz);
   gl_Position=place(vec3(w.x,hgt(w)+.02,w.y),vec2(0.),.05+.004*vz);}`,
  FRAGMENT = `${COMMON}uniform sampler2D brush;varying vec2 u,w,way;varying float lit,on,tone,seed,flat_;
  void main(){vec2 at=vec2(u.x,u.y*.5+.5);vec4 b=texture2D(brush,at);
   // Bristles run along it, and it comes apart where the brush was lifted.
   float hair=vn(vec2(u.y*5.+seed*91.,u.x*1.6+seed*37.)),thin=smoothstep(.25,1.,u.x),body=1.-u.y*u.y*(1.+1.6*thin+2.*smoothstep(.3,0.,u.x+.2*(hair-.5)));
   float a=smoothstep(.1,.34,b.a*(.7+.6*b.r)*smoothstep(0.,.45,body)-thin*(1.-hair)*.75)*on;if(a<.02)discard;
   // The whole of it has one colour, as every stroke of the snow has. Only the bristles and the side towards the sun change it a little.
   float to=dot(normalize(vec2(way.y,-way.x)),normalize(sun.xz)),edge=to*u.y*.16+(hair-.5)*.42;
   float light=clamp(tone+edge*flat_,0.,1.)*mix(.3,1.,lit);vec3 c=mix(mix(c_deep,c_shade,.62+.38*smoothstep(0.,.35,light)),c_lit*1.03,smoothstep(.16,.62,light));c=mix(c,c_warm,.12*lit*step(.6,seed));
   gl_FragColor=vec4(fogc(c+(b.r-.5)*.05,vec3(w.x,cameraPosition.y,w.y)),a*.93);}`

// Everybody who throws snow has one of these, for what has to be known about them from one picture to the next.
export const thrower = () => ({ due: 0, far: 0, heading: null, bend: 0, high: 0, bow: 0, side: 1, seen: -1, x: 0, z: 0 })

// `asked` is what the panel says: which `look`, and the `size` that how far it flies is multiplied with. `less` is below 1 where a phone has to draw it.
export function splash(scene, { asked, less = () => 1 }) {
  const g = new THREE.InstancedBufferGeometry(),
    now = { value: 0 },
    ring = { value: new THREE.Vector2(-1, MANY) },
    // In four pieces along the way, so that a long one follows the ground.
    at = [],
    ix = []
  for (let k = 0; k <= 4; k++) {
    at.push(k / 4, -1, 0, k / 4, 1, 0)
    if (k) ix.push(2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k - 2, 2 * k + 1, 2 * k)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(ix)
  const parts = ['from', 'size', 'more'].map((k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(k, a)
    return a
  })
  g.instanceCount = 0
  const o = new THREE.Mesh(g, mat(VERTEX, FRAGMENT, { u: { now, ring }, p: { transparent: true, depthWrite: false } }))
  o.frustumCulled = false
  o.renderOrder = 22.5 // after the tracks
  scene.add(o)
  let i = -1
  const put = (...rows) => {
    i = ring.value.x = (i + 1) % MANY
    rows.forEach((r, n) => {
      parts[n].setXYZW(i, ...r)
      parts[n].addUpdateRange(i * 4, 4)
      parts[n].needsUpdate = true
    })
    g.instanceCount = max(g.instanceCount, i + 1)
  }
  // What `n` strokes look like that come off a ski at x and z. `hand` is the side, as a vector, and `v` how the skier moves.
  function land(n, x, z, hand, v, high, born, life) {
    const wide = reach(high) * asked.size,
      late = lasts(high)
    for (let k = 0; k < n; k++) {
      const t = random() ** 1.5, // most of it lies close by
        fly = 0.12 + wide * t,
        // It leaves sideways and keeps some of the way that the skier goes, the more of it the further it flies.
        on = 0.1 + 0.16 * random(),
        dx = hand[0] * fly + v.x * late * on * (0.4 + t),
        dz = hand[1] * fly + v.z * late * on * (0.4 + t),
        l = Math.hypot(dx, dz) || 1,
        turn = (random() - 0.5) * 0.45,
        ux = dx / l + (turn * dz) / l,
        uz = dz / l - (turn * dx) / l,
        u = Math.hypot(ux, uz),
        big = (0.7 + 0.6 * random()) * (1 - 0.35 * t)
      put(
        [x + dx, z + dz, ux / u, uz / u],
        [(0.5 + 0.65 * min(1.2, high ** 0.5)) * big, (0.15 + 0.17 * min(1.2, high ** 0.5)) * big, born + late * (0.35 + 0.65 * t), life * (0.75 + 0.5 * random())],
        [random() < 0.36 ? 0.24 + 0.16 * random() : 0.5 + 0.4 * random(), random(), 0, 0],
      )
    }
  }
  return {
    get on() {
      return asked.look !== 'powder'
    },
    // What somebody's skis do to the snow in `dt` seconds. `who` is their thrower. The other names are those of trails() in main.js.
    skis(who, dt, { x, z, v, slide = 0, both = false, way = 1, snow, life = 40, share = 1 }) {
      if (!this.on || dt <= 0) return
      const t = now.value,
        speed = Math.hypot(v.x, v.z),
        to = atan2(v.x, v.z)
      // Somebody who has been in the air, or was put somewhere else, begins afresh.
      if (who.heading === null || t - who.seen > 0.25 || Math.hypot(x - who.x, z - who.z) > 4) Object.assign(who, { heading: to, bend: 0, high: 0, due: 0 })
      const by = atan2(sin(to - who.heading), Math.cos(to - who.heading)) / dt
      Object.assign(who, { heading: to, seen: t, x, z })
      who.bend += (clamp(by, -4, 4) - who.bend) * (1 - exp(-dt * 10))
      if (speed < 1) return
      const e = energy({ speed, bend: who.bend, slide, snow }),
        // It goes to the outside of the turn, in a skid to where the skis slide, and in a snowplough to both sides.
        aim = both ? who.side : abs(slide) > 1.5 ? way : -sign(who.bend) || who.side
      if (aim !== who.side && e.out > 0.03) Object.assign(who, { side: aim, high: 0 })
      who.high += ((aim === who.side ? e.out : 0) - who.high) * (1 - exp(-dt * 10))
      who.bow = e.bow
      const right = [v.z / speed, -v.x / speed],
        off = 0.2 + 0.28 * (snow.deep || 0) // beside the trench, and not in it
      for (const side of [who.side, -who.side]) {
        const high = max(side === who.side || both ? who.high : 0, who.bow * 0.6)
        if (high < 0.025) continue
        // So many for each metre of the way.
        const many = speed * dt * (6 + 46 * min(1, high ** 0.5)) * share * (less() < 1 ? 0.55 : 1),
          n = Math.floor(many + random())
        for (let k = 0; k < n; k++) {
          const back = random() * dt
          land(1, x - v.x * back + right[0] * side * off, z - v.z * back + right[1] * side * off, [right[0] * side, right[1] * side], v, high, t + dt - back, life)
        }
      }
    },
    // A ring of it, where somebody comes down with `hard` metres a second.
    down(x, z, v, hard, soft) {
      if (!this.on) return
      const high = min(1, 0.02 * hard * hard * soft)
      if (high < 0.03) return
      for (let k = 0; k < 20 + 60 * high; k++) {
        const a = random() * 7
        land(1, x, z, [sin(a), Math.cos(a)], v, high, now.value, 40)
      }
    },
    step(dt) {
      now.value += dt
      o.visible = this.on && g.instanceCount > 0
    },
    wipe() {
      i = ring.value.x = -1
      g.instanceCount = 0
    },
  }
}
