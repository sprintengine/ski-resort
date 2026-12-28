import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passes, raised, seatAt, SITS } from '../public/boarding.js'
import { due, FOUR, gateAt, LANES, lane, PACE, spot, STANDS } from '../public/queue.js'
import { KINDS, lanes, loop, route } from '../public/ropeway.js'

const way = route({ kind: 'chair', name: 'Test', points: [[0, 0, 0], [0, 120, -700]], pylons: [] }, (x, z) => -z * 0.17), // prettier-ignore
  carriers = loop(way),
  both = lanes(way, null),
  bend = Math.PI * KINDS.chair.side
const FULL = Array.from({ length: 20 }, (_, i) => 35 + i) // a queue with somebody for every chair
const SEAT = FOUR.seat
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// Where a place is for somebody who looks from a chair: to its right, and behind it.
const seen = (c, x, z) => {
  const turn = Math.atan2(-c.fx, -c.fz) + c.a,
    [dx, dz] = [x - c.x, z - c.z]
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)]
}

test('no chair goes through anybody who walks to the seat or stands there', () => {
  for (const [l, all] of both.flatMap((l) => [[l, FULL], [l, []]])) // prettier-ignore
    for (let left = 3; left > 0; left -= 0.01) {
      const at = spot(l, due(l, 40, 40 - left, all)),
        ran = (carriers.count(0) * -1 + 40 - left) / PACE
      for (let i = 0; i < carriers.n; i++) {
        const c = carriers.carrier(i, ran)
        if (Math.hypot(c.x - at.x, c.z - at.z) > 8) continue
        const [u, v] = seen(c, at.x, at.z),
          inside = Math.abs(u) < 1.46 + 0.2 && v > -0.3 - 0.12 && v < 0.55 + 0.2
        assert.ok(!inside, `${left.toFixed(2)} chairs before theirs they are at ${u.toFixed(2)}, ${v.toFixed(2)} of a chair`)
      }
    }
})
test('they stand right in front of their own seat when it comes, and go down onto it without a jump', () => {
  for (const l of both) {
    const ran = (carriers.count(0) * -1 + 40) / PACE,
      mine = carriers.carrier(carriers.chairFor(40), ran + 1e-3),
      at = spot(l, 0),
      [u, v] = seen(mine, at.x, at.z)
    assert.equal(mine.ticket, 40)
    assert.ok(Math.abs(u - SEAT * l.side) < 0.02 && Math.abs(v + STANDS) < 0.03, `${u}, ${v}`)
    assert.ok(Math.abs(wrap(at.yaw - Math.atan2(mine.fx, mine.fz))) < 0.01, 'and look up the rope')
  }
  let was = seatAt(SEAT, 0, -3.2)
  assert.deepEqual(was.at, [SEAT, -3.2, -STANDS])
  for (let t = 0; t < 1; t += 1 / 60) {
    const is = seatAt(SEAT, t, -3.2)
    assert.ok(Math.hypot(...is.at.map((v, i) => v - was.at[i])) < 0.02 && is.sit >= was.sit && is.sit - was.sit < 0.06)
    was = is
  }
  assert.deepEqual([was.sit, ...was.at], [1, SEAT, SITS.y, SITS.z])
})
test('the bar is up at both stations and down on the way', () => {
  const run = way.whole,
    whole = 2 * (run + bend)
  for (const d of [0, 2.4, 5, run - 2, run, run + bend, whole - 1]) assert.equal(raised(d, run, bend), 1, `at ${d}`)
  for (let d = 14; d < run - 21; d += 5) assert.equal(raised(d, run, bend), 0, `at ${d}`)
  let was = raised(whole - 0.1, run, bend)
  for (let d = 0; d < whole; d += 0.1) {
    const up = raised(d, run, bend)
    assert.ok(Math.abs(up - was) < 0.04)
    was = up
  }
})
test('people turn as they walk, and never all at once', () => {
  for (const l of [...both, ...LANES])
    for (let s = 0.02, was = spot(l, 0); s < l.far.at(-1); s += 0.02) {
      const at = spot(l, s)
      assert.ok(Math.abs(wrap(at.yaw - was.yaw)) < 0.07, `${wrap(at.yaw - was.yaw)} at ${s}`)
      assert.ok(Math.hypot(at.x - was.x, at.z - was.z) < 0.03, `at ${s}`)
      was = at
    }
})
test('whoever waits stands clear of the closed gate, and it is open when they go through', () => {
  const l = lane(-1)
  const at = (left) => due(l, 40, 40 - left, FULL)
  assert.ok(at(2.99999) - gateAt(l) > 0.7)
  for (let left = 3; left > 2; left -= 0.01) if (Math.abs(at(left) - gateAt(l)) < 0.5) assert.ok(passes(l, at(left), true), `${at(left) - gateAt(l)}`)
  assert.ok(!passes(l, at(3), false) && !passes(l, at(1), true))
})
