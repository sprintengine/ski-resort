// Where somebody comes back to the slope who has got stuck, such as in a hole, among the trees or at the bottom of a gully: on the nearest
// part of a run that still goes down from there. Nothing here touches the page.
import { alight, downhill, steep } from './land.js'
import { stony } from './ski.js'
const STEP = 8, // metres between the spots of a run that are looked at
  LEFT = 80, // metres of a run that have to be left below a spot
  AWAY = 10, // nobody is put back where they are stuck already
  AGAIN = 60, // and whoever asks twice comes to another spot, this far from the last one
  WILD = 400, // on a mountain without runs a way down counts when it is as near as this, and otherwise any open slope does
  ROUND = 1200, // how far one of those is looked for
  EASY = [0.14, 0.55], // how steep it may be
  SHEER = 0.8 // and nowhere on the first metres down from there
const { abs, atan2, cos, hypot, max, PI, round, sin } = Math

// Every spot of the runs with the way down from it, the nearest first. What is far above or below counts as further away.
function spotsOf(runs, height, at) {
  const y = height(at.x, at.z),
    all = []
  for (const run of runs) {
    const { pts } = run,
      line = []
    let next = 0,
      gone = 0
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        long = hypot(b[0] - a[0], b[1] - a[1])
      for (; next < gone + long; next += STEP) {
        const t = (next - gone) / long
        line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
      gone += long
    }
    for (let i = 0; i + LEFT / STEP < line.length; i++) {
      const [x, z] = line[i],
        d = hypot(x - at.x, z - at.z),
        next = line[i + 2]
      all.push({ x, z, next, on: line[i + 5], yaw: atan2(next[0] - x, next[1] - z), cost: hypot(d, 1.5 * (height(x, z) - y)) })
    }
  }
  return all.sort((a, b) => a.cost - b.cost)
}
// The answer is { x, z, yaw }. `inside(x, z)` says whether a place can be skied at all, and `last` is where they were put the time before, if
// that was only just now. It is asked twice: on the coarse map, to know which ground to fetch, and then with that ground, where the trees are.
// Whatever makes holes in the ground, such as a crevasse, has `world.lip(x, z)`: the firm edge for somebody who is in one, or else nothing.
export function nearestSlope(world, at, { inside = () => true, last = null } = {}) {
  const lip = world.lip?.(at.x, at.z)
  if (lip) return { x: lip.x, z: lip.z, yaw: lip.yaw }
  const { height } = world,
    sure = !world.sure || world.sure(at.x, at.z),
    again = last && hypot(last.x - at.x, last.z - at.z) < AGAIN ? last : null,
    free = ({ x, z }) =>
      hypot(x - at.x, z - at.z) >= AWAY &&
      !(again && hypot(x - again.x, z - again.z) < AGAIN) &&
      inside(x, z) &&
      !world.lip?.(x, z) &&
      (!sure || (world.clear(x, z, 1.5) && !stony(world, x, z))),
    wild = !world.runs.length,
    spots = spotsOf(wild ? world.downs || [] : world.runs, height, at),
    down = ({ x, z, next, on }) => height(x, z) - height(...next) > 0 && height(x, z) - height(...on) > 0.04 * 5 * STEP,
    run = spots.find((p) => (!wild || p.cost < WILD) && free(p) && down(p)),
    found = run || (wild && openSlope(height, at, free)) || spots.find(free)
  return found ? { x: found.x, z: found.z, yaw: found.yaw } : alight(world, at, inside)
}
// The nearest open snow that is neither flat nor steep, and that goes on down for a while.
function openSlope(height, { x, z }, free) {
  for (let r = 2 * AWAY; r <= ROUND; r += 20)
    for (let k = 0, n = max(8, round((2 * PI * r) / 25)); k < n; k++) {
      const a = (k / n) * 2 * PI,
        p = { x: x + r * sin(a), z: z + r * cos(a) },
        s = steep(height, p.x, p.z)
      if (s < EASY[0] || s > EASY[1] || !free(p)) continue
      const yaw = downhill(height, p.x, p.z),
        way = [0, 20, 40, 60, 80, 100, 120, 140].map((d) => height(p.x + d * sin(yaw), p.z + d * cos(yaw)))
      if (way.every((y, i) => !i || (y < way[i - 1] + 0.5 && way[i - 1] - y < 20 * SHEER)) && way[0] - way[7] > 14) return { ...p, yaw }
    }
  return null
}

const FREE = 8, // metres that somebody has to get away by, or they are stuck
  TRIES = 7 // after this many seconds of trying to
// Notices that somebody pushes on and gets nowhere. `step` is told where they are and whether they are trying.
export function struggle() {
  let from = null,
    tried = 0
  return {
    get stuck() {
      return tried > TRIES
    },
    step(dt, { x, z }, trying) {
      if (!from || abs(x - from.x) + abs(z - from.z) > FREE) {
        from = { x, z }
        tried = 0
      } else if (trying) tried += dt
    },
    over() {
      from = null
      tried = 0
    },
  }
}
