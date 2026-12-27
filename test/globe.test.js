import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { compass, half, lonLat, relief, spot, squared } from '../public/earth.js'

const folder = new URL('../public/globe/', import.meta.url),
  { maps, places, borders } = JSON.parse(readFileSync(new URL('globe.json', folder), 'utf8')),
  inside = ([lon, lat], m) => lon > m.west + 0.7 && lon < m.east - 0.7 && lat > m.south + 0.7 && lat < m.north - 0.7

test('every mountain has its place on the globe, on a fine map', () => {
  const { world, ...fine } = maps
  assert.deepEqual([world.west, world.east, world.south, world.north], [-180, 180, -90, 90])
  for (const { id, globe } of AREAS) {
    assert.ok(globe?.length === 2, id)
    assert.ok(Object.values(fine).some((m) => inside(globe, m)), `${id} is on a fine map`)
    assert.ok(places[id].high > 1500 && places[id].high < 4900, `${id} is as high as a mountain`)
    assert.equal(places[id].land, 1, id)
  }
  // Two of them on one spot could not be told apart.
  for (const a of AREAS) for (const b of AREAS) if (a !== b) assert.ok(Math.hypot(a.globe[0] - b.globe[0], a.globe[1] - b.globe[1]) > 0.3, `${a.id} and ${b.id}`)
})
test('the maps are there, and small enough for everybody to load', () => {
  const files = readdirSync(folder)
  for (const name of [...Object.keys(maps), 'colours']) assert.ok(files.includes(`${name}.webp`), name)
  assert.ok(files.reduce((sum, f) => sum + statSync(new URL(f, folder)).size, 0) < 700000)
  for (const l of borders) assert.ok(l.length > 3 && l.length % 2 === 0)
})
test('places on the ball are where a map has them', () => {
  assert.deepEqual(spot(0, 0), [0, 0, 1])
  for (const at of [[8, 46.5], [-122.9, 50.1], [170, -44]]) lonLat(spot(...at)).forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 1e-9))
  const { east, north } = compass(-122.9, 50.1),
    up = spot(-122.9, 50.1),
    dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  for (const v of [dot(east, north), dot(east, up), dot(north, up)]) assert.ok(Math.abs(v) < 1e-9)
})
const whole = (h) => (h >> 10 ? 2 ** ((h >> 10) - 15) * (1 + (h & 1023) / 1024) : (h & 1023) * 2 ** -24)
test('numbers of half length are nearly the same as whole ones', () => {
  assert.equal(half(1), 0x3c00)
  for (const v of [0, 1e-5, 0.001, 0.37, 1, 1.9999, 2, 7.3]) assert.ok(Math.abs(whole(half(v)) - v) <= v / 1000 + 1e-7, v)
})
test('a mountain that is twice as high stands four times as high, and its slopes face away from it', () => {
  assert.equal(squared(4000) / squared(2000), 4)
  const map = { cols: 16, rows: 12, west: 0, east: 4, south: 0, north: 3, most: 4000 },
    pixels = new Uint8Array(16 * 12 * 4)
  // A ridge that runs from the north to the south, with water in the west.
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < 16; c++) {
      const v = 255 * Math.max(0, 1 - Math.abs(c - 8) / 6)
      pixels.set([v, v, v, c < 2 ? 128 : 255], (r * 16 + c) * 4)
    }
  const { heights, abouts } = relief(map, pixels, [[300, 50, 300, 250]]),
    at = (c, r, k) => abouts[0].data[(r * 16 + c) * 4 + k]
  assert.ok(whole(heights[0].data[6 * 16 + 8]) > 0.6 && heights[0].data[6 * 16] === 0)
  assert.ok(at(6, 6, 0) > 140 && at(10, 6, 0) < 115, 'it rises to the ridge and falls after it')
  assert.ok(Math.abs(at(6, 6, 1) - 127) <= 1, 'and not along it')
  assert.ok(at(0, 6, 2) === 0 && at(8, 6, 2) === 255, 'water and land')
  assert.ok(at(12, 6, 3) > 100 && at(4, 6, 3) === 0, 'the frontier')
  const last = heights.at(-1)
  assert.deepEqual([last.width, last.height, heights.length], [1, 1, abouts.length])
  for (const l of [...heights, ...abouts]) assert.ok(l.data.length % (l.width * l.height) === 0)
})
