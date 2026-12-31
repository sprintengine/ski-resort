// Finds a place for the smallest ski area of a mountain, and prints a line for public/tiny.js:
//   node tools/tiny.js <id>
// It lies beside a road in a valley, far from the lifts and the runs but not too far to go there, where the snow goes up gently behind it.
import { existsSync, readFileSync } from 'node:fs'
const [, , asked] = process.argv
process.env.AREAS = asked
const { about, bring, height, inHouse, planned, world } = await import('../test/ground.js'),
  { readRoads } = await import('../public/roads.js'),
  { LANDMARKS } = await import('../public/landmarks.js'),
  { ENDS } = await import('../public/ends.js'),
  { UP } = await import('../public/tiny.js')
const { abs, atan2, cos, hypot, min, round, sin } = Math,
  read = (name) => new URL(`../public/${name}`, import.meta.url),
  roads = existsSync(read(`${asked}/roads.bin`)) ? (await readRoads(readFileSync(read(`${asked}/roads.bin`)))).roads : [],
  finds = JSON.parse(readFileSync(read(`finds/${asked}.json`), 'utf8')),
  lanes = roads.flatMap((r) => r.points.map(([x, , z]) => [x, z, r.w])),
  runs = [...about.runs, ...(about.downs || [])].flatMap((r) => r.points.filter((_, i) => i % 10 === 0)),
  ends = planned.lifts.flatMap((l) => l.ends.map((e) => [e.x, e.z])),
  others = [...finds, ...(LANDMARKS[asked] || []), ...(ENDS[asked] || []).map(([x, z]) => ({ x, z }))],
  far = (list, x, z) => list.reduce((best, [a, b]) => min(best, hypot(a - x, b - z)), Infinity),
  [x0, x1, z0, z1] = world.edge
const list = []
for (const [a, b, w] of lanes.filter((_, i) => i % 6 === 0)) {
  const run = far(runs, a, b),
    lift = far(ends, a, b)
  if (run < 290 || lift < 350 || min(run, lift) > 2600) continue
  for (let k = 0; k < 8; k++) {
    const [x, z] = [a + (w + 13) * sin((k * Math.PI) / 4), b + (w + 13) * cos((k * Math.PI) / 4)]
    if (x < x0 + 90 || x > x1 - 90 || z < z0 + 90 || z > z1 - 90 || world.play?.(x, z)[0] === null) continue
    if (others.some((o) => hypot(o.x - x, o.z - z) < 160)) continue
    // The best is about 1100 m away: nobody comes past, and it is no journey either.
    list.push({ x, z, cost: abs(min(run, lift) - 1100) })
  }
}
list.sort((a, b) => a.cost - b.cost)
const seen = []
let looked = 0
for (const { x, z } of list) {
  if (looked >= 2500) break
  if (seen.some((o) => hypot(o[0] - x, o[1] - z) < 25)) continue
  seen.push([x, z])
  looked++
  for (const u of [-45, 45]) for (const v of [-45, 45]) await bring(x + u, z + v)
  const y = height(x, z),
    // The way in which it goes up.
    yaw = atan2(height(x + 12, z) - height(x - 12, z), height(x, z + 12) - height(x, z - 12)),
    at = (u, v) => [x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)]
  const rise = (height(...at(3, UP)) - height(...at(3, 2))) / (UP - 2)
  if (rise < 0.07 || rise > 0.32) continue
  const around = lanes.filter(([a, b]) => hypot(a - x, b - z) < 60)
  let good = true
  for (let v = -4; good && v <= UP + 3; v += 3)
    for (const u of [-6, -3, 0, 3, 6, 9]) {
      const p = at(u, v)
      if (v > 3 && u < 0) continue
      if (!world.clear(...p, 1.4) || inHouse(...p, 3) || around.some(([a, b]) => hypot(a - p[0], b - p[1]) < 5)) good = false
    }
  // Under the hut it is nearly level.
  for (const [u, v] of [
    [-5, -2],
    [-1, -2],
    [-5, 3],
    [-1, 3],
    [1, -3],
  ])
    if (abs(height(...at(u, v)) - y) > 0.75) good = false
  if (!good) continue
  console.log(`  ${asked}: [${round(x)}, ${round(z)}, ${round(yaw * 100) / 100}],`)
  process.exit(0)
}
console.error(asked, 'no place, of', looked, 'looked at, of', list.length)
