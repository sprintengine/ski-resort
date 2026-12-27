import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { chart, compass, earth, lonLat, PARTS, spot } from '../public/earth.js'

const file = readFileSync(new URL('../public/globe.json', import.meta.url), 'utf8'),
  maps = JSON.parse(file),
  made = earth(maps),
  world = chart(maps.world),
  alps = chart(maps.alps)

test('every mountain has its place on the globe', () => {
  for (const { id, globe } of AREAS) {
    assert.ok(globe?.length === 2 && Math.abs(globe[0]) <= 180 && Math.abs(globe[1]) < 80, id)
    assert.ok(made.places.some((p) => p.id === id) || AREAS.find((a) => a.id === id).hidden, id)
  }
  // Two of them on one spot could not be told apart.
  for (const a of AREAS) for (const b of AREAS) if (a !== b) assert.ok(Math.hypot(a.globe[0] - b.globe[0], a.globe[1] - b.globe[1]) > 0.3, `${a.id} and ${b.id}`)
})
test('real mountains are in the mountains, and the one that is on no map has the sea round it', () => {
  for (const { id, globe, data } of AREAS) assert.equal(world.land(...globe) > 0.5, !!data, id)
  for (const id of ['wengen', 'stanton', 'valleys', 'mayrhofen', 'davos']) {
    const { globe } = AREAS.find((a) => a.id === id)
    assert.ok(alps.high(...globe) > 1000, id)
    assert.ok(made.places.find((p) => p.id === id).up > 0.003, `${id} stands high`)
  }
})
test('places on the ball are where a map has them', () => {
  assert.deepEqual(spot(0, 0), [0, 0, 1])
  for (const at of [[8, 46.5], [-122.9, 50.1], [170, -44]]) lonLat(spot(...at)).forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 1e-9))
  const { east, north } = compass(-122.9, 50.1),
    up = spot(-122.9, 50.1),
    dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  for (const v of [dot(east, north), dot(east, up), dot(north, up)]) assert.ok(Math.abs(v) < 1e-9)
})
test('every stroke of the globe is a real one', () => {
  for (const [name, part] of Object.entries(made.parts)) {
    if (name === 'base') continue
    for (const [k, n] of Object.entries(PARTS)) {
      assert.equal(part[k].length, part.count * n, `${name} ${k}`)
      assert.ok(part[k].every((v) => Number.isFinite(v) && Math.abs(v) < 10), `${name} ${k}`)
    }
  }
})
test('the globe is not more work than the mountains that it took the place of', () => {
  const { strokes, peaks, brush, clouds } = made.parts
  assert.ok(strokes.count + peaks.count < 130000)
  assert.ok(brush.count + clouds.count < 150000)
  assert.ok(file.length < 700000, 'everybody loads it')
})
