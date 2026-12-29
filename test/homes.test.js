import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { DETAIL } from '../public/facade.js'
import { bake, choose, lamps, lantern, MADE, pieces, SHAPES } from '../public/homes.js'
import { inside, solids } from '../public/houses.js'
import { gable } from '../public/trim.js'

const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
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
test('a block of flats has as many storeys as it should, and a flat roof', () => {
  for (const floors of [1, 2, 3, 4, 6, 8])
    for (const [w, d] of [
      [18, 12],
      [55, 13],
      [24, 21],
    ]) {
      const { shape, size } = choose({ w, d, wall: floors * 2.85, a: 0, kind: 5 }),
        s = SHAPES[shape]
      assert.equal(s.style, 'block')
      assert.equal(s.floors, floors)
      assert.ok(Math.abs(size[1] - 1) < 0.01 && size[3] === 1)
    }
  for (const s of SHAPES) if (s.style === 'block') assert.ok(Math.max(s.w, s.d) < 32) // bake writes down how long a wall is, up to 32 m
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
test('a house close by is cheap: a chalet has at most 14,000 triangles and a hotel 22,000, and less than half of that on a phone', () => {
  for (const [i, s] of SHAPES.entries()) {
    const [near, plain] = [0, 1].map((l) => bake(pieces(i, l)).ix.length / 3),
      most = s.style === 'hotel' || s.w > 20 ? 22000 : 14000
    assert.ok(near < most && plain < most * 0.45, `shape ${i}: ${near} and ${plain}`)
  }
})
test('what a wall is made of is kept on its corners, and a window knows how big it is', () => {
  const { col, cor, siz, dir, at } = bake(pieces(4, 0)),
    seen = new Set()
  let wide = 0
  for (let i = 0; i < at.length / 3; i++) {
    if (cor[i * 4 + 2]) continue // a stroke
    seen.add(cor[i * 4])
    if (cor[i * 4] !== DETAIL.window) continue
    assert.equal(col[i * 4 + 3] % 8, MADE.glass)
    assert.ok([0, 127].includes(cor[i * 4 + 1]) && [0, 127].includes(cor[i * 4 + 3]))
    assert.ok(Math.hypot(dir[i * 4], dir[i * 4 + 1], dir[i * 4 + 2]) > 120)
    wide = Math.max(wide, siz[i * 2] / 2048)
  }
  assert.ok(wide > 0.9 && wide < 1.4, `${wide} m`)
  for (const k of ['planks', 'stone', 'render', 'window', 'shutter', 'timber', 'door', 'rail', 'logs', 'ice', 'lantern', 'snow'])
    assert.ok(seen.has(DETAIL[k]), k)
})
test('the lantern hangs beside the door, in front of the wall', () => {
  for (const [i, s] of SHAPES.entries()) {
    const l = lantern(s)
    if (['barn', 'church', 'block'].includes(s.style)) {
      assert.equal(l, undefined)
      continue
    }
    const { at, cor } = bake(pieces(i, 0)),
      p = Array.from({ length: at.length / 3 }, (_, k) => k).filter((k) => !cor[k * 4 + 2] && cor[k * 4] === DETAIL.lantern),
      mid = [0, 1, 2].map((e) => p.reduce((n, k) => n + at[k * 3 + e], 0) / p.length)
    assert.ok(Math.hypot(...mid.map((v, e) => v - l[e])) < 0.1, `shape ${i}: ${mid}, ${l}`)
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
test('both halves of a gable face the same way as the wall under them', () => {
  for (const g of gable(10, 5, 3, 0, 'ffffff', '000000'))
    for (let i = 0; i < g.attributes.normal.count; i++) assert.equal(g.attributes.normal.getZ(i), -1)
})
test('no boards show through the snow on a roof, however big it is', () => {
  const down = new THREE.Raycaster()
  for (const [i, s] of SHAPES.entries()) {
    if (['church', 'block'].includes(s.style)) continue // the tower stands in the way, and a flat roof has no boards
    const meshes = pieces(i, 0).map((g) => Object.assign(new THREE.Mesh(g, both), { kind: g.attributes.col.getW(0) % 8 })),
      over = s.d / 2 + (s.style === 'barn' ? 0.6 : 1.1)
    for (const end of [-1, 1])
      for (const v of [0.08, 0.5, 1])
        for (let u = -0.92; u < 0.93; u += 0.08) {
          down.set(new THREE.Vector3(u * (s.w / 2), 60, end * (over - v)), new THREE.Vector3(0, -1, 0))
          assert.equal(down.intersectObjects(meshes)[0].object.kind, MADE.snow, `shape ${i}: ${u}, ${v} from the end ${end}`)
        }
  }
})
