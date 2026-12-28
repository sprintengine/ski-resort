// How the helicopter flies: where it sets down beside a skier, from which side it comes, and where it is at every moment until it has gone
// again. Nothing here touches the page or draws anything, see heli.js for that.
//
// Whoever it brings flies in from behind the place, already looking the way that they are going to ski, so that neither it nor the view has to
// turn round. Somebody who has called it sees it come from in front of them. It lands with a door towards the skier. Its place is the middle of
// its skids, and like a skier with a yaw of 0 it looks along positive z.
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math
export const BESIDE = 4.6, // metres from the middle of it to whoever has got off
  ROOM = 6.6, // metres round it without a tree or a wall
  DOOR = { out: 1.12, up: 0.42, on: 0.35 } // where somebody sits in it: to the side, above the skids and towards the nose
const CLEAR = 26, // metres that it keeps above the ground until it comes down to land
  HOVER = 4, // and from where it comes straight down
  STEPS = 60
// How long each part takes, in seconds, and from how far away it comes. Whoever has called it does not want to wait as long.
const LAND = { far: 520, fly: 10, down: 2.4, hop: 1.1 },
  CALL = { far: 300, fly: 6, down: 2, hop: 1.1 },
  RISE = 2.6, // until the picture goes dark, once somebody has got in
  AWAY = 11, // and until it has gone, once somebody has got out
  FAST = 46, // metres a second that it flies at the most, with somebody else at the controls
  SLOW = 14, // and backwards
  CLIMB = 15, // up and down
  ROUND = 0.75, // and how fast it turns, in radians
  HIGH = 700, // metres above the ground that it can climb to
  WOOD = 17 // how far it stays above trees and houses
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  mix = (a, b, t) => a + (b - a) * t,
  turn = (from, to, t) => from + atan2(sin(to - from), cos(to - from)) * t
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
// Which way something looks that goes by (x, z).
const heading = (x, z) => atan2(x, z)

