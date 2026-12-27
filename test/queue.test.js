import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, EMPTIES, liftOpen, liftSeconds, NIGHT, untilLast } from '../public/clock.js'
import { due, file, gateAt, lane, mouthAt, PACE, people, spot, take, ticketFor, WALK, whereIs } from '../public/queue.js'

const none = new Set()
const chairAt = (sec) => liftSeconds(sec) * PACE
const waiting = (sec, side = -1) => people(chairAt(sec), side, none).filter((c) => c.ticket > chairAt(sec))
test('the queue is short at eight and long at noon, and it clears after the last lift', () => {
  assert.ok(waiting(30).length < 5)
  assert.ok(waiting(DAY / 2).length > 6, String(waiting(DAY / 2).length))
  assert.equal(waiting(DAY + 60).length, 0)
  assert.ok(waiting(DAY + NIGHT + DAY / 2).length > 6, 'and it all happens again the next day')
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
test('nobody behind a player goes past them, however slowly they come, and nobody vanishes for it', () => {
  for (const side of [-1, 1])
    for (let from = 60; from < 1500; from += 47)
      for (const pace of [WALK, 1.6]) {
        const l = lane(side),
          held = new Set(),
          drawn = new Map(),
          dt = 1 / 20
        let s = mouthAt(l) + 30,
          sec = from,
          ticket = ticketFor(l, s, chairAt(sec), people(chairAt(sec), side, held), held),
          mine = take(held, l, s, chairAt(sec), people(chairAt(sec), side, held), ticket)
        const behind = new Set()
        for (; sec < from + 150; sec += dt) {
          const now = chairAt(sec)
          s = Math.max(Math.min(s, due(l, ticket - now)), s - pace * dt)
          if (ticket <= now) {
            if (s < 1) break
            const all = people(now, side, held)
            mine = take(held, l, s, now, all, (ticket = ticketFor(l, s, now, all, held, true)), mine)
          }
          const line = file(l, { s, first: mine.first }),
            there = new Set()
          for (const c of people(now, side, held)) {
            if (c.ticket <= now || whereIs(l, c, now) > l.far.at(-1)) continue
            const key = `${c.p.came} ${c.p.after}`,
              want = whereIs(l, c, now),
              was = drawn.get(key) ?? want,
              at = line.least(c, was + (want - was) * (1 - Math.exp(-5 * dt)))
            line.stands(at)
            drawn.set(key, at)
            there.add(key)
            if (c.p.came + c.p.after / 10 >= mine.first) behind.add(key)
            if (behind.has(key)) assert.ok(at > s + 1, `${key} is ${at - s} m behind, ${sec - from} s after ${from}`)
          }
          for (const key of behind) assert.ok(there.has(key), `${key} has gone, ${sec - from} s after ${from}`)
        }
        assert.ok(sec < from + 149, `still in the queue ${from}`)
      }
})
test('the queue goes up through the gate and then off to the left', () => {
  const l = lane(-1),
    gate = spot(l, gateAt(l)),
    seat = spot(l, 0)
  assert.ok(seat.x < gate.x - 4 && seat.z < gate.z)
  assert.ok(due(l, 0.2) < 0.01 && due(l, 2.1) > due(l, 1.1))
})

// Plays one person through the queue, who does nothing for `late` seconds when it is time to walk to the seat.
function through(from, late, friends = []) {
  const l = lane(-1),
    held = new Set(friends.map((t) => -t)),
    at = (sec) => people(chairAt(sec), -1, held)
  let s = mouthAt(l) - 0.5,
    sec = from,
    slept = 0,
    missed = 0,
    ticket = ticketFor(l, s, chairAt(sec), at(sec), held)
  held.add(-ticket)
  for (; sec < from + 200; sec += 1 / 30) {
    const now = chairAt(sec),
      most = due(l, ticket - now)
    if (s < 7 && most < s - 0.01 && slept < late) slept += 1 / 30
    else s = Math.max(Math.min(s, most), s - WALK / 30)
    if (ticket > now) continue
    if (s < 1) return { sec, missed, ticket }
    missed++
    ticket = ticketFor(l, s, now, at(sec), held, true)
    held.add(-ticket)
  }
}
test('whoever is slow at the line gets one of the next chairs', () => {
  for (let from = 200; from < 500; from += 7) {
    const quick = through(from, 1.8),
      slow = through(from, 3.5)
    assert.equal(quick.missed, 0, `a moment's delay at ${from} should not matter`)
    assert.ok(slow.sec - quick.sec < 9, `waited ${slow.sec - quick.sec} more seconds at ${from}`)
  }
})
test('a missed chair never leads to the seat that a friend has', () => {
  for (let from = 200; from < 500; from += 3) {
    const mine = through(from, 3.5).ticket
    assert.notEqual(through(from, 3.5, [mine]).ticket, mine)
  }
})
test('everyone who joins before the lift shuts gets to the top', () => {
  let last = 0
  for (let sec = untilLast(0) - 27; liftOpen(sec); sec += 1) last = Math.max(last, through(sec, 3.5).sec)
  assert.ok(last + 90 < EMPTIES, `the last one sat down at ${last}, and the chairs stop at ${EMPTIES}`)
  assert.ok(EMPTIES < DAY + NIGHT)
  const strangers = Math.max(...[-1, 1].flatMap((side) => people(chairAt(untilLast(0) - 7), side, none).map((c) => c.ticket)))
  assert.ok(strangers / PACE + 90 < EMPTIES)
})
test('the queue stays between the ropes and the lane, however often a group comes back', () => {
  for (const [many, lap, most] of [
    [1, 120, 17],
    [4, 180, 30],
  ]) {
    const held = new Set(),
      l = lane(-1)
    let longest = 0
    for (let sec = DAY / 9; liftOpen(sec); sec += lap / many) {
      const now = chairAt(sec),
        crowd = people(now, -1, held)
      longest = Math.max(longest, crowd.filter((c) => c.ticket > now).length)
      held.add(-ticketFor(l, mouthAt(l), now, crowd, held))
    }
    assert.ok(longest <= most, `${longest} people wait when ${many} come back every ${lap} seconds`)
    const late = people(chairAt(EMPTIES), -1, held).filter((c) => c.ticket > chairAt(EMPTIES) - 40)
    assert.equal(late.length, 0, 'and nobody hangs on a chair at night')
  }
})
