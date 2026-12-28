// How many other people there are, as the player chooses.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { among } from '../public/crowd.js'
import { TILL_LATE } from '../public/clock.js'
import * as queue from '../public/queue.js'
import '../public/options.js'
import { settings } from '../public/settings.js'
import { THRONG, throng, USUAL } from '../public/throng.js'

afterEach(() => queue.crowded(1))
const LEAST_FIRST = ['none', 'few', 'some', 'many'],
  names = (now) => queue.LANES.flatMap(({ side }) => queue.people(now, side, new Set(), TILL_LATE).map(({ p }) => queue.named(p, side)))

test('every choice in the settings is a share of the crowd', () => {
  const { options } = settings.list('Game').find((s) => s.id === 'game.people')
  assert.deepEqual(options.map(([o]) => o), LEAST_FIRST)
  assert.deepEqual(Object.keys(THRONG), LEAST_FIRST)
  assert.equal(settings.get('game.people'), USUAL)
  assert.ok(THRONG[USUAL].runs < 0.5, 'and nobody begins in a crush')
})
test('whoever wants fewer people sees some of those that the others see, and friends stay together', () => {
  const folk = Array.from({ length: 2000 }, (_, i) => ({ i })),
    seen = LEAST_FIRST.map((c) => folk.filter((o) => among(o, THRONG[c].runs)))
  seen.forEach((all, n) => {
    const { runs } = THRONG[LEAST_FIRST[n]]
    assert.ok(Math.abs(all.length / folk.length - runs) < 0.03, `${LEAST_FIRST[n]}: ${all.length}`)
    if (n) assert.ok(seen[n - 1].every((o) => all.includes(o)))
  })
  assert.equal(seen[0].length, 0)
  assert.equal(seen.at(-1).length, folk.length)
  for (const lead of folk.slice(0, 200)) assert.equal(among({ i: lead.i + 1, lead }, 0.3), among(lead, 0.3))
})
test('fewer people come to the lifts as well, and nobody whom a crowd would not have', () => {
  const now = 400.5
  let last = null
  for (const c of LEAST_FIRST) {
    queue.crowded(THRONG[c].lifts)
    const all = names(now)
    if (c === 'none') assert.equal(all.length, 0)
    else assert.ok(all.length > last.length, `${c}: ${all.length}`)
    if (last) assert.ok(last.every((n) => all.includes(n)))
    last = all
  }
})
test('a player in an empty queue has the next chair that they can reach', () => {
  queue.crowded(0)
  const l = queue.LANES[1],
    t = queue.ticketFor(l, 12, 400.5, [], new Set())
  assert.ok(t > 400.5 && t < 400.5 + 3, String(t))
})
test('the queues are the same for all who ski together', () => {
  for (const c of LEAST_FIRST) {
    assert.equal(throng(c, true).lifts, THRONG[USUAL].lifts)
    assert.deepEqual(throng(c, false), THRONG[c])
    assert.equal(throng(c, true).runs, THRONG[c].runs)
  }
})
