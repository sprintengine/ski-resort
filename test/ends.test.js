import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { ENDS, ended, enter } from '../public/ends.js'
import { LANDMARKS } from '../public/landmarks.js'

const wide = (x, z) => [Math.max(-1000, Math.min(1000, x)), Math.max(-1000, Math.min(1000, z))]

test('every finish stands on a mountain of the game', () => {
  const ids = new Set(AREAS.map((a) => a.id))
  for (const [id, list] of Object.entries(ENDS)) {
    assert.ok(ids.has(id), id)
    for (const f of list) assert.ok(f.length === 4 && f.every(Number.isFinite) && f[3] > 6 && f[3] < 20, `${id} ${f}`)
  }
})
test('a finish counts between its posts only', () => {
  for (const [id, list] of Object.entries(ENDS))
    for (const [x, z, yaw, w] of list) {
      const at = (u, v) => ({ x: x + u * Math.cos(yaw) + v * Math.sin(yaw), z: z - u * Math.sin(yaw) + v * Math.cos(yaw) })
      assert.ok(ended(id, null, at(0, 0)), id)
      assert.ok(ended(id, null, at(w * 0.4, 1)), id)
      assert.ok(!ended(id, null, at(w * 0.7, 0)), id)
      assert.ok(!ended(id, null, at(0, 8)), id)
    }
})
test('the end of the map counts everywhere else as well', () => {
  assert.ok(!ended('nowhere', wide, { x: 0, z: 990 }))
  assert.ok(ended('nowhere', wide, { x: 0, z: 996 }))
  assert.ok(ended('nowhere', wide, { x: -1000, z: 5 }))
})
test('entering a mountain twice puts up its finishes once', () => {
  const id = Object.keys(ENDS)[0]
  enter(id)
  enter(id)
  assert.equal(LANDMARKS[id].filter((m) => m.kind === 'finish').length, ENDS[id].length)
})
