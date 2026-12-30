// Reads the ground of a real place, such as the files in public/wengen. The bytes are written down in tools/README.md. It needs nothing but a browser or Node.
export const inflate = async (data) =>
  new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
// Each height is stored as how far it is from what the three before it make you expect: all the low bytes, and then the high ones.
function heights(bytes, at, w, h, low, step) {
  const n = w * h,
    q = new Int32Array(n),
    H = new Float32Array(n)
  for (let i = 0, r = 0; r < h; r++)
    for (let c = 0; c < w; c++, i++) {
      const v = bytes[at + i] | (bytes[at + n + i] << 8),
        left = c ? q[i - 1] : 0,
        up = r ? q[i - w] : 0,
        both = c && r ? q[i - w - 1] : 0
      q[i] = left + up - both + ((v >> 1) ^ -(v & 1))
      H[i] = low + q[i] * step
    }
  return H
}
export const SIZE = 512, // metres along a side of a chunk
  CELL = 2, // metres between two heights
  SIDE = 256, // heights along a side, without the edge
  EDGE = 4 // heights that are copied from the neighbours on each side
// The piece of a map that is nearest to a place in its grid, which is the same one if the map has it. The map is a rectangle, and one
// that has grown to the west can miss a corner in the south-west. `map` is its area.json, which says where it begins and ends.
export function nearest(map, c, r) {
  const { first, columns, rows, deep } = map
  c = Math.max(first, Math.min(columns - 1, c))
  r = Math.max(0, Math.min(rows - 1, r))
  if (c < 0 && r >= deep) -c <= r - deep + 1 ? (c = 0) : (r = deep - 1)
  return [c, r]
}
// The names of all of its pieces.
export function pieces({ first, columns, rows, deep }) {
  const all = []
  for (let c = first; c < columns; c++) for (let r = 0; r < (c < 0 ? deep : rows); r++) all.push([c, r])
  return all
}
export const COVER = {
  open: 0,
  piste: 1,
  forest: 2,
  rock: 3,
  water: 4,
  building: 5,
  road: 6,
  rail: 7,
  scree: 8,
  glacier: 9,
}
// One chunk, from the bytes of <column>_<row>.bin. Column 0 and row 0 of its map begin at `west` and `north`.
export async function unpack(data, column, row, { west, north }) {
  const buffer = await inflate(data),
    view = new DataView(buffer),
    bytes = new Uint8Array(buffer)
  if (view.getUint32(0, true) !== 0x32434757) throw new Error('This is not a chunk of a map')
  const wide = view.getUint16(4, true),
    side = view.getUint16(6, true),
    low = view.getFloat32(8, true),
    step = view.getFloat32(12, true),
    many = view.getUint16(16, true),
    built = view.getUint16(18, true),
    x0 = west + column * SIZE,
    z0 = north + row * SIZE,
    H = heights(bytes, 32, wide, wide, low, step)
  let at = 32 + wide * wide * 2
  const cover = bytes.slice(at, (at += side * side))
  const height = (x, z) => {
    const u = (x - x0) / CELL + EDGE,
      v = (z - z0) / CELL + EDGE,
      i = Math.min(u | 0, wide - 2),
      j = Math.min(v | 0, wide - 2),
      a = u - i,
      b = v - j,
      k = j * wide + i
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + wide] * (1 - a) + H[k + wide + 1] * a) * b
  }
  // Each tree is x, y, z, height and kind (0 is a conifer, 1 is a tree that has lost its leaves).
  const trees = new Float32Array(many * 5)
  for (let i = 0; i < many; i++) {
    const x = x0 + view.getUint16(at + i * 2, true) / 128,
      z = z0 + view.getUint16(at + (many + i) * 2, true) / 128
    trees.set([x, height(x, z), z, bytes[at + many * 4 + i] / 4, bytes[at + many * 5 + i]], i * 5)
  }
  at += many * 6
  const houses = []
  for (let i = 0; i < built; i++, at += 16) {
    const g = (k) => view.getUint16(at + k * 2, true)
    houses.push({
      x: x0 + g(0) / 128,
      y: low + g(5) * step,
      z: z0 + g(1) / 128,
      w: g(2) / 64,
      d: g(3) / 64,
      a: (g(4) / 65536) * Math.PI * 2,
      h: g(6) / 16,
      kind: g(7),
    })
  }
  return { column, row, x: x0, z: z0, H, cover, trees, houses, height }
}
// The two maps in far.bin: `near` is the map itself, and `rim` is the land for some kilometres round it. In both, height i of a
// row stands at x + i * cell.
export async function unpackFar(data) {
  const buffer = await inflate(data),
    view = new DataView(buffer),
    bytes = new Uint8Array(buffer)
  if (view.getUint32(0, true) !== 0x32464757) throw new Error('This is not the far part of a map')
  let at = 64
  const read = (head) => {
    const w = view.getUint16(head, true),
      h = view.getUint16(head + 2, true),
      f = (k) => view.getFloat32(head + 4 + k * 4, true),
      H = heights(bytes, at, w, h, f(3), f(4))
    at += w * h * 2
    return { w, h, x: f(0), z: f(1), cell: f(2), H, cover: bytes.slice(at, (at += w * h)) }
  }
  return { near: read(8), rim: read(32) }
}
// The finer map of a famous mountain, see tools/fine.js.
export async function unpackFine(data) {
  const buffer = await inflate(data),
    view = new DataView(buffer),
    f = (k) => view.getFloat32(12 + k * 4, true)
  if (view.getUint32(0, true) !== 0x454e4946) throw new Error('This is not the finer map of a mountain')
  const w = view.getUint16(8, true),
    h = view.getUint16(10, true),
    n = w * h,
    H = heights(new Uint8Array(buffer), 64, w, h, f(3), f(4)),
    [bare, warm, light] = [2, 3, 4].map((k) => new Uint8Array(buffer, 64 + k * n, n)),
    T = new Float32Array(2 * n) // each height, and then what the rock looks like there, three numbers in one
  for (let i = 0; i < n; i++) {
    T[2 * i] = H[i]
    T[2 * i + 1] = bare[i] + 16 * warm[i] + 256 * light[i]
  }
  return { w, h, x: f(0), z: f(1), cell: f(2), H, T }
}
// How much of the ground is bare rock, from 0 to 255, as satellites have seen it: the map, and the land round it. They lie like those of far.bin.
export async function unpackRock(data) {
  const buffer = await inflate(data),
    view = new DataView(buffer)
  if (view.getUint32(0, true) !== 0x4b434f52) throw new Error('This is not the rock of a map')
  let at = 64
  return [8, 24].map((head) => {
    const w = view.getUint16(head, true),
      h = view.getUint16(head + 2, true),
      [x, z, cell] = [4, 8, 12].map((k) => view.getFloat32(head + k, true)),
      H = new Uint8Array(buffer, at, w * h).map((v) => v * 17)
    at += w * h
    return { w, h, x, z, cell, H }
  })
}
// A smooth line through the points of a run, as [x, z, half the width] at least a metre and a half apart, one after another.
export function trace(q) {
  const out = []
  let x = 1e9,
    z = 1e9
  for (let i = 0; i < q.length - 1; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => q[Math.max(0, Math.min(q.length - 1, i + k))]),
      n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.3))
    for (let k = 0; k < n; k++) {
      const t = k / n,
        at = (j) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t),
        u = at(0),
        v = at(1)
      if (Math.hypot(u - x, v - z) < 1.5) continue
      out.push((x = u), (z = v), b[2] + (c[2] - b[2]) * t)
    }
  }
  return new Float32Array(out)
}
