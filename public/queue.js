// The queue at the bottom of the lift. It is one crowd between two ropes. At its front there is a gate for every seat, and whoever goes through
// one of them gets the seat that belongs to it, so to this file each seat has a lane of its own. Nothing on the snow shows those. Everybody
// holds a ticket, which is the number of the chair that they will take. The people in it follow the shared clock.
import { STRANGERS } from './loadout.js'
import { LIFT } from './world.js'
import { BY_DAY, DAY, hourAt, liftOpen, NIGHT } from './clock.js'
export const CHAIRS = 46
export const PACE = CHAIRS * 0.0055 // chairs in a second
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))
// How wide things are at a lift for four and at one for two. A lane has a `side`, which is -3, -1, 1 or 3 on a chair for four and -1 or 1 on
// anything for two, and less than zero to the left. These are metres for each one of that: from the middle to a seat, and to a lane at the gate.
// `rope` is how far the two ropes are from the middle.
export const FOUR = { sides: [-3, -1, 1, 3], seat: 0.33, lane: 0.5, rope: 2.15 },
  TWO = { sides: [-1, 1], seat: 0.55, lane: 0.75, rope: 1.5 }
export const LOAD = 2.4 // how far past the end of the cable people get on
export const STANDS = 0.45 // how far in front of the middle of the chair they stand then, so that its seat only just touches their legs
const CORNER = [LIFT.x + 9.3, LIFT.z0 + 7.6],
  END = LIFT.z0 + 27,
  GAP = 1.9 // between one person and the next
// The place where you wait for the next chair, seen along the rope from the middle of the wheel: right beside where the chairs come round.
// For a cabin it is a little further out, because that is wider.
export const LINE = [6, -1.4],
  PAIR = [5.5, -1.4], // for two, which is not as wide
  ASIDE = [6.2, -1.2]
// The gate is just behind that, on the way from the last corner of the queue, so that the ropes go right up to it.
export const gateFrom = (line, [x, z]) => {
  const f = 2.5 / Math.hypot(x - line[0], z - line[1])
  return [mix(line[0], x, f), mix(line[1], z, f)]
}
const GATE = gateFrom([LIFT.x + LINE[0], LIFT.z0 - LINE[1]], CORNER)

// The lane that is `out` metres to the right of `middle` for whoever comes in. They all stay as far apart round a bend as they are before it.
export function sides(middle, out) {
  const dir = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  return middle.map((q, i) => {
    const one = i && dir(middle[i - 1], q),
      two = i < middle.length - 1 && dir(q, middle[i + 1]),
      [ax, az] = one || two,
      [bx, bz] = two || one,
      l = Math.hypot(ax + bx, az + bz) || 1,
      [dx, dz] = [(ax + bx) / l, (az + bz) / l],
      wide = out / Math.max(0.5, Math.abs(dx * ax + dz * az))
    return [q[0] + dz * wide, q[1] - dx * wide]
  })
}
// Where the lane with `its` slot meets the line. Whoever waits there stands across the way that they come, or they would be too close together as they walk on.
// `seat`, `line` and `gate` are the middles of those.
export const atLine = (its, seat, line, gate) => sides([seat, line, gate], its.side * (its.size === FOUR ? 0.4 : 0.55))[1]
// Everybody has the same time from where they are first seen to their chair. On a short way in they set off later, by so many seconds, so
// that they do not stand at the front while empty chairs go by.
export const lagOf = (far) => Math.max(0, (100 - far.at(-1)) / SKI)

