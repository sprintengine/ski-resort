import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS, choose, start } from '../public/areas.js'
import { lay } from '../public/carve.js'
import { onBlock } from '../public/model.js'

const maps = JSON.parse(readFileSync(new URL('../public/relief.json', import.meta.url))),
  about = JSON.parse(readFileSync(new URL('../public/wengen/area.json', import.meta.url)))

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
  AREAS.forEach(({ starts }, i) => {
    const b = blocks[i]
    assert.equal(new Set(starts.map((s) => s.id)).size, starts.length)
    for (const s of starts) {
      const [x, , z] = onBlock(b, s)
      assert.ok(Math.abs(x - b.x) < b.half && Math.abs(z - b.z) < b.deep, s.name)
    }
  })
})
// The lifts of the real land say how high it is, so the model is as high in the same places if it is the same way round.
test('the model of Wengen has each place where the real one is', () => {
  const b = lay(maps)[1],
    all = about.lifts.flatMap((l) => [l.points[0], l.points.at(-1)]).map(([x, y, z]) => [y, onBlock(b, { x, z })[1]]),
    mean = (k) => all.reduce((s, p) => s + p[k], 0) / all.length,
    [a, c] = [mean(0), mean(1)],
    sum = (f) => all.reduce((s, p) => s + f(p[0] - a, p[1] - c), 0)
  assert.ok(sum((u, v) => u * v) / Math.sqrt(sum((u) => u * u) * sum((_, v) => v * v)) > 0.99)
})
