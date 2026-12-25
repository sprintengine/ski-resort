import assert from 'node:assert/strict'
import test from 'node:test'
import { bake, choose, lamps, MADE, pieces, SHAPES } from '../public/homes.js'
import { inside, solids } from '../public/houses.js'

test('a house takes a shape that is near to it in size, and is stretched to its own footprint', () => {
  for (const [w, d, wall] of [
    [9, 9, 5.5],
    [16, 8, 5.5],
    [6, 5, 3],
    [32, 15, 9],
  ]) {
    const { shape, size } = choose({ w, d, wall, a: 0, kind: 0 }),
      s = SHAPES[shape],
      long = [size[0] * s.w, size[2] * s.d]
    assert.deepEqual(
      (s.front ? long.reverse() : long).map((v) => +v.toFixed(6)),
      [w, d],
    )
    assert.ok(size.every((v) => v > 0.6 && v < 1.6))
  }
})
test('a church gets a church, a barn gets a barn, and nobody else does', () => {
  const style = (kind) => SHAPES[choose({ w: 12, d: 18, wall: 6, a: 0, kind }).shape].style
  assert.equal(style(2), 'church')
  assert.equal(style(4), 'barn')
  assert.ok(![0, 3].some((k) => ['church', 'barn'].includes(style(k))))
})
test('every shape has fewer corners the further away it is seen from', () => {
  for (const i of SHAPES.keys()) {
    const sizes = [0, 1, 2, 3].map((l) => bake(pieces(i, l), [1, 1.5, 1.9, 1][l]).ix.length)
    for (const l of [1, 2, 3]) assert.ok(sizes[l] < sizes[l - 1], `shape ${i}, level ${l}`)
    assert.ok(sizes[3] < 3000)
  }
})
test('a baked shape has every corner that it asks for, and keeps what its pieces are made of', () => {
  const s = SHAPES[4],
    b = bake(pieces(4, 2), 1, lamps(s)),
    corners = b.at.length / 3
  assert.ok(b.ix.every((i) => i < corners))
  assert.ok(b.at.every(Number.isFinite))
  const made = new Set(Array.from({ length: corners }, (_, i) => b.col[i * 4 + 3] % 8))
  for (const k of ['wood', 'base', 'glass', 'snow', 'shutter']) assert.ok(made.has(MADE[k]), k)
})
test('the tower of a church is solid where it is drawn', () => {
  const church = { x: 40, y: 100, z: -70, w: 19, d: 27, wall: 7, a: 0.7, low: 1, far: 0, kind: 2 },
    { shape, size, turn } = choose(church),
    b = bake(pieces(shape, 3)),
    [nave, tower] = solids(church),
    { h } = SHAPES[shape],
    base = Array.from({ length: b.at.length / 3 }, (_, i) => i).filter((i) => b.col[i * 4 + 3] % 8 === MADE.base)
  assert.equal(solids({ ...church, kind: 0 }).length, 1)
  let high = 0
  for (const i of base) {
    const [x, y, z] = b.at.subarray(i * 3, i * 3 + 3),
      [u, v] = [x * size[0], z * size[2]],
      spot = [church.x + u * Math.cos(turn) + v * Math.sin(turn), church.z - u * Math.sin(turn) + v * Math.cos(turn)]
    assert.ok(
      [nave, tower].some((s) => inside(s, ...spot, 0.2)),
      `${x} ${y} ${z}`,
    )
    if (inside(tower, ...spot, 0.2)) high = Math.max(high, church.y + h * size[1] + (y - h) * size[3])
  }
  assert.ok(Math.abs(high - tower.top) < 0.1, `${high} is not ${tower.top}`)
})
