// The ways to a lift and away from it: where the queue lies, how somebody who skis up to it gets in without aiming, and how they
// ski off at the top. The places are worked out here from the ground, the runs and whatever stands about. For a real valley
// tools/ways.js does that once, on the finest ground there is, so that everybody finds the queue in the same place.
// Nothing here draws, and it needs neither a page nor three.js.
import { atlas, dots } from './houses.js'
import { mouthAt, spot, WALK } from './queue.js'
import { level } from './ropeway.js'
import { HINTS } from './text.js'
const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const mix = (a, b, t) => a + (b - a) * t
export const wrap = (a) => atan2(sin(a), cos(a))

/* ---------- what others may want to know ---------- */
// `onLift(({ id, name, end, on, x, z, yaw }) => ..)` is told whenever you board a lift, and again when you get off. `end` is where: 0
// is the bottom and 1 the top. `on` is true for whoever boards. `id` is the number of the lift in its area, or 'home'. The answer is a
// function that stops the listening.
const listeners = new Set()
export const onLift = (f) => (listeners.add(f), () => listeners.delete(f))
// The top of the lift that you got off at last, as { id, name, x, z, yaw }, or null. `yaw` looks down the runs, so it is a place to begin from.
export const tops = { last: null }
export function tellLift(what) {
  if (!what.on && what.end === 1) tops.last = { id: what.id, name: what.name, x: what.x, z: what.z, yaw: what.yaw }
  for (const f of listeners) f(what)
}

/* ---------- the runs ---------- */
const PASSES = 120 // metres. Whoever is on a run that still goes on for longer than this may only be on their way past.
// The runs of area.json or of a world, as points at most 4 m apart that know how much of their run is left.
const made = new WeakMap()
export function known(runs = []) {
  if (made.has(runs)) return made.get(runs)
  const all = runs.map((r) => ({
    // On the first mountain a run has the name of its colour, and a title to be called by.
    ...{
      number: r.number || '',
      name: r.title || (r.colour && r.name !== r.number ? r.name : '') || '',
      colour: r.colour || r.name || '',
    },
    points: (r.points || r.pts).map((p) => [p[0], p[1], p[2] ?? r.w]),
  }))
  const list = dots(all, 4)
  for (let i = list.length - 1; i >= 0; i--) {
    const [a, b] = [list[i], list[i + 1]]
    a.k = i
    a.left = b?.run === a.run ? b.left + hypot(b.x - a.x, b.z - a.z) : 0
  }
  const at = atlas(list, 48),
    out = {
      all,
      list,
      near(x, z, r) {
        const found = []
        for (let i = floor((x - r) / 48); i <= floor((x + r) / 48); i++)
          for (let j = floor((z - r) / 48); j <= floor((z + r) / 48); j++)
            for (const p of at.at(i * 48 + 1, j * 48 + 1)) if (hypot(p.x - x, p.z - z) < r) found.push(p)
        return found
      },
      // Whether a spot is on a run, or on one that goes on.
      on: (x, z, left = 0) => out.near(x, z, 40).some((p) => p.left > left && hypot(p.x - x, p.z - z) < p.w),
    }
  made.set(runs, out)
  return out
}
// A large place has some hundred thousand of those points, so they are let go of once everything has its place. Whoever wants to know more
// about one spot only asks for the runs that come `within` some metres of it.
export const forget = (runs) => made.delete(runs)
export const around = (runs, x, z, within = 130) =>
  known(runs.filter((r) => (r.points || r.pts).some((p) => abs(p[0] - x) < within && abs(p[1] - z) < within)))
// Where `p` leads, `d` metres further down its run.
const further = ({ list }, p, d) => {
  let k = p.k
  while (list[k + 1]?.run === p.run && p.left - list[k].left < d) k++
  return list[k]
}
// The runs that can be taken from a place, the nearest first: how far away each is, where it is joined and which way it goes from here.
export function begins(runs, x, z, y, height, reach = 95) {
  const best = new Map()
  for (const p of runs.near(x, z, reach)) {
    const d = hypot(p.x - x, p.z - z)
    if (!(best.get(p.run)?.d <= d)) best.set(p.run, { d, p })
  }
  const out = []
  for (const [i, { d, p }] of best) {
    if (p.left < 70 || height(p.x, p.z) > y + 4) continue
    const to = further(runs, p, 30)
    out.push({
      run: runs.all[i],
      d,
      join: [p.x, p.z],
      to: [to.x, to.z],
      aim: atan2(to.x - x, to.z - z),
      long: p.left,
      w: 1 / (20 + d),
    })
  }
  return out.sort((a, b) => a.d - b.d)
}
// What there is to choose at the top, in a few words. `yaw` is the way that somebody looks.
export function choices(go, yaw) {
  const sides = { left: [], ahead: [], right: [] },
    seen = new Set()
  for (const g of [...go].sort((a, b) => b.long - a.long)) {
    const key = g.run.number || g.run.name
    if (!key || seen.has(key) || seen.size > 2) continue
    seen.add(key)
    const turn = wrap(g.aim - yaw)
    sides[turn > 0.45 ? 'left' : turn < -0.45 ? 'right' : 'ahead'].push(g.run)
  }
  return Object.entries(sides).filter(([, all]) => all.length)
}

