// Makes room for the roads in the villages: moves the houses that stand on them, or in each other, a little, and puts up signs that
// say how to get to the next train or lift.
import { apart, atlas, dots, fit, inside, KIND, LEFT, RIGHT, AHEAD, rise } from '../public/houses.js'
import { heading, lengths, levelled, traced, turned } from '../public/roads.js'
import { meets } from './rooms.js'

// What a tool asks about the roads: the height of the snow with them in it, and whether one comes within `r` metres of a place.
export function paving(roads) {
  const all = roads.flatMap((r) => {
      const t = traced(r)
      return Array.from({ length: t.length / 4 }, (_, i) => t.subarray(i * 4, i * 4 + 4))
    }),
    near = atlas(
      all.map((p) => ({ x: p[0], z: p[2], p })),
      16,
      () => 12,
    ),
    at = (x, z) => near.at(x, z).map((o) => o.p)
  return {
    at,
    level: (x, z, y) => levelled(at, x, z, y),
    busy: (x, z, r) => near.at(x, z).some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < p[3] + r),
  }
}

const corners = ({ x, z, w, d, a }) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => {
    const [u, v] = [(i * w) / 2, (j * d) / 2]
    return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]
  })
// How many square metres two turned boxes have in common.
export function shared(a, b) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2) return 0
  const c = Math.cos(b.a),
    s = Math.sin(b.a)
  let p = corners(a).map(([x, z]) => [(x - b.x) * c - (z - b.z) * s, (x - b.x) * s + (z - b.z) * c])
  for (const [k, sign, far] of [
    [0, 1, b.w / 2],
    [0, -1, b.w / 2],
    [1, 1, b.d / 2],
    [1, -1, b.d / 2],
  ]) {
    const out = [],
      off = (q) => sign * q[k] - far
    p.forEach((q, i) => {
      const o = p[(i + 1) % p.length],
        [f, g] = [off(q), off(o)]
      if (f <= 0) out.push(q)
      if (f < 0 !== g < 0 && f !== g) out.push([0, 1].map((e) => q[e] + ((o[e] - q[e]) * f) / (f - g)))
    })
    p = out
    if (p.length < 3) return 0
  }
  return Math.abs(p.reduce((n, [x, z], i) => n + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0)) / 2
}

// How far the wall of a house is kept from the middle of a road. Many a house really stands that close to its street, and stays where it
// is as long as somebody can pass. The roof hangs over the road, higher than a head.
const TIGHT = 1.9,
  CLOSE = 0.02, // the part of the smaller one of two houses that may be in the other, because walls that meet are drawn a little askew
  WINGS = 0.05 // and of two wings of the same building
