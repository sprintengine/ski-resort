import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { runOf, RUN } from '../public/carve.js'
import { typed } from '../public/company.js'
import { CREDITS } from '../public/credits.js'
import { beside } from '../public/model.js'
import { sums, way } from '../public/picker.js'
import { facts } from '../tools/facts.js'
import { reach } from '../tools/reach.js'
import { TESTED } from './tested.js'
import { fill, MOUNTAIN } from '../public/text.js'

const file = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'),
  stored = JSON.parse(file('facts.json')),
  long = Object.fromEntries(AREAS.map(({ id }) => [id, JSON.parse(file(`facts/${id}.json`))]))

test('the numbers about the mountains are those of the mountains', async () => {
  for (const a of TESTED) assert.deepEqual({ short: stored[a.id], long: long[a.id] }, await facts(a), `run node tools/facts.js ${a.id}`)
  assert.deepEqual(Object.keys(stored), AREAS.map((a) => a.id))
  assert.ok(file('facts.json').length < 100 * AREAS.length, 'everybody loads them')
})
test('every place to start has its numbers, and the runs of the model know where they can be skied to from', () => {
  for (const { id, starts } of TESTED) {
    assert.deepEqual(
      Object.keys(long[id].starts),
      starts.map((s) => s.id),
    )
    assert.ok(starts.length <= 10, 'one bit each')
    const { runs } = JSON.parse(file(`relief/${id}.json`))
    long[id].leads.forEach((l, i) => {
      assert.equal(
        l.reduce((sum, v, k) => sum + (k % 2 ? v : 0), 0),
        (runs[i].length - 1) / 2,
      )
      assert.ok(l.every((v, k) => k % 2 || v < 2 ** starts.length))
    })
  }
  assert.ok(
    long.wengen.leads.flat().some((v, k) => k % 2 === 0 && v & 1),
    'the Lauberhorn has runs',
  )
  assert.ok(runOf(1023) < 1.45 && runOf(0) === RUN)
})
test('you only come to the runs that lie below you', () => {
  const line = (z, from, to) => Array.from({ length: 11 }, (_, i) => [i * 10, z, from + ((to - from) * i) / 10]),
    high = line(0, 100, 50),
    low = line(20, 40, 0),
    above = line(-20, 300, 200),
    been = reach([high, low, above], { x: 50, z: 0 }, { near: 30, begin: 15 })
  assert.deepEqual([...been[0]], [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1])
  assert.ok(been[1].at(-1) && !been[2].some(Boolean))
})
test('what is written under the names', () => {
  assert.deepEqual(sums({ km: [2, 2.4, 1.9], lifts: 1, starts: 2 }), [fill(MOUNTAIN.runs, { km: 6 }), MOUNTAIN.lift, fill(MOUNTAIN.starts, { n: 2 })])
  assert.deepEqual(way({ m: 2390, by: 'train and lift' }), ['2,390 m', MOUNTAIN.by['train and lift']])
  assert.deepEqual(way({ by: '' }), [])
})
test('a name goes beside its dot where nothing else is, and stays on the screen', () => {
  const screen = [0, 0, 400, 300],
    spot = { x: 200, y: 150, w: 80, h: 24 }
  assert.equal(beside(spot, [], screen).side, 0)
  const over = beside(spot, [[150, 100, 250, 140]], screen)
  assert.ok(over.side && !over.covers)
  assert.equal(beside(spot, [], screen, over.side).side, over.side, 'it does not jump back')
  const edge = beside({ ...spot, x: 395 }, [], screen)
  assert.ok(edge.box[2] <= 400)
})
test('an address can be put in with a game pad', () => {
  assert.equal([...'192..⌫1'].reduce(typed, ''), '192.1')
})
test('everybody who has to be named is named', () => {
  const all = JSON.stringify(CREDITS)
  for (const who of ['© swisstopo', '© OpenStreetMap contributors', 'ODbL', 'COPERNICUS', 'Suno', 'three.js'])
    assert.ok(all.includes(who), who)
  for (const [, by] of file('sounds/README.md').matchAll(/ by ([\w-]+)\.$/gm)) assert.ok(all.includes(by), by)
  assert.ok(existsSync(new URL('../public/sounds/README.md', import.meta.url)))
})