const safe = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)
// The same as words for the page, with the number of each run in its colour. A name that is long is only there where there is no number.
export const say = (sides) =>
  sides
    .map(([side, all]) => {
      const each = all.map(({ number, name, colour }) =>
        number
          ? `<b class="${colour}">${safe(number)}</b> ${name.length < 17 ? safe(name) : ''}`.trim()
          : `<b class="${colour}">${safe(name)}</b>`,
      )
      return `${HINTS[side]}: ${each.join(', ')}`
    })
    .join(' · ')

/* ---------- where the queue lies ---------- */
export const DIG = 1.5, // metres of snow that may be dug away or heaped up for a queue
  DEEP = 2.5, // and where it would lie on a run otherwise
  CLEAR = 4.6, // metres from the middle of a queue to whatever stands beside it
  TIGHT = 2.4, // and where there is no better place
  COMES = 106 // metres. Strangers ski this far to a place in the queue before their chair is there, see queue.js.
const LINE = [5.8, -3.6], // the place where you wait for the chair, to the right of the wheel and a little behind it
  SEAT = [2.9, 2.4],
  RAILS = [-2.6, 0, 2.6],
  GRADES = [0, 0.04, -0.04, 0.08, -0.08, 0.12, -0.12],
  // How a queue is looked for: how many degrees there are between two ways to lay it, how far its gate may be from the line in front of the
  // chair, how much it may bend, whether it is laid as flat as can be or with as little digging, and what it costs if all of it lies on a run.
  ROUGH = { step: 10, gates: [5.3], bends: [0, -60, 60], flat: [false], busy: 4 },
  FINE = { step: 5, gates: [5.3, 8], bends: [0, -30, 30, -60, 60, -90, 90], flat: [false, true], busy: 40, strict: true },
  EVEN = 0.18, // metres up for each metre along, which is as steep as the snow in a queue may be,
  BEFORE = 0.58 // and in front of its mouth
