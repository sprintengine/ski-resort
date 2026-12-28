// Where everything that hangs from a rope is, at any moment: chairs, gondolas, the bars that pull you, and the two big
// cabins. It all follows the shared clock, so that everyone on the mountain sees the same. Nothing here draws.
import { BY_DAY, DAY, NIGHT, untilLast } from './clock.js'
import { hypot } from './sums.js'
import { ASIDE, atLine, FOUR, gateFrom, lagOf, LANES, LINE, LOAD, PACE, PAIR, sides, slot, STANDS, TWO } from './queue.js'
import { LIFT } from './world.js'
const { PI, abs, atan2, ceil, cos, exp, floor, max, min, round, sin } = Math
export const clamp = (v, a, b) => max(a, min(b, v))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

// `side` is how far each rope is from the middle. `hang` is how high the rope is above the floor of a station, and `tall` how high
// a pylon holds it at least. `clear` is how much room it needs above the snow. A rope hangs in the shape of a parabola, and `slack`
// says how tight it is: the more, the straighter. `every` is how far apart pylons stand on a line that the survey has none for. `speed` is in
// metres a second, and nobody rides for longer than `most` seconds. What hangs there reaches `wide` to each side and `long` to the front
// and the back, and has `air` below it at least, on the snow that people see. Whoever a drag lift pulls stands on the snow.
export const KINDS = {
  chair: { side: 2.9, hang: 3.2, tall: 10, clear: 6.5, slack: 500, every: 110, speed: 20, most: 85, wide: 0.9, long: 0.8, air: 1.5 },
  gondola: { side: 2.9, hang: 3.2, tall: 14, clear: 7, slack: 900, every: 160, speed: 22, most: 140, wide: 1, long: 1.1, air: 1.5 },
  drag: { side: 2.9, hang: 3.2, tall: 6, clear: 4.6, slack: 500, every: 90, speed: 9, most: 85 },
  cable: { side: 4, hang: 5.75, tall: 14, clear: 11, slack: 2600, every: 1e9, speed: 30, most: 67, wide: 1.65, long: 3.1, air: 3 },
}
export const HIGHEST = 44 // metres, for an ordinary pylon
export const FLOOR = 0.35 // how high the floor of a cable car station is above the snow
const LEVEL = 10 // metres. The ropes of a cable car run level until the whole cabin is out of the house, under its gable.
const HOUSE = 22 // metres. A rope comes down from its first pylon to the station over this far.

// The way from a place that faces along (fx, fz): `u` is to the right of it and `v` is ahead.
export const frame = (x, z, fx, fz) => (u, v) => [x - fz * u + fx * v, z + fx * u + fz * v]
// How far to turn something that was made to look towards negative z.
export const turnTo = (fx, fz) => atan2(-fx, -fz)

