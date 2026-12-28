// The people who get off a lift. They go out the way that you do, and then ski on down a run that begins there, so that nobody who has just
// got off in front of you is gone a moment later. queue.js knows who was on which chair, so all of it follows from the clock and friends see
// the same people. At the end of their way there is a lift, and arrivals.js takes them there. Where there is none they stand at the side, until nobody can
// see them any more.
import { chance, course, EXPERT, INTERMEDIATE, lane, late, LEVELS, lies, past, rate, read, STEP, wayDown } from './crowd.js'
import { DAY, NIGHT } from './clock.js'
import { about, FURTHER, LEAST, mouthOf, toLift } from './homing.js'
import { lit } from './night.js'
import { filled } from './queue.js'
import { newTrail } from './tracks.js'
import { besideWay, curve, SLIDE, slid, whole } from './ways.js'
const { atan2, hypot, max, min, sin, PI } = Math
const FAR = 900, // metres that they ski down
  // How far a run may be from the place where they can choose, how far they may climb to it, whether they may go back under the roof of the
  // station, and how far it has to go down from there. Whatever is further down this list only counts where nothing else is there.
  TRIES = [
    { reach: 120, climb: 1.5, roof: 0, least: 150 },
    { reach: 220, climb: 4, roof: 0, least: 80 },
    { reach: 320, climb: 7, roof: 1, least: 60 },
  ],
  NEAR = 900, // metres to the top of a lift from which somebody can see who gets off
  AWAY = 620, // metres from which nobody has to know where they are
  SMALL = 220, // metres from which nobody notices that somebody was not there before
  FADE = 1.5, // seconds
  GATHER = 3, // seconds in which they are as fast as the run lets them be
  STOPS = 5, // and in which they come to rest at the end
  ASKS = 70, // seconds before they are down in which they look for a place in a queue
  JUST = 1, // second. Whoever got off so lately was on the lift a moment ago, where everybody saw them.
  D = 0.2
const clamp = (v, a, b) => max(a, min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  wrap = (a) => atan2(sin(a), Math.cos(a))

// The ways down from the end of a way off, at most three, the easiest to get to first.
export const waysFrom = (off, runs, about) => whole(waysOneByOne(off, runs, about))
// The same, a run at a time, because all of them at once would hold up the picture.
function* waysOneByOne(off, runs, about) {
  for (const how of TRIES) {
    const found = yield* search(off, runs, about, how)
    if (found.length) return found
  }
  return []
}
function* search(off, runs, { height, clear }, { reach, climb, roof, least }) {
  const [x0, z0] = off.pts.at(-1),
    { yaw } = off.spot(off.long),
    top = height(x0, z0),
    open = ([x, z]) =>
      clear(x, z, 0.8) && height(x, z) < top + climb && !(off.under?.(x, z, 0.7) > roof) && !(roof && off.post?.(x, z, 0.7)),
    main = runs.filter((r) => r.pts.length > 60), // those that the crowd goes on to
    found = []
  for (const run of runs) {
    const line = lane(run)
    let i = -1,
      best = reach
    line.forEach(([x, z], k) => {
      const d = hypot(x - x0, z - z0)
      if (d < best) [best, i] = [d, k]
    })
    if (i < 0) continue
    yield
    // They come onto the run some way further down, so that it is one wide turn.
    let at = i,
      on = 0
    for (const wants of [8 + best * 0.6, 20 + best, 45 + best, 80 + best]) {
      for (; at < line.length - 5 && on < wants; at++) on += hypot(line[at + 1][0] - line[at][0], line[at + 1][1] - line[at][1])
      const [a, b, c] = [line[at], line[at + 4], line[max(0, at - 4)]]
      if (!b) break
      const to = atan2(b[0] - c[0], b[1] - c[1]),
        link = curve([x0, z0], yaw, [a[0], a[1]], to)
      if (!link.every(open) || tightest(link) < 3) continue
      const down = [INTERMEDIATE, EXPERT]
        .filter((n) => n === EXPERT || LEVELS[n].joins.includes(run.colour || run.name))
        .map((n) => ({ level: LEVELS[n], pts: wayDown(run, at, FAR, LEVELS[n].joins, main, 0).pts, on: (k) => wayDown(run, at, FAR + FURTHER, LEVELS[n].joins, main, k).pts }))
        .filter(({ pts }) => pts.length * 1.5 > least)
      if (!down.length) break
      const aim = atan2(a[0] - x0, a[1] - z0)
      // A tree or a mast may stand on a run that the map has a little to the side of where it is.
      const stands = line.slice(at, at + 60).filter(([x, z]) => !clear(x, z, 0.5)).length
      found.push({ run, link, down, cost: best + 25 * (Math.abs(wrap(aim - yaw)) + Math.abs(wrap(to - aim))) + 60 * stands })
      break
    }
  }
  found.sort((a, b) => a.cost - b.cost)
  return found.filter((f, i) => i < 3 && f.cost < found[0].cost + 150)
}
// How tight a line of points is at each of them, as the metres from there to the middle of the bend.
const bends = (pts, r = 4) =>
    pts.map((p, i) => {
      const a = pts[max(0, i - r)],
        b = pts[min(pts.length - 1, i + r)],
        [ux, uz, vx, vz] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]],
        turn = Math.abs(atan2(ux * vz - uz * vx, ux * vx + uz * vz))
      return i && i < pts.length - 1 ? (hypot(ux, uz) + hypot(vx, vz)) / 2 / max(turn, 1e-3) : 1e3
    }),
  tightest = (pts) => min(...bends(pts, 2))
