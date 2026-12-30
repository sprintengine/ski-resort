// The camera stays behind the skier and looks along the run, or beside the runs the way that they are going. Turning the skis does not
// turn it, and nor does a bend. It only comes round, slowly, once the run goes a very different way, and it can be dragged to look anywhere.
import * as THREE from 'three'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const FASTEST = 0.45 // the most that it comes round in a second, in radians
const ON_FOOT = 0.8 // the same, for someone who is walking
// How far behind you the camera is and how high over your feet, in metres.
export const NEAR = { long: 6.5, high: 3.3 },
  FAR = { long: 13, high: 5 }

// Where the camera is on a lift, and what it looks at: metres to the side of you, ahead, and up. The back of a chair would hide you from behind, so
// it is beside that.
export const SEATS = {
  chair: { eye: [6.4, -1.6, 2.3], at: [-1, 2.6, 0.5] },
  drag: { eye: [3.4, -5, 2.4], at: [-0.6, 5, 0.6] },
  gondola: { eye: [4.6, -8.5, 3], at: [-1, 5.4, 0.4] },
}
// How far round to the side of whoever is about to get on it is, as an angle. Each looks about the same way as on the ride, so that the view
// does not turn when that begins.
export const SIDES = { chair: 1, drag: 0.38, gondola: 0.38 }
// How fast the camera goes along to the side with you. Whoever makes one turn after another would sway the whole picture from side to side, and
// that is what makes people sick, so it lets you go a little way out of the middle first.
const LOOSE = 1.5,
  TIGHT = 5
const slack = (off) => {
  const t = clamp((off - 2.2) / 2.5, 0, 1)
  return LOOSE + (TIGHT - LOOSE) * t * t * (3 - 2 * t)
}

export const newRig = () => ({
  on: false,
  mid: V(),
  yaw: 0,
  turn: 0,
  gather: 0, // how fast that turning is speeding up
  arm: NEAR.long,
  high: NEAR.high,
  beside: 0, // how far round to the side of you it is, as an angle
  short: 0, // how much of the arm there is no room for
  rise: 0,
  dip: 0,
  over: 0,
  close: 1, // how much of the way from the skier to the camera is free
  tight: 0, // for how many seconds something has been in the way
  aside: 0, // how far it has swung round to see past that
  goal: 0, // and how far it is about to
  eye: V(),
  at: V(),
  aims: 0, // how far it has gone over to aiming a snowball
  still: '', // while `holdStill` has it, what it holds on to
  off: V(), // and how far it still is from that
  fall: 0, // how fast that goes up or down
  was: 0, // and how high it was
  past: 0, // for how many seconds the run has gone a very different way, see `comes`
  look: { yaw: 0, up: 0, held: false, idle: 9 },
})
// Someone has dragged the view by this much, in radians.
export function drag(rig, yaw, up) {
  rig.look.yaw = wrap(rig.look.yaw + yaw)
  rig.look.up = clamp(rig.look.up + up, HIGHEST, 1.1)
  rig.look.idle = 0
}
const LOW = -0.3, // how far down the camera may go round you, in radians
  HIGHEST = -1.7, // and from there on it stays where it is and looks up instead, as far as this
  SKY = 1, // how high that is in the end, over the horizon and not over the slope, or a steep one would keep the summits out of sight
  RUN = LOW - 0.1, // what is left of it on the move, where the skier has to be in the picture
  SIDE = 1.1 // metres that it goes to the right for that, or you would stand in front of whoever is below you