const deg = PI / 180
const slope = (height, x, z) => hypot(height(x + 2, z) - height(x - 2, z), height(x, z + 2) - height(x, z - 2)) / 4
// `end` is the low end of a lift, with `put`, the frame that looks along its rope, and `foot`, its floor. `free(x, z, r)` says whether
// nothing stands within `r` metres. The answer has the middle of the way in, from the seat outwards, which of its points is the mouth,
// and the pads that make the snow even. It is null where there is no room at all. `made(pads)` may give the snow as it will be with those pads
// and all of the others near by, because where two of them meet each gives way a little.
// Nobody queues on a run while there is snow beside it. Where the first look finds only a queue that lies on one, a closer look goes for
// whatever keeps off it, even if that has less room or takes more digging. Some stations stand on a run themselves, and then the
// queue leaves it by the shortest way.
export function queueFor(end, about) {
  const first = search(end, about, CLEAR, DIG, ROUGH) || search(end, about, TIGHT, DIG, ROUGH)
  if (first && !first.busy) return first
  let best = null
  for (const dig of [DIG, DEEP])
    for (const room of [CLEAR, TIGHT]) {
      const q = search(end, about, room, dig, FINE)
      if (q && !q.busy) return q
      if (q && !(best?.cost <= q.cost)) best = q
    }
  return best || first
}
function search(end, { height, free, runs, made = (pads) => (x, z) => level(pads, x, z, height(x, z)) }, room, dig, { step, gates, bends, flat, busy, strict }) {
  const { put, foot } = end
  let best = null
  for (const side of [1, -1])
    for (const long of [19.4, 14, 11])
      for (let turn = side > 0 ? -20 : -120; turn <= (side > 0 ? 120 : -15); turn += step)
        for (const bend of long < 14 ? [0] : bends)
          for (const out of side > 0 ? gates : [0]) {
            const a = turn * deg,
              b = a + bend * deg,
              gate = side > 0 ? [LINE[0] + out * sin(a), LINE[1] - out * cos(a)] : [4.5, -13.5],
              half = bend ? long / 2 : long,
              mid = [gate[0] + sin(a) * half, gate[1] - cos(a) * half],
              legs = [[gate, mid, a, 0]]
            if (bend) legs.push([mid, [mid[0] + (sin(b) * long) / 2, mid[1] - (cos(b) * long) / 2], b, half])
            for (const smooth of flat) {
              const o = lay(legs, long, smooth, best?.cost)
              if (!o) break
              const cost =
                1.2 * o.dug +
                4 * abs(o.grade) +
                o.far / 40 +
                1.1 * o.turned +
                busy * o.busy +
                8 * max(0, o.steep - 0.35) +
                abs(bend) / 200 +
                (19.4 - long) / 20
              if (best && cost >= best.cost) continue
              const pads = strips(legs, o.grade)
              if (!strict || even(legs, pads)) best = { ...o, cost, side, long, turn, bend, legs, pads }
            }
          }
  if (!best) return null
  const middle = [SEAT, LINE, best.legs[0][0], ...best.legs.map((l) => l[1])].map((p) => put(...p)),
    mouth = middle.length - 1,
    { pads } = best
  const snow = (x, z) => level(pads, x, z, height(x, z))
  return { ...best, mouth, pads, pts: [...middle, ...tail(middle, { height: snow, free, runs })] }

  // Each straight is a level strip that is tilted along the lane. It goes on for a few metres beyond the mouth.
  function strips(legs, grade) {
    return legs.map(([p, q, , from], i) => {
      const [x0, z0] = put(...p),
        [x1, z1] = put(...q),
        l = hypot(x1 - x0, z1 - z0),
        [dx, dz] = [(x1 - x0) / l, (z1 - z0) / l],
        d = l + (i === legs.length - 1 ? 7 : 1),
        m = d / 2 - (i ? 1 : 0)
      return {
        ...{ x: x0 + dx * m, z: z0 + dz * m, a: atan2(dx, dz), w: 7, d, rim: 8 },
        ...{ y: foot + grade * (from + m), gx: grade * dx, gz: grade * dz },
      }
    })
  }
  // Whether the snow is as good as level all over the queue once it has been made even, also where it bends, and whether nobody comes down a
  // wall into its mouth.
  function even(legs, pads) {
    const snow = made(pads)
    for (const [p, q, a] of legs)
      for (let i = 0; i <= 8; i++)
        for (const o of RAILS) if (slope(snow, ...put(mix(p[0], q[0], i / 8) + cos(a) * o, mix(p[1], q[1], i / 8) + sin(a) * o)) > EVEN) return false
    const [, q, a] = legs.at(-1)
    for (let d = 1; d <= 8; d++) if (slope(snow, ...put(q[0] + sin(a) * d, q[1] - cos(a) * d)) > BEFORE) return false
    return true
  }
  // `least` is what the best one costs so far. Whatever cannot be better is not looked at any further.
  function lay(legs, long, flat, least = 1e9) {
    const spots = []
    let on = 0,
      many = 0
    for (const [p, q, a, from] of legs) {
      const l = hypot(q[0] - p[0], q[1] - p[1]),
        n = ceil(l / 1.6)
      for (let i = 0; i <= n; i++)
        for (const o of RAILS) {
          const u = mix(p[0], q[0], i / n) + cos(a) * o,
            v = mix(p[1], q[1], i / n) + sin(a) * o
          if ((abs(u) < 4.8 && v > -10) || (v > 1 && u < 8 && u > -6)) return null // under the roof, or in the way of the chairs
          const [x, z] = put(u, v)
          spots.push([from + (l * i) / n, x, z])
        }
    }
    for (let i = 1; i < spots.length; i += 6) if (!free(spots[i][1], spots[i][2], room)) return null
    const up = spots.map(([, x, z]) => height(x, z) - foot)
    let grade = 0,
      dug = 1e9
    for (const g of GRADES) {
      const most = max(...up.map((y, i) => abs(y - g * spots[i][0])))
      if (most < dug - 0.05) [dug, grade] = [most, g]
      if (flat && dug <= dig) break // the flat ones come first
    }
    if (dug > dig) return null
    let through = 0
    for (const [, x, z] of spots) {
      many++
      if (runs.on(x, z)) on++
      if (runs.on(x, z, PASSES)) through++
    }
    if (through / many > 0.5 || 1.2 * dug + (busy * on) / many > least) return null
    // How somebody comes to it from the nearest run above, and how far they have to turn.
    const [p, q] = legs.at(-1),
      [x, z] = put(...q),
      [x0, z0] = put(...p),
      into = atan2(x0 - x, z0 - z)
    let far = 120,
      turned = 0,
      near = null
    for (const r of runs.near(x, z, 140)) {
      const d = hypot(r.x - x, r.z - z)
      if ((!near || d < near.d) && height(r.x, r.z) > foot + grade * long - 1) near = { d, r }
    }
    if (near) {
      const { d, r } = near,
        to = further(runs, r, 8)
      far = d
      turned = abs(wrap((d > 12 || to === r ? atan2(x - r.x, z - r.z) : atan2(to.x - r.x, to.z - r.z)) - into))
    }
    // The last metres before the mouth are for slowing down on.
    const steep = max(...[2, 5, 8].map((d) => slope(height, x - sin(into) * d, z - cos(into) * d)))
    return { grade, dug, busy: on / many, far, turned, steep }
  }
}
// The way that strangers come: up along the run that ends here, so that they ski down it. Where there is none they come straight.
function tail(middle, { height, free, runs }) {
  const [p, q] = middle.slice(-2),
    l = hypot(q[0] - p[0], q[1] - p[1]),
    [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
    whole = middle.reduce((s, a, i) => s + (i ? hypot(a[0] - middle[i - 1][0], a[1] - middle[i - 1][1]) : 0), 0),
    door = [q[0] + dx * 5, q[1] + dz * 5]
  // As much of a way as can be skied, and how long it is.
  const cut = (pts) => {
    const out = []
    let from = q,
      gone = 0
    for (const to of pts) {
      const d = hypot(to[0] - from[0], to[1] - from[1]),
        n = ceil(d / 2)
      for (let i = 1; i <= n; i++) {
        const [x, z] = [mix(from[0], to[0], i / n), mix(from[1], to[1], i / n)],
          y = height(x, z),
          steep = slope(height, x, z)
        // It may not come back over the queue or the seat either.
        const over = gone + (d * i) / n > 8 && middle.some((m, k) => k && beside(middle[k - 1], m, x, z) < 6)
        if (steep > 0.44 || !free(x, z, 1.6) || over || whole + gone + (d * i) / n > COMES || y !== y) {
          const f = (i - 1) / n
          if (i > 2) out.push([mix(from[0], to[0], f), mix(from[1], to[1], f)])
          return { out, long: gone + d * f }
        }
      }
      gone += d
      out.push((from = to))
    }
    return { out, long: gone }
  }
  let best = cut([door, [q[0] + dx * 30, q[1] + dz * 30]])
  const tried = new Set()
  for (const r of runs
    .near(door[0], door[1], 140)
    .sort((a, b) => hypot(a.x - q[0], a.z - q[1]) - hypot(b.x - q[0], b.z - q[1]))) {
    if (tried.has(r.run) || tried.size > 3) continue
    tried.add(r.run)
    for (const skip of [3, 6, 10]) {
      const pts = [door]
      for (let k = r.k - skip; runs.list[k]?.run === r.run && r.k - k < 40; k -= 2) pts.push([runs.list[k].x, runs.list[k].z])
      const way = pts.length > 2 && cut(pts)
      if (way && way.long > best.long + 5) best = way
    }
  }
  return best.long > 11 ? best.out : [[q[0] + dx * 12, q[1] + dz * 12]]
}

/* ---------- into the queue ---------- */
// Nobody is taken in who has not asked for it, with the same key as for everything else that can be used.
export const JOIN = {
  near: 30, // metres to the mouth from which somebody can ask. The runs come down to the back of most stations, and the ropes are in front.
  town: 14, // the same at a railway station, because the roads go past it
  fast: 10, // metres a second
}
const BACK = 0.4, // how many seconds you hold back to leave
  GLIDE = 6, // metres a second, on the way there
  SOON = 0.7 // and for how long a key that was meant for something else does not count
// The way in between the ropes, for the lanes of a queue or the one of a station.
export function doorOf(lanes, town = false) {
  const m = lanes[0].mouth ?? 3,
    mid = (i) => [0, 1].map((k) => lanes.reduce((sum, l) => sum + l.pts[i][k], 0) / lanes.length),
    ropes = Array.from({ length: m - 1 }, (_, i) => mid(i + 2)),
    [a, b] = ropes.slice(-2)
  return { lanes, town, ropes, wide: (lanes[0].size?.rope ?? 1.5) + 0.8, x: b[0], z: b[1], yaw: atan2(a[0] - b[0], a[1] - b[1]) }
}
// How somebody who asks for it gets into a queue: { lane, s } for whoever stands between the ropes or right beside them, with a `path` as
// well for whoever has to glide there, or null where there is no way. `pick` chooses one of the lanes.
export function wayIn(me, door, world, pick = (all) => all[0]) {
  const lane = pick(door.lanes),
    m = lane.mouth ?? 3,
    [x, z] = [me.p.x, me.p.z]
  let near = 3.2, // metres. The house of a railway station stands so close to the ropes that nobody can get out from between the two
    s = -1
  for (let i = 2; i < m; i++) {
    const [a, b] = [lane.pts[i], lane.pts[i + 1]],
      [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1),
      d = hypot(x - a[0] - dx * t, z - a[1] - dz * t)
    if (d < near) [near, s] = [d, mix(lane.far[i], lane.far[i + 1], t)]
  }
  if (s >= 0) return { lane, s }
  const path = glideTo(me, lane, door, world) || wayRound(me, lane, door, world)
  return path && { lane, path, s: mouthAt(lane) + path.long }
}
// The shortest way to the mouth past whatever stands there, for whoever is right at a wall or behind something. It looks at every metre
// round the lift, which is only worth it once for each press.
function wayRound(me, lane, door, world) {
  const FAR = 48,
    N = 2 * FAR + 1,
    end = lane.pts[lane.mouth ?? 3],
    [dx, dz] = [-sin(door.yaw), -cos(door.yaw)],
    from = [me.p.x, me.p.z],
    goal = [end[0] + dx * 3, end[1] + dz * 3],
    place = (k) => [goal[0] + (k % N) - FAR, goal[1] + floor(k / N) - FAR],
    // Whoever leans on a wall already may be as near to it as they are for the first steps.
    free = (x, z) => {
      const y = world.height(x, z),
        r = hypot(x - from[0], z - from[1]) < 1.6 ? 0.3 : 0.6
      if (world.wall({ x, y: y + 0.5, z }, r)) return false
      const past = (door.x - x) * dx + (door.z - z) * dz
      return past < -0.4 || !door.ropes.some((b, i) => i && beside(door.ropes[i - 1], b, x, z) < door.wide)
    },
    // Whether somebody can go straight from one place to another.
    straight = ([a, b], [c, d]) => {
      const l = hypot(c - a, d - b),
        n = max(1, ceil(l / 0.5))
      let was = world.height(a, b)
      for (let i = 1; i <= n; i++) {
        const [x, z] = [mix(a, c, i / n), mix(b, d, i / n)],
          y = world.height(x, z)
        if (abs(y - was) > (0.8 * l) / n || !free(x, z)) return false
        was = y
      }
      return true
    }
  const start = [0, 1].map((i) => clamp(floor(from[i] - goal[i] + 0.5) + FAR, 1, N - 2)),
    aim = FAR * N + FAR,
    cost = new Map(),
    back = new Map(),
    done = new Set(),
    rows = [] // the places to look at next, by how long the way through them is at least
  const see = (k, c, by) => {
    if (cost.get(k) <= c) return
    cost.set(k, c)
    back.set(k, by)
    const [x, z] = place(k),
      row = floor(4 * (c + hypot(x - goal[0], z - goal[1])))
    ;(rows[row] ||= []).push(k)
  }
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const k = (start[1] + j) * N + start[0] + i,
        p = place(k)
      if (straight(from, p)) see(k, hypot(p[0] - from[0], p[1] - from[1]), -1)
    }
  for (let row = 0; row < rows.length && !done.has(aim); row++)
    for (const k of rows[row] || []) {
      if (done.has(k)) continue
      done.add(k)
      if (k === aim) break
      const [u, v] = [k % N, floor(k / N)]
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) {
          if ((!i && !j) || u + i < 0 || v + j < 0 || u + i >= N || v + j >= N) continue
          const to = k + j * N + i,
            c = cost.get(k) + hypot(i, j)
          if (!done.has(to) && !(cost.get(to) <= c) && straight(place(k), place(to))) see(to, c, k)
        }
    }
  if (!done.has(aim)) return null
  const all = []
  for (let k = aim; k >= 0; k = back.get(k)) all.unshift(place(k))
  // Only the corners that are needed stay.
  const pts = [from]
  for (let i = 0; i < all.length;) {
    let j = all.length - 1
    while (j > i && !straight(pts.at(-1), all[j])) j--
    pts.push(all[j])
    i = j + 1
  }
  return trail([...pts, end])
}
// The way from where somebody skis to the mouth of a lane, clear of everything and never across the ropes. When they cannot go straight
// there they go round to the front of it first.
export function glideTo(me, lane, door, world) {
  const m = lane.mouth ?? 3,
    from = [me.p.x, me.p.z],
    end = lane.pts[m],
    { yaw } = door,
    [dx, dz] = [-sin(yaw), -cos(yaw)],
    ways = [() => curve(from, me.yaw, end, yaw)]
  for (const [out, aside] of [
    [6, 0],
    [6, 4],
    [6, -4],
    [9, 7],
    [9, -7],
  ])
    ways.push(() => {
      const via = [end[0] + dx * out + dz * aside, end[1] + dz * out - dx * aside],
        turn = atan2(end[0] - via[0], end[1] - via[1])
      return [...curve(from, me.yaw, via, turn), ...curve(via, turn, end, yaw).slice(1)]
    })
  for (const make of ways) {
    const way = trail(make())
    if (way.long < 45 && open(way)) return way
  }
  if (door.town) return null
  // From behind the station they go round it, on whichever side is shorter.
  const at = (out, aside) => [end[0] + dx * out + dz * aside, end[1] + dz * out - dx * aside],
    sides = [9, -9, 13, -13, 17, -17],
    back = [16, 23, 30].flatMap((far) => sides.map((aside) => [at(-far, aside), aside]))
  return (
    back
      .map(([past, aside]) => {
        const front = at(5, aside * 0.7),
          lead = atan2(past[0] - from[0], past[1] - from[1]),
          out = yaw + PI,
          turn = atan2(end[0] - front[0], end[1] - front[1])
        return trail([
          ...curve(from, lead, past, out),
          ...curve(past, out, front, turn).slice(1),
          ...curve(front, turn, end, yaw).slice(1),
        ])
      })
      .filter((way) => way.long < 85)
      .sort((a, b) => a.long - b.long)
      .find(open) || null
  )
  function open(way) {
    let was = me.p.y
    for (let d = 1; d < way.long; d += 1) {
      const { x, z } = way.spot(d),
        y = world.height(x, z)
      if (abs(y - was) > 0.6 || world.wall({ x, y: y + 0.5, z }, 0.7)) return false
      // Between the ropes only from the front.
      const past = (x - door.x) * -dx + (z - door.z) * -dz
      if (past > 0.4 && door.ropes.some((b, i) => i && beside(door.ropes[i - 1], b, x, z) < door.wide)) return false
      was = y
    }
    return true
  }
}
// How far a place is from a straight piece of rope or way.
function beside([ax, az], [bx, bz], x, z) {
  const [dx, dz] = [bx - ax, bz - az],
    t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
  return hypot(x - ax - dx * t, z - az - dz * t)
}
// Begins the way in. `q` is what somebody does there from now on: they 'glide' to the mouth, walk up the 'lane' or 'quit' it.
// With `foot` they take off what they ride at the mouth and walk from there: `gear` goes from 0, on their feet, to 1, in their hands.
export const joins = (me, { lane, s, path }, foot = false) => ({
  ...{ foot, gear: 0 },
  ...{ mode: path ? 'glide' : 'lane', lane, s, path, d: 0, t: 0, fresh: false, back: 0 },
  v: hypot(me.v.x, me.v.z),
  from: path ? null : [me.p.x, me.p.z], // they step over to the middle of the lane, and are not there at once
})
// Whether a key that leaves counts yet.
export const leaves = (q) => (q.mode === 'glide' || q.mode === 'lane') && q.t > SOON
// And whether one counts that turns somebody round who is on their way out.
export const returns = (q) => q.mode === 'quit' && q.t > SOON
// Moves somebody by one frame. `most` is how near to the seat they may go, because of whoever is ahead, and `floor(s, x, z)` how high
// they stand. The answer is 'quit' when they turn back, 'free' when it is up to them again, and otherwise empty.
export function moveIn(q, me, dt, ask, most, { floor, normal }) {
  q.t += dt
  // Whoever still brakes from before has not changed their mind.
  if (!ask.back) q.fresh = true
  me.sprint = 0
  q.back = ask.back && q.fresh ? q.back + dt : 0
  const { lane } = q,
    mouth = mouthAt(lane)
  let said = ''
  if (q.mode === 'glide') {
    const { path } = q,
      left = path.long - q.d
    if (q.back > BACK) return 'free'
    const brake = clamp((q.v * q.v - WALK * WALK) / (2 * max(left, 0.5)), 1.5, 9)
    const pace = min(GLIDE, sqrt(WALK * WALK + 3 * max(0, left - 2)))
    q.v = mouth + left < most ? max(0, q.v - 5 * dt) : q.v > pace ? max(pace, q.v - brake * dt) : min(pace, q.v + 3 * dt)
    q.d += q.v * dt
    q.s = mouth + max(0, path.long - q.d)
    const { x, z, yaw } = path.spot(q.d)
    put(x, z, yaw, floor(q.s, x, z), 9)
    me.v.set(sin(yaw), 0, cos(yaw)).multiplyScalar(q.v)
    me.plough = clamp((q.v - WALK) / 3, 0, 1)
    me.poling *= Math.exp(-8 * dt)
    if (q.d >= path.long) q.mode = 'lane'
    return ''
  }
  if (q.mode === 'lane' && q.back > BACK) said = quits(q)
  // Nobody walks while they take it off or put it on again, which they do once they are out.
  if (q.foot) {
    const wants = q.mode === 'lane' || (q.gear > 0 && q.s <= mouth + 3) ? 1 : 0
    q.gear = clamp(q.gear + (wants ? dt : -dt) / GEAR, 0, 1)
  }
  const busy = q.gear > 0 && q.gear < 1,
    go = busy ? 0 : q.mode === 'quit' ? (q.foot ? -HAULS : -4) : q.foot ? HAULS : WALK
  q.v += (go - q.v) * (1 - Math.exp(-5 * dt))
  const s = max(q.mode === 'quit' ? 0 : min(q.s, most), q.s - q.v * dt)
  q.v = dt ? (q.s - s) / dt : 0
  q.s = s
  me.plough = 0
  me.stride += abs(q.v * dt) / 1.6
  me.poling += ((abs(q.v) > 0.3 ? 1 : 0) - me.poling) * (1 - Math.exp(-8 * dt))
  const at = spot(lane, min(s, mouth)),
    // Past the mouth it is straight on, whichever way the queue comes from.
    past = max(0, s - mouth),
    over = q.from ? 1 - clamp((q.over = (q.over || 0) + dt) / 0.8, 0, 1) : 0 // not by q.t, which begins again when they turn round
  q.off ??= q.from && [q.from[0] - at.x, q.from[1] - at.z]
  const x = at.x - sin(at.yaw) * past + (over && q.off[0] * over),
    z = at.z - cos(at.yaw) * past + (over && q.off[1] * over),
    out = q.mode === 'quit' ? PI : 0
  put(x, z, at.yaw + out, floor(s, x, z), 6)
  me.v.set(sin(at.yaw), 0, cos(at.yaw)).multiplyScalar(q.v)
  return q.mode === 'quit' && s > mouth + 3 && !q.gear ? 'free' : said

  function put(x, z, yaw, y, rate) {
    me.p.set(x, y, z)
    me.yaw += wrap(yaw - me.yaw) * (1 - Math.exp(-rate * dt))
    me.n.set(...normal(q.s, x, z))
  }
}
// Turns back in the lane. The answer is for whoever has to give up the ticket.
export function quits(q) {
  q.mode = 'quit'
  q.t = 0
  return 'quit'
}
// Goes over to another lane, a few steps to the side.
export const crosses = (q, me, lane) => void Object.assign(q, { lane, from: [me.p.x, me.p.z], off: undefined, over: 0 })
// And in again, for whoever has not come out yet. They need a new ticket.
export const backIn = (q) => void Object.assign(q, { mode: 'lane', t: 0, back: 0, fresh: false })

