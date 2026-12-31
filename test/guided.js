// Somebody who skis down a line of points without any run under them, slowly and with little skill. tools/marked.js looks for ways that they get down, and the
// test asks them once more.
import { newSkier, step } from '../public/ski.js'
import { drifts } from '../public/maps.js'
import { stone } from '../public/stone.js'
import { bring, cracks, height, world } from './ground.js'

const { abs, atan2, hypot, max, min, round, sin, cos } = Math
const here = { ...world, piste: () => 0, brink: cracks.brink, gap: (x, z) => cracks.depth(x, z) > 1.5, lip: (x, z) => cracks.lip(x, z, height) }
here.stone = stone(here, drifts(), true)
const STUCK = 25 // seconds without coming any further
// The answer says how long it took, or `why` it did not go well and where that was.
export async function guided(q) {
  // Two of them, who do not go quite the same way, or luck would decide.
  const one = await goes(q, 0)
  return one.why ? one : goes(q, 1.2)
}
async function goes(q, aside) {
  await bring(...q[0])
  const me = newSkier(q[1][0] + aside, q[1][1] + aside, here),
    far = (i) => hypot(q[i][0] - me.p.x, q[i][1] - me.p.z)
  let k = 1,
    t = 0,
    last = 0,
    why = null
  me.yaw = atan2(q[2][0] - q[1][0], q[2][1] - q[1][1])
  for (; k < q.length - 2 && !why; t += 1 / 30) {
    if (round(t * 30) % 30 === 0) await bring(me.p.x, me.p.z)
    const v = hypot(me.v.x, me.v.z)
    // The point of the line that is nearest, among the next ones, and from there a little ahead.
    for (let i = k + 1; i < min(q.length, k + 6); i++) if (far(i) < far(k)) (k = i), (last = t)
    if (t - last > STUCK) why = 'stuck'
    const to = q[min(q.length - 1, k + 1)],
      want = atan2(to[0] - me.p.x, to[1] - me.p.z),
      off = atan2(sin(want - me.yaw), cos(want - me.yaw))
    for (let j = 0; j < 4 && !why; j++)
      step(me, { turn: max(-1, min(1, off * 2.5)), forward: v < 4, back: v > 6 || (v > 3 && abs(off) > 0.6), tuck: false, quick: 0 }, here, 1 / 120, (what, _, how) => {
        if (what === 'crash') why = how
      })
  }
  return { why, x: me.p.x, z: me.p.z, at: k, secs: t }
}
