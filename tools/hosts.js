// Finds a place beside the painted board of a village for whoever lives there and waits for a visitor, and writes it into public/finds/<id>.json:
//   node tools/hosts.js <id>
// A board has `host` with a name, and gets it back as { name, x, z, yaw }.
import { readFileSync, writeFileSync } from 'node:fs'
const [, , asked] = process.argv
process.env.AREAS = asked
const { about, bring, height, inHouse, planned, world } = await import('../test/ground.js'),
  W = await import('../public/ways.js')
const { abs, atan2, cos, hypot, max, min, round, sin } = Math,
  file = new URL(`../public/finds/${asked}.json`, import.meta.url),
  finds = JSON.parse(readFileSync(file, 'utf8')),
  queues = [...Object.values(about.ways.queues).flatMap((q) => q.pts), ...planned.lifts.flatMap((l) => l.ends.map((e) => [e.x, e.z]))],
  doors = [
    ...planned.lifts.flatMap((l) => (l.cable ? l.ends.map((e) => W.doorOf([e.lane])) : [W.doorOf(l.lanes)])),
    ...planned.trains.stations.filter((s) => s.reach.length).map((s) => W.doorOf([s.lane], true)),
  ]
const free = (x, z) =>
  world.clear(x, z, 1.6) &&
  !inHouse(x, z, 1.8) &&
  max(abs(height(x + 2, z) - height(x - 2, z)), abs(height(x, z + 2) - height(x, z - 2))) / 4 < 0.16 &&
  min(...queues.map(([a, b]) => hypot(a - x, b - z))) > 10 &&
  doors.every((d) => hypot(d.x - x, d.z - z) > 28)
for (const f of finds.filter((f) => f.host)) {
  const name = f.host.name || f.host
  await bring(f.x, f.z)
  let best = null
  for (const far of [3.4, 4.2, 5, 6.5, 8])
    for (const s of [1, -1])
      for (const v of [1.2, 0, 2.6, 4]) {
        // The front of the board is at (-sin, -cos), and `v` metres before it one can look at both.
        const x = f.x + s * far * cos(f.yaw) - v * sin(f.yaw),
          z = f.z - s * far * sin(f.yaw) - v * cos(f.yaw)
        // They look out over the snow before the board, where whoever reads it stands.
        const [a, b] = [f.x - 5 * sin(f.yaw), f.z - 5 * cos(f.yaw)]
        if (!best && free(x, z)) best = { name, x: round(x * 10) / 10, z: round(z * 10) / 10, yaw: round(atan2(a - x, b - z) * 100) / 100 }
      }
  if (best) f.host = best
  else delete f.host
  console.log(asked, f.town, best ? `${best.x}, ${best.z}` : 'no place')
}
writeFileSync(file, `${JSON.stringify(finds, null, 1)}\n`)