// What every lane has. `back` is how many metres later than the others its people stand, so that nobody is right beside somebody else. `off` is
// how far beside the middle of the way off they go at the top, where 1 is what two who come together have.
export const slot = (size, i) => {
  const side = size.sides[i],
    seat = side * size.seat
  return { side, i, size, seat, off: seat / TWO.seat, back: size === FOUR ? [0.6, 0, 0.95, 0.35][i] : [0, 0.95][i] }
}
// Each lane, from the place where you sit down back to where people ski in.
export const SKI = 4.5 // metres a second, on the way in
export const LANES = FOUR.sides.map((side, i) => {
  const its = slot(FOUR, i),
    out = side * FOUR.lane,
    pts = [
      [LIFT.x + 2.9 + its.seat, LIFT.z0 - LOAD - STANDS],
      atLine(its, [LIFT.x + 2.9, LIFT.z0 - LOAD - STANDS], [LIFT.x + LINE[0], LIFT.z0 - LINE[1]], GATE),
      ...sides([GATE, CORNER, [CORNER[0], END]], out).slice(0, 2),
      [CORNER[0] + out, END],
      [LIFT.x + 18 + out, END + 7],
      [LIFT.x + 44 + out, END + 1],
      [LIFT.x + 58 + out, LIFT.z0 - 7],
    ],
    far = [0]
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { ...its, pts, far, mouth: 4, ahead: [0, -1], lag: lagOf(far) }
})
export const lane = (side) => LANES.find((l) => l.side === side)
// A place `s` metres back from the seat, and the way that someone there is facing.
export function spot(l, s) {
  s = clamp(s, 0, l.far.at(-1))
  let i = 1
  while (i < l.pts.length - 1 && l.far[i] < s) i++
  const f = (s - l.far[i - 1]) / (l.far[i] - l.far[i - 1])
  if (l.ahead && i < 3) return round(l, i, f)
  const [a, b] = [l.pts[i - 1], l.pts[i]],
    on = heading(l, i),
    front = s - l.far[i - 1],
    back = l.far[i] - s
  if (l.ahead) {
    // They cut every corner a little, in one even curve, and so do the ropes beside them.
    const k = i > 3 && front < cut(l, i - 1) ? i - 1 : back < cut(l, i) ? i : 0
    if (k) return bend(l, k, s)
    // At the mouth they already face up the lane.
    const m = l.mouth ?? 3
    if (i - 1 === m && front < TURNS) return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw: on + wrap(heading(l, m) - on) * (1 - smooth(front / TURNS)) }
  }
  return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw: on }
}
const TURNS = 1.1,
  CUT = 3.2
