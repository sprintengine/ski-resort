import assert from 'node:assert/strict'
import test from 'node:test'
import { STAMPEDE } from '../public/text.js'
import { bests, LEVELS } from '../public/stampede.js'

test('every level of the race has its words', () => {
  assert.deepEqual(Object.keys(STAMPEDE.levels), LEVELS)
  for (const { name, about } of Object.values(STAMPEDE.levels)) assert.ok(name && about)
})
test('what somebody had reached before there were levels counts as the easiest one', () => {
  assert.deepEqual(bests({ place: 3, time: 240 }), { blue: { place: 3, time: 240 } })
  assert.deepEqual(bests(undefined), {})
  const now = { black: { place: 9, time: 200 } }
  assert.equal(bests(now), now)
})
