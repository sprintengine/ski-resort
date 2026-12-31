import assert from 'node:assert/strict'
import { test } from 'node:test'
import { big, energy, HIGHEST, lasts, loose, reach } from '../public/bank.js'
import { plain, ride } from '../tools/turns.js'

const deep = { deep: 1 },
  run = { deep: 0 },
  skid = (slide, snow = run, speed = 14) => energy({ speed, bend: 0.7, slide, snow }),
  // The most that a turn throws, with the way of skiing that the game has. `hands` are the stick and the brake.
  most = (hands, { speed = 14, snow = 'groomed' } = {}) => {
    let was = null,
      bend = 0,
      top = 0
    ride('riders', plain({ snow }), { speed, seconds: 1.5, hands: () => hands, each(me) {
      const v = Math.hypot(me.v.x, me.v.z),
        to = Math.atan2(me.v.x, me.v.z)
      if (was !== null) bend += (Math.atan2(Math.sin(to - was), Math.cos(to - was)) * 120 - bend) * (1 - Math.exp(-10 / 120))
      was = to
      top = Math.max(top, energy({ speed: v, bend, slide: me.side, snow: me }))
    } })
    return top
  }
test('skis that are only tipped over throw nothing, a big turn does, and the brake far more', () => {
  for (const snow of ['groomed', 'deep'])
    for (const speed of [8, 14, 20]) {
      const [little, half, full, brake] = [{ x: -0.3 }, { x: -0.5 }, { x: -1 }, { x: -1, brake: true }].map((hands) => most(hands, { speed, snow }))
      assert.ok(little < 0.025 && half < 0.025, `${snow} ${speed}: ${little} ${half}`)
      assert.ok(brake > 0.15 && brake > 1.5 * full, `${snow} ${speed}: ${full} ${brake}`)
      if (speed >= 14) assert.ok(full > 0.08, `${snow} ${speed}: ${full}`)
    }
})
test('going straight throws nothing, however deep the snow and however fast', () => {
  for (const snow of [run, deep]) for (const speed of [0, 5, 30]) assert.equal(energy({ speed, bend: 0, slide: 0, snow }), 0)
})
test('a harder skid, more speed and looser snow throw up more', () => {
  assert.ok(skid(7) > 2 * skid(4.5))
  assert.ok(skid(10, run, 20) > skid(7, run, 14))
  assert.ok(skid(6, deep) > skid(6) && skid(6) > skid(6, { deep: 0, slush: 1 }))
  assert.ok(skid(6, { deep: 0, ice: 1 }) < 0.05)
  assert.ok(loose({}) > 0)
})
test('the crowd turns gently, so only their hardest turns count, and by half', () => {
  const turn = { speed: 11, bend: 0.72, slide: 0, snow: run }
  assert.equal(big(turn), 0)
  assert.ok(big({ ...turn, crowd: true }) > 0.3 && big({ ...turn, crowd: true }) <= 0.5)
  assert.equal(big({ ...turn, bend: 0.3, crowd: true }), 0)
})
test('it never gets out of hand, and what goes higher takes longer', () => {
  assert.ok(energy({ speed: 45, bend: 3, slide: 30, snow: deep }) <= HIGHEST)
  assert.ok(reach(2) > reach(0.5) && reach(50) <= 4 && reach(0) < 0.5)
  assert.ok(lasts(2) > lasts(0.5) && lasts(0) > 0)
})
