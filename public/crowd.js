// The other people on the mountain: which runs they take, how well they ski, and where each of them is. All of that follows from the
// shared clock alone, so that friends see the same people in the same places. This draws nothing, so it can be tested by itself.
import { about, FURTHER, mouthOf, toLift } from './homing.js'
import { filled } from './queue.js'
import { hypot } from './sums.js'
export const VERSION = 4 // of the crowd. Two games only agree about who number 17 is if they have the same one.
export const STEP = 0.5 // seconds between the entries of a course
const TAU = Math.PI * 2,
  D = 0.2, // seconds between the spots that a speed and a turn are measured from
  G = 9.81
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// A number from 0 to 1 that only depends on what it is given. The shared `rnd` of the mountain is not for people: one more person would
// move every tree.
export const chance = (a, b = 0, c = 0) => {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 13, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

// How well people ski. `speed` is [on the flat, more for each metre down per metre, least, most] in metres a second, and `turn` is
// [on the flat, less where it is steep, least, most] metres for a pair of turns. `steep` is how far they point across the hill, `pull` the
// hardest that a turn may pull at them (metres a second, each second), and `swing` how far their skis turn under them.
// `share` is how much of the run's width they use. `far` is how many metres they go before they have a rest, `falls` how often a stop is
// a fall, `tidy` how far they move to the side for a stop, and `likes` how much they are drawn to a run of each colour.
export const LEVELS = [
  {
    name: 'beginner',
    ...{ of: 0.3, speed: [2.1, 3.2, 1.9, 2.9], turn: [0, 0, 18, 62], steep: 1.05, pull: 1.6, swing: 0, swell: 0.28 },
    ...{ share: [0.72, 1], wide: [9, 13], plough: true, gap: 2.4, far: 900, falls: 0.3, tidy: 0.3, rests: 170 },
    likes: { green: 1.2, blue: 1, red: 0.03, black: 0 },
    joins: ['green', 'blue'],
  },
  {
    name: 'intermediate',
    ...{ of: 0.45, speed: [4.6, 15, 4.2, 9.5], turn: [46, 40, 28, 46], steep: 0.75, pull: 5.8, swing: 0.13, swell: 0.18 },
    ...{ share: [0.3, 0.6], wide: [2.4, 5.4], plough: false, gap: 1.6, far: 2300, falls: 0.07, tidy: 1, rests: 260 },
    likes: { green: 0.5, blue: 0.75, red: 1, black: 0.12 },
    joins: ['green', 'blue', 'red'],
  },
  {
    name: 'expert',
    ...{ of: 0.25, speed: [7, 19, 6.5, 14], turn: [27, 14, 19, 27], steep: 0.42, pull: 8.2, swing: 0.17, swell: 0.08 },
    ...{ share: [0.2, 0.4], wide: [0.9, 1.9], plough: false, gap: 1.2, far: 3600, falls: 0.02, tidy: 1, rests: 420 },
    likes: { green: 0.05, blue: 0.12, red: 0.9, black: 2.2 },
    joins: ['green', 'blue', 'red', 'black'],
  },
]
export const [BEGINNER, INTERMEDIATE, EXPERT] = [0, 1, 2]
// What they ride is told by the numbers of KINDS in loadout.js. Of all of them so many are on a board, and of those who begin on a run that is
// gentle enough for it so many are on a sledge. Their level is one of its own. Nobody sledges down anything as steep as 20 degrees.
const [BOARD, SLEDGE] = [1, 2],
  BOARDS = 0.3
export const SLEDGERS = {
  name: 'sledger',
  ...{ of: 0.08, speed: [4.4, 13, 4, 8.6], turn: [58, 50, 40, 62], steep: 0.5, pull: 3.4, swing: 0.05, swell: 0.06 },
  ...{ share: [0.25, 0.6], wide: [2, 5], plough: false, gap: 2.2, far: 1500, falls: 0.16, tidy: 1, rests: 220 },
  likes: { green: 1.2, blue: 1, red: 0.5, black: 0 },
  joins: ['green', 'blue', 'red'],
}
const GENTLE = Math.tan((20 * Math.PI) / 180),
  SHORT = 120 // points of a way, 1.5 m apart, and nothing shorter is worth it
// How steep the steepest 40 m of a way are, as metres down for each metre along.
export function steepest({ pts }, height) {
  const y = pts.map((p) => height(p[0], p[1])),
    far = [0]
  let most = 0
  for (let i = 1, j = 0; i < pts.length; i++) {
    far.push(far[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    while (far[i] - far[j + 1] >= 40) j++
    if (far[i] - far[j] >= 40) most = Math.max(most, (y[j] - y[i]) / (far[i] - far[j]))
  }
  return most
}
const EDGE = 1, // metres that everybody keeps between their boots and the side of the groomed snow
  colourOf = (run) => run.colour || run.name

/* ---------- ways down ---------- */
// The middle of the way that somebody takes, and how much room there is on each side of it: [x, z, metres].
export function lane(run) {
  return (run.lane ??= run.line.map((p, i) => {
    const wide = run.wide?.[i] ?? run.w,
      off = run.pts[i] ? hypot(p[0] - run.pts[i][0], p[1] - run.pts[i][1]) : 0
    // The third number of a line of its own is a share of the width, but in the points of the run it is the width itself.
    if (p === run.pts[i]) return [p[0], p[1], Math.max(0, wide - EDGE)]
    return [p[0], p[1], Math.max(0, Math.min(wide * (p[2] ?? 1), wide - off) - EDGE)]
  }))
}
// Where the end of a run comes out: on another run that goes on from there, and not back up the way that they came from.
function onward(run, runs) {
  if (run.onward) return run.onward
  const a = lane(run),
    [x, z] = a.at(-1),
    [u, v] = a.at(-8) || a[0],
    out = []
  for (const to of runs) {
    if (to === run) continue
    const b = lane(to)
    let best = 1e9,
      at = 0
    for (let i = 0; i < b.length - 60; ) {
      const d = hypot(b[i][0] - x, b[i][1] - z) - b[i][2]
      if (d < best) [best, at] = [d, i]
      i += Math.max(1, Math.floor((d - 20) / 2)) // the points are less than 2 m apart, so this many cannot be near
    }
    if (best > 0) continue
    const [p, q] = [b[at], b[at + 8]]
    if ((q[0] - p[0]) * (x - u) + (q[1] - p[1]) * (z - v) > 0) out.push([to, at])
  }
  return (run.onward = out)
}
// A way of about `far` metres that begins at point `from` of a run and goes on over the runs that follow it. `pick` chooses where the way parts.
export function wayDown(run, from, far, joins, runs, pick) {
  const pts = [],
    been = new Set()
  let long = 0,
    at = from
  while (run && !been.has(run)) {
    been.add(run)
    const a = lane(run),
      old = pts.at(-1),
      off = old ? [old[0] - a[at][0], old[1] - a[at][1]] : [0, 0]
    // Nobody stops just short of the end.
    let rest = 0
    for (let i = at + 1; i < a.length; i++) rest += hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])
    const most = long + rest < far * 1.35 ? 1e9 : far
    for (let i = at; i < a.length && long < most; i++) {
      // They come onto the next run at its side, and find its middle as they go.
      const k = 1 - smooth(0, 34, i - at),
        [x, z, room] = a[i],
        p = [x + off[0] * k, z + off[1] * k, Math.max(0, room - Math.hypot(...off) * k)],
        last = pts.at(-1),
        d = last ? hypot(p[0] - last[0], p[1] - last[1]) : 0
      if (last && d < 0.6) continue
      long += d
      pts.push(p)
    }
    if (long > far * 0.8) break
    const next = onward(run, runs).filter(([r]) => joins.includes(colourOf(r)) && !been.has(r))
    ;[run, at] = next.length ? next[pick % next.length] : [null, 0]
  }
  return { pts }
}
// Nobody skis through a queue. Where one takes up a part of a way, the way goes past it on the side that has more room, and is as much
// narrower. A way that ends at a queue stops short of it. `lines` are the queues, each as a list of [x, z] about a metre apart, see `filled` in queue.js.
const WIDE = 3.2, // metres from the middle of a queue to whoever skis past it
  BESIDE = 6, // how many points of a way before and after a queue already keep clear of it,
  JOINS = 30, // in how many one queue follows on another,
  ENDS = 40, // metres from a queue in which the way may end that stops short of it
  BENDS = 0.22 // and how many metres to the side a way may go for each metre along
export function past(pts, lines) {
  const n = pts.length,
    taken = new Array(n).fill(null)
  let any = false,
    [west, east, north, south] = [1e9, -1e9, 1e9, -1e9]
  for (const [x, z] of pts) {
    west = Math.min(west, x)
    east = Math.max(east, x)
    north = Math.min(north, z)
    south = Math.max(south, z)
  }
  for (const line of lines) {
    const [cx, cz] = line[line.length >> 1],
      reach = line.length / 2 + 45
    if (cx < west - reach || cx > east + reach || cz < north - reach || cz > south + reach) continue
    for (let i = 0; i < n; i++) {
      const [x, z, room] = pts[i]
      if (Math.abs(x - cx) > reach || Math.abs(z - cz) > reach) continue
      const [a, b] = [pts[Math.max(0, i - 4)], pts[Math.min(n - 1, i + 4)]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      for (const [u, v] of line) {
        const along = (u - x) * dx + (v - z) * dz,
          side = (v - z) * dx - (u - x) * dz
        if (Math.abs(along) > WIDE || Math.abs(side) > room + WIDE) continue
        const t = (taken[i] ??= [1e9, -1e9])
        t[0] = Math.min(t[0], side - WIDE)
        t[1] = Math.max(t[1], side + WIDE)
        any = true
      }
    }
  }
  if (!any) return pts
  const last = taken.findLastIndex((t) => t)
  let left = 0
  for (let i = last; i < n - 1 && left < ENDS; i++) left += hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
  if (left < ENDS) {
    let from = last
    for (let i = last; i >= from - JOINS; i--) if (taken[i]) from = i
    if (from > 2 * JOINS) return past(pts.slice(0, from - BESIDE), lines)
  }
  const off = new Array(n).fill(0),
    room = pts.map((p) => p[2])
  for (let i = 0; i < n; i++) {
    if (!taken[i]) continue
    let end = i
    for (let j = i; j < n && j <= end + JOINS; j++) if (taken[j]) end = j
    // One side for all of it, or they would have to go back through the queue.
    let [left, right] = [1e9, 1e9]
    for (let j = i; j <= end; j++)
      if (taken[j]) [left, right] = [Math.min(left, taken[j][0] + pts[j][2]), Math.min(right, pts[j][2] - taken[j][1])]
    const from = Math.max(0, i - BESIDE),
      to = Math.min(n - 1, end + BESIDE)
    for (let j = from; j <= to; j++) {
      let [low, high] = [-pts[j][2], pts[j][2]]
      for (let k = Math.max(i, j - BESIDE); k <= Math.min(end, j + BESIDE); k++)
        if (taken[k]) [low, high] = left > right ? [low, Math.min(high, taken[k][0])] : [Math.max(low, taken[k][1]), high]
      // Where there is no room at all on the run they go by just beside it.
      off[j] = high > low ? (low + high) / 2 : left > right ? high : low
      room[j] = Math.max(0, (high - low) / 2)
    }
    i = end
  }
  // They set out for that side in good time, and are as slow to come back.
  const eased = off.slice()
  for (const [first, last, step] of [
    [1, n, 1],
    [n - 2, -1, -1],
  ])
    for (let i = first; i !== last; i += step) {
      const p = eased[i - step],
        most = Math.max(0, Math.abs(p) - BENDS * hypot(pts[i][0] - pts[i - step][0], pts[i][1] - pts[i - step][1]))
      if (Math.abs(eased[i]) < most) eased[i] = Math.sign(p) * most
    }
  return pts.map((p, i) => {
    if (!eased[i]) return p
    const [a, b] = [pts[Math.max(0, i - 4)], pts[Math.min(n - 1, i + 4)]],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      // Whoever only goes over there or comes back has what is left of the run on that side.
      free = eased[i] === off[i] ? room[i] : Math.min(room[i], Math.max(0, p[2] - Math.abs(eased[i])))
    return [p[0] - ((b[1] - a[1]) / l) * eased[i], p[1] + ((b[0] - a[0]) / l) * eased[i], free]
  })
}
// The corners of a way are rounded, and there is less room where that takes them off its middle.
function rounded({ pts, off, end }, r = 6) {
  return pts.map((p, i) => {
    if (off !== undefined && i > off - r && i < end + r) return [p[0], p[1], 0]
    // A corner that is tight for a narrow run is rounded less, or they would leave the run there.
    for (let k = Math.min(r, i, pts.length - 1 - i); ; k--) {
      let x = 0,
        z = 0
      for (let j = i - k; j <= i + k; j++) {
        x += pts[j][0]
        z += pts[j][1]
      }
      x /= 2 * k + 1
      z /= 2 * k + 1
      const free = (p[2] ?? 6) - hypot(x - p[0], z - p[1])
      if (free >= 0 || k < 1) return [x, z, Math.max(0, free)]
    }
  })
}
// A way down as somebody of a level skis it: where they are after each half second, how far they are through their turns, and how much
// room they have, as [x, z, turns, room] one after another. They are faster where it is steep, and slow down for a bend before
// they are in it. `clear` says whether a place is free of buildings, and `last` how fast they may be at the end.
export function course(path, height, level = LEVELS[INTERMEDIATE], clear = () => true, last = Infinity) {
  const q = rounded(path),
    n = q.length - 1,
    y = q.map(([x, z]) => height(x, z)),
    far = [0],
    room = [],
    v = [],
    phi = [0],
    { speed, turn } = level
  for (let i = 0; i < n; i++) far.push(far[i] + hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]))
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, i - 12),
      b = Math.min(n, i + 14),
      steep = (y[a] - y[b]) / Math.max(1, far[b] - far[a]),
      [c, d] = [Math.max(0, i - 4), Math.min(n, i + 4)],
      bend = Math.abs(
        wrap(Math.atan2(q[d][0] - q[i][0], q[d][1] - q[i][1]) - Math.atan2(q[i][0] - q[c][0], q[i][1] - q[c][1])),
      ),
      round = i === 0 || i === n ? 0 : bend / Math.max(1, (far[d] - far[c]) / 2)
    v.push(Math.min(clamp(speed[0] + speed[1] * steep, speed[2], speed[3]), Math.sqrt(2.6 / Math.max(round, 1e-3))))
    const [x, z] = q[i],
      [ux, uz] = [(q[d][0] - q[c][0]) / (far[d] - far[c]), (q[d][1] - q[c][1]) / (far[d] - far[c])]
    let free = q[i][2]
    for (let k = i % 3 ? 5 : 0; k < 5 && free > 0; k++) {
      if (clear(x - uz * free, z + ux * free, 0.5) && clear(x + uz * free, z - ux * free, 0.5)) break
      free = Math.max(0, free - 2)
    }
    room.push(free)
    // A beginner crosses the whole run and back, so their turns are as long as it is wide.
    const long = level.plough ? free * 5.2 : turn[0] - turn[1] * steep
    if (i < n) phi.push(phi[i] + (TAU * (far[i + 1] - far[i])) / clamp(long, turn[2], turn[3]))
  }
  // Room does not come and go from one step to the next, and nor does speed.
  for (let i = 1; i <= n; i++) {
    const d = far[i] - far[i - 1]
    room[i] = Math.min(room[i], room[i - 1] + d * 0.3)
    v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 1.3 * d))
  }
  v[n] = Math.min(v[n], last)
  for (let i = n - 1; i >= 0; i--) {
    const d = far[i + 1] - far[i]
    room[i] = Math.min(room[i], room[i + 1] + d * 0.3)
    v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 1.3 * d))
  }
  const T = []
  let t = 0
  for (let i = 0; i < n; i++) {
    const took = (far[i + 1] - far[i]) / ((v[i] + v[i + 1]) / 2)
    while ((T.length / 4) * STEP <= t + took) {
      const f = ((T.length / 4) * STEP - t) / took
      T.push(mix(q[i][0], q[i + 1][0], f), mix(q[i][1], q[i + 1][1], f), mix(phi[i], phi[i + 1], f), mix(room[i], room[i + 1], f))
    }
    t += took
  }
  const count = T.length / 4
  return { T: Float32Array.from(T), count, long: (count - 1) * STEP, metres: far[n] }
}
// One value of a course and how fast it changes, `g` seconds down it. It is read as a curve without corners, or the turns would jerk at
// every entry.
export function read({ T, count }, g, k, to) {
  g = clamp(g / STEP, 1, count - 3.001)
  const i = g | 0,
    f = g - i,
    e = 1 - f,
    a = T[(i - 1) * 4 + k],
    b = T[i * 4 + k],
    c = T[(i + 1) * 4 + k],
    d = T[(i + 2) * 4 + k]
  to[0] = (e * e * e * a + (3 * f * f * f - 6 * f * f + 4) * b + (3 * e * e * e - 6 * e * e + 4) * c + f * f * f * d) / 6
  to[1] = (-e * e * a + (3 * f * f - 4 * f) * b + (-3 * e * e + 4 * e) * c + f * f * d) / (2 * STEP)
}

