// The camera stays behind the skier and looks along the run, or beside the runs the way that they are going. Turning the skis does not
// turn it. It only comes round, slowly, when the run does, and it can be dragged to look anywhere.
import * as THREE from 'three'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const FASTEST = 0.45 // the most that it comes round in a second, in radians
const ON_FOOT = 1.3 // the same, for someone who is walking
// How far behind you the camera is and how high over your feet, in metres.
export const NEAR = { long: 6.5, high: 3.3 },
  FAR = { long: 13, high: 5 }

export const newRig = () => ({
  on: false,
  mid: V(),
  yaw: 0,
  turn: 0,
  gather: 0, // how fast that turning is speeding up
  arm: NEAR.long,
  high: NEAR.high,
  rise: 0,
  dip: 0,
  over: 0,
  eye: V(),
  at: V(),
  look: { yaw: 0, up: 0, held: false, idle: 9 },
})
// Someone has dragged the view by this much, in radians.
export function drag(rig, yaw, up) {
  rig.look.yaw = wrap(rig.look.yaw + yaw)
  rig.look.up = clamp(rig.look.up + up, -0.3, 1.1)
  rig.look.idle = 0
}
// `yaw` is the way to look. `height` gives the height of the snow. `over` lifts the view above people's heads. Where the view is `free`,
// it stays the way that it has been dragged to.
export function chase(
  rig,
  body,
  yaw,
  speed,
  dt,
  height,
  { foot = false, over = 0, free = false, long = NEAR.long, high = NEAR.high } = {},
) {
  const { mid, eye, look } = rig
  if (!rig.on || mid.distanceTo(body) > 12) {
    Object.assign(rig, { on: true, yaw, turn: 0, gather: 0, arm: long, high, rise: 0, dip: 0 })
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
  mid.addScaledVector(f, on * ease(9, dt)).addScaledVector(aside, ease(5, dt))
  mid.y += gap.y * ease(6, dt)
  rig.over += (over - rig.over) * ease(1.5, dt)
  rig.arm += (long + clamp(speed, 0, 30) * 0.03 - rig.arm) * ease(2, dt)
  rig.high += (high - rig.high) * ease(2, dt)

  look.idle = look.held ? 0 : look.idle + dt
  if (free) {
    // The way that it was dragged to becomes the way that it looks. That moves nothing in the picture.
    const k = look.yaw * ease(3, dt)
    rig.yaw = wrap(rig.yaw + k)
    look.yaw -= k
  } else if (look.idle > 1.2 && speed > 3) look.yaw *= 1 - ease(1.5, dt) // how high the camera is stays as it was left
  const a = rig.yaw + look.yaw,
    d = V(Math.sin(a), 0, Math.cos(a)),
    ahead = 1 - clamp(Math.abs(look.yaw) / 0.8, 0, 1)
  eye
    .copy(mid)
    .addScaledVector(d, -rig.arm * Math.cos(look.up))
    .add(V(0, rig.high + rig.over + rig.arm * Math.sin(look.up), 0))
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
  return rig
}
