import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { area, AREAS, choose } from '../public/areas.js'
import { carve, hit, lay, LAYOUT } from '../public/carve.js'
import { hand } from '../public/model.js'

const SHOWN = AREAS.filter((a) => !a.hidden),
  maps = SHOWN.map(({ id }) => JSON.parse(readFileSync(new URL(`../public/relief/${id}.json`, import.meta.url))))
const at = (type, x, y, timeStamp, more) => ({
  type,
  pointerId: 1,
  pointerType: 'mouse',
  clientX: x,
  clientY: y,
  timeStamp,
  ...more,
})

test('the place that was chosen is the one that is loaded, and an unknown one changes nothing', () => {
  assert.equal(area().id, 'home')
  choose('wengen')
  assert.equal(area().id, 'wengen')
  choose('nowhere')
  assert.equal(area().id, 'wengen')
})
test('every place has a mountain on the model', () => {
  assert.deepEqual(
    maps.map((m) => m.id),
    SHOWN.map((a) => a.id),
  )
})
test('a hand that shakes a little still presses, and one that moves turns the model', () => {
  const h = hand()
  h.start(at('pointerdown', 100, 100, 0))
  assert.equal(h.move(at('pointermove', 103, 101, 10)), null)
  assert.equal(h.end(at('pointerup', 103, 101, 20)).press, true)
  h.start(at('pointerdown', 100, 100, 0))
  assert.deepEqual(h.move(at('pointermove', 120, 100, 16)), { dx: 20, dy: 0 })
  h.move(at('pointermove', 100, 100, 32)) // back where it began, which is still not a press
  h.move(at('pointermove', 140, 100, 48))
  const { press, speed } = h.end(at('pointerup', 140, 100, 50))
  assert.equal(press, false)
  assert.ok(speed > 0)
})
test('a drag that stops before it is let go does not glide, and a press that the browser takes away does nothing', () => {
  const h = hand()
  h.start(at('pointerdown', 0, 0, 0))
  h.move(at('pointermove', 50, 0, 16))
  assert.equal(h.end(at('pointerup', 50, 0, 300)).speed, 0)
  h.start(at('pointerdown', 0, 0, 400))
  assert.equal(h.end(at('pointercancel', 0, 0, 410)).press, false)
})
test('a second finger is left out', () => {
  const h = hand()
  h.start(at('pointerdown', 0, 0, 0))
  assert.equal(h.start(at('pointerdown', 9, 9, 1, { pointerId: 2 })), false)
  assert.equal(h.end(at('pointerup', 9, 9, 2, { pointerId: 2 })), null)
  assert.ok(h.down)
})
test('a ray finds the mountain that it points at', () => {
  const [home, wengen] = lay(maps)
  assert.ok(hit(home, [home.x, 3, home.z], [0, -1, 0]) > 2)
  assert.equal(hit(wengen, [home.x, 3, home.z], [0, -1, 0]), undefined)
  assert.equal(hit(home, [(home.x + home.half + wengen.x - wengen.half) / 2, 3, 0], [0, -1, 0]), undefined)
})
test('the strokes lie all over a mountain', () => {
  const blocks = lay(maps),
    { mountains } = carve(maps)
  mountains.forEach(({ strokes }, i) => {
    const { x, z, half, deep } = blocks[i],
      parts = new Set()
    for (let k = 0; k < strokes.count; k++) {
      const u = (strokes.at[k * 3] - x) / half,
        v = (strokes.at[k * 3 + 2] - z) / deep
      if (strokes.dir[k * 3]) parts.add(`${Math.floor(u * 5)} ${Math.floor(v * 5)}`)
    }
    assert.ok(parts.size >= 100, `${blocks[i].id} is bare`)
  })
})
test('every stroke of the model is a real place on it', () => {
  const { table, mountains } = carve(maps, true)
  for (const part of [table, ...mountains].flatMap((m) => [m.surface, m.strokes]))
    for (const [k, n] of Object.entries(LAYOUT)) {
      assert.equal(part[k].length, part.count * n)
      assert.ok(
        part[k].every((v) => Number.isFinite(v) && Math.abs(v) < 100),
        k,
      )
    }
})