/* ---------- people ---------- */
const SLOWS = 5, // seconds in which someone comes to rest,
  DROPS = 2, // or in which a fall stops them,
  STARTS = 5, // and in which they get going again
  LEAVES = 13, // seconds in which they come back from the side of the run, where they stood
  ACROSS = 1.25, // radians that the skis of somebody who stands point away from the way down
  RISE = 2.4, // seconds that it takes to get up
  LYING = 0.8 // seconds until someone who falls lies down
// Somebody who skis down a course again and again. `lead` is who they follow, and `k` is their place behind them. Only somebody with a free
// `tail`, whom nobody follows closely, falls by themselves, or their friends would ski over them.
export function person(i, way, level = LEVELS[INTERMEDIATE], lead = null, k = 0) {
  const r = (n) => chance(i, n),
    kind = level === SLEDGERS ? SLEDGE : r(70) < BOARDS ? BOARD : 0
  if (lead) return { ...lead, i, k, lead, kind, after: k * lead.level.gap, sway: clamp(lead.sway + (r(9) - 0.5) * 0.25, -1, 1) }
  const pace = 0.86 + 0.3 * r(1),
    // They begin and end a little way apart from each other, and those who follow stand in a row behind the first.
    first = 5 + 7 * r(11),
    moves = Math.max(8, (way.long - first - 2 - 6 * r(12)) / pace),
    rests = Math.max(0, Math.round(moves / level.rests + r(3) - 0.5)),
    holds = Array.from({ length: rests }, (_, j) => 9 + 22 * r(20 + j)),
    waits = 14 + 34 * r(4),
    sway = r(9) * 2 - 1
  return {
    ...{ i, k, way, level, lead: null, tail: true, pace, first, moves, holds, waits, sway, after: 0, hit: null, kind },
    beat: 0.88 + 0.26 * r(5),
    wide: mix(...level.wide, r(6)),
    share: mix(...level.share, r(8)),
    ph: TAU * r(7),
    // They rest at the edge that is nearer, and turn towards it as they stop: to their left where this is more than 0. Whoever is on a board stands so that their heels are up the hill there: with the right foot in front
    // where this is less than 0.
    side: sway < 0 ? 1 : -1,
    edge: 0.55 + 0.45 * r(13),
    // Every lap takes as long as the last one, so that the clock alone tells which lap it is.
    // `done` is how far into it they are down and have come to rest.
    ...((done, lap) => ({ done, lap, from: r(10) * lap }))(
      ...((done) => [done, done + 16 + 34 * r(14)])(waits + moves + holds.reduce((a, b) => a + b + (SLOWS + STARTS) / 2, (SLOWS + STARTS) / 2)),
    ),
  }
}
// How far somebody is in the seconds of their course, `u` seconds into a lap, and how still they stand, from 0 to 1. `down` is 0 for
// somebody on their feet. It goes to 1 as they fall and to 2 as they get up again. `edge` is how far they have moved to the side of the run for a
// stop, and `sets` for how many seconds they have been getting going again, or -1.
function progress(o, u, lap, to) {
  let m = u - o.waits
  to.still = to.down = 0
  to.drop = false
  to.edge = 1 - smooth(0, LEAVES, m)
  to.sets = m > 0 && m < STARTS ? m : -1
  if (m < STARTS) {
    m = Math.max(0, m)
    to.still = 1 - m / STARTS
    to.m = (m * m) / (2 * STARTS)
    return
  }
  m -= STARTS / 2
  const many = o.holds.length
  for (let j = 0; j < many; j++) {
    const at = (o.moves * (j + 0.2 + 0.6 * chance(o.lead ? o.lead.i : o.i, lap, 20 + j))) / many,
      falls = o.tail && chance(o.i, lap, 40 + j) < o.level.falls,
      slows = falls ? DROPS : SLOWS,
      hold = o.holds[j] + (SLOWS - slows) / 2,
      w = m - at
    if (w <= 0) break
    if (w >= slows + hold + STARTS) {
      m -= hold + (slows + STARTS) / 2
      if (!falls) to.edge = Math.max(to.edge, 1 - smooth(0, LEAVES, w - slows - hold))
      continue
    }
    to.drop = falls
    if (falls) to.down = fallen(w - 0.4, slows + hold - 1.4)
    if (w < slows) {
      m = at + w - (w * w) / (2 * slows)
      to.still = w / slows
      if (!falls) to.edge = Math.max(to.edge, smooth(0, 1, to.still))
    } else if (w < slows + hold) {
      m = at + slows / 2
      to.still = 1
      if (!falls) to.edge = 1
    } else {
      const v = w - slows - hold
      m = at + slows / 2 + (v * v) / (2 * STARTS)
      to.still = 1 - v / STARTS
      to.sets = v
      if (!falls) to.edge = Math.max(to.edge, 1 - smooth(0, LEAVES, v))
    }
    break
  }
  const w = m - (o.moves - SLOWS / 2)
  if (w > 0) {
    m = o.moves - SLOWS / 2 + (w < SLOWS ? w - (w * w) / (2 * SLOWS) : SLOWS / 2)
    to.still = Math.min(1, w / SLOWS)
    to.edge = Math.max(to.edge, smooth(0, 1, to.still))
  }
  to.m = m
}
export const fallen = (t, long) => (t <= 0 ? 0 : t < long - RISE ? Math.min(1, t / LYING) : t < long ? 1 + (t - long + RISE) / RISE : 0)
const X = [0, 0],
  Z = [0, 0],
  P = [0, 0],
  F = [0, 0]
