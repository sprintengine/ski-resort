import assert from 'node:assert/strict'
import { test } from 'node:test'
import { away, marker, MOST } from '../public/marker.js'

const flags = () => {
  const there = new Set()
  return [marker({ add: (o) => there.add(o) }, { height: () => 0 }), there]
}
const at = (x, y = 0) => ({ x, y, z: 0, yaw: 0 })
test('the last marker comes first, and each keeps its number', () => {
  const [m] = flags()
  for (const x of [0, 100, 200]) m.drop(at(x))
  assert.deepEqual(m.all.map((o) => [o.n, o.x]), [[3, 200], [2, 100], [1, 0]])
  assert.deepEqual(m.from({ x: 201, z: 1 }).map((o) => o.n), [2, 1], 'whoever stands beside one is there already')
  assert.doesNotThrow(() => m.show())
})
test('one that is dropped beside another is that one, moved', () => {
  const [m, there] = flags()
  m.drop(at(0))
  m.drop(at(100))
  assert.equal(m.drop(at(2)).n, 1)
  assert.deepEqual(m.all.map((o) => [o.n, o.x]), [[1, 2], [2, 100]])
  assert.equal(there.size, 2)
})
test('one more than there can be takes the place of the oldest', () => {
  const [m, there] = flags()
  for (let i = 0; i <= MOST; i++) m.drop(at(i * 50))
  assert.equal(m.all.length, MOST)
  assert.deepEqual([m.all[0].n, m.all.at(-1).n, there.size], [MOST + 1, 2, MOST], 'and no flag is left in the snow')
})
test('the list says how far a marker is, and how much higher', () => {
  assert.equal(away(at(42, 3), at(0)), '42 m away')
  assert.equal(away(at(343, 118), at(0)), '340 m away, 120 m higher')
  assert.equal(away(at(1540, 0), at(0, 260)), '1.5 km away, 260 m lower')
})