/* ---------- the way off ---------- */
export const SLIDE = 4.5 // metres a second, by the end of it
// Where somebody stands when they have just got off, which way they face there, and what they should not stay under. Out of a
// house they come down the lane, nearly to the end of its ropes.
export function stepping(end, kind) {
  if (kind === 'rail') {
    const [a, b] = end.lane.pts.slice(2)
    return { from: [mix(a[0], b[0], 0.75), mix(a[1], b[1], 0.75)], yaw: atan2(b[0] - a[0], b[1] - a[1]) }
  }
  const [x, z] = end.put(0, 0),
    [fx, fz] = [end.fx * end.s, end.fz * end.s],
    yaw = atan2(-fx, -fz)
  if (kind === 'cable') return { from: end.put(0, -22), yaw }
  // They go on past the wheel, under the roof.
  return {
    from: end.put(-2.9, 2),
    yaw,
    under(px, pz, r = 0) {
      const v = (px - x) * fx + (pz - z) * fz,
        u = (pz - z) * fx - (px - x) * fz
      return abs(u) >= 4.8 + r || v < -9.8 - r ? 0 : v > 1 ? 2 : 1
    },
    // Whether a place is within `r` metres of what holds the wheel and the roof.
    post(px, pz, r) {
      const v = (px - x) * fx + (pz - z) * fz,
        u = (pz - z) * fx - (px - x) * fz
      return hypot(u, v) < 0.5 + r || (kind !== 'drag' && abs(u) < 1.5 + r && abs(v + 7.5) < 1.5 + r)
    },
  }
}
// What ways.json calls an end of a lift or a station.
export const named = (kind, { x, z }) => `${kind} ${floor(x + 0.5)} ${floor(z + 0.5)}`