// A place on their way: along the course, and out to the side in linked turns. The turns are rounder than a wave, because an edge holds
// one curve and then quickly changes to the other. They are fastest just after they point straight down.
function spot(o, m, still, edge, to) {
  const { way, level } = o
  let g = o.first + m * o.pace
  read(way, g, 0, X)
  read(way, g, 1, Z)
  if (o.k) g -= (still * o.k * 2) / Math.max(1.5, hypot(X[1], Z[1])) // friends line up when they rest
  read(way, g, 2, P)
  g -= (level.swell / (2 * Math.max(0.2, P[1]) * o.beat)) * Math.sin(2 * (P[0] * o.beat + o.ph) - 0.6)
  read(way, g, 0, X)
  read(way, g, 1, Z)
  read(way, g, 2, P)
  read(way, g, 3, F)
  const l = hypot(X[1], Z[1]) || 1,
    phi = P[0] * o.beat + o.ph,
    every = Math.max(0.05, P[1]) * o.beat,
    room = F[0],
    // no wider than legs can hold
    big =
      Math.min(o.wide, room * o.share, (level.steep * l) / every, level.pull / (every * o.pace) ** 2) *
      (0.85 + 0.15 * Math.sin(phi * 0.137 + o.i)),
    turns = (Math.sin(phi) + 0.03 * Math.sin(3 * phi)) * big + o.sway * Math.max(0, room - big),
    // Whoever stops moves to the side, but beginners do not think of that, and nobody who falls does.
    w = clamp(mix(turns, -o.side * o.edge * room, edge * level.tidy), -room, room)
  to[0] = X[0] - (Z[1] / l) * w
  to[1] = Z[0] + (X[1] / l) * w
  to[2] = phi
  to[3] = w
  to[4] = room
  to[5] = X[1] / l
  to[6] = Z[1] / l
}

