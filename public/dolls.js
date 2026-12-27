// Those of the others who have just been knocked over close by. Where they slide to and when they get up follows from the clock, see `knock` in
// crowd.js, so that friends see the same. This is only how it looks on the way there: a body that tumbles by itself, is drawn to that
// place, and is blended into the way that everybody gets up.
import * as THREE from 'three'
import { ragdoll, stand } from './skier.js'
import { joints, tumbled } from './riders.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const POINTS = ['hip', 'chest', 'head'],
  PAIRS = ['knee', 'foot', 'elbow', 'hand', 'tip', 'shoulder', 'hipSide', 'skiAt'],
  WAYS = ['skiDir', 'skiUp'] // these only point somewhere
export const MOST = 4 // at once. The next one falls as those far away do
const STEP = 1 / 120

// `kinds` are the names of what people ride.
export function dolls(world, kinds) {
  const all = new Set()
  return {
    all,
    // `o` is one of the crowd, who has just been knocked over with a push of `v`, and `close` is how fast the two came together.
    add(o, v, close) {
      if (all.size >= MOST || o.x === undefined) return
      const body = new THREE.Object3D(),
        kind = kinds[o.kind],
        yaw = o.p.yaw,
        way = yaw - o.p.skid
      body.kind = kind
      body.J = joints({ goofy: o.goofy, crouch: o.p.crouch }, kind)
      body.show = (J) => (body.J = J)
      stand(body, V(o.x, o.y, o.z), V(...o.n), yaw, -o.p.pull * 0.4)
      const speed = V(Math.sin(way) * o.p.speed + v.x, Math.min(2.2, 0.1 * close) - 0.4, Math.cos(way) * o.p.speed + v.z)
      o.doll = { body, rag: ragdoll(body, speed, world, false, 0, clamp((close - 6) / 14, 0, 1)), left: 0, ends: 0 }
      all.add(o)
    },
    step(dt) {
      for (const o of all) {
        const { rag } = o.doll
        // They are up again, or nobody has them in sight any more.
        if (o.out === false || !o.there || (!o.p.down && rag.age > 0.3) || o.p.down > 1.6 || rag.age > 9) {
          o.doll = null
          all.delete(o)
          continue
        }
        o.doll.left = Math.min(o.doll.left + dt, 0.05)
        for (; o.doll.left >= STEP; o.doll.left -= STEP) rag.step(STEP)
        // At first it flies as it likes, and then it comes to lie where they will get up.
        const k = 1 - Math.exp(-(rag.age < 0.25 ? 1 : 3.5) * dt)
        rag.shift((o.p.x - rag.hip.x) * k, (o.p.z - rag.hip.z) * k)
      }
    },
    // The joints of one of them, measured from the place that they are at and not turned.
    pose(o) {
      const { rag, body, left } = o.doll,
        at = V(o.x, o.y, o.z)
      rag.draw(left / STEP)
      const { J } = body
      for (const k of POINTS) J[k].sub(at)
      for (const k of PAIRS) J[k].forEach((p, i) => (i && p === J[k][0] ? 0 : p.sub(at)))
      const k = smooth(0, 0.6, o.p.down - 1)
      if (!k) return J
      const to = tumbled(o.p.down, o.side, body.kind),
        turn = new THREE.Object3D()
      stand(turn, V(), V(...o.n), o.yaw)
      const there = (p) => p.clone().applyQuaternion(turn.quaternion)
      for (const n of POINTS) J[n].lerp(there(to[n]), k)
      for (const n of PAIRS) J[n] = J[n].map((p, i) => p.clone().lerp(there(to[n][i]), k))
      for (const n of WAYS) J[n] = J[n].map((p, i) => p.clone().lerp(there(to[n][i]), k).normalize())
      J.face = J.face.clone().lerp(there(V(Math.sin(to.twist), 0, Math.cos(to.twist))), k).normalize()
      if (k > 0.5) J.toe = to.toe?.map(there)
      return J
    },
  }
}
