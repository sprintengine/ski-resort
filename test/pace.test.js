import assert from 'node:assert/strict'
import { test } from 'node:test'
import { counter, pacer, dotsFor } from '../public/pace.js'

// How many pictures a second are drawn on a screen that shows `screen` of them, whose clock is up to 1 ms out.
function drawn(screen, limit, seconds = 20) {
  const now = pacer()
  let n = 0,
    seed = 1
  for (let i = 0; i < screen * seconds; i++) {
    seed = (seed * 16807) % 2147483647
    if (now((i * 1000) / screen + (seed / 2147483647) * 2 - 1, limit)) n++
  }
  return n / seconds
}
test('any limit comes out right on any screen', () => {
  for (const screen of [60, 75, 120, 144, 240])
    for (const limit of [15, 30, 60, 120, 144, 0]) {
      const want = Math.min(limit || screen, screen),
        got = drawn(screen, limit)
      assert.ok(Math.abs(got - want) <= want * 0.02 + 0.05, `${limit} on ${screen} gives ${got}`)
    }
})
test('after a wait no picture is owed, and a clock that is put back does not stop it', () => {
  const now = pacer()
  assert.ok(now(0, 60) && now(5000, 60))
  assert.ok(!now(5004, 60))
  assert.ok(now(100, 60), 'the clock was put back')
  assert.ok(now(1000, 15) && !now(1005, 15))
  assert.ok(now(1010, 144), 'a higher limit counts at once')
})
test('the pictures of a second are counted as they come, and a wait does not count', () => {
  const at = counter(),
    told = []
  let now = 0
  const draw = (n, gap) => {
    for (let i = 0; i < n; i++) told.push(at((now += gap)))
    return told.splice(0).filter((r) => r !== undefined)
  }
  assert.deepEqual(draw(129, 1000 / 64), [64, 64, 64, 64])
  assert.deepEqual(draw(32, 1000 / 32), [32, 32])
  assert.deepEqual(draw(2, 700), [1, 1], 'a picture that takes long is a low rate')
  now += 60000
  assert.deepEqual(draw(65, 1000 / 64), [64, 64], 'the minute away is left out')
  now = 0
  assert.deepEqual(draw(65, 1000 / 64), [64, 64], 'and so is a clock that was put back')
})
test('the resolution is a part of the screen, and never more than 4K', () => {
  assert.equal(dotsFor('auto', 1.25, 2, 1280, 720), 1.25)
  assert.equal(dotsFor(50, 1.25, 2, 1280, 720), 1)
  const k = dotsFor(150, 1, 2, 2560, 1440)
  assert.ok(Math.abs(k * k * 2560 * 1440 - 8.3e6) < 1)
})
test('a screen that is a little faster than the limit loses no picture', () => {
  for (const [screen, limit] of [[144.05, 144], [143.9, 144], [60.02, 60]]) {
    const now = pacer()
    let left = 0
    for (let i = 0; i < screen * 60; i++) if (!now((i * 1000) / screen, limit) && i > 400) left++
    assert.equal(left, 0, `${limit} on ${screen}`)
  }
})
