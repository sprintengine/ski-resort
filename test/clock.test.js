import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, EVENING, face, hourAt, LATE, liftOpen, liftSeconds, NIGHT, START } from '../public/clock.js'
test('the day runs from 8:00 to 17:00 and the night brings the morning back', () => {
  assert.equal(hourAt(0), 8)
  assert.equal(hourAt(DAY), 17)
  assert.ok(Math.abs(hourAt(DAY + NIGHT - 0.001) - 8) < 0.01)
  assert.ok(Math.abs(hourAt(DAY + EVENING - 0.001) - LATE) < 0.01 && Math.abs(hourAt(DAY + EVENING) - LATE) < 0.01)
  assert.equal(face(hourAt(DAY + EVENING / 2)), '19:00', 'the evening is long enough to ski in')
  assert.equal(face(hourAt(DAY / 2)), '12:30')
  assert.equal(face(hourAt(START)), '9:30')
  assert.ok(DAY >= 40 * 60, 'there is time for several runs in a day')
})
test('the lift shuts after the last chair and opens in the morning', () => {
  assert.ok(liftOpen(DAY * 0.9))
  assert.ok(!liftOpen(DAY * 0.98))
  assert.ok(liftOpen(DAY + NIGHT))
})
test('the chairs stand still at night and never jump', () => {
  assert.equal(liftSeconds(DAY + NIGHT - 18), liftSeconds(DAY + NIGHT - 2))
  for (let s = 0; s < 2.2 * (DAY + NIGHT); s++) {
    const d = liftSeconds(s + 1) - liftSeconds(s)
    assert.ok(d >= 0 && d <= 1.0001, `${s}: ${d}`)
  }
})
