// Snow that the skis push up as a wall of brush strokes. It is only on the test slope for now, see README.md. Every bit of the way raises a
// column of strokes, which stands on the snow beside the ski, folds outwards and sinks back in. The columns are so close that their strokes
// cover each other, so there is no air in it. How high it gets is what the skier puts into the snow, see bank.js.
import * as THREE from 'three'
import { energy, lasts, loose } from './bank.js'
import { mat } from './paint.js'

const MANY = 9000,
  { abs, atan2, exp, max, min, PI, random, sign, sin } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x))

// `path` is a column from the snow, where k is 0, to its top. Each stroke goes along a part of it.
const VERTEX = `attribute vec4 from,way,info,more;uniform float now;varying vec2 u;varying vec3 c;varying float dry;
  vec3 path(float k,float age,float H,float up){float o=(.12+.42*k*k)*H*(1.-exp(-6.*age))+.25*H*k*age;return vec3(way.x,0.,way.y)*o+vec3(way.z,0.,way.w)*.07*age*k+vec3(0.,H*up*(1.22*k-.3*k*k),0.);}
  void main(){gl_Position=vec4(2.,2.,2.,1.);u=vec2(0.);c=vec3(0.);dry=0.;float age=now-info.x,L=info.y;if(age<0.||age>=L)return;float f=age/L,k=info.z,H=from.w;
   float up=smoothstep(0.,.2,f+.03)*(1.-smoothstep(.38,1.,f)),d=more.x;vec3 p=from.xyz,a=p+path(k-d,age,H,up),b=p+path(k+d,age,H,up);
   a.y=max(a.y,hgt(a.xz)-.05);b.y=max(b.y,hgt(b.xz)-.02);
   vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.);if(A.z>-2.||B.z>-2.)return;vec4 cA=projectionMatrix*A,cB=projectionMatrix*B;vec2 e=(cB.xy/cB.w-cA.xy/cA.w)*res*.5;float n=length(e);vec2 t=n>.5?e/n:vec2(1.,0.),s=vec2(-t.y,t.x);
   float w=more.y*foc/-A.z*(1.-.35*f)*smoothstep(2.,4.5,-A.z);vec4 q=mix(cA,cB,position.x);vec2 o=s*position.y*w*.5+t*(position.x-.5)*.7*w;q.xy+=o/res*2.*q.w;gl_Position=q;
   u=position.xy;float lit=ground(p.xz,1.).z,tone=info.w,x=.7*k-.55*smoothstep(.8,1.,k)*step(.45,tone)+.95*(tone-.5)+.08;vec3 cool=mix(c_deep,c_shade,smoothstep(-.25,.22,x));c=mix(cool,mix(cool,c_lit,smoothstep(.3,.5,x)),.25+.75*lit);dry=smoothstep(.55,1.,f)*.4+.12*step(.8,k);}`,
  FRAGMENT = `uniform sampler2D brush;varying vec2 u;varying vec3 c;varying float dry;void main(){vec4 b=texture2D(brush,vec2(u.x,u.y*.5+.5));float a=smoothstep(.14+dry,.34+dry,b.a*(.86+.3*b.r));if(a<.25)discard;gl_FragColor=vec4(c+(b.r-.5)*.17,a);}`

