// The crowd of a race from the top to the bottom: the way that it goes, and the racers on it. Each of them is a skier like you. What they do with their
// skis goes through `step` in ski.js, sixty times a second, so nobody turns, brakes or speeds up in a way that you could not. What they know is where
// to ski and how fast they can be there, which they have learned by skiing the race over and over, see tools/practise.js. Nothing here draws, so it
// can be tested by itself.
import { RACE } from './contact.js'
import { fallen, past } from './crowd.js'
import { calm, newSkier, step as ski, TURNS } from './ski.js'
import { hypot } from './sums.js'

const D = 2, // metres between two points of the way
  DT = 1 / 60, // seconds in one step, and
  THINKS = 3, // after so many of them they decide what to do next
  G = 9.81,
  IN = 0.6 // metres that everybody keeps from the edge of the run
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
// The last few digits are cut off, where two machines could differ.
const cut = (v) => Math.round(v * 4096) / 4096

/* ---------- the way down ---------- */
// `event` is from the file of the mountain, see courses.js. `height` has to be the same on every machine, `clear(x, z, r)` says whether nothing
// stands at a place, and `lines` are the queues, which the way goes round, as in crowd.js.
export function lay(event, { height, clear = () => true, lines = [] }) {
  const fine = []
  // A curve through its points, because ten metres are too much for a corner.
  const q = event.line
  for (let i = 0; i < q.length - 1; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]]
    for (let k = 0; k < 5; k++) {
      const t = k / 5
      fine.push([0, 1, 2].map((j) => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j])))))
    }
  }
  fine.push(q.at(-1).slice())
  const pts = past(fine, lines),
    at = [pts[0]]
  for (let i = 1, left = D; i < pts.length; i++) {
    let [x, z, w] = pts[i - 1]
    const [X, Z, W] = pts[i]
    for (let l = hypot(X - x, Z - z); l >= left; left = D) {
      const f = left / l
      x += (X - x) * f
      z += (Z - z) * f
      w += (W - w) * f
      l -= left
      at.push([x, z, w])
    }
    left -= hypot(X - x, Z - z)
  }
  const n = at.length,
    lane = { n, D, x: new Float32Array(n), z: new Float32Array(n), room: new Float32Array(n), fall: new Float32Array(n), bend: new Float32Array(n), ux: new Float32Array(n), uz: new Float32Array(n) },
    y = at.map(([x, z]) => height(x, z))
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - 2), Math.min(n - 1, i + 2)],
      [x, z] = at[i],
      l = hypot(at[b][0] - at[a][0], at[b][1] - at[a][1]) || 1,
      [ux, uz] = [(at[b][0] - at[a][0]) / l, (at[b][1] - at[a][1]) / l],
      [c, d] = [Math.max(0, i - 6), Math.min(n - 1, i + 6)]
    let room = Math.max(1, at[i][2] - IN)
    for (; room > 1.5; room -= 1) if (clear(x - uz * room, z + ux * room, 0.6) && clear(x + uz * room, z - ux * room, 0.6)) break
    // How sharply it bends: how far the middle of a piece of 24 m is off the line between its ends.
    const mid = hypot(at[c][0] + at[d][0] - 2 * x, at[c][1] + at[d][1] - 2 * z) / 2,
      half = ((d - c) * D) / 2
    lane.x[i] = x
    lane.z[i] = z
    lane.ux[i] = ux
    lane.uz[i] = uz
    lane.room[i] = cut(room)
    lane.bend[i] = cut((2 * mid) / (half * half))
    lane.fall[i] = cut((y[c] - y[d]) / ((d - c) * D))
  }
  for (let i = 1; i < n; i++) lane.room[i] = Math.min(lane.room[i], lane.room[i - 1] + 0.5)
  for (let i = n - 2; i >= 0; i--) lane.room[i] = Math.min(lane.room[i], lane.room[i + 1] + 0.5)
  // The curve is a little longer than the line that the tool measured, so both ends are where their gates stand.
  const [first, last] = [event.gates[0], event.gates.at(-1)],
    [start, finish] = [along(lane, first[0], first[1], event.start).s, along(lane, last[0], last[1], event.finish).s]
  return Object.assign(lane, { long: (n - 1) * D, start, finish })
}
// A place on it: `s` metres down and `w` metres to the left of the middle, as people ski.
export function spot(lane, s, w, to = {}) {
  const f = clamp(s / D, 0, lane.n - 1.001),
    i = f | 0,
    t = f - i,
    [ux, uz] = [mix(lane.ux[i], lane.ux[i + 1], t), mix(lane.uz[i], lane.uz[i + 1], t)]
  to.x = mix(lane.x[i], lane.x[i + 1], t) + uz * w
  to.z = mix(lane.z[i], lane.z[i + 1], t) - ux * w
  to.ux = ux
  to.uz = uz
  to.room = mix(lane.room[i], lane.room[i + 1], t)
  return to
}
// How far down somebody is who was at about `was`, and how far to the left. Without `was` it looks everywhere.
export function along(lane, x, z, was = null) {
  const [from, to] = was === null ? [0, lane.n - 1] : [Math.max(0, (was / D - 40) | 0), Math.min(lane.n - 1, (was / D + 60) | 0)]
  let best = from,
    least = Infinity
  for (let i = from; i <= to; i++) {
    const d = (lane.x[i] - x) ** 2 + (lane.z[i] - z) ** 2
    if (d < least) [least, best] = [d, i]
  }
  const [dx, dz] = [x - lane.x[best], z - lane.z[best]]
  return { s: best * D + clamp(dx * lane.ux[best] + dz * lane.uz[best], -D, D), w: dx * lane.uz[best] - dz * lane.ux[best], off: Math.sqrt(least) }
}
// Where everybody stands before the start: in rows across the run, the first one just above the line. `n` counts from the front, and in each
// row from the middle outwards.
const ACROSS = 1.7,
  ROWS = 2.6
