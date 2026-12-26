// Where the map can take you.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { coarse } from '../public/maps.js'
import { nearest, places, runName, runsFrom, towards } from '../public/places.js'
import { plan } from '../public/rides.js'
import { newSkier, pitch, ROCK, step } from '../public/ski.js'
import { unpackFar } from '../public/unpack.js'
import { build } from '../public/world.js'

const [home, wengen] = AREAS,
  file = (name) => readFileSync(new URL(`../public/wengen/${name}`, import.meta.url)),
  about = { ...JSON.parse(file('area.json')), ways: JSON.parse(file('ways.json')) },
  maps = await unpackFar(file('far.bin')),
  height = coarse([maps.near, maps.rim]),
  { west, north, stops } = wengen,
  edge = [west + about.first * 512 + 40, west + about.columns * 512 - 40, north + 40, north + about.rows * 512 - 40],
  planned = plan({ ...about, stops, edge }, height),
  all = places(wengen, about, planned)

test('every lift, station and start of the valley is part of one place, and each place has a name of its own', () => {
  assert.ok(all.length > 38 && all.length < 50, `${all.length}`)
  assert.equal(new Set(all.map((p) => p.id)).size, all.length)
  assert.equal(new Set(all.map((p) => p.name)).size, all.length, all.map((p) => p.name).join())
  assert.ok(all.every((p) => p.name && Number.isFinite(p.x + p.z + p.yaw)))
  const of = all.flatMap((p) => p.of)
  assert.ok(of.length >= planned.lifts.length + planned.trains.stations.length)
  for (const s of wengen.starts) {
    const p = all.find((p) => p.from === s.id)
    assert.deepEqual([p.name, p.x, p.z, p.yaw], [s.name, s.x, s.z, s.yaw])
  }
})
test('places are far enough apart to be told from each other, and all of them lie on the model', () => {
  const { x, z, size } = wengen.model
  for (const p of all) {
    assert.ok(p.z > z && p.z < z + size && p.x > x && p.x < x + size * 1.26, p.name)
    for (const q of all) assert.ok(p === q || Math.hypot(p.x - q.x, p.z - q.z) > 60, `${p.name} and ${q.name}`)
  }
})
test('a place keeps its id when the survey lists its lifts in another order', () => {
  const other = places(wengen, about, {
    lifts: [...planned.lifts].reverse(),
    trains: { stations: [...planned.trains.stations].reverse() },
  })
  assert.deepEqual(other, all)
})
test('nobody is put down on rock, and whoever does nothing for a moment is still on their feet', () => {
  const world = {
    height,
    piste: () => 0,
    wall: () => null,
    normal(x, z) {
      const u = (height(x - 4, z) - height(x + 4, z)) / 8,
        v = (height(x, z - 4) - height(x, z + 4)) / 8,
        l = 1 / Math.hypot(u, 1, v)
      return [u * l, l, v * l]
    },
  }
  for (const p of all) {
    assert.ok(pitch(height, p.x, p.z) < ROCK, p.name)
    const me = newSkier(p.x, p.z, world)
    me.yaw = p.yaw
    me.v.set(2 * Math.sin(p.yaw), 0, 2 * Math.cos(p.yaw))
    for (let i = 0; i < 360; i++)
      step(me, { turn: 0 }, world, 1 / 120, (what, _, why) => assert.notEqual(what, 'crash', `${p.name}: ${why}`))
  }
})
test('at home there are the two places where a day may begin, and the runs go from the top one only', () => {
  const list = places(home),
    { runs } = build(),
    named = (id) =>
      runsFrom(
        runs,
        list.find((p) => p.from === id),
      ).map((r) => r.name)
  assert.equal(list.length, 2)
  assert.deepEqual(named('top').sort(), ['India Ink', 'Vermilion', 'Watercolour'])
  assert.deepEqual(named('lift'), [])
})
test('a run that only has a number says it once', () => {
  assert.equal(runName({ number: '6', name: '6' }), '6')
  assert.equal(runName({ number: '7', name: 'Allmi' }), '7 Allmi')
  assert.equal(runName({ title: 'Vermilion', name: 'red' }), 'Vermilion')
  assert.equal(runName({}), '')
  const pts = [[0, 0], [0, 400], [0, 800]]
  assert.deepEqual(runsFrom([{ number: '6', name: '6', pts }], { x: 0, z: 0 }).map((r) => r.name), ['6'])
})
test('the nearest place is found, and none when all are too far away', () => {
  assert.equal(nearest(all, -1400, -2000).name, 'Lauberhorn')
  assert.equal(nearest(all, -1400, -2000, 10), null)
})
test('a stick goes to the next place in the way that it points', () => {
  const spots = [
      { id: 'right', x: 100, y: 0 },
      { id: 'far right', x: 300, y: 0 },
      { id: 'aslant', x: 60, y: 70 },
      { id: 'up', x: 5, y: -200 },
    ],
    at = (x, y) => towards(spots, { x: 0, y: 0 }, x, y)?.id
  assert.equal(at(1, 0), 'right')
  assert.equal(at(1, 1), 'aslant')
  assert.equal(at(0, -1), 'up')
  assert.equal(at(-1, 0), undefined)
})
