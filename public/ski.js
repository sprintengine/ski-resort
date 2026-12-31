// How a skier moves. Nothing here draws or makes a sound, so it can be tested on its own.
import * as THREE from 'three'
import { pieces } from './along.js'
import { SKIS } from './skis.js'
import { pointsOf, shapeFor, tally, timesOf, worth } from './tricks.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const G = 9.81

// What people ride, and how it goes: one column for each kind.
//   grip     how hard an edge holds on a groomed run, and how many times as well as skis it does in deep snow
//   arc      the smaller, the tighter it turns on its edge, and `bite` is how fast it goes onto one
//   cross    how much slower that is while it goes over from one edge to the other
//   skid     how far the edges can be let go at speed, from 0 to 1
//   swing    how fast it is swung round, at speed and when slow
//   snow     what a groomed run holds back, and how many times as much as skis deep snow does. `wind` is the same of the air, standing
//            and tucked in
//   brake    how hard they slow down: straight on, and sideways
//   push     up to how many metres a second they push themselves along, at most `skate` with everything they have
//   sprint   how fast they get when they give all that they have, and how hard that pushes
//   climb    how steep it may be before that no longer helps, and where it stops
//   hop      how high they jump, without and with a crouch before it
//   float    how well it is carried by deep snow, where skis are 1. A pair of them may be wider or narrower than that, which is `me.float`
//   hard     how hard a landing may be, and `ice` how sharp the edges are: how many times as well as those of an ordinary ski they hold on ice
//   slips    whether S turns it across the hill, and `flicks` whether its tails can be flicked round
export const RIDE = {
  ski: {
    ...{ grip: [12, 1], arc: 13, bite: 2.6, cross: 1, skid: 1, swing: [3.4, 2.2], snow: [0.035, 1], wind: [0.005, 0.0028] },
    ...{ brake: [6.5, 11], push: 4.2, skate: 8.5, sprint: [13, 5], climb: [0.46, 0.7], hop: [1.2, 3.6], float: 1, hard: 12.5, ice: 1, slips: false, flicks: true },
  },
  // A board floats in deep snow and turns wider. It needs a moment between its edges, and has no snowplough.
  board: {
    ...{ grip: [11.5, 1.22], arc: 14.5, bite: 2.3, cross: 0.7, skid: 1, swing: [3, 2], snow: [0.037, 0.82], wind: [0.0051, 0.0031] },
    ...{ brake: [0, 9.5], push: 3.4, skate: 6.5, sprint: [10.5, 5.4], climb: [0.36, 0.55], hop: [1.3, 4], float: 1.15, hard: 12.5, ice: 0.8, slips: true, flicks: true },
  },
  // A sledge goes wide and fast. Nobody can turn it across the hill, and it hits the ground hard, but on ice it hardly minds.
  sledge: {
    ...{ grip: [8, 0.72], arc: 16, bite: 2, cross: 1, skid: 0.35, swing: [1.4, 1.8], snow: [0.038, 1.18], wind: [0.0044, 0.0029] },
    ...{ brake: [6.2, 0], push: 3.6, skate: 6, sprint: [9.5, 6], climb: [0.28, 0.45], hop: [0.7, 1.8], float: 0.85, hard: 10, ice: 1.6, slips: false, flicks: false },
  },
}
// The rocket skis that are hidden on every mountain, see rocketry.js. Whoever has them on their feet has `me.rocket`, whatever else they ride.
// They are hardly made for turning, but they forgive a landing after the long jumps that they make.
const ROCKET = { ...RIDE.ski, ...{ grip: [12.5, 1.1], arc: 15, float: 1.2, hard: 19, ice: 1.3 } }
export const BLAST = {
  most: 54, // metres a second that they go at the most
  flat: 26, // and on level snow
  up: 15, // and straight up a hill as steep as `steep`, where 1 would be a wall
  steep: 0.75,
  push: 15, // metres a second that they win every second
  grip: 2.4, // how many times as well the edges hold while they burn, or nobody would get round a bend
  down: 1.7, // how many times as fast they come back to the snow after a bump
}
// How fast the rockets go along snow that goes up by `rise` metres for every metre along it, which is less than 0 down the hill. That is
// twice as fast as ordinary skis run there when nobody turns or brakes.
export const blastOff = (rise) => {
  if (rise >= 0) return mix(BLAST.flat, BLAST.up, smooth(0, BLAST.steep, rise)) * (1 - smooth(0.88, 0.97, rise))
  const { snow, wind } = RIDE.ski
  return clamp(2 * Math.sqrt(Math.max(0, G * (-rise - snow[0])) / (wind[0] * 0.68)), BLAST.flat, BLAST.most)
}
// The same for each pair of skis in skis.js, and how somebody goes who rides `kind`, which is on the skis with the number `skis`.
const PAIRS = SKIS.map(({ ride }) => ({ ...RIDE.ski, ...ride }))
export const rideOf = ({ kind = 'ski', skis = 0, rocket }) => (rocket ? ROCKET : kind === 'ski' ? PAIRS[skis] || PAIRS[0] : RIDE[kind])
// Gives somebody something else to ride. `float` is how well it floats in deep snow, where a board and a sledge have numbers of their own in RIDE.
export const equip = (me, kind, skis = 0) => Object.assign(me, { kind, skis, float: kind === 'ski' ? (SKIS[skis] || SKIS[0]).float : 1 })
// Without a `kind` they ski. Whoever is put somewhere else keeps the one that they had.
export const newSkier = (x, z, world, kind) => ({
  ...(kind && { kind }),
  p: V(x, world.height(x, z), z),
  v: V(0, 0, 2),
  yaw: 0,
  n: V(0, 1, 0),
  edge: 0, // how far the skis are tipped over, from -1 to 1
  slide: 0, // how far the edges have been let go, from 0 to 1
  spin: 0, // how fast the skis are turning
  sweeps: 0, // the side that they are turning to, and how far they have come round since that began
  swept: 0,
  slip: 0, // 0 is a clean carve, 1 is fully sideways
  side: 0, // sideways speed over the snow
  drift: 0, // the same, and positive to the left of the skis
  over: 0, // how far the weight is over the tips, to swing the tails round
  flick: 0, // how many seconds of a flick of the tails are left
  whip: 0, // how far that flick turns the skis
  sharp: 0, // how many seconds of a sharp turn are left at most
  tight: 0, // for how many seconds they have been tightening a turn with the brake, or 0
  tightens: false, // whether the brake went down in the middle of a turn
  light: 0, // how much weight is off the snow, from 0 to 1
  lost: 0, // how many seconds the skis have been slipping on ice, up to `SLIPS`
  strain: 0, // and for how many of them that was in a hard turn or stop, which ends in a fall
  halt: 0, // the side of a parallel stop, or 0
  back: 0, // whether it swings back from that now
  slips: '', // whether a board is only across the hill for as long as that is asked for ('hold'), or until it stops ('stop')
  last: 1, // the side that was last turned to
  pace: 0, // how much of a turn is stepped round on the spot, from -1 to 1, and positive to the left
  mode: 'glide',
  air: false,
  airTime: 0,
  top: 0,
  left: V(x, 0, z), // where the snow was last left
  tuck: false,
  charge: 0,
  plough: 0,
  poling: 0,
  sprint: 0, // how far they skate off as hard as they can, from 0 to 1
  blast: 0, // how hard the rockets push, from 0 to 1
  drive: 0, // how far they press forward in their boots to go faster, from 0 to 1
  stride: 0,
  time: 0,
  released: -9,
  landed: -9,
  landHit: 0,
  piste: 1,
  ice: 0, // how much ice there is under the skis, from 0 to 1
  slush: 0, // and how much slush
  road: 0, // how much of a road there is under the skis, from 0 to 1
  trick: null, // what is being turned in the air, see `fly`
  kept: null, // which controls have been held since before this jump, and so mean nothing yet
  reach: 0, // how far they spread out in the air to fly further, up to 1, or make themselves small to come down sooner, down to -1
  dive: 0, // for how many seconds S has brought them down in this jump
  high: 0, // the most that there has been between them and the snow in this jump
  wobble: 0, // how unsteady a sketchy landing has left them, from 0 to 1
  tumble: 0, // how fast they were turning over when they crashed
  gripped: false, // a grab in the air was asked for with the button that also sprints, and has not been let go since
  astern: false, // they push themselves backwards
  stood: 0, // for how long they have pulled back without moving
  fakie: false, // they ski on backwards, with their back to where they are going
  veered: 0, // how far round the skis have come since they left the snow
  kicked: false, // it was off a jump in a snow park, where they may turn as far as they like
  hopped: false, // this jump was their own, and not a bump that threw them up
  pressed: -9, // when they last began to crouch
  wish: -9, // when a jump was asked for in the air, too late for one and too early for the next
  revert: false, // the skis are swinging round by half a turn on the snow, so nothing holds them back for pointing the wrong way
  turned: false, // the last jump had a flip or a spin in it
  bare: 0, // how many seconds they have been sliding on bare rock
  below: 0, // how many metres of rock wall have gone by beneath them since they last stood on snow
  firm: 0, // for how many seconds they have stood on snow since then
  deep: 0, // how much the skis float in deep snow, from 0 on a run to 1 in powder
  sink: 0, // how far under the snow they are, in metres. `p` stays on top of it
  rise: 0, // and how fast they come up
  shot: -9, // when the snow last flew up into their face
  rail: null, // the rail or the box in a snow park that they slide along, see `onRail`
  unwind: 0, // how far round the skis still come by themselves, after the wall of a halfpipe or a rail
  ground: null, // how high the snow under them was the last time that was counted
  foot: 0, // how much of what they ride is off their feet and in their hands, from 0 to 1, see foot.js
  afoot: false, // and whether they want it there
  rope: null, // the rope that they go down on, see abseil.js
  since: { side: 0, forward: 0, back: 0, stick: 0 }, // for how many seconds each way has been asked for, and the stick of a pad been pushed out
})

// The way that a skier's body faces, which is where they are going next. On a run it is the way that the run goes there, and
// off the runs it is the way down the snow within 20 m. A smaller patch would follow every bump, and on a mountain with a
// `lean` the last little bit towards the valley keeps it steady on flat snow. The one gives way to the other over the first
// 15 m beside the run, so that the body does not twist whenever you cross the edge.
const BESIDE = 15
// How far the snow falls away to the left and down the mountain, over the 40 m around a place.
const falls = ({ height }, x, z) => [height(x - 20, z) - height(x + 20, z), height(x, z - 20) - height(x, z + 20)]
export function way(world, x, z) {
  // Every piece of a run near by counts, and the nearest ones count the most, so that nothing jumps where runs meet.
  let along = 0,
    down = 0,
    on = 0
  for (const p of world.runs ? pieces(world.runs).near(x, z) : []) {
    const reach = (p.w + BESIDE + 2) ** 2,
      far = (p.x - x) ** 2 + (p.z - z) ** 2
    if (far >= reach) continue
    along += p.dx * (1 - far / reach) ** 2
    down += p.dz * (1 - far / reach) ** 2
    on = Math.max(on, 1 - smooth(p.w, p.w + BESIDE, Math.sqrt(far)))
  }
  const [a, level] = falls(world, x, z),
    b = level + 24 * (world.lean || 0),
    run = on / (Math.hypot(along, down) || 1),
    hill = (1 - on) / (Math.hypot(a, b) || 1)
  return Math.atan2(along * run + a * hill, down * run + b * hill)
}