// How far round you the camera has been dragged up or down, without what only makes it look up.
export const climbs = ({ look }) => Math.max(LOW, look.up)
// Looks up from wherever the camera is, as far as it has been dragged below `from`. The camera itself does not move, so it cannot go
// into the snow.
export function lookUp({ eye, at, look, aims }, from = LOW) {
  const k = clamp((from - look.up) / (from - HIGHEST), 0, 1) * (1 - aims)
  if (!k) return
  const far = Math.hypot(at.x - eye.x, at.z - eye.z),
    now = Math.atan2(at.y - eye.y, far)
  at.y = eye.y + far * Math.tan(now + (SKY - now) * k)
}
const ROUND = 0.6 // how far it may swing round to see past a corner, in radians
// Brings the camera in front of whatever stands between it and the `head` of the skier, at once, and lets it go back slowly. Whatever
// places the camera asks this last. `sight` is the one of solids.js,
// and `eye` the place to mend.
export function clear(rig, head, dt, sight, height, eye = rig.eye) {
  const { look } = rig,
    free = sight(head, eye)
  rig.close = Math.min(free, rig.close + (free - rig.close) * ease(2, dt || 9))
  // Where that takes too long, it tries the view from either side, and stays there until the way behind the skier is free again.
  rig.tight = free < 0.6 ? rig.tight + dt : 0
  const from = (yaw) => sight(head, eye.clone().sub(head).applyAxisAngle(UP, yaw).add(head))
  let want = rig.goal
  if (rig.still || look.held || look.idle < 1.2) want = 0
  else if (!want && rig.tight > 0.4) {
    const [left, right] = [from(ROUND), from(-ROUND)]
    if (Math.max(left, right) > free + 0.25) want = left > right ? ROUND : -ROUND
  } else if (want && Math.abs(rig.aside - want) < 0.05 && from(-rig.aside) > 0.9) want = 0
  rig.goal = want
  rig.aside += clamp(want - rig.aside, -FASTEST * dt, FASTEST * dt)
  if (rig.close > 0.999) return
  eye.lerpVectors(head, eye, Math.max(0.12, rig.close))
  // Right behind a head there is nothing to see but the head.
  eye.y = Math.max(eye.y + 0.8 * clamp(1 - rig.close / 0.35, 0, 1), height(eye.x, eye.z) + 0.4)
}
// The way for it to look when the run, or whoever is off the runs, goes along `yaw`. A view that comes round at every bend makes people feel
// sick, so it stays as it is until the two are far apart, and have been for a moment. Then it comes most of the way round in one go.
export const APART = Math.PI / 3
const NEARLY = 0.2, // radians that are left when it stops
  SURE = 0.4 // seconds