// Where it can stand for somebody at `spot`, on the more level side of them, or null if there is no room on either. `clear(x, z, r)` says whether
// there is nothing in the way.
export function pad({ height, clear }, { x, z, yaw = 0 }) {
  const [s, c] = [sin(yaw), cos(yaw)]
  let best = null
  for (const side of [1, -1]) {
    // `side` is the one of its own doors that looks at them, so it stands on the other side of them.
    const p = { x: x - side * BESIDE * c, z: z + side * BESIDE * s }
    if (clear && !clear(p.x, p.z, ROOM)) continue
    const feet = [-1.1, 1.1].flatMap((u) => [-1.7, 1.7].map((v) => height(p.x + u * c + v * s, p.z - u * s + v * c))),
      lean = max(...feet) - min(...feet) + abs(height(p.x, p.z) - height(x, z))
    if (!best || lean < best.lean) best = { ...p, y: max(...feet) + 0.04, yaw, side, lean }
  }
  return best
}
// The whole flight to somebody at `spot`. With `call` it takes them away, and otherwise it brings them.
export function flight(world, spot, { call = false } = {}) {
  const at = pad(world, spot) || (!call && pad({ height: world.height }, spot))
  if (!at) return null
  const time = call ? CALL : LAND,
    { far, fly, down } = time,
    yaw = spot.yaw || 0
  // It comes from where the ground is lowest, but never far from straight behind the skier, or in front of them when they have called it.
  const best = call ? yaw : yaw + PI
  let from = best,
    least = Infinity
  for (let k = 0; k < 9; k++) {
    const aside = ((k % 2 ? 1 : -1) * ((k + 1) >> 1) * PI) / 24,
      a = best + aside
    let cost = 60 * abs(aside)
    for (let d = 40; d <= far; d += 40) cost += max(0, world.height(at.x + d * sin(a), at.z + d * cos(a)) + CLEAR - at.y - (d / far) * 60)
    if (cost < least) [least, from] = [cost, a]
  }
  const [s, c] = [sin(from), cos(from)],
    bend = (call ? 0.2 : 0.04) * far * at.side
  // Over the ground, on a bend. `u` goes from 0 to 1.
  const over = (u) => {
    const left = (1 - u) ** 1.7,
      off = bend * sin(PI * left) * left
    return [at.x + far * left * s + off * c, at.z + far * left * c - off * s, left]
  }
  // How high it has to be for that. It looks ahead, so that it does not follow every bump.
  const low = Array.from({ length: STEPS + 1 }, (_, i) => {
      const [x, z, left] = over(i / STEPS)
      return max(at.y + HOVER + 55 * left, world.height(x, z) + CLEAR * smooth(0, 0.16, left) + HOVER)
    }),
    high = low.map((_, i) => max(...low.slice(max(0, i - 4), i + 5))),
    even = high.map((_, i) => {
      const near = high.slice(max(0, i - 4), i + 5)
      return near.reduce((a, b) => a + b) / near.length
    }),
    level = (u) => {
      const k = min(STEPS - 1e-6, u * STEPS),
        i = k | 0
      return mix(mix(even[i], even[i + 1], k - i), at.y + HOVER, smooth(0.8, 1, u))
    }
  const there = fly + down,
    out = there + time.hop,
    end = call ? out + RISE : out
  const leave = leaving(world, at, call)
  return {
    ...{ call, pad: at, from, spot, there, out, end, gone: call ? end + 2 : out + AWAY },
    // Where it is `t` seconds after it was first seen: { x, y, z, yaw, pitch, bank }. The nose goes down for a positive `pitch`.
    at(t) {
      if (t >= out + 0.3) return leave(t - out - 0.3)
      if (t >= fly) return { x: at.x, z: at.z, yaw: at.yaw, y: mix(at.y + HOVER, at.y, smooth(fly, there, t)), pitch: 0, bank: 0 }
      const u = t / fly,
        [x, z] = over(u),
        [a, b] = [over(max(0, u - 0.01)), over(min(1, u + 0.01))],
        way = heading(b[0] - a[0], b[1] - a[1])
      return {
        ...{ x, z, y: level(u), yaw: turn(way, at.yaw, smooth(0.66, 0.98, u)) },
        ...{ pitch: mix(0.12, -0.2, smooth(0.15, 0.6, u)) * smooth(1, 0.86, u), bank: (call ? 0.22 : 0.06) * at.side * smooth(0, 0.3, u) * smooth(0.95, 0.6, u) },
      }
    },
    // How much of somebody has got out, from 0 in the door to 1 on the snow.
    stepped: (t) => (call ? 1 - smooth(there, out, t) : smooth(there, out, t)),
  }
}
// Away again, forwards and to the side that the skier is not on, or straight up with whoever has got `in`. `t` is how long ago it left the ground.
const leaving = (world, at, on) => (t) => {
  if (on) return { x: at.x, z: at.z, y: at.y + 9 * smooth(0, 3, t), yaw: at.yaw, pitch: 0, bank: 0 }
  const d = 1.6 * max(0, t - 1.2) ** 2.4,
    a = at.yaw - 0.45 * at.side,
    x = at.x + d * sin(a),
    z = at.z + d * cos(a)
  return {
    ...{ x, z, yaw: turn(at.yaw, a, smooth(0.6, 3.4, t)) },
    y: max(at.y + 7 * smooth(0, 2.4, t) + 0.06 * d, d > 6 ? world.height(x, z) + min(CLEAR, 4 + d * 0.2) : -1e9),
    ...{ pitch: 0.3 * smooth(1, 2.6, t), bank: -0.2 * at.side * smooth(1, 2, t) * smooth(4.2, 2.6, t) },
  }
}
// The last of a flight that somebody else has flown: down from where it is, `from`, to beside the skier's `spot`. It keeps the way that it looks.
export function settling(world, from, spot) {
  const place = { x: spot.x, z: spot.z, yaw: from.yaw },
    at = pad(world, place) || pad({ height: world.height }, place),
    far = hypot(at.x - from.x, at.z - from.z),
    there = max(1.6, min(9, max((from.y - at.y) / 11, far / 14))),
    out = there + LAND.hop,
    leave = leaving(world, at)
  return {
    ...{ call: false, pad: at, spot: { ...spot, yaw: from.yaw }, there, out, end: out, gone: out + AWAY, near: there },
    at(t) {
      if (t >= out + 0.3) return leave(t - out - 0.3)
      const u = min(1, t / there),
        k = smooth(0, 0.75, u),
        x = mix(from.x, at.x, k),
        z = mix(from.z, at.z, k),
        calm = 1 - smooth(0, 0.4, u)
      return {
        ...{ x, z, yaw: from.yaw, pitch: (from.pitch || 0) * calm, bank: (from.bank || 0) * calm },
        y: u === 1 ? at.y : max(mix(from.y, at.y, smooth(0, 1, u)), min(from.y, world.height(x, z) + HOVER * (1 - smooth(0.75, 1, u)))),
      }
    },
    stepped: (t) => smooth(there, out, t),
  }
}
// The helicopter in somebody's hands. `begin` is { x, y, z, yaw }, and `step(dt, wish)` moves it by what they ask for: `ahead`, `turn` to the
// left and `up`, all from -1 to 1. It never flies into the ground, and stays inside `play(x, z)`, which gives the nearest place that is on the map.
export function pilot(world, begin) {
  const s = { ...begin, pitch: begin.pitch || 0, bank: 0 },
    play = world.play || ((x, z) => [max(-900, min(900, x)), max(-900, min(900, z))])
  let speed = 0,
    spin = 0,
    rise = 0
  return {
    now: s,
    get speed() {
      return hypot(speed, rise)
    },
    // How far it is above the snow.
    above: () => s.y - world.height(s.x, s.z),
    step(dt, { ahead = 0, turn: round = 0, up = 0 }) {
      const want = ahead * (ahead > 0 ? FAST : SLOW)
      speed += (want - speed) * ease(ahead ? 0.8 : 1.3, dt)
      spin += (round * ROUND - spin) * ease(3.5, dt)
      s.yaw += spin * dt
      const [x, z] = play(s.x + speed * sin(s.yaw) * dt, s.z + speed * cos(s.yaw) * dt),
        went = hypot(x - s.x, z - s.z)
      // At the edge of the map it stands still, and does not only seem to.
      if (went < abs(speed) * dt * 0.3) speed *= 1 - ease(5, dt)
      s.x = x
      s.z = z
      // The ground under it and what is coming. The faster it is, the sooner it begins to climb.
      const ground = world.height(x, z),
        way = Math.sign(speed)
      let floor = ground + (world.clear?.(x, z, ROOM) ?? true ? 0.05 : WOOD),
        climb = up * CLIMB
      for (const t of [0.6, 1.3, 2.2, 3.2]) {
        const d = abs(speed) * t,
          over = world.height(x + way * d * sin(s.yaw), z + way * d * cos(s.yaw)) + min(8, d * 0.25) - s.y
        if (d > 4) climb = max(climb, over / t)
      }
      if (s.y < floor + 6 && climb < 0) climb = max(climb, -1.2 - 1.6 * max(0, s.y - floor)) // gently for the last bit
      if (s.y > ground + HIGH) climb = min(climb, 0)
      rise += (climb - rise) * ease(climb > rise ? 4 : 2.6, dt)
      s.y += rise * dt
      if (s.y < floor) {
        s.y += (floor - s.y) * (floor - s.y > 3 ? ease(4, dt) : 1)
        s.y = max(s.y, ground + 0.05)
        rise = max(0, rise)
      }
      s.pitch += (0.3 * (want - speed) / FAST + 0.16 * (speed / FAST) - s.pitch) * ease(3, dt)
      s.bank += (-0.42 * (spin / ROUND) * min(1, 0.25 + abs(speed) / FAST) - s.bank) * ease(3, dt)
      return s
    },
  }
}
// Whether somebody who stands at `p` would want to be fetched: they are well below where they were set down, or a long way from it.
export const wants = (p, top) => top.y - p.y > 120 || hypot(p.x - top.x, p.z - top.z) > 700
