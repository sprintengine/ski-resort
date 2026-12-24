import assert from 'node:assert/strict'
import { test } from 'node:test'
import { steer } from '../public/touch.js'

const nothing = { turn: 0, forward: false, back: false }
test('a thumb that rests on the middle of the stick asks for nothing', () => assert.deepEqual(steer(0.1, -0.1), nothing))
test('the stick does what the keys do', () => {
  assert.deepEqual(steer(0, -1), { turn: 0, forward: true, back: false })
  assert.deepEqual(steer(-1, 0), { turn: 1, forward: false, back: false }, 'left is a slide to the left')
  assert.deepEqual(steer(1, 0), { turn: -1, forward: false, back: false })
  const carve = steer(-1, -1)
  assert.ok(carve.forward && carve.turn > 0.98)
  const stop = steer(1, 1)
  assert.ok(stop.back && stop.turn < -0.98)
})
test('a small push is a gentle turn, and a thumb that slips past the edge changes nothing', () => {
  const gentle = steer(-0.4, 0).turn
  assert.ok(gentle > 0.2 && gentle < 0.7, String(gentle))
  assert.deepEqual(steer(5, 0), steer(1, 0))
})
test('pulling back a little off straight slows you down without the hard stop', () =>
  assert.deepEqual(steer(0.3, 0.95), { turn: 0, forward: false, back: true }))
