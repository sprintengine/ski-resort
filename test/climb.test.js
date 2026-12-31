// The climbers' path up Everest, and that the ridge at the top is as sharp as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
globalThis.location = new URL('http://localhost/?area=everest')
const { about, bring, height } = await import('./ground.js'),
  { ascent, line } = await import('./ascent.js'),
  { pitch } = await import('../public/ski.js'),
  { AREAS } = await import('../public/areas.js')
const { hypot } = Math

ascent({ rope: 1000, free: 4000, named: 13, astray: 'North Col Route', ski: ['South Col Route', 'Western Cwm', 'Khumbu Icefall'] })
test('the ridge below the summit is a knife edge with a wall on one side only', async () => {
  for (let back = 30; back < 330; back += 30) {
    const p = line.pts.at(-Math.round(back / 3)),
      at = (off) => [p.x - p.dz * off, p.z + p.dx * off]
    for (const off of [-40, 0, 40]) await bring(...at(off))
    const [wall, side] = [height(...at(8)) - height(...at(28)), height(...at(0)) - height(...at(-20))]
    assert.ok(wall > 30, `${back} m below the top the wall falls ${wall.toFixed(0)} m in 20 m`)
    assert.ok(side > 5 && side < 24, `and the side to ski on ${side.toFixed(0)} m`)
    assert.ok(pitch(height, ...at(-12)) < 1.2)
  }
  assert.ok(about.cornices.length > 5)
})
test('the snow is a foot deep and no more, on foot or on skis', async () => {
  const { deepAt, sunk, wadeAt } = await import('../public/ski.js')
  for (const a of AREAS.filter((a) => a.packed)) {
    const world = { height: () => 0, piste: () => 0, packed: a.packed },
      all = [deepAt, wadeAt].map((f) => f(world, 0, 0))
    for (const deep of all) assert.ok(sunk(deep, 0) > 0.1 && sunk(deep, 0, 0.75) <= 0.31, `${a.id}: ${sunk(deep, 0)}`)
    assert.ok(all[0] < all[1], 'skis carry better than boots')
  }
})
test('the icefall is broken all over, but the way through it is free, and every tower can be drawn', async () => {
  const { seracs, block } = await import('../public/seracs.js'),
    { distance } = await import('../public/crevasse.js'),
    way = about.downs.find((d) => d.name === 'Khumbu Icefall').points.flatMap(([x, z]) => [x, z])
  assert.ok(about.crevasses.length > 200 && about.seracs.length > 400)
  for (const s of about.seracs) assert.ok(distance(way, s[0], s[1]) - s[2] * 0.75 > 10, `${s[0]}, ${s[1]} is in the way`)
  // All those of a small part of it, as the game makes them.
  const some = about.seracs.filter(([x, z]) => hypot(x + 1385, z + 1595) < 160),
    made = [],
    solid = [],
    draw = seracs({ add: (o) => made.push(o) }, { height: (x, z) => -x * 0.2, build() {}, fence: (l) => solid.push(...l) }, some)
  for (let i = 0; i < 400; i++) draw({ x: -1385, z: -1595 })
  assert.ok(made.length > 3 && solid.length === some.length)
  for (const o of made) for (const c of o.children) for (const v of c.geometry.boundingSphere.center.toArray()) assert.ok(Number.isFinite(v))
  const [x, z] = some[0]
  assert.ok(block(some[0], () => 5).top > 6 && block(some[0], () => 5).x === x && z)
})