// A key is either up or down, so holding it for longer turns further: first onto the edges, and then into a skid. With
// forward held as well, it stays on the edges.
export function press(key, dir, forward, dt) {
  if (dir !== key.dir) Object.assign(key, { dir, held: 0 })
  if (!dir) return 0
  key.held = forward ? Math.min(key.held + dt, 0.3) : key.held + dt
  return dir * mix(0.45, 1, smooth(0.5, 0.95, key.held))
}
// Tells a double tap of a key, or two flicks of the stick, from ordinary steering, and answers 'left', 'right', 'back' or ''. The
// double tap counts at once. A third tap to the same side, as soon after it, makes more of it, and answers 'hard left' or 'hard right'.
// `x` is how far left is asked for and `y` how far back, up to 1. The second push has to begin within `soon` seconds of the
// first, so a long first push does not count, and neither does a long pause. A push begins well out and ends well in, so a
// thumb that trembles half way does nothing. While one way is held, the others do not count.
const ASTERN = 1.8 // how fast people go backwards
// Up a hill: seconds for a pair of pushes, which part of the time a leg pushes, and how much of their speed they may lose while they slide on it.
const UPWARD = { stride: 1.25, push: 0.36, fades: 0.35 }
export const SOON = { keys: 0.28, stick: 0.4 }
export function tapped(tap, x, y, dt, soon) {
  tap.time += dt
  const far = { left: x, right: -x, back: y }
  if (far[tap.held] > 0.3) return ''
  tap.held = Object.keys(far).find((k) => far[k] > 0.6 && far[k] >= Math.abs(x) && far[k] >= Math.abs(y)) || ''
  if (!tap.held) return ''
  tap.count = tap.held === tap.last && tap.time - tap.at < soon ? tap.count + 1 : 1
  tap.last = tap.count === (tap.held === 'back' ? 2 : 3) ? '' : tap.held // the tap after that begins again
  tap.at = tap.time
  return ['', tap.held, `hard ${tap.held}`][tap.count - 1]
}
export const PACE = 0.5 // how far one step round on the spot turns you, in radians
const FLICK = 0.33 // how many seconds the tails take to swing round
// A flick only turns the skis, and the skier comes round after them. In a sharp turn they swing nearly all the way across, and then the edges
// bite until the skier goes where they point.
//   reach    how far from the way that you are going the skis end, in radians, and `across` how far from the way down the hill at most
//   bite     how many times as hard as in any other turn the snow pushes, and for how many seconds on it at most (`last`)
// Whoever brakes for a moment in the middle of a turn makes it tighter and pays with some of their speed. Whoever goes on braking stops.
//   first    how many seconds they have to be turning before it, or it is a hard stop from the start, and `last` how long it goes on
//   lead     how far the skis point ahead of the way that you go, in radians, `bite` how many times as hard the snow pushes, and `drag` how
//            hard it brakes
export const TIGHT = { first: 0.12, last: 0.5, lead: 0.5, bite: 1.9, drag: 5 }
// `me.feel` is how skis answer the player: the turn that holding the stick makes, and the one that a brake makes of it. Without one, as on a board and
// a sledge, holding it is a skid. TURNS is what everybody skis with. It imitates what players write about Lonely Mountains: Snow Riders, and is not a copy
// of it. feels.js says what each number means, and has others to try on the test slope.
export const WHIP = { lead: 1.1, rate: 7, snap: 18, bite: 2.5, keep: 0.65, drag: 2.5, last: 0.8, first: 0 }
export const TURNS = { turn: { lead: 0.36, rate: 2.6, snap: 9, bite: 0.9, keep: 0.8, curve: 1 }, brake: WHIP, crouch: 0.5, push: 0.8, wide: 1, plough: 1.5 }
const HELM = 4.5 // metres a second, below which skis are swung round as ever
export const SHARP = { reach: 1.3, across: 1.45, bite: 2.4, last: 1 }

// An edge holds on ice as well, but not nearly as much as on snow. Whoever stands upright or leans over a little goes on as before. Whoever leans
// further than the edge can hold slips away to the side, and the skis hold again once they run straight or reach snow. Whoever goes on forcing a
// hard turn or stop falls after `BALANCE` seconds of it. `lost` is how long they have been slipping, and `side` how fast they are going
// sideways.
export const BALANCE = 1.2
const HOLDS = 6 // metres a second every second that an ordinary edge can push on ice. A groomed run gives 12
const SLIPS = 1
// How hard somebody leans against the snow, in the same measure: on their edges, or in a skid, which asks for more than any edge can hold.
const leaning = ({ edge, slide }, speed, arc) => Math.max(Math.abs(edge) * Math.min((speed * speed) / arc, 9.6), slide * 13 * smooth(3, 9, speed))
export function slipping(lost, ice, asks, side, dt) {
  if (ice > 0.5) return asks ? lost + dt : side > 2 ? lost : Math.max(0, lost - 2.5 * dt)
  return Math.max(0, lost - 2.5 * dt)
}

// How steep the ground is round a place, as metres down for each metre along. A bump or a bank is too small to count.
export function pitch(height, x, z) {
  return Math.hypot(height(x - 4, z) - height(x + 4, z), height(x, z - 4) - height(x, z + 4)) / 8
}
// Steeper than this, about 50 degrees, no snow stays on the ground, and skis do not hold on bare rock. No run is nearly as steep.
export const ROCK = 1.2
const HOLD = 0.15 // seconds on rock before the skis go
// Keeps somebody out of whatever stands in the way, and answers which way is out of it, or null. Their arms need more room beside a
// house than beside a tree, and their skis are longer than they are wide.
const REACH = 0.8,
  BUMP = 8.5 // metres a second
const ski = { x: 0, y: 0, z: 0 }
function blocked({ p, yaw }, world) {
  let out = world.push?.(p, 0.55) || world.wall(p, 0.4)
  if (!world.push) return out
  for (const e of [REACH, -REACH]) {
    const x = (ski.x = p.x + Math.sin(yaw) * e),
      z = (ski.z = p.z + Math.cos(yaw) * e)
    ski.y = p.y
    const way = world.push(ski, 0.1, 0.3)
    if (!way) continue
    p.x += ski.x - x
    p.z += ski.z - z
    out ??= way
  }
  return out
}
// Whether a place is bare rock. The walls of a crevasse are ice, and smooth. The snow at the foot of a wall is not, although the ground round it is steep.
// Where satellites have seen the snow, it holds up to 60 degrees, as it does in the Himalaya.
const holds = (world) => (world.bare ? 1.73 : ROCK)
export const rocky = (world, x, z) => pitch(world.height, x, z) > holds(world) && world.normal(x, z)[1] < 0.7 && !(world.brink && world.brink(x, z))
// The same with all that is painted as rock, which begins on ground that is a little less steep. See stone.js.
export const stony = (world, x, z) => (!!world.stone?.(x, z) && !(world.brink && world.brink(x, z))) || rocky(world, x, z)
// Whether a place is part of a wall. This also counts the grey snow that lies in the gullies of one, but never a run, nor a crevasse, which is
// too shallow to kill.
export const isWall = (world, x, z) => pitch(world.height, x, z) > holds(world) && world.piste(x, z) < 0.5 && !(world.brink && world.brink(x, z))
// Whoever has come down more metres of wall than this does not get up again, on their skis or not. A ledge of rock on the way is not
// so high, and neither is a bank that the survey makes too steep.
export const DEADLY = 22
const FIRM = 0.4, // seconds on snow after which the last wall is forgotten
  FATAL = 22 // metres a second, square onto the ground, that nobody gets up from either. That is a fall of 25 m
// Adds up the rock that goes by beneath someone at `p`, whether they fly over it, slide or tumble. One knock in the middle does not
// begin it again, because only snow under their feet does. A long jump down a steep run has no rock in it, so it counts nothing.
// `me` needs `below`, `firm` and `ground`, and `down` says whether they touch the ground. The answer is whether it has killed them.
export function fallen(me, world, p, down, dt) {
  const y = world.height(p.x, p.z),
    last = me.ground ?? y,
    wall = isWall(world, p.x, p.z)
  me.ground = y
  if (wall) me.below = Math.max(0, me.below + last - y) // a gully that they fly across comes back up again
  me.firm = down && !wall ? me.firm + dt : 0
  const dead = down && me.below > DEADLY
  if (me.firm > FIRM) me.below = 0
  return dead
}
// The same for somebody who tumbles, whatever has knocked them over: `hip` is where the middle of them is.
export const tumbled = (me, world, hip, dt) => fallen(me, world, hip, hip.y < world.height(hip.x, hip.z) + 0.6, dt)
// Whether somebody who goes on as they do now comes to a deadly wall within a few seconds.
export function cliffAhead(world, p, v) {
  const speed = Math.hypot(v.x, v.z)
  if (speed < 1) return false
  const far = clamp(speed * 4, 40, 90)
  let below = 0,
    firm = 0,
    last = world.height(p.x, p.z)
  // A wall that begins near by is looked at a little further, to see how high it is.
  for (let d = 0; d < far + (below ? 40 : 0); d += 3) {
    const x = p.x + (v.x / speed) * d,
      z = p.z + (v.z / speed) * d,
      y = world.height(x, z)
    if (isWall(world, x, z)) {
      below = Math.max(0, below + last - y)
      firm = 0
    } else if ((firm += 3) > 8) below = 0
    if (below > DEADLY) return true
    last = y
  }
  return false
}
// Whether someone in the air is on the way to a crash far below, with nothing to be done about it. Then the scream begins at the lip.
function doomed(me, world) {
  const { height } = world,
    p = me.p.clone(),
    v = me.v.clone(),
    dt = 0.05
  let { below } = me,
    ground = height(p.x, p.z)
  // Whoever flies on gets as far as that takes them, but nobody is given up for coming down sooner, because they can still let go.
  const g = G * Math.min(1, weight(me, v.length()))
  for (let t = 0; t < 12; t += dt) {
    v.y -= g * dt
    v.multiplyScalar(1 - 0.0032 * v.length() * dt)
    p.addScaledVector(v, dt)
    const y = height(p.x, p.z)
    if (isWall(world, p.x, p.z)) below = Math.max(0, below + ground - y)
    ground = y
    if (p.y > y) continue
    const a = (height(p.x - 2, p.z) - height(p.x + 2, p.z)) / 4,
      b = (height(p.x, p.z - 2) - height(p.x, p.z + 2)) / 4
    return below > DEADLY || -(v.x * a + v.y + v.z * b) / Math.hypot(a, 1, b) > FATAL
  }
  return true
}

// Which way the skis lead. That is where they point, except for somebody who skis backwards.
export const leads = (me) => (me.fakie ? me.yaw + Math.PI : me.yaw)
// Whoever is put somewhere else, or gets up, is in the middle of nothing.
export const calm = (me) =>
  Object.assign(me, { deep: 0, sink: 0, rise: 0, trick: null, kept: null, reach: 0, dive: 0, rail: null, unwind: 0, wobble: 0, tumble: 0, fakie: false, revert: false, turned: false, wish: -9 })
