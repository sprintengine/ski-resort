// A camera that flies after the skier and keeps a mountain behind them. It has a few places round the skier that it can be in, and goes
// to another one when something would come between. Nothing here draws, so it can be tested on its own.
import * as THREE from 'three'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

const FAR = 17, // metres from the skier, as seen from above
  LOW = 1.2, // how near to the snow it ever comes
  LOST = 6 // how many seconds the mountain may be out of sight before it looks for another one
// The places: how far round to the side, in radians, and how high over the skier.
export const OPTIONS = [4, 9, 16].flatMap((up) => [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1].map((side) => ({ side, up })))

export const newDrone = () => ({
  on: false,
  mid: V(), // the skier, without the bumps
  off: V(), // from there to the camera
  eye: V(),
  at: V(),
  yaw: 0,
  peak: null, // the mountain in the picture, or null while it only looks one way
  turning: 9, // how many seconds ago somebody has turned it
  hidden: 0, // for how long the mountain has been out of sight
  costs: OPTIONS.map(() => 0),
  best: 0,
  next: 0,
  stay: 0,
  rise: 0,
  fov: 50,
})
export function turn(d, yaw) {
  d.yaw = wrap(d.yaw + yaw)
  d.peak = null
  d.turning = 0
}

// Whether nothing stands between two points in the air. `room` is how far over the snow the line has to be, and what is within `skip`
// metres of the second point does not count.
export function open(world, a, b, room = 1.2, skip = 2) {
  const long = a.distanceTo(b),
    n = Math.ceil(long / 2)
  for (let i = 0; i < n; i++) {
    const t = i / n,
      left = (1 - t) * long
    if (left < skip) return true
    const x = a.x + (b.x - a.x) * t,
      y = a.y + (b.y - a.y) * t,
      z = a.z + (b.z - a.z) * t,
      r = Math.min(2.2, left * 0.3) // the line grows thin towards the skier, who may be beside a wall
    if (y < world.height(x, z) + Math.min(room, r) || world.within?.(x, y, z, r)) return false
  }
  return true
}
// Whether the ground leaves a mountain in sight. The last part of the way is the mountain itself.
export function sees(world, eye, peak, upto = 3000) {
  const long = Math.hypot(peak.x - eye.x, peak.z - eye.z)
  for (let s = 30; s < Math.min(upto, long * 0.85); s *= 1.25) {
    const t = s / long
    if (eye.y + (peak.y - eye.y) * t < world.height(eye.x + (peak.x - eye.x) * t, eye.z + (peak.z - eye.z) * t)) return false
  }
  return true
}
const bearing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z)
const pitch = (from, to) => Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z))
// The mountain that is nearest to the way that somebody looks. A high one may be further round, and one behind a hill is the last
// choice. Those that are more than `most` radians away do not count.
export function choose(world, eye, yaw, peaks, most = Math.PI) {
  let best = null,
    least = Infinity
  for (const p of peaks) {
    const up = pitch(eye, p),
      aside = Math.abs(wrap(bearing(eye, p) - yaw))
    if (up < 0.03 || aside > most) continue
    const cost = aside - 1.2 * up + (sees(world, eye, p) ? 0 : 1.5)
    if (cost < least) [best, least] = [p, cost]
  }
  return best
}
const place = (o, { side, up }, mid, yaw) =>
  o.set(mid.x - Math.sin(yaw + side) * FAR, mid.y + up, mid.z - Math.cos(yaw + side) * FAR)

// How far up it has to go from a point to be clear of everything.
function climb(world, x, y, z) {
  let need = Math.max(0, world.height(x, z) + 2.2 - y)
  while (need < 25 && world.within?.(x, y + need, z, 2)) need++
  return need
}
const NOWHERE = V(),
  spot = V(),
  ahead = V(),
  goal = V()