// Such a way as somebody skis it. Nobody goes further to the side than a bend allows, or they would have to go back there. A course cannot be
// read from its very first entry on, so there is one more before it.
function timed(way, level, height, clear) {
  const round = bends(way),
    pts = way.map(([x, z, room], i) => [x, z, min(room, round[i] * 0.6)]),
    { T, count } = course({ pts }, height, level, clear),
    first = [0, 1, 2, 3].map((k) => 2 * T[k] - T[4 + k])
  first[3] = T[3]
  return { T: Float32Array.from([...first, ...T]), count: count + 1, long: (count - 4) * STEP, level, slow: min(1, (SLIDE * STEP) / hypot(T[4] - T[0], T[5] - T[1])) }
}

// `tops` are the places where people get off, as { off, v, from, got, afoot }: the way off, how fast they are when they come to the point `from` metres
// along it, and `got(secs)`, which lists everybody who has come there in the last `secs` seconds as { key, pair, outfit, side, ago }.
// Where they walk out first, `afoot(secs)` says how far along it they are and how much of what they ride is in their hands, as [metres, gear].
// `lines` are the queues that they ski past, as for the crowd. `step` calls `show` with everybody who is on their way, with where they are in `p`,
// as it is for the people of crowd.js.
// `queues` are the lifts that they go to, and `inflow()` answers with what arrivals.js has made of them.
export function departures({ tops, runs, height, clear, lines = [], queues = [], inflow = () => null, sure = () => true }) {
  const open = runs.filter((r) => r.name !== 'shelf'),
    list = tops.map((q) => ({ ...q, x: q.off.pts.at(-1)[0], z: q.off.pts.at(-1)[1], ways: null })),
    on = new Map(),
    mouths = queues.map((q) => ({ ...mouthOf(q, height), line: filled(q.lanes) })),
    [A, B, C] = [0, 1, 2].map(() => [0, 0, 0, 0]),
    [X, Z, P, F] = [0, 1, 2, 3].map(() => [0, 0])
  function* seek(q) {
    const ways = []
    for (const { run, link, down } of yield* waysOneByOne(q.off, open, { height, clear })) {
      const each = []
      for (const { level, pts: straight, on } of down) {
        yield
        let goes = null,
          pts = straight
        for (let k = 0; k < (mouths.length ? 3 : 0) && !goes; k++) goes = toLift(past(on(k), lines), mouths, FAR, { height, clear })
        if (goes) pts = goes.pts
        const room = pts[0][2],
          way = [...link.slice(0, -1).map(([x, z], k) => [x, z, max(0.2, (room * k) / link.length)]), ...pts],
          round = past(way, lines)
        // They begin where the lift lets them go, whatever is there.
        const ends = timed(round[0] === way[0] ? round : way, level, height, clear)
        each.push(goes ? Object.assign(ends, { to: goes.to, trek: about(goes.pts, mouths[goes.to]) }) : ends)
      }
      ways.push(Object.assign(each, { lit: lit(run) }))
    }
    // Where no run begins they stop a little further on, clear of those who come after them.
    if (!ways.length) {
      const [x, z] = q.off.pts.at(-1),
        { yaw } = q.off.spot(q.off.long),
        [dx, dz] = [sin(yaw), Math.cos(yaw)],
        step = SLIDE * STEP
      let far = 3
      while (far < 40 && clear(x + dx * (far + 2), z + dz * (far + 2), 1)) far++
      const count = Math.ceil(far / step) + 5,
        T = Float32Array.from(Array.from({ length: count }, (_, i) => [x + dx * (i - 1) * step, z + dz * (i - 1) * step, 0, clamp(i * 0.4, 0, 2)]).flat())
      ways.push([{ T, count, long: far / SLIDE, level: LEVELS[INTERMEDIATE], slow: 1 }])
    }
    // In the evening they only go down the runs that are lit, if one of the ways is.
    ways.lit = ways.filter((w) => w.lit)
    return ways
  }
  const find = (q) => whole(seek(q))
  // Where somebody is `t` seconds after they got off, and which way it goes there: [x, z, dx, dz].
  function place(o, t, to) {
    const { off, v, from, afoot } = o.top,
      [d, gear] = afoot ? afoot(max(0, t)) : [from + slid(max(0, t), v), 0],
      { p, way } = o
    p.still = 0
    p.gear = gear
    p.d = d
    p.left = 1e9
    if (d <= off.long) {
      const at = besideWay(off, d, o.seat)
      to[0] = at.x
      to[1] = at.z
      to[2] = sin(at.yaw)
      to[3] = Math.cos(at.yaw)
      p.off = p.room = 0
      return
    }
    // They gather speed, and at the end of the way they come to rest.
    const s = (d - off.long) / SLIDE,
      g = s < GATHER ? way.slow * s + ((1 - way.slow) * s * s) / (2 * GATHER) : ((1 + way.slow) / 2) * GATHER + s - GATHER,
      stops = min(STOPS, o.ends * 2), // seconds
      w = g - (o.ends - stops / 2),
      m = w <= 0 ? g : o.ends - stops / 2 + (w < stops ? w - (w * w) / (2 * stops) : stops / 2)
    p.still = smooth(0, stops, w)
    p.left = stops - w // seconds until they stand still
    read(way, m + STEP, 0, X)
    read(way, m + STEP, 1, Z)
    read(way, m + STEP, 2, P)
    read(way, m + STEP, 3, F)
    const l = hypot(X[1], Z[1]) || 1,
      room = F[0],
      turns = clamp(sin(P[0] + o.ph) * min(o.wide, room * 0.5) + o.sway * room * 0.45, -room, room),
      begins = besideWay(off, off.long, o.seat),
      [x, z] = off.pts.at(-1),
      beside = -(begins.x - x) * Math.cos(begins.yaw) + (begins.z - z) * sin(begins.yaw),
      aside = mix(mix(beside, turns, smooth(0, 7, s)), -o.side * o.edge * room, p.still)
    to[0] = X[0] - (Z[1] / l) * aside
    to[1] = Z[0] + (X[1] / l) * aside
    to[2] = X[1] / l
    to[3] = Z[1] / l
    p.off = aside
    p.room = max(room, Math.abs(aside))
  }
  function join(top, n, { pair, outfit, side, ago }, sec) {
    const luck = (k) => chance(pair * 8 + 2 * side, 100 + k, n),
      ways = sec % (DAY + NIGHT) > DAY && top.ways.lit.length ? top.ways.lit : top.ways,
      // Those who sat side by side go the same way.
      each = ways[Math.floor(chance(pair, 99, n) * ways.length)],
      way = each[luck(1) < 0.35 ? each.length - 1 : 0],
      [thin, wide] = way.level.wide
    return {
      ...{ top, way, level: way.level, outfit, seat: side, at: sec - ago, ends: way.long * (way.to === undefined ? mix(way.long > 40 ? 0.7 : 0.4, 1, luck(6)) : 1), stays: 4 + 10 * luck(7) },
      ...{ ph: luck(2) * 2 * PI, sway: luck(3) * 2 - 1, wide: mix(thin, wide, luck(4)), side: luck(5) < 0.5 ? -1 : 1, edge: 0.55 + 0.45 * luck(8) },
      ...{ trail: newTrail(), in: false, over: false, leaves: false, there: 0, aside: 0 },
      p: { across: [0, 0], plough: 0, slip: 0, brake: 0, still: 0, down: 0 },
    }
  }
  return {
    list,
    find,
    // There are more or fewer people all at once, so everybody is looked for again.
    anew: () => on.clear(),
    // Everybody who is in the picture or near it.
    get people() {
      return [...on.values()].filter((o) => o.in)
    },
    // `sees` is what main.js knows about the picture: `seen(x, z)` and `tired(x, z)` as in crowd.js, `anew` and `dt`.
    step(sec, eye, { seen, tired = () => false, anew, dt }, show) {
      if (anew) on.clear()
      let made = false
      list.forEach((q, n) => {
        if (hypot(q.x - eye.x, q.z - eye.z) > NEAR) return
        if (!q.ways) {
          // The trees are only known once the ground around has come.
          if (made || ![-100, 100].every((d) => sure(q.x + d, q.z + d) && sure(q.x + d, q.z - d))) return
          made = true // a part of one in each picture
          q.hunt ??= seek(q)
          const { done, value } = anew ? { done: true, value: whole(q.hunt) } : q.hunt.next()
          if (!done) return
          q.hunt = null
          q.ways = value
          q.most = q.off.long / 2 + max(...q.ways.flat().map((w) => w.long)) + GATHER + STOPS + 15
        }
        for (const c of q.got(q.most)) {
          const key = `${n} ${c.key}`
          if (!on.has(key)) on.set(key, join(q, n, c, sec))
        }
      })
      for (const [key, o] of on) {
        const t = sec - o.at - late(o, sec),
          pace = rate(o, sec),
          { p } = o
        place(o, t, B)
        const { way } = o,
          [x, z, dx, dz] = B,
          { still, off, room, gear } = p,
          d = hypot(x - eye.x, z - eye.z)
        // Whoever comes to a lift asks for a place in its queue in good time, and goes there once they have come to rest.
        if (o.gone) {
          if (sec - o.at > o.top.most) on.delete(key)
          continue
        }
        if (way.to !== undefined && !o.slot && p.left < ASKS && !(sec < o.asks)) {
          o.asks = sec + 1
          o.slot = inflow()?.claim(way.to, max(0, p.left) + LEAST + way.trek, o.outfit)
        }
        if (o.slot && p.left <= 0 && !p.down) {
          if (!o.in) Object.assign(p, { x, z, yaw: atan2(dx, dz) + o.side * 1.25 })
          inflow().sets(Object.assign(o, { there: o.in ? o.there : 0 }), o.slot)
          o.gone = true
          continue
        }
        if (still < 1) o.rest = t
        const over = t - (o.rest ??= t - o.stays) >= o.stays // they have stood there for as long as they meant to
        if (!o.in) {
          if (o.over || over) {
            // They are only forgotten when `got` does not know them any more, or they would come back.
            if (sec - o.at > o.top.most) on.delete(key)
            continue
          }
          if (d > AWAY) continue
          // Nobody appears while somebody looks, unless they are so far away that they are only a few dots, or were on the lift until now.
          const s = anew || t < JUST ? 0 : seen(x, z)
          if (s > 0 && d < SMALL) continue
          o.in = true
          o.there = s || (t < JUST && d > SMALL) ? 0 : 1
        }
        // And nobody disappears.
        const s = over || d > AWAY ? seen(x, z) : 1,
          fades = s < 0 || (over && s > 0 && (o.leaves ||= tired(x, z)))
        o.there = min(1, o.there + (fades ? -dt : dt) / FADE)
        if (!s || (fades && o.there <= 0)) {
          o.in = false
          o.over = over
          o.trail = newTrail()
          continue
        }
        Object.assign(o, { how: gear ? 'haul' : '', carry: gear, push: gear === 1 ? 1 : 0, stride: p.d / 1.6 })
        place(o, t - D, A)
        place(o, t + D, C)
        // Somebody who does not move still faces some way.
        const y1 = atan2(x - A[0] + dx * 0.1, z - A[1] + dz * 0.1),
          turn = wrap(atan2(C[0] - x + dx * 0.1, C[1] - z + dz * 0.1) - y1),
          go = 1 - still
        p.x = x
        p.z = z
        p.off = off
        p.room = room
        p.still = still
        p.across[0] = -dz
        p.across[1] = dx
        p.speed = (hypot(C[0] - A[0], C[1] - A[1]) / (2 * D)) * pace
        p.down = 0
        p.pull = clamp(Math.atan((p.speed * turn * pace) / D / 9.8), -0.9, 0.9) * go
        p.skid = clamp((turn / D) * pace * o.level.swing, -0.5, 0.5) * go
        // They swing their skis across the hill as they stop. Whoever stops at once does so less.
        p.skid += wrap(atan2(dx, dz) + o.side * 1.25 * min(1, o.ends / 3) - y1 - turn / 2) * smooth(0.7, 1, still)
        p.yaw = y1 + turn / 2 + p.skid
        p.crouch = (0.2 + 0.45 * Math.abs(p.pull)) * go + 0.06
        o.now = sec
        o.open = true // a snowball can knock them over
        if (o.hit) lies(o.hit, sec, p)
        show(o)
      }
    },
  }
}
