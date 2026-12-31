// Hides the rocket skis of a mountain, and writes the place into public/rockets/<id>.json as [x, z, yaw]:
//   node tools/rockets.js <id>
// They stand on open snow a good way from every run, lift, road and house, and from everything else that there is to find, where hardly
// any run looks at them. Whoever leaves a run for them gets there on skis. It never prints the place, so nobody who runs it learns it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const main = process.argv[1] === fileURLToPath(import.meta.url)
if (main && process.argv[2]) process.env.AREAS = process.argv[2]
await import('../test/here.js')
const { area } = await import('../public/areas.js'),
  { enter: enterHidden, HIDDEN } = await import('../public/hidden.js'),
  { LANDMARKS, enter: enterMarks } = await import('../public/landmarks.js'),
  { enter: enterHerds } = await import('../public/wildlife.js'),
  { PLACES: TINY } = await import('../public/tiny.js'),
  { build, LIFT } = await import('../public/world.js'),
  { approaches } = await import('./explore.js'),
  { spots } = await import('./spots.js')
const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math,
  here = area(),
  { id } = here,
  file = (name) => new URL(`../public/${name}`, import.meta.url),
  read = (name) => JSON.parse(readFileSync(file(name), 'utf8'))
if (existsSync(file(`${id}/extra.json`))) for (const f of [enterHidden, enterMarks, enterHerds]) f(id, read(`${id}/extra.json`))

// The first mountain is made in public/world.js, and the others come from files.
async function groundOf() {
  if (!here.data) {
    const hill = build()
    return { height: hill.height, world: hill, bring: async () => {}, coarse: hill.height, lines: hill.runs.map((r) => r.pts), inHouse: () => false, lifts: [[[LIFT.x, LIFT.z0], [LIFT.x, LIFT.z1]]], roads: [], houses: [] } // prettier-ignore
  }
  const g = await import('../test/ground.js'),
    { readRoads } = await import('../public/roads.js'),
    { roads } = await readRoads(readFileSync(file(`${id}/roads.bin`))).catch(() => ({ roads: [] }))
  return {
    ...g,
    coarse: g.far,
    lines: [...g.about.runs, ...(g.about.downs || [])].map((r) => r.points),
    lifts: (g.about.lifts || []).map((l) => (l.points || []).map(([x, , z]) => [x, z])),
    roads: roads.map((r) => r.points.map(([x, , z]) => [x, z])),
    houses: [...g.planned.boxes, ...g.village.houses, ...g.planned.trains.stations].map(({ x, z }) => [x, z]).filter((p) => p.every(Number.isFinite)),
  }
}
export const ground = await groundOf()
const { height, world, bring, coarse, lines, inHouse } = ground
export const { edge } = world

// Points by squares, to ask how far the nearest one is, up to `most` metres.
function near(points, most) {
  const cells = new Map(),
    key = (a, b) => a * 65536 + b
  for (const p of points) {
    const k = key(floor(p[0] / most), floor(p[1] / most))
    cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p])
  }
  return (x, z) => {
    let best = most
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const [u, v, w = 0] of cells.get(key(floor(x / most) + a, floor(z / most) + b)) || []) best = min(best, hypot(u - x, v - z) - w)
    return best
  }
}
const along = (pts, step) =>
  pts.slice(1).flatMap((p, i) => {
    const q = pts[i],
      n = ceil(hypot(p[0] - q[0], p[1] - q[1]) / step) || 1
    return Array.from({ length: n }, (_, k) => [q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n, p[2] || 0])
  })
export const MOST = 400 // metres from the edge of a run, within which somebody finds a way over the snow
const dots = lines.flatMap((l) => along(l, 12)),
  others = [
    ...(await spots(id)).filter(([, , r]) => r !== 5), // without the walks through a wood
    ...read(`finds/${id}.json`).map((f) => [f.x, f.z]),
    ...(LANDMARKS[id] || []).map((m) => [m.x, m.z]),
    ...(TINY[id] ? [TINY[id]] : []),
  ].map(([x, z]) => [x, z])
