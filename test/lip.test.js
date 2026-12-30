// The snow that hangs over the edges of Everest and K2: that it begins in the ground, hangs out in the air, ends in the wall, and is nowhere near where people go.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { lip, ROWS, TIP } from '../public/lip.js'
const { hypot, max, min } = Math,
  about = (id) => JSON.parse(readFileSync(new URL(`../public/${id}/area.json`, import.meta.url)))

// A level ridge along z with a wall to the right of whoever goes down it, which is where x gets smaller.
const ground = (x) => (x > 0 ? 100 : 100 + 2.5 * x),
  piece = Array.from({ length: 12 }, (_, i) => [0, i * 4, 3]),
  shape = lip(piece, ground)
test('it begins in the snow, hangs out over the wall and ends inside it', () => {
  for (let i = 0; i < shape.n; i++) {
    const row = shape.p.slice(i * ROWS, (i + 1) * ROWS)
    assert.ok(row[0][1] < ground(row[0][0]), 'its back is under the snow')
    assert.ok(row.at(-1)[1] < ground(row.at(-1)[0]), 'and its end in the wall')
    assert.ok(row.flat().every(Number.isFinite))
    if (i < 12 || i > shape.n - 13) continue
    const [x, y] = row[TIP]
    assert.ok(-x > 1.2 && -x < 5, `it hangs out ${-x} m`)
    assert.ok(y - ground(x) > 1.5, `${y - ground(x)} m of air under it`)
  }
})
test('it runs out at both ends, and has no step along it', () => {
  assert.ok(shape.out[0] < 0.1 && shape.out.at(-1) < 0.1)
  for (let i = ROWS; i < shape.p.length; i++) {
    const [a, b] = [shape.p[i], shape.p[i - ROWS]]
    assert.ok(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.8, `a jump at ${i}`)
  }
})
for (const id of ['everest', 'k2'])
  test(`${id} has it near the top, and no way down leads over it`, () => {
    const { cornices, downs } = about(id)
    assert.ok(cornices.length > 5)
    const all = cornices.flat(),
      ways = downs.flatMap((d) => d.points)
    let near = Infinity
    for (const [x, z] of all) for (const p of ways) near = min(near, max(0, hypot(p[0] - x, p[1] - z)))
    assert.ok(near > (id === 'k2' ? 6 : 2), `${near.toFixed(1)} m from a way down`)
  })
