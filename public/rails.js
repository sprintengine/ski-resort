// What a railway is to somebody on skis. The bed of the track is a wall wherever it stands over the snow, so nobody gets in under it, and
// whoever skis onto the rails falls. Only where a run or a road goes over it or under it is there a way through: a crossing with boards
// between the rails, or a bridge. The trains are solid, and one that is moving knocks down whoever is in front of it. Nothing here draws.
import { CAR } from './railway.js'
const { abs, atan2, ceil, cos, floor, hypot, max, min, sin, sign } = Math
export const BED = 2.3, // metres from the middle of the track to the side of its bed
  UNDER = 0.35 // how far the top of the bed is below the rails
const ON = 1.35, // metres from the middle of the track that count as being on it
  NEAR = 0.5, // the snow is no further than this above or below the rails there
  ASIDE = 3.6, // where somebody gets up again who has fallen on it
  PIECE = 6, // metres
  MARGIN = 2.5, // metres that a crossing is wider than the run on each side
  WIDEST = 26, // metres from the middle of a crossing to its end, where a run goes over the track at a slant
  SQUARE = 32,
  DROP = 3, // metres below the rails to which a train is solid
  THROWN = 5 // metres a second that a train throws somebody to its side

// Where two pieces of line meet, as how far along the first one that is, from 0 to 1, and the sine of the angle there. It may be nowhere.
function meet([ax, az], [bx, bz], [cx, cz], [dx, dz]) {
  const [x, z, u, w] = [bx - ax, bz - az, dx - cx, dz - cz],
    q = x * w - z * u
  if (abs(q) < 1e-9) return null
  const s = ((cx - ax) * w - (cz - az) * u) / q,
    t = ((cx - ax) * z - (cz - az) * x) / q
  return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? { s, t, slant: abs(q) / (hypot(x, z) * hypot(u, w)) } : null
}
// The parts of each line where somebody may cross it, as [from, to] in metres. `paths` are lists of [x, z, half the width].
export function crossings(lines, paths) {
  const squares = new Map(),
    name = (i, j) => i * 65536 + j
  lines.forEach((l, line) => {
    for (let k = 1; k < l.pts.length; k++) {
      const [a, b] = [l.pts[k - 1], l.pts[k]]
      for (let i = floor(min(a[0], b[0]) / SQUARE); i <= floor(max(a[0], b[0]) / SQUARE); i++)
        for (let j = floor(min(a[1], b[1]) / SQUARE); j <= floor(max(a[1], b[1]) / SQUARE); j++) {
          const n = name(i, j)
          squares.has(n) ? squares.get(n).push([line, k]) : squares.set(n, [[line, k]])
        }
    }
  })
  const found = lines.map(() => [])
  for (const p of paths)
    for (let m = 1; m < p.length; m++) {
      const [a, b] = [p[m - 1], p[m]],
        seen = new Set()
      for (let i = floor(min(a[0], b[0]) / SQUARE); i <= floor(max(a[0], b[0]) / SQUARE); i++)
        for (let j = floor(min(a[1], b[1]) / SQUARE); j <= floor(max(a[1], b[1]) / SQUARE); j++)
          for (const [line, k] of squares.get(name(i, j)) || []) {
            if (seen.has(line * 1e6 + k)) continue
            seen.add(line * 1e6 + k)
            const l = lines[line],
              at = meet(l.pts[k - 1], l.pts[k], a, b)
            if (!at) continue
            const d = l.far[k - 1] + at.s * (l.far[k] - l.far[k - 1]),
              half = min(WIDEST, ((a[2] ?? 3) + MARGIN) / max(at.slant, 0.05))
            found[line].push([max(0, d - half), min(l.whole, d + half)])
          }
    }
  // Those that touch are one.
  return found.map((all) => {
    const out = []
    for (const [a, b] of all.sort((p, q) => p[0] - q[0]))
      out.length && a <= out.at(-1)[1] + 4 ? (out.at(-1)[1] = max(out.at(-1)[1], b)) : out.push([a, b])
    return out
  })
}