// The line of a lift: where its pylons stand and how its rope hangs between them. `points` go from the bottom to the top, each as
// [x, y, z, h], where y is the ground and h is how high the rope is above it. The last two may be missing.
// `ground` must give everyone the same answer, so it is asked once, when the area opens, and never while the ground streams in. That
// makes it coarse, and at the edge of a cliff the real snow may be far above it. `snow` says where: [d, y] is a place along the line
// and how high the rope has to be there at least. tools/ways.js finds those places.
export function route({ kind, name, points, snow = [] }, ground) {
  const k = KINDS[kind],
    far = [0]
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2]))
  const whole = far.at(-1)
  const plan = (d) => {
    let i = 1
    while (i < points.length - 1 && far[i] < d) i++
    const f = (d - far[i - 1]) / (far[i] - far[i - 1] || 1)
    return [mix(points[i - 1][0], points[i][0], f), mix(points[i - 1][2], points[i][2], f)]
  }
  const posts = points.map((p, i) => ({ d: far[i], foot: p[1] ?? ground(p[0], p[2]), h: p[3] || 0 }))
  // A pylon right beside a station is a part of the station.
  for (let i = posts.length - 2; i > 0; i--) if (min(posts[i].d, whole - posts[i].d) < HOUSE) posts.splice(i, 1)
  for (let i = posts.length - 1; i > 0; i--) {
    const a = posts[i - 1].d,
      gap = posts[i].d - a,
      n = points.length < 3 && gap > k.every * 2 ? ceil(gap / k.every) : 1
    for (let j = n - 1; j > 0; j--) posts.splice(i, 0, { d: a + (gap * j) / n, foot: ground(...plan(a + (gap * j) / n)) })
  }
  const last = posts.length - 1,
    fixed = (i) => i === 0 || i === last
  posts.forEach((p, i) => (p.top = p.foot + (fixed(i) ? (kind === 'cable' ? k.hang : 5.2) : max(k.tall, p.h || 0))))
  // No pylon may stand so low that the rope would lift off it.
  for (let n = 0; n < 40; n++)
    for (let i = 1; i < last; i++) {
      const [a, p, b] = [posts[i - 1], posts[i], posts[i + 1]],
        low = mix(a.top, b.top, (p.d - a.d) / (b.d - a.d)) - (kind === 'cable' ? 0 : 5)
      if (p.top < low) p.top += (low - p.top) * 0.5
    }
  const level = kind === 'cable' ? LEVEL : 0,
    spans = posts.slice(1).map((b, i) => {
      const from = posts[i].d + (i ? 0 : level)
      const long = b.d - (i + 1 === last ? level : 0) - from
      return { a: posts[i], b, from, long, slack: max(k.slack, long * 3) } // a long rope never sags by more than a 24th of its length
    })
  const hung = (s, f) => mix(s.a.top, s.b.top, f) - ((s.long * s.long) / (2 * s.slack)) * f * (1 - f)
  const cable = (d) => {
    d = clamp(d, 0, whole)
    let i = 0
    while (i < spans.length - 1 && spans[i].b.d < d) i++
    return hung(spans[i], clamp((d - spans[i].from) / spans[i].long, 0, 1))
  }
  // Wheels carry the rope round the top of a pylon in a gentle bend.
  const bend = { chair: 1, drag: 1, gondola: 4, cable: 11 }[kind]
  const rope = (d) => {
    // The bend is tighter at a station, or a steep rope would begin to fall inside the house and pull the cabin through its floor.
    const r = kind === 'cable' ? clamp(min(d, whole - d) - 2, 0, bend) : bend
    return (cable(d - r) + cable(d - r / 2) + cable(d) + cable(d + r / 2) + cable(d + r)) / 5
  }
  // Every span is lifted until whatever hangs from it clears the snow. Where neither end can go up, the rope is pulled tighter.
  const most = { cable: 95, gondola: 70 }[kind] || HIGHEST
  const raise = (s, i, short) => {
    if (short <= 0) return
    const lift = (p, by) => (p.top = max(p.top, min(p.foot + most, p.top + by)))
    if (!fixed(i)) lift(s.a, short * (fixed(i + 1) ? 1.05 : 0.55))
    if (!fixed(i + 1)) lift(s.b, short * (fixed(i) ? 1.05 : 0.55))
    if (kind === 'cable' || (fixed(i) && fixed(i + 1))) s.slack = min(s.slack * 1.05, 40000)
  }
  for (let n = 0; n < 60; n++)
    spans.forEach((s, i) => {
      const many = ceil(s.long / 10)
      for (let j = 1; j < many; j++) {
        const f = j / many,
          d = s.from + f * s.long,
          end = min(d, whole - d),
          need = kind === 'cable' ? min(k.clear, k.hang + end * 0.05) : k.clear * smooth(0, HOUSE, end)
        raise(s, i, ground(...plan(d)) + need - hung(s, f))
      }
    })
  for (let n = 0; n < 60; n++)
    for (const [d, y] of snow) {
      const i = spans.findIndex((s) => s.b.d >= d)
      raise(spans[i], i, y - rope(d))
    }
  // Pylons come in steps of two metres, so that all the lifts can share a few shapes.
  if (kind !== 'cable') for (const p of posts.slice(1, -1)) p.top = p.foot + 2 * ceil((p.top - p.foot) / 2)
  const ahead = (d) => {
    const a = plan(clamp(d - 6, 0, whole)),
      b = plan(clamp(d + 6, 0, whole)),
      l = hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  for (const p of posts) {
    ;[p.x, p.z] = plan(p.d)
    ;[p.fx, p.fz] = ahead(p.d)
    p.yaw = turnTo(p.fx, p.fz)
  }
  // A place on one of the two ropes: `side` is 1 for the right one, seen from the bottom, and -1 for the left.
  const at = (d, side) => {
    const [x, z] = plan(d),
      [fx, fz] = ahead(d)
    return { x: x - fz * side * k.side, y: height(d), z: z + fx * side * k.side, fx, fz }
  }
  const height = (d) => {
    const y = rope(d)
    if (kind === 'cable') return y
    const end = min(d, whole - d),
      into = smooth(4, HOUSE, end)
    return into < 1 ? mix(posts[d < whole / 2 ? 0 : last].foot + k.hang, y, into) : y
  }
  const mid = plan(whole / 2)
  return {
    ...{ kind, name, k, whole, posts, spans, plan, ahead, height, at },
    mid: [mid[0], cable(whole / 2), mid[1]],
    reach: max(...posts.map((p) => hypot(p.x - mid[0], p.top - cable(whole / 2), p.z - mid[1]))) + 30,
  }
}

