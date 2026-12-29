// Somebody who has taken off what they ride, to get down where nobody can ski: over the rock between two fields of snow, or along a ridge.
// They carry it, walk where they are pointed, and put it on again on the next snow. Nothing here draws or makes a sound.
//
// On foot nobody slides and nobody falls off anything. Where the ground gets too steep they stop at the edge of it, or go along it.
import { calm, deepAt, pitch, ROCK, stony, sunk } from './ski.js'
import { GEAR } from './ways.js'
const { abs, atan2, cos, exp, hypot, max, min, sin, sqrt, PI } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const ease = (rate, dt) => 1 - exp(-rate * dt)
const wrap = (a) => atan2(sin(a), cos(a))

export const STEEPEST = { down: 1.75, up: 1.2 } // how steep it may be, as metres of height for each metre along: about 60 and 50 degrees
const PACE = 2.6, // metres a second on level ground
  FAST = 3.5, // the same for somebody in a hurry
  STILL = 2, // and how slow they have to be to step out of their skis
  CYCLE = 1.54, // metres for a pair of steps, which is what `afoot` in riders.js draws
  LOOK = [0.7, 1.6], // how far in front of them they look where they put their feet, in metres
  ROUND = [0, 0.35, 0.7, 1.05] // how far to the side they try to get past something, in radians
// How much shorter the steps are where it is steep, and how much longer in a hurry. riders.js draws them that long.
export const gait = (rise, speed) => (1 - 0.45 * min(1, abs(rise))) * (1 + 0.2 * smooth(2.8, 3.4, speed))
// How the snow lies under somebody who faces `yaw`: how much it goes up in front of them, and to their left.
export const slopes = ([x, y, z], yaw) => {
  const a = -x / max(y, 0.3),
    b = -z / max(y, 0.3)
  return [a * sin(yaw) + b * cos(yaw), a * cos(yaw) - b * sin(yaw)]
}

// Whether they have anything off their feet, or are just about to.
export const onFoot = (me) => me.afoot || me.foot > 0
export const mayTakeOff = (me) => !onFoot(me) && !me.air && !me.rail && me.v.length() < STILL
// Skis need snow to lie on, and nobody can step into them on a wall.
// Where satellites have seen the snow, `world.bare`, it holds on steeper ground, see ski.js.
export const mayPutOn = (me, world) => me.foot === 1 && !stony(world, me.p.x, me.p.z) && pitch(world.height, me.p.x, me.p.z) < (world.bare ? 1.6 : ROCK * 0.95)
export function takeOff(me) {
  calm(me)
  me.afoot = true
}
export const putOn = (me) => void (me.afoot = false)
// Whatever takes somebody along finds them with their skis on.
export const back = (me) => Object.assign(me, { afoot: false, foot: 0, poling: 0, rope: null })

// Whether there is rock close by that is worth walking over: under them, or in the next metres ahead and down the hill.
export function byRock(me, world) {
  const { x, z } = me.p,
    [a, , b] = world.normal(x, z),
    down = atan2(a, b),
    ways = hypot(a, b) > 0.05 ? [me.yaw, down, down - 0.5, down + 0.5] : [me.yaw]
  return ways.some((w) => [0, 4, 8, 13, 18].some((d) => stony(world, x + d * sin(w), z + d * cos(w))))
}

// How steep the ground is right there, whichever way it goes down.
const sheer = ({ normal }, x, z) => {
  const up = max(0.05, normal(x, z)[1])
  return sqrt(max(0, 1 - up * up)) / up
}
// How fast somebody can go from a place along `yaw`, as a part of their pace. It is 0 where it is too steep.
export function footing(world, x, z, yaw) {
  const { height } = world,
    // Nobody crosses a wall either, but whoever is on one may go wherever it is less steep.
    [ahead, here] = [sheer(world, x + LOOK[0] * sin(yaw), z + LOOK[0] * cos(yaw)), sheer(world, x, z)]
  if (ahead > STEEPEST.down && ahead >= here - 0.01) return 0
  let y = height(x, z),
    was = 0,
    least = 1
  for (const d of LOOK) {
    const next = height(x + d * sin(yaw), z + d * cos(yaw)),
      rise = (next - y) / (d - was)
    if (rise > STEEPEST.up || -rise > STEEPEST.down) return 0
    least = min(least, (rise > 0 ? mix(1, 0.35, smooth(0.15, STEEPEST.up, rise)) : mix(1, 0.5, smooth(0.5, STEEPEST.down, -rise))) / sqrt(1 + rise * rise))
    y = next
    was = d
  }
  return least
}

