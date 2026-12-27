import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, hourAt, NIGHT } from '../public/clock.js'
import { settleTo, snowAt, wordFor } from '../public/conditions.js'
import { freeze, frozenBy } from '../public/frost.js'
import { glaze } from '../public/glaze.js'
import { newSkier, step } from '../public/ski.js'

const at = (day, hour) => day * (DAY + NIGHT) + ((hour - 8) / 9) * DAY
test('there are mornings with good, with new and with icy snow, and every late afternoon freezes', () => {
  assert.deepEqual([0, 1, 2, 3].map((d) => wordFor(snowAt(at(d, 9.5)))), ['good', 'fresh', 'icy', 'good'])
  for (const d of [0, 1, 2]) assert.deepEqual([13.5, 16.9].map((h) => wordFor(snowAt(at(d, h)))), ['good', 'icy'])
  assert.equal(wordFor(snowAt(at(0, 9.5), 1)), 'fresh', 'somebody alone may begin on another day')
})
test('the snow never changes at once, not even at midnight or at the end of the night', () => {
  let last = snowAt(0)
  for (let s = 5; s < 4 * (DAY + NIGHT); s += 5) {
    const now = snowAt(s)
    for (const k of ['fresh', 'hard']) {
      assert.ok(now[k] >= 0 && now[k] <= 1)
      assert.ok(Math.abs(now[k] - last[k]) < 0.06, `${k} at ${hourAt(s)}`)
    }
    last = now
  }
  const snow = settleTo({ fresh: 0, hard: 0 }, { fresh: 0, hard: 1 }, 1)
  assert.ok(snow.hard > 0 && snow.hard < 0.02)
  assert.equal(settleTo(snow, { fresh: 1, hard: 0 }, 1, true).fresh, 1)
})
// How much of a slope or a road is ice.
const part = (snow, slope, run, trod, prepared) => {
  let on = 0
  for (let x = 0; x < 600; x += 5) for (let z = 0; z < 600; z += 5) on += frozenBy(glaze(x, z, slope, run, trod), freeze(snow, prepared)) > 0.5
  return on / 120 ** 2
}
const good = { fresh: 0, hard: 0 },
  fresh = { fresh: 1, hard: 0 },
  icy = { fresh: 0, hard: 1 }
test('ice lies on steep snow and in the villages, more of it when it is cold and hardly any under new snow', () => {
  for (const [slope, run, trod] of [
    [0.6, 1, 0],
    [0.05, 0, 1],
  ]) {
    const [a, b, c] = [fresh, good, icy].map((s) => part(s, slope, run, trod))
    assert.ok(a < 0.05 && b > 0.08 && b < 0.35 && c > 0.3 && c < 0.65, `${a} ${b} ${c}`)
  }
  assert.equal(part(good, 0.25, 1, 0), 0, 'an ordinary run has none on a good day')
  assert.equal(part(icy, 0.05, 1, 0), 0, 'nor a flat one on a cold day')
  assert.equal(part(icy, 0.6, 0, 0), 0, 'and deep snow never')
  assert.equal(part(icy, 0.6, 1, 0, true), 0, 'and no timed run in a valley')
})
const slope = (snow) => {
  const l = 1 / Math.hypot(0.25, 1)
  return { height: (x, z) => -0.25 * z, normal: () => [0, l, 0.25 * l], piste: () => 1, wall: () => null, snow }
}
const goes = (snow, input, seconds = 3) => {
  const me = newSkier(0, 0, slope(snow))
  me.v.set(0, -3, 12)
  for (let t = 0; t < seconds; t += 1 / 120) step(me, { turn: 0, ...input }, slope(snow), 1 / 120)
  return me
}
test('icy snow is faster and turns and brakes less, and new snow is slower', () => {
  const speed = (s, input, seconds) => goes(s, input, seconds).v.length()
  assert.ok(speed(icy, {}) > speed(good, {}) && speed(good, {}) > speed(fresh, {}) + 0.3)
  assert.ok(speed(icy, { back: true }, 1) > speed(good, { back: true }, 1))
  const round = (s) => goes(s, { turn: 0.45 }, 1.5).p.x
  assert.ok(round(icy) < 0.95 * round(good), `${round(icy)} and ${round(good)}`)
})
