// The queue at the bottom of the lift. There are two lanes, and one person from each gets on every chair. Everybody
// holds a ticket, which is the number of the chair that they will take. The people in it follow the shared clock.
import { STRANGERS } from './loadout.js'
import { LIFT } from './world.js'
import { BY_DAY, DAY, hourAt, liftOpen, NIGHT } from './clock.js'
export const CHAIRS = 46
export const PACE = CHAIRS * 0.0055 // chairs in a second
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))
export const SEAT = 0.55 // how far each seat is from the middle of the chair
export const LOAD = 2.4 // how far past the end of the cable people get on
export const STANDS = 0.45 // how far in front of the middle of the chair they stand then, so that its seat only just touches their legs
const GATE = [LIFT.x + 9.3, LIFT.z0 + 7.6],
  END = LIFT.z0 + 27,
  GAP = 1.9 // between one person and the next

// Each lane, from the place where you sit down back to where people ski in. `side` is -1 for the left.
const LANES = [-1, 1].map((side) => {
  const pts = [
      [LIFT.x + 2.9 + SEAT * side, LIFT.z0 - LOAD - STANDS],
      [LIFT.x + 5.8 + SEAT * side, LIFT.z0 + 3.6],
      [GATE[0] + 0.75 * side, GATE[1]],
      [GATE[0] + 0.75 * side, END],
      [LIFT.x + 18 + side, END + 7],
      [LIFT.x + 44 + side, END + 1],
      [LIFT.x + 58 + side, LIFT.z0 - 7],
    ],
    far = [0]
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { side, pts, far, ahead: [0, -1] }
})
export const lane = (seat) => LANES[seat > 0 ? 1 : 0]
// A place `s` metres back from the seat, and the way that someone there is facing.
export function spot(l, s) {
  s = clamp(s, 0, l.far.at(-1))
  let i = 1
  while (i < l.pts.length - 1 && l.far[i] < s) i++
  const f = (s - l.far[i - 1]) / (l.far[i] - l.far[i - 1])
  if (l.ahead && i < 3) return round(l, i, f)
  const [a, b] = [l.pts[i - 1], l.pts[i]],
    on = heading(l, i),
    from = i > 1 ? heading(l, i - 1) : on
  // They turn just before a corner and just after it, and not all at once. At the mouth they already face up the lane.
  const mouth = l.mouth ?? 3,
    to = i < l.pts.length - 1 && i !== mouth ? heading(l, i + 1) : on,
    front = i > 1 ? s - l.far[i - 1] : TURNS,
    back = l.far[i] - s,
    late = i - 1 === mouth
  let yaw = on
  if (l.ahead && i > 3 && front < TURNS) yaw = on + wrap(from - on) * (late ? 1 : 0.5) * (1 - smooth(front / TURNS))
  else if (l.ahead && back < TURNS) yaw = on + wrap(to - on) * 0.5 * (1 - smooth(back / TURNS))
  return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw }
}
const TURNS = 1.1
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// The way that people go from point `i` of a lane to the one before it.
const heading = (l, i) => Math.atan2(l.pts[i - 1][0] - l.pts[i][0], l.pts[i - 1][1] - l.pts[i][1])
// From the gate to the line and on to the seat they go in one curve. It leaves the gate straight on, and at the seat they face up the rope,
// which is the way that `ahead` points.
const STEPS = 24,
  bends = new WeakMap()