export function comes(rig, yaw, dt) {
  if (!rig.on) return yaw
  const off = Math.abs(wrap(yaw - rig.yaw)),
    turning = rig.past >= SURE
  if (rig.look.held || rig.look.idle < 1.2) rig.past = 0
  else rig.past = off > (turning ? NEARLY : APART) ? rig.past + dt : 0
  return rig.past >= SURE ? yaw : rig.yaw
}
// `yaw` is the way to look. `height` gives the height of the snow. `over` lifts the view above people's heads, and `room` is how long the
// arm may be where something stands behind them. Where the view is `free`, it stays the way that it has been dragged to.
// Whoever `falls` down a mountain is quicker than any skier, so it stays closer to them.
// While the player `aims` it stays too, and it mostly looks up and down instead of going there.
export function chase(
  rig,
  body,
  yaw,
  speed,
  dt,
  height,
  { foot = false, over = 0, free = false, room = Infinity, beside = 0, long = NEAR.long, high = NEAR.high, aims = false, falls = false } = {},
) {
  const { mid, eye, look } = rig
  if (!rig.on || mid.distanceTo(body) > 12) {
    Object.assign(rig, { on: true, yaw, turn: 0, gather: 0, arm: long, high, rise: 0, dip: 0, over, beside, short: Math.max(0, long - room) })
    Object.assign(rig, { close: 1, tight: 0, aside: 0, goal: 0 })
    look.yaw = 0
    mid.copy(body)
  }
  const k = foot ? 1.8 : 0.8,
    most = foot ? ON_FOOT : FASTEST,
    want = clamp((k / 2) * wrap(yaw - rig.yaw), -most, most)
  // It is drawn towards the speed that it wants, and the pull itself comes on gently, so the turning never starts or stops with
  // a jerk.
  rig.gather += (2 * k * (want - rig.turn) - rig.gather) * (foot ? 1 : ease(4, dt))
  rig.turn = clamp(rig.turn + rig.gather * dt, -most, most)
  rig.yaw = wrap(rig.yaw + rig.turn * dt)
  // It only ever closes the gap, so it cannot swing past you and back again.
  const f = V(Math.sin(rig.yaw), 0, Math.cos(rig.yaw)),
    gap = body.clone().sub(mid),
    on = gap.dot(f),
    aside = gap.clone().addScaledVector(f, -on).setY(0)
  mid.addScaledVector(f, on * ease(falls ? 20 : 9, dt)).addScaledVector(aside, ease(falls ? 12 : foot ? TIGHT : slack(aside.length()), dt))
  mid.y += gap.y * ease(falls ? 16 : 6, dt)
  rig.over += (over - rig.over) * ease(1.5, dt)
  // Beside whoever is about to sit down, and not behind them, where the wheel, the roof and the next chair are. It is there at once, and cuts.js
  // hides that, because a view that swings round makes people feel sick.
  if (rig.beside !== beside) Object.assign(rig, { beside, short: Math.max(0, long - room) })
  rig.arm += (long + clamp(speed, 0, 30) * 0.03 - rig.arm) * ease(2, dt)
  rig.high += (high - rig.high) * ease(2, dt)
  const lack = Math.max(0, rig.arm - room)
  rig.short += (lack - rig.short) * ease(beside ? 2.5 : lack > rig.short ? 8 : 1.6, dt)

  rig.aims += (aims - rig.aims) * ease(7, dt)
  // Once the snowball is thrown it looks down again.
  if (!aims && rig.aims > 1e-3 && look.up < LOW) look.up += (LOW - look.up) * ease(6, dt)
  look.idle = look.held || aims ? 0 : look.idle + dt
  if (free) {
    // The way that it was dragged to becomes the way that it looks. That moves nothing in the picture.
    const k = look.yaw * ease(3, dt)
    rig.yaw = wrap(rig.yaw + k)
    look.yaw -= k
  } else if (look.idle > 1.2 && speed > 3) look.yaw *= 1 - ease(1.5, dt)
  // How high the camera is stays as it was left, but nobody skis for long with their eyes on the summits.
  if (look.idle > 1.2 && speed > 3 && look.up < RUN) look.up += (RUN - look.up) * ease(1.5, dt)
  const a = rig.yaw + look.yaw + rig.aside + rig.beside,
    d = V(Math.sin(a), 0, Math.cos(a)),
    ahead = Math.max(rig.aims, 1 - clamp(Math.abs(look.yaw) / 0.8, 0, 1)), // or looking to the side would also look down
    arm = rig.arm - rig.short,
    up = clamp(look.up, LOW * (1 - rig.aims), 1.1 - 0.8 * rig.aims),
    side = V(-d.z, 0, d.x).multiplyScalar(SIDE * rig.aims)
  eye
    .copy(mid)
    .addScaledVector(d, -arm * Math.cos(up))
    .add(V(0, rig.high - 0.2 * rig.short + rig.over + arm * Math.sin(up), 0))
    .add(side)
  // Three points are averaged, so that bumps under the camera do not shake the picture.
  const hill = [-2.5, 0, 2.5].reduce((s, a) => s + height(eye.x + d.x * a, eye.z + d.z * a) / 3, 0),
    head = mid.y + 1.2
  let need = Math.max(0, hill + 1.7 - eye.y),
    hidden = false
  // Nor may the edge of a steep place come between the two.
  for (const t of [0.4, 0.55, 0.7, 0.85]) {
    const snow = height(mid.x + (eye.x - mid.x) * t, mid.z + (eye.z - mid.z) * t) + 0.6,
      more = Math.min(9, head + (snow - head) / t - eye.y)
    if (more > need) [need, hidden] = [more, true]
  }
  rig.rise += (need - rig.rise) * ease(hidden && need > rig.rise ? 8 : 3, dt || 9)
  eye.y = Math.max(eye.y + rig.rise, height(eye.x, eye.z) + 0.6)
  // Where the next 14 m are steeper than the other runs ever are for long, it looks further down, or every slope looks alike.
  const fall = (height(mid.x, mid.z) - height(mid.x + d.x * 14, mid.z + d.z * 14)) / 14
  rig.dip += (clamp(fall - 0.42, 0, 0.3) * 9 - rig.dip) * ease(2, dt)
  rig.at
    .copy(mid)
    .addScaledVector(d, 7 * ahead)
    .add(V(0, 0.9 - ahead * (1 + rig.dip), 0))
    .add(side)
  if (rig.aims && look.up !== up) {
    const far = Math.hypot(rig.at.x - eye.x, rig.at.z - eye.z)
    rig.at.y = eye.y + far * Math.tan(clamp(Math.atan2(rig.at.y - eye.y, far) + ((up - look.up) / 2) * rig.aims, -1.2, 1.2))
  }
  // Where the snow holds the camera up it cannot go down round you, and looks up from the start. Else dragging it would do nothing there.
  lookUp(rig, LOW * (1 - clamp(rig.rise, 0, 1)))
  return rig
}

