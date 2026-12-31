// Where the rocket skis of a mountain are, see tools/rockets.js. Nothing here says the place, so that nobody learns it from a test.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import './here.js'
const { faults, place } = await import('../tools/rockets.js')

test('they stand far from everything, on level snow, and somebody gets to them', async () => {
  assert.deepEqual(await faults(place()), [])
})
