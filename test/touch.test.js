import assert from 'node:assert/strict'
import { test } from 'node:test'
import { steer, thumbTo } from '../public/touch.js'

const nothing = { turn: 0, forward: false, back: false }
test('a thumb that rests on the middle of the stick asks for nothing', () => assert.deepEqual(steer(0.1, -0.1), nothing))
test('the stick does what the keys do', () => {
  assert.deepEqual(steer(0, -1), { turn: 0, forward: true, back: false })
  assert.deepEqual(steer(-1, 0), { turn: 1, forward: false, back: false }, 'all the way to the left is a skid to the left')
  assert.deepEqual(steer(1, 0), { turn: -1, forward: false, back: false })
  const carve = steer(-0.4, 0).turn
  assert.ok(carve > 0.2 && carve < 0.5, 'a little to the side is a carve')
  const stop = steer(1, 1)
  assert.ok(stop.back && stop.turn < -0.98)
})
test('a small push is a gentle turn, and a thumb that slips past the edge changes nothing', () => {
  const gentle = steer(-0.4, 0).turn
  assert.ok(gentle > 0.2 && gentle < 0.5, String(gentle))
  assert.deepEqual(steer(5, 0), steer(1, 0))
})
test('pulling back a little off straight slows you down without the hard stop', () =>
  assert.deepEqual(steer(0.3, 0.95), { turn: 0, forward: false, back: true }))
test('on the snow a thumb points where to go on the screen, whichever way the skis lie', () => {
  for (const cam of [0, 1.2, -3]) {
    assert.deepEqual(thumbTo(0, -1, cam, cam), { turn: 0, forward: true, back: false }, 'up is the way that the camera looks')
    assert.ok(thumbTo(-1, 0, cam, cam).turn > 0.9 && thumbTo(1, 0, cam, cam).turn < -0.9)
    // The skis come towards the camera, so the left of the screen is on their right.
    assert.ok(thumbTo(-0.7, -0.7, cam, cam + 2.6).turn < 0)
    assert.equal(thumbTo(-1, 0, cam, cam + Math.PI / 2).turn, 0, 'and once they point there, they go')
    assert.ok(thumbTo(-1, 0, cam, cam + Math.PI / 2).forward && !thumbTo(-1, 0, cam, cam).forward)
    assert.deepEqual(thumbTo(0.2, 0.9, cam, cam + 1), { turn: 0, forward: false, back: true })
    assert.deepEqual(thumbTo(0.1, -0.1, cam, cam + 1), { turn: 0, forward: false, back: false })
  }
})