// Whoever has their boots on the ground does nothing that skis do. Only how deep they stand in the snow is left.
export function settle(me, world, dt) {
  const { p } = me
  me.time += dt
  Object.assign(me, { mode: 'glide', air: false, airTime: 0, tuck: false, charge: 0, plough: 0, sprint: 0, drive: 0, edge: 0, slide: 0, slip: 0, side: 0, drift: 0, over: 0 })
  Object.assign(me, { flick: 0, sharp: 0, tight: 0, light: 0, lost: 0, strain: 0, halt: 0, pace: 0, spin: 0, astern: false, bare: 0, below: 0, ground: null, ice: 0, slush: 0, rise: 0 })
  me.piste = world.piste(p.x, p.z)
  me.road = world.road?.(p.x, p.z) || 0
  me.deep += (deepAt(world, p.x, p.z) - me.deep) * ease(4, dt)
  me.sink += (sunk(me.deep, 0) * 0.6 - me.sink) * ease(4, dt)
}
// One step of the time. `go` is { yaw, much } for whoever wants to walk, or nothing, and `run` whether they are in a hurry. `emit` hears
// of each foot that comes down, and of a crash as `step` in ski.js tells it.
export function walk(me, { go, run }, world, dt, emit = () => {}) {
  const { p, v } = me
  settle(me, world, dt)
  me.foot = clamp(me.foot + (me.afoot ? dt : -dt) / GEAR, 0, 1)

  let speed = hypot(v.x, v.z)
  const free = me.afoot && me.foot === 1
  let want = 0
  if (free && go) {
    // Past whatever is too steep, on the side that they went round it before.
    let to = null
    for (const off of ROUND) {
      for (const s of off ? [me.last, -me.last] : [0]) {
        if (!footing(world, p.x, p.z, go.yaw + s * off)) continue
        to = go.yaw + s * off
        if (s) me.last = s
        break
      }
      if (to !== null) break
    }
    // Whoever cannot go there still turns to it.
    me.yaw = wrap(me.yaw + wrap((to ?? go.yaw) - me.yaw) * ease(9, dt))
    if (to !== null) want = go.much * (run ? FAST : PACE) * max(0, cos(wrap(to - me.yaw))) * (1 - 0.35 * me.deep)
  } else if (!me.afoot) {
    // Skis that point down the hill would go off with them, so they are put down across it.
    const [a, , b] = world.normal(p.x, p.z)
    if (hypot(a, b) > 0.08) {
      const down = atan2(a, b),
        across = down + (wrap(me.yaw - down) < 0 ? -PI / 2 : PI / 2)
      me.yaw = wrap(me.yaw + wrap(across - me.yaw) * ease(3, dt))
    }
  }
  const holds = footing(world, p.x, p.z, me.yaw)
  speed = free ? speed + (want * holds - speed) * ease(want ? 7 : 11, dt) : speed * (1 - ease(9, dt))
  if (!holds || speed < 0.02) speed = 0
  const from = { x: p.x, y: p.y, z: p.z },
    // Before they have their skis off they may still be sliding on some other way.
    way = free || hypot(v.x, v.z) < 0.01 ? me.yaw : atan2(v.x, v.z)
  p.x += speed * sin(way) * dt
  p.z += speed * cos(way) * dt
  if (world.edge) {
    p.x = clamp(p.x, world.edge[0], world.edge[1])
    p.z = clamp(p.z, world.edge[2], world.edge[3])
  }
  const wall = world.push?.(p, 0.35) || world.wall(p, 0.35)
  if (wall?.v) {
    v.set(wall.v.x * 0.8, max(0, wall.v.y), wall.v.z * 0.8)
    return emit('crash', max(6, hypot(wall.v.x, wall.v.z)), 'train')
  }
  p.y = world.height(p.x, p.z)
  v.set(p.x - from.x, p.y - from.y, p.z - from.z).divideScalar(dt)
  me.top = p.y
  me.left.copy(p)
  me.n.set(...world.normal(p.x, p.z))
  const gone = hypot(p.x - from.x, p.z - from.z),
    before = Math.floor(me.stride * 2)
  me.poling += ((free && gone > 0.15 * dt ? 1 : 0) - me.poling) * ease(8, dt)
  if (free) me.stride += gone / (CYCLE * gait(slopes([me.n.x, me.n.y, me.n.z], me.yaw)[0], gone / dt))
  if (free && Math.floor(me.stride * 2) !== before) emit('foot', stony(world, p.x, p.z) ? 1 : 0)
}