function round(l, i, f) {
  let all = bends.get(l)
  if (!all) {
    const [one, two] = [heading(l, 1), heading(l, 2)],
      ways = [Math.atan2(...l.ahead), one + wrap(two - one) / 2, heading(l, 3)]
    all = [0, 1].map((k) => curve(l.pts[k], ways[k], l.pts[k + 1], ways[k + 1]))
    bends.set(l, all)
  }
  const at = all[i - 1],
    want = f * at.long
  let k = 1
  while (k < STEPS && at.pts[k][3] < want) k++
  const [p, q] = [at.pts[k - 1], at.pts[k]],
    t = clamp((want - p[3]) / (q[3] - p[3]), 0, 1)
  return { x: mix(p[0], q[0], t), z: mix(p[1], q[1], t), yaw: p[2] + wrap(q[2] - p[2]) * t }
}
// From `b` to `a`, but measured from `a`. At each end they face the way that is given. The points are [x, z, yaw, how far from a].
function curve(a, yawA, b, yawB) {
  const m = Math.hypot(a[0] - b[0], a[1] - b[1]),
    [u, v] = [
      [-Math.sin(yawA) * m, -Math.cos(yawA) * m],
      [-Math.sin(yawB) * m, -Math.cos(yawB) * m],
    ],
    pts = []
  for (let k = 0; k <= STEPS; k++) {
    const t = k / STEPS,
      is = (j) => a[j] * (2 * t ** 3 - 3 * t * t + 1) + u[j] * (t ** 3 - 2 * t * t + t) + b[j] * (3 * t * t - 2 * t ** 3) + v[j] * (t ** 3 - t * t),
      goes = (j) => (a[j] - b[j]) * (6 * t * t - 6 * t) + u[j] * (3 * t * t - 4 * t + 1) + v[j] * (3 * t * t - 2 * t),
      [x, z] = [is(0), is(1)],
      was = pts.at(-1)
    pts.push([x, z, Math.atan2(-goes(0), -goes(1)), was ? was[3] + Math.hypot(x - was[0], z - was[1]) : 0])
  }
  return { pts, long: pts[STEPS][3] }
}
const BEHIND = 0.75 // how far in front of the closed gate the first one waits
// Where someone stands when `k` more chairs have to go before theirs: at the seat, at the line, at the gate, or behind it.
const place = (l, k) => (k < 2 ? l.far[k] : l.far[2] + BEHIND + GAP * (k - 2))
// The same, while time runs. Everyone moves up just after a chair has gone, and then stands still.
export function due(l, wait) {
  const k = Math.max(0, Math.floor(wait))
  return mix(place(l, k), place(l, k + 1), wait < 0 ? 0 : smooth((wait - k - 0.35) / 0.65))
}
export const gateAt = (l) => l.far[2]
// A queue that goes round a bend has one more point before its mouth than a straight one.
export const mouthAt = (l) => l.far[l.mouth ?? 3]
// Where people stand in the two lanes of a queue, down the middle of them, as [x, z] a metre apart. A long queue goes on past the mouth.
export function filled([a, b]) {
  const end = Math.max(mouthAt(a), place(a, LONGEST)) + 1,
    out = []
  for (let s = a.far[1]; s <= end; s++) {
    const [p, q] = [spot(a, s), spot(b, s)]
    out.push([(p.x + q.x) / 2, (p.z + q.z) / 2])
  }
  return out
}
export const MOUTH = { x: GATE[0], z: END }
export const GATES = GATE

