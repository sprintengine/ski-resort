// Where the helicopter really sets somebody down who has only pointed at a mountain: on the nearest snow that is level enough, clear of trees
// and walls, and looking the way that they are going to ski. Nothing here touches the page.
import { BESIDE, ROOM } from './flight.js'
import { fill, HELICOPTER } from './text.js'
const FAR = 250, // metres that it looks round for a better spot
  LEVEL = 0.24, // how steep the snow may be there without looking any further
  STEEP = 1.1, // and at the most, if there is anything else
  SHEER = 0.9 // nobody sets off down that
const { abs, cos, hypot, max, min, PI, sin } = Math

// How steep the ground is round a place, for as far as the machine and whoever gets out need it.
export function steep(height, x, z) {
  const y = height(x, z)
  let most = 0
  for (const r of [4, 9]) for (let k = 0; k < 8; k++) most = max(most, abs(height(x + r * sin((k * PI) / 4), z + r * cos((k * PI) / 4)) - y) / r)
  return most
}
// The way that goes down best from a place without going over an edge. On flat ground it is `yaw`.
export function downhill(height, x, z, yaw = 0) {
  let best = { worth: 0.02, yaw }
  for (let k = 0; k < 32; k++) {
    const a = (k * PI) / 16
    let was = height(x, z),
      worth = 0
    for (const d of [15, 30, 50, 75, 105, 140]) {
      const y = height(x + d * sin(a), z + d * cos(a)),
        falls = (was - y) / (d <= 30 ? 15 : d <= 50 ? 20 : d <= 75 ? 25 : d <= 105 ? 30 : 35)
      worth += falls > SHEER ? -1.5 : falls > 0 ? min(falls, 0.5) : 2 * falls
      was = y
    }
    if (worth > best.worth) best = { worth, yaw: a > PI ? a - 2 * PI : a }
  }
  return best.yaw
}
// The spot for somebody who wants to be at `x`, `z`, as { x, z, yaw }. `world.clear(x, z, r)` says whether nothing is in the way there, and
// `inside(x, z)` whether it is a place to ski at all. A top is what most people want, so it would rather stay as high as they asked.
export function alight({ height, clear = () => true }, { x, z, yaw }, inside = () => true) {
  const want = height(x, z)
  let best = null
  for (let r = 0; r <= FAR && !(best && r / 160 > best.cost); r += 10)
    for (let k = 0, n = r ? max(8, Math.round((2 * PI * r) / 14)) : 1; k < n; k++) {
      const p = { x: x + r * sin((k / n) * 2 * PI), z: z + r * cos((k / n) * 2 * PI) }
      if (!inside(p.x, p.z)) continue
      const s = steep(height, p.x, p.z),
        cost = r / 160 + 4 * max(0, s - LEVEL) + (s > STEEP ? 8 : 0) + max(0, want - height(p.x, p.z)) / 30
      if (best && cost >= best.cost) continue
      if (clear(p.x, p.z, ROOM + BESIDE)) best = { ...p, cost }
    }
  const at = best || { x, z }
  return { x: at.x, z: at.z, yaw: downhill(height, at.x, at.z, yaw) }
}
// What a spot is called after the summits and other places round it, given as { name, x, z }.
export function called(places, { x, z }) {
  let near = null,
    far = 3000
  for (const p of places) {
    const d = hypot(p.x - x, p.z - z)
    if (d < far) [near, far] = [p, d]
  }
  return !near ? HELICOPTER.open : far < 170 ? near.name : fill(HELICOPTER.near, { name: near.name.replace(/^The /, 'the ') })
}
