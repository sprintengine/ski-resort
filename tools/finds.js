// Finds a place for each discovery of a mountain that has none yet, and writes it into public/finds/<id>.json:
//   node tools/finds.js <id>
// An entry without a place has `at` instead: [x, z] for the spot that it belongs to, 'summit', or 'any' for one that is far from the others.
// The thing stands near there, a little way off a run, on open ground that is nearly level, clear of whatever else there is, and where
// somebody gets to on skis. It looks at the fine ground, so a big mountain takes a few minutes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const [, , asked] = process.argv
if (asked) process.env.AREAS = asked
const { about, bring, cracks, height, height: snowAt, inHouse, planned, world } = await import('../test/ground.js'),
  { area } = await import('../public/areas.js'),
  { enter: enterHidden, HIDDEN } = await import('../public/hidden.js'),
  { enter: enterMarks, keeps, LANDMARKS } = await import('../public/landmarks.js'),
  { enter: enterHerds } = await import('../public/wildlife.js'),
  { survey } = await import('../public/explore.js'),
  { places } = await import('../public/places.js'),
  { readRoads } = await import('../public/roads.js'),
  { roundIt } = await import('../public/apron.js'),
  { approaches } = await import('./explore.js'),
  { spots: kept } = await import('./spots.js')
const here = area(),
  { ceil, cos, hypot, max, min, sin, PI, abs, atan2, round } = Math,
  file = (name) => new URL(`../public/${name}`, import.meta.url),
  read = (name) => JSON.parse(readFileSync(file(name), 'utf8'))
if (asked === 'home') throw new Error('The first mountain is made in public/world.js, which has the places of its discoveries')
if (here.id !== asked) throw new Error(`public/areas.js has no area called ${asked}`)
if (existsSync(file(`${asked}/extra.json`))) for (const f of [enterHidden, enterMarks, enterHerds]) f(asked, read(`${asked}/extra.json`))

const TRY = 3, // places that are looked for, because two may want the same one
  APART = 130, // metres between two of them
  OFF = [7, 14, 23, 34, 48] // metres from the edge of a run
const finds = read(`finds/${asked}.json`),
  lines = [...about.runs, ...(about.downs || [])].map((r) => r.points),
  { roads } = await readRoads(readFileSync(file(`${asked}/roads.bin`))).catch(() => ({ roads: [] })),
  busy = [...(await kept(asked)), ...(LANDMARKS[asked] || []).filter((m) => m.kind !== 'falls').flatMap((m) => keeps(m).map((c) => [c.x, c.z, c.reach + 4]))]
let seed = [...asked].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7)
const roll = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
// Every spot beside a run, on both sides.
const GRID = 64,
  cells = new Map(),
  cell = (x, z) => `${Math.floor(x / GRID)} ${Math.floor(z / GRID)}`,
  mark = (x, z, r) => {
    const k = cell(x, z)
    cells.has(k) ? cells.get(k).push([x, z, r]) : cells.set(k, [[x, z, r]])
  },
  spotsBeside = []
for (const pts of lines)
  pts.forEach((p, i) => {
    const a = pts[max(0, i - 1)],
      b = pts[min(pts.length - 1, i + 1)],
      n = max(1, Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 6)),
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      w = p[2] || 8
    for (let k = 0; k < n; k++) mark(p[0] + ((b[0] - p[0]) * k) / n, p[1] + ((b[1] - p[1]) * k) / n, w)
    for (const s of [-1, 1])
      for (const off of OFF)
        spotsBeside.push({
          x: p[0] + ((b[1] - a[1]) / l) * s * (w + off),
          z: p[1] - ((b[0] - a[0]) / l) * s * (w + off),
        })
  })
for (const r of roads) for (const [x, , z] of r.points) mark(x, z, r.w + 3)
for (const l of about.lifts || []) for (const [x, , z] of l.points || []) mark(x, z, 5)
// An entry with `road` stands beside a road in a valley, far from the runs, for those who go on along it.
const lanes = roads.map((r) => r.points.map(([x, , z]) => [x, z, r.w])),
  spotsByRoad = lanes.flatMap((pts) =>
    pts.slice(1).flatMap(([x, z, w], i) => {
      const [a, b] = pts[i],
        l = hypot(x - a, z - b) || 1
      return [-1, 1].flatMap((s) => [8, 13, 19].map((off) => ({ x: x + ((z - b) / l) * s * (w + off), z: z - ((x - a) / l) * s * (w + off) })))
    }),
  )