// `asked` is what the panel says: which `look`, and the `size` that all of it is multiplied with. `less` is below 1 where a phone has to draw it.
export function splash(scene, { world, asked, less = () => 1 }) {
  const g = new THREE.InstancedBufferGeometry(),
    now = { value: 0 }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const parts = ['from', 'way', 'info', 'more'].map((k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(k, a)
    return a
  })
  g.instanceCount = 0
  const o = new THREE.Mesh(g, mat(VERTEX, FRAGMENT, { u: { now }, p: { transparent: true, depthWrite: true } }))
  o.frustumCulled = false
  o.renderOrder = 39
  scene.add(o)
  let i = -1,
    till = 0, // when the last stroke is gone
    due = 0, // metres since the last column
    far = 0,
    ahead = 0, // how far this frame has got beyond `now`
    heading = null,
    bend = 0, // radians a second
    was = [0, 0],
    seen = -1, // when the skis were last on the snow
    side = 1,
    high = 0,
    bow = 0
  const put = (...rows) => {
    i = (i + 1) % MANY
    rows.forEach((r, n) => {
      parts[n].setXYZW(i, ...r)
      parts[n].addUpdateRange(i * 4, 4)
      parts[n].needsUpdate = true
    })
    g.instanceCount = max(g.instanceCount, i + 1)
  }
  // One column that is `H` high, on the snow at x and z, which folds towards `out` and goes along with `v` a little.
  function column(x, z, H, out, v, born) {
    const y = world.height(x, z),
      rows = Math.round(clamp(3 + 3.5 * H, 3, 9) * (less() < 1 ? 0.7 : 1)),
      life = lasts(H)
    for (let r = 0; r < rows; r++) {
      const k = clamp((r + 0.15 + 0.8 * random()) / rows),
        any = () => (random() - 0.5) * 0.12
      put(
        [x + any(), y, z + any(), H * (0.86 + 0.28 * random())],
        [out[0], out[1], v.x, v.z],
        [born, life * (0.85 + 0.3 * random()), k, random()],
        [0.17 + 0.1 * random(), (0.16 + 0.45 * min(H, 1.2)) * (0.7 + 0.6 * random()) * (less() < 1 ? 1.3 : 1), 0, 0],
      )
    }
    till = max(till, born + life * 1.15)
  }
  return {
    get on() {
      return asked.look !== 'powder'
    },
    // How high the wall is at the skis now, in metres.
    get high() {
      return this.on && now.value - seen < 0.2 ? max(high, bow) : 0
    },
    // What the skis do to the snow in `dt` seconds. The names are those of trails() in main.js.
    skis(dt, { p, v, speed, front, right, slide, both, way, snow }) {
      const t = now.value + ahead + dt,
        to = atan2(v.x, v.z)
      // Somebody who has been in the air, or was put somewhere else, begins afresh.
      if (heading === null || t - seen > 0.2 || Math.hypot(p.x - was[0], p.z - was[1]) > 3) {
        heading = to
        bend = high = due = 0
      }
      was = [p.x, p.z]
      const by = atan2(sin(to - heading), Math.cos(to - heading)) / dt
      heading = to
      seen = t
      bend += (clamp(by, -4, 4) - bend) * (1 - exp(-dt * 10))
      const e = energy({ speed, bend, slide, snow }),
        // It goes to the outside of the turn, in a skid to where the skis slide, and in a snowplough to both sides.
        aim = both ? side : abs(slide) > 1.5 ? way : -sign(bend) || side
      if (aim !== side && e.out > 0.05) {
        side = aim
        high = 0
      }
      high += ((aim === side ? e.out * asked.size : 0) - high) * (1 - exp(-dt * 10))
      bow = e.bow * asked.size
      due += speed * dt
      far += speed * dt
      const gap = (0.085 + 0.045 * min(high, 1.5)) / (less() < 1 ? 0.6 : 1)
      for (; due > gap; due -= gap) {
        const back = (due - gap) / max(speed, 1),
          s = far - due + gap,
          swell = 0.74 + 0.16 * sin(s * 1.9) + 0.1 * sin(s * 4.7 + 1)
        for (const hand of [side, -side]) {
          const H = max(hand === side || both ? high : 0, bow) * swell
          if (H < 0.04) continue
          const x = p.x - v.x * back + right.x * hand * 0.3 - front.x * 0.35,
            z = p.z - v.z * back + right.z * hand * 0.3 - front.z * 0.35
          column(x, z, H, [right.x * hand, right.z * hand], v, t - back)
        }
      }
      ahead += dt
    },
    // A ring of it, where somebody comes down with `hard` metres a second.
    land(p, v, hard, snow) {
      const H = min(1.4, 0.022 * hard * hard * loose(snow)) * asked.size,
        n = Math.round(clamp(20 + 40 * H, 20, 70))
      if (H < 0.05) return
      for (let k = 0; k < n; k++) {
        const a = ((k + random()) / n) * 2 * PI,
          out = [sin(a), Math.cos(a)],
          r = 0.35 + 0.15 * random(),
          // Little goes back against the way they were going, so the ring stays open behind them.
          back = clamp(-(out[0] * v.x + out[1] * v.z) / Math.max(4, Math.hypot(v.x, v.z)), 0, 1)
        column(p.x + out[0] * r, p.z + out[1] * r, H * (0.75 + 0.35 * random()) * (1 - 0.75 * back), out, v, now.value + ahead + 0.03 * random())
      }
    },
    step(dt) {
      now.value += dt
      ahead = 0
      o.visible = this.on && till > now.value
    },
    wipe() {
      heading = null
      due = 0
      i = -1
      till = 0
      g.instanceCount = 0
    },
  }
}
