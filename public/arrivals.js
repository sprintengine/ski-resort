// The people who ski down to a lift and join its queue. queue.js knows when each of them comes to the end of it, so they set off just early
// enough, some hundred metres up a run that ends there. Where no run does, they come along the street. All of it follows from the
// clock, so friends see the same people. Whoever is at the end of their own way down comes here as well: they ask for a place in the queue with `claim` while
// they are still skiing, and get that of somebody who has not set out yet. With `sets` they go there.
import { chance, course, lane, late, LEVELS, lies, INTERMEDIATE, EXPERT, past, rate, read, STEP } from './crowd.js'
import { LEAST, setOut } from './homing.js'
import { comesIn, coming, filled, named, SKI, spot } from './queue.js'
import { lit } from './night.js'
import { newTrail } from './tracks.js'
import { curve, whole } from './ways.js'
const { atan2, hypot, max, min, sin } = Math
const FAR = 480, // metres that they come down
  STREET = 170, // and along a street
  REACH = 130, // how far the end of a run may be from the queue
  NEAR = 900, // metres to a queue from which somebody can see who is coming
  OFTEN = 100, // seconds that the longest of these ways may take
  SMALL = 220, // metres from which nobody notices that somebody was not there before
  FADE = 1.5, // seconds
  CATCHES = 48, // and those that somebody who falls needs, to be back in time for the queue
  D = 0.2,
  SURE = 0.7, // seconds before somebody is in the queue in which it is certain whether they have been seen on their way
  AHEAD = 170, // seconds that somebody may know their place in a queue before they are there,
  WAITS = 45, // and how long they would stand there and wait for one
  WAY = 100 // seconds before they come to it from which on nobody else may be on their way to a place in the queue, because they could be seen
const clamp = (v, a, b) => max(a, min(b, v)),
  wrap = (a) => atan2(sin(a), Math.cos(a))

// The last `far` metres of a line of points before the point `i`, and of whatever comes out at its beginning.
function above(line, i, far, all) {
  const pts = [],
    been = new Set([line])
  let long = 0
  for (;;) {
    for (; i >= 0 && long < far; i--) {
      const p = line[i],
        q = pts.at(-1)
      if (q) long += hypot(p[0] - q[0], p[1] - q[1])
      pts.push(p)
    }
    if (long >= far) break
    const [x, z] = pts.at(-1),
      up = all.find((l) => !been.has(l) && hypot(l.at(-1)[0] - x, l.at(-1)[1] - z) < 12)
    if (!up) break
    been.add(up)
    line = up
    i = up.length - 1
  }
  return { pts: pts.reverse(), long }
}
// The ways to the end of one lane, at most three, as crowd.js makes them. `lines` are lists of [x, z, room], which are followed forwards.
export function waysTo(l, lines, { height, clear }, { reach = REACH, far = FAR, least = 90, drop = 0 } = {}) {
  const end = spot(l, l.far.at(-1)),
    foot = height(end.x, end.z),
    found = []
  for (const line of lines) {
    let i = -1,
      best = reach
    line.forEach(([x, z], k) => {
      const d = hypot(x - end.x, z - end.z)
      if (d < best) [best, i] = [d, k]
    })
    if (i >= 0) found.push({ line, i, best })
  }
  const out = []
  for (const { line, i, best } of found.sort((a, b) => a.best - b.best)) {
    if (out.length > 2) break
    // They leave the run some way before they are level with the queue, so that it is one wide turn.
    let at = i,
      back = 0
    for (const wants of [18 + best * 0.6, 40 + best, 75 + best]) {
      for (; at > 0 && back < wants; at--) back += hypot(line[at][0] - line[at - 1][0], line[at][1] - line[at - 1][1])
      const a = line[at],
        b = line[min(line.length - 1, at + 4)],
        c = line[max(0, at - 4)],
        link = curve([a[0], a[1]], atan2(b[0] - c[0], b[1] - c[1]), [end.x, end.z], end.yaw)
      if (height(a[0], a[1]) < foot - 1 + drop) break
      if (!link.every(([x, z]) => clear(x, z, 0.8) && height(x, z) > foot - 3)) continue
      const { pts, long } = above(line, at, far, lines)
      if (long < least) break
      out.push({ line, pts: [...pts, ...link.slice(1).map(([x, z], k, all) => [x, z, max(0.2, a[2] * (1 - (k + 1) / all.length))])] })
      break
    }
  }
  return out
}

