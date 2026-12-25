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
