// The piste machines, which flatten the runs at night: which part of a run each crew has, and where each machine is. All of that follows
// from the shared clock alone, so friends see the same machines. This draws nothing: nightshift.js does.
import { DAY, EVENING, NIGHT } from './clock.js'
import { chance, lane } from './crowd.js'
const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin, sqrt } = Math
export const WIDE = 4.7, // metres of snow that one machine combs
  APART = 4.4, // from the middle of one strip to the middle of the next, so that no snow is left between them
  BODY = { w: 4.3, front: 4.4, back: 4.6, tall: 3.1 } // of a machine, from its middle
const STEP = 2, // metres between two points of a way
  LONG = 640, // the most metres of a run that one crew takes, so that they get right across it in a night
  SHORT = 150,
  STEEP = 0.46, // metres down for each metre. It is too steep for them beyond that
  BEHIND = 12, // metres from one machine of a pair to the other
  EASES = 3, // seconds in which they stop and get going
  TURNS = 6, // seconds that it takes to turn round
  CELL = 8, // metres. Two crews never come into the same square
  OUT = 30, // seconds after 17:00 at which the first of them come, which is 17:20
  SPREAD = 26, // seconds until the last of them have come
  HOME = NIGHT - 22, // and when the last ones go, which is 7:00
  DARK = EVENING + 8 // after 21:20 for the runs that have floodlights until 21:00
const clamp = (v, a, b) => max(a, min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  wrap = (a) => atan2(sin(a), cos(a))

// The middle of a run as points that lie `STEP` metres apart, with the room beside each. Its corners are rounded.
function evenly(pts) {
  const all = [[...pts[0]]]
  let left = STEP
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = hypot(b[0] - a[0], b[1] - a[1])
    let at = left
    for (; at <= long; at += STEP) all.push([0, 1, 2].map((k) => mix(a[k], b[k], at / long)))
    left = at - long
  }
  const R = 5
  return all.map((p, i) => {
    const r = min(R, i, all.length - 1 - i),
      s = [0, 0]
    for (let j = i - r; j <= i + r; j++) for (const k of [0, 1]) s[k] += all[j][k] / (2 * r + 1)
    return [s[0], s[1], p[2] - hypot(s[0] - p[0], s[1] - p[1])]
  })
}
// Which strips are free at a point of a run, as bits. They are counted in half strips, `MID` of them to each side.
const MID = 7,
  HALF = APART / 2
// The widest row of bits, as how many strips fit into it and where its middle is. The same few come up again and again.
const known = []
const widest = (bits) => (known[bits] ??= widestOf(bits))
function widestOf(bits) {
  let best = 0,
    mid = 0,
    n = 0
  for (let k = 0; k <= MID * 2 + 1; k++) {
    if ((bits >> k) & 1) n++
    else {
      if (n > best) [best, mid] = [n, k - (n + 1) / 2]
      n = 0
    }
  }
  return { strips: best ? floor((best - 1) / 2) + 1 : 0, mid: (mid - MID) * HALF }
}

// One crew: a machine, or two of them where there is room for four strips. They go up and down, `rows` times until they are across the run
// and then back again, and turn round at each end. The second one keeps a little behind the first and one strip beside it.
function crew(pts, way, { strips, mid }, i, late) {
  const luck = (k) => chance(i, 90 + k),
    pair = strips > 3,
    rows = min(4, pair ? floor(strips / 2) : strips),
    n = pair ? rows * 2 : rows,
    side = luck(0) < 0.5 ? -1 : 1,
    offs = Array.from({ length: n }, (_, k) => mid + side * (k - (n - 1) / 2) * APART),
    speed = 4.6 + luck(1),
    edge = (pair ? HALF * 2 : HALF) + 5, // the metres at each end that they need to turn round in
    long = (pts.length - 1) * STEP - edge * 2 - (pair ? BEHIND : 0),
    drive = long / speed + EASES
  return {
    ...{ i, pts, way, offs, rows, speed, edge, long, drive, late, machines: pair ? 2 : 1, down: luck(2) < 0.5 },
    from: (late ? DARK : OUT) + (late ? 8 : SPREAD) * luck(3),
    until: HOME - 14 * luck(4),
    leg: drive + TURNS,
    x: pts[pts.length >> 1][0],
    z: pts[pts.length >> 1][1],
  }
}
// How many seconds the night has lasted. It is less than 0 by day.
export const night = (sec) => (sec % (DAY + NIGHT)) - DAY
export const works = (c, sec) => night(sec) >= c.from && night(sec) < c.until
// Which row a crew is on, and how far along it a machine is after `u` seconds. They start and stop gently.
const rowOf = (c, leg) => {
  const m = leg % (2 * c.rows - 2)
  return m < c.rows ? m : 2 * c.rows - 2 - m
}
const far = ({ speed: v, long, drive }, u) =>
  u < EASES ? (v * u * u) / 2 / EASES : u < drive - EASES ? v * (u - EASES / 2) : u < drive ? long - (v * (drive - u) ** 2) / 2 / EASES : long
