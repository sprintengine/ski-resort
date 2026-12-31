import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { LANDMARKS } from '../public/landmarks.js'
import { enter, keeperOf, PLACES, reached } from '../public/tiny.js'

test('the smallest ski areas are on mountains of the game', () => {
  const ids = new Set(AREAS.map((a) => a.id))
  for (const [id, at] of Object.entries(PLACES)) assert.ok(ids.has(id) && at.length === 3 && at.every(Number.isFinite), id)
})
test('one is put up once, and found from close by', () => {
  const [id, [x, z]] = Object.entries(PLACES)[0]
  enter(id)
  enter(id)
  assert.equal(LANDMARKS[id].filter((m) => m.kind === 'tiny').length, 1)
  assert.ok(reached(id, { x: x + 10, z }))
  assert.ok(!reached(id, { x: x + 60, z }))
  assert.ok(!reached('nowhere', { x, z }))
})
test('somebody looks after it, and what they say fits on the card', () => {
  const id = Object.keys(PLACES)[0],
    [who] = keeperOf(id),
    [x, z] = PLACES[id]
  assert.ok(Math.hypot(who.x - x, who.z - z) < 6)
  for (let i = 0; i < 8; i++) assert.ok(who.says().length < 110)
  assert.deepEqual(keeperOf('nowhere'), [])
})
