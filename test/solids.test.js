import assert from 'node:assert/strict'
import { test } from 'node:test'
import { obstacles } from '../public/world.js'

test('a building in the grid stops you just as one in the list does, also far from its middle', () => {
  const barn = { x: 15, z: -33, w: 40, d: 12, a: 0.6, top: 9, reach: 22 },
    [listed, gridded, empty] = [obstacles(), obstacles(), obstacles()]
  listed.solids.push(barn)
  gridded.build([barn])
  let stopped = 0
  for (let x = -20; x < 50; x += 1.7)
    for (let z = -70; z < 5; z += 1.7) {
      const p = { x, y: 2, z },
        q = { ...p }
      assert.deepEqual(gridded.wall(p, 0.4), listed.wall(q, 0.4))
      assert.deepEqual(p, q)
      assert.equal(gridded.clear(x, z, 5), listed.clear(x, z, 5))
      if (p.x !== x) stopped++
    }
  assert.ok(stopped > 50)
  assert.equal(empty.wall({ x: 15, y: 2, z: -33 }), null)
})
test('a point is within a house that stands at a slant, and not beside or over it', () => {
  const o = obstacles(),
    barn = { x: 15, z: -33, w: 40, d: 12, a: 0.6, top: 9, reach: 22 }
  o.build([barn])
  const at = (u, v, y, r) => {
    const c = Math.cos(barn.a),
      s = Math.sin(barn.a)
    return o.within(barn.x + u * c + v * s, y, barn.z - u * s + v * c, r)
  }
  assert.ok(at(0, 0, 5, 0) && at(19, 5, 5, 0) && at(-19, -5, 5, 0))
  assert.ok(!at(21, 0, 5, 0) && !at(0, 7, 5, 0) && !at(19, 0, 9.5, 0))
  assert.ok(at(21, 0, 5, 2) && at(0, 0, 10, 2), 'and near it is within as well, for somebody who needs room')
})
test('the crown of a tree gets narrower towards the top, and trees can be left out', () => {
  const o = obstacles()
  o.plant([[3, 100, 4, 10, 0.5]])
  assert.ok(o.within(5, 101, 4, 0) && !o.within(5, 108, 4, 0) && o.within(3, 109, 4, 0))
  assert.ok(!o.within(3, 111, 4, 0) && !o.within(3, 105, 4, 0, false) && !o.within(9, 101, 4, 0))
})
