// Moves the pubs of an area that have lost their place because the houses round them have changed, each to the nearest spot in front of
// a house that has room for it, and writes them into public/pubs.js. test/pubs.test.js says what a spot needs. Those that still fit stay:
//   node tools/pubs.js <area>
import fs from 'node:fs'
const area = process.argv[2],
  file = new URL('../public/pubs.js', import.meta.url)
globalThis.location = new URL(`http://x/?area=${area}`)
const { about, bring, height, inHouse, planned, village, world } = await import('../test/ground.js'),
  { AREAS } = await import('../public/areas.js'),
  { GUESTS, POSTS, PUBS, spot, TABLES } = await import('../public/pubs.js'),
  { readRoads } = await import('../public/roads.js'),
  { dots, atlas } = await import('../public/houses.js'),
  { paving } = await import('./streets.js')
const { hypot, abs, PI, sin, cos } = Math,
  { roads, routes } = await readRoads(fs.readFileSync(new URL(`../public/${area}/roads.bin`, import.meta.url))),
  { busy } = paving(roads),
  { starts } = AREAS.find((a) => a.id === area),
  lanes = [...Object.values(about.ways.queues).flatMap((q) => q.pts), ...planned.lifts.flatMap((l) => l.ends.map((e) => [e.x, e.z]))],
  runs = atlas(dots(about.runs, 2), 32, (p) => p.w + 2),
  walks = atlas(dots(routes.map((r) => ({ points: r.points.map(([x, z]) => [x, z, 2.2]) })), 1), 32, (p) => p.w + 1),
  rails = (about.rail?.lines || []).flatMap((l) => l.points || []),
  near = (list, x, z) => list.some((p) => hypot(p.x - x, p.z - z) < p.w + 0.4)
const taken = [],
  all = [...TABLES, ...GUESTS, ...POSTS]
const room = (p) => {
  if (![3, 4, 5, 6, 7, 8].some((back) => inHouse(...spot(p, 0, -back), 0))) return false
  if (abs(height(p.x, p.z) - p.y) > 0.25) return false
  for (const [u, v] of all) {
    const [x, z] = spot(p, u, v)
    if (inHouse(x, z, 0.45) || !world.clear(x, z, 0.45) || abs(height(x, z) - p.y) > 0.8 || busy(x, z, 0.55)) return false
    if (near(runs.at(x, z), x, z) || near(walks.at(x, z), x, z)) return false
  }
  return (
    !lanes.some(([x, z]) => hypot(x - p.x, z - p.z) < 20.5) &&
    ![...village.signs, ...starts].some((o) => hypot(o.x - p.x, o.z - p.z) < 12.2) &&
    !rails.some((q) => hypot(q[0] - p.x, q[2] - p.z) < 7.2) &&
    !taken.some((o) => hypot(o.x - p.x, o.z - p.z) < 15)
  )
}
const seen = (x, z, yaw) => ({ x: +x.toFixed(1), y: +height(x, z).toFixed(1), z: +z.toFixed(1), yaw: +yaw.toFixed(2) })
let text = fs.readFileSync(file, 'utf8'),
  moved = 0
const old = PUBS[area] || [],
  stay = []
for (const p of old) {
  await bring(p.x, p.z)
  if (room(p)) taken.push(p), stay.push(p)
}
for (const p of old) {
  if (stay.includes(p)) continue
  await bring(p.x, p.z)
  let to = null
  for (let r = 0; r <= 90 && !to; r += 1)
    for (let i = 0; i < Math.max(1, r * 4) && !to; i++) {
      const t = (i / Math.max(1, r * 4)) * 2 * PI
      for (let k = 0; k < 24 && !to; k++) {
        const q = seen(p.x + r * sin(t), p.z + r * cos(t), Math.atan2(sin(p.yaw + (k * PI) / 12), cos(p.yaw + (k * PI) / 12)))
        if (room(q)) to = { ...q, r }
      }
    }
  if (!to) {
    console.log(`${p.name}: there is no room within 90 m`)
    continue
  }
  const line = new RegExp(`\\{ x: ${p.x.toFixed(1)}, y: ${p.y.toFixed(1)}, z: ${p.z.toFixed(1)}, yaw: [-\\d.]+ \\}`)
  if (!line.test(text)) throw new Error(`${p.name} is not in public/pubs.js`)
  text = text.replace(line, `{ x: ${to.x.toFixed(1)}, y: ${to.y.toFixed(1)}, z: ${to.z.toFixed(1)}, yaw: ${to.yaw.toFixed(2)} }`)
  taken.push(to)
  moved++
  console.log(`${p.name} has moved ${to.r} m`)
}
fs.writeFileSync(file, text)
console.log(`${area}: ${stay.length} pubs stay and ${moved} have moved`)
