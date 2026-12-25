// Fits the houses of the valley to the ground, takes away the ones that stand in the way, and works out where the poles and the
// signposts go. It reads the chunks and area.json in public/wengen, and writes village.bin there:
//   node tools/village.js [folder]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { apart, atlas, boards, dots, fit, KIND, pack, poles } from '../public/houses.js'
import { COLUMNS, NORTH, ROWS, SIZE, unpack, unpackFar, WEST } from '../public/unpack.js'
const dir = process.argv[2] || new URL('../public/wengen', import.meta.url).pathname,
  read = (name) => fs.readFileSync(path.join(dir, name)),
  { runs, lifts, rail } = JSON.parse(read('area.json')),
  { near } = await unpackFar(read('far.bin'))
const chunks = new Map(),
  found = []
for (let c = 0; c < COLUMNS; c++)
  for (let r = 0; r < ROWS; r++) {
    if (!fs.existsSync(path.join(dir, `${c}_${r}.bin`))) continue
    const { height, houses } = await unpack(read(`${c}_${r}.bin`), c, r)
    chunks.set(`${c}_${r}`, height)
    found.push(...houses)
  }
const height = (x, z) =>
  chunks.get(
    [(x - WEST) / SIZE, (z - NORTH) / SIZE]
      .map((v, k) => Math.max(0, Math.min((k ? ROWS : COLUMNS) - 1, Math.floor(v))))
      .join('_'),
  )(x, z)
const coarse = (x, z) => {
  const u = (x - near.x) / near.cell,
    v = (z - near.z) / near.cell,
    i = (v | 0) * near.w + (u | 0),
    a = u % 1,
    b = v % 1,
    { H, w } = near
  return (H[i] * (1 - a) + H[i + 1] * a) * (1 - b) + (H[i + w] * (1 - a) + H[i + w + 1] * a) * b
}
// The stations are built by the lifts and the railway, and people queue behind them. Nothing else may stand there, or on a run.
// These are metres round the bottom and the top of each kind of lift.
const ROOM = { chair: [32, 18], gondola: [32, 18], cable: [28, 28], drag: [32, 18] },
  stations = [
    ...lifts.flatMap(({ kind, points: p }) => [p[0], p.at(-1)].map(([x, , z], i) => ({ x, z, r: ROOM[kind][i] }))),
    ...rail.stations.map(({ x, z }) => ({ x, z, r: 24 })),
  ],
  wide = atlas(dots(runs, 2), 32, (p) => p.w + 60),
  gone = { station: 0, run: 0 }
const houses = found
  .filter((b) => {
    if (b.kind === KIND.station || stations.some((s) => apart(b, s.x, s.z) < s.r)) return void gone.station++
    // The roof hangs a metre over the walls.
    if (wide.at(b.x, b.z).some((p) => apart(b, p.x, p.z) < p.w + 1)) return void gone.run++
    return true
  })
  .map((b) => fit(b, height))
for (const h of houses) h.far = coarse(h.x, h.z) - h.y
const about = pack({ houses, poles: poles(runs, houses), signs: boards(runs, lifts, houses, height) }),
  bytes = zlib.deflateSync(JSON.stringify(about), { level: 9 })
fs.writeFileSync(path.join(dir, 'village.bin'), bytes)
console.log(`${houses.length} houses, ${about.poles[0].length} poles, ${about.signs.length} signposts, ${bytes.length} bytes`)
console.log(`left out: ${gone.station} at stations and ${gone.run} on runs`)