// How many metres before a corner of a lane its curve begins. There is none at the gate, at the mouth and at the end.
const cut = (l, i) => (i < 3 || i === (l.mouth ?? 3) || i >= l.pts.length - 1 ? 0 : Math.min(CUT, (l.far[i] - l.far[i - 1]) * 0.48, (l.far[i + 1] - l.far[i]) * 0.48))
function bend(l, i, s) {
  const r = cut(l, i),
    q = l.pts[i],
    at = (j) => {
      const f = r / Math.abs(l.far[j] - l.far[i])
      return [mix(q[0], l.pts[j][0], f), mix(q[1], l.pts[j][1], f)]
    },
    [a, b] = [at(i - 1), at(i + 1)],
    t = (s - l.far[i] + r) / (2 * r),
    is = (k) => mix(mix(a[k], q[k], t), mix(q[k], b[k], t), t),
    goes = (k) => mix(q[k] - a[k], b[k] - q[k], t)
  return { x: is(0), z: is(1), yaw: Math.atan2(-goes(0), -goes(1)) }
}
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
// The places in a queue, from the front: at the seat, at the line, at the gate, and one behind the other after that.
const place = (l, k) => (k < 2 ? l.far[k] : l.far[2] + BEHIND + GAP * (k - 2) + (k > 2 ? l.back || 0 : 0))
// Which of them somebody with `ticket` has while chair `n` is the last one that has gone. Only whoever takes the very next chair stands at the
// seat. Everybody else moves up as far as the people before them leave room, however many chairs go by until theirs. `all` are the tickets of
// everybody in the lane.
const rank = (ticket, n, all) => {
  if (ticket <= n + 1) return 0
  let k = 1
  for (const t of all) if (t >= n + 2 && t < ticket) k++
  return k
}
// How far back from the seat they are. Everyone moves up just after a chair has gone, and then stands still.
export function due(l, ticket, now, all) {
  const n = Math.floor(now),
    to = place(l, rank(ticket, n, all))
  return mix(to, Math.max(to, place(l, rank(ticket, n - 1, all))), smooth(1 - (now - n) / 0.65))
}
// How near to the seat a player may come. They walk on as soon as there is room, and right up to the seat when the next chair is theirs. `at`
// says how far back the others of `crowd` are drawn, so that nobody walks into one who is slow.
export function most(l, { s, behind: { ticket, first } }, now, crowd, at) {
  if (ticket <= now) return 0
  let out = place(l, rank(ticket, Math.floor(now), crowd.find((c) => c.all)?.all || []))
  for (const c of crowd)
    if (c.ticket > now && order(c.p) < first) {
      const d = at(c) ?? 1e9
      if (d < s) out = Math.max(out, d + 1.3)
    }
  return out
}
export const gateAt = (l) => l.far[2]
// A queue that goes round a bend has one more point before its mouth than a straight one.
export const mouthAt = (l) => l.far[l.mouth ?? 3]
// How far to their left somebody goes who is `s` metres back. A crowd does not stand in rows: each of them has a place of their own in it, and
// only at the gates do they come in line.
export function strolls(l, p, s) {
  const gate = l.far[2],
    much = smooth((s - gate - 1.2) / 2.5) * (1 - smooth((s - mouthAt(l) - 1) / 4))
  return much && much * (l.size.lane - 0.26) * (2 * chance(p.came, l.side, 40 + p.after) - 1)
}
// Where people stand in a queue behind its gates, down the middle of it, as [x, z] a metre apart. A long queue goes on past the mouth.
export function filled(lanes) {
  const a = lanes[0],
    b = lanes.at(-1), end = Math.max(mouthAt(a), place(a, LONGEST)) + 1,
    out = []
  for (let s = a.far[2]; s <= end; s++) {
    const [p, q] = [spot(a, s), spot(b, s)]
    out.push([(p.x + q.x) / 2, (p.z + q.z) / 2])
  }
  return out
}
export const MOUTH = { x: CORNER[0], z: END }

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
// How many of them really come, from 0 for nobody to 1 for all, see throng.js. Whoever still comes at a smaller share is somebody who comes at a
// bigger one too.
export let share = 1
export function crowded(much) {
  if (much === share) return
  share = much
  days.clear()
}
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
    const many = Math.floor(busy(hourAt(sec)) * share + chance(n, side, 1))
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
export const comesIn = (p, now, l) => (p.came - now) / PACE + (p.after * 2.5) / SKI + l.lag
// Those who come to one lane in the next `secs` seconds. The answer has them with how long it is until they reach the end of it.
export function coming(now, l, secs, hours = BY_DAY) {
  const out = []
  for (const p of comers(Math.floor(now / chairsOf(hours)), l.side, hours)) {
    const left = comesIn(p, now, l)
    if (p.came > now + (secs - l.lag) * PACE) break
    if (left > 0) out.push({ p, left })
  }
  return out
}
// In which order people come to a lane.
const order = (p) => p.came + p.after / 10
// The tickets that players have are kept together, as one number for each: which chair it is and which seat on it.
export const pass = (ticket, side) => ticket * 10 + side
const sideOf = (key) => key - Math.round(key / 10) * 10
// Takes a ticket for a player, who is `s` metres back. Nobody who is behind them by now gets a chair before them, and `held.behind` says who that
// is, for good: whoever had to wait would otherwise be gone with a chair that has left. `was` is what this gave them before, for whoever
// has missed a chair, or can have an earlier one, and keeps their place. `at` says how far back somebody is.
export function take(held, l, s, now, crowd, ticket, was = null, at = (c) => whereIs(l, c, now)) {
  const first = was?.first ?? Math.min(now, ...crowd.filter((c) => c.ticket > now && at(c) >= s).map((c) => order(c.p))),
    mine = { side: l.side, ticket, first }
  held.behind = (held.behind || []).filter((m) => m !== was)
  if (was?.ticket > now) held.delete(pass(was.ticket, l.side))
  held.add(pass(ticket, l.side))
  held.behind.push(mine)
  held.turn = (held.turn || 0) + 1
  return mine
}
// Somebody goes over to another lane, so nobody waits behind them in the one that they were in. `was` is what `take` gave them there.
export function leaves(held, was) {
  held.behind = (held.behind || []).filter((m) => m !== was)
  held.delete(pass(was.ticket, was.side))
  held.turn = (held.turn || 0) + 1
}
// Whether there is room for somebody beside them in another lane, `s` metres back.
export const room = (l, s, now, crowd, at) => s > l.far[2] + 1.5 && s < mouthAt(l) && !crowd.some((c) => c.ticket > now && Math.abs(at(c) - s) < 1.25)
// Lets a chair go without somebody who lies in the snow and cannot take it. Nobody waits behind a ticket like that.
export function lets(held, ticket, side) {
  held.add(pass(ticket, side))
  ;(held.lost ??= new Set()).add(pass(ticket, side))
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
    after = (held.behind || []).filter((m) => m.side === side),
    // The tickets of everybody who still waits, players too.
    all = [...held].filter((k) => sideOf(k) === side && k / 10 > now - 1 && !held.lost?.has(k)).map((k) => Math.round(k / 10))
  let last = -1e9
  for (const p of comers(Math.floor(now / chairsOf(hours)), side, hours)) {
    if (p.came > now) break
    let ticket = Math.max(p.chair, last + 1)
    for (const m of after) if (order(p) >= m.first) ticket = Math.max(ticket, m.ticket + 1)
    while (held.has(pass(ticket, side))) ticket++
    last = ticket
    const is = who?.get(named(p, side))
    if (is === null) continue
    out.push({ p: is === undefined ? p : { ...p, outfit: is }, ticket, all })
    if (ticket > now - 1) all.push(ticket)
  }
  return out
}
// Those of `all`, the people of one lane, who got off at the top in the last `secs` seconds. `rides` is how long they sit, and `stood` for how
// long the lift has been standing still since.
export function arrived(all, now, l, rides, secs, stood = 0) {
  const out = []
  for (let i = all.length - 1; i >= 0; i--) {
    const { p, ticket } = all[i],
      ago = (now - ticket) / PACE - rides + stood
    if (ago > secs) break
    if (ago >= 0) out.push({ key: named(p, l.side), pair: ticket, outfit: p.outfit, side: l.off, ago })
  }
  return out
}
// How far back from the seat one of them is.
export const whereIs = (l, { p, ticket, all }, now) =>
  Math.max(due(l, ticket, now, all), l.far.at(-1) + p.after * 2.5 - ((now - p.came) / PACE - l.lag) * SKI)
