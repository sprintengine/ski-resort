// Somebody who has lost their way and follows you down. They ski exactly where you have skied, a little behind, so they are never in a
// tree or in a house, and never go over a cliff that you did not go over. All of this is numbers: errands.js draws them.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  round = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const CRUMB = 1.5, // metres from one spot of your way to the next
  MOST = 1000, // spots, which is 1.5 km
  GAP = 7, // metres that they keep behind you
  PACE = 9, // metres a second, for somebody who is not sure
  CALLS = 45, // metres behind you, from where they call
  FAR = 500, // metres behind you, from where they give up after a while
  PATIENCE = 30, // seconds
  STEEP = 1, // the drop for each metre of the way that they will not ski down
  ROUND = 9 // seconds that they look for another way down, when they will not take yours
export const newGuest = (x, z, yaw = 0) => ({
  ...{ x, z, yaw, v: 0, lean: 0, turn: 0 },
  way: [], // the spots that are still ahead of them, as [x, z, metres from the first one]
  s: 0, // how far they have come along it
  state: 'waits', // waits until you have met, follows, stays where it is too steep, or lost
  alone: 0, // seconds that they have been left behind
  called: -99,
  time: 0,
})
// They come along from here, over the snow between you.
export function join(g, x, z) {
  g.state = 'follows'
  g.way = [[g.x, g.z, 0]]
  g.s = 0
  g.alone = 0
  const d = Math.hypot(x - g.x, z - g.z)
  for (let at = CRUMB; at < d; at += CRUMB) drop(g, g.x + ((x - g.x) * at) / d, g.z + ((z - g.z) * at) / d)
}
function drop(g, x, z) {
  const last = g.way.at(-1)
  if (!last) return void g.way.push([x, z, g.s])
  const d = Math.hypot(x - last[0], z - last[1])
  if (d < CRUMB) return
  g.way.push([x, z, last[2] + d])
  if (g.way.length > MOST) g.way.shift()
}
// Where the way is `on` metres ahead of them.
function ahead(g, on) {
  const to = g.s + on
  let a = [g.x, g.z, g.s]
  for (const b of g.way) {
    if (b[2] >= to) {
      const t = (to - a[2]) / Math.max(1e-6, b[2] - a[2])
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    a = b
  }
  return a
}
// Whether anybody would ski straight from one place to the other.
function easy(a, b, height) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4)
  let was = height(a.x, a.z)
  for (let i = 1; i <= n; i++) {
    const y = height(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)
    if (was - y > 4 * STEEP * 0.7) return false
    was = y
  }
  return true
}
// Puts them behind you on your own way, for whoever has made sure that nobody sees it.
export function arrive(g) {
  const { way } = g,
    from = Math.max(0, way.length - 17), // about 25 m
    next = way[from + 1] || way[from]
  Object.assign(g, { x: way[from][0], z: way[from][1], s: way[from][2], v: 4, state: 'follows', alone: 0 })
  g.yaw = Math.atan2(next[0] - g.x, next[1] - g.z)
  g.way = way.slice(from)
}
export const behind = (g) => g.way[Math.max(0, g.way.length - 17)]
// `me` is { x, z, on, ride }: `on` is whether you stand on the snow, and `ride` whether a lift has you. The answer is '' or what has
// happened now: call, steep, round when they have found another way and `arrive` may be called, or lost.
export function step(g, me, dt, height) {
  if (g.state === 'lost' || !dt) return '' // the picture behind the menu is painted again without any time going by
  g.time += dt
  const far = Math.hypot(me.x - g.x, me.z - g.z)
  if (g.state === 'waits') return still(g, dt)
  if (me.ride || far > FAR) {
    if ((g.alone += dt) > PATIENCE) {
      g.state = 'lost'
      return 'lost'
    }
  } else if (g.state === 'follows') g.alone = 0
  if (g.state === 'stays') {
    still(g, dt)
    if (me.on) drop(g, me.x, me.z)
    if (g.way.length > 40) g.way.shift()
    if (far < 40 && me.on && easy(g, me, height)) {
      join(g, me.x, me.z)
      return ''
    }
    return (g.looked += dt) > ROUND && me.on && far < FAR && g.way.length > 24 ? 'round' : ''
  }
  if (me.on) drop(g, me.x, me.z)
  const long = Math.max(0, (g.way.at(-1)?.[2] ?? g.s) - g.s),
    here = height(g.x, g.z),
    [x3, z3] = ahead(g, 3),
    [x6, z6] = ahead(g, Math.min(6, long)),
    fall = long > 1 ? (here - height(x6, z6)) / Math.min(6, long) : 0
  if (long > 4 && fall > STEEP) {
    Object.assign(g, { state: 'stays', way: [], looked: 0 })
    return 'steep'
  }
  const most = PACE * (1 - 0.45 * smooth(0.25, 0.65, fall)),
    want = clamp((long - GAP) * 0.9, 0, most)
  g.v += clamp(want - g.v, -5 * dt, 2.2 * dt)
  g.s = Math.min(g.s + g.v * dt, g.s + long)
  while (g.way.length > 1 && g.way[1][2] <= g.s) g.way.shift()
  // They cut the corners of your way a little, as anybody does who follows.
  const [x, z] = ahead(g, 0),
    was = g.yaw
  g.x = x
  g.z = z
  if (g.v > 0.3) g.yaw += round(Math.atan2(x3 - x, z3 - z) - g.yaw) * (1 - Math.exp(-5 * dt))
  g.turn += ((round(g.yaw - was) / dt) - g.turn) * (1 - Math.exp(-6 * dt))
  g.lean += (clamp(Math.atan((g.v * g.turn) / 9.81), -0.5, 0.5) - g.lean) * (1 - Math.exp(-6 * dt))
  if (long > CALLS && g.time - g.called > 15) {
    g.called = g.time
    return 'call'
  }
  return ''
}
function still(g, dt) {
  g.v = Math.max(0, g.v - 5 * dt)
  g.lean *= Math.exp(-5 * dt)
  return ''
}
// For jobs.js: lost, far when they are not with you yet, or near.
export const gapOf = (g, me) => (g.state === 'lost' ? 'lost' : Math.hypot(me.x - g.x, me.z - g.z) > 45 ? 'far' : 'near')
