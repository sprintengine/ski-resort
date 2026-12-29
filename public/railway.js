// Where the trains are, at any moment, from the shared clock. A train goes to and fro between each station and the next one. When
// somebody wants to leave and no train is due, one is called, which everyone sees as well. Nothing here draws.
import { clamp, frame, mix, pace, smooth } from './ropeway.js'
const { abs, floor, hypot, max, min } = Math
export const STAND = 26 // seconds that a train stands at a station, at least
export const SPEED = 15 // metres a second
export const COME = 7 // seconds that a called train takes to roll in
export const CAR = { l: 13.2, w: 2.7, floor: 0.95, h: 3.35, gap: 0.6 } // a carriage, in metres. Its floor and its top are over the rails
const FROM = 85 // metres. A called train is first seen this far away.
const AWAY = 240 // metres. It is taken out of the picture this far away.
export const LONG = 27 // metres from one end of a train to the other
const JOINED = 25 // metres between the ends of two pieces of the same line
const BESIDE = 70 // metres. A station belongs to every line that passes this close.

// A place on a line as [x, z, y, 1 in a tunnel], from [x, y, z, 1 in a tunnel] or from [x, z].
const xz = (p) => (p.length > 2 ? [p[0], p[2], p[1], p[3] || 0] : p)
// A line as places every few metres apart, with how far along each of them is.
function measure(pts) {
  const far = [0]
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const whole = far.at(-1)
  const spot = (d) => {
    d = clamp(d, 0, whole)
    let a = 0,
      b = far.length - 1
    while (b - a > 1) far[(a + b) >> 1] <= d ? (a = (a + b) >> 1) : (b = (a + b) >> 1)
    const f = (d - far[a]) / (far[b] - far[a] || 1)
    const [p, q] = [pts[a], pts[b]]
    return [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f), p[3] && q[3]] // the height may be unknown
  }
  // The way that the line goes there, taken over the length of a carriage, so that a corner of the survey is a bend.
  const ahead = (d) => {
    const a = spot(d - 6),
      b = spot(d + 6),
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  const nearest = (x, z) => {
    let best = { off: 1e9, d: 0 }
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1],
        dx = pts[i][0] - ax,
        dz = pts[i][1] - az,
        f = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        off = hypot(x - ax - dx * f, z - az - dz * f)
      if (off < best.off) best = { off, d: far[i - 1] + f * (far[i] - far[i - 1]) }
    }
    return best
  }
  return { pts, far, whole, spot, ahead, nearest }
}
// Cuts a line wherever it turns back on itself, as it does at a station that trains leave the way that they came.
export function unfold(pts) {
  const { far, whole, spot } = measure(pts)
  let cut = 0,
    least = 7
  for (let d = 12; d < whole - 12 && !(cut && d > cut + 12); d++) {
    const [a, b] = [spot(d - 6), spot(d + 6)],
      l = hypot(a[0] - b[0], a[1] - b[1])
    if (l < least) [least, cut] = [l, d]
  }
  if (!cut) return [pts]
  const i = far.findIndex((d) => d > cut)
  return [[...pts.slice(0, i), spot(cut)], ...unfold([spot(cut), ...pts.slice(i)])]
}
// Joins pieces whose ends meet, the longest first.
export function join(pieces) {
  const left = pieces.map((p) => p.slice()).filter((p) => p.length > 1),
    out = [],
    long = (p) => p.reduce((s, q, i) => s + (i && hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])), 0)
  left.sort((a, b) => long(b) - long(a))
  while (left.length) {
    let line = left.shift()
    for (let more = true; more;) {
      more = false
      for (const turn of [false, true]) {
        const end = turn ? line[0] : line.at(-1)
        let best = null
        left.forEach((p, i) => {
          for (const [q, back] of [
            [p[0], false],
            [p.at(-1), true],
          ]) {
            const off = hypot(q[0] - end[0], q[1] - end[1])
            if (off < JOINED && (!best || off < best.off)) best = { off, i, back }
          }
        })
        if (!best) continue
        const p = left.splice(best.i, 1)[0]
        if (best.back) p.reverse()
        line = turn ? [...p.reverse(), ...line] : [...line, ...p]
        more = true
      }
    }
    out.push(line)
  }
  return out
}