// Tricks. Space that is pressed afresh in the air gathers the body up, and the ways that are then asked for turn it over: back and
// forward are flips, and left and right are spins. It goes on turning while Space is held, and opening out slows it down again.
// `grab` takes hold of a ski and `shape` strikes a pose, and the way that is asked for says which. tricks.js knows them all.
// `stick` is the stick of a pad, which turns them over without Space.
// Nothing begins unless there is enough air left for it, so a bump never turns anybody over.
const TAU = Math.PI * 2
// `carry` is how fast a turn may go on by itself after a short press. A flip that stopped would always be a fall, but a spin has to be held.
export const AIR = {
  flip: { parts: [TAU], slow: 6.5, fast: 12, least: 0.55, carry: 8.5 },
  spin: { parts: [TAU, Math.PI], slow: 5, fast: 9.5, least: 0.4, carry: 3.5 },
  pull: 0.6, // seconds of air that there must be before the stick of a pad alone begins a flip, so that it comes round
  hold: 0.4, // seconds of air that there must be to take hold of a ski
  open: 0.14, // and how long before the snow comes the hands let go by themselves
}
export const CLEAN = { flip: 0.4, spin: 0.5, hit: 9 }, // how far off, in radians, a landing may be, and how hard
  SAVED = 0.75, // and how far it may be before it is a fall
  EDGE = 1.05 // the same for somebody who has only steered in the air, and has come round further than `VEERED`
const VEERED = 0.7,
  TURN = { least: 0.08, fast: 14, slow: 7 }, // seconds of air that a turn to ski backwards needs, and how fast it goes round
  SLOW = 2 // nobody goes on backwards any slower than this
const LAG = 0.16, // seconds that go into gathering up and opening out
  EARLY = 0.3, // how long before the jump the way may already be asked for and still be meant for the trick
  PULLED = 0.15, // the same for the stick of a pad, which needs no button
  MEANT = 0.5, // how long after the jump the trick button also takes the way that has been held since the snow
  LATE = 0.25, // how long after a bump has thrown them up they can still jump off it
  TAP = 0.7, // how much of a crouch even the shortest press is worth to a jump, so that there is time for a spin or a grab in it
  SOON_DOWN = 0.22, // and how long before they are down they may already ask for the next one
  SOFT = 0.35 // how long after a flip or a spin letting go of Space only stands you up, and is not another hop
const off = (at, unit) => at - Math.round(at / unit) * unit
// How many seconds it is until the ground comes.
export function airLeft(me, height) {
  const p = me.p.clone(),
    v = me.v.clone(),
    dt = 0.05
  for (let t = 0; t < 5; t += dt) {
    v.y -= G * dt
    v.multiplyScalar(1 - 0.0024 * v.length() * dt)
    p.addScaledVector(v, dt)
    if (p.y <= height(p.x, p.z)) return t
  }
  return 5
}
// One way of turning over. `at` is how far it has gone, `rate` how fast it goes, `way` what it was asked for and `goal` where that ends.
function turnOver(a, { parts, slow, fast, least, carry, stays = 1.1 }, way, on, busy, left, dt) {
  const unit = parts.at(-1),
    fits = (more) => parts.find((p) => p / fast + 0.12 <= left * more),
    go = (part) => {
      a.goal += a.way * part
      a.fast = clamp(part / Math.max(0.1, left - LAG), slow, fast) // as fast as it takes to be round when the snow comes
    }
  if (!on && !busy) a.way = 0
  else if (a.way && a.way * (a.goal - a.at) < Math.abs(a.rate) / 14) {
    // It takes a moment to stop, so that begins a little before it is round.
    // Whoever holds on for another one takes the risk that it does not fit.
    const more = on && !busy && fits(1.15)
    if (more) go(more)
    else a.way = 0
  } else if (way && on && !a.way && Math.abs(a.rate) < 1.5 && left >= least) {
    a.way = way
    a.goal = Math.round(a.at / unit) * unit
    go(fits(1) ?? unit)
  }
  // The ground may come sooner than it seemed at first.
  if (a.way) a.fast = Math.max(a.fast, Math.min(fast, Math.abs(a.goal - a.at) / Math.max(0.1, left - LAG / 2)))
  // Few people hold a button for just as long as a turn takes. A touch comes to nothing, and whoever is well on the way is carried
  // round, as fast as that takes, but not as fast as if they had held on.
  const rest = off(a.at, unit),
    ways = Math.sign(a.rate || 1),
    togo = (((-ways * a.at) % unit) + unit) % unit,
    want = a.way
      ? a.way * a.fast
      : Math.abs(rest) < stays
        ? clamp(-7 * rest, -5, 5)
        : ways * clamp(togo / Math.max(0.1, left - LAG / 2), 3.5, carry)
  a.rate += (want - a.rate) * ease(a.way ? 14 : 12, dt)
  a.at += a.rate * dt
}
// How far a jump goes. Without a trick button, forward spreads the body out on the air, which carries it further, and back makes it small,
// which brings it down sooner. What has been held since the snow means nothing until it has been let go once, so every jump that nobody
// steers goes as far as it always did. A trick needs the whole body, and what has steered one has to be let go as well.
export const REACH_OF = { far: 0.28, near: 0.55, soon: 7 } // how much of its weight that takes away or adds, and how fast it comes
const HUSH = 0.3 // for how long after the landing whoever has come down with S does not brake yet, so that it costs them no speed
function reaches(me, { forward, back, tuck, grab, shape }, dt) {
  const k = me.kept,
    t = me.trick,
    turning = t && (t.about || Math.abs(t.flip.rate) + Math.abs(t.spin.rate) > 0.5 || Math.abs(off(t.flip.at, TAU)) > 0.1),
    busy = tuck || (grab && !k.grab) || (shape && !k.shape) || turning
  k.far = forward && (k.far || !!busy)
  k.near = back && (k.near || !!busy)
  const want = busy ? 0 : forward && !k.far ? 1 : back && !k.near ? -1 : 0
  me.dive = want < 0 ? me.dive + dt : back ? me.dive : 0
  me.reach += (want - me.reach) * ease(REACH_OF.soon, dt)
}
// How heavy that makes them. The air only carries whoever is fast.
const weight = ({ reach }, speed) => (reach > 0 ? 1 - REACH_OF.far * reach * smooth(3, 10, speed) : 1 - REACH_OF.near * reach)
// How hard a landing feels. Whoever comes down sooner on purpose is ready for it, so it is never what makes them fall.
const felt = (me, hit) => hit / Math.sqrt(Math.max(1, weight(me, 0)))
const axis = () => ({ at: 0, rate: 0, way: 0, goal: 0, fast: 0 })
function fly(me, input, world, dt, emit) {
  const { turn, tuck, grab, shape, about, stick } = input,
    { forward, back } = stick || input,
    side = stick ? stick.side : Math.abs(turn) > 0.2 ? Math.sign(turn) : 0,
    k = me.kept,
    now = { tuck, side: !!side, forward, back, grab, shape, stick: stick?.far }
  // Whatever has been held since the ground, or steered a grab, means nothing until it has been let go once.
  for (const it in now) k[it] &&= !!now[it]
  const soon = me.airTime <= 0.05,
    press = tuck && !k.tuck && !soon,
    hand = grab && !k.grab && !soon,
    pose = shape && !k.shape && !soon,
    // The stick of a pad turns them over without a button, but only in a jump of their own and never over a bump.
    pull = !!stick?.far && !k.stick && !soon && me.hopped,
    on = press || pull
  // Whoever presses the button soon after the jump means the way that they are steering, however long they have done that. Later on it may be
  // for the next jump.
  if (press && !k.pressed && me.hopped && me.airTime < MEANT) Object.assign(k, { side: false, forward: false, back: false, asks: true })
  k.pressed = press
  if ((on || hand || pose) && !me.trick) {
    const left = airLeft(me, world.height)
    if (left < (press || hand || pose ? AIR.hold : forward || back ? AIR.pull : AIR.spin.least)) return false
    // `held` lists everything that has been held, and `shape` is what is held now, or 0.
    me.trick = { left, soon: 0.1, flip: axis(), spin: axis(), off: false, held: [], shape: 0, kind: me.kind }
  }
  // Asked for twice, forward turns them half round, from skiing forwards to skiing backwards or the other way. A trick that is
  // going on is left alone.
  if (about && !on && !hand && !pose && !me.trick?.about && Math.abs(me.trick?.spin.rate || 0) < 1) {
    const left = airLeft(me, world.height)
    if (left > TURN.least) {
      me.trick ??= { left, soon: 0.1, flip: axis(), spin: axis(), off: false, held: [], shape: 0, kind: me.kind }
      const way = side || Math.sign(me.trick.spin.at) || me.last
      Object.assign(me.trick, { about: way * Math.PI, pace: clamp(Math.PI / (left - 0.1), TURN.slow, TURN.fast) })
    }
  }
  const t = me.trick
  if (!t) return false
  t.left -= dt
  t.soon -= dt
  if (t.soon <= 0) Object.assign(t, { soon: 0.1, left: airLeft(me, world.height) })
  const { flip, spin } = t,
    busy = hand || pose,
    roll = k.side || busy ? 0 : side,
    over = busy ? 0 : back && !k.back ? 1 : forward && !k.forward ? -1 : 0,
    // Space alone is the plainest grab, as long as nothing else has been done with this jump.
    plain = press && !over && !roll && !flip.at && !spin.at && t.held.every((h) => h.shape === 1),
    // A thumb that is a little off straight still means straight.
    want = shapeFor({ grab: hand, shape: pose, forward, back, side: Math.abs(turn) > 0.4 ? side : 0 }) || (plain ? 1 : 0)
  t.shape = t.left > AIR.open ? want : 0
  if (t.shape) {
    const last = t.held.find((h) => h.shape === t.shape)
    if (last) last.time += dt
    else t.held.push({ shape: t.shape, time: dt })
  }
  if (busy) Object.assign(k, { side: !!side, forward, back })
  // While something is held, a turn that has begun goes on until it is round, but no other one begins.
  const was = spin.at,
    rounds = () => Math.round(Math.abs(flip.at) / TAU) + Math.round(Math.abs(spin.at) / TAU),
    before = rounds()
  // A flick of the stick is a whole flip or half a spin, as fast as it takes.
  t.pulled ||= pull
  const how = (a) => (t.pulled ? { ...a, carry: a.fast, stays: 0.6 } : a)
  turnOver(flip, how(AIR.flip), over, on, busy, t.left, dt)
  if (t.about) {
    const part = Math.sign(t.about) * Math.min(Math.abs(t.about), t.pace * dt)
    spin.at += part
    t.about -= part
    spin.rate = t.about ? part / dt : 0
  } else turnOver(spin, how(AIR.spin), roll, on, busy, t.left, dt)
  if (Math.abs(flip.rate) > 3 && Math.abs(spin.rate) > 3) t.off = true
  if (rounds() > before) emit('whirl', 1)
  // Knees that are only pulled up leave the steering as it is without them.
  const free = busy || (on && (flip.at || spin.at)) ? 0 : turn * 1.6
  me.spin = spin.rate + free
  me.yaw += spin.at - was + free * dt
  me.halt = 0
  return true
}
// How far a flip on a slant tips the body over. It is level again whenever the flip has gone all the way round.
export const slant = (t) => (t?.off && t.spin.at ? -0.75 * Math.sign(t.spin.at) * Math.sin(t.flip.at / 2) ** 2 : 0)
const sideOf = (quick) => (quick.endsWith('left') ? 1 : -1)
// What came of a trick when the snow comes, or nothing if there was not enough of it to count.
export function judge(trick, yaw, v, hit, rock = false) {
  const aside = Math.abs(wrap(yaw - Math.atan2(v.x, v.z))),
    speed = Math.hypot(v.x, v.z),
    backward = aside > Math.PI / 2,
    across = speed > 2 ? Math.min(aside, Math.PI - aside) : 0,
    over = Math.abs(off(trick.flip.at, TAU)),
    made = tally(trick)
  const landing =
    over > SAVED || (across > SAVED && speed > 5 && Math.abs(trick.spin.at) > VEERED)
      ? 'crash'
      : over > CLEAN.flip || (made.halves && across > CLEAN.spin) || hit > CLEAN.hit || rock
        ? 'sketchy'
        : 'clean'
  return landing === 'crash' || counts(made) ? { ...made, landing, backward } : null
}
const counts = ({ flips, halves, held }) => !!(flips || halves || held.length)

