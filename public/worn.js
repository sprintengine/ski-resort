// Where everybody has skied since the morning. On every run, and round every lift, there is a list of the tracks that the day brings, and each
// of them has the hour at which it is there. All of it follows from the clock, so friends see the same tracks. This draws nothing: wear.js does.
import { chance, lane } from './crowd.js'
import { spot } from './queue.js'
import { curve } from './ways.js'
const { ceil, cos, floor, hypot, max, min, PI, sin } = Math
export const BATCH = 32, // tracks in one row of numbers
  ROW = 20, // numbers in it
  FIRST = 8.2, // the hour of the first track
  LAST = 16.6 // and of the last one
const STEP = 5, // metres between two points of a way
  PART = 24, // points of it that are looked at together
  DENSE = 4, // tracks for each metre of the width of a run, by the evening
  MOST = 192, // on one way
  OPEN = 160 // metres. Nobody can make out a single new track that is further away.
const clamp = (v, a, b) => max(a, min(b, v)),
  mix = (a, b, t) => a + (b - a) * t
// The hour at which the first `f` of all the tracks of a day are there. The shader has the same.
export const born = (f) => FIRST + (LAST - FIRST) * f ** 0.8

// A line of [x, z, room] as points that lie `STEP` metres apart, each with the way across it.
function evenly(line) {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const long = far.at(-1),
    n = max(2, ceil(long / STEP)),
    pts = new Float32Array((n + 1) * 5) // x, z, across x, across z, room
  for (let k = 0, i = 1; k <= n; k++) {
    const d = (long * k) / n
    while (i < line.length - 1 && far[i] < d) i++
    const [a, b] = [line[i - 1], line[i]],
      f = clamp((d - far[i - 1]) / (far[i] - far[i - 1] || 1), 0, 1)
    pts.set([mix(a[0], b[0], f), mix(a[1], b[1], f), 0, 0, mix(a[2], b[2], f)], k * 5)
  }
  for (let k = 0; k <= n; k++) {
    const [a, b] = [max(0, k - 1) * 5, min(n, k + 1) * 5],
      [u, v] = [pts[b] - pts[a], pts[b + 1] - pts[a + 1]],
      l = hypot(u, v) || 1
    pts.set([-v / l, u / l], k * 5 + 2)
  }
  return { pts, n: n + 1, long }
}

