// The shape of the snow that the wind builds out over the edge of a sharp ridge, as rows of points with nothing drawn yet. The wind packs it on smoothly from
// behind, it swells out over the wall, and its edge rolls over. Below that it is hollow, back to the wall. cornice.js draws it.
const { abs, ceil, floor, hypot, max, min, sqrt } = Math
export const STEP = 0.75, // metres from one row to the next along the edge
  BEHIND = [-2.4, -1.7, -1, -0.4] // metres behind the edge where it begins, on the ground as it is
// Across it from there: how far out and how high, as parts of how far it hangs. The last ones are inside the wall.
const CURL = [[0.16, 0.012], [0.34, 0.01], [0.52, -0.01], [0.68, -0.045], [0.81, -0.1], [0.91, -0.17], [0.975, -0.255], [1, -0.345], [0.985, -0.425], [0.93, -0.475], [0.84, -0.485], [0.72, -0.475], [0.58, -0.49], [0.43, -0.56], [0.28, -0.72], [0.14, -0.98], [0, -1.35]] // prettier-ignore
export const ROWS = BEHIND.length + CURL.length,
  TIP = BEHIND.length + 7 // the row that hangs out furthest
const ENDS = 6, // metres in which it runs out at both ends
  THICK = 0.3 // metres of snow that the wind has laid on the edge itself
const clamp = (v, a, b) => max(a, min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const at = (i, seed) => {
  let n = Math.imul(i ^ (seed * 7919), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296 - 0.5
}
// Soft noise along a line, from -0.5 to 0.5.
const drift = (s, seed) => {
  const i = floor(s),
    f = s - i
  return at(i, seed) + (at(i + 1, seed) - at(i, seed)) * f * f * (3 - 2 * f)
}
const soft = (list, reach) =>
  list.map((_, i) => {
    let sum = 0,
      all = 0
    for (let k = -reach; k <= reach; k++) {
      const v = list[clamp(i + k, 0, list.length - 1)],
        w = reach + 1 - abs(k)
      sum += v * w
      all += w
    }
    return sum / all
  })

// `piece` is a line of points along the edge: x, z and how many metres it hangs out there. The wall is to the right of whoever goes along it.
// The answer has `n` lines across it, each with ROWS points: `p` is where they are, `s` and `t` how far along and across they lie, in metres.
export function lip(piece, height) {
  const line = []
  for (let i = 0; i < piece.length - 1; i++) {
    const [a, b] = [piece[i], piece[i + 1]],
      n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / STEP))
    for (let j = i ? 1 : 0; j <= n; j++) line.push([0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * j) / n))
  }
  const [X, Z] = [soft(line.map((p) => p[0]), 4), soft(line.map((p) => p[1]), 4)], // without the corners of the line
    n = line.length,
    seed = abs(floor(piece[0][0] * 10 + piece[0][1] * 37)) % 9973,
    along = [0]
  for (let i = 1; i < n; i++) along.push(along[i - 1] + hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]))
  const long = along[n - 1],
    way = X.map((_, i) => {
      const [a, b] = [max(0, i - 3), min(n - 1, i + 3)],
        l = hypot(X[b] - X[a], Z[b] - Z[a]) || 1
      return [(X[b] - X[a]) / l, (Z[b] - Z[a]) / l]
    }),
    side = way.map(([x, z]) => [-z, x]),
    end = along.map((s) => smooth(0, min(ENDS, long / 2), min(s, long - s))),
    // Where a piece has broken off, the edge steps back in a shallow bay.
    out = soft(line.map((p) => p[2]), 5).map((o, i) => o * sqrt(end[i]) * (1 + 0.34 * drift(along[i] / 9, seed) + 0.16 * drift(along[i] / 3.1, seed + 1) - 0.3 * smooth(0.12, 0.3, drift(along[i] / 14, seed + 2)))),
    on = (i, o) => height(X[i] + side[i][0] * o, Z[i] + side[i][1] * o),
    // The top goes on out from the snow behind the edge as steep as that is, but never points far up or down.
    low = soft(X.map((_, i) => on(i, -1)), 3),
    tilt = soft(X.map((_, i) => clamp((on(i, -1) - on(i, -3)) / 2, -0.1, 0.22)), 6),
    p = [],
    t = []
  for (let i = 0; i < n; i++) {
    let was = null,
      far = 0
    const put = (o, y) => {
      if (was) far += hypot(o - was[0], y - was[1])
      was = [o, y]
      p.push([X[i] + side[i][0] * o, y, Z[i] + side[i][1] * o])
      t.push(far)
    }
    const thick = THICK * end[i] * min(1, out[i] / 1.5),
      sunk = 0.25 * (1 - end[i])
    BEHIND.forEach((o, k) => put(o, on(i, o) - (k ? 0 : 0.1) - sunk + thick * (k / BEHIND.length) ** 1.5))
    const base = max(low[i] + tilt[i] * 0.6, on(i, -0.4)) + thick - sunk,
      swell = 1 + 0.35 * drift(along[i] / 5.3, seed + 3)
    for (const [o, h] of CURL) put(o * out[i], base + tilt[i] * o * out[i] * 0.5 + h * out[i] * (h < -0.05 ? swell : 1))
  }
  return { n, p, t, s: along, side, out }
}
