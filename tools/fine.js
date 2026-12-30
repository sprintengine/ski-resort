// Makes the finer map of a famous mountain, which is what everybody sees of it from across the valley. far.bin has a height every 16 m, and its
// slopes are smooth, so a summit such as the Matterhorn would be a plain pyramid from Zermatt, without its ledges and its shoulder. Run it with
//   node tools/fine.js <area> [<folder>]
// after every tool that changes the chunks. `fine` in public/areas.js says where the square begins, how long its sides are and how far apart its
// heights stand: [west, north, size, cell]. It reads the chunks and writes fine.bin, one zlib stream like far.bin but with only one map:
// the number 0x454e4946 and 4 zeros, then the columns and the rows (2 bytes each), five floats as in far.bin, zeros up to byte 64, and the heights.
// After those come three numbers from 0 to 15 for each dot, one byte each and one sort after the other: how much rock shows, how warm its colour is and how
// light. They are in <folder>/tint.bin, which tools/tint.py makes from satellite pictures. Where the square goes beyond the chunks, its heights are in
// <folder>/land.bin, from tools/beyond.py. Without a folder all of these stay as they are in the last fine.bin.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { CELL, pieces, SIZE, unpackFine } from '../public/unpack.js'
import { chunks, openArea } from './open.js'

const { hypot, max, min, round } = Math
const BLEND = 600 // metres beyond the chunks over which the other heights take over
// `land` are heights above the sea for the whole square, and `last` whether they are those of the last fine.bin, which fit already.
export async function fine(id, folder, { tint, land, last }) {
  const { place, about, read } = await openArea(id, folder)
  if (!place.fine) throw new Error(`public/areas.js has no \`fine\` for ${id}`)
  const [west, north, size, cell] = place.fine,
    n = size / cell,
    STEP = cell < 8 ? 1 / 8 : 1 / 4, // metres
    at = await chunks({ about, read }, (c) => c.height),
    H = new Float64Array(n * n),
    parts = pieces(about).map(([c, r]) => [about.west + c * SIZE, about.north + r * SIZE]),
    [x0, z0, x1, z1] = [min(...parts.map((p) => p[0])), min(...parts.map((p) => p[1])), max(...parts.map((p) => p[0])) + SIZE - CELL, max(...parts.map((p) => p[1])) + SIZE - CELL],
    held = (v, a, b) => max(a, min(b, v)),
    // The other heights at a place, between the four dots round it.
    other = (x, z) => {
      const u = held((x - west) / cell, 0, n - 1.001),
        v = held((z - north) / cell, 0, n - 1.001),
        i = (v | 0) * n + (u | 0),
        [s, t] = [u % 1, v % 1]
      return (land[i] * (1 - s) + land[i + 1] * s) * (1 - t) + (land[i + n] * (1 - s) + land[i + n + 1] * s) * t - about.base
    }
  let low = Infinity
  for (let i = 0; i < H.length; i++) {
    const x = west + (i % n) * cell,
      z = north + ((i / n) | 0) * cell
    const cx = held(x, x0, x1),
      cz = held(z, z0, z1),
      away = hypot(x - cx, z - cz)
    if (away && !land) throw new Error('The square goes beyond the chunks: run tools/beyond.py first')
    // The two surveys may differ by a few metres, which is spread over the first part of what lies beyond.
    if (!away) H[i] = at(x, z)(x, z)
    else H[i] = land[i] - about.base + (last || away >= BLEND ? 0 : (at(cx, cz)(cx, cz) - other(cx, cz)) * (1 - away / BLEND))
    low = min(low, H[i])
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
// What a fine.bin has that is not in the chunks. `base` is that of area.json.
export async function kept(data, base) {
  const b = zlib.inflateSync(data),
    { H } = await unpackFine(data),
    n = b.readUInt16LE(8)
  return { tint: b.subarray(64 + 2 * n * n), land: Float64Array.from(H, (h) => h + base), last: true }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, from] = process.argv.slice(2),
    file = new URL(`../public/${id}/fine.bin`, import.meta.url),
    has = (name) => from && fs.existsSync(`${from}/${name}`) && fs.readFileSync(`${from}/${name}`),
    land = has('land.bin'),
    { base } = JSON.parse(fs.readFileSync(new URL('area.json', file))),
    old = fs.existsSync(file) ? await kept(fs.readFileSync(file), base) : {},
    data = await fine(id, undefined, { ...old, ...(from && { tint: has('tint.bin') || old.tint }), ...(land && { land: new Float32Array(new Uint8Array(land).buffer), last: false }) })
  fs.writeFileSync(file, data)
  console.log(`${id}/fine.bin ${data.length}`)
}
