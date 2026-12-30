// Makes the finer map of a famous mountain, which is what everybody sees of it from across the valley. far.bin has a height every 16 m, and its
// slopes are smooth, so a summit such as the Matterhorn would be a plain pyramid from Zermatt, without its ledges and its shoulder. Run it with
//   node tools/fine.js <area> [<folder>/tint.bin]
// after every tool that changes the chunks. `fine` in public/areas.js says where the square begins, how long its sides are and how far apart its
// heights stand: [west, north, size, cell]. It reads the chunks and writes fine.bin, one zlib stream like far.bin but with only one map:
// the number 0x454e4946 and 4 zeros, then the columns and the rows (2 bytes each), five floats as in far.bin, zeros up to byte 64, and the heights.
// After those come three numbers from 0 to 15 for each dot, one byte each and one sort after the other: how much rock shows, how warm its colour is and how
// light. They are in tint.bin, which tools/tint.py makes from satellite pictures. Without that file they stay as they are in the last fine.bin.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { CELL } from '../public/unpack.js'
import { chunks, openArea } from './open.js'

const { max, min, round } = Math
const STEP = 1 / 8 // metres
export async function fine(id, folder, tint) {
  const { place, about, read } = await openArea(id, folder)
  if (!place.fine) throw new Error(`public/areas.js has no \`fine\` for ${id}`)
  const [west, north, size, cell] = place.fine,
    n = size / cell,
    at = await chunks({ about, read }, (c) => c.height),
    H = new Float64Array(n * n)
  let low = Infinity
  for (let i = 0; i < H.length; i++) {
    const x = west + (i % n) * cell,
      z = north + ((i / n) | 0) * cell
    low = min(low, (H[i] = at(x, z)(x, z)))
  }
  // A named summit keeps its height, wherever between the dots it is.
  for (const p of about.places.filter((p) => p.kind === 'peak')) {
    const c = round((p.x - west) / cell),
      r = round((p.z - north) / cell)
    if (c < 0 || r < 0 || c >= n || r >= n) continue
    let top = -Infinity
    for (let x = p.x - 12; x <= p.x + 12; x += CELL) for (let z = p.z - 12; z <= p.z + 12; z += CELL) top = max(top, at(x, z)(x, z))
    H[r * n + c] = max(H[r * n + c], top)
  }
  const b = Buffer.alloc(64 + 5 * n * n),
    Q = Int32Array.from(H, (h) => round((h - low) / STEP))
  b.writeUInt32LE(0x454e4946, 0)
  b.writeUInt16LE(n, 8)
  b.writeUInt16LE(n, 10)
  ;[west, north, cell, low, STEP].forEach((v, k) => b.writeFloatLE(v, 12 + 4 * k))
  for (let i = 0; i < Q.length; i++) {
    const c = i % n,
      r = i >= n,
      d = Q[i] - ((c ? Q[i - 1] : 0) + (r ? Q[i - n] : 0) - (c && r ? Q[i - n - 1] : 0)),
      v = d >= 0 ? d * 2 : -d * 2 - 1
    if (v > 65535) throw new Error('A step is too high to be kept')
    b[64 + i] = v & 255
    b[64 + n * n + i] = v >> 8
  }
  if (tint.length !== 3 * n * n) throw new Error(`The tint is for another square than ${place.fine}`)
  tint.copy(b, 64 + 2 * n * n)
  return zlib.deflateSync(b, { level: 9 })
}
// The tint in a fine.bin.
export function kept(data) {
  const b = zlib.inflateSync(data),
    n = b.readUInt16LE(8)
  return b.subarray(64 + 2 * n * n)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, from] = process.argv.slice(2),
    file = new URL(`../public/${id}/fine.bin`, import.meta.url),
    data = await fine(id, undefined, from ? fs.readFileSync(from) : kept(fs.readFileSync(file)))
  fs.writeFileSync(file, data)
  console.log(`fine.bin ${data.length}`)
}
