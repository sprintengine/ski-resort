import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, face, hourAt, liftOpen, liftSeconds, NIGHT } from '../public/clock.js'
test('the day runs from 8:00 to 17:00 and the night brings the morning back', () => {
  assert.equal(hourAt(0), 8)
  assert.equal(hourAt(DAY), 17)
  assert.ok(Math.abs(hourAt(DAY + NIGHT - 0.001) - 8) < 0.01)
  assert.equal(face(hourAt(DAY / 2)), '12:30')
})
test('the lift shuts after the last chair and opens in the morning', () => {
  assert.ok(liftOpen(500))
  assert.ok(!liftOpen(590))
  assert.ok(liftOpen(DAY + NIGHT))
})
test('the chairs stand still at night and never jump', () => {
  assert.equal(liftSeconds(700), liftSeconds(760))
  for (let s = 0; s < 1700; s++) {
    const d = liftSeconds(s + 1) - liftSeconds(s)
    assert.ok(d >= 0 && d <= 1.0001, `${s}: ${d}`)
  }
})