// The run of a curve from one place and heading to another, as points about half a metre apart.
export function curve([x0, z0], yaw0, [x1, z1], yaw1, pull = 0.45) {
  const k = hypot(x1 - x0, z1 - z0) * pull,
    b = [x0 + sin(yaw0) * k, z0 + cos(yaw0) * k],
    c = [x1 - sin(yaw1) * k, z1 - cos(yaw1) * k],
    n = max(4, ceil((k / pull) * 2))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      s = 1 - t,
      at = (p, q, r, o) => s * s * s * p + 3 * s * s * t * q + 3 * s * t * t * r + t * t * t * o
    return [at(x0, b[0], c[0], x1), at(z0, b[1], c[1], z1)]
  })
}
// A way that is given by its points, to go along by how far you have come. `spot` answers with a place and the way that it goes there.
export function trail(pts) {
  const far = [0]
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return {
    pts,
    long: far.at(-1),
    spot(d) {
      d = clamp(d, 0, far.at(-1))
      let i = 1
      while (i < pts.length - 1 && far[i] < d) i++
      const [a, b] = [pts[i - 1], pts[i]],
        f = (d - far[i - 1]) / (far[i] - far[i - 1] || 1)
      return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw: atan2(b[0] - a[0], b[1] - a[1]) }
    },
  }
}
// A few points of a way off, and one more `on` metres ahead, for whoever keeps the snow there clear.
export function course({ pts, yaw }, on = 22) {
  const [x, z] = pts.at(-1)
  return [...pts.filter((_, i) => i % 8 === 0), [x, z], [x + sin(yaw) * on, z + cos(yaw) * on]]
}
// How somebody gets from the place where they step off, `from`, and the way that they face there to where they can choose. It ends clear
// of walls with the runs in view. `under(x, z)` answers 2 where the chairs come in, 1 under the roof and else 0. `gaze` is the way to look, which
// is where most of the runs near by go, from `look` metres on, and `clear` is how many metres on they are free to go their own way.
export function wayOut(from, yaw, { height, free, runs, under = () => 0 }) {
  const y0 = height(...from),
    go = begins(runs, ...from, y0, height)
  let best = null
  for (const long of [12, 16, 20, 24])
    for (let turn = -150; turn <= 150; turn += 15)
      for (const bend of [-60, -30, 0, 30, 60]) {
        const a = yaw + turn * deg,
          face = a + bend * deg,
          end = [from[0] + sin(a) * long, from[1] + cos(a) * long]
        const o = weigh(curve(from, yaw, end, face), end, face)
        if (!o) continue
        o.cost += long / 60 + abs(turn) / 600
        if (!best || o.cost < best.cost) best = { ...o, yaw: face }
      }
  if (!best) return null
  // Everything that can be taken pulls the view its way, the nearest the most, as long as the snow ahead stays in the picture.
  const [x, z] = best.pts.at(-1),
    seen = begins(runs, x, z, height(x, z), height),
    sum = (f) => seen.reduce((s, g) => s + g.w * f(g.aim), 0),
    gaze = seen.length ? best.yaw + clamp(wrap(atan2(sum(sin), sum(cos)) - best.yaw), -50 * deg, 50 * deg) : best.yaw,
    way = trail(best.pts)
  let clear = 0
  for (let d = 3; d < way.long; d += 0.5) if (under(...at(d), 0.7)) clear = d
  clear = min(max(3, clear + 0.5), floor(way.long * 2) / 2)
  // The view comes from 7 m behind. While something would stand in between, it looks along the way instead.
  let look = 0
  for (let d = 0; d <= way.long; d += 0.5)
    for (let back = 1; back < 8; back++) {
      const [a, b] = at(d)
      if (!free(a - sin(gaze) * back, b - cos(gaze) * back, 0.7)) look = d + 0.5
    }
  return { to: [x, z], yaw: wrap(best.yaw), gaze: wrap(gaze), clear, look, cost: best.cost }

  function at(d) {
    const p = way.spot(d)
    return [p.x, p.z]
  }
  function weigh(pts, end, face) {
    let cost = 0,
      was = yaw
    for (let i = 1; i < pts.length; i += 1) {
      const [p, q] = [pts[i - 1], pts[i]],
        l = hypot(q[0] - p[0], q[1] - p[1]),
        to = atan2(q[0] - p[0], q[1] - p[1])
      if (i > 1 && abs(wrap(to - was)) > 0.4 * l) return null
      was = to
      if (i % 2) continue
      if (!free(...q, 0.8) || (i * l > 4 && under(...q) > 1)) return null
      const rise = (height(...q) - height(...pts[i - 2])) / (2 * l)
      cost += 2 * max(0, rise - 0.03) + 1.5 * max(0, -rise - 0.3)
    }
    if (under(...end, 0.7)) return null
    const y = height(...end),
      ahead = (turn, d) => [end[0] + sin(face + turn) * d, end[1] + cos(face + turn) * d],
      rise = (d) => (height(...ahead(0, d)) - y) / d
    cost += 6 * max(0, rise(8) + 0.04) + 4 * max(0, rise(18) + 0.04) + 5 * max(0, -rise(8) - 0.4) + 5 * max(0, -rise(18) - 0.45)
    for (const turn of [-60, -30, 0, 30, 60])
      for (const d of [4, 8, 12, 18, ...(turn ? [] : [24, 30, 36, 42])])
        if (!free(...ahead(turn * deg, d), turn ? 0.8 : 0.8 + d / 9)) cost += turn ? 0.25 : 2
    if (go.length) {
      let w = 0,
        off = 0,
        near = 1e9,
        top = -1e9
      for (const g of go) {
        const aim = atan2(g.to[0] - end[0], g.to[1] - end[1])
        off += g.w * (1 - cos(wrap(aim - face)))
        w += g.w
        near = min(near, hypot(g.join[0] - end[0], g.join[1] - end[1]))
        top = max(top, height(...g.join))
      }
      cost += (3 * off) / w + near / 40 + 0.5 * max(0, top - y - 1)
    }
    return { cost, pts }
  }
}