// How many metres there have to be to each kind of thing.
export const APART = [
  ['run', near(dots, MOST), here.wild ? 70 : 100],
  ['spot', near(others, 260), 200],
  ['lift', near(ground.lifts.flatMap((l) => along(l, 20)), 100), 70],
  ['road', near(ground.roads.flatMap((l) => along(l, 20)), 100), 60],
  ['house', near(ground.houses, 160), 110],
]
const [x0, x1, z0, z1] = edge
export const within = (x, z) => x > x0 + 80 && x < x1 - 80 && z > z0 + 80 && z < z1 - 80
// Whether they stand on snow that is nearly level, with nothing in the way of whoever comes to them. `bring` has to have brought it.
export function fits(x, z) {
  const y = height(x, z)
  for (const r of [1.5, 3]) for (let k = 0; k < 8; k++) if (abs(height(x + r * cos((k * PI) / 4), z + r * sin((k * PI) / 4)) - y) > (here.wild ? 0.6 : 0.4) * r) return false
  if (inHouse(x, z, 4) || !world.clear(x, z, 3) || world.wall({ x, y: y + 0.5, z }, 3)) return false
  return !here.wild || !ground.cracks?.brink(x, z)
}
// The points of the runs from which somebody gets there over the snow.
export async function ways(x, z) {
  const close = dots.filter((d) => hypot(d[0] - x, d[1] - z) < 440).map(([x, z]) => ({ x, z }))
  for (const u of [-300, 0, 300]) for (const v of [-300, 0, 300]) await bring(x + u, z + v)
  return approaches(height, { x, z }, close)
}
// How much of the runs near by looks at them, from 0 to 1. The woods are left out of it.
const eyes = lines.flatMap((l) => along(l, 40))
function seen(x, z) {
  const y = coarse(x, z) + 1.2,
    from = eyes.filter((d) => hypot(d[0] - x, d[1] - z) < 900)
  let n = 0
  for (const [u, v] of from) {
    const e = coarse(u, v) + 1.8,
      steps = ceil(hypot(u - x, v - z) / 15)
    let free = true
    for (let k = 1; k < steps && free; k++) free = coarse(x + ((u - x) * k) / steps, z + ((v - z) * k) / steps) < y + ((e - y) * k) / steps
    n += free
  }
  return n / (from.length || 1)
}
// What is wrong with a place, as words, which say nothing about where it is.
export async function faults([x, z]) {
  await bring(x, z)
  return [
    !within(x, z) && 'it is at the edge of the map',
    ...APART.map(([name, far, least]) => far(x, z) < least && `a ${name} is too near`),
    APART[0][1](x, z) >= MOST && 'it is too far from every run',
    !fits(x, z) && 'they do not stand well there',
    (await ways(x, z)).length < 4 && 'nobody gets there',
  ].filter(Boolean)
}
export const place = () => read(`rockets/${id}.json`)

// `node tools/rockets.js <id> --keep` only looks for a new place when the old one is no longer good.
if (main && !(process.argv.includes('--keep') && existsSync(file(`rockets/${id}.json`)) && !(await faults(place())).length)) {
  if (id !== process.argv[2]) throw new Error(`public/areas.js has no area called ${process.argv[2]}`)
  let seed = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 11)
  const roll = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  let best = null,
    less = 1
  for (; less > 0.3 && !best; less *= 0.8) {
    const list = []
    for (let x = x0 + 90; x < x1 - 90; x += 24)
      for (let z = z0 + 90; z < z1 - 90; z += 24) {
        const [u, v] = [round(x + 20 * roll()), round(z + 20 * roll())],
          off = APART[0][1](u, v)
        if (off < MOST - 40 && APART.every(([, far, least]) => far(u, v) >= least * less)) list.push({ x: u, z: v, off, at: roll() })
      }
    list.sort((a, b) => a.at - b.at)
    let good = 0,
      looked = 0
    // Those that are near to each other are looked at together, because the ground comes in big pieces.
    const some = list.slice(0, 700).sort((a, b) => floor(a.x / 1024) - floor(b.x / 1024) || floor(a.z / 1024) - floor(b.z / 1024) || a.at - b.at)
    for (const s of some) {
      await bring(s.x, s.z)
      looked++
      if (!fits(s.x, s.z)) continue
      const from = await ways(s.x, s.z)
      if (from.length < 4) continue
      good++
      // A clearing in a wood is a good place, and so is one that is far off and that no run looks at.
      let trees = 0
      for (let k = 0; k < 24; k++) trees += !world.clear(s.x + (10 + (k % 3) * 9) * cos(k), s.z + (10 + (k % 3) * 9) * sin(k), 4)
      const score = 3 * (1 - seen(s.x, s.z)) + min(trees, 14) / 14 + min(s.off, 260) / 200 + 0.8 * s.at
      if (!best || score > best.score) best = { ...s, score, trees }
    }
    console.log(`${id}: ${list.length} places, ${looked} looked at, ${good} good, rules at ${less.toFixed(2)}`)
  }
  if (!best) throw new Error(`${id}: no place`)
  await bring(best.x, best.z)
  const [nx, , nz] = world.normal(best.x, best.z)
  writeFileSync(file(`rockets/${id}.json`), `${JSON.stringify([best.x, best.z, round(atan2(nx, nz) * 100) / 100])}\n`)
  console.log(`${id}: hidden, seen from ${round(100 * seen(best.x, best.z))} % of the runs near by, ${best.trees} trees round it`)
}