// How long it takes to go `long` metres when the speed is different along the way. `reach` turns a share of the whole time into metres.
export function pace(long, speed, steps = 800) {
  const t = [0]
  for (let i = 0; i < steps; i++) t.push(t[i] + long / steps / speed(((i + 0.5) * long) / steps))
  const total = t[steps]
  return {
    total,
    reach(u) {
      u = clamp(u, 0, 1) * total
      let a = 0,
        b = steps
      while (b - a > 1) t[(a + b) >> 1] <= u ? (a = (a + b) >> 1) : (b = (a + b) >> 1)
      return ((a + (u - t[a]) / (t[b] - t[a])) * long) / steps
    },
    when(d) {
      const i = clamp((d / long) * steps, 0, steps),
        a = min(steps - 1, floor(i))
      return mix(t[a], t[a + 1], i - a) / total
    },
  }
}

// Chairs, gondolas and bars go round and round. One of them leaves every so often, as at home, so that the queue there works here
// too. `ran` is how long the lifts have been running.
export function loop(way) {
  const { whole: run, k } = way,
    bend = PI * k.side,
    whole = 2 * (run + bend),
    creep = way.kind === 'drag' ? 4 : 2,
    out = (d) => ((d %= run + bend), min(max(0, d - 5), max(0, run - 4 - d))),
    drive = (fast) => pace(whole, (d) => mix(creep, fast, clamp(out(d) / 35, 0, 1)), 1200)
  const wish = drive(max(4, run / clamp(run / k.speed, 28, k.most))),
    n = max(4, round(wish.total * PACE))
  let lo = 2,
    hi = 200
  for (let i = 0; i < 26; i++) drive((lo + hi) / 2).total > n / PACE ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
  const times = drive(hi),
    loadAt = times.when(LOAD),
    offAt = times.when(run - 2),
    count = (ran) => ran * PACE - loadAt * n
  // Working out where the rope hangs takes a while, and there may be hundreds of chairs in the picture. So it is kept for every metre
  // of the way, the first time that anybody asks, and what lies between two of them is off by a centimetre at most.
  const cells = ceil(run)
  let kept = null
  const beside = (d, side, a) => {
    if (!kept) {
      kept = new Float32Array((cells + 1) * 5)
      for (let i = 0; i <= cells; i++) {
        const p = way.at((i / cells) * run, 0)
        kept.set([p.x, p.y, p.z, p.fx, p.fz], i * 5)
      }
    }
    const at = clamp((d / run) * cells, 0, cells),
      i = min(cells - 1, floor(at)) * 5,
      f = at - i / 5,
      is = (k) => kept[i + k] + (kept[i + 5 + k] - kept[i + k]) * f,
      fx = is(3),
      fz = is(4)
    return { x: is(0) - fz * side * k.side, y: is(1), z: is(2) + fx * side * k.side, fx, fz, a }
  }
  // A place that is `d` metres round: up on the right, about the top wheel, down on the left, and about the bottom wheel.
  const along = (d) => {
    if (d < run) return beside(d, 1, 0)
    if (d >= run + bend && d < 2 * run + bend) return beside(2 * run + bend - d, -1, PI)
    const top = d < run + bend,
      a = top ? (d - run) / k.side : PI + (d - 2 * run - bend) / k.side,
      p = way.posts.at(top ? -1 : 0),
      [x, z] = frame(p.x, p.z, p.fx, p.fz)(k.side * cos(a), k.side * sin(a))
    return { x, y: p.foot + k.hang, z, fx: p.fx, fz: p.fz, a }
  }
  return {
    n,
    count,
    secs: (times.when(run) - loadAt) * times.total,
    rides: (offAt - loadAt) * times.total, // seconds from the seat to where they get off
    chairFor: (ticket) => ((-ticket % n) + n) % n,
    // Number `i` of them. `up` is true while people are on it, `off` where they get off, and `gone` how many seconds ago that was.
    carrier(i, ran) {
      const u = (((i / n + (ran * PACE) / n) % 1) + 1) % 1,
        d = times.reach(u)
      const c = along(d)
      c.d = d
      c.up = d >= LOAD - 0.01 && d < run - 2
      c.off = d >= run - 2
      c.gone = ((u - offAt + 1) % 1) * times.total
      c.since = ((u - loadAt + 1) % 1) * times.total // and how long ago people got on
      c.ticket = round(count(ran) - (u - loadAt) * n)
      return c
    },
  }
}
// The last one to get on must be at the top before the lifts stand still for the night, so a long lift shuts a little earlier.
export const open = (secs, sec, hours) => untilLast(sec, hours) > max(0, secs - 85)

