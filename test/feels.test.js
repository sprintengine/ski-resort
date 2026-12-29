import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FEELS, stronger } from '../public/feels.js'
import { newSkier } from '../public/ski.js'
import { goes, measure, plain, ride } from '../tools/turns.js'

const at50 = Object.fromEntries(Object.keys(FEELS).map((f) => [f, measure(f, { speeds: [50] })[0]]))
test('the first one is the game as it is, which gives nobody another feel', () => {
  assert.equal(Object.keys(FEELS)[0], 'now')
  assert.equal(FEELS.now.ride, null)
  assert.equal(newSkier(0, 0, plain()).feel, undefined)
  for (const file of ['ski.js', 'main.js']) assert.ok(!readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8').includes("from './feels.js'"), `${file} is public and must not need it`)
})
test('every other one turns sooner than today when the stick is held, and loses less speed', () => {
  for (const [f, { hold, swap }] of Object.entries(at50)) {
    if (f === 'now') continue
    assert.ok(hold.skier < at50.now.hold.skier / 2, `${f}: ${hold.skier}`)
    assert.ok(swap.skier < at50.now.swap.skier / 2, `${f}: ${swap.skier}`)
    assert.ok(hold.left > at50.now.hold.left, `${f}: ${hold.left}`)
  }
})
test('the brake whips the skis round where a feel says so, and still stops whoever holds on to it', () => {
  const { riders, both, sooner } = at50
  assert.ok(riders.dab.turned > riders.dab.without + 25, JSON.stringify(riders.dab))
  assert.ok(both.dab.turned > sooner.dab.without)
  for (const [f, { hard, plough }] of Object.entries(at50)) assert.ok(hard.time < 2 && plough.time < 4, f)
  // It does not matter whether the brake or the stick comes first.
  const turned = (stick, brake) => goes(ride('riders', plain(), { seconds: 1, hands: (t) => ({ x: t > stick ? -1 : 0, brake: t > brake && t < 0.6 }) }))
  assert.ok(turned(0.1, 0) > 1 && turned(0, 0.1) > 1, `${turned(0.1, 0)} ${turned(0, 0.1)}`)
})
test('whoever goes on holding ends up across the hill, on either side, and nobody falls', () => {
  for (const f of Object.keys(FEELS).slice(1))
    for (const x of [-1, 1])
      for (const speed of [6, 14, 25]) {
        const me = ride(f, plain({ slope: 20 }), { speed, seconds: 6, hands: () => ({ x }) })
        assert.equal(me.fell, '')
        assert.ok(goes(me) * -x > 1.2 && goes(me) * -x < 1.7, `${f} ${x} ${speed}: ${goes(me)}`)
      }
})
test('they can be made sharper and softer', () => {
  assert.equal(stronger(null, 1.5), null)
  const { ride: r } = FEELS.both,
    more = stronger(r, 1.5)
  assert.ok(more.turn.bite > r.turn.bite && more.brake.rate > r.brake.rate && more.brake.last === r.brake.last)
  assert.ok(stronger(r, 0.5).turn.lead < r.turn.lead)
})
test('what is an imitation of another game says where it comes from', () => {
  for (const { name, from } of Object.values(FEELS)) assert.equal(/style$/.test(name), !!from, name)
})