const [x0, x1, z0, z1] = world.edge
function open({ x, z }, reach) {
  if (x < x0 + 60 || x > x1 - 60 || z < z0 + 60 || z > z1 - 60) return false
  for (const u of [-GRID, 0, GRID])
    for (const v of [-GRID, 0, GRID]) for (const [a, b, r] of cells.get(cell(x + u, z + v)) || []) if (hypot(a - x, b - z) < r + reach + 1) return false
  if (busy.some(([a, b, r]) => hypot(a - x, b - z) < r + reach)) return false
  if (planned.boxes.some((b) => hypot(b.x - x, b.z - z) < (b.reach || 8) + reach + 3)) return false
  return !planned.lifts.some((l) => l.ends.some((e) => hypot(e.x - x, e.z - z) < 32)) && !planned.trains.stations.some((s) => hypot(s.x - x, s.z - z) < 40)
}
async function level({ x, z }, reach) {
  await bring(x, z)
  const y = height(x, z)
  for (const r of [1.5, 3]) for (let k = 0; k < 8; k++) if (abs(height(x + r * cos((k * PI) / 4), z + r * sin((k * PI) / 4)) - y) > (here.wild ? 0.72 : 0.38) * r) return false
  if (inHouse(x, z, reach + 1) || world.wall({ x, y: y + 0.5, z }, reach)) return false
  if (here.wild && cracks.brink(x, z)) return false
  return world.clear(x, z, reach + 0.6)
}
// Every run that is not in `without` gets skied from near its top, see cutOff in explore.js. So whoever can get to a spot from further down
// one of them gets there. test/resort.test.js looks for the whole way again.
const facts = survey(here, {
    runs: about.runs,
    places: places(here, about, planned),
    planned,
    hidden: HIDDEN[asked] || {},
  }),
  dots = facts.pieces.filter((p) => p.counts).flatMap((p) => p.dots.filter((d) => d.s > 60 + 0.15 * p.long)),
  byRun = new Set(dots.flatMap((d) => [-1, 0, 1].flatMap((u) => [-1, 0, 1].map((v) => cell(d.x + u * GRID, d.z + v * GRID))))),
  reached = async (s) => {
    if (here.wild) return true
    const from = dots.filter((d) => hypot(d.x - s.x, d.z - s.z) < 200)
    for (const u of [-200, 0, 200]) for (const v of [-200, 0, 200]) await bring(s.x + u, s.z + v)
    return approaches(height, s, from).length > 0
  }
const taken = [...(HIDDEN[asked]?.spots || []), ...finds.filter((f) => !f.at)].map(({ x, z }) => ({ x, z })),
  top = here.starts.find((s) => s.id === here.summit),
  want = finds.filter((f) => f.at),
  options = new Map()