// How many seconds somebody is behind their timetable. It stands still while they are down after a knock, and then they ski a little
// faster until they have caught up, so nobody ever jumps, and everybody's lap ends when it always did.
const CATCH = 0.22,
  EASE = 2.5 // seconds in which they are up to speed again
export function late(o, sec) {
  if (!o.hit) return 0
  const { at, down } = o.hit,
    t = sec - at,
    s = t - down
  if (t <= 0) return 0
  if (s <= 0) return t
  const gone = s < EASE ? ((1 + CATCH) * s * s) / (2 * EASE) : ((1 + CATCH) * EASE) / 2 + (1 + CATCH) * (s - EASE)
  return Math.max(0, down + s - gone)
}
// How fast their time goes by meanwhile.
export function rate(o, sec) {
  const s = o.hit ? sec - o.hit.at - o.hit.down : 1e9
  if (!o.hit || sec < o.hit.at || late(o, sec) === 0) return 1
  return s < 0 ? 0 : (1 + CATCH) * Math.min(1, s / EASE)
}
// Knocks somebody down at a moment, with a push of `dx` and `dz` metres a second. They slide, lie, get up and ski on. Every game that is
// given the same four numbers shows the same. It answers false when nothing comes of it, because they are down already or have only
// just got up. `ok(x, z)` can say that a place is none to slide to.
const PEACE = 10 // seconds in which they are back on their own line at the latest
export const AGAIN = 5 // seconds from one knock to the next, which the server keeps to as well. Nobody is on their feet again sooner.
// Whether `knock` could do it now. `p` is where they are, as `at` gives it.
export const stands = (o, sec, p) => !p.down && !(o.hit && sec < o.hit.since + AGAIN)
export function knock(o, sec, dx, dz, ok = () => true) {
  if (o.hit && sec < o.hit.since + AGAIN) return false
  const p = {}
  at(o, sec, p)
  if (p.down) return false
  fell(o, p, sec, dx, dz, ok)
  return true
}
// The same for anybody who skis, who is at `p` now and has `across`, `off` and `room` there.
export function fell(o, p, sec, dx, dz, ok = () => true) {
  const behind = late(o, sec), // whoever is still catching up stays that much behind
    down = 5 + 2 * chance(o.i || 0, Math.floor(sec * 10)),
    v = p.speed,
    gx = Math.sin(p.yaw - p.skid) * v + dx,
    gz = Math.cos(p.yaw - p.skid) * v + dz,
    go = hypot(gx, gz)
  let far = Math.min(12, go * 0.6)
  // They stay on the run, whichever way they are thrown.
  const over = (gx * p.across[0] + gz * p.across[1]) / (go || 1)
  if (over) far = Math.min(far, Math.max(0, (over > 0 ? p.room - p.off : p.room + p.off) / Math.abs(over)))
  while (far > 0.5 && !ok(p.x + (gx / go) * far, p.z + (gz / go) * far)) far -= 1
  if (far <= 0.5) far = 0
  const left = o.hit ? drawn(o.hit, sec) : [0, 0]
  o.hit = {
    ...{ x0: left[0], z0: left[1] },
    ...{ at: sec - behind, down: down + behind, since: sec, v },
    x: go ? (gx / go) * far : 0,
    z: go ? (gz / go) * far : 0,
    slide: go ? Math.max(0.3, (2 * far) / go) : 0.3,
  }
}
const spots = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0, 0, 0]),
  how = [0, 1, 2].map(() => ({ m: 0, still: 0, down: 0, drop: false, edge: 0, sets: -1 }))
