import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { choose, fly, newDrone, open, OPTIONS, summits, turn } from '../public/drone.js'
import { obstacles } from '../public/world.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
const rough = (x, z) => -0.35 * z + 4 * Math.sin(x / 9) * Math.cos(z / 13),
  peaks = [
    { name: 'ahead', x: 300, y: 3000, z: 9000 },
    { name: 'aside', x: 9000, y: 3000, z: 0 },
  ]
// Follows somebody who skis down in turns, and tells `seen` about every frame.
function film(world, seconds, seen, d = newDrone(), speed = 14) {
  const p = V(0, 0, 0),
    v = V(0, 0, 0)
  for (let i = 0; i < seconds * 60; i++) {
    const yaw = 0.8 * Math.sin(i / 90)
    v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
    p.addScaledVector(v, 1 / 60)
    p.y = world.height(p.x, p.z)
    const was = d.eye.clone()
    fly(d, world, p, v, 1 / 60, 0, peaks)
    seen(d, p, i ? d.eye.distanceTo(was) - speed / 60 : 0, i)
  }
  return d
}
test('it never comes near the snow or into a house, and does not jump', () => {
  const o = obstacles(),
    houses = Array.from({ length: 40 }, (_, i) => {
      const [x, z] = [((i * 37) % 70) - 35, 40 + i * 14]
      return { x, z, w: 11, d: 9, a: i, top: rough(x, z) + 9, reach: 8 }
    }).filter((h) => Math.abs(h.x) > 12)
  o.build(houses)
  const world = { height: rough, ...o }
  film(world, 40, (d, p, step) => {
    assert.ok(d.eye.y - rough(d.eye.x, d.eye.z) >= 1.199)
    assert.ok(!o.within(d.eye.x, d.eye.y, d.eye.z, 0, false), `in a house at ${d.eye.z}`)
    assert.ok(step < 0.5, `a step of ${step}`)
  })
})
test('it goes somewhere else when a wall comes between', () => {
  const o = obstacles(),
    world = { height: () => 0, ...o }
  // A long wall just behind the skier, as the drone sees them at first.
  o.solids.push({ x: 0, z: -8, w: 14, d: 2, a: 0, top: 9, reach: 12 })
  const d = newDrone(),
    p = V(0, 0, 0)
  for (let i = 0; i < 300; i++) fly(d, world, p, V(0, 0, 0), 1 / 60, 0, peaks)
  assert.ok(open(world, d.eye, V(0, 1, 0)), JSON.stringify(OPTIONS[d.best]))
  assert.notEqual(d.best, 0)
})
test('the mountain stays in the picture, and is the one that somebody looks at', () => {
  assert.equal(choose({ height: () => 0 }, V(0, 5, 0), 1.4, peaks).name, 'aside')
  const d = film({ height: rough }, 30, (d, p, step, i) => {
    assert.ok(apart(Math.atan2(d.at.x - d.eye.x, d.at.z - d.eye.z), Math.atan2(peaks[0].x - p.x, peaks[0].z - p.z)) < 1.3)
  })
  assert.equal(d.peak.name, 'ahead')
})
test('whoever turns it keeps the way that they look, or the mountain that is there', () => {
  const world = { height: () => 0 },
    d = newDrone(),
    p = V(0, 0, 0),
    go = (seconds) => {
      for (let i = 0; i < seconds * 60; i++) fly(d, world, p, V(0, 0, 0), 1 / 60, 0, peaks)
    }
  go(1)
  turn(d, 3)
  go(5)
  assert.equal(d.peak, null)
  assert.ok(apart(d.yaw, 3 + Math.atan2(300, 9000)) < 0.05, String(d.yaw))
  turn(d, -1.4 - d.yaw + 3.2)
  go(3)
  assert.equal(d.peak.name, 'aside')
})
test('mountains that are only painted on the sky are far away in their direction', () => {
  const [a, b] = summits([{ yaw: 0 }, { name: 'Eiger', x: 3, z: 4 }], () => 3900)
  assert.ok(a.z === 1e5 && a.y > 1e4 && b.y === 3900)
  assert.deepEqual(
    summits(undefined, () => 0),
    [],
  )
})
