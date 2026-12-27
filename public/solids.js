// Buildings, for whoever runs into them and for the camera, which must not look through them. Each one is made of parts: walls, a
// roof that slopes and stands out over them, and balconies. A part is a box that is turned about y, as three.js does it, and goes
// from `low` to `top`. A part with a `pitch` is a roof: its top falls away from its ridge, which lies along the depth of the part,
// by `pitch` for every metre. The top of a part with a `rise` goes up by that much for every metre along its depth, and a `deck` stops
// nobody who goes under it: it is only there to come down on. Nothing here draws.
const { abs, ceil, cos, floor, hypot, max, min, sin } = Math
export const topAt = (b, u, v = 0) => (b.pitch ? b.top - abs(u) * b.pitch : b.rise ? b.top + v * b.rise : b.top)
// Where a place is from the middle of a part, across it and along it.
const across = (b, x, z) => (x - b.x) * b.c - (z - b.z) * b.s,
  along = (b, x, z) => (x - b.x) * b.s + (z - b.z) * b.c

const SQUARE = 16, // metres
  STEP = 0.15, // whoever stands this little below the top of something is on it, and not in it
  THIN = 1, // what is thinner than this, such as a sign, does not get in the way of the view
  NONE = []
export function solidity() {
  const squares = new Map(),
    at = (x, z) => squares.get(floor(x / SQUARE) * 65536 + floor(z / SQUARE)) || NONE
  const put = (part) => {
    const b = { low: -1e9, ...part, c: cos(part.a), s: sin(part.a), seen: 0 },
      r = hypot(b.w, b.d) / 2 + 1
    for (let i = floor((b.x - r) / SQUARE); i <= floor((b.x + r) / SQUARE); i++)
      for (let j = floor((b.z - r) / SQUARE); j <= floor((b.z + r) / SQUARE); j++) {
        const k = i * 65536 + j
        squares.has(k) ? squares.get(k).push(b) : squares.set(k, [b])
      }
  }
  // Whether somebody touches a part, and nothing else is asked.
  const touches = (b, x, y, z, r, tall) => {
    if (b.deck || y + tall <= b.low) return false
    const u = across(b, x, z),
      v = along(b, x, z)
    return abs(u) < b.w / 2 + r && abs(v) < b.d / 2 + r && y < topAt(b, u, v) - STEP
  }
  let look = 0 // counts the times that `sight` was asked, so that it looks at every part once
  // One side of a part cuts off what lies outside of it. `f` and `g` are how far outside the two ends are.
  let from = 0,
    to = 1
  const cut = (f, g) => {
    if (f > 0 && g > 0) to = -1
    else if (f > 0) from = max(from, f / (f - g))
    else if (g > 0) to = min(to, f / (f - g))
  }
  return {
    add: (parts) => parts.forEach(put),
    // Pushes somebody who is `tall` and `r` wide out of everything that they touch. Where houses stand in each other, the way out of
    // one of them may lead into the next, so it takes the shortest way that is free, and looks again up to four times. The answer is
    // the way out, or null.
    push(p, r = 0.4, tall = 1.75) {
      let out = null
      for (let n = 0; n < 4; n++) {
        let b = null,
          deep = 0
        for (const o of at(p.x, p.z)) {
          if (!touches(o, p.x, p.y, p.z, r, tall)) continue
          const far = min(o.w / 2 + r - abs(across(o, p.x, p.z)), o.d / 2 + r - abs(along(o, p.x, p.z)))
          if (far > deep) [b, deep] = [o, far]
        }
        if (!b) break
        const [u, v, c, s] = [across(b, p.x, p.z), along(b, p.x, p.z), b.c, b.s],
          [w, d] = [b.w / 2 + r + 0.001, b.d / 2 + r + 0.001],
          ways = [
            [w - u, 1, 0],
            [w + u, -1, 0],
            [d - v, 0, 1],
            [d + v, 0, -1],
          ]
            .sort((a, b) => a[0] - b[0])
            .map(([long, k, l]) => ({ long, x: k * c + l * s, z: l * c - k * s })),
          free = ({ long, x, z }) => {
            const [X, Z] = [p.x + x * long, p.z + z * long]
            return !at(X, Z).some((o) => touches(o, X, p.y, Z, r, tall))
          },
          way = ways.find(free) || ways[0]
        p.x += way.x * way.long
        p.z += way.z * way.long
        out = { x: way.x, y: 0, z: way.z, flat: true } // a wall goes on beside you, and a tree does not
      }
      return out
    },
    // How far along the way from `a` to `b` something is in between, from 0 to 1. It is 1 if the way is free. It keeps `r` metres off
    // everything at `b`, and less near `a`, so that a wall beside `a` is not in the way.
    sight(a, b, r = 0.45, near = 0.1) {
      let first = 1
      look++
      const n = ceil(hypot(b.x - a.x, b.z - a.z) / 4) + 1
      for (let i = 0; i <= n; i++)
        for (const s of at(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) {
          if (s.seen === look || s.w < THIN || s.d < THIN) continue
          s.seen = look
          const [u, v, p, q] = [across(s, a.x, a.z), along(s, a.x, a.z), across(s, b.x, b.z), along(s, b.x, b.z)]
          // Whoever is inside of something already sees what is in there.
          if (abs(u) < s.w / 2 && abs(v) < s.d / 2 && a.y > s.low && a.y < topAt(s, u, v)) continue
          from = 0
          to = 1
          for (const k of [-1, 1]) {
            cut(k * u - s.w / 2 - near, k * p - s.w / 2 - r)
            cut(k * v - s.d / 2 - near, k * q - s.d / 2 - r)
            const m = k * (s.pitch || 0)
            if (s.rise) continue
            cut(a.y - s.top + u * m - near, b.y - s.top + p * m - r)
          }
          if (s.rise) cut(a.y - topAt(s, u, v) - near, b.y - topAt(s, p, q) - r)
          cut(s.low - a.y - near, s.low - b.y - r)
          if (from < to && from < first) first = from
        }
      return first
    },
    // Every part of a building that is within `r` of a place, for whoever draws their shadows.
    near(x, z, r) {
      const all = new Set()
      for (let i = floor((x - r) / SQUARE); i <= floor((x + r) / SQUARE); i++)
        for (let j = floor((z - r) / SQUARE); j <= floor((z + r) / SQUARE); j++)
          for (const b of squares.get(i * 65536 + j) || NONE) if (!b.track && (b.w >= THIN || b.d >= THIN)) all.add(b)
      return all
    },
    // Whether a point in the air is in something or within `r` of it.
    within: (x, y, z, r = 0) =>
      at(x, z).some((b) => {
        const u = across(b, x, z),
          v = along(b, x, z)
        return (
          abs(u) < b.w / 2 + r && abs(v) < b.d / 2 + r && y > b.low - r && y < topAt(b, min(abs(u), b.w / 2), v) + r
        )
      }),
    // The top of whatever is over a place and big enough to stand on, as [its height, the part]. There may be nothing.
    roof(x, z) {
      let best = null,
        high = -Infinity
      for (const b of at(x, z)) {
        if (b.w < 2 || b.d < 2) continue
        const u = across(b, x, z),
          v = along(b, x, z)
        if (abs(u) > b.w / 2 || abs(v) > b.d / 2 || topAt(b, u, v) <= high) continue
        high = topAt(b, u, v)
        best = b
      }
      return best && [high, best]
    },
    // Which way a roof faces at a place. A flat one is taken to fall away from its middle a little, so that nobody is left on it.
    facing(b, x, z) {
      const u = across(b, x, z),
        v = along(b, x, z),
        { c, s } = b,
        [k, l] = b.pitch
          ? [(u < 0 ? -1 : 1) * b.pitch, 0]
          : abs(u) * b.d > abs(v) * b.w
            ? [u < 0 ? -0.2 : 0.2, 0]
            : [0, v < 0 ? -0.2 : 0.2],
        long = hypot(k, 1, l)
      return [(k * c + l * s) / long, 1 / long, (l * c - k * s) / long]
    },
  }
}
// The four parts of a house in its own size: `w` across the gable, `d` along the ridge, walls of height `h`, a roof that rises `r`
// over them and stands out by `side` and `end`, with `snow` on it, and balconies as [height of the floor, half as wide as it is].
// `front` is 1 if they are under the eaves.
export function shell({ w, d, h, r, side, end, snow, rows = [], front = 0, deep = 1.4, rail = 1.1 }) {
  const pitch = r / (w / 2)
  return [
    { u: 0, v: 0, w, d, low: -Infinity, top: h },
    { u: 0, v: 0, w: w + 2 * side, d: d + 2 * end, pitch, low: h - side * pitch - 0.2, top: h + r + snow },
    ...rows.map(([y, half]) =>
      front
        ? { u: -(w + deep) / 2, v: 0, w: deep, d: 2 * half, low: y - 0.15, top: y + rail }
        : { u: 0, v: -(d + deep) / 2, w: 2 * half, d: deep, low: y - 0.15, top: y + rail },
    ),
  ]
}
// The same parts in the world, for a house whose floor is at `y` and whose base goes down to `low`.
export const placed = (parts, { x, y, z, a, low }) =>
  parts.map(({ u, v, ...b }) => ({
    ...b,
    x: x + u * cos(a) + v * sin(a),
    z: z - u * sin(a) + v * cos(a),
    a,
    low: max(low, y + b.low),
    top: y + b.top,
  }))