// Where somebody is at a time, in `out`. `near(x, z)` limits the work to those who are close enough, and it answers false for the others.
export function at(o, sec, out, near = null) {
  const behind = late(o, sec),
    time = sec - behind + o.from - o.after
  return place(o, sec, Math.floor(time / o.lap), time - Math.floor(time / o.lap) * o.lap, rate(o, sec), out, near)
}
// How many seconds it is until somebody is down and stands still, and which lap that is. Less than 0 is how long ago it was.
export function restsIn(o, sec, to) {
  const time = sec - late(o, sec) + o.from - o.after
  to.lap = Math.floor(time / o.lap)
  to.left = o.done - (time - to.lap * o.lap)
  return to
}
// The last place of a lap, where they stand until they set off on the next one.
export const ends = (o, lap, sec, out) => place(o, sec, lap, o.lap - 0.001, 0, out, null)
function place(o, sec, lap, u, pace, out, near) {
  const [A, B, C, E, H] = spots,
    [a, b, c] = how
  progress(o, u, lap, b)
  const { way, level, hit } = o
  if (near) {
    const j = Math.min(way.count - 1, Math.round((o.first + b.m * o.pace) / STEP)) * 4
    if (!near(way.T[j], way.T[j + 1])) return false
  }
  progress(o, Math.max(0, u - D), lap, a)
  progress(o, Math.min(o.lap, u + D), lap, c)
  for (const h of how) h.still = smooth(0, 1, h.still)
  spot(o, a.m, a.still, a.edge, A)
  spot(o, b.m, b.still, b.edge, B)
  spot(o, c.m, c.still, c.edge, C)
  // Somebody who does not move still faces some way: the one in which the run goes there.
  spot(o, b.m - 0.05, b.still, b.edge, E)
  spot(o, b.m + 0.05, b.still, b.edge, H)
  const tx = (H[0] - E[0]) * 0.4,
    tz = (H[1] - E[1]) * 0.4,
    y1 = Math.atan2(B[0] - A[0] + tx, B[1] - A[1] + tz),
    y2 = Math.atan2(C[0] - B[0] + tx, C[1] - B[1] + tz),
    turn = wrap(y2 - y1) / D,
    { still } = b,
    go = 1 - still,
    v = hypot(C[0] - A[0], C[1] - A[1]) / (2 * D),
    // What holds a turn up is a lean of the body: the pull of the turn against their weight.
    pull = clamp(Math.atan((v * turn * pace * pace) / G), -0.95, 0.95) * go
  out.lap = lap
  out.u = u
  out.x = B[0]
  out.z = B[1]
  out.phi = B[2]
  out.off = B[3]
  out.room = B[4]
  out.across ??= [0, 0]
  out.across[0] = -B[6]
  out.across[1] = B[5]
  out.speed = v * pace
  out.pull = pull
  out.still = still
  out.down = b.down
  // Beginners go down in a snowplough, and push it out further where they turn and where it is steep. The others skid a little, the more
  // the harder they turn, and everybody comes to rest across the hill.
  out.plough = level.plough ? (0.5 + 0.45 * clamp(Math.abs(turn) * 1.1 + (v - 2.4) * 0.15, 0, 1)) * smooth(0.95, 0.4, still) : 0
  const ahead = y1 + wrap(y2 - y1) / 2,
    // They swing their skis across the hill only as they come to a stop, and point them down it again before they are fast.
    rest = wrap(Math.atan2(B[5], B[6]) + o.side * ACROSS - ahead) * smooth(0.55, 1, still)
  out.skid = clamp(turn * pace * level.swing, -0.5, 0.5) * go + rest
  // There is no snowplough on a board. Beginners brake with a little of a skid instead, and lean on the edge of each turn.
  out.slip = o.kind === BOARD && level.plough ? smooth(0.95, 0.4, still) : 0
  if (out.slip) {
    out.plough = 0
    out.skid = rest + clamp(turn * 0.6, -0.3, 0.3) * go
    out.pull = clamp(turn * 0.8, -0.35, 0.35) * go
  }
  // A few pushes get them going.
  const { sets } = b
  out.push = sets < 0 || o.kind === SLEDGE ? 0 : smooth(0.4, 1, sets) * (1 - smooth(STARTS * 0.6, STARTS, sets)) * pace
  out.stride = Math.max(0, sets) * 0.75
  out.brake = o.kind === SLEDGE ? smooth(0, 0.25, still) * smooth(1, 0.8, still) : 0
  out.yaw = ahead + out.skid
  // They sink into a turn and rise between two of them, which is when the weight goes from one ski to the other.
  out.crouch = (level.plough ? 0.16 + 0.12 * Math.abs(pull) : 0.2 + 0.45 * Math.abs(pull)) * go + 0.06
  if (hit) lies(hit, sec, out)
  return true
}
// How far from their own line a knock still has somebody.
function drawn(hit, sec) {
  const p = { x: 0, z: 0, off: 0, room: 1e9, across: [0, 0], yaw: 0, skid: 0, speed: 0 }
  lies(hit, sec, p)
  return [p.x, p.z]
}
// Moves `out` from where somebody would be to where a knock has thrown them, and says how far down they are.
export function lies(hit, sec, out) {
  const t = sec - hit.since,
    up = hit.at + hit.down - hit.since
  if (t >= 0 && t < up) out.down = fallen(t, up)
  const back = clamp((hypot(hit.x, hit.z) * 1.5) / (0.4 * Math.max(2, hit.v)), 4, PEACE),
    k = t < 0 ? 0 : (t < hit.slide ? 1 - (1 - t / hit.slide) ** 2 : 1) * (1 - smooth(up, up + back, t))
  // They may still have been on their way back from the last one.
  const was = t < 0 ? 0 : 1 - smooth(up, up + back, t),
    x = hit.x * k + (hit.x0 || 0) * was,
    z = hit.z * k + (hit.z0 || 0) * was
  out.x += x
  out.z += z
  out.off += x * out.across[0] + z * out.across[1]
  if (t > up && was) {
    const e = 0.05,
      gone = (smooth(up, up + back, t + e) - smooth(up, up + back, t - e)) / (2 * e)
    steer(out, -(hit.x + (hit.x0 || 0)) * gone, -(hit.z + (hit.z0 || 0)) * gone)
  }
  // The run may be narrower where they ski on than it was where they lay.
  const over = out.off - clamp(out.off, -out.room, out.room)
  if (t >= up && over) {
    out.x -= out.across[0] * over
    out.z -= out.across[1] * over
    out.off -= over
  }
}

