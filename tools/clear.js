// Takes the bare rock off the way that people ski down a mountain without runs, a few metres to each side of it. The satellites saw some small patches of rock right
// on the line, and nobody can ski over one. Rock further away stays, so the way still goes between it. It changes rock.bin and nothing else, and doing it twice does no harm.
//   node tools/clear.js k2
// Everest has this from tools/ridge.js.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'
import { openArea } from './open.js'

const WAYS = { k2: ['The Bottleneck', 'Abruzzi Spur'] },
  FREE = 13, // metres from the line without any rock, and
  AS_SEEN = 24, // from which on it is as the satellites saw it
  STEP = 17 // rock.bin has sixteen steps from 0 to 255
const { ceil, floor, hypot, max, min, round } = Math
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

const [id] = process.argv.slice(2)
if (!WAYS[id]) throw new Error(`No way is known for ${id}`)
const { about, read } = await openArea(id),
  b = zlib.inflateSync(read('rock.bin')),
  v = new DataView(b.buffer, b.byteOffset, b.length),
  [w, h] = [v.getUint16(8, true), v.getUint16(10, true)],
  [x0, z0, cell] = [0, 1, 2].map((k) => v.getFloat32(12 + k * 4, true)),
  off = new Map(), // how far each dot is from the way, where that is near
  wide = ceil(AS_SEEN / cell)
for (const name of WAYS[id])
  about.downs
    .find((d) => d.name === name)
    .points.forEach(([x, z]) => {
      const [c, r] = [round((x - x0) / cell), round((z - z0) / cell)]
      for (let j = max(0, r - wide); j <= min(h - 1, r + wide); j++)
        for (let i = max(0, c - wide); i <= min(w - 1, c + wide); i++) off.set(j * w + i, min(off.get(j * w + i) ?? Infinity, hypot(x0 + i * cell - x, z0 + j * cell - z)))
    })
let less = 0
for (const [k, d] of off) {
  // Down to a whole step and never up, so that nothing is gained by doing it again.
  const most = floor((255 * smooth(FREE, AS_SEEN, d)) / STEP) * STEP
  if (b[64 + k] <= most) continue
  b[64 + k] = most
  less++
}
fs.writeFileSync(fileURLToPath(new URL(`../public/${id}/rock.bin`, import.meta.url)), zlib.deflateSync(b, { level: 9 }))
console.log(`${less} dots have less rock`)
