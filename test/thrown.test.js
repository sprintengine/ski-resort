import assert from 'node:assert/strict'
import { test } from 'node:test'
import { thrower, thrown } from '../public/thrown.js'

const made = (most = 4000) => {
    let mesh
    const t = thrown({ add: (o) => (mesh = o) }, most, 22)
    return { ...t, at: () => mesh.geometry.attributes.from.array, sizes: () => mesh.geometry.attributes.size.array, mesh }
  },
  // Goes round to the left with 12 metres a second, `snow` under the skis, and gives back the middle of the bend.
  round = (t, who, { snow = { deep: 0 }, seconds = 2, radius = 14, from = 0 } = {}) => {
    for (let k = 0; k <= seconds * 60; k++) {
      const a = ((k / 60) * 12) / radius
      t.skis(who, from + k / 60, { slide: 5, x: radius * Math.cos(a), z: -radius * Math.sin(a), snow })
      t.step(from + k / 60)
    }
  }
test('what a turn throws lies on the outside of it, and points away from it', () => {
  const t = made()
  round(t, thrower())
  assert.ok(t.count() > 60, `${t.count()}`)
  const at = t.at()
  let out = 0
  for (let k = 0; k < t.count(); k++) {
    const [x, z, dx, dz] = at.slice(k * 4, k * 4 + 4)
    assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-3)
    assert.ok(Math.hypot(x, z) > 13.5 && Math.hypot(x, z) < 19)
    if (x * dx + z * dz > 0) out++
  }
  assert.ok(out > 0.95 * t.count())
})
test('nobody leaves any where they stand, go straight, or have come from somewhere else', () => {
  const t = made(),
    who = thrower()
  for (let k = 0; k < 60; k++) t.skis(who, k / 60, { x: 0, z: 0, snow: { deep: 1 } })
  for (let k = 60; k < 120; k++) t.skis(who, k / 60, { x: 0, z: k / 5, snow: { deep: 1 } })
  t.skis(who, 2.1, { x: 300, z: 0, snow: { deep: 1 } })
  assert.equal(t.count(), 0)
})
test('a machine that goes over them takes them away, and a crowd never uses more room than there is', () => {
  const t = made(500)
  for (let i = 0; i < 30; i++) round(t, thrower(), { snow: { deep: 1 }, from: i * 3 })
  assert.ok(t.count() <= 500)
  t.wipe((x) => x > 0)
  const at = t.at(),
    sizes = t.sizes()
  for (let k = 0; k < t.count(); k++) assert.equal(sizes[k * 4 + 3] > 0, at[k * 4] <= 0)
})
