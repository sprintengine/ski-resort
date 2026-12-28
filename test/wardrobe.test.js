// The screen where you choose what you ride and wear, as far as it can be tried without a page.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PALETTE, SLOTS } from '../public/loadout.js'
import { beside, nameOf } from '../public/wardrobe.js'
import { CHARACTER } from '../public/text.js'

// Three rows of buttons, with one more far out on the left at the bottom, as the lucky dip is.
const all = [
  ...[0, 1, 2].map((i) => [100 + i * 50, 0]),
  ...[0, 1, 2, 3].map((i) => [100 + i * 50, 60]),
  ...[0, 1, 2, 3].map((i) => [100 + i * 50, 120]),
  [-100, 180],
]
test('the arrow keys and a pad go to the next button on that side', () => {
  assert.equal(beside(all[4], all, 1, 0), 5)
  assert.equal(beside(all[4], all, -1, 0), 3)
  assert.equal(beside(all[4], all, 0, -1), 1)
  assert.equal(beside(all[4], all, 0, 1), 8)
  assert.equal(beside(all[6], all, 0, -1), 2, 'the nearest one when there is none straight above')
})
test('every button can be reached, and nothing lies past the last one', () => {
  assert.equal(beside(all[7], all, -1, 0), 11)
  assert.equal(beside(all[2], all, 0, -1), -1)
  const seen = new Set([0])
  for (const i of seen) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (beside(all[i], all, ...way) >= 0) seen.add(beside(all[i], all, ...way))
  assert.equal(seen.size, all.length)
})
test('everything has a name, and what they ride has its own for each kind', () => {
  assert.deepEqual([0, 1, 2].map((kind) => nameOf('gear', kind)), CHARACTER.gear)
  for (const slot of SLOTS) assert.ok(nameOf(slot, 0), slot)
  for (const [, colour] of PALETTE) assert.ok(CHARACTER.colours[colour], colour)
})