export function grid(lane, n) {
  const room = lane.room[Math.round((lane.start - 8) / D)],
    many = clamp(Math.floor((2 * room) / ACROSS) + 1, 3, 10),
    k = n % many,
    row = Math.floor(n / many),
    side = (k % 2 ? 1 : -1) * Math.ceil(k / 2)
  return { s: Math.max(0.5, lane.start - 1.5 - row * ROWS), w: clamp((side - (many % 2 ? 0 : 0.5)) * ACROSS, -room, room) }
}

/* ---------- what they have learned ---------- */
// For every KNOT metres of the way, how far to the left to be, from -1 to 1 of the room that there is, and how many times as fast as `HOLDS` alone would
// let them they can be there. It is kept as two letters for each, in public/lines/<area>.js.
export const KNOT = 25
const HOLDS = 9, // metres a second every second that a bend may push, before anybody has learned better
  BRAKES = 4.5, // and how much they count on their brakes for
  [SLOW, QUICK] = [0.3, 2.2],
  TOP = 60 // metres a second. Nobody gets there
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
// After a dot come the ledges, three letters for each: there everybody who goes fast flies off and lands on the flat, so nobody may go faster than that.
export const packed = (plan) =>
  plan.map(([w, k]) => A[Math.round(((clamp(w, -1, 1) + 1) / 2) * 62)] + A[Math.round((clamp((k - SLOW) / (QUICK - SLOW), 0, 1)) * 63)]).join('') +
  (plan.ledges?.length ? '.' + plan.ledges.map(([k, v]) => A[k >> 6] + A[k & 63] + A[Math.round(v)]).join('') : '')
export function learned(all) {
  const [text, ledges = ''] = all.split('.'),
    plan = Array.from({ length: text.length / 2 }, (_, i) => [(A.indexOf(text[2 * i]) / 62) * 2 - 1, SLOW + (A.indexOf(text[2 * i + 1]) / 63) * (QUICK - SLOW)])
  plan.ledges = Array.from({ length: ledges.length / 3 }, (_, i) => [A.indexOf(ledges[3 * i]) * 64 + A.indexOf(ledges[3 * i + 1]), A.indexOf(ledges[3 * i + 2])])
  return plan
}
export const unlearned = (lane) => Array.from({ length: Math.ceil(lane.long / KNOT) + 1 }, () => [0, 1])
// How it is skied: for each point of the way how far to the left, and how fast at most, with the brakes in mind.
export function drill(lane, plan) {
  const w = new Float32Array(lane.n),
    v = new Float32Array(lane.n)
  for (let i = 0; i < lane.n; i++) {
    const f = Math.min((i * D) / KNOT, plan.length - 1.001),
      k = f | 0,
      t = smooth(0, 1, f - k)
    w[i] = mix(plan[k][0], plan[k + 1][0], t) * lane.room[i]
    v[i] = Math.min(TOP, mix(plan[k][1], plan[k + 1][1], t) * Math.sqrt(HOLDS / Math.max(lane.bend[i], 1e-3)))
  }
  for (const [k, most] of plan.ledges || []) for (let i = (k * KNOT) / D; i < Math.min(lane.n, ((k + 2) * KNOT) / D); i++) v[Math.ceil(i)] = Math.min(v[Math.ceil(i)], most)
  for (let i = lane.n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * BRAKES * D))
  return { w, v }
}

