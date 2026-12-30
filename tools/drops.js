// Finds where the helicopter sets people down on each mountain: on level snow near a summit that no lift goes to, from where there is a way
// down beside the runs that somebody can ski. It reads the finished maps, and writes a file for each into public/drops:
//   node tools/drops.js
// It takes the names of mountains, to do no more than those.
// The mountains that only have the helicopter need no list, because their places to start are where it lands.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { chunks, openArea } from './open.js'
import { build, LIFT } from '../public/world.js'

const MOST = 5, // on one mountain
  APART = 1300, // metres between two of them
  ROUND = 380, // metres from a summit, within which a place to land may be
  BELOW = 130, // and how far below it
  LEVEL = 0.27, // how steep the snow may be there
  FREE = { run: 110, stop: 420, rope: 70, edge: 260 }, // metres that have to be between it and all of those
  STEEP = 0.78, // the steepest ground on the way down
  DEEP = 900, // metres that the way goes down, if it can
  LEAST = 260, // and at the least
  BESIDE = 32 // metres from a run at which somebody is on it
// Places that people ask for, though no level snow lies near them or the way down is too steep for the search below. Both of these have one, by
// the ridge and the east face: skis go down there, but slowly.
const ASKED = {
  zermatt: [
    { name: 'Matterhorn', x: -5811, z: 301, yaw: 1.57 },
    { name: 'Hörnlihütte', x: -4485, z: -312, yaw: -1.19 },
  ],
}
const { abs, atan2, floor, hypot, max, min, round } = Math

// Squares that say how far it is to the nearest of some dots, up to `far` metres.
function near(dots, far) {
  const cells = new Map(),
    key = (x, z) => floor(x / far) * 1e5 + floor(z / far)
  for (const [x, z] of dots) {
    const k = key(x, z)
    cells.has(k) ? cells.get(k).push([x, z]) : cells.set(k, [[x, z]])
  }
  return (x, z) => {
    let best = far
    for (const u of [-far, 0, far]) for (const v of [-far, 0, far]) for (const p of cells.get(key(x + u, z + v)) || []) best = min(best, hypot(p[0] - x, p[1] - z))
    return best
  }
}
// The way down from a place, over squares of `step` metres. It goes round whatever is too steep, and stays off the runs for as long as that is not
// much of a detour. The answer is how far down it goes, how far of that is beside the runs, and which way it sets off.
export function descent({ height, inside, run }, from, step = 16) {
  const at = (i, j) => [from.x + i * step, from.z + j * step],
    key = (i, j) => (i + 2000) * 4096 + j + 2000,
    seen = new Map(),
    slope = (x, z) => hypot(height(x - 5, z) - height(x + 5, z), height(x, z - 5) - height(x, z + 5)) / 10,
    queue = [], // a heap, the cheapest first
    up = (n) => {
      queue.push(n)
      for (let k = queue.length - 1; k; ) {
        const p = (k - 1) >> 1
        if (queue[p].cost <= queue[k].cost) break
        ;[queue[p], queue[k]] = [queue[k], queue[p]]
        k = p
      }
    },
    pop = () => {
      const first = queue[0],
        last = queue.pop()
      if (queue.length) {
        queue[0] = last
        for (let k = 0; ; ) {
          let c = 2 * k + 1
          if (c >= queue.length) break
          if (c + 1 < queue.length && queue[c + 1].cost < queue[c].cost) c++
          if (queue[k].cost <= queue[c].cost) break
          ;[queue[k], queue[c]] = [queue[c], queue[k]]
          k = c
        }
      }
      return first
    },
    top = height(from.x, from.z)
  let lowest = null
  up({ i: 0, j: 0, y: top, cost: 0, before: null })
  while (queue.length && seen.size < 60000) {
    const n = pop(),
      k = key(n.i, n.j)
    if (seen.has(k)) continue
    seen.set(k, n)
    if (!lowest || n.y < lowest.y) lowest = n
    if (top - n.y > DEEP) break
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        if ((!a && !b) || seen.has(key(n.i + a, n.j + b))) continue
        const [x, z] = at(n.i + a, n.j + b)
        if (!inside(x, z)) continue
        const y = height(x, z),
          long = hypot(a, b) * step,
          falls = (n.y - y) / long
        if (falls < 0.02 || falls > STEEP || slope(x, z) > STEEP) continue
        up({ i: n.i + a, j: n.j + b, y, before: n, cost: n.cost + long * (1 + 6 * max(0, 0.16 - falls) + 8 * max(0, falls - 0.6) + (run(x, z) < BESIDE ? 2.5 : 0)) })
      }
  }
  const way = []
  for (let n = lowest; n; n = n.before) way.unshift([...at(n.i, n.j), n.y])
  let off = 0
  for (let i = 1; i < way.length; i++) if (run(way[i][0], way[i][1]) >= BESIDE) off += way[i - 1][2] - way[i][2]
  const [x, z] = way[min(way.length - 1, 5)]
  return { way, drop: top - lowest.y, off, yaw: atan2(x - from.x, z - from.z) }
}

