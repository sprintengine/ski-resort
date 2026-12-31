// The people who watch a race from the top to the bottom. While it goes on nobody else skis there, so they stand beside the way instead: at the start,
// on the outside of the bends, here and there between them, and most of them at the finish. Nothing here draws, so it can be tested by itself.
import { chance } from './crowd.js'
import { spot } from './field.js'

const EVERY = 130, // metres from one group to the next
  BACK = [2.6, 5.2], // metres that they stand outside the flags
  APART = 1.1, // and from each other
  STEEP = 1, // metres down for each metre along. Nobody stands on anything steeper
  ASIDE = 3.2 // metres that they keep from whoever leaves the way
// `looks` is how many ways of being dressed there are.
export function watchers(lane, { height, clear }, looks) {
  const out = [],
    group = (s, many, side) => {
      for (let i = 0, k = 0; i < many && k < many * 4; k++) {
        const n = out.length * 5 + k,
          at = s + (chance(n, 1) - 0.5) * many * 1.3,
          back = BACK[0] + (BACK[1] - BACK[0]) * chance(n, 2) ** 1.5,
          { room } = spot(lane, at, 0),
          p = spot(lane, at, side * (room + back)),
          steep = Math.hypot(height(p.x - 2, p.z) - height(p.x + 2, p.z), height(p.x, p.z - 2) - height(p.x, p.z + 2)) / 4
        // On the inside of a bend, or where the way comes back, they could stand on the way itself.
        if (steep > STEEP || !clear(p.x, p.z, 0.6) || out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < APART) || onWay(p, at)) continue
        // They look up the hill, to where the racers come from.
        const from = spot(lane, Math.max(0, at - 16), 0)
        out.push({ x: p.x, z: p.z, x0: p.x, z0: p.z, s: at, yaw: Math.atan2(from.x - p.x, from.z - p.z), outfit: Math.floor(chance(n, 3) * looks), side: side, p: { still: 1, speed: 0, pull: 0, crouch: 0.07, skid: 0, down: 0 } })
        i++
      }
    },
    onWay = (p, s) => {
      for (let i = Math.max(0, (s / 2 - 60) | 0); i < Math.min(lane.n, s / 2 + 60); i += 2) if (Math.hypot(lane.x[i] - p.x, lane.z[i] - p.z) < lane.room[i] + 1.8) return true
      return false
    }
  for (const side of [-1, 1]) {
    group(lane.start - 6, 7, side)
    group(lane.finish + 8, 16, side)
    group(lane.finish - 20, 6, side)
  }
  for (let s = lane.start + 90, n = 0; s < lane.finish - 60; s += EVERY * (0.7 + 0.6 * chance(n, 9)), n++) {
    const i = Math.min(lane.n - 7, Math.max(6, (s / 2) | 0)),
      // To the left of the way is where a bend to the right has its outside.
      bend = (lane.ux[i + 6] - lane.ux[i - 6]) * lane.uz[i] - (lane.uz[i + 6] - lane.uz[i - 6]) * lane.ux[i]
    group(s, 2 + Math.floor(4 * chance(n, 8)), Math.abs(bend) > 0.12 ? -Math.sign(bend) : chance(n, 7) < 0.5 ? -1 : 1)
  }
  return out
}
// Somebody who comes too close to them has the way free: they step back, and return to their place when it is over.
export function stepsBack(o, { x, z }, dt) {
  const [dx, dz] = [o.x - x, o.z - z],
    d = Math.hypot(dx, dz) || 1,
    goal = d < ASIDE ? [o.x + (dx / d) * (ASIDE - d), o.z + (dz / d) * (ASIDE - d)] : Math.hypot(o.x0 - x, o.z0 - z) > ASIDE + 1 ? [o.x0, o.z0] : [o.x, o.z],
    k = 1 - Math.exp(-(d < ASIDE ? 9 : 1.2) * dt)
  o.x += (goal[0] - o.x) * k
  o.z += (goal[1] - o.z) * k
}
