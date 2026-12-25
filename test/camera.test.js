import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { downhill } from '../public/along.js'
import { chase, drag, newRig } from '../public/camera.js'

const hill = (x, z) => -z * 0.35
// Skis along a path at 60 frames a second, and says how the camera moved.
function film(yawAt, seconds, speed = 14, rig = newRig()) {
  const p = new THREE.Vector3()
  let turned = 0,
    stray = 0
  for (let i = 0; i < seconds * 60; i++) {
    const yaw = yawAt(i / 60)
    p.x += (Math.sin(yaw) * speed) / 60
    p.z += (Math.cos(yaw) * speed) / 60
    p.y = hill(p.x, p.z)
    chase(rig, p, downhill({ height: hill }, p.x, p.z), speed, 1 / 60, hill)
    turned = Math.max(turned, Math.abs(rig.yaw))
    stray = Math.max(stray, Math.abs(p.x - rig.mid.x))
  }
  return { rig, p, turned, stray }
}
test('turning the skis does not turn the camera', () => {
  const { turned, stray } = film((t) => 1.2 * Math.sin(t * 2.2), 12)
  assert.ok(turned < 0.001, `the camera turned ${turned}`)
  assert.ok(stray < 3, `the skier strayed ${stray}`)
})
test('the camera is uphill even of someone who skis across the slope', () => {
  const { rig, p } = film(() => 1.5, 6)
  assert.ok(rig.eye.z < p.z - 4 && rig.eye.y > p.y + 1)
})
test('a view to the side goes back once you are moving, and the height of the camera stays as it was left', () => {
  const rig = newRig()
  film(() => 0, 1, 0, rig)
  drag(rig, 1, 0.3)
  film(() => 0, 4, 0, rig)
  assert.ok(rig.look.yaw > 0.99)
  film(() => 0, 6, 12, rig)
  assert.ok(Math.abs(rig.look.yaw) < 0.05)
  assert.equal(rig.look.up, 0.3)
})
