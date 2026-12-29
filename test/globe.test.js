import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { away, compass, half, lonLat, relief, spot, squared } from '../public/earth.js'
import { continents, many, REGIONS, regions } from '../public/regions.js'
import { grow, spread } from '../public/spread.js'
import { GLOBE } from '../public/text.js'

const folder = new URL('../public/globe/', import.meta.url),
  { maps, places, borders } = JSON.parse(readFileSync(new URL('globe.json', folder), 'utf8')),
  inside = ([lon, lat], m) => lon > m.west + 0.7 && lon < m.east - 0.7 && lat > m.south + 0.7 && lat < m.north - 0.7

test('every mountain has its place on the globe, on a fine map', () => {
  const { world, ...fine } = maps
  assert.deepEqual([world.west, world.east, world.south, world.north], [-180, 180, -90, 90])
  assert.deepEqual(Object.keys(places).sort(), AREAS.map((a) => a.id).sort(), 'run python3 -I tools/globe.py places')
  for (const { id, globe } of AREAS) {
    assert.ok(globe?.length === 2, id)
    assert.ok(Object.values(fine).some((m) => inside(globe, m)), `${id} is on a fine map`)
    assert.ok(places[id].high > 1500 && places[id].high < 7000, `${id} is as high as a mountain`)
    assert.equal(places[id].land, 1, id)
  }
  // Two of them on one spot could not be told apart.
  for (const a of AREAS) for (const b of AREAS) if (a !== b) assert.ok(Math.hypot(a.globe[0] - b.globe[0], a.globe[1] - b.globe[1]) > 0.08, `${a.id} and ${b.id}`)
})
test('the maps are there, and small enough for everybody to load', () => {
  const files = readdirSync(folder),
    size = (f) => statSync(new URL(f, folder)).size
  for (const name of [...Object.keys(maps), 'colours']) assert.ok(files.includes(`${name}.webp`), name)
  // The globe begins with the map of the world and the finest one of the place that it turns to, see load() in globe.js.
  const [{ globe }] = regions(AREAS),
    first = Object.keys(maps).filter((k) => k === 'world' || away(globe, maps[k]) === 0)
  assert.deepEqual(first.sort(), ['alps', 'world'])
  assert.ok(['globe.json', 'colours.webp', ...first.map((k) => `${k}.webp`)].reduce((sum, f) => sum + size(f), 0) < 480000)
  for (const [name, m] of Object.entries(maps)) if (name !== 'world') assert.ok(size(`${name}.webp`) < 130000 && m.cols * m.rows < 1300000, `${name} comes while somebody looks`)
  for (const [name, lines] of Object.entries(borders)) for (const l of lines) assert.ok(maps[name] && l.length > 3 && l.length % 2 === 0)
})
test('how far it is to a map, also the short way round the earth', () => {
  const box = { west: 170, east: 178, south: -10, north: 10 }
  assert.equal(away([172, 0], box), 0)
  assert.equal(away([172 - 360, 0], box), 0)
  assert.ok(Math.abs(away([-180, 0], box) - 2) < 1e-9)
  assert.ok(Math.abs(away([172, 40], box) - 30) < 1e-9)
})
test('places that are close together share a name, and one that is alone keeps its own', () => {
  const at = (id, lon, lat, where) => ({ id, name: id, where, globe: [lon, lat] }),
    all = [at('a', 7.7, 46, 'x, Switzerland'), at('b', 12.1, 46.5, 'Italy'), at('c', 6.9, 45.4, 'France'), at('d', -106, 39.6, 'Colorado, USA'), at('e', 138, 36.7, 'Japan'), at('f', 142, 43.3, 'Japan')],
    [alps, japan, ...more] = regions(all)
  assert.deepEqual([alps.name, alps.all.length, japan.name, more.length], [GLOBE.regions.alps, 3, 'Japan', 0])
  assert.equal(many(alps), '3 places in Switzerland, Italy and France')
  assert.equal(many(japan), '2 places')
  assert.equal(many({ name: 'x', all: [all[3], all[3]] }), '2 places in the USA')
  assert.ok(alps.globe[0] > 9 && alps.globe[0] < 10 && alps.wide > 0.05 && alps.wide < 0.08)
  // Nothing lies in two of them, and every one has a finer map.
  for (const { name, box: [w, e, s, n] } of REGIONS) {
    for (const { name: other, box: b } of REGIONS) assert.ok(other === name || e <= b[0] || w >= b[1] || n <= b[2] || s >= b[3], `${name} and ${other}`)
    assert.ok(Object.values(maps).some((m) => m.east - m.west < 30 && w < m.east && e > m.west && s < m.north && n > m.south), name)
  }
})
test('the list has every place once', () => {
  const all = continents(AREAS)
  assert.deepEqual(all.flatMap((c) => c.all.map((a) => a.id)).sort(), AREAS.map((a) => a.id).sort())
  assert.equal(all.find((c) => c.all.some((a) => a.id === 'whistler')).name, GLOBE.continents.northAmerica)
  assert.deepEqual(continents([{ name: 'x', globe: [170, -44] }]).map((c) => c.name), [GLOBE.continents.oceania])
})
test('no name lies on another one, however close the mountains are', () => {
  const screen = [8, 8, 836, 382],
    dots = [[190, 268], [215, 262], [230, 245], [222, 232], [262, 215], [300, 190], [380, 170], [420, 160], [560, 150], [575, 160], [590, 185], [600, 150], [232, 238]],
    hits = (a, b) => a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1,
    all = dots.map(([x, y], i) => ({ x, y, w: 70 + i * 6, h: 28 })),
    found = spread(all, [[0, 0, 80, 70]], screen)
  found.forEach(({ box, line }, i) => {
    assert.ok(box[0] >= 7.9 && box[1] >= 7.9 && box[2] <= 836.1 && box[3] <= 382.1, 'it is on the screen')
    assert.ok(!hits(box, [0, 0, 80, 70]))
    found.forEach((o, k) => assert.ok(k === i || !hits(box, o.box), `${i} and ${k}`))
    dots.forEach(([x, y], k) => assert.ok(!hits(box, [x, y, x, y]), `${i} hides the dot of ${k}`))
    if (line) assert.deepEqual(line[0], dots[i])
  })
  const again = spread(all.map((s, i) => ({ ...s, x: s.x + 1, spot: found[i].spot })), [[0, 0, 80, 70]], screen)
  assert.ok(again.filter((o, i) => o.spot === found[i].spot).length >= 11, 'they do not jump about')
  // The one that says more grows away from its dot.
  assert.deepEqual(grow({ x: 100, y: 100 }, [113, 86, 213, 114], 200, 80, screen), [113, 60])
  assert.deepEqual(grow({ x: 830, y: 100 }, [717, 86, 817, 114], 200, 80, screen), [617, 60])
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
