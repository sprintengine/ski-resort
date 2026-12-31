// Compares ways of steering. It does the same moves on the same plain slope with every feel in public/feels.js, as somebody with a game pad
// does them, and prints how long each takes and what it costs. It draws nothing, so it takes a few seconds.
//   node tools/turns.js                 all of them, on a groomed run of 16 degrees
//   node tools/turns.js --slope 25 --snow deep --speeds 30,50
//   node tools/turns.js --json          the same as data, with the way that each skier went
import { fileURLToPath } from 'node:url'
import { SOON, newSkier, step, tapped } from '../public/ski.js'
import { newPush, pushTo } from '../public/touch.js'
import { FEELS } from '../public/feels.js'

const DT = 1 / 120,
  RAD = Math.PI / 180,
  THUMB = 0.08 // seconds that a thumb takes to push the stick from the middle to the edge
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function plain({ slope = 16, snow = 'groomed' } = {}) {
  const fall = Math.tan(slope * RAD),
    l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => (snow === 'groomed' || snow === 'ice' ? 1 : 0), powder: () => (snow === 'deep' ? 1 : 0), ice: () => (snow === 'ice' ? 1 : 0), wall: () => null }
}
// Skis for `seconds`. `hands(t)` is where the stick is asked to be, as { x, y, brake, go, crouch }, and `each(me, t)` looks on. Left is minus, as on a stick.
export function ride(feel, world, { from = 0, speed = 14, seconds = 3, hands = () => ({}), each = () => {} }) {
  const me = Object.assign(newSkier(0, 0, world), { yaw: from, feel: FEELS[feel].ride }),
    tap = { held: '', last: '', at: 0, time: 0 },
    at = { x: 0, y: 0 },
    push = newPush()
  let fell = ''
  me.v.set(Math.sin(from) * speed, 0, Math.cos(from) * speed)
  me.n.set(...world.normal(0, 0))
  me.v.addScaledVector(me.n, -me.v.dot(me.n))
  for (let i = 0; i < seconds / DT && !fell; i++) {
    const h = { x: 0, y: 0, ...hands(i * DT) }
    for (const k of ['x', 'y']) at[k] += Math.max(-DT / THUMB, Math.min(DT / THUMB, h[k] - at[k]))
    // The camera looks down the hill.
    const s = pushTo(push, { ...at, brake: !!h.brake, on: !!h.go }, 0, me.yaw, { speed: me.v.length(), dt: DT })
    step(me, { ...s, tuck: !!h.crouch, quick: tapped(tap, -at.x, at.y, DT, SOON.stick) }, world, DT, (what) => what === 'crash' && (fell = what))
    each(me, (i + 1) * DT)
  }
  return Object.assign(me, { fell })
}
export const goes = (me) => Math.atan2(me.v.x, me.v.z) // the way that they go, where 0 is straight down the hill and more is to their left

