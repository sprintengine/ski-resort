// Those of the others who have just been knocked over close by. Where they slide to and when they get up follows from the clock, see `knock` in
// crowd.js, so that friends see the same. This is only how it looks on the way there: a body that tumbles by itself, is drawn to that
// place, and is blended into the way that everybody gets up. Whoever has no such timetable, because they stand in a queue, at a table or beside a
// signpost, falls here as well with `fells`: they lie where they came to lie, get up, and walk back to where they were.
import * as THREE from 'three'
import { fallen } from './crowd.js'
import { ragdoll, stand } from './skier.js'
import { joints, tumbled } from './riders.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const POINTS = ['hip', 'chest', 'head'],
  PAIRS = ['knee', 'foot', 'elbow', 'hand', 'tip', 'shoulder', 'hipSide', 'skiAt'],
  WAYS = ['skiDir', 'skiUp'] // these only point somewhere
export const MOST = 8 // at once. The next one falls as those far away do
const STEP = 1 / 120,
  WALKS = 1.7, // metres a second that they walk back with
  FURTHEST = 5 // metres that they slide

// Moves `at`, which is the place of somebody as { x, z, yaw }, to where a fall has left them, and turns them to it while they walk back. The answer
// is whether they do.
export function strays(o, at) {
  const f = o.fall
  if (!f) return false
  at.x += f.x
  at.z += f.z
  if (!f.up || Math.hypot(f.x0, f.z0) < 0.2) return false
  const t = (f.age - f.long) / f.back,
    way = Math.atan2(-f.x0, -f.z0) - at.yaw
  at.yaw += Math.atan2(Math.sin(way), Math.cos(way)) * smooth(0, 0.2, t) * (1 - smooth(0.8, 1, t))
  return true
}

// `kinds` are the names of what people ride.
export function dolls(world, kinds) {
  const all = new Set(),
    falls = new Set(),
    // Those who stand at a table would be pushed out of the place that is kept free for them.
    open = Object.assign(Object.create(world), { wall: () => null })
  const api = {
    all,
    falls,
    // `o` is one of the crowd, who has just been knocked over with a push of `v`, and `close` is how fast the two came together.
    add(o, v, close, ground = world) {
      if (all.size >= MOST || o.x === undefined) return
      const body = new THREE.Object3D(),
        kind = kinds[o.kind],
        yaw = o.p.yaw,
        way = yaw - o.p.skid
      body.kind = kind
      body.J = o.body?.J || joints({ goofy: o.goofy, crouch: o.p.crouch, carry: o.how === 'haul' ? (o.carry ?? 1) : 0 }, kind)
      body.show = (J) => (body.J = J)
      stand(body, V(o.x, o.y, o.z), V(...o.n), yaw, -o.p.pull * 0.4)
      const speed = V(Math.sin(way) * o.p.speed + v.x, Math.min(2.2, 0.1 * close) - 0.4, Math.cos(way) * o.p.speed + v.z)
      o.doll = { body, rag: ragdoll(body, speed, ground, false, 0, clamp((close - 6) / 14, 0, 1)), left: 0, ends: 0 }
      all.add(o)
    },
    // Knocks over somebody who only stands or walks there, with a push of `v`. It answers false when they are down already. Until they are back,
    // `fall` has how far from their place they are, as x and z. Whoever has a way of their own goes on from there, so for them that is the end of it.
    fells(o, v, close, stays = false) {
      if (o.fall || o.p?.down) return false
      o.p ??= { skid: 0, speed: 0, pull: 0, crouch: 0.07, still: 0 }
      Object.assign(o.p, { yaw: o.yaw ?? o.p.yaw, x: o.x, z: o.z, down: 0.01 })
      o.yaw ??= o.p.yaw
      o.n ??= [0, 1, 0]
      o.side ??= 1
      o.kind ??= 0
      o.shaken = 0
      o.fall = { age: 0, long: 4.4 + 1.4 * Math.random(), x: 0, z: 0, slides: 0.5, v, stays, up: false }
      falls.add(o)
      api.add(o, v, close, open)
      return true
    },
    step(dt) {
      for (const o of falls) {
        const f = o.fall
        f.age += dt
        o.p.down = f.age < f.long ? Math.max(0.01, fallen(f.age, f.long)) : 0
        if (!f.up && o.doll && o.p.down <= 1) {
          // Their place is wherever the body has slid to.
          const [x, z] = [o.doll.rag.hip.x - o.x + f.x, o.doll.rag.hip.z - o.z + f.z],
            k = Math.min(1, FURTHEST / (Math.hypot(x, z) || 1))
          Object.assign(f, { x: x * k, z: z * k, slides: 0 })
        } else if (!o.doll && f.slides > 0) {
          f.slides -= dt
          f.x += f.v.x * dt * 0.5
          f.z += f.v.z * dt * 0.5
        }
        if (f.age < f.long) continue
        if (!f.up) Object.assign(f, { up: true, x0: f.x, z0: f.z, back: Math.max(0.6, Math.hypot(f.x, f.z) / WALKS) })
        const k = f.stays ? 0 : clamp(1 - (f.age - f.long) / f.back, 0, 1)
        f.x = f.x0 * k
        f.z = f.z0 * k
        if (k > 0) continue
        o.fall = null
        falls.delete(o)
      }
      for (const o of all) {
        const { rag } = o.doll
        // They are up again, or nobody has them in sight any more.
        if (o.out === false || !(o.there ?? 1) || (!o.p.down && rag.age > 0.3) || o.p.down > 1.6 || rag.age > 9) {
          o.doll = null
          all.delete(o)
          continue
        }
        o.doll.left = Math.min(o.doll.left + dt, 0.05)
        for (; o.doll.left >= STEP; o.doll.left -= STEP) rag.step(STEP)
        // At first it flies as it likes, and then it comes to lie where they will get up.
        const k = 1 - Math.exp(-(rag.age < 0.25 ? 1 : 3.5) * dt)
        if (!o.fall) rag.shift((o.p.x - rag.hip.x) * k, (o.p.z - rag.hip.z) * k)
      }
    },
    // Somebody who has a `body` of their own, as skier.js makes it, and faces `yaw`. The answer is whether they lie there or walk back, and then they
    // have been drawn.
    draws(o, body, yaw) {
      const { fall } = o
      if (fall?.up && Math.hypot(fall.x, fall.z) > 0.1) {
        stand(body, V(o.x, o.y, o.z), V(0, 1, 0), yaw)
        body.show(joints({ walk: 1, pole: 0.8, stride: -Math.hypot(fall.x, fall.z) / 1.6 }, 'sledge'))
        return true
      }
      if (!o.doll && !o.p?.down) return false
      if (o.doll) {
        body.position.set(o.x, o.y, o.z)
        body.quaternion.identity()
        body.show(api.pose(o))
      } else {
        stand(body, V(o.x, o.y, o.z), V(...o.n), yaw)
        body.show(tumbled(o.p.down, o.side))
      }
      return true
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
  return api
}