// And the other way round: when it has come so far.
const when = ({ speed: v, long, drive }, d) => {
  const slow = (v * EASES) / 2
  return d < slow ? sqrt((2 * EASES * max(0, d)) / v) : d < long - slow ? d / v + EASES / 2 : drive - sqrt((2 * EASES * max(0, long - d)) / v)
}
const offOf = (c, k, row) => c.offs[row * c.machines + k]
// Where along its part of the run a machine is that has gone `d` metres of a leg.
const along = (c, k, leg, d) => c.edge + ((leg % 2 === 0) === c.down ? d : c.long - d) + (c.machines - 1 - k) * BEHIND
function spot(c, s, off, to) {
  const q = clamp(s / STEP, 0, c.pts.length - 1.001),
    i = q | 0,
    f = q - i,
    [a, b] = [c.pts[i], c.pts[i + 1]],
    way = c.way[i] + wrap(c.way[i + 1] - c.way[i]) * f
  to.x = mix(a[0], b[0], f) + cos(way) * off
  to.z = mix(a[1], b[1], f) - sin(way) * off
  to.yaw = way
  return to
}
// Where machine `k` of a crew is after `t` seconds of work, as { x, z, yaw, speed }.
export function at(c, k, t, to) {
  t = max(0, t)
  const leg = floor(t / c.leg),
    u = t - leg * c.leg,
    ahead = (leg % 2 === 0) === c.down ? 1 : -1,
    [a, b] = [offOf(c, k, rowOf(c, leg)), offOf(c, k, rowOf(c, leg + 1))],
    w = clamp((u - c.drive) / TURNS, 0, 1),
    turn = PI * w * w * (3 - 2 * w),
    r = (b - a) / 2
  spot(c, along(c, k, leg, far(c, u)) + ahead * abs(r) * sin(turn), a + r * (1 - cos(turn)), to)
  to.yaw = wrap(to.yaw + atan2(Math.sign(r) * sin(turn), ahead * cos(turn)))
  to.speed = u < c.drive ? min(c.speed, (c.speed * u) / EASES, (c.speed * (c.drive - u)) / EASES) : 1
  return to
}
// The strips that a machine leaves behind in a night, as lists of { x, z, yaw, t }, where `t` is the second of its work in which the
// snow there is combed.
export const TAIL = 3.8 // metres from the middle of a machine to the roller that combs the snow
export const strips = (c, k) =>
  Array.from({ length: c.rows }, (_, leg) => {
    const all = []
    for (let d = 0; d <= c.long; d += STEP) {
      const p = spot(c, along(c, k, leg, d), offOf(c, k, leg), {})
      if ((leg % 2 === 0) !== c.down) p.yaw += PI
      p.t = leg * c.leg + when(c, min(c.long, d + TAIL)) + max(0, d + TAIL - c.long) / 2
      all.push(p)
    }
    return all
  }).filter((all) => all[0].t < c.until - c.from)

// What is only true in one game: a crew waits for somebody who is in front of one of its machines. `late` is how many seconds it is behind
// the clock, and it catches up as soon as the way is free.
const CATCH = 1.4,
  STOPS = 1.2 // seconds
export function wait(c, blocked, dt) {
  const want = blocked ? 0 : c.behind > 0 ? CATCH : 1
  c.pace = clamp(want, (c.pace ?? 1) - dt / STOPS, (c.pace ?? 1) + dt / STOPS)
  c.behind = max(0, (c.behind || 0) + (1 - c.pace) * dt)
}
// A place as a machine sees it: how far ahead of its middle it is, and how far beside.
const seenFrom = (m, x, z) => {
  const [s, k] = [sin(m.yaw), cos(m.yaw)]
  return [(x - m.x) * s + (z - m.z) * k, (x - m.x) * k - (z - m.z) * s]
}
// Whether somebody at a place is in its way.
export function inWay(m, x, z) {
  const [on, side] = seenFrom(m, x, z)
  return on > 0 && on < BODY.front + 6 && abs(side) < BODY.w / 2 + 1
}
// Pushes somebody with a radius of `r` out of a machine by the shortest way, and answers with the way that the wall there faces.
export function shove(m, p, r) {
  if (abs(p.x - m.x) + abs(p.z - m.z) > 12 || p.y > m.y + BODY.tall || p.y < m.y - 3) return null
  const [on, side] = seenFrom(m, p.x, p.z),
    ends = on > 0 ? BODY.front + r - on : BODY.back + r + on,
    sides = BODY.w / 2 + r - abs(side)
  if (ends <= 0 || sides <= 0) return null
  const [a, b] = ends < sides ? [on > 0 ? 1 : -1, 0] : [0, side > 0 ? 1 : -1],
    x = a * sin(m.yaw) + b * cos(m.yaw),
    z = a * cos(m.yaw) - b * sin(m.yaw),
    out = min(ends, sides)
  p.x += x * out
  p.z += z * out
  return { x, y: 0, z }
}

