// The people in red who look after the lifts. One stands beside every place where somebody gets on, watches who comes, and waves them on
// when it is their turn.
import * as THREE from 'three'
import { skier } from './skier.js'
const { abs, atan2, exp, hypot, max, min, sin } = Math
const SEEN = 150, // metres
  FINE = 30, // nearer than this they have the fine shape
  MANY = 3 // how many there are at once
const RED = 'd8202c',
  DEEP = 'b3182a',
  DARK = '24222e'
// In the order of the shop: coat, trousers, helmet, goggles, bag, gear, boots and gloves. Half of them wear a woolly hat.
const dressed = (n) => ({ kind: 0, goofy: false, bag: false, colours: [RED, DEEP, n % 2 ? 'fff0d8' : RED, DARK, RED, 'fff0d8', DARK, DARK], skin: (n * 7) % 4, hat: n % 2 === 1 })
const ease = (rate, dt) => 1 - exp(-rate * dt),
  round = (a) => atan2(sin(a), Math.cos(a)),
  UP = new THREE.Vector3(0, 1, 0)
// Where one stands at a lift whose people get on at `seat` and come from `line`: out of the way of the chairs, on the side of the snow. `put` is
// the frame that looks up the rope.
export const POST = { chair: [5.15, 3.5], drag: [5.15, 3.5], gondola: [6.3, 3.9] }

// `posts` are the places, as { x, z, yaw, y }, where `y` gives how high the floor is there and `calls()` whether somebody is on their way to the
// seat now.
export function lifties(scene, world, posts) {
  const bodies = [],
    all = posts.map((p, i) => ({ ...p, i, time: i * 3.7, wave: 0, gaze: 0, turn: p.yaw, body: null }))
  return {
    all,
    step(eye, you, dt) {
      const near = all.map((o) => ({ o, d: hypot(o.x - eye.x, o.z - eye.z) })).filter(({ o, d }) => d < SEEN && (world.sure?.(o.x, o.z) ?? true))
      near.sort((a, b) => a.d - b.d).length = min(near.length, MANY)
      for (const o of all) if (o.body && !near.some((n) => n.o === o)) [o.body.visible, o.body.free, o.body] = [false, true, null]
      for (const { o, d } of near) {
        if (!o.body) {
          o.body = bodies.find((b) => b.free)
          if (!o.body) {
            bodies.push((o.body = skier(dressed(o.i), true)))
            scene.add(o.body)
          } else o.body.wear(dressed(o.i))
          o.body.free = false
          o.body.visible = true
        }
        const { body } = o,
          away = hypot(you.x - o.x, you.z - o.z),
          to = round(atan2(you.x - o.x, you.z - o.z) - o.yaw)
        o.time += dt
        o.wave += ((o.calls?.() ? 1 : 0) - o.wave) * ease(4, dt)
        // They look at you when you are close, and otherwise from one end of the queue to the other.
        const looks = away < 14 && abs(to) < 1.9 ? to : 0.35 * sin(o.time * 0.31) + 0.2 * sin(o.time * 0.83)
        o.turn += round(o.yaw + max(-0.5, min(0.5, looks * 0.5)) - o.turn) * ease(2.5, dt)
        o.gaze += (max(-1, min(1, round(o.yaw + looks - o.turn))) - o.gaze) * ease(5, dt)
        body.position.set(o.x, o.y ? o.y() : world.height(o.x, o.z), o.z)
        body.quaternion.setFromAxisAngle(UP, o.turn)
        body.fine(d < FINE)
        if (d < 90 || !o.posed) body.pose({ stance: 'ushers', time: o.time, wave: o.wave, gaze: o.gaze })
        o.posed = d >= 90
      }
    },
  }
}
// The way to face for somebody who looks from one place to another.
export const facing = ([x, z], [u, v]) => atan2(u - x, v - z)