for (const f of want.toSorted((a, b) => (a.at === 'any') - (b.at === 'any'))) {
  let to = f.at === 'summit' ? top : { x: f.at[0], z: f.at[1] }
  const free = (s, d) => taken.every((t) => hypot(t.x - s.x, t.z - s.z) > d)
  if (f.at === 'any') {
    let best = -1
    for (let i = 0; i < 60; i++) {
      const s = spotsBeside[Math.floor(roll() * spotsBeside.length)],
        d = min(1100, ...taken.map((t) => hypot(t.x - s.x, t.z - s.z))) + 250 * roll()
      if (d > best && open(s, 2)) [best, to] = [d, s]
    }
  }
  const reach = max(1.8, ...keeps({ ...f, x: 0, z: 0 }).map((c) => c.reach)),
    good = [],
    list = (f.road ? spotsByRoad : spotsBeside).map((s) => ({ s, d: hypot(s.x - to.x, s.z - to.z) })).sort((a, b) => a.d - b.d)
  if (here.wild)
    for (let i = 0; i < 9000; i++)
      list.unshift(
        ((r, a) => ({
          s: { x: to.x + r * cos(a), z: to.z + r * sin(a) },
          d: r,
        }))(8 + i * 0.15, i * 2.4),
      )
  if (here.wild) list.sort((a, b) => a.d - b.d)
  let looked = 0
  for (const { s } of list) {
    if (good.length >= TRY || looked > (here.wild ? 9000 : 400)) break
    // Beside a run that nobody gets to there is nothing to look for.
    if (!here.wild && !f.road && !byRun.has(cell(s.x, s.z))) continue
    if (!good.every((g) => hypot(g.x - s.x, g.z - s.z) > (here.wild ? 6 : 60)) || !free(s, here.wild ? 24 : APART) || !open(s, reach)) continue
    looked++
    if ((await level(s, reach)) && (f.road || (await reached(s)))) good.push({ x: round(s.x), z: round(s.z) })
  }
  options.set(f, good)
  if (good.length) taken.push(good[0])
}
const picked = finds.filter((f) => !f.at)
for (const [f, good] of options) {
  let s
  for (const o of good) if (!s && picked.every((p) => hypot(p.x - o.x, p.z - o.z) > 24)) s = o
  if (!s) {
    console.log(`${asked} ${f.id}: no place, of ${good.length} that were looked at`)
    continue
  }
  await bring(s.x, s.z)
  // Its front looks up the hill, to whoever comes down.
  const [nx, , nz] = world.normal(s.x, s.z),
    away = Array.isArray(f.at) ? `, ${round(hypot(s.x - f.at[0], s.z - f.at[1]))} m from where it belongs` : ''
  Object.assign(f, s, {
    yaw: hypot(nx, nz) > 0.03 ? round(atan2(nx, nz) * 100) / 100 : 0,
  })
  delete f.at
  picked.push(f)
  console.log(`${asked} ${f.id}: ${s.x}, ${s.z}${away}`)
}
// The level snow round each of them, and the combed track from a run a little higher up. See public/apron.js.
const natural = snowAt
for (const f of finds) {
  // In a village the snow stays as it is, because the houses stand on it.
  if (f.at || f.town || (f.flat && !want.includes(f))) continue
  await bring(f.x, f.z)
  const reach = max(1.8, ...keeps({ ...f, x: 0, z: 0 }).map((c) => c.reach)),
    y0 = natural(f.x, f.z)
  // The best way in is short, goes down gently and has nothing in its way.
  let best = null
  for (const pts of here.wild ? [] : f.road ? lanes : lines)
    for (const [x, z, w = 8] of pts) {
      const d = hypot(x - f.x, z - f.z)
      if (d > 75 || d < reach + 8) continue
      const n = ceil(d / 2),
        way = Array.from({ length: n + 1 }, (_, i) => [x + ((f.x - x) * i) / n, z + ((f.z - z) * i) / n]),
        ys = way.map((p) => natural(...p)),
        slopes = ys.slice(1).map((y, i) => (ys[i] - y) / (d / n)),
        bad = slopes.reduce((sum, s) => sum + max(0, s - 0.3) * 40 + max(0, -s - 0.02) * 40, 0),
        // Whoever stands before it sees the mountain that it belongs to behind it.
        turned = f.behind ? abs(atan2(sin(atan2(f.x - x, f.z - z) - f.behind), cos(atan2(f.x - x, f.z - z) - f.behind))) : 0,
        cost = d + bad + turned * 60 + max(0, 1.5 - (ys[0] - y0)) * 20
      if (way.slice(0, -2).some(([a, b]) => inHouse(a, b, 3))) continue
      if (!best || cost < best.cost) best = { cost, way, x, z, w }
    }
  if (best && best.cost < 130) f.yaw = round(atan2(f.x - best.x, f.z - best.z) * 100) / 100
  const a = roundIt(f, reach)
  await bring(a.x, a.z)
  let n = 0,
    [y, gx, gz] = [0, 0, 0]
  for (let u = -a.r; u <= a.r; u += 2) for (let v = -a.r; v <= a.r; v += 2) if (hypot(u, v) <= a.r) (n++, (y += natural(a.x + u, a.z + v)))
  for (const s of [-1, 1]) ((gx += (s * natural(a.x + (s * a.r) / 1.4, a.z)) / (a.r * 1.43)), (gz += (s * natural(a.x, a.z + (s * a.r) / 1.4)) / (a.r * 1.43)))
  const much = min(0.4, 0.09 / (hypot(gx, gz) || 1))
  f.flat = [a.x, a.z, a.r, y / n, gx * much, gz * much].map((v, i) => +v.toFixed(i < 4 ? 1 : 3))
  delete f.way
  if (best && best.cost < 130) {
    const from = best.way.findIndex(([x, z]) => hypot(x - best.x, z - best.z) > best.w - 3),
      to = best.way.findIndex(([x, z]) => hypot(x - a.x, z - a.z) < a.r - 1)
    if (from >= 0 && to > from) f.way = best.way.slice(from, to + 1).flatMap((p) => p.map((v) => +v.toFixed(1)))
  }
  console.log(`${asked} ${f.id}: ${f.way ? `a track of ${f.way.length} m` : 'no track'}, ${round(hypot(gx, gz) * 100)} % steep before`)
}
writeFileSync(file(`finds/${asked}.json`), `${JSON.stringify(finds, null, 1)}\n`)
