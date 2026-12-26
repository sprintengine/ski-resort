import assert from 'node:assert/strict'
import { test } from 'node:test'
import { begin, LADDER, load, look, lost, probed, save } from '../public/headroom.js'
import { LOOK, QUALITY } from '../public/quality.js'

const at = (tier, sharp) => LADDER.findIndex((s) => s.tier === tier && s.sharp === sharp)
// Plays on a device that needs `need(step, seconds)` seconds for a frame, on a screen that shows `screen` a second. A picture that
// is not ready waits for the next time that the screen is.
function play(s, seconds, need, { screen = 60, quiet = () => true, limit = 60 } = {}) {
  const seen = []
  for (let t = 0; t < seconds; t += LOOK) {
    const cost = need(s.at, t),
      gap = Math.max(1 / limit, Math.ceil(cost * screen - 1e-6) / screen)
    s = look(s, { gap, dt: LOOK, limit, quiet: quiet(t), cost: () => cost })
    seen.push(s.at)
  }
  return { s, seen }
}
const changes = (a) => a.filter((v, i) => i && v !== a[i - 1]).length

test('each step of the ladder shows more than the one before it, and is a tier that there is', () => {
  const tiers = Object.keys(QUALITY)
  LADDER.forEach((s, i) => {
    assert.ok(tiers.includes(s.tier))
    if (i) assert.ok(tiers.indexOf(s.tier) > tiers.indexOf(LADDER[i - 1].tier) || s.sharp > LADDER[i - 1].sharp)
  })
})
test('a new device begins low, and the first pictures say a little more', () => {
  assert.equal(begin(null).at, at('phone', 1.5))
  assert.equal(probed(begin(null), 5).at, at('low', 1.75))
  assert.equal(probed(begin(null), 10).at, at('phone', 1.5))
  assert.equal(probed(begin(null), 30).at, at('phone', 1.25))
})
test('a fast one climbs to the top, but not in the first seconds', () => {
  const { seen } = play(begin(null), 180, () => 0.006)
  assert.equal(seen[3], at('phone', 1.5), 'nothing changes while the player gets going')
  assert.equal(seen.at(-1), LADDER.length - 1)
  assert.equal(changes(seen), LADDER.length - 1 - at('phone', 1.5), 'one step at a time')
})
test('a slow one goes down at once', () => {
  const { seen } = play(begin(null), 60, () => 0.05)
  assert.equal(seen[0], at('phone', 1.25))
  assert.equal(seen.at(-1), 0)
})
test('one that can do so much and no more stays there', () => {
  const { s, seen } = play(begin(null), 1200, (i) => 0.01 + 0.0025 * i)
  assert.equal(seen.at(-1), 2)
  assert.ok(changes(seen) <= 8, `${seen}`) // two tries, and one more after 5 minutes and after 10
  assert.equal(s.held, 2)
})
test('the mountain only changes when nobody is looking at it, and the dots at any time', () => {
  const { seen } = play(begin(null), 300, () => 0.006, { quiet: () => false })
  assert.equal(seen.at(-1), at('phone', 1.75))
  const then = play(begin(null), 300, () => 0.006, { quiet: (t) => t > 200 })
  assert.equal(LADDER[then.seen[Math.floor(190 / LOOK)]].tier, 'phone')
  assert.ok(LADDER[then.seen.at(-1)].tier !== 'phone')
  // Something that can hardly be played does not wait.
  const s = { ...begin(null), at: at('low', 1.75), time: 100 }
  assert.equal(play(s, 4, () => 0.045, { quiet: () => false }).s.at, at('hand', 1.75))
})
test('a phone that saves its battery shows 30 pictures a second, and that is not its fault', () => {
  const { s, seen } = play(begin(null), 60, () => 0.008, { screen: 30 })
  assert.ok(s.half)
  assert.ok(seen.every((v, i) => !i || v >= seen[i - 1]), 'it never goes down')
  const later = play(s, 10, () => 0.008).s
  assert.ok(!later.half, 'and it notices when that is over')
})
test('a slow card that gives 30 pictures a second is still found', () =>
  assert.ok(play(begin(null), 20, () => 0.025).s.at < begin(null).at))
