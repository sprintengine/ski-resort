// Fits the houses of the valley to the ground, moves the ones that stand in the way or takes them away, and works out where the poles
// and the signposts go. It reads the chunks, area.json, ways.json and roads.bin in public/wengen, and writes village.bin there:
//   node tools/ways.js && node tools/roads.js [folder] && node tools/village.js [folder]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { boards, pack, poles } from '../public/houses.js'
import { coarse as far } from '../public/maps.js'
import { readRoads } from '../public/roads.js'
import { COLUMNS, FIRST, nearest, NORTH, ROWS, SIZE, unpack, unpackFar, WEST } from '../public/unpack.js'
import { rooms } from './rooms.js'
import { paving, settle, stakes, waymarks } from './streets.js'
const dir = process.argv[2] || new URL('../public/wengen', import.meta.url).pathname,
  read = (name) => fs.readFileSync(path.join(dir, name)),
  area = { ...JSON.parse(read('area.json')), ways: JSON.parse(read('ways.json')) },
  { runs, lifts } = area,
  maps = await unpackFar(read('far.bin'))
const chunks = new Map(),
  found = []
for (let c = FIRST; c < COLUMNS; c++)
  for (let r = 0; r < ROWS; r++) {
    if (!fs.existsSync(path.join(dir, `${c}_${r}.bin`))) continue
    const { height, houses } = await unpack(read(`${c}_${r}.bin`), c, r)
    chunks.set(`${c}_${r}`, height)
    found.push(...houses)
  }
const survey = (x, z) => chunks.get(nearest(Math.floor((x - WEST) / SIZE), Math.floor((z - NORTH) / SIZE)).join('_'))(x, z)
const { list, level, tops } = rooms(area, maps),
  { roads, routes } = await readRoads(read('roads.bin')),
  paved = paving(roads),
  // The stations stand on level ground, and the roads are level from side to side. The houses next to them have to reach that.
  height = (x, z) => level(x, z, paved.level(x, z, survey(x, z))),
  coarse = far([maps.near, maps.rim]),
  // Where a rope is so low that a pole or a signpost would be in the way.
  low = list.filter((b) => b.under === undefined || b.under < height(b.x, b.z) + 5)
const { houses, count } = settle(found, { runs, rooms: list, roads: paved, height })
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
console.log(
  `${houses.length} houses, ${about.poles[0].length} poles, ${signs.length} + ${marks.length} signposts, ${bytes.length} bytes`,
)
console.log(
  `${count.moved} houses have moved and ${count.smaller} are smaller. Left out: ${count.station} stations, ${count.lift} at the lifts and the railway, ${count.run} on runs, ${count.road} on roads and ${count.house} in other houses`,
)