// Whoever falls loses everything that they had made of this jump, however the fall came. `tell` is the one that `step` has.
export function topple(me, how, cause, tell = () => {}) {
  const { trick: t, air } = me,
    made = t && tally(t)
  me.tumble = t ? t.flip.rate : 0
  me.trick = me.rail = null
  me.unwind = me.wobble = 0
  me.revert = me.fakie = false
  if (cause === 'fall' || cause === 'trick') me.air = false // the snow is what they hit
  tell('crash', how, cause)
  if (made && (counts(made) || cause === 'trick'))
    tell('trick', 0, { ...made, landing: 'crash', lost: counts(made) ? worth(made) : 0, times: timesOf(made) })
  if (air) jumpOver(me, false, 0, tell)
}
// It is told once for each jump, and not for bumps that nobody would call one.
const jumpOver = (me, landed, points, tell) => {
  if (me.airTime < 0.25) return
  tell('jump', Math.hypot(me.p.x - me.left.x, me.p.z - me.left.z), { height: me.high, air: me.airTime, points, landed })
}

// Powder. It lies only where somebody has put it, see `drifted`. Whoever stands in it is in it to the thighs, and with speed the skis come up and glide on top. It is a soft spring: a turn
// presses them down into it, and letting go of the turn throws them up again, right out of the snow and light on their feet. The next turn
// is easy to begin just then, so turns from side to side fall into a rhythm.
export const POWDER = {
  under: 0.6, // metres under the snow at a standstill
  over: 0.05, // and at full speed
  float: [2.5, 11], // from which speed they begin to come up, and at which they are up, in metres a second
  load: 0.34, // how much further a hard turn presses them in, in metres
  spring: 40, // the pull back to that depth. One ride up and down lasts about a second
  damp: 3.4,
  clear: 0.2, // how far they may come out above the snow
  swell: 0.035, // how much they rise and dip as they run straight, because no snow is quite even
  drag: [0.07, 0.1], // of the weight: on top of the snow, and for each metre under it. Much more of it is a trap that nobody gets out of
  wind: 0.75, // how much more than the air the snow that flies up holds them back at speed
  push: 10.2, // how hard the snow pushes back in a turn, in metres a second every second. A groomed run gives 12
  swing: [3.2, 7], // how soon the skis follow the feet: pressed down in the snow, and light. On a groomed run it is 9
  own: 0.4, // how much of the turn stays like that for a skier who has a `feel`
  heavy: 0.4, // and how much slower that begins and goes round here than on a run
  hold: 0.12, // how much of a skid is left of one on a run. There is no hard snow under the skis for them to slide on
}
// Slush: how much of the weight it takes to pull through it, how much less an edge finds to push on, and how much longer a turn takes to begin.
const SLUSH = { drag: 0.045, grip: 0.35, slow: 0.55 }
const NEW = 0.3 // how deep new snow is on a run, where 1 is the snow beside it
// Beside the runs the snow has settled and is firm. It carries skis, which only go in to the ankles, and this is how deep that is where powder is 1.
export const SETTLED = 0.2
const beside = (world, x, z) => 1 - smooth(0.05, 0.5, world.piste(x, z))
// On a road it is packed, and none stays on rock.
const stays = (world, x, z, deep) => deep && deep * (1 - (world.road?.(x, z) || 0)) * (1 - smooth(0.9, ROCK, pitch(world.height, x, z)))
// How deep the snow is for skis at a place, from 0 on a run to 1 in powder. `world.powder` says how much of that there is.
export const deepAt = (world, x, z) => {
  const loose = beside(world, x, z) * Math.max(SETTLED, world.powder?.(x, z) || 0)
  // New snow lies on the runs as well, but not so deep, and on no road for long.
  return stays(world, x, z, Math.max(loose, NEW * (world.snow?.fresh || 0)))
}
// The same for somebody on foot, whom only a run carries. On the highest mountains the wind packs the snow, and `world.packed` says how much is
// left there of that depth.
export const wadeAt = (world, x, z) => stays(world, x, z, Math.max(beside(world, x, z) * (world.packed ?? 1), NEW * (world.snow?.fresh || 0)))
// Where powder has been put down: `powder` of an area in areas.js is a list of [x, z, radius] in metres. It thins out over the last third.
export const drifted = (list) => (list?.length ? (x, z) => Math.max(...list.map(([a, b, r]) => 1 - smooth(r * 0.67, r, Math.hypot(x - a, z - b)))) : null)
// How far under the snow somebody is who goes at so many metres a second there, before the spring and the turns.
export const sunk = (deep, speed, float = 1) =>
  (deep * mix(POWDER.under, POWDER.over, smooth(...POWDER.float, speed * Math.sqrt(float)))) / Math.sqrt(float)
