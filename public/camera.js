// The camera hangs behind the skier on a loose spring arm. The skier moves about in the picture, and the camera
// catches up a moment later, swings round late, stays level, and drops back as the speed goes up.
import * as THREE from 'three'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const SLACK = 0.14 // how far you can turn before the camera starts to come round
const ROOM = 3.2 // how far sideways you can get from the middle of the picture

export const newRig = () => ({ on: false, mid: V(), drift: V(), last: V(), yaw: 0, turn: 0, arm: 6, rise: 0, eye: V(), at: V() })

// `yaw` is the way the skier is going. `height` gives the height of the snow.
export function chase(rig, body, yaw, speed, dt, height) {
  if (!rig.on || rig.last.distanceTo(body) > 6) {
    Object.assign(rig, { on: true, yaw, turn: 0, arm: 6 + speed * 0.06, rise: 0 })
    rig.mid.copy(body)
    rig.last.copy(body)
    rig.drift.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(speed)
  }
  if (dt > 0) {
    const off = wrap(yaw - rig.yaw),
      pull = off - clamp(off, -SLACK, SLACK),
      k = 1.25 + 1.4 * clamp((Math.abs(off) - 0.5) / 1.2, 0, 1)
    rig.turn += (k * k * pull - 2 * k * rig.turn) * dt
    rig.yaw = wrap(rig.yaw + rig.turn * dt)
    // The spring is stiff along the way you are going, so that you keep your size, and soft sideways and up.
    const f = V(Math.sin(rig.yaw), 0, Math.cos(rig.yaw)),
      r = V(f.z, 0, -f.x),
      gap = body.clone().sub(rig.mid),
      pace = body.clone().sub(rig.last).divideScalar(dt).sub(rig.drift)
    for (const [way, w] of [
      [f, 4],
      [r, 1.45],
      [V(0, 1, 0), 2.4],
    ])
      rig.drift.addScaledVector(way, (w * w * gap.dot(way) + 2 * w * pace.dot(way)) * dt)
    rig.mid.addScaledVector(rig.drift, dt)
    gap.copy(body).sub(rig.mid)
    for (const [way, most] of [
      [f, 2.2],
      [r, ROOM],
      [V(0, 1, 0), 2.2],
    ]) {
      const d = gap.dot(way)
      rig.mid.addScaledVector(way, d - clamp(d, -most, most))
    }
    rig.arm += (6 + clamp(speed, 0, 32) * 0.06 - rig.arm) * ease(1.5, dt)
  }
  rig.last.copy(body)
  const d = V(Math.sin(rig.yaw), 0, Math.cos(rig.yaw))
  rig.eye
    .copy(rig.mid)
    .addScaledVector(d, -rig.arm)
    .add(V(0, 2.5, 0))
  // The hill behind you is higher than you are. Three points are averaged, so that bumps do not shake the picture.
  const { eye } = rig,
    hill = [-2.5, 0, 2.5].reduce((s, a) => s + height(eye.x + d.x * a, eye.z + d.z * a) / 3, 0),
    need = Math.max(0, hill + 1.7 - eye.y)
  rig.rise += (need - rig.rise) * (dt > 0 ? ease(need > rig.rise ? 6 : 2, dt) : 1)
  eye.y = Math.max(eye.y + rig.rise, height(eye.x, eye.z) + 0.6)
  rig.at
    .copy(rig.mid)
    .addScaledVector(d, 7)
    .addScaledVector(body.clone().sub(rig.mid), 0.2)
    .add(V(0, -0.1, 0))
  return rig
}