// Finds a place for every house of the survey. The big ones come first, and the others make room for them: up to 3 m to any side,
// then a little smaller, and if nothing helps they are left out.
export function settle(found, { runs, rooms, roads, height }) {
  const taken = atlas(rooms, 32, (b) => Math.hypot(b.w, b.d) / 2 + 34),
    wide = atlas(dots(runs, 2), 32, (p) => p.w + 64),
    stood = atlas([], 32, (h) => Math.hypot(h.w, h.d) / 2 + 24),
    out = [],
    count = { station: 0, moved: 0, smaller: 0, lift: 0, run: 0, road: 0, house: 0, lower: 0 }
  const important = (b) => b.hotel || b.kind === KIND.church || b.kind === KIND.hotel
  // What is in the way of a house, or nothing.
  const blocked = (b) => {
    const top = height(b.x, b.z) + Math.max(2.4, b.kind === KIND.block ? b.h : b.h * 0.75) + rise(b) + 2
    if (taken.at(b.x, b.z).some((r) => !(r.under > top) && meets(b, r))) return 'lift'
    // The roof hangs a metre over the walls.
    if (wide.at(b.x, b.z).some((p) => apart(b, p.x, p.z) < p.w + 1)) return 'run'
    const far = Math.hypot(b.w, b.d) / 2
    for (let u = -far; u <= far + 8; u += 8)
      for (let v = -far; v <= far + 8; v += 8)
        for (const [x, , z] of roads.at(b.x + u, b.z + v)) if (apart(b, x, z) < TIGHT) return 'road'
    if (stood.at(b.x, b.z).some((o) => (o.of === undefined || o.of !== b.of) && shared(b, o) > CLOSE * Math.min(b.w * b.d, o.w * o.d))) return 'house'
    return ''
  }
  const place = (b, also = () => false) => {
    const stops = (c) => blocked(c) || (also(c) ? 'house' : ''),
      why = stops(b)
    if (!why) return b
    // Under a rope there is room for a house that is lower.
    if (why === 'lift')
      for (const k of [0.8, 0.6, 0.45, 0.35]) {
        const c = { ...b, h: b.h * k }
        if (c.h < 2.6 || stops(c)) continue
        count.lower++
        return c
      }
    for (const k of [1, 0.9, 0.8])
      for (let r = k < 1 ? 0 : 0.5; r <= 3; r += 0.5)
        for (let i = 0; i < (r ? 16 : 1); i++) {
          const t = (i * Math.PI) / 8,
            c = { ...b, x: b.x + r * Math.sin(t), z: b.z + r * Math.cos(t), w: b.w * k, d: b.d * k }
          if (stops(c)) continue
          count[k < 1 ? 'smaller' : 'moved']++
          return c
        }
    count[why]++
    return null
  }
  // The parts of one building, which say that they are `of` the same one, move together if they can.
  const together = (parts) => {
    const deep = (b, c) => shared(b, c) > WINGS * Math.min(b.w * b.d, c.w * c.d),
      apiece = parts.some((b, i) => parts.some((c, j) => j < i && deep(b, c)))
    for (let r = 0; r <= 3 && !apiece; r += 0.5)
      for (let i = 0; i < (r ? 16 : 1); i++) {
        const t = (i * Math.PI) / 8,
          to = parts.map((b) => ({ ...b, x: b.x + r * Math.sin(t), z: b.z + r * Math.cos(t) }))
        if (to.some(blocked)) continue
        if (r) count.moved += parts.length
        return to
      }
    // One at a time they must not end up in each other either.
    const to = []
    for (const b of [...parts].sort((a, b) => b.w * b.d - a.w * a.d)) {
      const c = place(b, (c) => to.some((o) => deep(c, o)))
      if (c) to.push(c)
    }
    return to
  }
  const whole = new Map()
  found.forEach((b, i) => {
    const key = b.of ?? `alone ${i}`
    whole.has(key) ? whole.get(key).push(b) : whole.set(key, [b])
  })
  const area = (parts) => parts.reduce((n, b) => n + b.w * b.d, 0),
    order = [...whole.values()].sort((a, b) => important(b[0]) - important(a[0]) || area(b) - area(a))
  for (const parts of order) {
    if (parts[0].kind === KIND.station) {
      count.station++
      continue
    }
    const to = parts.length > 1 ? together(parts) : [place(parts[0])].filter(Boolean),
      floor = to.length > 1 && height(to[0].x, to[0].z)
    to.forEach((c, i) => {
      stood.put(c)
      const h = fit(c, height),
        up = floor - h.y
      // The storeys of a block go on from one wing to the next, unless the ground falls away by more than one of them. Where two
      // wings share a roof, one is a hand lower, or their snow would flicker.
      if (i && c.kind === KIND.block && Math.abs(up) < 2.9) Object.assign(h, { y: h.y + up, low: Math.max(0.7, h.low + up) })
      if (i && c.kind === KIND.block) h.wall -= 0.13 * i
      out.push(raised(h, height))
    })
  }
  return { houses: out, count }
}
// Where the snow on the upper side of a house comes up to its roof, nobody could pass there, so the whole house stands a little higher.
const HEAD = 1.9
function raised(h, height) {
  const high = Math.max(...corners({ ...h, w: h.w + 1.6, d: h.d + 1.6 }).map((p) => height(...p))),
    up = Math.max(0, Math.min(2, high + HEAD - h.y - h.wall))
  return { ...h, y: h.y + up, low: h.low + up }
}

// Stakes with bright tips along the ways to the lifts and stations, now on one side and now on the other, as they stand beside a road
// that has to be found under the snow.
const STAKES = 25 // metres from one to the next
export function stakes(routes, houses, runs, busy) {
  const wide = atlas(dots(runs), 32, (p) => p.w + 1),
    built = atlas(houses, 32, (h) => Math.hypot(h.w, h.d) / 2 + 2),
    stood = atlas([], 32, () => 20),
    out = []
  for (const { points: p } of routes) {
    let gone = 0
    for (let i = 1; i < p.length; i++) {
      gone += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
      if (gone < STAKES) continue
      const a = heading(p, i, -8),
        side = out.length % 2 ? 1 : -1
      for (const s of [side, -side]) {
        const off = [2.8, 3.2, 3.6, 4, 4.4, 4.8].find(
          (r) => !busy(p[i][0] + s * r * Math.cos(a), p[i][1] - s * r * Math.sin(a), 0.4),
        )
        if (!off) continue
        const o = { x: p[i][0] + s * off * Math.cos(a), z: p[i][1] - s * off * Math.sin(a), colour: 'road' }
        if (stood.at(o.x, o.z).some((q) => Math.hypot(q.x - o.x, q.z - o.z) < STAKES * 0.7)) break
        if (wide.at(o.x, o.z).some((q) => Math.hypot(q.x - o.x, q.z - o.z) < q.w + 0.5)) continue
        if (built.at(o.x, o.z).some((h) => inside(h, o.x, o.z, 0.6))) continue
        stood.put(o)
        out.push(o)
        gone = 0
        break
      }
    }
  }
  return out
}