// The two big cabins. When one goes up the other comes down, and they pass each other half way. They leave at the same times on every
// day, the last time just after the lifts shut, and an even number of times, so that each one spends the night where it began.
export const TRIPS = 2 * Math.round(untilLast(0) / 160) // one leaves about every 80 seconds, however long the day is
export function shuttle(way) {
  const { whole } = way,
    ride = clamp(50 + whole / 125, 60, 67),
    wait = (untilLast(0) + 1 - (TRIPS - 1) * ride) / TRIPS,
    masts = way.posts.slice(1, -1).map((p) => p.d),
    ease = min(90, whole * 0.15),
    run = pace(whole, (d) => {
      // They hang on the same rope, so when one slows down for a mast the other one slows down too.
      const near = min(...masts.map((m) => min(abs(d - m), abs(whole - d - m))), 1e9)
      return mix(0.05, 1, smooth(-ease * 0.1, ease, min(d, whole - d))) * mix(0.45, 1, smooth(8, 60, near))
    })
  // `trip` is the one that is under way or just over, `u` how much of it is done, and `leaves` how long until the next one.
  const when = (sec) => {
    const t = sec % (DAY + NIGHT),
      beat = ride + wait,
      trip = min(TRIPS - 1, floor((t - wait) / beat)),
      since = t - wait - trip * beat,
      moving = trip >= 0 && since < ride
    return {
      trip,
      moving,
      u: trip < 0 ? 1 : clamp(since / ride, 0, 1),
      since: trip < 0 ? t : since - ride,
      leaves: moving ? 0 : trip === TRIPS - 1 ? DAY + NIGHT - t + wait : wait + (trip + 1) * beat - t,
    }
  }
  const rises = (c, trip) => (trip + c) % 2 === 0
  return {
    ...{ ride, wait, when, rises },
    // Where cabin `c` is. The first one is always on the right, seen from the bottom.
    cabin(c, sec) {
      const w = when(sec),
        up = rises(c, w.trip + 2),
        gone = run.reach(w.u),
        d = up ? gone : whole - gone,
        side = c ? -1 : 1,
        a = way.height(max(0, d - 2)),
        b = way.height(min(whole, d + 2))
      return { ...way.at(d, side), ...w, up, d, side, slope: (b - a) / 4, swing: sway(w, up) }
    },
    doors: (sec) => {
      const { moving, since, leaves } = when(sec)
      return moving ? 0 : smooth(0.6, 2, since) * smooth(0.8, 2.2, leaves)
    },
  }
  // It swings a little when it sets off, more as it goes over a mast, and comes to rest before the doors open.
  function sway({ moving, u, since }, up) {
    const t = moving ? u * ride : ride + since,
      kick = (at, much) => (t > at ? much * exp((at - t) / 5) * sin(((t - at) * 2 * PI) / 4.6) : 0)
    return (
      (kick(0.5, 0.03) + masts.reduce((s, m) => s + kick(run.when(up ? m : whole - m) * ride, -0.11), 0)) *
      (moving ? 1 : exp(-since * 2))
    )
  }
}
// Someone can walk in while the doors are open, if they will still be open when they get there.
export const canBoard = (cable, sec, walk = 1.6) =>
  cable.doors(sec) > 0.9 && cable.when(sec).leaves > walk + 1 && !gone(cable, sec)
