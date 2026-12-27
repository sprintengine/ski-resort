// Where people go once they are down: to a lift that begins near the end of their way. This looks for it, and says how somebody gets from where they
// stand to the end of its queue. It draws nothing. arrivals.js has everybody who is on their way there, and queue.js everybody who stands in it.
import { SKI, spot } from './queue.js'
import { hypot } from './sums.js'
import { curve, trail } from './ways.js'
const { atan2, max, min, sin, cos } = Math
const REACH = 200, // how far the end of a run may be from the queue
  NEARER = 0.35, // of the way that they meant to go is the least that anybody skis for
  STEPS = 6, // only every so many points of a way are looked at first
  RISES = 3, // metres that they may climb to it
  GATHER = 3 // seconds in which they are as fast as the queue
export const FURTHER = 2600, // metres that somebody skis on to get to a lift
  LEAST = 4 // seconds that they stand there before they go, at least
const clamp = (v, a, b) => max(a, min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  wrap = (a) => atan2(sin(a), cos(a))

// Where whoever comes to a lift joins its queue: the place, the way that they face there and how high it is. `q` has the two `lanes`.
export function mouthOf(q, height) {
  const [a, b] = q.lanes.map((l) => spot(l, l.far.at(-1)))
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: a.yaw, foot: height((a.x + b.x) / 2, (a.z + b.z) / 2) }
}
// Cuts a way down short where a lift can be reached from it, or leaves it as it is. `pts` is a list of [x, z, room] that may go on for `FURTHER`
// than the `far` metres that they meant to ski. `mouths` are the ends of the queues, as mouthOf has them, with the middle of the queue as `line`. The answer
// is { pts, to }, where `to` is the number of the lift, or nothing.
export function toLift(pts, mouths, far, { height, clear }) {
  const long = [0]
  for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const least = min(far, long.at(-1)) * NEARER
  let best = null
  mouths.forEach((m, to) => {
    const off = (i) => hypot(pts[i][0] - m.x, pts[i][1] - m.z)
    let i = -1,
      d = REACH
    for (let k = 0; k < pts.length; k += STEPS) if (off(k) < d) [i, d] = [k, off(k)]
    if (i < 0) return
    for (let k = max(0, i - STEPS); k <= min(pts.length - 1, i + STEPS); k++) if (off(k) < d) [i, d] = [k, off(k)]
    // They leave the run some way before they are level with the queue.
    for (const wants of [14 + d * 0.5, 34 + d, 65 + d, 110 + d, 170 + d]) {
      let at = i
      while (at > 0 && long[i] - long[at] < wants) at--
      const cost = Math.abs(long[at] - far)
      if (long[at] < least || (best && cost >= best.cost)) return
      const [x, z] = pts[at],
        away = pts[min(pts.length - 1, at + 4)]
      if (height(x, z) < m.foot - RISES) continue
      // The points of it are half a metre apart, and trees and houses are looked for at every fourth.
      const link = curve([x, z], atan2(away[0] - x, away[1] - z), [m.x, m.z], m.yaw).filter((_, i) => i % 4 === 0)
      if (!link.every(([u, v]) => height(u, v) > m.foot - 3 && clear(u, v, 0.8))) continue
      if (mouths.some((o) => o !== m && hypot(o.x - m.x, o.z - m.z) < 2 * REACH && o.line?.some(([u, v]) => link.some(([a, b]) => hypot(u - a, v - b) < 2)))) continue
      best = { cost, to, at }
      return
    }
  })
  return best ? { pts: pts.slice(0, best.at + 1), to: best.to } : null
}

// How somebody who stands at `x`, `z` gets to the end of a lane. First they step round on the spot, until their skis point where they want to go, and then
// they ski there. `takes` is how many seconds that is, and `at(t)` where they are `t` seconds into it.
const ROUND = 1.5 // radians that they step round in a second
// `path` is a way that they are on already, as a list of [x, z].
export function setOut({ x, z, yaw }, l, clear = () => true, path = null) {
  const end = spot(l, l.far.at(-1)),
    aim = path ? atan2(path[min(6, path.length - 1)][0] - x, path[min(6, path.length - 1)][1] - z) : atan2(end.x - x, end.z - z),
    from = aim + clamp(wrap(yaw - aim), -0.5, 0.5),
    // On whichever way there no tree stands.
    ways = path ? [] : [0.45, 0.3, 0.65].flatMap((pull) => [from, aim].map((a) => [a, curve([x, z], a, [end.x, end.z], end.yaw, pull)])),
    [goes, pts] = path ? [aim, path] : ways.find(([, w]) => w.every(([u, v]) => clear(u, v, 0.6))) || ways[0],
    way = trail(pts),
    turn = wrap(goes - yaw),
    turns = Math.abs(turn) / ROUND,
    skis = way.long / SKI + GATHER / 2
  return {
    ...{ way, turns, takes: turns + skis },
    at(t, to) {
      const s = t - turns
      if (s <= 0) {
        const k = turns ? clamp(t / turns, 0, 1) : 1
        return Object.assign(to, { x, z, yaw: yaw + turn * k, v: 0, turning: t > 0 && turns > 0.1 ? Math.sign(turn) : 0, stride: (Math.abs(turn) * k) / 0.45 })
      }
      const d = SKI * (s < GATHER ? (s * s) / (2 * GATHER) : s - GATHER / 2)
      return Object.assign(to, way.spot(d), { v: SKI * min(1, s / GATHER), turning: 0, stride: d / 2.6, push: 1 - smooth(GATHER * 0.8, GATHER * 1.4, s) })
    },
  }
}
// About how long that takes from the end of a way, for whoever has to know it long before.
export const about = (pts, m) => {
  const [x, z] = pts.at(-1)
  return 2.5 + (hypot(m.x - x, m.z - z) * 1.15) / SKI + GATHER / 2
}
