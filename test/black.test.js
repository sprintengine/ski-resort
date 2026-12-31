import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { blackRuns, newBlack, totals } from '../public/black.js'
import * as E from '../public/explore.js'
import { build } from '../public/world.js'

const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)) }
beforeEach(() => kept.clear())
const BLACK = [0.09, 0.07, 0.12],
  RED = [0.86, 0.16, 0.12],
  // A straight run down the hill, `long` metres from (x, z).
  run = (name, c, x, z, long) => ({ name, c, w: 10, pts: Array.from({ length: long / 10 + 1 }, (_, i) => [x, z + i * 10, 10]) }),
  // One plain run, one that forks into two pieces that nobody can ski in one go, a red one, and one without a name.
  runs = [run('Steep', BLACK, 0, 0, 600), run('Fork', BLACK, 300, 0, 300), run('Fork', BLACK, 500, 0, 60), run('Easy', RED, 800, 0, 400), run('', BLACK, 700, 0, 300)],
  facts = E.survey({ id: 'test', model: { x: -500, z: -500, size: 2000 } }, { runs, places: [] })
// Skis down with both of them watching, as explorer.js does. `falls` are the metres at which they fall.
function ski(black, map, x, from, to, falls = []) {
  const out = []
  let left = [...falls]
  const look = (at) => {
    for (const e of E.step(map, { x: at.x, z: at.z, snow: at.snow, riding: false }, 0.1)) if (e.kind === 'run' && black.is(e.run)) black.whole(e.run)
    out.push(...black.step(0.1, at).map((e) => `${e.kind} ${e.run.name}`))
  }
  for (let z = from; z <= to; z += 2) {
    const fell = left[0] <= z
    if (fell) left = left.slice(1)
    look({ x, z, snow: !fell, fell })
  }
  return out
}
const both = (id = 'test') => [newBlack(id, facts), E.newMap(facts)]
const lift = (black) => black.step(0.1, { x: 0, z: 0, riding: true })

test('only black runs with a name count', () => {
  assert.deepEqual(blackRuns(facts).map((g) => g.name), ['Steep', 'Fork'])
  const home = E.survey(AREAS[0], { runs: build().runs, places: [] })
  assert.ok(blackRuns(home).some((g) => g.name === 'India Ink') && !blackRuns(home).some((g) => /Watercolour|Vermilion/.test(g.name)))
})
test('a run without a fall is said once, and counts as skied', () => {
  const [black, map] = both()
  assert.deepEqual(ski(black, map, 0, 0, 660), ['clean Steep'])
  assert.deepEqual(black.count(), { of: 2, skied: 1, clean: 1 })
  lift(black)
  assert.deepEqual(ski(black, map, 0, 0, 660), [])
})
test('whoever falls has skied it, and has to begin again at the top for the rest', () => {
  const [black, map] = both()
  assert.deepEqual(ski(black, map, 0, 0, 660, [300]), ['skied Steep'])
  lift(black)
  assert.deepEqual(ski(black, map, 0, 300, 660), [], 'half of it is not enough')
  lift(black)
  assert.deepEqual(ski(black, map, 0, 0, 660), ['clean Steep'])
})
test('whoever fell hears of it at the end, and need not go away first', () => {
  const [black, map] = both()
  assert.deepEqual(ski(black, map, 0, 0, 598, [300]), ['skied Steep'])
})
test('two halves with a lift or a jump on the map between them are not one run', () => {
  const [black, map] = both()
  ski(black, map, 0, 0, 300)
  lift(black)
  assert.deepEqual(ski(black, map, 0, 300, 660), ['skied Steep'])
  const [other, sheet] = both('other')
  ski(other, sheet, 0, 0, 300)
  ski(other, sheet, 1200, 0, 10)
  assert.deepEqual(ski(other, sheet, 0, 300, 660), ['skied Steep'])
})
test('a run that forks may be skied one branch after the other, on another day as well', () => {
  let [black, map] = both()
  assert.deepEqual(ski(black, map, 300, 0, 360), [])
  ;[black] = both()
  assert.deepEqual(ski(black, map, 500, 0, 120), ['clean Fork'])
  assert.deepEqual([...both()[0].clean], ['Fork'])
})
test('the menu in the middle of a run changes nothing', () => {
  const [black, map] = both()
  ski(black, map, 0, 0, 560)
  for (let i = 0; i < 20; i++) assert.deepEqual(black.step(0.1, { x: 0, z: 560, snow: false }), [])
  assert.deepEqual(ski(black, map, 0, 560, 660), ['clean Steep'])
})
test('what was skied before this was counted is there from the start, and every mountain has its own', () => {
  newBlack('test', facts, new Set(['Steep', 'Easy']))
  both('other')
  assert.deepEqual(totals(), [['test', { of: 2, skied: 1, clean: 0 }], ['other', { of: 2, skied: 0, clean: 0 }]])
})
test('a black run that was given another name is still skied, and without a fall', () => {
  const named = E.survey({ id: 'bansko', model: { x: -500, z: -500, size: 2000 } }, { runs: [run('9a Dalgata Pista', BLACK, 0, 0, 600)], places: [] }),
    was = '9\u0430 Dalgata Pista'
  kept.clear()
  const [key] = named.pieces.map((p) => p.key),
    first = newBlack('bansko', named)
  ski(first, E.newMap(named), 0, 0, 660)
  const all = [...kept].map(([k, v]) => [k, v.replaceAll('9a Dalgata Pista', was)])
  kept.clear()
  for (const [k, v] of all) kept.set(k, v)
  assert.ok(all.some(([, v]) => v.includes(was)))
  assert.deepEqual(newBlack('bansko', named).count(), { of: 1, skied: 1, clean: 1 })
  assert.equal(E.nowKey('bansko', key.replace('9a Dalgata Pista', was)), key)
})
