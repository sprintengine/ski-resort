// The crowd of a race from the top to the bottom: the way that it goes, and where each of the racers is at every moment. All of it follows
// from one number, the seed, so that everybody who races together sees the same racers in the same places and nothing has to be sent. That
// only works while every machine comes to exactly the same result. What decides a race may therefore add, multiply, divide and take roots, and
// never use a sine or a power, which browsers work out a little differently. Nothing here draws, so it can be tested by itself.
import { chance, fallen, past } from './crowd.js'
import { hypot } from './sums.js'

const D = 2, // metres between two points of the way
  DT = 1 / 20, // seconds in one step, of which
  KEPT = 4, // so many go by from one entry to the next
  EVERY = DT * KEPT,
  LONGEST = 20 * 60, // seconds that a race can last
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

/* ---------- the race ---------- */
// `who` are the racers, see rivals.js, in the order in which they stand at the start. Each has
//   pace    how fast they dare to go at most, in metres a second     push    how fast they get where it is flat
//   grip    how hard they hold a bend, in metres a second, each second     wind    what the air holds back
//   falls   how often they fall by themselves in ten kilometres      shove   from 0 to 1: 1 goes through people, and 0 round them
//   swing   how wide their turns are, in metres                       wakes   seconds until they have noticed that it has begun
export function field(lane, who, seed) {
  const n = who.length,
    most = Math.ceil(LONGEST / EVERY),
    S = new Float32Array(n * most),
    W = new Float32Array(n * most)
  let state = Math.floor(seed) >>> 0 || 1,
    step = 0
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
      day = 0.94 + 0.12 * (roll() + roll()) * 0.5,
      limit = new Float32Array(lane.n)
    for (let k = 0; k < lane.n; k++) limit[k] = Math.min(o.pace * day, Math.sqrt((o.grip * day) / Math.max(lane.bend[k], 1e-4)))
    // They brake before a bend, and not in it.
    for (let k = lane.n - 2; k >= 0; k--) limit[k] = Math.min(limit[k], Math.sqrt(limit[k + 1] * limit[k + 1] + 2 * 3.2 * D))
    return { ...{ i, o, limit, s, w, v: 0, vw: 0, home: w, turns: 0, down: 0, rises: 0, wakes: o.wakes * (0.6 + 0.8 * roll()), stop: 0, falls: [], done: null } }
  })
  const order = all.slice()
  let home = 0 // how many are behind the finish
  function tumble(a, t) {
    a.down = 3.4 + 2.4 * roll()
    a.falls.push([t, a.down])
  }
  function next() {
    const t = step * DT
    if (step % KEPT === 0) {
      const at = (step / KEPT) * n
      for (const a of all) {
        S[at + a.i] = a.s
        W[at + a.i] = a.w
      }
    }
    // The first one comes first. They hardly change places from one step to the next.
    for (let i = 1; i < n; i++) {
      const a = order[i]
      let j = i
      for (; j && order[j - 1].s < a.s; j--) order[j] = order[j - 1]
      order[j] = a
    }
    for (let k = 0; k < n; k++) {
      const a = order[k],
        { o } = a,
        i = Math.min(lane.n - 1, (a.s / D) | 0),
        room = lane.room[i]
      if (t < a.wakes) continue
      if (a.down > 0) {
        a.down -= DT
        a.v = Math.max(0, a.v - 9 * DT)
        a.s += a.v * DT
        continue
      }
      // The snow, the air and the slope, and on flat ground their own legs.
      const g = lane.fall[i],
        push = a.v < o.push ? 4.2 * (1 - (a.v * a.v) / (o.push * o.push)) : 0
      let pull = (G * g) / Math.sqrt(1 + g * g) - 0.34 - o.wind * a.v * a.v + push
      let limit = a.limit[i]
      if (a.done !== null) limit = Math.min(limit, Math.sqrt(Math.max(0, 2 * 3 * (a.stop - a.s))))
      // Somebody slower is in front: round them where there is room, and behind them where there is none.
      let to = a.done !== null ? a.home : clamp(a.home, -room, room)
      for (let j = k - 1; j >= 0; j--) {
        const b = order[j],
          far = b.s - a.s
        if (far > 4 + Math.max(0, a.v - b.v) * 2.2) {
          if (far > 45) break
          continue
        }
        const side = b.w - a.w,
          apart = side < 0 ? -side : side
        if (apart > 1.7) continue
        const [left, right] = [b.w + 2, b.w - 2],
          fits = [left < room, right > -room],
          goes = a.w >= b.w ? (fits[0] ? left : fits[1] ? right : null) : fits[1] ? right : fits[0] ? left : null
        if (goes !== null) to = goes
        if ((goes === null || far < 2.2) && o.shove < 0.8) limit = Math.min(limit, b.v + Math.max(0, far - 1.2) * 1.2)
        break
      }
      if (a.v > limit) pull = Math.min(pull, -Math.min(8, (a.v - limit) * 4))
      a.v = Math.max(0, a.v + pull * DT)
      a.s += a.v * DT
      const fastest = Math.min(3.4, 0.5 + 0.2 * a.v),
        want = clamp((to - a.w) * 1.1, -fastest, fastest)
      a.vw += (want - a.vw) * 3 * DT
      a.w = clamp(a.w + a.vw * DT, -room, room)
      // Every now and then they like another part of the run better.
      if ((a.turns -= a.v * DT) < 0 && a.done === null) {
        a.turns = 60 + 160 * roll()
        a.home = (roll() * 2 - 1) * 0.8 * room
      }
      if (a.done === null && a.s >= lane.finish) {
        a.done = t + DT - (a.s - lane.finish) / Math.max(1, a.v)
        // They stop one behind the other, on both sides of the run, so that nobody stands in the way.
        a.stop = Math.min(lane.long - 2, lane.finish + 14 + (Math.floor(home / 2) % 10) * 2.6 + 2 * roll())
        a.home = (home++ % 2 ? 1 : -1) * Math.max(1, lane.room[Math.min(lane.n - 1, (a.stop / D) | 0)] - 0.4 - 1.5 * roll())
      }
      if (a.done === null && a.v > 6 && a.s > lane.start + 80 && roll() < (o.falls * a.v * DT) / 10000) tumble(a, t)
    }
    // Two who touch push each other apart, and when they are fast it can take one of them off their feet.
    for (let k = 1; k < n; k++)
      for (let j = k - 1; j >= 0; j--) {
        const [a, b] = [order[k], order[j]],
          far = b.s - a.s
        if (far > 1.5) break
        const side = a.w - b.w,
          apart = side < 0 ? -side : side
        if (apart > 0.95 || a.down > 0 || b.down > 0) continue
        const way = side < 0 ? -1 : 1,
          part = (a.o.shove + 0.3) / (a.o.shove + b.o.shove + 0.6), // how much of it the other one feels
          much = (0.95 - apart) * 6 * DT
        a.vw += way * (1 - part) * much * 6
        b.vw -= way * part * much * 6
        a.w += way * (1 - part) * much
        b.w -= way * part * much
        if (a.done === null && b.done === null && a.v > 8 && t > 8 && roll() < 0.1 * DT * (1 + 3 * (a.o.shove + b.o.shove))) tumble(roll() < part ? b : a, t)
      }
    step++
  }
  const hits = who.map(() => []),
    read = (list, i, t) => {
      // Curves without corners, or everybody would jerk five times a second.
      const f = clamp(t / EVERY, 1, most - 3),
        k = f | 0,
        u = f - k,
        e = 1 - u,
        at = (j) => list[(k + j) * n + i]
      return (e * e * e * at(-1) + (3 * u * u * u - 6 * u * u + 4) * at(0) + (3 * e * e * e - 6 * e * e + 4) * at(1) + u * u * u * at(2)) / 6
    }
  // Whoever is knocked over by a player loses the time for good: from then on they are that much behind what was worked out.
  const RISING = 3, // seconds until they are as fast again
    late = (i, t) => {
      let sum = 0
      for (const h of hits[i]) {
        const s = t - h.at
        if (s <= 0) continue
        const up = s - h.down
        sum += up <= 0 ? s : h.down + (up < RISING ? up - (up * up) / (2 * RISING) : RISING / 2)
      }
      return sum
    }
  const api = {
    lane,
    who,
    late,
    // Works out what happens up to a moment, for at most `ms` milliseconds. The answer is whether it is done.
    ready(t, ms = Infinity) {
      const end = Math.min(most * KEPT, Math.ceil(Math.max(0, t) / DT) + 4 * KEPT),
        from = ms < Infinity ? performance.now() : 0
      while (step < end) {
        next()
        if (ms < Infinity && step % 16 === 0 && performance.now() - from > ms) return step >= end
      }
      return true
    },
    // Whether it has been worked out where they are by then.
    knows: (t) => t < step * DT - EVERY * 2,
    // How far down somebody is after `t` seconds.
    gone: (i, t) => read(S, i, Math.max(0, t - late(i, t))),
    // When they came to the finish, or null while they are on their way.
    done(i, t) {
      const { done } = all[i]
      if (done === null) return null
      const at = done + late(i, Infinity > t ? t : 1e9)
      return at <= t ? at : null
    },
    // Whether somebody could be knocked over now, and does it with a push of `dx` and `dz` metres a second.
    // `sure` is for what somebody else has seen, which the server has let through: it counts instead of what this game thought.
    knock(i, t, dx, dz, sure = false) {
      if (sure && hits[i].length && Math.abs(hits[i].at(-1).at - t) < 5) hits[i].pop()
      const last = hits[i].at(-1)
      if (t < 0 || (last && t < last.at + last.down + 4) || api.at(i, t, {}).down) return false
      const p = api.at(i, t, {}),
        go = hypot(p.vx + dx, p.vz + dz) || 1,
        far = Math.min(9, go * 0.55)
      hits[i].push({ at: t, down: 4 + 2 * chance(i, hits[i].length), x: ((p.vx + dx) / go) * far, z: ((p.vz + dz) / go) * far })
      return true
    },
    // Where somebody is, in the shape that the crowd has, see `place` in crowd.js.
    at(i, t, p) {
      const o = who[i],
        behind = late(i, t),
        u = Math.max(0, t - behind),
        [A, B, C] = spots,
        // Their turns are only to be seen, and have nothing to do with who wins.
        put = (u, to) => {
          const s = read(S, i, u),
            v = (read(S, i, u + 0.1) - read(S, i, u - 0.1)) / 0.2,
            i2 = Math.min(lane.n - 1, (s / D) | 0),
            open = smooth(3, 9, v) * smooth(lane.start, lane.start + 60, s) * (1 - smooth(lane.finish - 20, lane.finish + 5, s)),
            long = 24 + v * 1.7,
            w = read(W, i, u) + Math.sin((s / long) * Math.PI * 2 + i * 1.7) * Math.min(o.swing, lane.room[i2] * 0.35) * open,
            room = Math.min(lane.room[i2], lane.room[Math.min(lane.n - 1, i2 + 1)])
          spot(lane, s, clamp(w, -room, room), to)
          to.w = clamp(w, -room, room)
          to.s = s
          return to
        }
      put(Math.max(0, u - 0.15), A)
      put(u, B)
      put(u + 0.15, C)
      const last = hits[i].findLast((h) => t >= h.at),
        since = last ? t - last.at - last.down : 1e9,
        rate = since < 0 ? 0 : Math.min(1, since / RISING),
        [vx, vz] = [((C.x - A.x) / 0.3) * rate, ((C.z - A.z) / 0.3) * rate],
        speed = hypot(vx, vz),
        still = 1 - smooth(0.3, 1.6, hypot(C.x - A.x, C.z - A.z) / 0.3),
        y1 = Math.atan2(B.x - A.x + B.ux * 0.02, B.z - A.z + B.uz * 0.02),
        y2 = Math.atan2(C.x - B.x + B.ux * 0.02, C.z - B.z + B.uz * 0.02),
        turn = Math.atan2(Math.sin(y2 - y1), Math.cos(y2 - y1)) / 0.15,
        ended = B.s > lane.finish + 5,
        fall = all[i].falls.findLast(([at]) => u >= at)
      Object.assign(p, { x: B.x, z: B.z, s: B.s, vx, vz, speed, still, off: -B.w, room: B.room, lap: 0, phi: 0, slip: 0, brake: 0, plough: 0 })
      p.across ??= [0, 0]
      p.across[0] = -B.uz
      p.across[1] = B.ux
      p.down = fall ? fallen(u - fall[0], fall[1]) : 0
      if (last) {
        if (since < 0) p.down = fallen(t - last.at, last.down)
        // They slide to where they were thrown, and find their line again as they go on.
        const k = (since < 0 ? 1 - (1 - Math.min(1, (t - last.at) / 0.9)) ** 2 : 1) * (1 - smooth(0, 6, since))
        p.x += last.x * k
        p.z += last.z * k
      }
      const go = 1 - still
      p.pull = clamp(Math.atan((speed * turn) / G) * 1.25, -0.95, 0.95) * go
      // Behind the finish they come to a stop across the hill.
      p.skid = clamp(turn * 0.12, -0.4, 0.4) * go + (ended ? smooth(0.25, 1, still) * (i % 2 ? 1.2 : -1.2) : 0)
      p.yaw = y1 + turn * 0.075 + p.skid
      const pushes = t > 0 && !ended && !p.down ? (1 - smooth(o.push * 0.75, o.push * 1.05, speed)) * smooth(0, 0.6, t) : 0
      p.push = pushes
      p.stride = B.s * 0.16 + i * 0.37
      // Whoever is fast is low, and tucks where it goes straight on.
      p.crouch = (0.22 + 0.4 * Math.abs(p.pull) + 0.5 * smooth(13, 22, speed) * (1 - Math.min(1, Math.abs(turn) * 2))) * go + 0.06
      return p
    },
    // What place somebody has who is `s` metres down at `t`, or who came to the finish at `mine`. `others` are the players, as { s, done }.
    place(t, s, mine = null, others = []) {
      let ahead = 0
      for (let i = 0; i < n; i++) {
        const done = api.done(i, mine ?? t)
        if (mine !== null ? done !== null && done < mine : done !== null || api.gone(i, t) > s) ahead++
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
  }
  const spots = [{}, {}, {}]
  api.ready(0)
  return api
}
