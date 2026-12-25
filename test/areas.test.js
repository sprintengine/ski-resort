import assert from 'node:assert/strict'
import { test } from 'node:test'
import { area, AREAS, choose, roomOf } from '../public/areas.js'

test('home is the place when nobody has chosen, and an unknown place is home too', () => {
  assert.equal(area().id, 'home')
  assert.equal(choose('wengen').id, 'wengen')
  assert.equal(area().id, 'wengen')
  assert.equal(choose('atlantis').id, 'home')
})
test('an address names a place, and only places on the list have a room', () => {
  assert.equal(roomOf('/play?at=3').id, 'home')
  for (const { id } of AREAS) assert.equal(roomOf(`https://example.com/play?area=${id}&at=3`).id, id)
  assert.equal(roomOf('/play?area=atlantis'), undefined)
})