// Whether the last cabins of the day have left.
export const gone = (cable, sec) => cable.when(sec).trip === TRIPS - 1
// Whether a chair that is taken now gets to the top before they all stand still for the night.
export const arrives = (secs, sec, { empties } = BY_DAY) => (sec % (DAY + NIGHT)) + secs + 3 < empties

// The lanes of the queue at the bottom of a lift, one for each seat: four on a chair, and two at the others. `queue` says where its middle goes, from the seat outwards, and which of its
// points is the mouth, see ways.js. Without one the lanes are those from home, moved to where this lift is.
const BESIDE = 4.75 // metres from the middle of a gondola to where people wait for the next cabin
export function lanes(way, queue) {
  const p = way.posts[0],
    put = frame(p.x, p.z, p.fx, p.fz)
  if (!queue) return LANES.map((l) => ({ ...l, ahead: [p.fx, p.fz], pts: l.pts.map(([x, z]) => put(x - LIFT.x, LIFT.z0 - z)) }))
  const size = way.kind === 'chair' ? FOUR : TWO
  return size.sides.map((side, i) => {
    const its = slot(size, i),
      line = way.kind === 'gondola' ? ASIDE : way.kind === 'chair' ? LINE : PAIR,
      // Its middle, from the gate on. The first corner after that is where the snow that is made even for it begins.
      middle = [gateFrom(put(...line), queue.pts[2]), ...queue.pts.slice(2)],
      mouth = queue.mouth + 1,
      pts = [
        // They stand beside a cabin, one behind the other, and step in through its door.
        way.kind === 'gondola' ? put(BESIDE + 0.1 * side, LOAD - 0.45 * side) : put(2.9 + its.seat, way.kind === 'chair' ? LOAD + STANDS : LOAD),
        way.kind === 'gondola' ? put(line[0] + its.seat, line[1]) : atLine(its, put(2.9, way.kind === 'chair' ? LOAD + STANDS : LOAD), put(...line), middle[0]),
        ...sides(middle, side * size.lane),
      ],
      far = measure(pts)
    // The way that they face when it comes for them. Whoever waits for a cabin looks at the rope, as they come.
    return { ...its, mouth, pts, far, lag: lagOf(far), ahead: way.kind === 'gondola' ? dir(pts[1], pts[0]) : [p.fx, p.fz] }
  })
}
const dir = (a, b) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}
const measure = (pts) => {
  const far = [0]
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return far
}
// A lane that goes straight, from the place where you wait back to where you ski in.
export function straight(put, along) {
  return { side: 1, far: along.map((v) => v - along[0]), pts: along.map((v) => put(0, -v)) }
}
// How far along a lane somebody is who has skied in between its ropes, or -1. The ropes go from one of its corners to the next.
export function entered(l, i, x, z, wide) {
  const [a, b] = [l.pts[i], l.pts[i + 1]],
    long = l.far[i + 1] - l.far[i],
    along = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long,
    across = ((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / long
  return abs(across) <= wide && along > 1 && along < long + 0.2 ? l.far[i] + along : -1
}
// The height of the snow at a place where the survey says `y`, once the pads that the stations and the queues stand on have been made
// even. A pad may be tilted, by `gx` and `gz` metres in a metre. Whatever makes the ground of an area should put every height that is
// near a pad through this. The edges are a slope of up to `rim` metres. Where pads meet, each counts by how near it is, so that
// nothing that stands on one is lifted by the edge of the next, and no step is left between them.
//
// A pad with a `slope` is a piece of a cutting, see `cuttings`. It never lifts the snow, and it comes after all of the others.
export function level(pads, x, z, y, rim = 16) {
  const cuts = []
  let sum = 0,
    all = 0,
    snow = 1
  for (const p of pads) {
    const dx = x - p.x,
      dz = z - p.z,
      edge = p.rim ?? rim
    if (abs(dx) + abs(dz) > p.w + p.d + 2 * edge) continue
    const c = cos(p.a),
      s = sin(p.a),
      v = dx * s + dz * c,
      off = hypot(max(0, abs(dx * c - dz * s) - p.w / 2), max(0, abs(v) - p.d / 2))
    if (off >= edge) continue
    if (p.slope !== undefined) {
      // Its sides are as steep as they have to be to reach the snow beside it.
      cuts.push([p.y + p.slope * clamp(v, -p.d / 2, p.d / 2), 1 - smooth(0, edge, off)])
      continue
    }
    const k = 1 - smooth(0, edge, off),
      much = k / (1 - k + 1e-3)
    if (k === 1) snow = 0
    sum += much * (p.y + (p.gx || 0) * dx + (p.gz || 0) * dz)
    all += much
  }
  const made = all ? (y * snow + sum) / (snow + all) : y
  return cuts.reduce((low, [to, k]) => min(low, mix(made, to, k)), made)
}

// How much air there is between the snow and the lowest corner of whatever hangs `d` metres along a line. `height` gives the snow.
export function air(way, d, height) {
  const { wide, long, hang } = way.k
  let least = 1e9
  for (const side of [-1, 1]) {
    const { x, y, z, fx, fz } = way.at(d, side)
    for (const v of [-long, 0, long])
      for (const u of [-wide, wide]) least = min(least, y - hang - height(x - fz * u + fx * v, z + fx * u + fz * v))
  }
  return least
}

// Where the snow gives way to what hangs from the ropes. The level ground of a station reaches out in front of it, and beyond that is
// a bank, which stands in the way where the rope falls steeply, or where another lift goes past. So near the `pads` of the stations
// the snow stays below the cabins. That follows from the rope alone, so it is the same for everyone.
const PIECE = 6, // metres of a cutting that are straight
  NEAR = 24 // how far from a pad there may still be a bank
export function cuttings(way, pads) {
  const { k, whole } = way,
    out = []
  if (!k.air) return out
  // What hangs there stays level on a steep rope, so the end of it that points up the slope is the lowest above the snow.
  const under = (d) =>
    min(...[-k.long, 0, k.long].map((o) => way.height(clamp(d + o, 0, whole)))) -
    k.hang -
    (k.air + 0.4) * smooth(4, 28, min(d, whole - d))
  for (let d = 5; d < whole - 5; d += PIECE) {
    const long = min(PIECE, whole - 5 - d),
      [x, z] = way.plan(d + long / 2),
      [fx, fz] = way.ahead(d + long / 2)
    if (!pads.some((p) => beyond(p, x, z) < NEAR)) continue
    const [a, b] = [under(d), under(d + long)]
    out.push({ x, z, a: atan2(fx, fz), w: 2 * (k.side + k.wide + 1), d: long, y: (a + b) / 2, slope: (b - a) / long, rim: 7 })
  }
  return out
}
// How far a place is from the edge of a pad.
function beyond(p, x, z) {
  const [dx, dz, c, s] = [x - p.x, z - p.z, cos(p.a), sin(p.a)]
  return hypot(max(0, abs(dx * c - dz * s) - p.w / 2), max(0, abs(dx * s + dz * c) - p.d / 2))
}

// How firm the snow of the pads is, from 0 to 1. Whoever waits there has trodden it down.
export function trodden(pads, x, z) {
  let most = 0
  for (const p of pads) if (p.slope === undefined) most = max(most, 1 - smooth(0, 3, beyond(p, x, z)))
  return most
}

// A strip of the ground where no tree may stand: `w` metres to each side of a line from one place to another.
export const strip = ([ax, az], [bx, bz], w) => {
  const dx = bx - ax,
    dz = bz - az
  return { x: (ax + bx) / 2, z: (az + bz) / 2, dx, dz, w, r: hypot(dx, dz) / 2 + w }
}
export const cleared = (strips, x, z) =>
  strips.some((s) => {
    const u = x - s.x,
      v = z - s.z
    if (u * u + v * v > s.r * s.r) return false
    const t = clamp((u * s.dx + v * s.dz) / (s.dx * s.dx + s.dz * s.dz || 1), -0.5, 0.5)
    return hypot(u - s.dx * t, v - s.dz * t) < s.w
  })

// Two houses cannot stand in one another, and nobody may ski out of one into the next. So the end of a lift that is too close to
// one that is there already is moved in along its own line. `ends` has the houses that are there, as the strip that each one and
// the way out of it take up. The answer has the points of the lift.
const CLOSE = 18
export function settled({ kind, points }, ends, ground) {
  let pts = points
  if (kind !== 'cable') return pts // the others are small, and people leave them on whichever side is free
  for (const back of [false, true]) {
    if (back) pts = [...pts].reverse()
    const from = pts
    for (let s = 0; s <= 150; s += 5) {
      pts = s ? shorter(from, s, ground) : from
      const mine = house(pts)
      if (!ends.some((e) => apart(e, mine) < CLOSE)) break
    }
    if (back) pts = [...pts].reverse()
  }
  return pts
}
// The strip of ground from the front of the house at the first point of a line to well past the end of its lane.
export function house(pts) {
  const [a, b] = [pts[0], pts[1]],
    l = hypot(b[0] - a[0], b[2] - a[2]),
    at = (d) => [a[0] + ((b[0] - a[0]) / l) * d, a[2] + ((b[2] - a[2]) / l) * d]
  return [at(5), at(-46)]
}
function shorter(pts, s, ground) {
  for (let i = 1, d = 0; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      l = hypot(b[0] - a[0], b[2] - a[2])
    if (d + l > s) {
      const f = (s - d) / l,
        [x, z] = [mix(a[0], b[0], f), mix(a[2], b[2], f)]
      return [[x, ground(x, z), z, 5], ...pts.slice(i)]
    }
    d += l
  }
  return pts
}
// The least distance between two short lines, near enough.
function apart([a, b], [c, d]) {
  let least = 1e9
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 20; j++)
      least = min(
        least,
        hypot(mix(a[0], b[0], i / 20) - mix(c[0], d[0], j / 20), mix(a[1], b[1], i / 20) - mix(c[1], d[1], j / 20)),
      )
  return least
}
