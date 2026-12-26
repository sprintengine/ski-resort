// The roads of a real valley. tools/roads.js finds them once and writes them to roads.bin, and every piece of ground lays its own
// part of them into the snow, level from side to side. Nothing here needs a page or three.js.
const { PI, ceil, hypot, max, min, round } = Math
const clamp = (v, a, b) => max(a, min(b, v)),
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

export const BRIDGE = 1, // the road goes straight from bank to bank
  LINK = 2, // it is only there to join a run or a queue to a road
  ROUTE = 4 // somebody who comes off a run goes along it to a station or a lift
// Places are kept in 1/8 m and heights in 1/16 m, each as how far it is from the one before.
const steps = (list, one) => list.map((v) => round(v * one)).map((v, i, a) => (i ? v - a[i - 1] : v)),
  sums = (list, one) => {
    let v = 0
    return list.map((d) => (v += d) / one)
  }
// A road is half its width, its points as [x, y, z], and what it is. A route says where somebody sets off, where they come to, what
// that is, and its points as [x, z].
export const packRoads = ({ roads, routes }) => ({
  v: 1,
  roads: roads.map(({ w, points: p, flags = 0 }) => [
    round(w * 10),
    ...[0, 2, 1].map((k) => steps(p.map((q) => q[k]), k === 1 ? 16 : 8)), // prettier-ignore
    flags,
  ]),
  routes: routes.map(({ points: p, ...r }) => ({ ...r, points: [0, 1].map((k) => steps(p.map((q) => q[k]), 8)) })), // prettier-ignore
})
export const unpackRoads = ({ roads, routes }) => ({
  roads: roads.map(([w, x, z, y, flags]) => {
    const [X, Z, Y] = [sums(x, 8), sums(z, 8), sums(y, 16)]
    return { w: w / 10, points: X.map((x, i) => [x, Y[i], Z[i]]), flags }
  }),
  routes: routes.map(({ points: [x, z], ...r }) => {
    const Z = sums(z, 8)
    return { ...r, points: sums(x, 8).map((x, i) => [x, Z[i]]) }
  }),
})
export const readRoads = async (bytes) =>
  unpackRoads(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).json())

// The middle of a road as [x, y, z, half the width] at most `gap` metres apart, one after another.
const GAP = 1.5
export function traced({ w, points }, gap = GAP) {
  const out = []
  points.forEach(([x, y, z], i) => {
    if (!i) return void out.push(x, y, z, w)
    const [a, b, c] = points[i - 1],
      n = max(1, ceil(hypot(x - a, z - c) / gap))
    for (let k = 1; k <= n; k++) out.push(a + ((x - a) * k) / n, b + ((y - b) * k) / n, c + ((z - c) * k) / n, w)
  })
  return new Float32Array(out)
}
// The snow is as high as the road for its whole width, and as it was `BANK` metres further out.
export const BANK = 3
// How much a point of a road that is `d` metres away has to say about the height of a place, and how much of a road there is.
export const share = (w, d) => (1 - ss(w, w + BANK, d)) / (d * d + 1),
  paved = (w, d) => 1 - ss(w - 0.8, w + 0.8, d)
// The height of a place, for tools that ask about one at a time. `near(x, z)` gives the points round it, as [x, y, z, w].
export function levelled(near, x, z, y) {
  let much = 0,
    sum = 0,
    all = 0
  for (const [a, b, c, w] of near(x, z)) {
    const d = hypot(x - a, z - c)
    if (d >= w + BANK) continue
    const s = share(w, d)
    sum += s
    all += s * b
    much = max(much, 1 - ss(w, w + BANK, d))
  }
  return sum ? y + (all / sum - y) * much : y
}
// Lays roads into a square of heights, `wide` to a side and `cell` metres apart, whose first one is at (x0, z0). `points` are those of
// `traced` that come near it. `kept` says, from 0 to 1, how much a place must stay as it is, because a run goes over it.
export function lay(H, wide, cell, x0, z0, points, kept) {
  const sum = new Float32Array(H.length),
    all = new Float32Array(H.length),
    much = new Float32Array(H.length)
  for (const [x, y, z, w] of points) {
    const u = (x - x0) / cell,
      v = (z - z0) / cell,
      R = (w + BANK) / cell
    for (let j = max(0, ceil(v - R)); j <= min(wide - 1, v + R); j++)
      for (let i = max(0, ceil(u - R)); i <= min(wide - 1, u + R); i++) {
        const d = hypot(i - u, j - v) * cell,
          k = j * wide + i
        if (d >= w + BANK) continue
        const s = share(w, d)
        sum[k] += s
        all[k] += s * y
        much[k] = max(much[k], 1 - ss(w, w + BANK, d))
      }
  }
  for (let k = 0; k < H.length; k++) if (sum[k]) H[k] += (all[k] / sum[k] - H[k]) * much[k] * (1 - (kept ? kept[k] : 0))
}

// Where a way goes at a point of it, over the `long` metres before it or after it, as three.js turns things about y.
export function heading(points, i, long) {
  const [x, z] = points[i],
    step = long < 0 ? -1 : 1
  let j = i,
    far = 0
  while (points[j + step] && far < step * long) {
    far += hypot(points[j + step][0] - points[j][0], points[j + step][1] - points[j][1])
    j += step
  }
  return Math.atan2((points[j][0] - x) * step, (points[j][1] - z) * step)
}
export const turned = (a, b) => ((((b - a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
export const lengths = (points) => {
  let far = 0
  return points.map(([x, z], i) => (i ? (far += hypot(x - points[i - 1][0], z - points[i - 1][1])) : 0))
}