test('a screen of 120 is not asked to be filled', () =>
  assert.equal(play(begin(null), 300, () => 0.012, { screen: 120 }).s.at, LADDER.length - 1))
test('a device that gets hot goes down a step and does not try again', () => {
  const { s } = play(begin(null), 900, (_, t) => (t < 320 ? 0.012 : 0.03))
  assert.ok(s.hot)
  assert.ok(s.top < LADDER.length - 1)
})
const store = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v) })
test('it begins one step below what held the last time', () => {
  const box = store(),
    s = play(begin(null), 400, () => 0.006).s
  save(box, s, false)
  assert.equal(begin(load(box, 1000)).at, s.held - 1)
  assert.equal(load(store({ device: '{"v":2' }), 0), null)
  assert.equal(load(store(), 0), null)
  assert.equal(load(store({ device: '{"v":1,"held":1}' }), 0), null, 'the steps were other ones then')
})
test('a page that was thrown out comes back low, and never tries the richest again for a while', () => {
  const box = store(),
    s = play(begin(null), 400, () => 0.006).s
  save(box, s, true)
  const back = begin(load(box, 1000))
  assert.equal(back.at, at('phone', 1.5))
  assert.equal(LADDER[back.top].tier, 'low')
  save(box, back, false, 1000)
  assert.equal(begin(load(box, 2000)).top, back.top)
  assert.equal(begin(load(box, 1000 + 15 * 864e5)).top, LADDER.length - 1)
})
test('a card that was taken away comes back with one tier less', () => {
  const s = lost({ ...begin(null), at: at('medium', 2) })
  assert.equal(LADDER[s.at].tier, 'low')
  assert.equal(LADDER[s.top].tier, 'low')
  assert.equal(lost(begin(null)).at, 0)
  const box = store()
  save(box, lost(begin(null)), true, 1000)
  assert.equal(play(begin(load(box, 2000)), 300, () => 0.006).seen.at(-1), at('phone', 1.5), 'nobody is kept on the plainest one')
})
test('a page that is thrown out again and again gets less each time, but never the plainest', () => {
  const box = store()
  save(box, begin(null), true)
  const tops = [1, 2, 3, 4, 5].map((n) => {
    const s = begin(load(box, n))
    save(box, s, true, n)
    return s.top
  })
  assert.deepEqual(tops, [6, 5, 4, 3, 2])
})
test('a phone on 30 that needs too long for 60 is not left with the plainest picture', () => {
  const { s, seen } = play(begin(null), 200, () => 0.018, { screen: 30 })
  assert.ok(s.half)
  assert.equal(seen.at(-1), LADDER.length - 1)
  const slow = play(begin(null), 600, (i) => 0.022 + 0.004 * i)
  assert.equal(slow.seen.at(-1), 2, 'and one that is only slow gets what it can do at 30')
})
test('a phone that starts to save its battery is not taken for a hot one', () => {
  const cool = play(begin(null), 400, () => 0.008).s,
    { s } = play(cool, 60, () => 0.008, { screen: 30 })
  assert.ok(s.half && !s.hot)
  assert.equal(s.at, cool.at)
})
test('heat is forgotten by the next day', () => {
  const { s } = play({ ...begin({ top: 5 }) }, 900, (_, t) => (t < 320 ? 0.012 : 0.03)),
    box = store()
  assert.ok(s.hot && s.top < 5)
  save(box, s, false, 1000)
  assert.equal(load(box, 2000).top, 5)
})
test('a step that was too much twice, in two bad moments, is tried again later', () => {
  const { seen } = play(begin(null), 900, (i, t) => (t < 120 && i > 2 ? 0.025 : 0.008))
  assert.equal(seen.at(-1), LADDER.length - 1)
})