// Whether somebody who has been knocked over in the queue gets to their chair too late, when `left` more have to go before it.
export const misses = ({ fall, s }, left) => !!fall && !fall.up && left < (fall.long - fall.age + 2 + s / HURRY) * PACE
export const HURRY = 6 // how fast somebody who has fallen behind goes after the others, in metres a second
// How far somebody in the lane steps aside, towards the nearer rope, for a player who comes back out past them. `d` is how far apart they are.
export const yields = (l, d) => Math.sign(l.side) * (l.size === FOUR ? 0.55 : 0.75) * smooth((3 - Math.abs(d)) / 1.8)
export const WALK = 3.4 // how fast a player moves up, in metres a second
// The first chair that a player who stands `s` metres back can have, behind everyone who is ahead of them. `mine` is the ticket that they have, for
// whoever has missed a chair or can have an earlier one: they keep their place. `late` is how many seconds they need for something else on the
// way, such as taking their skis off.
export function ticketFor(l, s, now, crowd, held, { mine = null, late = 0, at = (c) => whereIs(l, c, now) } = {}) {
  let t = soonest(s, now, late)
  for (const c of crowd) if (c.ticket > now && (mine ? order(c.p) < mine.first : at(c) < s)) t = Math.max(t, c.ticket + 1)
  while (held.has(pass(t, l.side)) && t !== mine?.ticket) t++
  return t
}
const soonest = (s, now, late) => Math.ceil(now + 0.12 + ((s + 0.7) / (WALK - 0.15) + late) * PACE)
// Whether there may be an earlier chair than the one they have.
export const sooner = (s, now, ticket, late = 0) => soonest(s, now, late) < ticket
