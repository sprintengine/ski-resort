// The long way down from a cliff, which goes on for as long as the mountain is steep.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { ragdoll } from '../public/skier.js'

let seed = 5
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const tan = (degrees) => Math.tan(degrees / 57.2958)
// A wall of 80 m, then a slope of `degrees` for `long` metres, and level ground below it.
function fall(degrees, long, goes = true) {
  const at = (z) => (z < 0 ? 0 : z < 20 ? -4 * z : z < 20 + long ? -80 - (z - 20) * tan(degrees) : -80 - long * tan(degrees)),
    world = {
      height: (x, z) => at(z),
      normal(x, z) {
        const s = at(z - 0.5) - at(z + 0.5),
          l = Math.hypot(1, s)
        return [0, 1 / l, s / l]
      },
      wall: () => null,
    },
    o = new THREE.Object3D()
  o.show = () => {}
  const doll = ragdoll(o, new THREE.Vector3(0, 0, 10), world, true)
  doll.goes = goes
  let fastest = 0,
    deepest = 0,
    t = 0
  for (; t < 240 && doll.stays < 2.5; t += 1 / 120) {
    doll.step(1 / 120)
    fastest = Math.max(fastest, doll.speed)
    deepest = Math.max(deepest, at(doll.hip.z) - doll.hip.y)
  }
  return { z: doll.hip.z, t, fastest, deepest }
}
test('they tumble down the whole of a steep mountain and come to rest below it', () => {
  for (const degrees of [35, 45, 60]) {
    const { z, t, fastest, deepest } = fall(degrees, 1500)
    assert.ok(z > 1500 && t < 240, `${degrees} degrees: ${z} m after ${t} s`)
    assert.ok(fastest < 60, `${fastest} metres a second`)
    assert.ok(deepest < 0.5, `${deepest} m in the ground`)
  }
})
test('where it is not steep they soon lie still', () => {
  const { z, t } = fall(12, 1500)
  assert.ok(z < 400 && t < 40, `${z} m after ${t} s`)
})
test('any other fall ends as soon as it did', () => assert.ok(fall(45, 1500, false).z < 200))
