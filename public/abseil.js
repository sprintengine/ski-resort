// Going down on a rope, where the rock is too steep to walk. They tie it to a stake where they stand, turn to the wall, and lean back.
// They can walk down it, swing to the side, climb up again, or kick off and fly down a few metres at once.
// Nobody falls while they are on it. Where the ground is gentle enough to stand on, they let go of it. Nothing here draws or makes a sound.
import { footing, settle } from './foot.js'
import { stony } from './ski.js'
import { GEAR } from './ways.js'
const { abs, atan2, cos, exp, hypot, max, min, sin, sqrt, PI } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const ease = (rate, dt) => 1 - exp(-rate * dt)
const wrap = (a) => atan2(sin(a), cos(a))

export const LONG = 60, // metres of rope. Then they tie another one
  HIGH = 6 // metres that a wall has to be for it to be worth it
const REACH = 9, // how far in front of them the wall may begin
  CLOSE = 4, // and for whoever has their skis on, who may only be on their way past it
  STEEP = 1.35, // metres down for each metre along, where walking gets slow
  SHEER = 1.75, // and where nobody walks any more, see STEEPEST in foot.js
  GENTLE = 1.1, // where they can let go of the rope
  TIES = 0.9, // seconds until the rope holds them
  AGAIN = 1.6, // and until the next one does
  DOWN = 2.2, // metres a second on foot down the wall
  UP = 0.9,
  ASIDE = 1.5,
  FLIES = 6.5, // and off it
  KICK = 3.4, // how fast they leave the wall
  PULL = 7, // and how hard the rope brings them back
  MOST = 8, // metres a second, however the ground jumps
  LOST = 2.5, // seconds without getting any lower, after which they are in a hollow and let go of the rope
  SWINGS = 0.75 // how far to the side of the stake they may be, in radians

// How much the ground goes down for each metre along `yaw`.
const falls = ({ height }, x, z, yaw, d = 1) => (height(x, z) - height(x + d * sin(yaw), z + d * cos(yaw))) / d
const downhill = ({ height }, x, z, d = 1) => {
  const a = (height(x - d, z) - height(x + d, z)) / (2 * d),
    b = (height(x, z - d) - height(x, z + d)) / (2 * d)
  return { yaw: atan2(a, b), steep: hypot(a, b) }
}
// The wall that begins right in front of a place along `yaw`: how far down it goes, and whether anybody could walk there. Or nothing.
function wallAt(world, x, z, yaw) {
  const at = (d) => [x + d * sin(yaw), z + d * cos(yaw)],
    drop = (d, far = 1) => falls(world, ...at(d), yaw, far)
  let from = 0
  while (drop(from) < STEEP) {
    if (drop(from) < -0.6 || (from += 0.5) > REACH) return null
  }
  let to = from,
    most = 0
  while (to < from + LONG && drop(to, 2) > GENTLE) most = max(most, drop(to++, 2))
  const high = world.height(...at(from)) - world.height(...at(to)),
    middle = at((from + to) / 2)
  // Not down into a crevasse, nor over the side of a jump or a bank beside a run.
  if (high < HIGH || world.brink?.(...at(from)) || world.brink?.(...middle) || world.piste(...middle) > 0.5) return null
  if (most < SHEER && !stony(world, ...middle)) return null
  return { yaw, from, high, sheer: most > SHEER }
}
// The wall that somebody can go down from where they stand. The way that they face comes first, and then the way down the hill.
export function overEdge(me, world) {
  const { x, z } = me.p,
    { yaw, steep } = downhill(world, x, z, 2),
    ways = me.afoot ? [me.yaw] : []
  if (steep > 0.05) ways.push(yaw, yaw - 0.6, yaw + 0.6)
  if (!me.afoot) ways.push(me.yaw, me.yaw - PI / 2, me.yaw + PI / 2)
  for (const w of ways) {
    const wall = wallAt(world, x, z, w)
    // On their skis they can still take them off and walk, unless nobody could walk there.
    if (wall && (me.afoot || (wall.sheer && wall.from <= CLOSE))) return wall
  }
  return null
}

export const onRope = (me) => !!me.rope
// Ties the rope where they stand. Whoever still has their skis on takes them off first.
export function tie(me, { yaw }) {
  const { x, y, z } = me.p
  me.afoot = true
  me.rope = {
    ...{ x, z, y, yaw }, // the stake, and the way down from it
    ...{ top: y, way: yaw }, // where they began, and the way down from where they are
    ...{ on: 0, wait: 0, speed: 0, aside: 0 }, // how far they have leant back, how long they have to wait, and how fast they go
    ...{ off: 0, out: 0, kicks: 0 }, // how far they are off the wall, and how fast that grows
    ...{ over: false, rise: 0 }, // whether they are over the edge, and how steep it is in front of them
    ...{ low: y, since: 0 }, // the lowest that they have been, and for how many seconds they have not got any lower
  }
}
// Whether they can stand here, and for the next few metres down.
function level(world, x, z, yaw, ahead = [0, 1.5, 3]) {
  const holds = (a, b) => {
    const { steep } = downhill(world, a, b)
    return steep < GENTLE || (!!world.bare && steep < 1.5 && !stony(world, a, b))
  }
  return ahead.every((d) => holds(x + d * sin(yaw), z + d * cos(yaw)))
}

// Whether there is any way on from here for somebody without a rope.
const leads = (world, { x, z }) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => footing(world, x, z, (k * PI) / 4))