// `v` is how the skier moves, and `yaw` the way to look when it sets off.
export function fly(d, world, body, v, dt, yaw, peaks) {
  const { mid, off, eye, at } = d,
    fresh = !d.on || mid.distanceTo(body) > 30
  if (fresh) {
    mid.copy(body)
    Object.assign(d, { on: true, yaw, rise: 0, stay: 0, turning: 9, hidden: 0 })
    d.peak = choose(world, spot.copy(body).setY(body.y + 5), yaw, peaks)
  }
  // It does not go up and down with every bump.
  mid.x += (body.x - mid.x) * ease(6, dt)
  mid.z += (body.z - mid.z) * ease(6, dt)
  mid.y += (body.y - mid.y) * ease(2.5, dt)
  // Once nobody turns it any more, it takes a mountain that is near where it looks now.
  const turned = d.turning
  d.turning += dt
  if (turned < 0.5 && d.turning >= 0.5) d.peak = choose(world, eye, d.yaw, peaks, 0.5)
  if (d.peak) {
    d.hidden = sees(world, eye, d.peak) ? 0 : d.hidden + dt
    if (d.hidden > LOST) {
      d.hidden = 0
      d.peak = choose(world, eye, d.yaw, peaks)
    }
  }
  if (d.peak) {
    const to = bearing(mid, d.peak)
    d.yaw = fresh ? to : wrap(d.yaw + wrap(to - d.yaw) * ease(0.5, dt))
  }

  // Every frame looks again at the place that it has and at one other.
  ahead.copy(mid).addScaledVector(v, 0.8)
  const cost = (i) => {
    const o = OPTIONS[i]
    place(spot, o, ahead, d.yaw)
    ahead.y += 1
    const free = open(world, spot, ahead)
    ahead.y -= 1
    return Math.abs(o.side) * 0.8 + (o.up - 4) * 0.05 + (free ? 0 : 3) + (d.peak && !sees(world, spot, d.peak, 600) ? 1 : 0)
  }
  if (fresh) OPTIONS.forEach((_, i) => (d.costs[i] = cost(i)))
  else {
    d.next = (d.next + 1) % OPTIONS.length
    d.costs[d.best] = cost(d.best)
    d.costs[d.next] = cost(d.next)
  }
  d.stay += dt
  let i = 0
  for (let k = 1; k < d.costs.length; k++) if (d.costs[k] < d.costs[i]) i = k
  if (fresh || (d.stay > 0.8 && d.costs[i] < d.costs[d.best] - 0.3)) Object.assign(d, { best: i, stay: 0 })
  place(goal, OPTIONS[d.best], NOWHERE, d.yaw)
  if (fresh) off.copy(goal)
  else {
    // It goes round the skier and not over their head.
    const far = Math.hypot(off.x, off.z) + (FAR - Math.hypot(off.x, off.z)) * ease(0.9, dt),
      from = Math.atan2(off.x, off.z),
      way = from + wrap(Math.atan2(goal.x, goal.z) - from) * ease(0.9, dt)
    off.set(Math.sin(way) * far, off.y + (goal.y - off.y) * ease(0.9, dt), Math.cos(way) * far)
  }
  eye.copy(mid).add(off)
  // Out of the ground, the trees and the houses it goes up quickly, and comes down again slowly.
  // It begins before it gets there.
  const need = Math.max(climb(world, eye.x, eye.y, eye.z), climb(world, eye.x + v.x * 0.5, eye.y, eye.z + v.z * 0.5)),
    more = need - d.rise
  d.rise += fresh ? more : Math.min(more * ease(more > 0 ? 5 : 1, dt), 24 * dt)
  eye.y = Math.max(eye.y + d.rise, world.height(eye.x, eye.z) + LOW)

  // The skier stands near the lower edge of the picture and the top of the mountain just under the upper one.
  const low = Math.atan2(body.y + 1 - eye.y, Math.hypot(body.x - eye.x, body.z - eye.z)),
    high = d.peak ? pitch(eye, d.peak) : 0.12,
    half = clamp((high - low + 0.2) / 2, 0.42, 0.56),
    up = low + half - 0.15,
    face = bearing(eye, body),
    aside = face + clamp(wrap(d.yaw - face) * 0.35, -0.22, 0.22)
  d.fov += ((half * 360) / Math.PI - d.fov) * (fresh ? 1 : ease(1, dt))
  at.set(eye.x + Math.sin(aside) * Math.cos(up) * 20, eye.y + Math.sin(up) * 20, eye.z + Math.cos(aside) * Math.cos(up) * 20)
  return d
}
// The mountains to keep in the picture, from the list of an area in areas.js. Some are [x, z] on the map, and where the mountains are only
// painted on the sky, they are the ways to look at them.
export const summits = (list = [], height) =>
  list.map((p) =>
    p.yaw === undefined
      ? { name: p.name, x: p.x, y: height(p.x, p.z), z: p.z }
      : { x: Math.sin(p.yaw) * 1e5, y: 1.6e4, z: Math.cos(p.yaw) * 1e5 },
  )