// `railY(line, d)` is how high the rails are, which is not a number where the ground says it.
export function rails(lines, railY, paths = []) {
  const open = crossings(lines, paths),
    opens = (line, d) => open[line].some(([a, b]) => d >= a && d <= b),
    squares = new Map(),
    parts = [],
    cars = []
  lines.forEach((l, line) => {
    // A piece ends wherever a crossing does.
    const cuts = [0, ...open[line].flat(), l.whole]
    for (let c = 1; c < cuts.length; c++) {
      const long = cuts[c] - cuts[c - 1],
        n = ceil(long / PIECE)
      for (let k = 0; k < n; k++) {
        const from = cuts[c - 1] + (long * k) / n,
          to = cuts[c - 1] + (long * (k + 1)) / n,
          [p, q] = [l.spot(from), l.spot(to)],
          d = hypot(q[0] - p[0], q[1] - p[1]),
          [y, w] = [railY(line, from), railY(line, to)]
        if (d < 0.01 || l.spot((from + to) / 2)[3]) continue
        const s = { line, from, to, x: p[0], z: p[1], fx: (q[0] - p[0]) / d, fz: (q[1] - p[1]) / d, long: d, y, w, open: c % 2 === 0 }
        for (let i = floor((min(p[0], q[0]) - 6) / SQUARE); i <= floor((max(p[0], q[0]) + 6) / SQUARE); i++)
          for (let j = floor((min(p[1], q[1]) - 6) / SQUARE); j <= floor((max(p[1], q[1]) + 6) / SQUARE); j++) {
            const m = i * 65536 + j
            squares.has(m) ? squares.get(m).push(s) : squares.set(m, [s])
          }
        const top = (y + w) / 2 - UNDER
        parts.push({
          ...{ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, w: BED * 2, d: d + (s.open ? 0 : 0.6), a: atan2(s.fx, s.fz) },
          ...{ top, rise: (w - y) / d, track: true },
          // Under a bridge there is room, and its deck is only there for whoever comes down on it.
          ...(s.open && { low: top - 0.9 - abs(w - y), deck: true }),
        })
      }
    }
  })
  // The track nearest to a place, within 6 m: how far to the right of its middle the place is, which way right is, and the height of the rails.
  const at = (x, z) => {
    let best = null
    for (const s of squares.get(floor(x / SQUARE) * 65536 + floor(z / SQUARE)) || []) {
      const [a, b] = [x - s.x, z - s.z],
        along = max(0, min(s.long, a * s.fx + b * s.fz)),
        away = hypot(a - along * s.fx, b - along * s.fz)
      if (away > 6 || (best && away >= best.away)) continue
      const f = along / s.long
      best ??= {}
      Object.assign(best, { away, off: b * s.fx - a * s.fz, rx: -s.fz, rz: s.fx, y: s.y + (s.w - s.y) * f, open: s.open, line: s.line, d: s.from + (s.to - s.from) * f })
    }
    return best
  }
  // Whether somebody whose skis are at `p`, on the snow, is on the rails. Where the snow lies over them there is nothing to fall on.
  const on = (p) => {
    const t = at(p.x, p.z)
    return t && !t.open && t.away < ON && abs(p.y - t.y) < NEAR ? t : null
  }
  // Takes a place on the track to one beside it, on the side that `way` points to, or else on the nearer one.
  const aside = (p, way) => {
    let side = 0
    for (let i = 0; i < 6; i++) {
      const t = at(p.x, p.z)
      if (!t || t.open || t.away >= ASIDE - 0.1) return
      side ||= way ? sign(way.x * t.rx + way.z * t.rz) : 0
      const k = (side || sign(t.off) || 1) * ASIDE - t.off
      p.x += t.rx * k
      p.z += t.rz * k
      if (way) side = 0 // the next track may lie the other way round, and the way is the same
    }
  }
  // Puts a carriage where it is now. `yaw` is the way that the line goes there, and `speed` how fast it goes along it.
  const car = (x, y, z, yaw, speed) => cars.push({ x, y, z, s: sin(yaw), c: cos(yaw), speed })
  // Pushes somebody out of the trains, and answers with the way out. It has the speed of the train as `v`, if that is moving.
  const shoved = (p, r, tall = 1.75) => {
    for (const m of cars) {
      const [a, b] = [p.x - m.x, p.z - m.z]
      if (abs(a) + abs(b) > 14 || p.y > m.y + CAR.h || p.y + tall < m.y - DROP) continue
      const on = a * m.s + b * m.c,
        side = a * m.c - b * m.s,
        ends = CAR.l / 2 + r - abs(on),
        sides = CAR.w / 2 + r - abs(side)
      if (ends <= 0 || sides <= 0) continue
      const [k, u] = ends < sides ? [sign(on) || 1, 0] : [0, sign(side) || 1],
        [x, z, far] = [k * m.s + u * m.c, k * m.c - u * m.s, min(ends, sides)]
      p.x += x * far
      p.z += z * far
      const way = { x, y: 0, z, flat: true, train: true }
      if (abs(m.speed) > 1) {
        // The plough in front throws to the side whatever it meets.
        const t = k * m.speed > 0 ? THROWN * (sign(side) || 1) : 0
        way.v = { x: m.s * m.speed + m.c * t, y: 1, z: m.c * m.speed - m.s * t }
      }
      return way
    }
    return null
  }
  return { open, opens, parts, cars, at, on, aside, car, shoved }
}
// Puts the track and the trains in the way of everybody in `world`.
export function layRails(world, lines, railY, paths) {
  const r = (world.rails = rails(lines, railY, paths)),
    { push, wall } = world
  world.fence(r.parts)
  world.push = (p, radius, tall) => r.shoved(p, radius, tall) || push(p, radius, tall)
  world.wall = (p, radius = 0.3, tall) => r.shoved(p, radius, tall) || wall(p, radius, tall)
  return r
}