export function worn({ runs, clear = () => true, height = () => 0 }) {
  const ways = [],
    parts = []
  // `many` tracks go along a line by the evening. They begin and end anywhere in its first and last `open` metres.
  function add(line, many, open = 25) {
    if (line.length < 2) return
    const way = Object.assign(evenly(line), { many: clamp(Math.round(many), 1, MOST), seed: ways.length + 1 })
    if (way.long < 4) return
    way.open = min(open, way.long * 0.45)
    way.seen = new Float32Array(way.n) // the hour that each point shows, or 0 where nobody has been near it
    ways.push(way)
    for (let from = 0; from < way.n - 1; from += PART) {
      const to = min(way.n - 1, from + PART),
        mid = ((from + to) >> 1) * 5,
        [x, z] = [way.pts[mid], way.pts[mid + 1]]
      let r = 0
      for (let i = from; i <= to; i++) r = max(r, hypot(way.pts[i * 5] - x, way.pts[i * 5 + 1] - z) + way.pts[i * 5 + 4] + 2)
      parts.push({ way, from, to, x, z, r })
    }
  }
  for (const run of runs) {
    const line = run.line ? lane(run) : run.pts.map(([x, z]) => [x, z, run.w - 1]) // the short cut is not for the crowd
    if (line.length > 8) add(line, DENSE * 2 * (run.w ?? 8) * (/black|shelf/.test(run.colour || run.name) ? 0.55 : 1))
  }

  // Everybody goes to a lift and comes from one. `lift` is one of the lists of arrivals.js and departures.js, once it knows its ways.
  const done = new Set(),
    points = ({ T, count }, from, to) => Array.from({ length: max(0, min(count, to) - max(0, from)) }, (_, i) => [0, 1, 3].map((k) => T[(max(0, from) + i) * 4 + k])),
    // Those who come from all sides, or go there, over open snow.
    fan = (x, z, yaw, out, salt) => {
      const foot = height(x, z)
      for (let i = 0; i < 11; i++) {
        const a = ((i - 5) / 5) * 1.5 + (chance(i, salt, 1) - 0.5) * 0.25,
          d = 28 + 42 * chance(i, salt, 2),
          way = out ? yaw + a : yaw + a + PI,
          to = [x + sin(way) * d, z + cos(way) * d],
          line = out ? curve([x, z], yaw + a * 0.3, to, yaw + a * 1.2) : curve(to, yaw + a * 1.2, [x, z], yaw + a * 0.3),
          n = line.length - 1
        // Not through a house, up a hill or down a cliff.
        if (!line.every(([u, v], k) => clear(u, v, 0.8) && (!k || Math.abs(height(u, v) - height(...line[k - 1])) < 0.45))) continue
        if (out ? height(...to) > foot + 3 : height(...to) < foot - 3) continue
        add(line.map(([u, v], k) => [u, v, mix(1.1, 7, out ? k / n : 1 - k / n)]), 56, d * 0.55)
      }
    }
  function lifts(comes = [], goes = []) {
    for (const q of comes) {
      if (!q.ways || done.has(q)) continue
      done.add(q)
      q.lanes.forEach((l, i) => {
        const end = spot(l, l.far.at(-1))
        for (const [w] of q.ways[i]) add(points(w, w.count - 60, w.count - 3), 120)
        fan(end.x, end.z, end.yaw, false, l.side + 2 + floor(end.x))
        // The queue itself, from where they ski in to the gate.
        const line = []
        for (let s = l.far.at(-1); s > l.far[1]; s -= 2) line.push([spot(l, s).x, spot(l, s).z, 0.9])
        add(line, 60, 3)
      })
    }
    for (const q of goes) {
      if (!q.ways || done.has(q)) continue
      done.add(q)
      for (const w of q.ways) add(points(w.at(-1), 1, 60), 120)
      const { x, z, yaw } = q.off.spot(q.off.long)
      add(q.off.pts.map(([u, v]) => [u, v, 1]), 70, 2)
      fan(x, z, yaw, true, floor(x))
    }
  }

  // New tracks come where nobody looks. `eye` is where the camera is, (fx, fz) the way that it looks and `half` how far it sees to each side,
  // as an angle. What is near by and in the picture keeps the hour that it had. `anew` is for somebody who has just come there.
  function tide(eye, fx, fz, half, hour, anew, reach = 420) {
    const l = hypot(fx, fz),
      least = l > 0.45 ? cos(min(PI, half + 0.5)) * l : -1
    for (const { way, from, to, x, z, r } of parts) {
      const near = hypot(x - eye.x, z - eye.z) < reach + r
      for (let i = from; i <= to; i++) {
        if (!near) {
          way.seen[i] = 0
          continue
        }
        const j = i * 5,
          u = way.pts[j] - eye.x,
          v = way.pts[j + 1] - eye.z,
          room = way.pts[j + 4] + 1,
          // A track may be on either side of the point, all the way out to the edge of the run.
          out = (k) => {
            const [a, b] = [u + way.pts[j + 2] * room * k, v + way.pts[j + 3] * room * k]
            return a * fx + b * fz < least * hypot(a, b)
          },
          d = hypot(u, v)
        if (anew || !way.seen[i] || way.seen[i] > hour || d - room > OPEN || (d > room + 12 && out(-1) && out(0) && out(1))) way.seen[i] = hour
      }
    }
  }
  // Everything that is to be drawn in a square, as rows of numbers, the oldest tracks first.
  let rows = new Float32Array(ROW * 1024)
  function within(x, z, half) {
    const all = []
    let deepest = 0
    for (const p of parts) {
      if (max(Math.abs(p.x - x), Math.abs(p.z - z)) > half + p.r) continue
      const { way } = p,
        { pts, seen } = way
      for (let i = p.from; i < p.to; i++) {
        const j = i * 5,
          room = max(pts[j + 4], pts[j + 9]) + STEP + 2
        if (max(Math.abs(pts[j] - x), Math.abs(pts[j + 1] - z)) > half + room) continue
        const hour = max(seen[i], seen[i + 1])
        if (hour <= FIRST) continue
        all.push(way, i, hour)
        deepest = max(deepest, way.many)
      }
    }
    let n = 0
    for (let base = 0; base < deepest; base += BATCH)
      for (let k = 0; k < all.length; k += 3) {
        const [way, i, hour] = [all[k], all[k + 1], all[k + 2]]
        if (base >= way.many || born(base / way.many) > hour) continue
        if ((n + 1) * ROW > rows.length) {
          const more = new Float32Array(rows.length * 2)
          more.set(rows)
          rows = more
        }
        const o = n++ * ROW,
          j = i * 5,
          { pts, seen } = way,
          long = way.long / (way.n - 1)
        for (let c = 0; c < 4; c++) {
          rows[o + c] = pts[j + c]
          rows[o + 4 + c] = pts[j + 5 + c]
        }
        rows[o + 8] = i * long
        rows[o + 9] = (i + 1) * long
        rows[o + 10] = pts[j + 4]
        rows[o + 11] = pts[j + 9]
        rows[o + 12] = seen[i]
        rows[o + 13] = seen[i + 1]
        rows[o + 14] = way.seed
        rows[o + 15] = base
        rows[o + 16] = way.many
        rows[o + 17] = way.long
        rows[o + 18] = way.open
        rows[o + 19] = 0
      }
    return { rows, n }
  }
  return { ways, parts, add, lifts, tide, within }
}
