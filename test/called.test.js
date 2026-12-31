// The names of places, runs, lifts and tops, which come from the map and are read by a player.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { coarse } from '../public/maps.js'
import { places, runName } from '../public/places.js'
import { plan } from '../public/rides.js'
import { unpackFar } from '../public/unpack.js'
import { REAL } from './tested.js'

for (const area of REAL)
  test(`the names of ${area.name} can be read and told apart`, async () => {
    const file = (name) => new URL(`../public/${area.id}/${name}`, import.meta.url),
      json = (name) => JSON.parse(readFileSync(file(name), 'utf8')),
      about = { ...json('area.json'), ways: existsSync(file('ways.json')) ? json('ways.json') : undefined },
      maps = await unpackFar(readFileSync(file('far.bin'))),
      { west, north, stops } = area,
      edge = [west + (about.first || 0) * 512 + 40, west + about.columns * 512 - 40, north + 40, north + about.rows * 512 - 40],
      list = places(area, about, plan({ ...about, stops, edge }, coarse([maps.near, maps.rim]))).map((p) => p.name),
      runs = about.runs.map(runName)
    assert.equal(new Set(list).size, list.length, list.join())
    for (const name of [...list, ...about.lifts.map((l) => l.name || ''), ...about.places.map((p) => p.name)])
      assert.ok(!/^\d+$|^[a-z]+:-?\d/.test(name) && !/[\u0400-\u04ff]/.test(name), `${name} says nothing to a player`)
    for (const name of runs) assert.ok(!/[;\u0400-\u04ff]/.test(name), name)
  })
test('the stations of Elbrus have their own names, and not the numbers of the lifts', { skip: !REAL.some((a) => a.id === 'elbrus') }, () => {
  const { lifts } = JSON.parse(readFileSync(new URL('../public/elbrus/area.json', import.meta.url), 'utf8'))
  assert.ok(!lifts.some((l) => /^Elbrus-/.test(l.name)))
})
