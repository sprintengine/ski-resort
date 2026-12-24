import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, NIGHT, liftSeconds } from '../public/clock.js'
import { due, gateAt, lane, PACE, people, spot, ticketFor, whereIs } from '../public/queue.js'

const none = new Set()
const chairAt = (sec) => liftSeconds(sec) * PACE
const waiting = (sec, side = -1) => people(chairAt(sec), side, none).filter((c) => c.ticket > chairAt(sec))
test('the queue is short at eight and long at noon, and it clears after the last lift', () => {
  assert.ok(waiting(30).length < 5)
  assert.ok(waiting(300).length > 6, String(waiting(300).length))
  assert.equal(waiting(DAY + 60).length, 0)
  assert.ok(waiting(DAY + NIGHT + 300).length > 6, 'and it all happens again the next day')
})
test('nobody shares a chair with someone from their own lane, or stands on anybody', () => {
  for (let sec = 100; sec < 560; sec += 3.7)
    for (const side of [-1, 1]) {
      const l = lane(side),
        now = chairAt(sec),
        all = waiting(sec, side)
      assert.equal(new Set(all.map((c) => c.ticket)).size, all.length)
      const s = all.map((c) => whereIs(l, c, now)).sort((a, b) => a - b)
      for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] > 0.9 || s[i] > 40, `${s[i - 1]} and ${s[i]} at ${sec}`)
    }
})
test('a player waits behind those ahead, and whoever comes later waits behind the player', () => {
  const l = lane(-1),
    now = chairAt(300),
    s = 30,
    before = people(now, -1, none),
    mine = ticketFor(l, s, now, before, none)
  for (const c of before) if (c.ticket > now && whereIs(l, c, now) < s) assert.ok(c.ticket < mine)
  const after = people(now + 3, -1, new Set([-mine]))
  assert.ok(!after.some((c) => c.ticket === mine))
  assert.ok(mine - now < 14, `${mine - now} chairs is too long to wait`)
})
test('the queue goes up through the gate and then off to the left', () => {
  const l = lane(-1),
    gate = spot(l, gateAt(l)),
    seat = spot(l, 0)
  assert.ok(seat.x < gate.x - 4 && seat.z < gate.z)
  assert.ok(due(l, 0.2) < 0.01 && due(l, 2.1) > due(l, 1.1))
})
