import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { chase, newRig } from '../public/camera.js'

const flat = () => 0
// Skis along a path at 60 frames a second, and says how far the camera and the skier turned and strayed.
function film(yawAt, seconds, speed = 14) {
  const rig = newRig(),
    p = new THREE.Vector3()
  let stray = 0,
    camera = 0
  for (let i = 0; i < seconds * 60; i++) {
    const yaw = yawAt(i / 60)
    p.x += (Math.sin(yaw) * speed) / 60
    p.z += (Math.cos(yaw) * speed) / 60
    chase(rig, p, yaw, speed, 1 / 60, flat)
    camera = Math.max(camera, Math.abs(rig.yaw))
    stray = Math.max(stray, Math.hypot(p.x - rig.mid.x, p.z - rig.mid.z))
  }
  return { rig, p, stray, camera }
}
test('the skier swings from side to side while the camera stays fairly still', () => {
  const { stray, camera } = film((t) => 0.7 * Math.sin(t * 2.2), 12)
  assert.ok(camera < 0.4, `the camera turned ${camera}`)
  assert.ok(stray > 0.8 && stray < 4, `the skier strayed ${stray}`)
})
test('the camera comes round behind a skier who keeps to a new direction', () => {
  const { rig, p } = film((t) => (t < 1 ? 0 : 1.5), 8)
  assert.ok(Math.abs(rig.yaw - 1.5) < 0.2, String(rig.yaw))
  assert.ok(rig.mid.distanceTo(p) < 0.3)
})
