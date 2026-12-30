import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AHEAD, energy, HIGHEST, lasts, lead, leader, loose, reach } from '../public/bank.js'

const deep = { deep: 1 },
  round = (speed, radius, more = {}) => energy({ speed, bend: speed / radius, slide: 0, snow: deep, ...more }).out
test('the snow flies higher with the speed, and more than in step with it', () => {
  const [slow, middle, fast] = [5, 10, 20].map((v) => round(v, 18))
  assert.ok(slow < 0.1, `${slow}`)
  assert.ok(middle > 3 * slow && fast > 2 * middle, `${slow} ${middle} ${fast}`)
})
test('a tighter turn, a harder skid and looser snow throw up more', () => {
  assert.ok(round(14, 12) > round(14, 24))
  const skid = (slide, snow = deep) => energy({ speed: 14, bend: 0, slide, snow }).out
  assert.ok(skid(6) > 2 * skid(3))
  assert.ok(skid(6) > skid(6, { deep: 0 }) && skid(6, { deep: 0 }) > skid(6, { deep: 0, slush: 1 }))
  assert.ok(skid(6, { deep: 0, ice: 1 }) < 0.05)
  assert.ok(loose({}) > 0)
})
test('going straight only parts deep snow, and standing still does nothing', () => {
  const straight = energy({ speed: 14, bend: 0, slide: 0, snow: deep })
  assert.equal(straight.out, 0)
  assert.ok(straight.bow > 0.05 && straight.bow < 0.3)
  assert.equal(energy({ speed: 14, bend: 0, slide: 0, snow: { deep: 0 } }).bow, 0)
  assert.deepEqual(energy({ speed: 0, bend: 2, slide: 0, snow: deep }), { out: 0, bow: 0 })
})
test('it never gets out of hand, and what goes higher takes longer', () => {
  assert.ok(energy({ speed: 45, bend: 3, slide: 30, snow: deep }).out <= HIGHEST)
  assert.ok(reach(2) > reach(0.5) && reach(50) <= 4 && reach(0) < 0.5)
  assert.ok(lasts(2) > lasts(0.5) && lasts(0) > 0)
})
test('whoever skis in front stays there, turns both ways, and never moves by a jump', () => {
  for (const speed of [4, 12, 25]) {
    const o = leader(3, AHEAD)
    let z = 0,
      left = 0,
      right = 0
    for (let k = 0; k < 1200; k++) {
      const { x, z: before } = o
      z += speed / 60
      lead(o, 1 / 60, speed, o.z - z)
      assert.ok(Math.hypot(o.x - x, o.z - before) < 0.7)
      if (k < 300) continue
      assert.ok(o.z - z > 4 && o.z - z < 16, `${speed}: ${o.z - z}`)
      left = Math.min(left, o.x - o.mid)
      right = Math.max(right, o.x - o.mid)
    }
    assert.ok(left < -0.4 && right > 0.4, `${speed}: ${left} ${right}`)
  }
  const still = leader(0, 10)
  lead(still, 1 / 60, 0, 40)
  assert.ok(still.speed >= 0 && Number.isFinite(still.yaw))
})
