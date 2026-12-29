// Draws the ropes that people go down on, see abseil.js: a stake in the snow, the rope from there over the edge to whoever hangs on it, and what is
// left of it below them.
import * as THREE from 'three'
import { COMMON, mat } from './paint.js'
import { beam, brushed, model, pillow, place } from './shapes.js'
const { cos, hypot, sin } = Math
const MANY = 6, // ropes at the same time
  OVER = 24, // pieces from the stake to them
  BELOW = 10, // and below them
  TAIL = 1.1, // metres that each of those is long
  HIGH = 0.42, // metres from the snow to the knot
  SEEN = 400 // metres

// The way of a tight rope over the ground, from `a` to `b`, as [x, y, z]: straight wherever it can be, and never under the ground.
export function tight(height, a, b, n = OVER) {
  const pts = [a]
  for (let i = 1; i < n; i++) {
    const [x, z] = [a[0] + ((b[0] - a[0]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n]
    pts.push([x, height(x, z) + 0.05, z])
  }
  pts.push(b)
  const out = []
  pts.forEach((p, i) => {
    // Whatever lies under the line between its neighbours does not hold the rope up.
    while (out.length > 1) {
      const [u, v] = out.slice(-2),
        t = (v.i - u.i) / (i - u.i)
      if (v.p[1] >= u.p[1] + (p[1] - u.p[1]) * t) break
      out.pop()
    }
    out.push({ p, i })
  })
  return out.map((o) => o.p)
}

const stake = () =>
  model(
    [
      brushed(beam([0, -0.5, 0], [0, 0.55, 0], 0.07, 0.07, 'd9dbe8'), 0.3, 0.05, 2),
      brushed(beam([0, HIGH - 0.05, 0], [0, HIGH + 0.06, 0], 0.13, 0.13, 'ff5a2e'), 0.12, 0.05, 3),
      pillow(0.46, 0.14, 0.46, 'fdf4e8', 0.6).translate(0, 0.02, 0),
    ],
    0.25,
    0.05,
    2,
  )

export function ropework(scene, world) {
  const g = new THREE.InstancedBufferGeometry(),
    ends = ['from', 'to'].map((name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * (OVER + BELOW) * 4), 4).setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    })
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = 0
  const strings = new THREE.Mesh(
    g,
    mat(
      // The fourth number is how many metres of the rope there are up to there.
      `attribute vec4 from,to;varying vec3 q,at;varying float lit;void main(){vec3 d=normalize(to.xyz-from.xyz+vec3(0.,1e-4,0.));vec4 p=mix(from,to,position.x);at=p.xyz;float vz=max(.5,-(viewMatrix*vec4(at,1.)).z);
 vec4 gd=ground(at.xz,0.);lit=.72+.4*gd.z;q=vec3(position.y,p.w,vz);vec2 e=normalize(along(at,d)+vec2(1e-4,0.));gl_Position=place(at,vec2(-e.y,e.x)*position.y*max(.021*foc/vz,1.),.03+.002*vz);}`,
      COMMON +
        `varying vec3 q,at;varying float lit;void main(){float twist=.5+.5*sin((q.y*9.+q.x*1.3)*2.),near=smoothstep(22.,5.,q.z);vec3 c=mix(vec3(.93,.25,.1),vec3(1.,.62,.16),mix(.3,twist,near))*lit*(1.05-.3*abs(q.x)*near);gl_FragColor=vec4(fogc(c,at),smoothstep(${SEEN}.,${SEEN * 0.7}.,q.z));}`,
      { p: { transparent: true } },
    ),
  )
  strings.frustumCulled = false
  strings.renderOrder = 25
  scene.add(strings)
  const stakes = []
  let shape = null
  return {
    // `all` are the ropes that are in use now, each as { stake: [x, z], tied, below, yaw }: where it is tied to whoever is on it, how many metres of it
    // are left, and which way it goes down from there.
    draw(all) {
      let n = 0
      const line = (pts) => {
        let far = 0
        for (let i = 1; i < pts.length; i++) {
          const [a, b] = [pts[i - 1], pts[i]]
          ends[0].setXYZW(n, ...a, far)
          far += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
          ends[1].setXYZW(n++, ...b, far)
        }
      }
      const { height } = world
      all.slice(0, MANY).forEach(({ stake: [x, z], tied, below, yaw }, i) => {
        const y = height(x, z)
        line(tight(height, [x, y + HIGH, z], tied))
        // What is left hangs down from their hip until it lies on the rock.
        const left = [tied]
        for (let k = 1; k <= BELOW && k * TAIL < below; k++) {
          const [a, b, c] = left.at(-1),
            [u, w] = [a + 0.25 * sin(yaw), c + 0.25 * cos(yaw)],
            ground = height(u, w) + 0.05
          // Straight down while there is air under it, and then along the ground.
          if (height(a, c) + 0.1 < b - TAIL) left.push([a, b - TAIL, c])
          else {
            const l = hypot(0.25, ground - b) || 1,
              s = TAIL / l,
              [e, f] = [a + 0.25 * s * sin(yaw), c + 0.25 * s * cos(yaw)]
            left.push([e, height(e, f) + 0.05, f])
          }
        }
        line(left)
        if (!stakes[i]) scene.add((stakes[i] = place((shape ??= stake()), 60)))
        stakes[i].position.set(x, y, z)
      })
      stakes.forEach((o, i) => (o.visible = i < all.length))
      if (!n && !g.instanceCount) return
      g.instanceCount = n
      for (const a of ends) a.needsUpdate = true
    },
  }
}
