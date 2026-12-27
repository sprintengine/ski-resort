import assert from 'node:assert/strict'
import { test } from 'node:test'
import { railway } from '../public/railway.js'
import { layRails } from '../public/rails.js'
import { newSkier, step } from '../public/ski.js'
import { obstacles } from '../public/world.js'

// A line along z, whose rails are `up` metres over flat snow, with a run over it or under it at z = 100.
const IDLE = { turn: 0, forward: false, back: false, tuck: false }
function place(up, paths = [[[-50, 100, 5], [50, 100, 5]]]) {
  const line = [[0, up, 0], [0, up, 400]],
    { lines } = railway({ stations: [], lines: [line] }, () => 0),
    world = { ...obstacles(), height: () => 0, normal: () => [0, 1, 0], piste: () => 1 }
  layRails(world, lines, (i, d) => lines[i].spot(d)[2], paths)
  return world
}
// Somebody who goes towards positive x from x = -10, and what becomes of them.
function goes(world, z, v = 12, { y = 0, up = 0, x = -10, secs = 2 } = {}) {
  const me = newSkier(x, z, world),
    heard = []
  me.yaw = Math.PI / 2
  me.p.y = y
  me.air = y > 0
  me.v.set(v, up, 0)
  for (let i = 0; i < secs * 120 && !heard.length; i++) step(me, IDLE, world, 1 / 120, (what, how, cause) => what === 'crash' && heard.push(cause))
  return { me, why: heard[0] }
}

test('whoever skis onto the rails falls, however slowly, and not where a run crosses them', () => {
  const world = place(0.15)
  for (const v of [2, 6, 12, 25]) {
    const { me, why } = goes(world, 200, v, { x: -3 })
    assert.equal(why, 'track', `${v} m/s`)
    assert.ok(Math.abs(me.p.x) < 1.5)
  }
  assert.equal(goes(world, 100).why, undefined)
  assert.ok(goes(world, 100).me.p.x > 5)
  assert.equal(goes(world, 107).why, undefined)
  assert.equal(goes(world, 109).why, 'track')
})
test('a jump that clears the rails is no fall, and one that ends on them is', () => {
  const world = place(0.15)
  assert.equal(goes(world, 200, 14, { x: -4, y: 0.5, up: 4 }).why, undefined)
  assert.equal(goes(world, 200, 10, { x: -4, y: 0.5, up: 0.6 }).why, 'track')
})
test('nobody gets in under the track, and a run goes through below a bridge', () => {
  for (const up of [1, 2.5, 6, 30]) {
    const world = place(up)
    for (const v of [4, 12, 25]) {
      const { me, why } = goes(world, 200, v)
      assert.ok(me.p.x < -2.3, `${up} m: ${me.p.x}`)
      assert.equal(why, v > 8.5 ? 'wall' : undefined)
    }
  }
  const world = place(6)
  assert.equal(goes(world, 100).why, undefined)
  assert.ok(goes(world, 100).me.p.x > 5)
  // Whoever comes down on the bridge does not fall through it.
  const { me, why } = goes(world, 100, 2, { x: 0, y: 9 })
  assert.equal(why, 'track')
  assert.ok(me.p.y > 5)
})
test('the wall under a track that climbs is as high as the track all the way', () => {
  const { lines } = railway({ stations: [], lines: [[[0, 1, 0], [0, 41, 100]]] }, () => 0),
    world = { ...obstacles(), height: () => 0 }
  layRails(world, lines, (i, d) => lines[i].spot(d)[2], [])
  for (let z = 2; z < 98; z += 1.3) {
    const y = 1 + z * 0.4
    assert.ok(world.push({ x: 1, y: y - 0.8, z }, 0.4), `${z}`)
    assert.equal(world.push({ x: 1, y: y + 0.1, z }, 0.4), null, `${z}`)
    assert.ok(world.sight({ x: -9, y: y - 1.4, z }, { x: 9, y: y - 1.4, z }) < 1)
    assert.equal(world.sight({ x: -9, y: y + 1, z }, { x: 9, y: y + 1, z }), 1)
  }
})
test('there is nothing to fall on where the line is in a tunnel or deep under the snow', () => {
  assert.equal(goes(place(-3), 200).why, undefined)
  const { lines } = railway({ stations: [], lines: [[[0, 0, 0, 1], [0, 0, 400, 1]]] }, () => 0),
    world = { ...obstacles(), height: () => 0, normal: () => [0, 1, 0], piste: () => 1 }
  layRails(world, lines, () => 0, [])
  assert.equal(goes(world, 200).why, undefined)
})
test('a train is solid: one that stands stops you, and one that moves takes you with it', () => {
  const world = place(0.15),
    { cars } = world.rails
  world.rails.car(0, 0.15, 100, 0, 0)
  const slow = goes(world, 100, 5)
  assert.equal(slow.why, undefined)
  assert.ok(slow.me.p.x < -1.35)
  assert.equal(goes(world, 100, 15).why, 'wall')
  assert.equal(goes(world, 112).why, 'track')
  cars.length = 0
  world.rails.car(0, 0.15, 96, 0, 15)
  // Somebody who stands on a crossing, right in front of it.
  const { me, why } = goes(world, 102.8, 0, { x: 0.3 })
  assert.equal(why, 'train')
  assert.ok(me.v.z > 10 && me.v.x > 2, 'thrown along, and to the side')
  cars.length = 0
  assert.equal(goes(world, 100).why, undefined)
})
test('whoever fell on the track gets up beside it, on the side that they were going to', () => {
  const { aside } = place(0.15).rails,
    at = (x, z, way) => {
      const p = { x, y: 0, z }
      aside(p, way)
      return p.x
    }
  assert.ok(at(-0.5, 200, { x: 1, z: 0 }) > 3 && at(0.5, 200, { x: -1, z: 0.2 }) < -3)
  assert.ok(at(-0.5, 200) < -3 && at(0.5, 200) > 3)
  assert.equal(at(5, 200), 5)
  assert.equal(at(0.5, 100), 0.5)
})