// Whoever is moved to the side as well, by `vx` and `vz` metres a second, points their skis where they then go. Nobody slides sideways.
export function steer(p, vx, vz) {
  const way = p.yaw - p.skid,
    u = Math.sin(way) * p.speed + vx,
    v = Math.cos(way) * p.speed + vz
  p.yaw += clamp(wrap(Math.atan2(u, v) - way), -0.7, 0.7) * smooth(0.4, 1.6, p.speed)
}

/* ---------- everybody ---------- */
// Who is out today. `ways` are the lines through the trees, which only a few of the best skiers take, and `clear(x, z, r)` says whether a
// place is free of buildings. `lines` are the queues that they ski past, and `queues` those that they go to at the end, as { lanes }. Each course is worked out once for everybody who takes it, and
// `breathe` is called between two of them.
export async function populate(count, { runs, ways = [], height, clear, lines = [], queues = [], breathe = () => {} }) {
  const open = runs.filter((r) => r.name !== 'shelf' && r.pts.length > 60).map((run) => ({ run, metres: lane(run).length * 1.5 })),
    all = open.map(({ run }) => run),
    made = new Map(),
    once = (key, make) => made.get(key) || made.set(key, make()).get(key),
    // For each level, every place where a way down begins, and how many people it draws.
    begins = LEVELS.map((level, l) => {
      const list = open.flatMap(({ run, metres }) => {
        const n = Math.max(1, Math.round(metres / level.far)),
          a = lane(run),
          steep = clamp((height(...a[0]) - height(...a.at(-1))) / metres, 0, 1),
          // Beginners keep to what is easy and not far from where they had their lunch.
          drawn = (level.likes[colourOf(run)] ?? 0.5) * (l === BEGINNER ? Math.sqrt(metres * 700) / (1 + (steep / 0.21) ** 4) : metres)
        return Array.from({ length: n }, (_, k) => ({ run, from: Math.floor((k * a.length) / n), drawn: drawn / n, pick: k }))
      })
      let sum = 0
      for (const b of list) b.upTo = sum += b.drawn
      return { list, sum }
    }),
    mouths = queues.map((q) => ({ ...mouthOf(q, height), line: filled(q.lanes) })),
    // A way as far as the lift that it comes to, and the course down it.
    down = (long, short, far, level) => {
      let goes = null
      // Where the way parts, the other branch may come to one.
      for (let k = 0; k < (mouths.length ? 3 : 0) && !goes; k++) goes = toLift(past(long(k), lines), mouths, far, { height, clear })
      const way = course({ pts: goes?.pts || past(short(), lines) }, height, level, clear)
      return goes ? Object.assign(way, { to: goes.to, trek: about(goes.pts, mouths[goes.to]) }) : way
    },
    // The same for a line through the trees, which is only cut short after it has come out of them.
    wild = (path, level) => {
      const goes = mouths.length ? toLift(path.pts, mouths, 1e9, { height, clear }) : null,
        ends = goes && goes.pts.length > path.end + 6
      return Object.assign(course(ends ? { ...path, pts: goes.pts } : path, height, level, clear), ends && { to: goes.to, trek: about(goes.pts, mouths[goes.to]) })
    },
    folk = []
  // Every way down that is gentle enough for a sledge, all the way: over the runs that follow, or at least to the end of this one. Where only the
  // last part of a run is gentle they sledge there, and there are never more of them than there is room for.
  const sledging = [],
    gentle = (way) => way.pts.length > SHORT && steepest(way, height) < GENTLE
  for (const { run, metres } of open) {
    const a = lane(run),
      n = Math.max(1, Math.round(metres / SLEDGERS.far)),
      likes = SLEDGERS.likes[colourOf(run)] ?? 0.5,
      from = Array.from({ length: n }, (_, k) => Math.floor((k * a.length) / n))
    let last = a.length - SHORT - 1
    while (last > 0 && gentle({ pts: a.slice(last - 20) })) last -= 20
    if (last > 0) from.push(last)
    if (likes)
      from.forEach((from, k) => {
        const down = [wayDown(run, from, SLEDGERS.far, SLEDGERS.joins, all, k), { pts: a.slice(from) }].find(gentle)
        if (down) sledging.push({ run, from, down, drawn: Math.min(metres / n, down.pts.length * 1.5) * likes })
      })
    await breathe()
  }
  let room = 0
  for (const b of sledging) b.upTo = room += b.drawn
  begins.push({ list: sledging, sum: room })
  const many = Math.min(SLEDGERS.of, room / 45 / count)
  for (let i = 0; i < count; i++) {
    const sledges = chance(i, 71) < many,
      luck = chance(i, 60),
      l = sledges ? LEVELS.length : luck < LEVELS[0].of ? 0 : luck < LEVELS[0].of + LEVELS[1].of ? 1 : 2,
      level = LEVELS[l] || SLEDGERS,
      line = l === EXPERT && ways.length && chance(i, 61) < 0.14 ? ways[Math.floor(chance(i, 62) * ways.length)] : null,
      { list, sum } = begins[l],
      // Where the first choice leads to no lift, most of them know a better one.
      choice = (k) => {
        const where = chance(i, k) * sum,
          b = list.find((b) => b.upTo > where) || list.at(-1),
          from = (far, k) => (b.down || wayDown(b.run, b.from, far, level.joins, all, b.pick + k)).pts
        return once(`${l} ${all.indexOf(b.run)} ${b.from}`, () => down((k) => from(level.far + FURTHER, k), () => from(level.far, 0), level.far, level))
      }
    let way = line ? once(line, () => wild(through(line.path, all), { ...level, speed: [5, 9, 4.5, 8] })) : choice(63)
    if (!line && mouths.length && way.to === undefined) {
      const other = choice(64)
      if (other.to !== undefined) way = other
    }
    await breathe()
    const lead = person(i, way, level),
      comes = 8 + 5 * Math.max(0, i / count - 0.08) ** 0.8
    Object.assign(lead, { comes: line ? Math.max(comes, line.born - 0.3) : comes, goes: 14.8 + 2 * chance(i, 52), wild: !!line })
    folk.push(lead)
    // Some come with friends, and beginners with a teacher, whom they follow down in a row.
    const more = line ? 0 : chance(i, 50) < (l === BEGINNER ? 0.22 : 0.25) ? 1 + Math.floor(chance(i, 51) * (l === BEGINNER ? 5 : 3)) : 0
    for (let k = 1; k <= more && i + 1 < count; k++) folk.push(Object.assign(person(++i, way, level, lead, k), { tail: k === more }))
    lead.tail = !more
  }
  return folk
}
// Whether somebody of the crowd is out at such a share of it. Friends come together or not at all.
export const among = (o, share) => chance((o.lead || o).i, 90) < share
// A line through the trees has no room of its own. The runs that it leaves and joins have theirs, and it is made of their points.
const through = ({ pts, off, end }, runs) => {
  const room = new Map(runs.flatMap((r) => lane(r).map((l, i) => [r.line[i], l[2]])))
  return { off, end, pts: pts.map((p, i) => [p[0], p[1], i >= off && i < end ? 0 : (room.get(p) ?? 0)]) }
}
// Good skiers do not ski into a player: they swing out to the side that they are on and drift back to their line behind them, and they
// never leave the run for it. Beginners cannot, so mind them, but they do see a queue: `line` has the people who stand in one. This is the only part that does not follow from the clock.
const ROOMY = 2.4
export function swerve(o, p, players, dt, line = []) {
  let want = 0,
    most = 0
  const [rx, rz] = p.across,
    was = o.aside || 0,
    fits = (w) => Math.abs(p.off + w) <= p.room
  for (const all of p.still < 0.5 && !p.down ? [o.level.plough ? [] : players, line] : [])
    for (const q of all) {
      const dx = q.x - p.x,
        dz = q.z - p.z
      if (dx * dx + dz * dz > 625) continue
      const ahead = dx * rz - dz * rx,
        side = dx * rx + dz * rz,
        soon = clamp(1 - Math.abs(ahead - 4) / 18, 0, 1)
      if (Math.abs(side) > ROOMY || soon <= most) continue
      most = soon
      const [one, other] = side > was ? [side - ROOMY, side + ROOMY] : [side + ROOMY, side - ROOMY]
      want = (fits(one) || !fits(other) ? one : other) * Math.min(1, soon * 2)
    }
  want = clamp(want, Math.min(0, -p.room - p.off), Math.max(0, p.room - p.off))
  // Nobody goes to the side faster than their skis take them there.
  const reach = Math.max(0.8, p.speed * 0.45) * dt
  o.aside = was + clamp((want - was) * (1 - Math.exp(-(want ? 2.2 : 0.7) * dt)), -reach, reach)
  if (p.room - Math.abs(p.off) > -0.01) o.aside = clamp(o.aside, -p.room - p.off, p.room - p.off)
  p.x += rx * o.aside
  p.z += rz * o.aside
  p.off += o.aside
  if (dt) o.drift = mix(o.drift || 0, clamp((o.aside - (o.sided ?? o.aside)) / dt, -6, 6), 1 - Math.exp(-5 * dt))
  o.sided = o.aside
  steer(p, rx * (o.drift || 0), rz * (o.drift || 0))
}

