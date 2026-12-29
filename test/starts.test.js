import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { choose, start } from '../public/areas.js'
import { lay, onBlock } from '../public/carve.js'
import { REAL, TESTED } from './tested.js'

const read = (name) => JSON.parse(readFileSync(new URL(`../public/${name}`, import.meta.url))),
  maps = TESTED.map(({ id }) => read(`relief/${id}.json`))

test('the day begins where you chose, and otherwise at the first place', () => {
  choose('wengen', 'murren')
  assert.equal(start().name, 'Mürren')
  choose('wengen')
  assert.equal(start().id, 'lauberhorn')
  choose('home', 'murren')
  assert.equal(start().id, 'top')
})
test('every place to start is on its mountain, and no two are the same', () => {
  const blocks = lay(maps)
  TESTED.forEach(({ starts }, i) => {
    const b = blocks[i]
    assert.equal(new Set(starts.map((s) => s.id)).size, starts.length)
    for (const s of starts) {
      const [x, , z] = onBlock(b, s)
      assert.ok(Math.abs(x - b.x) < b.half && Math.abs(z - b.z) < b.deep, s.name)
    }
  })
})
// The lifts of the real land say how high it is, so the model is as high in the same places if it is the same way round.
for (const { id, name, data } of REAL)
  test(`the model of ${name} has each place where the real one is`, () => {
    const b = lay(maps).find((b) => b.id === id),
      about = read(`${data}area.json`),
      // Where there are no lifts, the summits and the villages say it.
      all = (about.lifts.length ? about.lifts.flatMap((l) => [l.points[0], l.points.at(-1)]) : about.places.map((p) => [p.x, p.y, p.z]))
        .map(([x, y, z]) => [y, onBlock(b, { x, z })[1]]),
      mean = (k) => all.reduce((s, p) => s + p[k], 0) / all.length,
      [a, c] = [mean(0), mean(1)],
      sum = (f) => all.reduce((s, p) => s + f(p[0] - a, p[1] - c), 0)
    assert.ok(sum((u, v) => u * v) / Math.sqrt(sum((u) => u * u) * sum((_, v) => v * v)) > 0.99)
  })