/* ---------- skiing it ---------- */
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)),
  KIND = ['ski', 'board', 'sledge']
// How somebody steers, from where they are, where they want to be and how fast. `HANDS` is how, and tools/practise.js can try others.
export const HANDS = {
  ski: { near: 5, far: 0.62, turn: 3.4, calm: 0.12, most: 1, whip: 0.62, over: 1, nerve: 1 },
  board: { near: 5.5, far: 0.96, turn: 4.5, calm: 1.5, most: 0.59, whip: 9, over: 0.75, nerve: 2.4 },
  sledge: { near: 7.5, far: 1.4, turn: 1.64, calm: 0.62, most: 0.97, whip: 9, over: 1, nerve: 0.55 },
}
const to = {}
// `a` is { me, s, w }, `aims` how far to the left they want to be, `most` how fast. The answer is what a player would press.
export function steer(lane, a, aims, most, input, hands = HANDS[a.me.kind || 'ski']) {
  const { me } = a,
    v = hypot(me.v.x, me.v.z),
    far = hands.near + hands.far * v
  spot(lane, a.s + far, aims, to)
  const goes = v > 1.5 ? Math.atan2(me.v.x, me.v.z) : me.yaw,
    off = wrap(Math.atan2(to.x - me.p.x, to.z - me.p.z) - goes),
    turn = clamp(off * hands.turn - me.spin * hands.calm, -hands.most, hands.most),
    fast = v - most * hands.nerve
  input.turn = Math.abs(turn) < 0.04 ? 0 : turn
  // The brake in a turn whips the skis round, see TURNS in ski.js. A board has none, and goes right across the hill for it, so there it is only for when
  // turning alone does not slow it down enough.
  input.back = v > 3 && (me.kind === 'board' ? fast > hands.over && Math.abs(off) < 0.3 : fast > hands.over || (Math.abs(off) > hands.whip && v > 7))
  input.forward = !input.back && fast < 0
  input.sprint = input.forward && v < 11
  return input
}
export const newInput = () => ({ turn: 0, forward: false, back: false, tuck: false, sprint: false, grab: false, shape: false, quick: '' })
// Puts somebody on the way, who stands or has `speed`.
export function put(lane, world, a, s, w, speed = 0) {
  const p = spot(lane, s, w, {}),
    { me } = a
  me.p.set(p.x, world.height(p.x, p.z), p.z)
  me.v.set(p.ux * speed, 0, p.uz * speed)
  me.yaw = Math.atan2(p.ux, p.uz)
  me.air = false
  Object.assign(calm(me), { airTime: 0, halt: 0, flick: 0, sharp: 0, spin: 0, edge: 0, slide: 0, lost: 0, strain: 0, bare: 0, below: 0, ground: null })
  Object.assign(a, { s, w })
}

/* ---------- the race ---------- */
// How good they are at each level: how close the best and the worst of them come to what they have learned, and how fast they dare to go at most, in
// metres a second. Easy is for somebody who has just learned to turn, and nobody wins Hard with a run that has a fall in it.
export const LEVELS = {
  blue: { nerve: [0.6, 0.74], top: [11, 15.5], falls: 1.2 },
  red: { nerve: [0.72, 0.9], top: [15.5, 23], falls: 1 },
  black: { nerve: [0.84, 0.975], top: [22, 38], falls: 0.6 },
}
const OVER = 150000, // from this number on it is a time and not a place, see `says`
  FAR = 30, // metres that nobody drifts, so they are put there
  NEAR = 1.5 // metres to the side that they leave when they go past somebody