// `rail` holds the stations, `{ name, x, z }`, and the lines, which are lists of places. A place is [x, y, z, 1 in a tunnel] or [x, z].
// `stops` names the stations that you can go to from every other one, also from another railway. From each one a train also goes to the
// next one each way.
export function railway({ stations: named = [], lines: pieces = [] } = {}, ground, stops = []) {
  // Only pieces of the same railway are joined, because trains do not go on from one railway to another.
  const railways = new Map()
  for (const l of pieces) {
    const name = l.name || ''
    if (!railways.has(name)) railways.set(name, [])
    railways.get(name).push((Array.isArray(l) ? l : l.points).map(xz))
  }
  const lines = [...railways.values()]
    .flatMap(join)
    .flatMap(unfold)
    .map(measure)
    .filter((l) => l.whole > 60)
  const stations = named
    .filter((s) => s.name)
    .map((s) => {
      const stops = lines.map((line, i) => ({ line: i, ...line.nearest(s.x, s.z) })).filter((q) => q.off < BESIDE)
      return { name: s.name, at: [s.x, s.z], face: s.face, stops }
    })
    .filter((s) => s.stops.length)
  // Between each station and the next on a line, one train goes to and fro.
  const sections = []
  lines.forEach((line, i) => {
    const on = stations
      .flatMap((s, k) =>
        s.stops.filter((q) => q.line === i).map((q) => ({ s: k, d: clamp(q.d, LONG / 2, line.whole - LONG / 2) })),
      )
      .sort((a, b) => a.d - b.d)
    for (const stop of on) stations[stop.s].stops.find((q) => q.line === i).d = stop.d
    for (let j = 1; j < on.length; j++) {
      const [a, b] = [on[j - 1], on[j]],
        long = b.d - a.d
      if (long < 150) continue
      const run = pace(long, (m) => mix(1, max(SPEED, long / 130), smooth(-6, 110, min(m, long - m))))
      sections.push({ line: i, from: a.s, to: b.s, a: a.d, long, run, secs: run.total })
    }
  })
  const beat = max(60, ...sections.map((s) => s.secs)) + STAND
  // Which stations a train can reach from each one, however many times it has to change on the way.
  const group = stations.map((_, i) => i),
    head = (i) => (group[i] === i ? i : head(group[i]))
  lines.forEach((_, i) => {
    const on = stations.flatMap((s, k) => (s.stops.some((q) => q.line === i) ? [k] : []))
    for (const k of on) group[head(k)] = head(on[0])
  })
  const few = (i, k) =>
    stops.includes(stations[k].name) || sections.some((s) => (s.from === i && s.to === k) || (s.from === k && s.to === i))
  stations.forEach((s, i) => {
    const stop = s.stops.reduce((a, b) => (a.off <= b.off ? a : b)),
      line = lines[stop.line],
      [x, z] = line.spot(stop.d),
      [fx, fz] = line.ahead(stop.d)
    // The platform is on the side where no other track is and where the ground is more level.
    const rough = [1, -1].map((side) => {
      const put = frame(x, z, fx * side, fz * side),
        ys = [-8, 0, 8].flatMap((v) => [3, 9, 16, 24].map((u) => ground(...put(u, v))))
      const [mx, mz] = put(11, 0),
        track = lines.some((l) =>
          l.pts.some(([a, b]) => {
            const [u, v] = [(a - x) * -fz * side + (b - z) * fx * side, (a - x) * fx * side + (b - z) * fz * side]
            return hypot(a - mx, b - mz) < 40 && u > 3 && u < 22 && abs(v) < 18
          }),
        )
      return max(...ys) - min(...ys) + (track ? 1e3 : 0)
    })
    // `face` is a place that it has to look at, where only one side leads to the snow. `frame` puts what is beside the track at -fz, fx.
    const side = s.face ? ((s.face[0] - x) * -fz + (s.face[1] - z) * fx > 0 ? 1 : -1) : rough[0] <= rough[1] + 0.5 ? 1 : -1
    Object.assign(s, {
      ...{ i, line: stop.line, d: stop.d, x, z, side, fx: fx * side, fz: fz * side },
      reach: stations.flatMap((_, k) =>
        k !== i && (few(i, k) || (head(k) === head(i) && !stations.some((s, j) => head(j) === head(i) && stops.includes(s.name))))
          ? [k]
          : [],
      ),
    })
  })
  // Where the middle of the train of a section is. All of them go up together, and then all of them come down, so that no two are
  // ever at the same station.
  const train = (s, sec) => {
    const n = floor(sec / beat),
      up = n % 2 === 0,
      u = clamp((sec - n * beat - STAND) / s.secs, 0, 1),
      gone = s.run.reach(u)
    return { line: s.line, d: s.a + (up ? gone : s.long - gone), moving: u > 0 && u < 1 }
  }
  // How long the train that stands at a station will still be there, or 0, and how long it is until the next one gets there.
  const due = (i, sec) => {
    let stays = 0,
      comes = 1e9
    const n = floor(sec / beat)
    for (const s of sections) {
      if ((s.from !== i && s.to !== i) || s.line !== stations[i].line) continue
      for (let k = n - 1; k < n + 3; k++) {
        if ((k % 2 === 0 ? s.to : s.from) !== i) continue
        const from = k * beat + STAND + s.secs,
          to = (k + 1) * beat + STAND
        if (sec >= from && sec < to) stays = max(stays, to - sec)
        if (from > sec) comes = min(comes, from - sec)
      }
    }
    return { stays, comes }
  }
  // Which end a called train comes from: the one that has more line.
  const from = (i) => (stations[i].d > lines[stations[i].line].whole / 2 ? -1 : 1)
  return { lines, stations, sections, beat, train, due, from }
}
// Whether a train has to be called for somebody who comes to the station now. One that is there, or nearly there, will do.
export const needed = ({ stays, comes }) => stays < 14 && comes > 24
// How far a called train is from its place at the station, in metres along the line. It is called at `t0` and leaves at `t1`, or has
// not left yet. The answer is null when it is out of sight.
export function called({ t0, t1, from }, sec) {
  const t = sec - t0
  if (t < 0) return null
  if (t1 && sec > t1) {
    const gone = 0.75 * (sec - t1) ** 2
    return gone > AWAY ? null : from * gone
  }
  return t < COME ? from * FROM * (1 - t / COME) ** 2 : 0
}