// Those who are near each other make room as well, so that nobody goes through anybody. It looks a moment ahead, and the faster one goes to
// the side. Whoever stands or lies does not move for it. Call it with those close by, after all of them have been put where they are.
const APART = 1.5, // metres that they keep
  AHEAD = 1.6 // seconds that they look ahead
export function spread(near, dt) {
  for (let i = 0; i < near.length; i++) {
    const a = near[i],
      p = a.p,
      ph = p.yaw - p.skid,
      pu = Math.sin(ph) * p.speed,
      pv = Math.cos(ph) * p.speed
    for (let j = i + 1; j < near.length; j++) {
      const b = near[j],
        q = b.p,
        dx = q.x - p.x,
        dz = q.z - p.z
      if (dx > 24 || dx < -24 || dz > 24 || dz < -24) continue
      const qh = q.yaw - q.skid,
        u = Math.sin(qh) * q.speed - pu,
        v = Math.cos(qh) * q.speed - pv,
        t = clamp(-(dx * u + dz * v) / (u * u + v * v + 1e-6), 0, AHEAD),
        mx = dx + u * t,
        mz = dz + v * t,
        miss = hypot(mx, mz)
      if (miss >= APART) continue
      const push = ((APART - miss) * dt * 2.4) / (0.35 + t),
        fast = p.speed > q.speed ? a : b
      for (const o of p.speed > 1 && q.speed > 1 ? [a, b] : [fast]) {
        const { across, still, down } = o.p
        if (down || still > 0.5) continue
        // To the side of their own way that is away from the other one, and always the same side when they are right in line.
        const side = (mx * across[0] + mz * across[1]) * (o === a ? -1 : 1),
          to = Math.abs(side) > 0.05 ? Math.sign(side) : o === a ? -1 : 1
        o.aside = clamp((o.aside || 0) + to * Math.min(push * (o === fast ? 1.4 : 0.6), Math.max(1, o.p.speed * 0.4) * dt), -4, 4)
      }
    }
  }
}