// `who` are the racers, see rivals.js, in the order in which they stand at the start. `live` is what they need of the rest:
//   world     the ground, as `step` in ski.js wants it         plan      what they have learned here, see `learned`
//   others()  the players in it, as { p, v }                    met(o, dx, dz)   tells one of those that a racer has touched them
export function field(lane, who, seed, level = 'red', { world, plan = null, others = () => [], met = () => {} } = {}) {
  const n = who.length,
    L = LEVELS[level],
    { w: line, v: fast } = drill(lane, plan || unlearned(lane)),
    // Nobody takes the rails of a snow park in a race.
    ground = Object.create(world, { parks: { value: undefined } })
  let state = Math.floor(seed) >>> 0 || 1,
    step = 0,
    home = 0 // how many are behind the finish
  // Mulberry32: the same numbers everywhere.
  const roll = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let i = 0; i < 4; i++) roll()
  const all = who.map((o, i) => {
    const { s, w } = grid(lane, i),
      // Nobody has the same day twice, or the same one would always win.
      skill = clamp(o.skill + 0.16 * (roll() + roll() - 1), 0, 1),
      kind = KIND[o.kind || 0],
      a = {
        ...{ i, o, me: newSkier(0, 0, world, kind), input: newInput(), s, w, v: 0, done: null, stop: 0, parked: false },
        ...{ nerve: mix(...L.nerve, skill), top: mix(...L.top, skill), likes: (roll() * 2 - 1) * 0.75, skill, sways: roll() * 6 },
        ...{ aims: w, down: 0, lies: 0, slips: 0, up: -9, errs: 0, lost: 0, stuck: 0, pull: 0, goes: 0, wakes: o.wakes * (0.6 + 0.8 * roll()), fix: 0 },
        was: { x: 0, y: 0, z: 0, yaw: 0, pull: 0 },
      }
    if (kind === 'ski') a.me.feel = TURNS
    put(lane, world, a, s, w)
    a.goes = a.me.yaw
    keep(a)
    return a
  })
  const order = all.slice()
  function keep(a) {
    const { p, yaw } = a.me
    Object.assign(a.was, { x: p.x, y: p.y - world.height(p.x, p.z), z: p.z, yaw, pull: a.pull, s: a.s })
  }
  function fall(a, t, long = 2.6 + 1.8 * roll()) {
    if (a.down) return
    a.down = long
    a.lies = 0
    a.slips = 0
    a.me.air = false
  }
  // Whoever is slower and in front, and where to go round them.
  function traffic(a, k, people, aims, room) {
    let limit = TOP
    const see = (s, w, v) => {
      const far = s - a.s,
        soon = 5 + Math.max(0, a.v - v) * 2
      if (far <= 0.2 || far > soon || Math.abs(w - a.w) > NEAR + 0.4) return
      // Somebody just as fast is no hindrance until they are very close.
      if (v > a.v + 0.5 && far > 3) return
      const [left, right] = [w + NEAR, w - NEAR],
        fits = [left < room, right > -room],
        goes = a.w >= w ? (fits[0] ? left : fits[1] ? right : null) : fits[1] ? right : fits[0] ? left : null
      if (goes !== null && Math.abs(aims - w) < NEAR) aims = goes
      if (goes === null || (far < 2.6 && Math.abs(w - a.w) < RACE.reach)) limit = Math.min(limit, v + Math.max(0, far - 1.6) * mix(0.8, 3, a.o.shove))
    }
    for (let j = k - 1; j >= 0 && order[j].s - a.s < 60; j--) if (order[j].done === null || a.done !== null) see(order[j].s, order[j].w, order[j].down ? 0 : order[j].v)
    for (const q of people) see(q.s, q.w, q.v)
    return [aims, limit]
  }
  function think(a, k, people) {
    const i = clamp((a.s / D) | 0, 0, lane.n - 1),
      room = lane.room[i],
      ahead = Math.min(lane.n - 1, i + ((4 + a.v * 0.6) / D) | 0)
    let most = Math.min(fast[i], fast[ahead] + 2) * a.nerve,
      // At first there are too many of them for one line, so they ski side by side. Later on the good ones come back to what they have learned.
      aims = line[ahead] + a.likes * room * (1 - smooth(250, 900, a.s) * mix(0.35, 0.85, a.skill))
    // Whoever is faster than they like turns from side to side, as people do, and only brakes before a bend.
    const eager = a.v - a.top
    if (eager > -1.5 && a.done === null) aims += Math.sin(a.s / (5 + a.v * 0.55) + a.sways) * Math.min(3.2, room * 0.45) * smooth(-1.5, 2, eager)
    if (a.errs > 0) aims += (a.i % 2 ? 1 : -1) * 2.4 // a turn that went wrong
    if (a.done !== null) {
      aims = a.likes
      most = Math.min(most, Math.sqrt(Math.max(0, 2 * 3 * (a.stop - a.s))))
    }
    aims = clamp(aims, -room, room)
    const [round, limit] = traffic(a, k, people, aims, room)
    // They make up their minds quickly, but do not jump from one side to the other.
    a.aims += clamp(clamp(round, -room, room) - a.aims, -0.45, 0.45)
    most = Math.min(most, limit)
    steer(lane, a, a.aims, most, a.input)
    if (a.v > a.top) a.input.forward = a.input.sprint = false
    if (a.v > a.top + 4 && lane.fall[i] > 0.1) a.input.back = true
  }
  function move(a, k, t, people) {
    const { me } = a
    if (a.down) {
      // They slide on the way that they were going, and slower all the time.
      a.lies += DT
      const v = hypot(me.v.x, me.v.z),
        left = Math.max(0, v - 8 * DT) / (v || 1)
      me.v.set(me.v.x * left, 0, me.v.z * left)
      me.p.x += me.v.x * DT
      me.p.z += me.v.z * DT
      me.p.y = world.height(me.p.x, me.p.z)
      // Not into the trees.
      const at = along(lane, me.p.x, me.p.z, a.s),
        edge = lane.room[clamp((at.s / D) | 0, 0, lane.n - 1)] + 0.5
      if (Math.abs(at.w) > edge && at.off < 40) {
        const p = spot(lane, at.s, clamp(at.w, -edge, edge), to)
        me.p.x += clamp(p.x - me.p.x, -0.1, 0.1)
        me.p.z += clamp(p.z - me.p.z, -0.1, 0.1)
      }
      a.pull = 0
      if (a.lies >= a.down) {
        a.down = 0
        a.up = t
        put(lane, world, a, a.s, clamp(a.w, -lane.room[(a.s / D) | 0], lane.room[(a.s / D) | 0]))
        a.aims = a.w
        keep(a)
      }
    } else {
      if ((step + a.i) % THINKS === 0) think(a, k, people)
      ski(me, a.input, ground, DT, (what, how, cause) => what === 'crash' && ((a.why = cause), fall(a, t, cause === 'drop' ? 5 : undefined)))
      const v = hypot(me.v.x, me.v.z),
        goes = v > 1 ? Math.atan2(me.v.x, me.v.z) : me.yaw,
        round = wrap(goes - a.goes) / DT
      a.goes = goes
      a.pull += (clamp(Math.atan((v * round) / G) * 1.25, -0.95, 0.95) - a.pull) * 0.12
    }
    const at = along(lane, me.p.x, me.p.z, a.s),
      room = lane.room[clamp((at.s / D) | 0, 0, lane.n - 1)]
    a.s = at.s
    a.w = at.w
    a.v = hypot(me.v.x, me.v.z)
    if (a.done === null && a.s >= lane.finish) {
      a.done = a.told ?? t + DT - (a.s - lane.finish) / Math.max(1, a.v)
      // They stop one behind the other, on both sides of the run, so that nobody stands in the way.
      a.stop = Math.min(lane.long - 3, lane.finish + 16 + (Math.floor(home / 2) % 10) * 2.6 + 2 * roll())
      a.likes = (home++ % 2 ? 1 : -1) * Math.max(1, lane.room[Math.min(lane.n - 1, (a.stop / D) | 0)] - 0.4 - 1.5 * roll())
      a.errs = 0
    }
    if (a.done !== null && !a.down && (a.v < 1.2 || a.s > lane.long - 4)) {
      a.parked = true
      me.v.set(0, 0, 0)
      a.v = a.pull = 0
      return
    }
    if (a.down || a.done !== null) return
    // Whoever has lost the way, or gets nowhere, goes on from it, as you do.
    a.lost = at.off > room + 14 ? a.lost + DT : 0
    a.stuck = a.v < 0.8 && t > a.wakes + 3 ? a.stuck + DT : 0
    if (a.lost > 3 || a.stuck > 4) {
      put(lane, world, a, a.s, 0, 3)
      a.lost = a.stuck = a.aims = 0
      keep(a)
    }
    // Everybody makes mistakes. A turn goes wrong, and now and then that ends in the snow.
    if ((a.errs -= DT) < -1 && a.v > 7 && a.s > lane.start + 80 && roll() < (a.o.falls * L.falls * a.v * DT) / 2500) {
      a.errs = 0.7
      if (roll() < 0.12) ((a.why = 'slip'), fall(a, t))
    }
  }
  // Two who touch lean on each other and slide apart. Neither of them shakes, and it takes a real crash to knock one over.
  function touch(a, b, t) {
    const [p, q] = [a.me.p, b.me.p],
      dx = q.x - p.x,
      dz = q.z - p.z,
      d = hypot(dx, dz)
    if (d >= RACE.reach || a.down || b.down) return
    // Whoever has just got up is not run over again at once.
    if (t - Math.max(a.up, b.up) < 1.5) return
    const [nx, nz] = d > 0.01 ? [dx / d, dz / d] : [1, 0],
      close = (a.me.v.x - b.me.v.x) * nx + (a.me.v.z - b.me.v.z) * nz,
      part = (b.o.shove + 0.4) / (a.o.shove + b.o.shove + 0.8), // how much of it `a` feels
      apart = Math.min((RACE.reach - d) * RACE.apart[0], RACE.apart[1]),
      press = Math.max(0, close) * RACE.press
    p.x -= nx * apart * part
    p.z -= nz * apart * part
    q.x += nx * apart * (1 - part)
    q.z += nz * apart * (1 - part)
    a.me.v.x -= nx * press * part
    a.me.v.z -= nz * press * part
    b.me.v.x += nx * press * (1 - part)
    b.me.v.z += nz * press * (1 - part)
    if (close > RACE.fall && t > 8) fall(roll() < part ? a : b, t)
  }
  function next() {
    const t = step * DT
    // The fine ground may have come since they were put there.
    if (!step) for (const { me } of all) me.p.y = world.height(me.p.x, me.p.z)
    for (let i = 1; i < n; i++) {
      const a = order[i]
      let j = i
      for (; j && order[j - 1].s < a.s; j--) order[j] = order[j - 1]
      order[j] = a
    }
    const people = others()
    for (const q of people) {
      const at = along(lane, q.p.x, q.p.z, q.s ?? null)
      q.s = at.s
      q.w = at.w
      q.v = hypot(q.vx, q.vz)
    }
    for (let k = 0; k < n; k++) {
      const a = order[k]
      keep(a)
      if (t < a.wakes || a.parked) continue
      if (a.fix) drawn(a)
      move(a, k, t, people)
    }
    for (let k = 1; k < n; k++) for (let j = k - 1; j >= 0 && order[j].s - order[k].s < 1.5; j--) if (!(order[j].parked && order[k].parked)) touch(order[k], order[j], t)
    step++
  }
  // With friends one game leads, and the racers of the others drift to where that one has them, a little at a time.
  function drawn(a) {
    const go = clamp(a.fix, -3 * DT, 3 * DT),
      p = spot(lane, a.s, 0, to)
    a.me.p.x += p.ux * go
    a.me.p.z += p.uz * go
    a.fix = Math.abs(a.fix) < 0.05 ? 0 : a.fix - go
  }
  const now = () => step * DT
  const api = {
    lane,
    who,
    level,
    get now() {
      return now()
    },
    // Lets them ski up to a moment, for at most `ms` milliseconds. The answer is whether it is done.
    ready(t, ms = Infinity) {
      const from = ms < Infinity ? performance.now() : 0
      while (now() < t) {
        next()
        if (ms < Infinity && step % 8 === 0 && performance.now() - from > ms) return now() >= t
      }
      return true
    },
    // Whether this is where they are then, and not where they were long before.
    knows: (t) => t < now() + 2,
    // How far down somebody is.
    gone: (i) => all[i].s,
    // When they came to the finish, or null while they are on their way.
    done: (i, t = Infinity) => (all[i].done !== null && all[i].done <= t ? all[i].done : null),
    // Somebody is knocked over, with a push of `dx` and `dz` metres a second. The answer is whether they were on their feet.
    knock(i, t, dx, dz) {
      const a = all[i]
      if (t < 0 || a.down || a.parked) return false
      a.me.v.x += dx
      a.me.v.z += dz
      fall(a, now())
      return true
    },
    // And here they are only pushed.
    push(i, dx, dz, x = 0, z = 0) {
      const { me, down, parked } = all[i]
      if (down || parked) return
      me.v.x += dx
      me.v.z += dz
      me.p.x += x
      me.p.z += z
    },
    // How it goes in this game, as three letters for each of them, for the games of friends: how far down they are, or when they were at the finish.
    says: () =>
      all
        .map(({ s, done }) => (done === null ? Math.min(OVER - 1, Math.round(s * 10)) : OVER + Math.round(done * 50)))
        .map((v) => A[(v >> 12) & 63] + A[(v >> 6) & 63] + A[v & 63])
        .join(''),
    // What the game that leads has said about `t`. Whoever is only a little further there drifts to that place, and nobody can see it.
    hears(t, text) {
      if (text.length !== 3 * n) return
      for (const [i, a] of all.entries()) {
        const [x, y, z] = [0, 1, 2].map((k) => A.indexOf(text[3 * i + k])),
          v = x * 4096 + y * 64 + z
        if (v >= OVER) {
          a.told = (v - OVER) / 50
          if (a.done !== null) a.done = a.told
          else a.fix = lane.finish + 2 - a.s
        } else if (a.done === null) a.fix = v / 10 + (a.down ? 0 : a.v * (now() - t)) - a.s
        if (a.done === null && !a.down && Math.abs(a.fix) > FAR) {
          put(lane, world, a, clamp(a.s + a.fix, 1, lane.finish - 1), clamp(a.w, -1, 1), a.v)
          a.fix = 0
          keep(a)
        }
      }
    },
    // Where somebody is, in the shape that the crowd has, see `place` in crowd.js.
    at(i, t, p) {
      const a = all[i],
        { me, was } = a,
        u = t < 0 || a.parked ? 1 : clamp((t - now()) / DT + 1, 0, 1),
        x = mix(was.x, me.p.x, u),
        z = mix(was.z, me.p.z, u),
        speed = hypot(me.v.x, me.v.z),
        still = 1 - smooth(0.3, 1.6, speed),
        q = spot(lane, a.s, 0, to)
      p.across ??= [0, 0]
      p.across[0] = -q.uz
      p.across[1] = q.ux
      Object.assign(p, { x, z, s: a.s, vx: me.v.x, vz: me.v.z, speed, still, off: -a.w, room: q.room, lap: 0, phi: 0 })
      p.lift = Math.max(0, mix(was.y, me.p.y - world.height(me.p.x, me.p.z), u))
      p.yaw = was.yaw + wrap(me.yaw - was.yaw) * u
      p.skid = speed > 1.5 && !a.down ? wrap(me.yaw - a.goes) : 0
      p.pull = mix(was.pull, a.pull, u) * (1 - still)
      p.down = a.down ? fallen(a.lies, a.down) : 0
      p.slip = me.mode === 'stop' && speed > 1 ? me.slip : 0
      p.brake = 0
      p.plough = me.plough
      p.push = t > 0 && !a.down && !a.parked && a.input.forward && speed < 9 ? 1 - smooth(6, 9, speed) : 0
      p.stride = me.stride + i * 0.37
      // Whoever is fast is low, and tucks where it goes straight on.
      p.crouch = (0.22 + 0.4 * Math.abs(p.pull) + 0.5 * smooth(15, 26, speed) * (1 - Math.min(1, Math.abs(p.pull) * 2))) * (1 - still) + 0.06
      return p
    },
    // What place somebody has who is `s` metres down at `t`, or who came to the finish at `mine`. `others` are the players, as { s, done }.
    place(t, s, mine = null, others = []) {
      let ahead = 0
      for (let i = 0; i < n; i++) {
        const done = api.done(i, mine ?? t)
        if (mine !== null ? done !== null && done < mine : done !== null || api.gone(i) > s) ahead++
      }
      for (const o of others) if (mine !== null ? o.done && o.done < mine : o.done || o.s > s) ahead++
      return ahead + 1
    },
    // Everybody who has come to the finish by then, the fastest first, as [number, seconds].
    home: (t) =>
      who
        .map((_, i) => [i, api.done(i, t)])
        .filter(([, d]) => d !== null)
        .sort((a, b) => a[1] - b[1]),
    all,
  }
  return api
}