// The signs in a village: one where somebody comes off a run or out of a station, and one wherever the way turns. Each one names the
// lifts and stations that lie that way, and how far it is to them.
const APART = 60, // metres from one to the next
  MOST = 80
export function waymarks(routes, houses, rooms, runs, height, busy) {
  const solid = atlas([...houses, ...rooms], 32, (h) => Math.hypot(h.w, h.d) / 2 + 5),
    wide = atlas(dots(runs, 2), 32, (p) => p.w + 6),
    all = routes.map((r) => ({ ...r, far: lengths(r.points) })),
    stood = [],
    spots = []
  for (const r of all) {
    const p = r.points
    for (let i = 0; i < p.length - 3; i++) {
      // Somebody who has just set off sees the first one. The others stand where the way bends or forks.
      const from = heading(p, i, i ? -14 : 14),
        turn = Math.abs(turned(from, heading(p, i, 14))),
        forks = all.some(
          (o) =>
            o !== r &&
            o.points.some((q, k) => k && Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) < 5 && Math.abs(turned(heading(o.points, k, 14), heading(p, i, 14))) > 0.5 && Math.abs(turned(heading(o.points, k, -14), from)) < 0.7), // prettier-ignore
        )
      if (!i || turn > 0.6 || forks) spots.push({ x: p[i][0], z: p[i][1], from, first: !i, long: r.far.at(-1) - r.far[i] })
    }
  }
  spots.sort((a, b) => b.first - a.first || b.long - a.long)
  for (const s of spots) {
    if (stood.length >= MOST) break
    if (stood.some((o) => Math.hypot(o.at[0] - s.x, o.at[1] - s.z) < APART && Math.abs(turned(o.a, s.from)) < 1.2)) continue
    const list = []
    for (const r of all) {
      const i = r.points.findIndex(
        (q, k) => Math.hypot(q[0] - s.x, q[1] - s.z) < 8 && (!k || Math.abs(turned(heading(r.points, k, -14), s.from)) < 1),
      )
      if (i < 0) continue
      const long = Math.max(10, Math.round((r.far.at(-1) - r.far[i]) / 10) * 10),
        turn = turned(s.from, heading(r.points, i, 18)),
        old = list.find((o) => o.name === r.to && o.kind === r.kind)
      if (!old) list.push({ name: r.to, kind: r.kind, long, turn })
      else if (old.long > long) Object.assign(old, { long, turn })
    }
    const rows = list
      .sort((a, b) => a.long - b.long)
      .slice(0, 3)
      .sort((a, b) => b.turn - a.turn)
      .map(({ name, kind, long, turn }) => ({
        name,
        kind,
        long,
        colour: 'lift',
        way: turn > 0.45 ? LEFT : turn < -0.45 ? RIGHT : AHEAD,
      }))
    const at = rows.length && stand(s)
    if (at) stood.push({ ...at, a: s.from, rows, at: [s.x, s.z] })
  }
  // In front of whoever comes along, off the road and off the runs, and with nothing between them and it.
  function stand({ x, z, from: a }) {
    const s = Math.sin(a),
      c = Math.cos(a)
    let best = null,
      least = 1e9
    for (let f = 5; f <= 34; f += 1.5)
      for (let o = -16; o <= 16; o += 1) {
        const X = x + s * f + c * o,
          Z = z + c * f - s * o,
          cost = Math.abs(o) + Math.abs(f - 13) * 0.5
        if (cost >= least) continue
        const ends = [-2.6, -1.3, 0, 1.3, 2.6].map((u) => [X + c * u, Z - s * u])
        if (ends.some(([p, q]) => busy(p, q, 0.4) || solid.at(p, q).some((h) => inside(h, p, q, 1.2)))) continue
        if (ends.some(([p, q]) => wide.at(p, q).some((d) => Math.hypot(d.x - p, d.z - q) < d.w + 1.2))) continue
        if (stood.some((o) => Math.hypot(o.x - X, o.z - Z) < 8)) continue
        const seen = Array.from({ length: 12 }, (_, i) => [x + ((X - x) * i) / 12, z + ((Z - z) * i) / 12])
        if (seen.some(([p, q]) => houses.length && solid.at(p, q).some((h) => h.wall && inside(h, p, q)))) continue
        const y = ends.map(([p, q]) => height(p, q))
        if (Math.max(...y) - Math.min(...y) > 2.2 || Math.abs(y[2] - height(x, z)) > 5) continue
        least = cost
        best = { x: X, z: Z, y: y[2] }
      }
    return best
  }
  return stood.map(({ at, ...s }) => s)
}
