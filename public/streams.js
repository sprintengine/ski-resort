// The rivers and the streams of a real valley. tools/scenery.py writes them to water.bin, and every piece of ground marks its own part of
// them for the painter. They lie flat in the snow and nothing bumps into them. Nothing here needs a page or three.js.
const { max, min, ceil, floor, hypot, sin } = Math
const ss = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// The marks share a picture with the distance to the middle of a run or a road, which never gets near to these numbers.
export const WET = 100
const HIGH = [-100, 700] // from here to there, in the heights of the game, more and more of a stream lies under the snow

const sums = (list) => {
  let v = 0
  return list.map((d) => (v += d) / 8)
}
// Each one is half its width, and its points as [x, z].
export async function readStreams(bytes) {
  const { streams } = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).json()
  return streams.map(([w, x, z]) => {
    const Z = sums(z)
    return { w: w / 10, points: sums(x).map((x, i) => [x, Z[i]]) }
  })
}
// Their parts by the square of `long` metres that they lie in or beside: lists of x, z, the next x and z, and half the width.
export function byPiece(streams, long, west, north) {
  const all = new Map()
  for (const { w, points } of streams)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i],
        R = w + 4,
        to = (v, from) => floor((v - from) / long)
      for (let r = to(min(b, d) - R, north); r <= to(max(b, d) + R, north); r++)
        for (let q = to(min(a, c) - R, west); q <= to(max(a, c) + R, west); q++) {
          const key = `${q}_${r}`
          if (!all.has(key)) all.set(key, [])
          all.get(key).push(a, b, c, d, w)
        }
    }
  return all
}
// How much of a stream shows at a place. High up it runs under the snow for most of the way, and comes out here and there.
export function shows(x, y, z, w) {
  if (w > 3) return 1
  const patch = 0.5 + 0.25 * sin(x * 0.061 + z * 0.023) + 0.25 * sin(z * 0.047 - x * 0.019)
  return ss(-0.15, 0.15, patch - 1.1 * ss(...HIGH, y))
}
// Marks the water in a square of numbers, `wide` to a side and `cell` metres apart, whose first one is at (x0, z0). `free` says whether a
// place may have any, because a run, a road and level ground go over it. `H` has its heights.
export function mark(lane, half, H, wide, cell, x0, z0, parts, free) {
  const best = new Float32Array(wide * wide)
  for (let k = 0; k < parts.length; k += 5) {
    const [a, b, c, d, w] = parts.slice(k, k + 5),
      R = w + 3,
      l = (c - a) ** 2 + (d - b) ** 2 || 1
    for (let j = max(0, ceil((min(b, d) - R - z0) / cell)); j <= min(wide - 1, (max(b, d) + R - z0) / cell); j++)
      for (let i = max(0, ceil((min(a, c) - R - x0) / cell)); i <= min(wide - 1, (max(a, c) + R - x0) / cell); i++) {
        const x = x0 + i * cell,
          z = z0 + j * cell,
          t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)),
          id = j * wide + i,
          much = max(0, min(1, 0.5 + (w - hypot(x - a - t * (c - a), z - b - t * (d - b))) / (2 * cell)))
        if (much <= best[id] || !free(id, x, z)) continue
        best[id] = max(best[id], much * shows(x, H[id], z, w))
      }
  }
  for (let id = 0; id < best.length; id++) if (best[id] > 0.02) lane[id] = half(WET * best[id])
}