// How well somebody is carried, by what they ride and by the pair of it that they have.
const carried = (me) => RIDE[me.kind || 'ski'].float * (me.float ?? 1)
// How light somebody is on their skis in deep snow, from -1, pressed right down into it, to 1, on the way up out of it.
export const light = (me) => me.deep * clamp(me.rise * 0.9 - me.sink + POWDER.over, -1, 1)
function floats(me, world, speed, dt, emit) {
  const { load, spring, damp, clear, swell } = POWDER,
    float = carried(me)
  if (!me.air) me.deep += (deepAt(world, me.p.x, me.p.z) - me.deep) * ease(4, dt)
  if (me.deep < 0.001 && Math.abs(me.sink) < 0.002 && Math.abs(me.rise) < 0.01) return void (me.sink = me.rise = 0)
  const fast = smooth(4, 11, speed),
    press = Math.min(1, Math.max(Math.abs(me.edge), me.slide * 0.8)) * fast,
    waves = swell * fast * Math.sin(me.p.x * 0.31 + me.p.z * 0.37) * (1 - press),
    to = me.air ? 0 : sunk(me.deep, speed, float) + me.deep * ((load * press) / Math.sqrt(float) + waves + (me.tuck ? 0.06 : 0)),
    was = me.sink
  me.rise += ((me.sink - to) * spring - me.rise * damp) * dt
  me.sink -= me.rise * dt
  // The snow lets go of them once they are out of it, and only their weight brings them back.
  const top = -clear * me.deep
  if (me.sink < top) Object.assign(me, { sink: top, rise: Math.min(0, me.rise) })
  me.sink = Math.min(me.sink, 0.85 * Math.max(me.deep, world.packed ?? 1))
  // Going down through the snow in a fast turn throws it up over the tips and into the face.
  if (was < 0.2 && me.sink >= 0.2 && !me.air && speed > 8 && press > 0.3 && me.time - me.shot > 0.7) {
    me.shot = me.time
    emit('shot', clamp((speed - 5) / 11, 0.35, 1))
  }
}
// Rails and boxes. Skis hardly slow down on them, and nothing can be steered there except whether the skis point along the rail or lie across
// it. Letting go of Space hops off again.
const GRIND = {
  drag: 0.35, // metres a second lost every second
  across: 1.4, // radians that the skis are turned when they lie across it
  swing: 7, // radians a second that they turn
  slow: 1.4, // whoever is slower than this slips off
  least: 2.5, // metres that are worth a word
}
const UNWIND = 2.5 // radians a second at least, for skis that come round by themselves
// `input` holds turn (from -1 to 1, left is positive), forward, back, tuck and `quick`, which is what `tapped` answered. A
// little turn is a carve, and more of it is a skid.
// In the air forward flies further and back comes down sooner, see `reaches`.
// `about` is a wish to turn half round in the air. `grab` and `shape` are what tricks.js explains.
// `sprint` skates off as hard as they can. `face` is the way to turn the skis to while they push on without steering, and it is left
// out where the run says which way to go.
// `grind` is heard when they come onto a rail, with 1, and again every little while as they slide along it, with 0.
// `emit(name, strength, cause)` hears about landings, boosts, hops, pole plants, slips on ice, crashes and whole turns in the air.
// A trick is `trick` with its points, which are 0 when a fall has lost them, and with what it was. Every jump ends with `jump`, with
// how far it went and then its `height` over the snow, its `air` in seconds, its `points` and whether it was `landed`.
export function step(me, input, world, dt, tell = () => {}) {
  const emit = (what, how, cause) => (what === 'crash' ? topple(me, how, cause, tell) : tell(what, how, cause))
  const jumped = (landed, points) => jumpOver(me, landed, points, tell)
  const k = rideOf(me),
    quick = k.flicks ? input.quick : ''
  me.time += dt
  me.wobble = Math.max(0, me.wobble - dt / 0.9)
  // Back brings them down in the air and is no brake there, nor for a moment on the snow.
  if (!input.back || (!me.air && me.time - me.landed > HUSH)) me.dive = 0
  const { turn, tuck } = input,
    back = input.back && !(me.dive > 0.2 || (me.air && me.dive)),
    // The brake wins against the rockets. Whoever fires them pushes on, so they may go straight up a hill.
    fires = !!me.rocket && !!input.rocket && !me.rail && (me.air || !back),
    forward = input.forward || (fires && !me.air),
    feel = (me.kind || 'ski') === 'ski' ? me.feel : null,
    tight = feel?.brake || TIGHT
  const { p, v, since } = me
  since.side = Math.abs(turn) > 0.2 ? since.side + dt : 0
  // How far they have come round since they began to turn to this side.
  if (Math.sign(turn) !== me.sweeps) Object.assign(me, { sweeps: Math.sign(turn), swept: 0 })
  me.swept += Math.max(0, me.spin * me.sweeps * dt)
  since.forward = forward ? since.forward + dt : 0
  since.stick = input.stick?.far ? since.stick + dt : 0 // on the snow it may be held where they go already, and then it turns nobody
  let speed = v.length()
  // Whoever has stopped and still pulls back, or pulls back while they stand, pushes themselves backwards. On a slope only a new press does
  // that, because there people hold on to the brake to stay where they are.
  if (fires && me.blast < 0.05) emit('blast', 1)
  me.blast = me.rocket ? me.blast + ((fires ? 1 : 0) - me.blast) * ease(fires ? 9 : 5, dt) : 0
  const still = speed < 0.5 && !me.air && !me.trick,
    level = Math.hypot(...falls(world, p.x, p.z)) < 40 * 0.12
  me.stood = back && still ? me.stood + dt : 0
  if (!back || forward || tuck || me.air || speed > 3) me.astern = false
  else if (still && (!since.back || (level && me.stood > 0.4))) me.astern = true
  if (me.astern) me.halt = 0
  // Where a turn need not come before the brake, a stick that follows a moment after it is meant as well.
  if (!back || !since.back || (!tight.first && since.back < 0.2)) me.tightens = back && !me.air && !me.halt && since.side > tight.first && speed > 4 && !!k.brake[1]
  since.back = back ? since.back + dt : 0
  me.tight = me.tightens && !me.air && Math.abs(turn) > 0.2 && since.back < tight.last ? since.back : 0
  if (!me.tight) me.tightens = false // and turning again with the brake still on is a hard stop
  const letGo = me.tuck && !tuck
  if (tuck && !me.tuck) me.pressed = me.time
  if (letGo) me.released = me.time
  if (tuck) me.charge = Math.min(1, me.charge + dt * 2.6)
  me.tuck = tuck
  me.piste = world.piste(p.x, p.z)
  me.road = world.road?.(p.x, p.z) || 0
  floats(me, world, speed, dt, emit)
  me.poling = Math.max(0, me.poling - dt * 4)
  if (me.unwind) {
    const part = Math.sign(me.unwind) * Math.min(Math.abs(me.unwind), (me.air ? Math.max(UNWIND, Math.abs(me.unwind) / Math.max(0.1, airLeft(me, world.height) - 0.15)) : 3 * UNWIND) * dt)
    me.yaw += part
    me.unwind -= part
  }
  if (me.rail) return onRail()
  if (Math.abs(turn) > 0.3) me.last = Math.sign(turn)
  // A board has no snowplough. It goes across the hill, over the heels unless it is steered to the other side, and slides down like that. The
  // longer that is asked for, the harder it brakes.
  const across = k.slips && back && !me.tight && !me.astern && !me.trick && speed > 0.4,
    halted = me.halt
  me.back = 0
  if (across) {
    me.halt = Math.abs(turn) > 0.3 ? Math.sign(turn) : me.halt || (Math.abs(me.edge) > 0.25 ? Math.sign(me.edge) : !!me.goofy !== me.fakie ? -1 : 1)
    me.slips = quick === 'back' || (me.slips === 'stop' && halted) ? 'stop' : 'hold'
  } else if (Math.abs(turn) > 0.3 || forward || tuck || me.slips === 'hold') {
    // After a touch of the brake the board swings back to the way that it is going.
    if (me.slips === 'hold' && halted && !turn && speed > 3) me.back = 1
    me.halt = 0
  } else if (quick === 'back' && speed > 1 && !me.astern) me.halt = Math.abs(me.edge) > 0.1 ? Math.sign(me.edge) : me.last
  const crosses = me.halt && me.halt !== halted // it only begins to go across now
  if (!me.halt) me.slips = ''
  me.mode = me.halt
    ? 'stop'
    : back && !me.astern && !me.tight
      ? !k.brake[1]
        ? me.trick
          ? 'glide'
          : 'drag' // both heels in the snow
        : Math.abs(turn) > 0.3 || k.slips
        ? 'stop'
        : me.trick
          ? 'glide'
          : 'plough'
      : !turn
        ? 'glide'
        : me.slide > 0.5
          ? 'slide'
          : 'carve'
  // Once the skis run too fast to kick, whoever wants to go faster presses forward and gets out of the wind.
  const drive = forward && !back && !tuck && !me.halt ? smooth(k.skate * 0.7, k.skate, speed) : 0
  me.drive += (drive - me.drive) * ease(4, dt)
  me.plough += ((me.mode === 'plough' || me.mode === 'drag' ? 1 : 0) - me.plough) * ease(8, dt)

  const ice = me.air ? 0 : world.ice?.(p.x, p.z) || 0,
    asks = speed > 3 && leaning(me, speed, k.arc) > HOLDS * k.ice,
    held = me.lost
  me.ice = ice
  me.lost = Math.min(SLIPS, slipping(held, ice, asks, me.side, dt))
  // They slide, but only a hard turn or stop at speed, held on to, takes their feet away.
  const forces = asks && speed > 7 && (Math.abs(turn) > 0.8 || !!me.halt)
  me.strain = slipping(me.strain, ice, forces, 0, dt)
  if (me.lost && !held) emit('slip', speed)
  if (me.strain > BALANCE * k.ice) {
    me.lost = me.strain = 0
    return emit('crash', speed, 'ice')
  }
  const slick = ice * Math.min(1, me.lost * 6), // how little the snow holds
    gone = slick * (1 - Math.min(0.4, 0.1 * k.ice)) // and how much of the hold that is
  // A run that has frozen is hard all over: edges and brakes bite less on it, and it is faster.
  const hard = (world.snow?.hard || 0) * me.piste * (1 - me.deep),
    // What the sun has melted is wet all over the runs, and slush where it lies thickest. That sucks at the skis: they are slow to go up on an edge
    // and to come round, and hardly glide.
    wet = me.air ? 0 : Math.max(0.4 * (world.snow?.soft || 0) * me.piste, world.slush?.(p.x, p.z) || 0) * (1 - me.deep)
  me.slush = wet
  // Once many have skied a run, loose snow lies on it in low heaps. They hold the skis back one after another, and an edge finds less in them.
  const chop = world.snow?.skied ? world.snow.skied * me.piste * (1 - me.deep) * (1 - me.road) * (1 - Math.max(hard, wet)) : 0,
    heaps = chop && chop * (0.5 + 0.5 * Math.sin(p.x * 0.9 + 2 * Math.sin(p.z * 0.31)) * Math.sin(p.z * 0.8 + 2 * Math.sin(p.x * 0.27)))

  // Someone who runs into the foot of a wall comes to a stop there, and only the way down throws them.
  const bare = !me.air && me.piste < 0.5 && speed > 2.5 && v.y < 0 && stony(world, p.x, p.z)
  const scrapes = bare && Math.floor(me.bare * 20) !== Math.floor((me.bare + dt) * 20)
  me.bare = bare ? me.bare + dt : Math.max(0, me.bare - dt) // a gully with a little snow in it does not begin it again
  // The skis scrape for that moment and brake a little, so that one feels the mistake.
  if (bare) v.multiplyScalar(Math.max(0, 1 - (6 * dt) / speed))
  if (scrapes) emit('scrape', speed)
  if (me.bare > HOLD) {
    me.bare = 0
    return emit('crash', speed, 'rock')
  }

  if (!me.air) {
    me.left.copy(p)
    me.gripped &&= !!input.grab
  }
  me.top = me.air ? Math.max(me.top, p.y) : p.y // how high this jump has been
  if (me.air) {
    me.kept ??= {
      tuck,
      side: Math.max(me.since.side, me.since.stick) > EARLY,
      forward: Math.max(me.since.forward, me.since.stick) > EARLY,
      back: Math.max(me.since.back, me.since.stick) > EARLY,
      grab: input.grab,
      shape: input.shape,
      far: input.stick ? input.further : forward,
      near: input.stick ? input.sooner : input.back,
      stick: me.since.stick > PULLED,
    }
    if (!me.airTime) me.dive = 0 // the last jump is over
    const before = me.airTime,
      yaw = me.yaw
    me.airTime += dt
    // Off a bump they are hardly in the air, so they jump as if they still stood on the snow. Later it is kept for when they are down.
    const taps = me.time - me.pressed < 0.3
    if (letGo && !(me.trick?.flip.at || me.trick?.spin.at)) {
      if (!me.trick && !me.hopped && me.airTime < LATE && p.y - world.height(p.x, p.z) < 0.6) hop(V(...world.normal(p.x, p.z)), Math.max(me.charge, TAP))
      else if (taps || (!me.trick && me.airTime < 0.6)) me.wish = me.time
    }
    // A hop never lasts this long. It is asked again now and then, because a jump may still clear the ledge below it.
    if (me.airTime > 0.6 && Math.floor(before * 4) !== Math.floor(me.airTime * 4) && doomed(me, world))
      return emit('crash', speed, 'drop')
    // Off a bump the tails swing round as they do on the snow, or half of the flicks among moguls would come to nothing.
    const tricks = fly(me, input, world, dt, emit)
    if (tricks || me.hopped) me.flick = me.sharp = 0
    else if (quick && quick !== 'back') fromTheTips(() => swing(sideOf(quick), quick.startsWith('hard')))
    if (me.flick) me.yaw += swings(dt)
    else if (!tricks) {
      // A bump is not a jump. Over one the skis neither go on past across the hill nor so far off the way that they fly that an edge catches.
      const bump = !me.hopped && !me.kicked,
        dir = Math.sign(turn),
        way = leads(me)
      me.spin = turn * 1.6 * (bump ? roundTo(way, dir, 0) * (speed > 4 ? 1 - smooth(0.6, 0.95, wrap(way - Math.atan2(v.x, v.z)) * dir) : 1) : 1)
      me.yaw += me.spin * dt
    }
    // The stick of a pad is for the tricks, so its triggers say how far they fly.
    reaches(me, input.stick ? { ...input, forward: input.further, back: input.sooner } : input, dt)
    if (me.trick && input.stick?.back) me.dive = 1 // and pulling it for a flip is no brake when they come down
    me.veered += me.yaw - yaw
    if (input.grab && !me.kept.grab) me.gripped = true
    me.over = me.light = me.pace = 0
    me.sprint -= me.sprint * ease(6, dt)
    me.edge += (turn * 0.3 - me.edge) * ease(4, dt)
    v.y -= G * weight(me, speed) * (me.hopped || me.kicked || me.trick ? 1 : mix(1, BLAST.down, me.blast)) * dt
    if (me.blast > 0.02) {
      // In the air they only push on the way that the skis point, and never up.
      const h = leads(me),
        [a, b] = [Math.sin(h), Math.cos(h)],
        going = v.x * a + v.z * b
      if (!me.trick && going < BLAST.flat * 1.4) {
        v.x += a * BLAST.push * 0.6 * me.blast * dt
        v.z += b * BLAST.push * 0.6 * me.blast * dt
      }
    }
    v.multiplyScalar(1 - (tuck ? 0.0012 : 0.0032) * speed * dt)
  } else {
    me.kept = null
    me.reach = 0
    me.veered = 0
    me.hopped = me.kicked = false
    if (me.fakie && (speed < SLOW || fires)) comeRound()
    fromTheTips(onSnow)
  }

  const was = p.y,
    from = { x: p.x, z: p.z }
  p.addScaledVector(v, dt)
  if (world.edge) {
    p.x = clamp(p.x, world.edge[0], world.edge[1])
    p.z = clamp(p.z, world.edge[2], world.edge[3])
  }

  // Whoever comes down on a roof slides off it, and is in the air again. Nobody falls through one.
  const over = me.air && world.roof?.(p.x, p.z),
    // At a crossing the snow comes up to the boards, so they are no deck to land on.
    boards = over && over[1].deck && over[0] - world.height(p.x, p.z) < 1
  if (over && !boards && p.y < over[0] && was > over[0] - 0.35) {
    const m = V(...world.facing(over[1], p.x, p.z)),
      hit = -v.dot(m)
    p.y = over[0]
    if (over[1].track) return emit('crash', Math.max(hit, speed * 0.6), 'track')
    if (hit > 0) {
      if (felt(me, hit) > (me.rocket ? k.hard : 12.5)) return emit('crash', hit, 'fall')
      const made = me.trick && judge(me.trick, me.yaw, v, felt(me, hit))
      if (made?.landing === 'crash') return emit('crash', Math.max(hit, speed * 0.6), 'trick')
      me.turned = !!(made && (made.flips || made.halves))
      v.addScaledVector(m, hit)
      if (me.airTime > 0.25) {
        jumped(true, made ? landed(made) : 0)
        emit('land', hit)
      }
      me.trick = null
      me.left.copy(p)
      me.top = p.y
      me.airTime = me.high = 0
    }
  }

  const wall = blocked(me, world)
  if (wall?.v) {
    // A train does not stop for anybody. It takes them along.
    const into = (wall.v.x - v.x) * wall.x + (wall.v.z - v.z) * wall.z
    v.set(mix(v.x, wall.v.x, 0.8), Math.max(v.y, wall.v.y), mix(v.z, wall.v.z, 0.8))
    return emit('crash', Math.max(into, 6), 'train')
  }
  if (wall) {
    const into = -v.dot(wall)
    // Along the front of a house you scrape past, and into it you fall, unless you go no faster than people do in a street: there you
    // only come to a stop. The trunk of a tree throws you either way.
    if (into > (wall.flat ? BUMP : 5) && !(wall.flat && into < speed * 0.35)) return emit('crash', into, 'wall')
    if (into > 0) {
      v.addScaledVector(wall, into)
      v.multiplyScalar(1 - Math.min(0.1, into * 0.02))
    }
    // The tips glance off a wall and turn along it. Skis that went on pointing into it would hold whoever is on them there, because they
    // do not go sideways. Whoever stands right in front of it has to turn by themselves.
    const h = leads(me),
      [a, b] = [Math.sin(h), Math.cos(h)],
      facing = a * wall.x + b * wall.z
    if (wall.flat && facing < 0 && facing > -0.94) {
      me.yaw += wrap(Math.atan2(a - facing * wall.x, b - facing * wall.z) - h) * ease(12, dt)
    }
  }

  const post = world.parks?.bumps(p, v)
  if (post) {
    if (post.into > 6) return emit('crash', post.into, 'wall')
    p.x += post.x * post.out
    p.z += post.z * post.out
    if (post.into > 0) v.addScaledVector(V(post.x, 0, post.z), post.into)
  }
  // The lip of a jump throws them up, more than the snow alone would, because that is only known every 2 m. The wall of a halfpipe does as well.
  const lip = world.parks && speed > 3 && (!me.air || (!me.hopped && me.airTime < 0.35 && p.y - world.height(p.x, p.z) < 0.8)) && world.parks.lip(from, p, v)
  if (lip) {
    if (!me.air) me.airTime = me.high = 0
    me.air = me.hopped = true
    if (lip.pipe) outOfPipe(lip, me.tuck || letGo ? me.charge : 0)
    else {
      // Whoever has just stood up out of a crouch keeps what that gave them.
      v.y = Math.max(v.y, Math.hypot(v.x, v.z) * lip.up)
      p.y = Math.max(p.y, lip.y)
      me.hopped = false
      me.kicked = true
    }
  }
  const catches = world.parks?.rail(p, v, me.air && v.y < 1)
  if (catches && !(me.air && me.hopped && me.airTime < 0.12) && !getOn(catches)) return
  if (me.rail) return
  const y = world.height(p.x, p.z)
  // The snow lets go of you when it drops away faster than you can fall. Bent knees soak up part of the bump.
  const clearBy = (t) => p.y + v.y * t - (G * t * t) / 2 - world.height(p.x + v.x * t, p.z + v.z * t)
  if (me.air) {
    me.high = Math.max(me.high, p.y - y)
    // Tucked knees lift the skis, so they meet the snow later and further down the hill.
    const m = V(...world.normal(p.x, p.z))
    const hit = -v.dot(m)
    if (p.y + (tuck ? 0.5 : 0) <= y && hit < 0) p.y = Math.max(p.y, y)
    else if (p.y + (tuck ? 0.5 : 0) <= y) {
      p.y = y
      // Deep snow takes a landing more kindly, and lets you down into it.
      const hard = felt(me, hit)
      if (hard > k.hard * mix(1, 1.2, me.deep)) return emit('crash', hit, 'fall')
      me.rise -= hit * 0.3 * me.deep
      // The snow may come before they have turned right round, and then the tails swing over the rest of the way.
      const rest = me.trick?.about || 0
      if (rest) {
        me.trick.spin.at += rest
        me.veered += rest
      }
      const made = me.trick && judge(me.trick, me.yaw + rest, v, hard, me.piste < 0.5 && rocky(world, p.x, p.z))
      if (made?.landing === 'crash') return emit('crash', Math.max(hit, speed * 0.6), 'trick')
      const at = Math.hypot(v.x, v.z),
        aside = Math.abs(wrap(me.yaw + rest - Math.atan2(v.x, v.z)))
      // Whoever has steered themselves across the way that they fly catches an edge, unless they mean to stop like that.
      if (!me.halt && !input.back && !me.sharp && me.airTime > 0.5 && at > 7 && Math.abs(me.veered) > VEERED && Math.min(aside, Math.PI - aside) > EDGE)
        return emit('crash', Math.max(hit, speed * 0.6), 'edge')
      // Backwards they stay backwards, until they turn round in the air again. A bump on its own changes nothing.
      if (at <= SLOW) me.fakie = false
      else if (Math.abs(me.veered) > VEERED) me.fakie = aside > Math.PI / 2
      v.addScaledVector(m, hit)
      // Knees that are only pulled up before the snow comes are ordinary skiing, and land as they always did.
      me.turned = !!(made && (made.flips || made.halves))
      v.multiplyScalar(1 - clamp(hard * mix(0.018, 0.012, me.deep), 0, 0.25) * (me.turned && made.landing === 'clean' ? 0.4 : 1))
      me.air = false
      jumped(true, made ? landed(made) : 0)
      me.trick = null
      if (rest) {
        me.revert = true
        me.whip = rest
        me.flick = FLICK
      }
      me.landed = me.time
      me.landHit = hit
      if (me.airTime > 0.25) emit('land', hit)
    }
  } else if (p.y > y + (tuck ? 0.16 : 0.05) || (speed > 4 && clearBy(0.15) > (tuck ? 0.4 : 0.07) && clearBy(0.05) > 0)) {
    me.air = true
    me.airTime = me.high = 0
  } else p.y = y
  if (fallen(me, world, p, !me.air, dt)) return emit('crash', speed, 'drop')
  // Skis catch on the rails, however slowly they come.
  if (!me.air && world.rails?.on(p)) return emit('crash', speed, 'track')
  function landed(made) {
    const clean = made.landing === 'clean'
    if (!clean && me.turned) {
      v.multiplyScalar(0.8)
      me.wobble = 1
    }
    const points = pointsOf(made)
    emit('trick', points, { ...made, times: timesOf(made) })
    return points
  }
  // Too slow to go on backwards. Skis that lie across the hill already are only looked at from the other end, and others swing round.
  function comeRound() {
    const round = wrap(Math.atan2(v.x, v.z) - me.yaw)
    me.fakie = false
    me.halt = -me.halt
    if (speed < 0.3 || Math.abs(round) < 2.2) return
    me.revert = true
    me.whip = round
    me.flick = FLICK
  }
  // Skis are the same at both ends, so backwards is the same skiing with the other end in front.
  function fromTheTips(does) {
    const back = me.fakie ? Math.PI : 0
    me.yaw += back
    does()
    me.yaw -= back
  }
  // In a flick, slow skis go right round until they are well across the hill on that side. The faster you go, the less they
  // leave the way that you are going, so that a flick at speed is only a kick of the tails. In a parallel stop they always
  // go across, but not so far that they point up the hill, and in a `hard` turn they do so as well at any speed.
  function swing(side, hard = false) {
    // Whoever goes on tapping neither takes back the sharp turn that they are in nor begins it again, which would only put it off.
    if (!me.halt && me.sharp && side === me.last) return
    const slow = 1 - smooth(3.5, 7.5, speed),
      heading = speed > 0.5 && !me.astern ? Math.atan2(v.x, v.z) : me.yaw,
      [fallLine, slant] = hillside(),
      hill = slow * smooth(0.4, 1.2, slant),
      mid = Math.atan2(mix(Math.sin(heading), Math.sin(fallLine), hill), mix(Math.cos(heading), Math.cos(fallLine), hill)),
      up = slant > 0.8 ? wrap(mid - fallLine) * side : 0,
      reach = me.halt ? Math.min(1.5, 1.6 - up) : hard ? Math.min(SHARP.reach, SHARP.across - up) : mix(0.6, 1.25, slow),
      whole = Math.PI * 2,
      turn = ((((mid - me.yaw) * side + reach) % whole) + whole) % whole
    // Skis that are further round already come back for a stop, and only hop in a flick.
    me.whip = side * (turn < 4 ? turn * (me.halt ? 1 : mix(1, hard ? 0.85 : 0.6, me.deep * (1 - slow))) : me.halt ? turn - whole : 0)
    me.last = side
    me.flick = FLICK
    me.sharp = hard && !me.halt ? SHARP.last : 0
  }
  // Swings the tails on for a moment, and answers how far. A sharp turn begins in the middle of a flick, so it is fast at once.
  function swings(dt) {
    const done = (left) => (me.sharp ? 1 - (left / FLICK) ** 2 : smooth(0, 1, 1 - left / FLICK)),
      left = Math.max(0, me.flick - dt),
      part = me.whip * (done(left) - done(me.flick))
    me.spin = part / dt
    me.flick = left
    return part
  }
  // How much further the skis may come round to the side `dir`: 1 until they are nearly across the hill, and 0 from there on. It is the whole hill that
  // counts. In a hollow between moguls the snow is flat or falls away to another side, and there they would go round and round. `ahead` is how far they
  // still go by themselves. A road goes along the hill, so whoever follows one is across it already. Every new turn may therefore go a quarter round,
  // wherever it began. Whoever pushes on may go up the hill, until they point nearly straight up it, or where they `aimed` for on the screen.
  function roundTo(yaw, dir, ahead) {
    const [fallLine, slant] = hillside(),
      at = wrap(yaw - fallLine) * dir
    if (slant < 0.8 || (input.aimed && !back)) return 1
    const most = forward && !back ? 1 - smooth(2.6, 3, Math.abs(at) + ahead) : 1 - smooth(1.15, 1.55, at + ahead)
    return Math.max(most, quarter(ahead))
  }
  function quarter(ahead = 0) {
    return 1 - smooth(1.2, 1.6, me.swept + ahead)
  }
  // The way down the hill and how hard it pulls, without the bump that you happen to be on.
  function hillside() {
    const [a, b] = falls(world, p.x, p.z),
      l = Math.hypot(a, b)
    return [Math.atan2(a, b), (G * l) / Math.hypot(l, 40)]
  }
  // Up and out over the wall of a halfpipe. All of the way out turns into the way up, so that they come down onto the same wall again, with the
  // skis pointing back into the pipe. Standing up out of a crouch, of which there was so much `power`, makes it higher.
  function outOfPipe({ pipe: [x, z], in: goes, yaw }, power) {
    const out = v.x * x + v.z * z
    v.x += (goes - out) * x
    v.z += (goes - out) * z
    v.y = Math.min(9.5, Math.hypot(out, Math.max(0, v.y)) + 2 * power)
    me.unwind = wrap(yaw - me.yaw)
    if (me.fakie) me.unwind = wrap(me.unwind + Math.PI)
    me.charge = 0
    me.wish = -9
    emit('hop', power)
  }
  // Onto a rail. Whoever comes down onto it in the middle of a flip falls, and whatever else they made in the air counts now.
  function getOn({ rail, s, lat, way }) {
    const lead = Math.atan2(rail.a * way, rail.b * way),
      hit = Math.max(0, -v.y - 1)
    if (me.air) {
      if (hit > k.hard) return void emit('crash', hit, 'fall')
      const made = me.trick && judge(me.trick, lead, v, Math.min(hit, CLEAN.hit))
      if (made?.landing === 'crash') return void emit('crash', Math.max(hit, speed * 0.6), 'trick')
      jumped(true, made ? landed(made) : 0)
      me.trick = null
      if (me.airTime > 0.25) emit('land', Math.min(hit, 4))
    }
    let turned = wrap(me.yaw - lead)
    me.fakie = Math.abs(turned) > 2.3 || (me.fakie && Math.abs(turned) > Math.PI / 2)
    if (me.fakie) turned = wrap(turned + Math.PI)
    me.rail = { rail, s, way, lead, lat, turned, go: Math.hypot(v.x, v.z), lift: p.y - world.parks.along(rail, s).y, long: 0, across: 0 }
    me.air = true
    me.hopped = false
    me.airTime = me.high = me.unwind = me.halt = me.flick = me.sharp = me.tight = me.reach = me.dive = 0
    me.kept = null
    emit('grind', 1)
    return true
  }
  function onRail() {
    const r = me.rail,
      { rail } = r,
      { rise } = world.parks.along(rail, clamp(r.s, 0, rail.long)),
      up = (rise * r.way) / Math.hypot(1, rise),
      side = Math.abs(turn) > 0.3 ? Math.sign(turn) : 0,
      // Skis that lie across it stay like that until they are steered back.
      goal = side ? side * GRIND.across : Math.abs(r.turned) > 0.75 ? Math.sign(r.turned) * GRIND.across : 0
    const before = Math.floor(r.long / 1.5)
    r.go += (-G * up - GRIND.drag) * dt
    r.turned += clamp(goal - r.turned, -GRIND.swing * dt, GRIND.swing * dt)
    r.s += r.go * r.way * dt
    r.lat *= 1 - ease(9, dt)
    r.lift *= 1 - ease(16, dt)
    r.long += r.go * dt
    if (Math.floor(r.long / 1.5) !== before) emit('grind', 0)
    if (Math.abs(r.turned) > 0.9) r.across += r.go * dt
    const [a, b] = [rail.a * r.way, rail.b * r.way],
      on = clamp(r.s, 0, rail.long)
    v.set(a * r.go, up * r.go, b * r.go)
    p.set(rail.x + rail.a * r.s + rail.b * r.lat, world.parks.along(rail, on).y + r.lift, rail.z + rail.b * r.s - rail.a * r.lat)
    me.yaw = r.lead + r.turned + (me.fakie ? Math.PI : 0)
    me.spin = me.edge = me.slide = me.slip = me.side = me.drift = me.over = me.light = me.pace = me.sprint = me.airTime = 0
    me.mode = 'glide'
    me.top = p.y
    me.left.copy(p)
    me.n.lerp(V(-a * up, 1, -b * up).normalize(), ease(14, dt)).normalize()
    const slips = r.go < GRIND.slow
    if (!letGo && !slips && r.s > 0 && r.s < rail.long) return
    me.rail = null
    me.airTime = me.high = me.veered = 0
    me.air = true
    me.unwind = -r.turned
    if (slips) {
      v.x += rail.b * 1.6
      v.z -= rail.a * 1.6
    } else if (letGo) hop(V(0, 1, 0), me.charge * 0.7)
    me.charge = 0
    if (r.long < GRIND.least || slips) return
    landed({ flips: 0, halves: 0, off: false, held: [], landing: 'clean', backward: me.fakie, rail: { kind: rail.kind, long: r.long, across: r.across > r.long / 2 } })
  }
  // Off the snow, along `n`. Ground that rises ahead would swallow a small jump, so it always clears what comes in the next moment.
  function hop(n, power) {
    const pipe = !me.rail && world.parks?.pipe(p, v)
    if (pipe) {
      me.air = me.hopped = true
      me.airTime = me.high = me.landHit = 0
      return outOfPipe(pipe, power)
    }
    v.addScaledVector(n, (k.hop[0] + k.hop[1] * power) * (me.sink > 0.35 ? 0.8 : 1) + 0.5 * me.deep * Math.max(0, me.rise)) // a jump on the way up out of deep snow goes higher
    for (const t of [0.15, 0.3, 0.4]) {
      const far = Math.hypot(v.x, v.z) * t,
        up = Math.min(world.height(p.x + v.x * t, p.z + v.z * t) - p.y, far * 0.6)
      v.y = Math.max(v.y, up / t + (G * t) / 2 + 0.2)
    }
    p.y += 0.06
    me.air = me.hopped = true
    me.airTime = me.high = me.charge = me.landHit = 0
    me.wish = -9
    emit('hop', power)
  }
  me.n.lerp(me.air ? V(0, 1, 0.12).normalize() : V(...world.normal(p.x, p.z)), ease(me.air ? 1.5 : 14, dt)).normalize()

  // The keys only turn the skis. Where the skier goes is up to the snow, which pushes back across the skis, and the hill.
  function onSnow() {
    const n = V(...world.normal(p.x, p.z)),
      heading = speed > 0.5 && !me.astern ? Math.atan2(v.x, v.z) : me.yaw,
      steep = G * Math.hypot(n.x, n.z),
      a = Math.abs(turn),
      dir = Math.sign(turn),
      stop = me.mode === 'stop',
      helm = feel && dir && !stop && !me.flick && !me.halt && !me.sharp && !me.astern && speed > HELM ? (me.tight ? feel.brake : feel.turn) : null,
      // How much of it is asked for, and how much a crouch or leaning forward leaves of that.
      wants = helm ? (me.tight ? 1 : a ** helm.curve * (tuck ? (feel.crouch ?? 1) : forward ? (feel.wide ?? 1) : 1)) : 0
    // Too slow to be held up on an edge, the skis can only be swung round, with your weight over the tips.
    const slow = 1 - smooth(3.5, 7.5, speed)
    me.over = Math.max(slow * Math.min(1, a / 0.4), me.light)
    if (me.back) {
      me.whip = wrap(heading - me.yaw)
      me.flick = FLICK
    } else if (crosses && k.slips) swing(me.halt)
    else if (quick === 'back' ? me.halt && !k.slips : quick) swing(quick === 'back' ? me.halt : sideOf(quick), quick.startsWith('hard'))
    // A bump can throw you into the air in the middle of a stop, and then the skis swing across again as you land.
    else if (me.halt && me.airTime && me.time - me.landed < dt * 1.5) swing(me.halt)
    // Deep snow takes hold of the whole ski, so there is no edge to let go of: holding the key makes the turn rounder and not a skid.
    const soft = me.deep * (1 - slow),
      eased = light(me),
      float = carried(me),
      // A feel swings the skis round by hand. Deep snow lets nobody do that at once: they lean into a round turn there, which a feel only hurries on.
      own = helm ? (me.tight ? 0 : POWDER.own * soft) : 1,
      heavy = mix(1, POWDER.heavy, soft),
      plain = RIDE[me.kind || 'ski'] // off the runs it counts how wide a pair of skis is, and not how it is cut for a run
    const skids = Math.min(mix(k.skid, Math.max(k.skid, 0.8), slow), Math.max(smooth(0.5, 0.9, a), me.over)) * mix(1, POWDER.hold, soft),
      want = stop || me.flick ? 1 : me.tight ? 0.3 : mix(0.25 * a, skids, own)
    me.slide += (want - me.slide) * ease(want > me.slide ? 7 : 4.5, dt)
    me.edge += (dir * Math.min(1, a / 0.45) * (1 - want) - me.edge) * ease(mix(k.bite * (dir * me.edge < 0 ? k.cross : 1), plain.bite * (dir * me.edge < 0 ? plain.cross : 1) * float ** 0.6, me.deep) * (1 - SLUSH.slow * wet), dt)

    // On its edge a ski bends into an arc. The faster you go, the wider the arc, or the edge would let go.
    const forth = Math.max(0, v.x * Math.sin(me.yaw) + v.z * Math.cos(me.yaw)),
      grip = mix(k.grip[0], POWDER.push * k.grip[1] * float ** 0.4 * (1 + 0.3 * smooth(0.45, 1, a)) * (1 - 0.5 * eased), me.deep) * (tuck ? 1.1 : 1) * (1 - (0.3 * hard) / k.ice) * (1 - SLUSH.grip * wet) * (1 - 0.08 * chop - 0.08 * heaps) * mix(1, BLAST.grip, me.blast),
      bend = mix(k.arc, plain.arc / float ** 0.7, me.deep),
      // The hill helps the tips round towards the way down through deep snow, and holds them back on the way across.
      downhill = -Math.sin(wrap(me.yaw - Math.atan2(n.x, n.z))) * Math.sign(me.edge) * Math.min(1, steep / 2),
      arc = me.edge * Math.min(forth / bend, (0.8 * grip) / Math.max(1, forth)) * (1 + 0.45 * soft * downhill)
    // Flat, it is swung round until it is well across the way you are going. Slow skis stop when they are across the
    // hill, unless you push yourself further with the poles.
    // A stop at the end of a turn ends across the hill as well, and not with the tips up it.
    const climbing = steep < 0.8 ? 0 : Math.max(0, wrap(heading - Math.atan2(n.x, n.z)) * dir)
    const reach = stop ? Math.min(1.4, Math.max(0.2, 1.75 - climbing)) : Math.max(mix(0.5, 1.15, smooth(0.5, 1, a)), 0.7 * slow) * mix(1, 0.3, soft), // in deep snow the skis stay close to the way they go
      room = speed > 1 ? clamp((reach - wrap(me.yaw - heading) * dir) / 0.5, -1, 1) : 0.9,
      fall = wrap(me.yaw - Math.atan2(n.x, n.z)) * dir,
      past = forward || input.round || steep < 0.8 ? 1 : Math.max(quarter(), 1 - smooth(1.2, 1.7, fall))
    const swung = dir * want * mix(stop ? 4.5 : mix(k.swing[0], plain.swing[0] * float ** 0.4, me.deep), k.swing[1] * past, slow) * room
    // Away from the runs, whoever pushes on goes where they look. They turn first and then go, or they would soon be too fast to turn.
    const gap = input.face !== undefined && forward && !dir && !me.flick && !me.halt ? wrap(input.face - me.yaw) : 0,
      faced = clamp(gap * 4, -3, 3) * (1 - smooth(5, 9, speed)),
      lined = smooth(-0.2, 0.7, Math.cos(gap))
    if (own) me.spin += own * (arc * (1 - want) + swung * mix(1, 0.4, soft) + faced - me.spin) * ease(mix(want ? 7 : 9, mix(...POWDER.swing, clamp(0.4 + eased, 0, 1)) * float ** 0.3, soft) * (1 - SLUSH.slow * wet), dt)
    const was = V(Math.sin(me.yaw), 0, Math.cos(me.yaw))
    if (me.flick) {
      swings(dt)
    } else if (helm) {
      const ahead = wrap(me.yaw - heading) * dir,
        lead = helm.lead * wants * mix(1, 0.6, soft),
        snap = helm.snap * heavy
      me.spin += (1 - own) * (dir * clamp((lead - ahead) * 7, 0, helm.rate * heavy) * roundTo(me.yaw, dir, Math.max(0, me.spin * dir) / snap) - me.spin) * ease(snap, dt)
    } else if (me.tight) {
      const ahead = wrap(me.yaw - heading) * dir
      me.spin += (dir * clamp((TIGHT.lead - ahead) * 7, 0, 3.2) * (steep < 0.8 ? 1 : 1 - smooth(1.2, 1.6, fall)) - me.spin) * ease(12, dt)
    } else if (me.halt) {
      // Straight across the hill is where the skis hold once they have stopped.
      const [fallLine, slant] = hillside(),
        rest = slant > 0.8 ? wrap(fallLine + me.halt * 1.55 - me.yaw) : 0
      me.spin = 5 * slow * rest
      if (speed < 0.3 && Math.abs(rest) < 0.1) me.halt = 0
    }
    // Neither a brake nor a slow turn brings anybody past across the hill, unless they push on, to go up it.
    if (dir && !me.flick && me.spin * dir > 0 && (feel || back || speed < HELM) && !input.round && !(forward && !feel)) me.spin *= roundTo(me.yaw, dir, 0)
    // A third tap comes while the skis are still light from the second one, and they do not drop back onto the snow for it.
    me.light = Math.max(Math.sin((Math.PI * me.flick) / FLICK), me.light - 10 * dt)

    // Someone who stands still steps round instead: one ski, and then the other. `stride` counts the pairs of steps, and
    // goes on just as fast as the turn does, so that the feet always match it.
    const stand = dir && !forward && !me.flick && !me.halt ? 1 - smooth(0.5, 1.8, speed) : 0,
      pace = stand * clamp(me.spin, -1, 1)
    if (pace && Math.abs(me.pace) < 0.02 && !me.poling) me.stride = Math.floor(me.stride)
    me.pace += (pace - me.pace) * ease(10, dt)
    if (Math.abs(me.pace) < 0.001) me.pace = 0
    const much = Math.abs(me.pace),
      foot = (me.stride * 2) % 1,
      before = Math.floor(me.stride)
    // Feet need a moment longer than skis that swing.
    const round = me.spin * dt * mix(1, 0.85, much)
    me.yaw += round * mix(1, 6 * foot * (1 - foot), much)
    if (me.pace) me.stride += Math.abs(round) / PACE
    if (Math.floor(me.stride) !== before) emit('pole', 1)

    if (slick && !asks) me.yaw += wrap(heading - me.yaw) * ease(3 * slick, dt)
    const f = V(Math.sin(me.yaw), 0, Math.cos(me.yaw))
    // In a flick the tails swing round the tips, so the feet go with them.
    if (me.flick) p.addScaledVector(was.sub(f), 0.4)
    f.addScaledVector(n, -f.dot(n)).normalize()
    v.addScaledVector(n, -v.dot(n))
    v.addScaledVector(V(0, -G, 0).addScaledVector(n, G * n.y), dt)

    // The snow can only push so hard: a lot against an edge, and little against flat skis, which skid on over it.
    const along = v.dot(f),
      lat = v.clone().addScaledVector(f, -along),
      loose = Math.max(mix(mix(4.2, 5.6, me.deep) * (1 - (0.25 * hard) / k.ice), 8, slow), steep * 1.3),
      // On snow that is nearly as steep as rock the edges hold less, and it all slides away to the side.
      loosely = steep > 6 && me.piste < 0.5 ? 1 - 0.3 * smooth(1, 1.1, pitch(world.height, p.x, p.z)) : 1,
      // Sideways, whatever holds them back does so across the skis.
      firm = k.slips && me.slips !== 'stop' ? k.brake[1] * mix(0.12, 0.6, smooth(0.1, 1.1, since.back)) : k.brake[1],
      bites = grip * (me.sharp && !me.flick ? SHARP.bite : helm ? helm.bite * mix(0.35, 1, wants) : me.tight ? TIGHT.bite : 0),
      hold = (stop ? firm + steep : mix(bites, Math.max(helm ? 0 : bites, mix(grip, loose, me.slide)), own)) * (1 - 0.7 * me.light) * (1 - gone) * loosely
    me.side = lat.length()
    me.drift = me.side * Math.sign(lat.x * Math.cos(me.yaw) - lat.z * Math.sin(me.yaw))
    const lost = Math.min(me.side, hold * dt)
    if (me.side > 1e-4) {
      v.addScaledVector(lat, -lost / me.side)
      if (!stop) v.addScaledVector(f, (lost * (helm?.keep ?? 0.65) * me.side) / Math.max(speed, me.side))
    }
    const slip = speed > 1.5 ? smooth(0.1, 0.75, me.side / speed) : 0
    me.slip += (slip - me.slip) * ease(9, dt)
    if (!me.flick) me.revert = false
    // A sharp turn is over once they go where the skis point, or when something else is asked for.
    me.sharp = stop || (back && !me.tight) || turn * me.last < -0.3 || (!me.flick && me.side < 0.12 * speed) ? 0 : Math.max(0, me.sharp - dt)
    if (along < 0 && !me.revert && !me.astern) v.addScaledVector(f, -along * ease(5, dt))

    speed = v.length()
    // Cars have packed the snow of a road so hard that skis hardly slow down on it. Streets are flat, and people want to get through.
    const ploughs =
      mix(mix(k.snow[0], k.snow[1] * (POWDER.drag[0] + POWDER.drag[1] * Math.max(0, me.sink)) / float ** 0.5, me.deep), 0.012, me.road) * G * (1 - 0.2 * hard) * (1 + 0.6 * heaps) + SLUSH.drag * wet * G
    let drag =
      ploughs + mix(k.wind[tuck ? 1 : 0], plain.wind[tuck ? 1 : 0], me.deep) * (tuck ? 1 : mix(1, 0.68, me.drive * (1 - 0.5 * me.deep))) * (1 + (POWDER.wind * me.deep) / float ** 1.2) * speed * speed
    drag += (me.plough * k.brake[0] * (feel?.plough ?? 1) + (me.mode === 'stop' ? firm * mix(1, 7.5 / 11, me.deep) : me.tight ? tight.drag : 0)) * (1 - Math.max(gone, 0.6 * ice)) * (1 - (0.25 * hard) / k.ice)
    if (speed > 0.001) v.multiplyScalar(Math.max(0, 1 - (drag * dt) / speed))

    // The rockets carry them up a hill as if it were level, and nothing that holds them back counts while they burn.
    if (fires) {
      const going = v.dot(f),
        goal = blastOff(f.y),
        left = goal - going
      if (left > 0) v.addScaledVector(f, Math.min(left, (BLAST.push * smooth(0, 6, left) + drag + G * Math.max(0, f.y)) * me.blast * dt))
    }

    if (feel?.push && me.drive) v.addScaledVector(f, feel.push * me.drive * dt)

    // Pushing with the poles: quick enough on the flat, and slow work uphill.
    const uphill = Math.max(0, f.y)
    // Above that they kick off from their skis as well, which helps less the faster they go, and not at all up a hill or in a turn.
    const cruise = Math.max(1, k.push - 10 * uphill),
      most = mix(cruise, k.skate, clamp(1 - 12 * uphill, 0, 1) * mix(1, 0.5, me.deep) * (a > 0.3 ? 0 : 1)),
      going = v.dot(f),
      help = going < cruise ? 1 : going < most ? 1 - smooth(cruise, most, going) : 0
    // Nobody gets up a wall. Beyond 25 degrees the skis begin to slip back, and at 35 there is no way up but to go across. A bank
    // that is only as long as the skis does not count.
    const rise = uphill > k.climb[0] - 0.16 ? (world.height(p.x + f.x * 4, p.z + f.z * 4) - world.height(p.x - f.x * 4, p.z - f.z * 4)) / 8 : 0,
      climb = 1 - smooth(...k.climb, rise)
    const stroke = (seconds) => {
      const before = Math.floor(me.stride)
      me.stride += dt / seconds
      if (Math.floor(me.stride) !== before) emit('pole', 1)
      me.poling = Math.min(1, me.poling + dt * 9)
    }
    // Whoever skates off hard takes quicker steps, and leans into the hill. It fades by itself as they get faster.
    const dash = input.sprint && !fires && !me.fakie && !me.gripped && !back && !tuck && !me.halt,
      top = k.sprint[0] * mix(0.8, 1, Math.max(me.piste, 1 - me.deep)) * (1 - 0.8 * smooth(0, 0.4, uphill)),
      fade = dash ? 1 - smooth(top * 0.45, top, going) : 0
    me.sprint += ((dash ? 1 : 0) - me.sprint) * ease(6, dt)
    // Up a hill nobody is pushed all the time. Each push of a leg makes them faster, and then they slide on it for as long as it lasts, a little
    // slower all the while, until the next one. On average that is just as fast as `cruise`.
    const hilly = uphill > 1 / 12 && going < cruise * 1.5
    if (fires) {
      // Nobody pushes with their poles while the rockets do.
    } else if (fade * climb > 0.01) {
      stroke(mix(1.05, 0.62, me.sprint))
      const push = k.sprint[1] * lined * (a > 0.3 ? 0.7 : 1) * (0.75 + 0.5 * Math.abs(Math.cos(me.stride * Math.PI * 2)))
      v.addScaledVector(f, (push + 0.85 * G * uphill) * fade * climb * dt)
    } else if (forward && !me.fakie && !dash && hilly && climb > 0.02) {
      stroke(UPWARD.stride)
      const legs = (me.stride * (me.kind === 'board' ? 1 : 2) + UPWARD.push) % 1, // the push ends as the other ski comes down
        coasts = (1 - UPWARD.push) * (UPWARD.stride / (me.kind === 'board' ? 1 : 2)),
        fades = Math.min(G * uphill * coasts, UPWARD.fades * cruise),
        goal = cruise + fades * (legs < UPWARD.push ? legs / UPWARD.push - 0.5 : 0.5 - (legs - UPWARD.push) / (1 - UPWARD.push))
      if (going < goal) v.addScaledVector(f, Math.min(goal - going, (G * uphill + ((me.kind || 'ski') === 'ski' ? 3.5 : 2.2)) * climb * lined * dt))
    } else if (forward && !me.fakie && !dash && help * climb > 0.02) {
      stroke(1.05)
      const kicks = (me.kind || 'ski') !== 'ski' ? 0 : smooth(2, 4, going), // from poles, which push once, to skis, which do it twice
        [once, twice] = [Math.max(0, Math.sin((me.stride % 1) * Math.PI * 2)), 0.5 * Math.abs(Math.cos(me.stride * Math.PI * 2))]
      v.addScaledVector(f, help * climb * lined * (G * uphill + 0.4 + 5 * mix(once, twice, kicks)) * dt)
    }

    if (me.astern) {
      const pace = ASTERN * (1 - smooth(...k.climb, Math.max(0, -f.y)))
      stroke(1.05)
      v.addScaledVector(f, (-pace - v.dot(f)) * ease(10, dt))
    }

    // Standing up out of a crouch is a hop, wherever it is. Down the back of a bump it drives you on as well.
    const fresh = me.time - me.released < 0.22 && me.time - me.landed < 0.25 && me.landHit > 0,
      wished = me.time - me.wish < SOON_DOWN,
      // Whoever still held on from a flip or a spin only stands up.
      up = wished || (letGo && !(me.turned && me.pressed < me.landed && me.time - me.landed < SOFT))
    if (letGo || fresh || wished) {
      const d = V(v.x, 0, v.z).normalize()
      const fall = (r) => (world.height(p.x - d.x * r, p.z - d.z * r) - world.height(p.x + d.x * r, p.z + d.z * r)) / (2 * r)
      const good = clamp((fall(1.5) - fall(14) + 0.03) / 0.22, 0, 1)
      const power = Math.max(me.charge, 0.35)
      // Down the back of a bump it does both, because letting go is always a jump.
      if (good > 0.15 && speed > 3) {
        const push = (1.5 + 2.8 * power) * good + me.landHit * 0.5
        v.addScaledVector(v.clone().normalize(), push)
        emit('boost', push)
      }
      if (up) hop(n, Math.max(power, TAP))
      me.charge = 0
      me.landHit = 0
    }
    if (me.time - me.landed > 0.25) me.landHit = 0
  }
}