// Every move answers with its numbers. A time that never came is null.
const KMH = 3.6
// From straight down the hill, hold the stick to one side: when do the skis, and when does the skier, point 45 degrees away?
function hold(feel, world, speed, more = {}) {
  let skis = null,
    skier = null,
    left = null
  const track = []
  ride(feel, world, { speed, seconds: 5, hands: () => ({ x: -1, ...more }), each(me, t) {
    track.push([+me.p.x.toFixed(2), +me.p.z.toFixed(2)])
    if (me.yaw > 45 * RAD) skis ??= t
    if (goes(me) > 45 * RAD && me.v.length() > 1.5 && !skier) [skier, left] = [t, me.v.length() / speed]
  } })
  return { skis, skier, left, track }
}
// Already going 45 degrees to the right, push the stick over to the left: when do the skis, and when does the skier, go 45 degrees to the left?
function swap(feel, world, speed) {
  let skis = null,
    skier = null,
    left = null
  const track = []
  ride(feel, world, { from: -45 * RAD, speed, seconds: 6, hands: () => ({ x: -1 }), each(me, t) {
    track.push([+me.p.x.toFixed(2), +me.p.z.toFixed(2)])
    if (me.yaw > 45 * RAD) skis ??= t
    if (goes(me) > 45 * RAD && me.v.length() > 1.5 && !skier) [skier, left] = [t, me.v.length() / speed]
  } })
  return { skis, skier, left, track }
}
// Half a second into a turn, a dab of the brake for as long as is given, and how far round they go in the second after it began.
function dab(feel, world, speed, sec = 0.4) {
  const at = (brake) => {
    const me = ride(feel, world, { speed, seconds: 1.3, hands: (t) => ({ x: -1, brake: brake && t > 0.3 && t < 0.3 + sec }) })
    return { turned: goes(me) / RAD, left: me.v.length() / speed }
  }
  const [none, some] = [at(false), at(true)]
  return { without: none.turned, turned: some.turned, left: some.left }
}
// Straight down, and then all of the brake.
function stop(feel, world, speed, hands) {
  let time = null,
    far = null
  ride(feel, world, { speed, seconds: 20, hands: () => hands, each(me, t) {
    if (me.v.length() < 0.6 && !time) [time, far] = [t, Math.hypot(me.p.x, me.p.z)]
  } })
  return { time, far }
}
const after = (feel, world, speed, hands, seconds = 4) => ride(feel, world, { speed, seconds, hands: () => hands }).v.length() * KMH
export function measure(feel, { slope = 16, snow = 'groomed', speeds = [30, 50, 70] } = {}) {
  const world = plain({ slope, snow })
  return speeds.map((kmh) => {
    const v = kmh / KMH
    return {
      kmh,
      hold: hold(feel, world, v),
      half: hold(feel, world, v, { x: -0.5 }),
      crouched: hold(feel, world, v, { crouch: true }),
      swap: swap(feel, world, v),
      dab: dab(feel, world, v),
      plough: stop(feel, world, v, { brake: true }),
      hard: stop(feel, world, v, { brake: true, x: -1 }),
      speed: { upright: after(feel, world, v, {}), forward: after(feel, world, v, { go: true }), crouch: after(feel, world, v, { crouch: true }), back: after(feel, world, v, { y: 1 }, 1) },
    }
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => process.argv[process.argv.indexOf(`--${name}`) + 1],
    has = (name) => process.argv.includes(`--${name}`),
    set = { ...(has('slope') && { slope: +arg('slope') }), ...(has('snow') && { snow: arg('snow') }), ...(has('speeds') && { speeds: arg('speeds').split(',').map(Number) }) },
    all = Object.fromEntries(Object.keys(FEELS).map((f) => [f, measure(f, set)]))
  if (has('json')) console.log(JSON.stringify(all))
  else {
    const s = (v) => (v === null ? 'never' : v.toFixed(2)),
      p = (v) => (v === null ? '-' : `${Math.round(v * 100)}%`)
    all[Object.keys(all)[0]].forEach(({ kmh }, i) => {
      console.log(`\n${kmh} km/h. Times in seconds, "left" is the speed that is left`)
      console.table(
        Object.fromEntries(
          Object.entries(all).map(([f, rows]) => {
            const r = rows[i]
            return [
              f,
              {
                'skis 45°': s(r.hold.skis), 'you 45°': s(r.hold.skier), left: p(r.hold.left),
                'half stick': s(r.half.skier), crouched: s(r.crouched.skier),
                'side to side, skis': s(r.swap.skis), you: s(r.swap.skier), 'left ': p(r.swap.left),
                'dab of brake °': `${Math.round(r.dab.without)} > ${Math.round(r.dab.turned)}`, ' left': p(r.dab.left),
                plough: s(r.plough.time), 'hard stop': s(r.hard.time), 'm': r.hard.far?.toFixed(0),
                'km/h 4 s: upright, forward, crouch': [r.speed.upright, r.speed.forward, r.speed.crouch].map(Math.round).join(' '),
              },
            ]
          }),
        ),
      )
    })
  }
}
