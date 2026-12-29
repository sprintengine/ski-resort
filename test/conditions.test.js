import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, EVENING, hourAt, NIGHT } from '../public/clock.js'
import { gives, settleTo, skiedAt, SNOW, snowAt, wordFor } from '../public/conditions.js'
import { freeze, frozenBy, thaw } from '../public/frost.js'
import { glaze } from '../public/glaze.js'
import { scrape } from '../public/scrape.js'
import { newSkier, step } from '../public/ski.js'

const at = (day, hour) => day * (DAY + NIGHT) + ((hour - 8) / 9) * DAY
test('what has melted on a mild day freezes again, and is ice until the next morning is over', () => {
  const words = (d) => [8.5, 13.5, 16.9, 19].map((h) => wordFor(snowAt(h > 17 ? at(d, 17) + ((h - 17) / 4) * EVENING : at(d, h))))
  assert.deepEqual(words(0), ['groomed', 'soft', 'icy', 'icy'])
  assert.deepEqual(words(1), ['icy', 'soft', 'icy', 'icy'])
  assert.deepEqual(words(2), ['icy', 'good', 'skied', 'skied'], 'a day that stays cold hardly freezes again')
  assert.deepEqual(words(3), ['fresh', 'good', 'skied', 'skied'], 'and new snow covers it')
  assert.equal(wordFor(snowAt(at(0, 8.5), 1)), 'icy', 'somebody alone may begin on another day')
})
test('the snow never changes at once, not even at midnight or at the end of the night', () => {
  let last = snowAt(0)
  for (let s = 5; s < 5 * (DAY + NIGHT); s += 5) {
    const now = snowAt(s)
    for (const k of ['fresh', 'hard', 'soft', 'skied']) {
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
const part = (snow, slope, run, trod) => {
  let on = 0
  for (let x = 0; x < 600; x += 5) for (let z = 0; z < 600; z += 5) on += frozenBy(glaze(x, z, slope, run, trod), freeze(snow)) > 0.5
  return on / 120 ** 2
}
const good = { fresh: 0, hard: 0 },
  fresh = { fresh: 1, hard: 0 },
  icy = { fresh: 0, hard: 1 }
test('ice lies on the steepest snow and in the villages, and only when it is cold and has not snowed', () => {
  for (const [slope, run, trod] of [
    [0.6, 1, 0],
    [0.05, 0, 1],
  ]) {
    const [a, b, c] = [fresh, good, icy].map((s) => part(s, slope, run, trod))
    assert.ok(a === 0 && b === 0 && c > 0.2 && c < 0.45, `${a} ${b} ${c}`)
  }
  assert.equal(part(icy, 0.3, 1, 0), 0, 'an ordinary run has none on a cold day either')
  assert.equal(part(icy, 0.6, 0, 0), 0, 'and deep snow never')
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
test('slush lies where ice does on a cold day, and never on good, new or frozen snow', () => {
  const lies = (snow) => frozenBy(0.8, thaw(snow))
  assert.ok(lies({ soft: 1 }) > 0.99 && frozenBy(0, thaw({ soft: 1 })) === 0)
  for (const s of [good, fresh, icy]) assert.equal(lies(s), 0)
})
test('slush slows you down and takes longer to turn in, and nobody gets stuck in it', () => {
  const world = (on) => ({ ...slope({ fresh: 0, hard: 0, soft: on }), slush: () => on }),
    goes = (on, input, seconds, v = 12) => {
      const me = newSkier(0, 0, world(on))
      me.v.set(0, -v / 4, v)
      for (let t = 0; t < seconds; t += 1 / 120) step(me, { turn: 0, ...input }, world(on), 1 / 120)
      return me
    }
  assert.ok(goes(1, {}, 3).v.length() < goes(0, {}, 3).v.length() - 0.8)
  const [wet, dry] = [1, 0].map((on) => Math.abs(goes(on, { turn: 0.45 }, 1).yaw))
  assert.ok(wet < 0.75 * dry && wet > 0.3 * dry, `${wet} and ${dry}`)
  const flat = { height: () => 0, normal: () => [0, 1, 0], piste: () => 1, wall: () => null, snow: { fresh: 0, hard: 0, soft: 1 }, slush: () => 1 },
    me = newSkier(0, 0, flat)
  for (let t = 0; t < 6; t += 1 / 120) step(me, { turn: 0, forward: true }, flat, 1 / 120)
  assert.ok(me.v.length() > 2, `${me.v.length()} on the flat`)
})
test('the scraping on ice is hard and high, and stays within bounds', () => {
  const d = scrape(24000)
  let loud = 0,
    low = 0,
    slow = 0
  for (const v of d) {
    assert.ok(Math.abs(v) <= 1)
    slow += (v - slow) * 0.12 // what is left below about 500 hertz
    loud += v * v
    low += slow * slow
  }
  assert.ok(low < 0.1 * loud, `${low / loud} of it is dull`)
})
test('runs are groomed in the morning, skied out by the evening, and groomed again after the night', () => {
  const day = [8, 10, 13, 16.6, 22].map(skiedAt)
  assert.ok(day[0] === 0 && day[1] > 0.05 && day[1] < day[2] && day[2] < day[3] && day[3] === 1 && day[4] === 1, `${day}`)
  assert.equal(skiedAt(31.5), 0)
})
test('a skied out run is a little slower and holds less than a groomed one, and gives way more under the skis', () => {
  const speed = (s) => goes(s, {}, 4).v.length(),
    round = (s) => goes(s, { turn: 0.45 }, 1.5).p.x
  assert.ok(speed(SNOW.skied) < speed(SNOW.groomed) - 0.1 && speed(SNOW.skied) > speed(SNOW.groomed) * 0.9, `${speed(SNOW.skied)} and ${speed(SNOW.groomed)}`)
  assert.ok(round(SNOW.skied) < round(SNOW.groomed) && round(SNOW.skied) > 0.85 * round(SNOW.groomed), `${round(SNOW.skied)} and ${round(SNOW.groomed)}`)
  assert.ok(gives(SNOW.icy) < gives(SNOW.groomed) && gives(SNOW.groomed) < gives(SNOW.skied) && gives(SNOW.skied) < 0.02)
})
