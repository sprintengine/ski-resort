// Fits the houses of an area to the ground, takes away the ones that stand in the way, and works out where the poles and the
// signposts go. It reads the chunks and area.json in public/<area>, and writes village.bin there:
//   node tools/village.js <area> [folder]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { AREAS } from '../public/areas.js'
import { apart, atlas, boards, dots, fit, KIND, pack, poles, rise } from '../public/houses.js'
import { coarse as far } from '../public/maps.js'
import { nearest, pieces, SIZE, unpack, unpackFar } from '../public/unpack.js'
import { meets, rooms } from './rooms.js'
const [id, folder] = process.argv.slice(2),
  place = AREAS.find((a) => a.id === id && a.data)
if (!place) throw new Error(`public/areas.js has no area called ${id} with ground of its own`)
const dir = folder || new URL(`../public/${id}`, import.meta.url).pathname,
  read = (name) => fs.readFileSync(path.join(dir, name)),
  area = JSON.parse(read('area.json')),
  { runs, lifts, west, north } = area,
  maps = await unpackFar(read('far.bin'))
const chunks = new Map(),
  found = []
for (const [c, r] of pieces(area)) {
  const { height, houses } = await unpack(read(`${c}_${r}.bin`), c, r, area)
  chunks.set(`${c}_${r}`, height)
  found.push(...houses)
}
const survey = (x, z) => chunks.get(nearest(area, Math.floor((x - west) / SIZE), Math.floor((z - north) / SIZE)).join('_'))(x, z)
const { list, level } = rooms(area, maps, place.stops),
  // The stations stand on level ground, and the houses next to them have to reach it.
  height = (x, z) => level(x, z, survey(x, z)),
  coarse = far([maps.near, maps.rim])
const taken = atlas(list, 32, (b) => Math.hypot(b.w, b.d) / 2 + 30),
  // Where a rope is so low that a pole or a signpost would be in the way.
  low = list.filter((b) => b.under === undefined || b.under < height(b.x, b.z) + 5),
  wide = atlas(dots(runs, 2), 32, (p) => p.w + 60),
  gone = { lift: 0, run: 0 }
const houses = found
  .map((b) => fit(b, height))
  .filter((h) => {
    const top = h.y + h.wall + rise(h) + 2
    if (h.kind === KIND.station || taken.at(h.x, h.z).some((b) => !(b.under > top) && meets(h, b))) return void gone.lift++
    // The roof hangs a metre over the walls.
    if (wide.at(h.x, h.z).some((p) => apart(h, p.x, p.z) < p.w + 1)) return void gone.run++
    return true
  })
for (const h of houses) h.far = coarse(h.x, h.z) - h.y
const solid = [...houses, ...low]
const about = pack({ houses, poles: poles(runs, solid), signs: boards(runs, lifts, solid, height) }),
  bytes = zlib.deflateSync(JSON.stringify(about), { level: 9 })
fs.writeFileSync(path.join(dir, 'village.bin'), bytes)
console.log(`${houses.length} houses, ${about.poles[0].length} poles, ${about.signs.length} signposts, ${bytes.length} bytes`)
console.log(`left out: ${gone.lift} at the lifts and the railway and ${gone.run} on runs`)