// The best places to land round the summits, given as { name, x, z }.
function landings(world, peaks, taken) {
  const { height, inside, run, stop, rope } = world,
    all = []
  for (const p of peaks) {
    const found = []
    for (let x = p.x - ROUND; x <= p.x + ROUND; x += 10)
      for (let z = p.z - ROUND; z <= p.z + ROUND; z += 10) {
        if (hypot(x - p.x, z - p.z) > ROUND || !inside(x, z, FREE.edge)) continue
        const y = height(x, z)
        if (y < p.y - BELOW || run(x, z) < FREE.run || stop(x, z) < FREE.stop || rope(x, z) < FREE.rope) continue
        // Level for as far as the machine and the people round it need.
        if ([5, 11].some((r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => abs(height(x + r * Math.cos((k * Math.PI) / 4), z + r * Math.sin((k * Math.PI) / 4)) - y) > LEVEL * r))) continue
        found.push({ x, z, y })
      }
    found.sort((a, b) => b.y - a.y)
    for (const f of found.filter((_, i) => i % max(1, floor(found.length / 12)) === 0)) {
      const { drop, off, yaw } = descent(world, f)
      if (off < LEAST) continue
      all.push({ name: p.name, x: round(f.x), z: round(f.z), yaw: +yaw.toFixed(2), drop, off, score: off + 0.35 * f.y })
      break
    }
  }
  const list = []
  for (const l of all.sort((a, b) => b.score - a.score)) {
    if (list.length === MOST) break
    if ([...list, ...taken].some((o) => hypot(o.x - l.x, o.z - l.z) < (list.includes(o) ? APART : 500)) || list.some((o) => o.name === l.name)) continue
    list.push(l)
  }
  return list
}
async function real(place) {
  const opened = await openArea(place.id),
    { about } = opened,
    chunk = await chunks(opened, ({ height }) => height),
    { west, north, first, columns, rows } = about,
    line = (a, b) => {
      const n = Math.ceil(hypot(b[0] - a[0], b[2] - a[2]) / 40) || 1
      return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n])
    },
    ropes = about.lifts.flatMap(({ points: p }) => p.slice(1).flatMap((q, i) => line(p[i], q))),
    world = {
      height: (x, z) => chunk(x, z)(x, z),
      inside: (x, z, m = 60) => x > west + first * 512 + m && x < west + columns * 512 - m && z > north + m && z < north + rows * 512 - m,
      run: near(about.runs.flatMap((r) => r.points), 150),
      stop: near([...about.lifts.flatMap((l) => [l.points[0], l.points.at(-1)]).map((p) => [p[0], p[2]]), ...about.rail.stations.map((s) => [s.x, s.z])], FREE.stop),
      rope: near(ropes, FREE.rope),
    }
  const asked = ASKED[place.id] || []
  return [...asked, ...landings(world, about.places.filter((p) => /peak|saddle/.test(p.kind)).map((p) => ({ ...p, y: world.height(p.x, p.z) })), [...place.starts, ...asked])]
}
// The first mountain has no names on it, so its two shoulders are looked at.
function home(place) {
  const { height, runs } = build(),
    world = {
      height,
      inside: (x, z, m = 60) => max(abs(x), abs(z)) < 960 - min(m, 120),
      run: near(runs.flatMap((r) => r.pts), 150),
      stop: near([[LIFT.x, LIFT.z0], [LIFT.x, LIFT.z1]], FREE.stop),
      rope: () => 1e9,
    },
    peaks = [['The west shoulder', -1], ['The east shoulder', 1]].map(([name, s]) => {
      let best = { y: -1 }
      for (let x = 320; x < 860; x += 10) for (let z = -840; z < -420; z += 10) if (height(s * x, z) > best.y) best = { name, x: s * x, z, y: height(s * x, z) }
      return best
    })
  return landings(world, peaks, place.starts)
}
// What stands in the file of one mountain, which is a list of nothing where the helicopter lands at the places to start.
const text = (list) =>
  `// Where the helicopter sets people down, besides the places where a day begins. tools/drops.js has written it.\nexport const drops = [${list
    .map(({ name, x, z, yaw }) => `\n  { name: ${name.includes("'") ? JSON.stringify(name) : `'${name}'`}, x: ${x}, z: ${z}, yaw: ${yaw} },`)
    .join('')}${list.length ? '\n' : ''}]\n`
const find = (a) => (a.wild ? [] : a.data ? real(a) : home(a))
export const made = async (a) => text(await find(a))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2),
    wrong = asked.filter((id) => !AREAS.some((a) => a.id === id))
  if (wrong.length) throw new Error(`public/areas.js has no ${wrong.join(' and no ')}`)
  for (const a of AREAS) {
    if (asked.length && !asked.includes(a.id)) continue
    const list = await find(a)
    for (const l of list) console.log(a.id, l.name, l.drop && `${round(l.drop)} m down, ${round(l.off)} m of it beside the runs`)
    writeFileSync(new URL(`../public/drops/${a.id}.js`, import.meta.url), text(list))
  }
}
