import assert from 'node:assert/strict'
import { test } from 'node:test'
import { area, AREAS, choose, roomOf } from '../public/areas.js'

test('there is a mountain for the picture everywhere, and all of them lie on the map', () => {
  for (const { peaks } of AREAS) {
    assert.ok(peaks.length)
    for (const p of peaks.filter((p) => p.yaw === undefined)) {
      assert.ok(p.name && Math.abs(p.x) < 13000 && Math.abs(p.z) < 13000, p.name)
    }
  }
})
test('home is the place when nobody has chosen, and an unknown place changes nothing', () => {
  assert.equal(area().id, 'home')
  choose('atlantis')
  assert.equal(area().id, 'home')
  choose('wengen')
  assert.equal(area().id, 'wengen')
})
test('an address names a place, and only places on the list have a room', () => {
  assert.equal(roomOf('/play?at=3').id, 'home')
  for (const { id } of AREAS) assert.equal(roomOf(`https://example.com/play?area=${id}&at=3`).id, id)
  assert.equal(roomOf('/play?area=atlantis'), undefined)
})