// One step of the time. `down` goes from -1, up, to 1, `side` from -1 to 1, which is to the left of whoever looks down, and `kick` says whether they
// want to be off the wall. `emit` hears 'kick', 'touch', 'foot', 'tied' and at last 'down', with how many metres it was.
export function descend(me, { down = 0, side = 0, kick = false }, world, dt, emit = () => {}) {
  const { p, v, rope: r } = me
  settle(me, world, dt)
  me.sink *= 1 - r.on
  const from = { x: p.x, y: p.y, z: p.z },
    // Down the wall, and on over a ledge the way that they came.
    hill = downhill(world, p.x, p.z),
    much = min(1.5, hill.steep),
    [a, b] = [sin(hill.yaw) * much + 0.4 * sin(r.yaw), cos(hill.yaw) * much + 0.4 * cos(r.yaw)]
  r.way = wrap(r.way + wrap(atan2(a, b) - r.way) * ease(4, dt))
  const turns = wrap(r.way + PI - me.yaw)
  if (me.foot === 1) {
    r.on = min(1, r.on + dt / TIES)
    me.yaw = wrap(me.yaw + turns * ease(5, dt))
  }
  // How steep the wall is that they have in front of them. It is smoothed, or their legs would jump from one square of the ground to the next.
  r.rise += (clamp(falls(world, p.x + 0.5 * sin(r.way + PI), p.z + 0.5 * cos(r.way + PI), r.way), -0.5, 4) - r.rise) * ease(7, dt)
  r.wait = max(0, r.wait - dt)
  me.foot = min(1, me.foot + dt / GEAR)

  const free = r.on === 1 && !r.wait,
    away = hypot(p.x - r.x, p.y - r.y, p.z - r.z)
  if (free && down > 0 && away > LONG - 1 && !r.off) {
    Object.assign(r, { x: p.x, y: p.y, z: p.z, yaw: r.way, wait: AGAIN, speed: 0, aside: 0 })
    emit('tied')
  }
  const goes = free && !r.wait,
    up = down < 0
  // Back to the stake that they climb to, and not past it.
  const course = up && away > 1.5 ? atan2(p.x - r.x, p.z - r.z) : r.way,
    slope = falls(world, p.x, p.z, course, up ? -0.6 : 0.6)
  if (goes && kick && !r.off && slope > 0.9) {
    r.out = KICK
    r.off = 1e-4
    r.kicks++
    emit('kick')
  }
  const flies = r.off > 0,
    want = !goes ? 0 : flies ? FLIES : up ? (away > 0.6 ? down * UP : 0) : down * DOWN
  r.speed += (want - r.speed) * ease(flies ? 4 : 9, dt)
  // As far to the side as the rope lets them.
  const angle = away > 3 ? wrap(atan2(p.x - r.x, p.z - r.z) - r.yaw) : 0,
    swings = goes && !(abs(angle) > SWINGS && angle * side > 0) ? side * ASIDE * (flies ? 1.8 : 1) : 0
  r.aside += (swings - r.aside) * ease(5, dt)
  // It is measured along the wall, so on a steep one they hardly get anywhere on the map.
  const on = (r.speed * dt) / sqrt(1 + slope * slope),
    left = course + PI / 2,
    slant = falls(world, p.x, p.z, left, 0.6 * (r.aside < 0 ? -1 : 1)),
    by = abs(slant) > 3 ? 0 : (r.aside * dt) / sqrt(1 + slant * slant)
  p.x += on * sin(course) + by * sin(left)
  p.z += on * cos(course) + by * cos(left)
  if (world.edge) {
    p.x = clamp(p.x, world.edge[0], world.edge[1])
    p.z = clamp(p.z, world.edge[2], world.edge[3])
  }
  const steps = hypot(p.x - from.x, world.height(p.x, p.z) - from.y, p.z - from.z) / dt
  if (steps > MOST) {
    p.x = from.x + ((p.x - from.x) * MOST) / steps
    p.z = from.z + ((p.z - from.z) * MOST) / steps
  }
  world.push?.(p, 0.35) || world.wall(p, 0.35)
  p.y = world.height(p.x, p.z)
  v.set(p.x - from.x, p.y - from.y, p.z - from.z).divideScalar(dt)
  if (flies) {
    r.out -= PULL * dt
    r.off += r.out * dt
    if (r.off <= 0) {
      r.off = r.out = 0
      emit('touch')
    }
  }
  me.top = p.y
  me.left.copy(p)
  me.n.set(...world.normal(p.x, p.z))
  const gone = v.length() * dt,
    before = Math.floor(me.stride * 2)
  me.poling += ((goes && !flies && gone > 0.15 * dt ? 1 : 0) - me.poling) * ease(8, dt)
  if (!flies) me.stride += (gone / 0.9) * (up ? -1 : 1)
  if (!flies && Math.floor(me.stride * 2) !== before) emit('foot', stony(world, p.x, p.z) ? 1 : 0)

  // Over the edge once it is steep, and down once they can stand again. Whoever climbs back to the first stake is off the rope as well.
  r.over ||= hill.steep > 1.25
  if (p.y < r.low - 0.3) Object.assign(r, { low: p.y, since: 0 })
  else if (goes && down > 0) r.since += dt
  const home = up && away < 0.7 && level(world, p.x, p.z, r.way, [0])
  if (goes && !r.off && (home || ((r.over || away > 16) && !up && ((r.since > LOST && leads(world, p)) || level(world, p.x, p.z, r.way))))) {
    me.rope = null
    emit('down', max(0, r.top - p.y))
  }
}