// For whoever feels sick when the view moves by itself: it goes along with you, and nothing but the player ever turns it, tilts it or brings
// it nearer. `tie` names what you are on. A chair or a cabin takes it along exactly, and on your own feet ('') bumps and quick turns
// do not shake it. `yaw` is the way to look for somebody who has just been brought somewhere else.
export const KEPT = {
  near: { long: 7.5, high: 4.2 },
  far: { long: 13, high: 6.2 },
  drone: { long: 20, high: 9 },
  cabin: { long: 17, high: 7 }, // and round a helicopter, where the others would be inside
  house: { long: 2.6, high: 2.2 },
}
const DOWN = 0.3 // how far down it looks, in radians, until somebody drags it
export function holdStill(rig, body, yaw, dt, height, { long, high } = KEPT.near, tie = '') {
  const { mid, eye, at, look, off } = rig,
    key = tie || 'snow'
  if (!rig.still || mid.distanceTo(body) > 12) {
    Object.assign(rig, { still: key, yaw, was: body.y, fall: 0, rise: 0, close: 1, tight: 0, aside: 0, goal: 0, beside: 0, aims: 0 })
    look.yaw = 0
    mid.copy(body)
    off.set(0, 0, 0)
  }
  if (key !== rig.still) {
    rig.still = key
    off.copy(mid).sub(body)
  }
  rig.on = true
  rig.turn = rig.gather = 0
  // The way that it was dragged to is the way that it looks from now on.
  rig.yaw = wrap(rig.yaw + look.yaw)
  look.yaw = 0
  look.idle = look.held ? 0 : look.idle + dt
  const d = V(Math.sin(rig.yaw), 0, Math.cos(rig.yaw))
  rig.fall += ((dt ? (body.y - rig.was) / dt : 0) - rig.fall) * ease(4, dt)
  rig.was = body.y
  if (tie) mid.copy(body).add(off.multiplyScalar(1 - ease(3, dt)))
  else {
    const gap = body.clone().sub(mid),
      on = gap.dot(d),
      aside = gap.clone().addScaledVector(d, -on).setY(0)
    mid.addScaledVector(d, on * ease(20, dt)).addScaledVector(aside, ease(slack(aside.length()), dt))
    mid.y += rig.fall * dt + gap.y * ease(5, dt)
  }
  const up = clamp(look.up, LOW, 1.1),
    tilt = DOWN + up
  eye.copy(mid).addScaledVector(d, -long * Math.cos(up))
  eye.y += high + long * Math.sin(up)
  // Only the snow may lift it, and then it goes on looking the same way.
  const hill = [-2.5, 0, 2.5].reduce((s, a) => s + height(eye.x + d.x * a, eye.z + d.z * a) / 3, 0)
  rig.rise += (Math.max(0, hill + 1.5 - eye.y) - rig.rise) * ease(3, dt || 9)
  eye.y = Math.max(eye.y + rig.rise, height(eye.x, eye.z) + 0.6)
  at.copy(eye).addScaledVector(d, 10 * Math.cos(tilt))
  at.y -= 10 * Math.sin(tilt)
  lookUp(rig)
  return rig
}
// Lets go of it again.
export const letsGo = (rig) => {
  if (rig.still) Object.assign(rig, { still: '', on: false })
}