// Where they may not go, as [x, z, metres]: near the end of a lift, where people queue, over a railway, and along the rope of a drag lift.
export function shut(planned, ends) {
  const { lifts, trains } = planned || { lifts: [], trains: { lines: [] } },
    every = (long, f) => Array.from({ length: ceil(long / 5) }, (_, i) => f(i * 5)),
    rails = trains.lines.flatMap((l) => every(l.whole, l.spot)).filter((p) => !p[3]), // over a tunnel they may go
    ropes = lifts
      .filter((l) => l.kind === 'drag')
      .flatMap(({ ends: [a, b] }) => {
        const long = hypot(b.x - a.x, b.z - a.z)
        return every(long, (d) => [a.x + ((b.x - a.x) * d) / long, a.z + ((b.z - a.z) * d) / long])
      })
  return [
    ...[...ends, ...lifts.flatMap((l) => l.ends)].map(({ x, z }) => [x, z, 32]),
    ...rails.map(([x, z]) => [x, z, 7]),
    ...ropes.map(([x, z]) => [x, z, 5]),
  ]
}

// All of the crews. `clear(x, z, r)` says whether a place is free of buildings, `closed` lists places that they keep away from, such as a
// queue, as [x, z, metres], and `lit(run)` says whether a run has floodlights, so that they only come once those are out. `breathe` is called between two runs.
export async function groomers({ runs, height, clear, closed = [], lit = () => false, breathe = () => {} }) {
  const crews = [],
    taken = new Set(),
    cell = (x, z) => floor(x / CELL) * 1e5 + floor(z / CELL),
    // Takes every square that is within `r` metres of a place, or a little more.
    take = (x, z, r) => {
      for (let a = -r; a < r + CELL; a += CELL) for (let b = -r; b < r + CELL; b += CELL) taken.add(cell(x + min(a, r), z + min(b, r)))
    },
    // The lit ones choose first. Where another run crosses one of them, nobody may be too early there.
    all = runs.map((run, n) => ({ run, n, late: !!lit(run) })).sort((a, b) => b.late - a.late || a.n - b.n)
  for (const p of closed) take(...p)
  for (const { run, late } of all) {
    if (run.name === 'shelf' || run.pts.length < SHORT / 2 || max(...lane(run).map((p) => p[2])) < WIDE) continue
    const pts = evenly(lane(run)),
      last = pts.length - 1,
      y = pts.map(([x, z]) => height(x, z)),
      way = pts.map((_, i) => {
        const [a, b] = [pts[max(0, i - 1)], pts[min(last, i + 1)]]
        return atan2(b[0] - a[0], b[1] - a[1])
      }),
      beside = (i, k) => [pts[i][0] + cos(way[i]) * k * HALF, pts[i][1] - sin(way[i]) * k * HALF],
      free = pts.map(([, , room], i) => {
        const [a, b] = [max(0, i - 5), min(last, i + 5)],
          bend = wrap(way[b] - way[a]) / ((b - a) * STEP)
        if (abs(y[a] - y[b]) / ((b - a) * STEP) > STEEP) return 0
        let bits = 0
        for (let k = -MID; k <= MID; k++) {
          const off = k * HALF
          // They cannot follow the inside of a bend that is tighter than they are, and there they would comb the same snow twice.
          if (abs(off) > room - 1 || off * bend > 0.5) continue
          const [u, v] = beside(i, k)
          if (!taken.has(cell(u, v)) && abs(height(u, v) - y[i]) < abs(off) * STEEP + 0.4) bits |= 1 << (k + MID)
        }
        // Looking for trees and houses takes the longest, so it is only done where there may be room enough.
        if (widest(bits).strips < 2) return 0
        for (let k = -MID; k <= MID; k++) if ((bits >> (k + MID)) & 1 && !clear(...beside(i, k), 2.6)) bits &= ~(1 << (k + MID))
        return bits
      })
    // As much snow as a crew can get that begins at point `i`.
    const most = (i) => {
      let bits = free[i],
        best = { much: 0 }
      for (let j = i; j < pts.length && j - i <= LONG / STEP; j++) {
        bits &= free[j]
        const w = widest(bits),
          much = min(8, w.strips) * (j - i)
        if (w.strips < 2) break
        if (much > best.much && (j - i) * STEP >= SHORT) best = { much, i, end: j, w }
      }
      return best
    }
    for (let i = 0; i + SHORT / STEP < pts.length; ) {
      // They may begin a little further down, where they get past a sign or a house at the top.
      let best = most(i)
      for (let j = i + 10; j <= i + 60 && j < pts.length; j += 10) {
        const other = most(j)
        if (other.much > best.much * 1.15) best = other
      }
      if (!best.much) {
        i += 10
        continue
      }
      const { end, w: has } = best
      i = best.i
      const own = pts.slice(i, end + 1),
        c = crew(own, way.slice(i, end + 1), has, crews.length, late)
      crews.push(Object.assign(c, { run }))
      // Everything that they come over belongs to them, and a square more, so that nobody else comes close.
      for (const [q, [x, z]] of own.entries()) for (const off of c.offs) take(x + cos(c.way[q]) * off, z - sin(c.way[q]) * off, CELL)
      for (let j = (i = end + 1); j < pts.length; j++)
        for (let k = -MID; k <= MID; k++) if (taken.has(cell(...beside(j, k)))) free[j] &= ~(1 << (k + MID))
    }
    await breathe()
  }
  return crews
}