// Begins the way off along `way`. `side` is which seat they had, `sits` whether they still sit in it, and `at` where that is. `t` is how
// many seconds of it are over: whoever has skipped a ride begins past the wheel, or they would stand in somebody else's
// chair. Out of a train it keeps the view out of the carriage.
export const setsOff = (way, { side = 0, sits = false, at = null, t = 0 } = {}) => ({
  mode: 'off',
  way,
  d: 0,
  v: 2,
  t,
  side,
  sits,
  at,
  gear: way.foot ? 1 : 0,
})
export const PAST = 1.8
export const RISE = 0.5 // how many seconds it takes to get up from the seat
// How far somebody has come on their way off after so many seconds, if they begin it `v` metres a second fast.
const GAIN = 1.2
export const slid = (t, v = 2) => {
  const gains = (SLIDE - v) / GAIN
  return t < gains ? v * t + (GAIN / 2) * t * t : ((v + SLIDE) / 2) * gains + SLIDE * (t - gains)
}
export const GEAR = 2.6, // how many seconds it takes to put on what you ride, or to take it off
  WALKS = 2.4, // metres a second, for whoever walks out of a cabin with it
  HAULS = 2.7 // and for whoever walks up a queue with it
// The same for whoever comes out of a cabin. They walk the first `foot` metres, stand still to put their skis on, and go from there.
export function walked(t, foot) {
  const on = max(0, t - foot / WALKS - GEAR)
  return min(foot, t * WALKS) + (on < SLIDE / 3 ? 1.5 * on * on : SLIDE * (on - SLIDE / 6))
}
// How much of it is still in their hands then, from 1 to 0.
export const inHand = (t, foot) => 1 - clamp((t - foot / WALKS) / GEAR, 0, 1)
const gently = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))
// Two who come together keep apart: this is how far beside the way each of them goes.
export function besideWay(way, d, side) {
  const { x, z, yaw } = way.spot(d),
    // They step out of a cabin to the outside, where its door is, and its rope goes on over the way for a while.
    o = side * mix(0.55, 0.8, clamp(d / 6, 0, 1)) * (way.aside ? 0.6 : 1) + (way.aside || 0) * gently(d / 3) * (1 - gently((d - 4) / 6))
  if (!way.aside) return { x: x - cos(yaw) * o, z: z + sin(yaw) * o, yaw }
  // So far out every corner between two points of the way would be a step to the side, so it goes round them.
  const p = way.spot(d - 0.7),
    q = way.spot(d + 0.7),
    to = atan2(q.x - p.x, q.z - p.z)
  return { x: x - cos(to) * o, z: z + sin(to) * o, yaw: to }
}
// Which way to look while on it.
export const looks = ({ way, d }) => (d < way.look ? way.spot(d + 3).yaw : way.gaze)
export const NEAR = 2.8 // metres. An empty chair this near to the camera is not drawn at the top.
// How far behind somebody the view may be when they look along `yaw`. Under the roof at the top it stays close, and before the posts
// that hold it, or those would fill the picture.
export function roomBehind(way, { x, z }, yaw) {
  if (!way?.under || hypot(way.pts[0][0] - x, way.pts[0][1] - z) > 20) return Infinity
  const at = (f, d, r) => f(x - sin(yaw) * d, z - cos(yaw) * d, r)
  if (![2, 3.5, 5, 6.5].some((d) => at(way.under, d, 1))) return Infinity
  for (let d = 0.8; d < 3.4; d += 0.2) if (at(way.post, d, 0.5)) return max(1.4, d - 0.2)
  return 3.4
}
// Moves somebody by one frame on their way off. It says whether they are on their own now.
export function moveOff(q, me, dt, ask, { floor, normal }) {
  q.t += dt
  const was = q.d,
    { foot } = q.way
  q.d = foot ? walked(q.t, foot) : slid(q.t)
  q.gear = foot ? inHand(q.t, foot) : 0
  q.v = !foot ? min(SLIDE, 2 + GAIN * q.t) : q.gear === 1 ? WALKS : q.gear ? 0 : min(SLIDE, 3 * (q.t - foot / WALKS - GEAR))
  me.stride += q.gear === 1 ? (q.d - was) / 1.6 : 0
  const { x, z, yaw } = besideWay(q.way, q.d, q.side),
    up = q.at ? clamp(q.t / (foot ? 2 * RISE : RISE), 0, 1) : 1,
    y = floor(q.d, x, z)
  me.p.set(up < 1 ? mix(q.at.x, x, up) : x, up < 1 ? mix(q.at.y, y, up) : y, up < 1 ? mix(q.at.z, z, up) : z)
  me.yaw += wrap(yaw - me.yaw) * (1 - Math.exp(-9 * dt))
  me.n.set(...normal(q.d, x, z))
  me.v.set(sin(yaw), 0, cos(yaw)).multiplyScalar(q.v)
  me.plough = 0
  me.poling = foot ? me.poling + ((q.gear === 1 ? 1 : 0) - me.poling) * (1 - Math.exp(-8 * dt)) : 0
  const own = !q.gear && (abs(ask.turn || 0) > 0.3 || ask.back || ask.tuck || ask.quick)
  if (q.d < q.way.long && !(own && q.d > q.way.clear)) return false
  me.yaw = yaw
  return true
}

// Does all of something at once that could also be done a step at a time, and gives what comes out of it.
export function whole(steps) {
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}