/* ---------- who can be seen ---------- */
// Nobody appears or disappears while somebody looks. Whoever has finished a lap goes on standing at the bottom until they are out of the
// picture, and whoever begins one is only there from the moment that nobody can see them begin. `p` is filled with where they are, and
// the answer is how much of them is there, from 0 to 1. `seen(x, z)` says whether a person at a place would be noticed: 1 if they would,
// 0 if they are out of the picture, and -1 if they are so far away that they may come and go little by little. `anew` is true when the
// whole picture has changed, and then all of them may be where they belong.
const FADE = 1.5 // seconds
export function attend(o, sec, open, p, { seen, near, anew, dt, tired = () => false }) {
  const behind = late(o, sec),
    time = sec - behind + o.from - o.after,
    lap = Math.floor(time / o.lap),
    want = open(o, sec - (time - lap * o.lap)) && o.went !== lap ? lap : null
  if (anew) {
    o.on = want
    o.there = 1
    o.leaves = false
  } else if (o.on !== want) {
    if (o.on !== null && o.on !== undefined) {
      let how = ends(o, o.on, sec, p) && near(p.x, p.z) ? seen(p.x, p.z) : 0
      if (how > 0 && (o.leaves ||= tired(p.x, p.z))) how = -1
      if (how > 0) return o.there
      if (how < 0 && (o.there -= dt / FADE) > 0) return o.there
      o.on = null
      o.leaves = false
    }
    if (want === null || !at(o, sec, p, near)) return 0
    const how = seen(p.x, p.z)
    if (how > 0) return 0
    o.on = want
    o.there = how < 0 ? 0 : 1
  }
  if (o.on === null || o.on === undefined || !at(o, sec, p, near)) return 0
  return (o.there = Math.min(1, o.there + dt / FADE))
}
// Somebody who looks at the end of a busy run for minutes would see hundreds of them gather there. So once more than `MANY` stand about
// longer than they meant to, some of those further away go, little by little and one after another. Call `next` for each new picture.
const MANY = 24
export function patience() {
  let stay = 0,
    were = 0,
    wait = 0
  return {
    next(dt) {
      were = stay
      stay = 0
      wait -= dt
    },
    // Whether somebody `d` metres away, who stays only because they are looked at, has stood there long enough.
    tired(d) {
      stay++
      if (wait > 0 || were <= MANY || d < (were > MANY * 2 ? 15 : 40)) return false
      wait = 0.2
      return true
    },
  }
}
