import assert from 'node:assert/strict'
import { test } from 'node:test'
import { places } from '../public/steady.js'

test('the pictures are drawn all over a dot, and on the whole in its middle', () => {
  for (const k of [0, 1]) {
    const all = places.map((p) => p[k])
    assert.ok(all.every((v) => v > -0.5 && v < 0.5))
    assert.ok(Math.abs(all.reduce((a, b) => a + b)) / all.length < 0.07)
    // In every quarter of it there is at least one.
    for (let q = 0; q < 4; q++) assert.ok(all.some((v) => Math.floor((v + 0.5) * 4) === q))
  }
  assert.equal(new Set(places.map(String)).size, places.length)
})