// Such a way as somebody skis it. They have the speed of the queue at its end, and go on for a moment after it, because a course cannot be
// read right up to its last entry.
function timed({ pts }, level, height, clear) {
  const { T, count, long, metres } = course({ pts }, height, level, clear, SKI),
    [x, z] = pts.at(-1),
    [a, b] = pts.at(-3),
    l = hypot(x - a, z - b),
    e = (count - 1) * 4,
    rest = hypot(x - T[e], z - T[e + 1]) / SKI, // seconds from the last entry to the end
    more = [1, 2, 3, 4].flatMap((k) => {
      const m = (k * STEP - rest) * SKI
      return [x + ((x - a) / l) * m, z + ((z - b) / l) * m, T[e + 2], 0]
    })
  return { T: Float32Array.from([...T, ...more]), count: count + 4, long: long + rest, metres, level }
}

// `queues` are the lifts, as { lanes, now, hours }, where `now()` counts the chairs that have gone. `step` calls `show` with everybody who is
// on their way, with where they are in `p`, as it is for the people of crowd.js.
export function arrivals({ queues, runs, streets = [], height, clear, sure = () => true }) {
  let lines = null,
    roads = null
  const bright = new Set() // the lines of the lit runs
  const list = queues.map((q) => {
      const l = q.lanes[0],
        { x, z } = spot(l, l.far.at(-1))
      return { ...q, who: q.who || new Map(), x, z, ways: null }
    }),
    on = new Map(),
    own = new Set(), // those who have come from a way of their own
    A = [0, 0],
    B = [0, 0],
    C = [0, 0]
  // It stops after each way, because all of them at once would hold up the picture.
  function* search(q) {
    lines ??= runs.filter((r) => r.name !== 'shelf').map((r) => (lit(r) && bright.add(lane(r)), lane(r)))
    const about = { height, clear },
      others = list.flatMap((o) => (o === q || hypot(o.x - q.x, o.z - q.z) > FAR * 1.5 ? [] : [filled(o.lanes)]))
    const found = []
    for (const l of q.lanes) {
      yield
      let ways = waysTo(l, lines, about)
      if (!ways.length) {
        roads ??= streets.flatMap((s) => [s, s.slice().reverse()])
        ways = waysTo(l, roads, about, { reach: 45, far: STREET, least: 45, drop: -4 })
      }
      // They ski round the queues of the other lifts, unless one of those is so near that they would not get to their own. A way that still goes
      // through one is only taken where there is no other.
      for (const [i, w] of ways.entries()) {
        yield
        const pts = past(w.pts, others),
          [a, b] = [pts.at(-1), w.pts.at(-1)]
        if (a[0] === b[0] && a[1] === b[1]) ways[i] = { ...w, pts }
      }
      const free = ways.filter((w) => !w.pts.some(([x, z]) => others.some((line) => line.some(([u, v]) => hypot(u - x, v - z) < 2))))
      if (free.length) ways = free
      const all = []
      for (const w of ways) {
        yield
        all.push([INTERMEDIATE, EXPERT].map((n) => timed(w, LEVELS[n], height, clear)))
      }
      // In the evening they only come down the runs that are lit, if one of the ways is.
      all.lit = all.filter((_, i) => bright.has(ways[i].line))
      found.push(all)
    }
    return found
  }
  const find = (q) => whole(search(q))
  // Where somebody is after `g` seconds of their way.
  const X = [0, 0],
    Z = [0, 0],
    P = [0, 0],
    F = [0, 0]
  function place(o, g, to) {
    const { way } = o
    read(way, g, 0, X)
    read(way, g, 1, Z)
    read(way, g, 2, P)
    read(way, g, 3, F)
    const l = hypot(X[1], Z[1]) || 1,
      calm = clamp((way.long - g) / 5, 0, 1), // the last turns are small, because there is a queue in front of them
      room = F[0],
      off = clamp((sin(P[0] + o.ph) * min(o.wide, room * 0.5) + o.sway * room * 0.45) * calm, -room, room)
    to[0] = X[0] - (Z[1] / l) * off
    to[1] = Z[0] + (X[1] / l) * off
    o.p.off = off
    o.p.room = room
    o.p.across[0] = -Z[1] / l
    o.p.across[1] = X[1] / l
  }
  // How many seconds it is until it is somebody's turn to be at the end of the queue.
  const until = (q, { p }) => comesIn(p, q.now())
  // A place in the queue of a lift for somebody who can be there in `takes` seconds or later, or nothing. The place is taken from then on.
  function claim(n, takes, outfit, waits = WAITS, only = null) {
    const q = list[n]
    let best = null
    for (const l of only ? [only] : q.lanes)
      for (const { p, left } of coming(q.now(), l.side, Math.min(AHEAD, takes + waits), q.hours)) {
        if (left < takes || (best && left >= best.left)) continue
        const name = named(p, l.side)
        if (q.who.has(name) || (left < WAY && shown(n, l, p))) continue
        best = { n, p, left, lane: l, side: l.side, name }
      }
    if (best) q.who.set(best.name, outfit)
    return best
  }
  const shown = (n, l, p) => on.get(`${n} ${p.came} ${p.after} ${list[n].lanes.indexOf(l)}`)?.in
  // They do not come after all, and nobody else takes their place.
  const gives = (slot) => slot && list[slot.n].who.set(slot.name, null)
  // Somebody who stands at `p` goes to the queue now, or as soon as it is time for the place that they have. `o` is dressed in `outfit`, and `slot` is what `claim` gave.
  function sets(o, slot, n = slot.n) {
    const { p } = o,
      it = {
        ...{ to: n, slot, path: null, outfit: o.outfit, side: o.side, level: o.level, trail: o.trail, there: o.there, in: o.there > 0, aside: 0 },
        ...{ x: p.x, z: p.z, yaw: p.yaw, goes: null, step: {} },
        p: { x: p.x, z: p.z, yaw: p.yaw, off: 0, room: 0, across: [Math.cos(p.yaw), -sin(p.yaw)], plough: 0, slip: 0, brake: 0, still: 1, down: 0, skid: 0, speed: 0, pull: 0, crouch: 0.06 },
      }
    own.add(it)
    return it
  }
  // Somebody who is nearly there is about to fall. From then on they are one of those who find their own way, down what is left of theirs. Whoever is
  // none of those who come here is given back as they are.
  function falls(o) {
    const key = o.key
    if (!key || on.get(key) !== o) return o
    const { p, way, g } = o,
      path = []
    for (let s = g; s < way.long; s += 0.12) {
      read(way, s, 0, X)
      read(way, s, 1, Z)
      path.push([X[0], Z[0]])
    }
    if (path.length < 8) return o
    on.delete(key)
    list[o.to].who.set(o.name, null)
    return Object.assign(sets(o, null, o.to), { path, only: o.lane, kind: o.kind, goofy: o.goofy, x: p.x, z: p.z, y: o.y, n: o.n })
  }
  function walks(o, eye, { seen, anew, dt }, show) {
    const q = list[o.to],
      far = hypot(o.x - eye.x, o.z - eye.z)
    const lets = () => (own.delete(o), gives(o.slot))
    if (far > NEAR + 300) return lets()
    const { p, fall } = o
    if (fall) {
      // Whoever has been knocked over begins again from where they get up, and has lost their place.
      if (o.slot) gives(o.slot)
      Object.assign(o, { slot: null, goes: null, sets: false, asks: 0, lay: o.lay || { x: p.x, z: p.z, yaw: p.yaw } })
      p.x = o.lay.x + fall.x
      p.z = o.lay.z + fall.z
      return show(Object.assign(p, { speed: 0, still: 0, push: 0, pace: 0, pull: 0 }) && o)
    }
    if (o.lay) Object.assign(o, { x: p.x, z: p.z, yaw: p.yaw, lay: null })
    // Of the way that they were on they only go down what is left.
    if (o.path) {
      const from = o.path.reduce((best, [x, z], i) => (hypot(x - o.x, z - o.z) < hypot(o.path[best][0] - o.x, o.path[best][1] - o.z) ? i : best), 0),
        rest = o.path.slice(from),
        [dx, dz] = [o.x - rest[0][0], o.z - rest[0][1]]
      if (dx || dz) o.path = rest.map(([x, z], i) => [x + dx * max(0, 1 - i / 16), z + dz * max(0, 1 - i / 16)])
    }
    o.goes ??= setOut(o, o.slot?.lane || q.lanes[0], clear, o.path)
    let left = o.slot ? until(q, o.slot) : 1e9
    if (o.slot && left < 0) return own.delete(o) // they are in the queue now
    if (!o.slot || (left < o.goes.takes - 0.3 && !o.sets)) {
      // There is no place for them, or they would come too late for the one that they have.
      gives(o.slot)
      o.slot = null
      if ((o.asks = (o.asks || 0) - dt) <= 0) {
        o.asks = 1
        o.slot = claim(o.to, o.goes.takes + 1.5, o.outfit, AHEAD, o.only)
        if (o.slot && !o.path) o.goes = setOut(o, o.slot.lane, clear)
        left = o.slot ? until(q, o.slot) : 1e9
      }
    }
    const t = o.slot ? o.goes.takes - left : -1
    o.sets = t > 0
    const s = o.goes.at(max(0, t), o.step),
      was = p.yaw,
      stood = 1 - clamp((t + 1.5) / 1.5, 0, 1)
    p.x = s.x
    p.z = s.z
    p.yaw = s.yaw
    p.speed = s.v
    p.still = stood
    p.down = 0
    p.pace = s.turning
    p.push = s.v ? s.push : 0
    p.stride = s.stride
    p.pull = clamp(Math.atan((s.v * wrap(s.yaw - was)) / max(dt, 1e-3) / 9.8), -0.5, 0.5) * 0.7 + p.pull * 0.3
    p.crouch = 0.06 + 0.16 * min(1, s.v / SKI)
    p.across[0] = -Math.cos(p.yaw)
    p.across[1] = sin(p.yaw)
    if (!o.in) {
      const s = seen(p.x, p.z)
      if (!anew && s > 0) return
      o.in = true
      o.there = anew || !s ? 1 : 0
    }
    // Whoever finds no place goes home when nobody looks.
    if (!o.slot && seen(p.x, p.z) < 1) return own.delete(o)
    o.there = min(1, o.there + dt / FADE)
    o.aside = 0
    show(o)
  }
  return {
    list,
    find,
    claim,
    gives,
    sets,
    falls,
    own,
    // The clock has jumped, so nobody is on their way any more.
    anew() {
      own.clear()
      for (const q of list) q.who.clear()
    },
    // `sees` is what main.js knows about the picture: `seen(x, z)` as in crowd.js, `anew` and `dt`.
    step(eye, { seen, anew, dt }, show) {
      const still = new Set()
      let made = false
      list.forEach((q, n) => {
        if (hypot(q.x - eye.x, q.z - eye.z) > NEAR) return
        if (!q.ways) {
          // The trees are only known once the ground around the queue has come.
          if (made || ![-100, 100].every((d) => sure(q.x + d, q.z + d) && sure(q.x + d, q.z - d))) return
          made = true // a part of one in each picture
          q.hunt ??= search(q)
          const { done, value } = anew ? { done: true, value: whole(q.hunt) } : q.hunt.next()
          if (!done) return
          q.hunt = null
          q.ways = value
        }
        q.lanes.forEach((l, i) => {
          // Whoever could not appear anywhere without being noticed does not turn up at the end of the queue either.
          if (!anew)
            for (const { p, left } of coming(q.now(), l.side, SURE, q.hours)) {
              const name = named(p, l.side)
              if (left > 0 && !q.who.has(name) && !on.get(`${n} ${p.came} ${p.after} ${i}`)?.in && seen(q.x, q.z) > 0) q.who.set(name, null)
            }
          if (!q.ways[i].length) return
          for (const { p: c, left } of coming(q.now(), l.side, OFTEN, q.hours)) {
            if (q.who.has(named(c, l.side))) continue // somebody else has their place
            const luck = (k) => chance(c.came * 2 + (l.side > 0 ? 1 : 0), 80 + k, c.after + n * 7),
              ways = c.late && q.ways[i].lit.length ? q.ways[i].lit : q.ways[i],
              way = ways[Math.floor(luck(0) * ways.length)][luck(1) < 0.35 ? 1 : 0],
              key = `${n} ${c.came} ${c.after} ${i}`,
              known = on.get(key),
              g = way.long - left - (known ? late(known, -left) : 0)
            if (g < 0) continue
            let o = known
            if (!o) {
              const [thin, wide] = way.level.wide
              o = { way, level: way.level, outfit: c.outfit, ph: luck(2) * 6.28, sway: luck(3) * 2 - 1, wide: thin + (wide - thin) * luck(4), side: luck(5) - 0.3 }
              Object.assign(o, { trail: newTrail(), in: false, there: 0, aside: 0, p: { across: [0, 0], plough: 0, slip: 0, brake: 0, still: 0, down: 0 } })
              Object.assign(o, { key, to: n, lane: l, name: named(c, l.side) })
              on.set(key, o)
            }
            still.add(key)
            place(o, max(0, g - D), A)
            place(o, min(way.long, g + D), C)
            place(o, g, B)
            o.g = g
            const { p } = o,
              pace = rate(o, -left)
            // Their own clock, which is at 0 when they are in the queue, and whether a snowball can still knock them over.
            o.now = -left
            o.open = left > CATCHES
            if (!o.in) {
              // Nobody appears while somebody looks, unless they are so far away that they are only a few dots.
              const s = seen(B[0], B[1])
              if (!anew && s > 0 && hypot(B[0] - eye.x, B[1] - eye.z) < SMALL) continue
              o.in = true
              o.there = anew || !s ? 1 : 0
            }
            o.there = min(1, o.there + dt / FADE)
            const y1 = atan2(B[0] - A[0], B[1] - A[1]),
              turn = wrap(atan2(C[0] - B[0], C[1] - B[1]) - y1),
              v = hypot(C[0] - A[0], C[1] - A[1]) / (2 * D)
            p.x = B[0]
            p.z = B[1]
            p.speed = v * pace
            p.down = 0
            p.pull = clamp(Math.atan((v * turn * pace * pace) / D / 9.8), -0.9, 0.9)
            p.skid = clamp((turn / D) * pace * o.level.swing, -0.5, 0.5)
            p.yaw = y1 + turn / 2 + p.skid
            p.crouch = 0.26 + 0.45 * Math.abs(p.pull)
            if (o.hit) lies(o.hit, o.now, p)
            // They come out of whatever they made way for before they are in the queue.
            o.aside *= clamp(left / 2, 0, 1)
            show(o)
          }
        })
      })
      for (const key of on.keys()) if (!still.has(key)) on.delete(key)
      for (const o of own) walks(o, eye, { seen, anew, dt }, show)
      // Those who are long up the mountain do not have to be remembered.
      for (const q of list) if (q.who.size > 400) for (const name of [...q.who.keys()].slice(0, 100)) q.who.delete(name)
    },
  }
}
