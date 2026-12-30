// Where the snow lands that skis have thrown. Each bit of it is a stroke of the brush that lies on the ground and points the way that it flew,
// so the strokes beside a track fan out from every turn. The harder the turn, the more of them there are and the further they reach, see
// bank.js. What is in the air is painted by `dabs` in paint.js.
import * as THREE from 'three'
import { energy, lasts, loose, reach } from './bank.js'
import { COMMON, mat } from './paint.js'

const { atan2, cos, exp, max, min, PI, random, sign, sin } = Math,
  LASTS = 18, // seconds for which there ought to be room, however many people are about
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

// Everybody who throws snow has one of these, for what has to be known about them from one spot of their way to the next.
export const thrower = () => ({ heading: null, bend: 0, high: 0, side: 1, when: 0, x: 0, z: 0 })

// There is room for `most` strokes. `order` is when they are drawn, which is after the tracks of the same people.
export function thrown(scene, most, order) {
  const g = new THREE.InstancedBufferGeometry(),
    now = { value: 0 },
    ring = { value: new THREE.Vector2(-1, most) },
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
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(k, a)
    return a
  })
  g.instanceCount = 0
  const o = new THREE.Mesh(g, mat(VERTEX, FRAGMENT, { u: { now, ring }, p: { transparent: true, depthWrite: false } }))
  o.frustumCulled = false
  o.renderOrder = order
  scene.add(o)
  let i = -1,
    till = 0, // when the last one is gone
    since = 0,
    made = 0,
    room = 1 // how many of them there may be, as a part of what there would be
  const put = (...rows) => {
    i = ring.value.x = (i + 1) % most
    rows.forEach((r, n) => {
      parts[n].setXYZW(i, ...r)
      parts[n].addUpdateRange(i * 4, 4)
      parts[n].needsUpdate = true
    })
    g.instanceCount = max(g.instanceCount, i + 1)
    made++
  }
  // One stroke of what comes off a ski at x and z. `hand` is the side, as a vector, and `v` how the skier moves.
  function land(x, z, hand, v, high, born, life) {
    const late = lasts(high),
      t = random() ** 1.5, // most of it lies close by
      fly = 0.12 + reach(high) * t,
      // It leaves sideways and keeps some of the way that the skier goes, the more of it the further it flies.
      on = (0.1 + 0.16 * random()) * (0.4 + t) * late,
      dx = hand[0] * fly + v.x * on,
      dz = hand[1] * fly + v.z * on,
      way = atan2(dx, dz) + (random() - 0.5) * 0.45,
      big = (0.7 + 0.6 * random()) * (1 - 0.35 * t),
      much = min(0.7, high ** 0.5),
      lives = life * (0.75 + 0.5 * random())
    put(
      [x + dx, z + dz, sin(way), cos(way)],
      [(0.5 + 0.65 * much) * big, (0.15 + 0.17 * much) * big, born + late * (0.35 + 0.65 * t), lives],
      [random() < 0.36 ? 0.24 + 0.16 * random() : 0.5 + 0.4 * random(), random(), 0, 0],
    )
    till = max(till, born + late + lives)
  }
  return {
    now,
    count: () => g.instanceCount,
    // What somebody's skis have done to the snow on the way to a spot where they are at the time `when`. `who` is their thrower. `slide` is how
    // fast the skis slide sideways, or `turned` is that as a part of the speed, and `way` to which side if that is known. `both` is for a
    // snowplough, `share` how much of it to paint, and `gain` is for the crowd, whose turns are so gentle that nobody would see what they throw.
    skis(who, when, { x, z, slide = 0, turned = 0, both = false, way = 0, snow, life = 40, share = 1, gain = 1 }) {
      const dt = when - who.when,
        gone = Math.hypot(x - who.x, z - who.z)
      if (dt <= 0) return
      const v = { x: (x - who.x) / dt, z: (z - who.z) / dt },
        speed = gone / dt,
        to = atan2(v.x, v.z)
      Object.assign(who, { when, x, z })
      // Somebody who has been in the air, or was put somewhere else, begins afresh.
      if (dt > 0.9 || gone > 8 || speed > 60) return void (who.heading = null)
      if (speed < 1) return
      if (who.heading === null) return void Object.assign(who, { heading: to, bend: 0, high: 0 })
      slide = max(slide, turned * speed)
      const by = atan2(sin(to - who.heading), cos(to - who.heading)) / dt,
        soon = 1 - exp(-dt * 10)
      who.heading = to
      who.bend += (clamp(by, -4, 4) - who.bend) * soon
      const { bow, ...e } = energy({ speed, bend: who.bend, slide, snow }),
        out = e.out * gain,
        // It goes to the outside of the turn, in a skid to where the skis slide, and in a snowplough to both sides.
        aim = both ? who.side : (slide > 1.5 && way) || -sign(who.bend) || who.side
      if (aim !== who.side && out > 0.03) Object.assign(who, { side: aim, high: 0 })
      who.high += ((aim === who.side ? out : 0) - who.high) * soon
      const right = [v.z / speed, -v.x / speed],
        off = 0.2 + 0.28 * (snow.deep || 0) // beside the trench, and not in it
      for (const side of [who.side, -who.side]) {
        const high = max(side === who.side || both ? who.high : 0, bow * 0.6)
        if (high < 0.025) continue
        // So many for each metre of the way.
        const n = Math.floor(gone * (6 + 46 * min(1, high ** 0.5)) * share * room + random())
        for (let k = 0; k < n; k++) {
          const back = random() * dt
          land(x - v.x * back + right[0] * side * off, z - v.z * back + right[1] * side * off, [right[0] * side, right[1] * side], v, high, when - back, life)
        }
      }
    },
    // A ring of it, where somebody comes down with `hard` metres a second.
    down(x, z, v, hard, snow) {
      const high = min(1, 0.02 * hard * hard * loose(snow))
      if (high < 0.03) return
      for (let k = 0; k < (20 + 60 * high) * room; k++) {
        const a = random() * 2 * PI
        land(x, z, [sin(a), cos(a)], v, high, now.value, 40)
      }
    },
    // `at` is the time by which the tracks fade as well.
    step(at) {
      const dt = at - now.value
      now.value = at
      o.visible = till > at
      if ((since += dt) < 1) return
      // Where many people ski there would soon be too many of them, so everybody leaves fewer.
      room = clamp((room * most) / LASTS / max(1, made / since), max(0.05, room * 0.6), min(1, room * 1.25))
      since = made = 0
    },
    // Takes away all of them that lie at a place for which `gone(x, z)` is true.
    wipe(gone) {
      const [from, size] = parts
      for (let k = 0; k < g.instanceCount; k++) {
        if (!size.array[k * 4 + 3] || !gone(from.array[k * 4], from.array[k * 4 + 1])) continue
        size.array[k * 4 + 3] = 0
        size.addUpdateRange(k * 4, 4)
        size.needsUpdate = true
      }
    },
  }
}
