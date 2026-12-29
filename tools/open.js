// Opens the folder of an area for the tools here. They all take the area first, and then a folder if it is not public/<area>:
//   node tools/village.js wengen
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { nearest, pieces, SIZE, unpack, unpackFar } from '../public/unpack.js'

// `place` is the area in public/areas.js, `about` is its area.json with `ways`, which is ways.json if that has been made, and `maps` are
// the two maps in far.bin.
export async function openArea(id, folder) {
  const place = AREAS.find((a) => a.id === id && a.data)
  if (!place) throw new Error(`public/areas.js has no area called ${id} with ground of its own`)
  const dir = folder || fileURLToPath(new URL(`../public/${id}`, import.meta.url)),
    read = (name) => fs.readFileSync(path.join(dir, name)),
    about = JSON.parse(read('area.json')),
    ways = fs.existsSync(path.join(dir, 'ways.json')) && JSON.parse(read('ways.json'))
  return { place, dir, read, about: { ...about, ways }, maps: await unpackFar(read('far.bin')) }
}
// The real buildings of an area as boxes, if tools/buildings.py has written them. Those with the same `of` are parts of one building.
export function buildings(id) {
  const file = fileURLToPath(new URL(`buildings/${id}.bin`, import.meta.url))
  if (!fs.existsSync(file)) return null
  const [of, x, z, w, d, a, h, kind, hotel] = JSON.parse(zlib.inflateSync(fs.readFileSync(file)))
  let one = 0
  return of.map((more, i) => ({
    ...{ of: (one += more), x: x[i] / 8, z: z[i] / 8, w: w[i] / 32, d: d[i] / 32 },
    ...{ a: (a[i] / 65536) * 2 * Math.PI, h: h[i] / 16, kind: kind[i], hotel: !!hotel[i] },
  }))
}
// The chunks of an area, or only those that `wanted` names as `<column>_<row>`. `keep` says what to remember of each of them. The answer
// gives what was kept of the chunk at a place, or of the one that is nearest to it.
export async function chunks({ about, read }, keep, wanted) {
  const { west, north } = about,
    all = new Map()
  for (const [c, r] of pieces(about)) if (!wanted || wanted.has(`${c}_${r}`)) all.set(c * 1000 + r, keep(await unpack(read(`${c}_${r}.bin`), c, r, about)))
  let last = [] // most questions are about the chunk that the one before was about
  return (x, z) => {
    const c = Math.floor((x - west) / SIZE),
      r = Math.floor((z - north) / SIZE)
    if (last[0] !== c || last[1] !== r) {
      const [i, j] = nearest(about, c, r)
      last = [c, r, all.get(i * 1000 + j)]
    }
    return last[2]
  }
}
