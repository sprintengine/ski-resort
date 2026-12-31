// Finds where the roads of a mountain leave the map, and prints a line for public/ends.js, where a finish stands over the road:
//   node tools/ends.js <id>
import { existsSync, readFileSync } from 'node:fs'
const [, , asked] = process.argv
process.env.AREAS = asked
const { about, bring, height, inHouse } = await import('../test/ground.js'),
  { readRoads } = await import('../public/roads.js')
const { hypot, atan2, round, abs, cos, sin } = Math,
  IN = 60, // metres before the end that a finish stands
  APART = 900, // metres between two of them
  MOST = 4,
  file = new URL(`../public/${asked}/roads.bin`, import.meta.url)
// The same rectangle with a corner missing that public/stream.js keeps everybody in.
const { west, north, chunk, columns, rows, first = 0, deep = 0 } = about,
  RIM = 40,
  far = [west + first * chunk + RIM, west + columns * chunk - RIM, north + RIM, north + rows * chunk - RIM],
  on = (x, z) => x >= far[0] && x <= far[1] && z >= far[2] && z <= far[3] && (x >= west + RIM || z <= north + deep * chunk - RIM)
const roads = existsSync(file) ? (await readRoads(readFileSync(file))).roads : [],
  // How far a place is from the end of the map, as far as `IN` can tell.
  inside = (x, z) => [-IN, 0, IN].every((a) => [-IN, 0, IN].every((b) => on(x + a, z + b))),
  found = []
for (const r of roads)
  for (let i = 1; i < r.points.length; i++) {
    let [a, b] = [r.points[i - 1], r.points[i]]
    if (r.w < 3.4 || inside(a[0], a[2]) === inside(b[0], b[2])) continue
    if (!inside(a[0], a[2])) [a, b] = [b, a]
    if (hypot(a[0] - b[0], a[2] - b[2]) < 0.1) continue
    // Somebody has to be able to go on along the road, so it may not be steep there.
    await bring(a[0], a[2])
    // Whoever comes along the road from inside looks at its front.
    const yaw = atan2(b[0] - a[0], b[2] - a[2]),
      side = (s) => [a[0] + s * cos(yaw), a[2] - s * sin(yaw)],
      y = height(a[0], a[2]),
      half = r.w / 2 + 1.6
    if ([-half, half].some((s) => abs(height(...side(s)) - y) > 0.9 || inHouse(...side(s), 1.5))) continue
    found.push({ x: a[0], z: a[2], yaw, w: r.w, y })
  }
const put = async (x, z, yaw, w) => {
  await bring(x, z)
  const y = height(x, z),
    side = (s) => [x + s * cos(yaw), z - s * sin(yaw)],
    half = w / 2 + 1.6
  if (y < 2 || [-half, half].some((s) => abs(height(...side(s)) - y) > 0.9 || inHouse(...side(s), 1.5))) return
  found.push({ x, z, yaw, w, y })
}
// A road may stop a little before the end of the map, which is as good.
const rim = (x, z) => [x - far[0], far[1] - x, z - far[2], far[3] - z],
  out = (x, z) => [-Math.PI / 2, Math.PI / 2, Math.PI, 0][rim(x, z).indexOf(Math.min(...rim(x, z)))]
if (!found.length)
  for (const r of roads)
    for (const [i, j] of [
      [0, 3],
      [r.points.length - 1, r.points.length - 4],
    ]) {
      const [a, b] = [r.points[i], r.points[j]]
      if (r.w >= 3.4 && b && on(a[0], a[2]) && Math.min(...rim(a[0], a[2])) < 260 && Math.min(...rim(a[0], a[2])) < Math.min(...rim(b[0], b[2])))
        await put(a[0], a[2], atan2(a[0] - b[0], a[2] - b[2]), r.w)
    }
// Where no road goes out it stands in the lowest place along the end, which is the way that a valley or a glacier takes.
if (!found.length) {
  const edge = []
  for (let k = 0; k <= 1; k += 0.004)
    for (const [x, z] of [
      [far[0] + IN, far[2] + IN + k * (far[3] - far[2] - 2 * IN)],
      [far[1] - IN, far[2] + IN + k * (far[3] - far[2] - 2 * IN)],
      [far[0] + IN + k * (far[1] - far[0] - 2 * IN), far[2] + IN],
      [far[0] + IN + k * (far[1] - far[0] - 2 * IN), far[3] - IN],
    ])
      if (inside(x, z)) edge.push([x, z])
  for (const p of edge) p.push(height(...p))
  edge.sort((a, b) => a[2] - b[2])
  for (const [x, z] of edge) if (found.length < 3 && found.every((o) => hypot(o.x - x, o.z - z) > APART)) await put(x, z, out(x, z), 8)
}
// The widest road first, and of those the one that lies lowest, because that is where the valley goes on.
found.sort((a, b) => round(b.w) - round(a.w) || a.y - b.y)
const list = []
for (const f of found) if (list.length < MOST && list.every((o) => hypot(o.x - f.x, o.z - f.z) > APART)) list.push(f)
if (list.length)
  console.log(
    `  ${asked}: [${list.map((f) => `[${round(f.x * 10) / 10}, ${round(f.z * 10) / 10}, ${round((((f.yaw + 9.42478) % 6.28319) - 3.14159) * 100) / 100}, ${round((f.w + 3.2) * 10) / 10}]`).join(', ')}],`,
  )
