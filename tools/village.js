// Fits the houses of an area to the ground, moves the ones that stand in the way or takes them away, and works out where the poles
// and the signposts go. It reads the chunks, area.json, ways.json and roads.bin in public/<area>, and writes village.bin there. The houses are those of
// tools/buildings/<area>.bin, or those of the chunks if nobody has made that:
//   node tools/ways.js <area> && node tools/roads.js <area> && node tools/village.js <area>
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { apart, boards, KIND, pack, poles } from '../public/houses.js'
import { coarse as far } from '../public/maps.js'
import { readRoads } from '../public/roads.js'
import { buildings, chunks, openArea } from './open.js'
import { CROWDED, LANDMARKS } from './landmarks.js'
import { rooms } from './rooms.js'
import { paving, settle, stakes, waymarks } from './streets.js'
const opened = await openArea(...process.argv.slice(2)),
  { place, dir, read, about: area, maps } = opened,
  { runs, lifts } = area,
  found = []
const chunk = await chunks(opened, ({ height, houses }) => (found.push(...houses), height)),
  { list, level, tops } = rooms(area, maps, place.stops),
  { roads, routes } = await readRoads(read('roads.bin')),
  paved = paving(roads),
  // The stations stand on level ground, and the roads are level from side to side. The houses next to them have to reach that.
  height = (x, z) => level(x, z, paved.level(x, z, chunk(x, z)(x, z))),
  coarse = far([maps.near, maps.rim]),
  // Where a rope is so low that a pole or a signpost would be in the way.
  low = list.filter((b) => b.under === undefined || b.under < height(b.x, b.z) + 5)
// A building where a lift ends is its station, and the game has one of its own there.
const ends = area.lifts.flatMap((l) => [l.points[0], l.points.at(-1)]),
  real = buildings(place.id),
  at = new Set(real?.filter((b) => ends.some(([x, , z]) => apart(b, x, z) < 4)).map((b) => b.of)),
  famous = new Set(real?.filter((b) => [...(LANDMARKS[place.id] || []), ...(CROWDED[place.id] || [])].some(([x, z]) => apart(b, x, z) <= 0)).map((b) => b.of)),
  survey = real?.filter((b) => !famous.has(b.of)).map((b) => (at.has(b.of) ? { ...b, kind: KIND.station } : b)) || found
const { houses, count } = settle(survey, { runs, rooms: list, roads: paved, height })
for (const h of houses) h.far = coarse(h.x, h.z) - h.y
const solid = [...houses, ...low],
  signs = boards(runs, lifts, solid, height, tops, paved.busy),
  marks = waymarks(routes, houses, [...low, ...signs.map((s) => ({ ...s, w: 5, d: 2 }))], runs, height, paved.busy),
  about = pack({
    houses,
    poles: [...poles(runs, solid, paved.busy), ...stakes(routes, solid, runs, paved.busy)],
    signs: [...signs, ...marks],
  }),
  bytes = zlib.deflateSync(JSON.stringify(about), { level: 9 })
fs.writeFileSync(path.join(dir, 'village.bin'), bytes)
if (famous.size) console.log(`${famous.size} landmarks and buildings in the way left out`)
console.log(
  `${houses.length} houses, ${about.poles[0].length} poles, ${signs.length} + ${marks.length} signposts, ${bytes.length} bytes`,
)
console.log(
  `${count.moved} houses have moved and ${count.smaller} are smaller, ${count.lower} lower. Left out: ${count.station} stations, ${count.lift} at the lifts and the railway, ${count.run} on runs, ${count.road} on roads and ${count.house} in other houses`,
)