const chance = (n, side, k) => {
  const v = Math.sin(n * 127.1 + side * 311.7 + k * 74.7) * 43758.5453
  return v - Math.floor(v)
}
const chairsOf = (hours) => hours.empties * PACE // how many go in one day
// How many people come for each chair, by the hour. More than one makes the queue grow. It is busy twice a day and quiet in between,
// so that the queue gets shorter again. Every player who takes a chair leaves one more person waiting.
const BUSY = [
  [8, 0.35],
  [9, 0.7],
  [10, 1.15],
  [10.7, 1.1],
  [11, 0.7],
  [11.9, 0.7],
  [12.2, 1.15],
  [12.9, 1.1],
  [13.2, 0.7],
  [16.5, 0.6],
  [18, 0.45],
  [21, 0.35], // only at the lifts that are open in the evening
]
const busy = (h) => {
  const i = BUSY.findIndex((b) => b[0] >= h)
  if (i <= 0) return BUSY.at(i ? -1 : 0)[1]
  return mix(BUSY[i - 1][1], BUSY[i][1], (h - BUSY[i - 1][0]) / (BUSY[i][0] - BUSY[i - 1][0]))
}
export const SKI = 4.5 // metres a second, on the way in
const COMING = 6 // chairs that go by while someone skis in
const LONGEST = 11
const days = new Map()
// Everyone who takes the lift on one day, in one lane: when they come, and the first chair that they could have. `hours` are those of the
// lift, as clock.js has them.
function comers(day, side, hours) {
  const key = `${day} ${side} ${hours.closes}`,
    DAYS = chairsOf(hours)
  if (days.has(key)) return days.get(key)
  const out = []
  let last = -1e9
  for (let n = Math.ceil(day * DAYS); n < (day + 1) * DAYS; n++) {
    const sec = day * (DAY + NIGHT) + (n - day * DAYS) / PACE
    if (!liftOpen(sec, hours)) break
    const late = sec % (DAY + NIGHT) > DAY // in the dark, when only the lit runs are open
    const many = Math.floor(busy(hourAt(sec)) + chance(n, side, 1))
    for (let k = 0; k < many; k++) {
      const chair = Math.max(n + COMING, last + 1)
      if (chair - n > LONGEST) break
      last = chair
      out.push({ came: n, after: k, chair, side, late, outfit: Math.floor(chance(n, side, 3 + k) * STRANGERS) })
    }
  }
  if (days.size > 12) days.clear()
  days.set(key, out)
  return out
}
// How many seconds it is until one of them reaches the end of the queue.
export const comesIn = (p, now) => (p.came - now) / PACE + (p.after * 2.5) / SKI
// Those who come to one lane in the next `secs` seconds. The answer has them with how long it is until they reach the end of it.
export function coming(now, side, secs, hours = BY_DAY) {
  const out = []
  for (const p of comers(Math.floor(now / chairsOf(hours)), side, hours)) {
    const left = comesIn(p, now)
    if (p.came > now + secs * PACE) break
    if (left > 0) out.push({ p, left })
  }
  return out
}
// In which order people come to a lane.
const order = (p) => p.came + p.after / 10
// Takes a ticket for a player, who is `s` metres back. Nobody who is behind them by now gets a chair before them, and `held.behind` says who that
// is, for good: whoever had to wait would otherwise be gone with a chair that has left. `was` is what this gave them before, for whoever
// has missed a chair and keeps their place.
export function take(held, l, s, now, crowd, ticket, was = null) {
  const first = was?.first ?? Math.min(now, ...crowd.filter((c) => c.ticket > now && whereIs(l, c, now) >= s).map((c) => order(c.p))),
    mine = { side: l.side, ticket, first }
  held.add(ticket * l.side)
  ;(held.behind ??= []).push(mine)
  return mine
}
// Keeps the people of a lane from walking through a player in it, and through each other. `me` is the player, as { s, first }, or null. It is asked
// about one after the other, from the front backwards: `least` is how far back somebody has to stay, and `stands` is told where they are.
export function file(l, me) {
  let last = -1e9,
    gap = 0
  return {
    least(c, want) {
      if (me && order(c.p) >= me.first) {
        if (me.s + GAP > last + gap) [last, gap] = [me.s, GAP]
        me = null
      }
      // Nobody is sent back up the slope, where they would be out of the queue.
      return Math.max(want, Math.min(last + gap, l.far.at(-1)))
    },
    stands: (s) => ([last, gap] = [s, 1.2]),
  }
}
// The name of somebody who comes to a lift, in the `who` of that lift. There it says how whoever has skied down to it instead of them is dressed, or
// that nobody comes (null), because whoever would have has fallen on the way and takes a later chair.
export const named = (p, side) => `${p.came} ${p.after} ${side}`
// The people in one lane around chair `now`, each with a chair. `held` has the tickets that players hold, and anyone
// who would have had one of those takes a later chair, as does whoever is behind a player.
export function people(now, side, held, hours = BY_DAY, who = null) {
  const out = [],
    after = (held.behind || []).filter((m) => m.side === side)
  let last = -1e9
  for (const p of comers(Math.floor(now / chairsOf(hours)), side, hours)) {
    if (p.came > now) break
    let ticket = Math.max(p.chair, last + 1)
    for (const m of after) if (order(p) >= m.first) ticket = Math.max(ticket, m.ticket + 1)
    while (held.has(ticket * side)) ticket++
    last = ticket
    const is = who?.get(named(p, side))
    if (is !== null) out.push({ p: is === undefined ? p : { ...p, outfit: is }, ticket })
  }
  return out
}
// Those of `all`, the people of one lane, who got off at the top in the last `secs` seconds. `rides` is how long they sit, and `stood` for how
// long the lift has been standing still since.
export function arrived(all, now, side, rides, secs, stood = 0) {
  const out = []
  for (let i = all.length - 1; i >= 0; i--) {
    const { p, ticket } = all[i],
      ago = (now - ticket) / PACE - rides + stood
    if (ago > secs) break
    if (ago >= 0) out.push({ key: `${p.came} ${p.after} ${side}`, pair: ticket, outfit: p.outfit, side, ago })
  }
  return out
}
// How far back from the seat one of them is.
export const whereIs = (l, { p, ticket }, now) =>
  Math.max(due(l, ticket - now), l.far.at(-1) + p.after * 2.5 - ((now - p.came) / PACE) * SKI)
// Whether somebody who has been knocked over in the queue gets to their chair too late, when `left` more have to go before it.
export const misses = ({ fall, s }, left) => !!fall && !fall.up && left < (fall.long - fall.age + 2 + s / HURRY) * PACE
export const HURRY = 6 // how fast somebody who has fallen behind goes after the others, in metres a second
// How far somebody in the lane steps aside, away from the other lane, for a player who comes back out past them. `d` is how far apart they are.
export const yields = (d) => 0.75 * smooth((3 - Math.abs(d)) / 1.8)
export const WALK = 3.4 // how fast a player moves up, in metres a second
// The first chair that a player who stands `s` metres back can have, behind everyone who is ahead of them. Someone
// who has missed a chair keeps their place, so whoever stands beside them by now has to step back.
// `late` is how many seconds they need for something else on the way, such as taking their skis off.
export function ticketFor(l, s, now, crowd, held, missed = false, late = 0) {
  let t = Math.ceil(now + 0.4 + (s / (WALK - 0.6) + late) * PACE)
  for (const c of crowd) if (c.ticket > now && whereIs(l, c, now) < s + (missed ? -0.8 : 0)) t = Math.max(t, c.ticket + 1)
  while (held.has(t * l.side)) t++
  return t
}
