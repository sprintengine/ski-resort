// Where the helicopter sets down whoever has only pointed at a mountain.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about as small } from '../tools/resorts.js'
globalThis.location ??= new URL('http://x/')
const { AREAS } = await import('../public/areas.js'),
  { offBlock, onBlock } = await import('../public/carve.js'),
  { alight, called, downhill, steep } = await import('../public/land.js'),
  { chunks, openArea } = await import('../tools/open.js'),
  { REAL } = await import('./tested.js')
const { abs, hypot } = Math

test('it stays where it was asked to if the snow is level', () => {
  const at = alight({ height: () => 5 }, { x: 40, z: -30, yaw: 1 })
  assert.deepEqual(at, { x: 40, z: -30, yaw: 1 })
})
test('it looks for level snow beside a steep place, clear of trees, and inside the mountain', () => {
  const height = (x) => (x < 60 ? -x : -60),
    at = alight({ height }, { x: 40, z: 0 })
  assert.ok(steep(height, at.x, at.z) < 0.5 && at.x < 90)
  const wood = alight({ height: () => 0, clear: (x) => x > 50 }, { x: 0, z: 0 })
  assert.ok(wood.x > 50 && wood.x < 70)
  assert.ok(alight({ height: () => 0 }, { x: 0, z: 0 }, (x) => x < -30).x < -30)
})
test('you look down the hill, but not over a cliff', () => {
  assert.ok(abs(downhill((x) => -0.3 * x, 0, 0) - Math.PI / 2) < 0.2)
  // Straight on it falls away, and to the right there is a slope.
  const yaw = downhill((x, z) => (z > 20 ? -200 : 0) - 0.25 * Math.max(0, x), 0, 0)
  assert.ok(yaw > 1.4 && yaw < 3, `${yaw}`)
})
test('a spot is called after what is near it', () => {
  const all = [{ name: 'The Horn', x: 0, z: 0 }]
  assert.equal(called(all, { x: 50, z: 50 }), 'The Horn')
  assert.equal(called(all, { x: 900, z: 0 }), 'Near the Horn')
  assert.equal(called(all, { x: 9000, z: 0 }), 'Open snow')
})
test('a spot of the model and its place on the map belong together', () => {
  for (const { id, model } of AREAS) {
    const deep = 1,
      b = { id, x: 0.3, z: -0.2, deep, half: (deep * (model.wide || model.size)) / model.size, height: () => 0 },
      p = { x: model.x + 700, z: model.z + 300 },
      [X, , Z] = onBlock(b, p),
      q = offBlock(b, X, Z)
    assert.ok(hypot(p.x - q.x, p.z - q.z) < 1e-6, id)
  }
})
for (const a of REAL)
  test(`it comes to the summits of ${a.name}`, async () => {
    const open = await openArea(a.id),
      { about } = open,
      ground = await chunks(open, (c) => c),
      height = (x, z) => ground(x, z).height(x, z),
      inside = (x, z) => x > about.west + about.first * 512 + 300 && z > about.north + 300 && x < about.west + about.columns * 512 - 300 && z < about.north + about.rows * 512 - 300
    let near = 0,
      all = 0
    for (const p of about.places) {
      if (p.kind !== 'peak' || !inside(p.x, p.z)) continue
      const at = alight({ height }, p)
      all++
      assert.ok(steep(height, at.x, at.z) <= 1.1, p.name)
      assert.ok(height(p.x, p.z) - height(at.x, at.z) < 130, `${p.name} is far above it`)
      if (hypot(at.x - p.x, at.z - p.z) < 100) near++
    }
    // Round Chamonix there is hardly a summit that is not a needle, and some small maps have no summit with a name.
    assert.ok(near > all * (small(a.id) ? 0.6 : 0.75) || (small(a.id) && !all), `only ${near} of ${all}`)
  })
