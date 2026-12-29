import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atMost, FALL, HARDEST, judge, meet, peace, queued, REACH } from '../public/contact.js'

let seed = 5
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const body = (x, z, vx, vz) => ({ x, z, vx, vz })

test('what one of them loses the other one gets, and neither is faster than both were together', () => {
  let met = 0
  for (let i = 0; i < 10000; i++) {
    const a = body(0, 0, rnd() * 40 - 20, rnd() * 40 - 20),
      b = body(rnd() * 3 - 1.5, rnd() * 3 - 1.5, rnd() * 40 - 20, rnd() * 40 - 20),
      hit = meet(a, b, 0.05)
    if (!hit) continue
    met++
    assert.ok(Math.abs(hit.a[0] + hit.b[0]) < 1e-9 && Math.abs(hit.a[1] + hit.b[1]) < 1e-9)
    const energy = (o, d = [0, 0]) => (o.vx + d[0]) ** 2 + (o.vz + d[1]) ** 2
    assert.ok(energy(a, hit.a) + energy(b, hit.b) <= energy(a) + energy(b) + 1e-6)
    assert.ok(Math.abs(Math.hypot(...hit.n) - 1) < 1e-9 && Number.isFinite(hit.close))
  }
  assert.ok(met > 1000)
})
test('nobody jumps through anybody, however late the frame is', () => {
  for (const dt of [0.004, 0.016, 0.05]) {
    let hit = null
    for (let z = -5; z < 5 && !hit; z += 30 * dt) hit = meet(body(0.2, z, 0, 30), body(0, 0, 0, 0), dt)
    assert.ok(hit && hit.close > 28, `${dt}`)
    assert.ok(hit.b[1] > 10 && hit.a[1] < -10, 'the one is pushed on and the other one stopped')
  }
})
test('those who part, or pass with room, do not touch', () => {
  assert.equal(meet(body(0, 0, 0, -5), body(0, 2, 0, 5), 0.05), null)
  assert.equal(meet(body(0, 0, 0, 20), body(REACH + 0.05, 0.4, 0, 0), 0.05), null)
  const out = meet(body(0, 0, 0, -5), body(0, 0.5, 0, 5), 0.05)
  assert.equal(out.close, 0, 'whoever is inside somebody and on the way out is only pushed')
  assert.deepEqual([out.a, out.b], [[0, 0], [0, 0]])
  const same = meet(body(0, 0, 0, 0), body(0, 0, 0, 0), 0.02)
  assert.ok(same.deep > 0.9 && Number.isFinite(same.n[0]))
})
test('a brush, a stagger and a fall', () => {
  assert.deepEqual([1, 2.4, 3, 4.9, 5.1, 30].map(judge), ['brush', 'brush', 'stagger', 'stagger', 'fall', 'fall'])
  // Past somebody's shoulder at 12 metres a second is a real hit, and a metre is free.
  assert.ok(meet(body(0, 0, 0, 20), body(0.8, 1, 0, 8), 0.2).close > FALL)
  assert.equal(meet(body(0, 0, 0, 20), body(1, 1, 0, 8), 0.2), null)
})
test('nobody is knocked over as soon as they come or get up, over and over, or while they stand there', () => {
  const p = peace()
  assert.ok(p.over(0))
  p.came(0)
  assert.ok(!p.over(5.9) && p.over(6))
  p.rose(10)
  assert.ok(!p.over(13.9) && p.over(14))
  p.met(20, 7)
  assert.ok(p.knows(49, 7) && !p.knows(51, 7) && !p.knows(21, 8))
  p.forget(7)
  assert.ok(!p.knows(21, 7))
  for (const t of [100, 120, 140]) {
    assert.ok(p.over(t))
    p.fell(t)
  }
  assert.ok(!p.over(199) && p.over(200), 'three in a minute, and then a minute of peace')
  for (const t of [300, 340, 380]) p.fell(t)
  assert.ok(p.over(381), 'three in more than a minute are nothing')
  for (let i = 0; i < 40; i++) p.step(0.1, 0.5)
  assert.ok(p.still)
  p.step(0.1, 4)
  assert.ok(!p.still)
})
test('nobody can say that they threw you off the mountain', () => {
  assert.deepEqual(atMost(3, -4), [3, -4])
  assert.ok(Math.abs(Math.hypot(...atMost(39.9, 39.9)) - HARDEST) < 1e-9)
  assert.deepEqual(atMost(0, 0, 6), [0, 0])
})
test('whoever knocks over several at once tells of them one after another, and never of what is long past', () => {
  const said = [],
    news = queued((m) => said.push([m, +t.toFixed(1)]))
  let t = 10
  for (const m of 'abcd') news.add(t, m)
  for (; t < 20; t += 0.1) news.step(t)
  assert.deepEqual(said.map(([m]) => m).join(''), 'abc')
  for (let i = 1; i < said.length; i++) assert.ok(said[i][1] - said[i - 1][1] > 1, 'the server takes one a second')
})
test('somebody whose place is not a number touches nobody, so it does not spread', () => {
  for (const b of [body(NaN, NaN, 0, 0), body(0, 0.5, NaN, NaN)]) assert.equal(meet(body(0, 0, 0, 5), b, 1 / 60), null)
  assert.ok(meet(body(0, 0, 0, 5), body(0, 0.5, 0, 0), 1 / 60))
})
