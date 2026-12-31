// The fine ground of a real place, as the worker makes it, with only the pieces near by in memory. Shared by the tests that need it.
import { existsSync, readFileSync } from 'node:fs'
import './here.js'
const { area, AREAS } = await import('../public/areas.js'),
  { atlas, inside, readVillage, solids } = await import('../public/houses.js'),
  { coarse } = await import('../public/maps.js'),
  { plan, stand } = await import('../public/rides.js'),
  { cleared, level } = await import('../public/ropeway.js'),
  { unpack, unpackFar, unpackRock } = await import('../public/unpack.js'),
  { tread } = await import('../public/tow.js'),
  { floored, open, shape } = await import('../public/parks.js'),
  { obstacles } = await import('../public/world.js'),
  { crevasses } = await import('../public/crevasse.js'),
  { lay, press } = await import('../public/apron.js')

const { data, west, north, stops } = area().data ? area() : AREAS.find((a) => a.data),
  LONG = 512,
  file = (name) => readFileSync(new URL(`../public/${data}${name}`, import.meta.url)),
  maps = await unpackFar(file('far.bin'))
export const bare = area().seen ? coarse(await unpackRock(file('rock.bin'))) : undefined
export const parks = existsSync(new URL(`../public/${data}parks.json`, import.meta.url)) ? JSON.parse(file('parks.json')) : []
export const about = { ...JSON.parse(file('area.json')), ways: JSON.parse(file('ways.json')), parks },
  far = coarse([maps.near, maps.rim]),
  edge = [west + about.first * LONG + 40, west + about.columns * LONG - 40, north + 40, north + about.rows * LONG - 40],
  planned = plan({ ...about, stops, edge }, far)
const finds = new URL(`../public/finds/${area().id}.json`, import.meta.url)
if (existsSync(finds)) lay(planned.stands, JSON.parse(readFileSync(finds, 'utf8')), area().wild)

export const cracks = crevasses(about.crevasses)
// How many of them are in memory at once, and which trees stand there. A tool may want more of the one and fewer of the other.
let keep = 24,
  stands = () => true
export const holds = (n, trees) => void ([keep, stands] = [n, trees])
const pieces = new Map(),
  at = (v, from) => Math.floor((v - from) / LONG)
export async function bring(x, z) {
  for (let r = at(z - 150, north); r <= at(z + 150, north); r++)
    for (let c = at(x - 150, west); c <= at(x + 150, west); c++) {
      const key = `${c}_${r}`
      if (c < about.first || c >= about.columns || r < 0 || r >= about.rows) continue // nothing lies beyond the edge of the map
      const had = pieces.get(key)
      if (had) {
        // The ones that were used last are kept.
        pieces.delete(key)
        pieces.set(key, had)
        continue
      }
      const { H, trees } = await unpack(file(`${key}.bin`), c, r, about),
        [x0, z0] = [west + c * LONG, north + r * LONG],
        raw = H.slice(),
        pads = planned.pads.filter((p) => p.x > x0 - 60 && p.z > z0 - 60 && p.x < x0 + LONG + 60 && p.z < z0 + LONG + 60)
      for (let i = 0; pads.length && i < H.length; i++)
        H[i] = level(pads, x0 + ((i % 264) - 4) * 2, z0 + (Math.floor(i / 264) - 4) * 2, H[i])
      cracks.carve(H, 264, 2, x0 - 8, z0 - 8)
      press(planned.stands.aprons, H, 264, 2, x0 - 8, z0 - 8)
      tread(planned.stands.tows, H, 264, 2, x0 - 8, z0 - 8)
      shape(parks, H, 264, 2, x0 - 8, z0 - 8)
      const near = planned.stands.clear.filter((c) => c.x + c.r > x0 && c.z + c.r > z0 && c.x - c.r < x0 + LONG && c.z - c.r < z0 + LONG)
      const wood = Array.from({ length: trees.length / 5 }, (_, i) => Array.from(trees.subarray(i * 5, i * 5 + 5)))
        .filter(([x, , z]) => stands(x, z) && !cleared(near, x, z) && !parks.some((p) => floored(p, x, z)))
        .map(([x, y, z, h]) => [x, level(pads, x, z, y), z, h])
      world.plant(wood)
      pieces.set(key, { H, raw, x0, z0, wood })
      if (pieces.size > keep) {
        const [old, { wood }] = pieces.entries().next().value
        world.fell(wood)
        pieces.delete(old)
      }
    }
}
const pieceAt = (x, z) => pieces.get(`${at(x, west)}_${at(z, north)}`)
const reads = (field) => (x, z) => {
  const p = pieceAt(x, z)
  if (!p) return far(x, z)
  const u = (x - p.x0) / 2 + 4,
    v = (z - p.z0) / 2 + 4,
    i = (v | 0) * 264 + (u | 0),
    [s, t] = [u % 1, v % 1],
    H = p[field]
  return (H[i] * (1 - s) + H[i + 1] * s) * (1 - t) + (H[i + 264] * (1 - s) + H[i + 265] * s) * t
}
export const height = reads('H'), // the snow, and what it was before anything was made level
  survey = reads('raw')
export const world = {
  ...obstacles(),
  runs: about.runs.map((r) => ({ ...r, pts: r.points, w: 8 })),
  edge,
  parks: open(parks),
  height,
  sure: (x, z) => !!pieceAt(x, z),
  piste: () => 1,
  normal(x, z) {
    const u = (height(x - 2, z) - height(x + 2, z)) / 4,
      v = (height(x, z - 2) - height(x, z + 2)) / 4,
      l = 1 / Math.hypot(u, 1, v)
    return [u * l, l, v * l]
  },
}
stand(planned, world)
export const village = await readVillage(file('village.bin'))
const built = atlas(village.houses.flatMap(solids), 32, (b) => b.reach)
world.build(village.houses.flatMap(solids))
export const inHouse = (x, z, r) => built.at(x, z).some((b) => inside(b, x, z, r))
