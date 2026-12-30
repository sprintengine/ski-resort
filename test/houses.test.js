import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { buildings } from '../tools/open.js'
import { apart, atlas, boards, dots, fit, inside, KIND, pack, poles, readVillage, unpackVillage } from '../public/houses.js'
import { HIGH, REAL, small } from './tested.js'
import { unpackFar } from '../public/unpack.js'
import { meets, rooms } from '../tools/rooms.js'

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
const slope = (x, z) => 100 - 0.4 * x - 0.1 * z // it falls towards the east, and a little towards the south

test('the front of a house looks down into the valley, whichever way its footprint was drawn', () => {
  for (let k = 0; k < 4; k++) {
    const h = fit({ x: 5, z: 9, w: 12, d: 8, a: 0.2 + (k * Math.PI) / 2, h: 7.3, kind: KIND.house }, slope),
      [x, z] = [-Math.sin(h.a), -Math.cos(h.a)]
    assert.ok(slope(h.x + x * 10, h.z + z * 10) < slope(h.x, h.z) - 3.5)
  }
})
test('turning a house to the valley leaves its footprint where it was', () => {
  const b = { x: 5, z: 9, w: 12, d: 8, a: 1.2, h: 7.3, kind: KIND.house },
    h = fit(b, slope)
  for (let i = 0; i < 400; i++) {
    const x = b.x - 10 + (i % 20),
      z = b.z - 10 + Math.floor(i / 20)
    near(apart(b, x, z), apart(h, x, z))
  }
})
test('the base of a house reaches the ground at every corner', () => {
  const h = fit({ x: 0, z: 0, w: 20, d: 10, a: 0.7, h: 7.3, kind: KIND.house }, slope),
    c = Math.cos(h.a),
    s = Math.sin(h.a)
  for (const u of [-h.w / 2, h.w / 2])
    for (const v of [-h.d / 2, h.d / 2]) assert.ok(h.y - h.low < slope(u * c + v * s, -u * s + v * c))
})
test('a church is not turned from its long side', () => {
  const h = fit({ x: 0, z: 0, w: 30, d: 10, a: 0, h: 9, kind: KIND.church }, slope)
  assert.ok(h.d > h.w)
})
test('an atlas finds a thing from every square that it reaches', () => {
  const o = { x: 30, z: -30, r: 10 },
    a = atlas([o], 32, (b) => b.r, -5, -5)
  assert.deepEqual(a.at(24, -24), [o])
  assert.deepEqual(a.at(36, -36), [o])
  assert.deepEqual(a.at(100, -30), [])
})

const line = (x0, z0, x1, z1, w, more = {}) => ({
  number: '1',
  name: '',
  colour: 'blue',
  ...more,
  points: Array.from({ length: 61 }, (_, i) => [x0 + ((x1 - x0) * i) / 60, z0 + ((z1 - z0) * i) / 60, w]),
})
test('poles stand down both edges of a run, and only outside of two that lie side by side', () => {
  const one = poles([line(0, 0, 0, 360, 10)])
  assert.ok(one.length >= 20)
  assert.ok(one.every((p) => Math.abs(Math.abs(p.x) - 10.6) < 0.01))
  const two = poles([line(0, 0, 0, 360, 10), line(15, 0, 15, 360, 10, { colour: 'red' })])
  assert.ok(two.length > 0 && two.every((p) => p.x < -10 || p.x > 25))
})
test('a sign says which way each run goes, and leaves out a run that has no name', () => {
  const main = line(0, 0, 0, 600, 10),
    left = line(0, 200, 300, 400, 8, { number: '7', name: 'Allmi', colour: 'red' }),
    none = line(0, 200, -300, 400, 8, { number: '', name: '' }),
    [sign, ...rest] = boards([main, left, none], [], [], () => 0)
  assert.equal(rest.length, 0)
  // Someone who skis towards positive z has positive x on the left.
  assert.deepEqual(
    sign.rows.map((r) => [r.number, r.way]),
    [
      ['7', -1],
      ['1', 0],
    ],
  )
  near(sign.a, 0)
  for (const p of dots([main, left, none])) assert.ok(Math.hypot(p.x - sign.x, p.z - sign.z) > p.w + 1)
})
test('there is a sign at the top of a lift, and none where there is nothing to choose', () => {
  const run = line(0, 30, 0, 600, 10)
  assert.equal(boards([run], [], [], () => 0).length, 0)
  const lift = {
    kind: 'chair',
    points: [
      [60, 0, 600, 0],
      [10, 0, 0, 0],
    ],
  }
  assert.equal(boards([run], [lift], [], () => 0).length, 1)
})
test('a village is the same after it has been packed', () => {
  const h = { ...fit({ x: 5.13, z: -9.2, w: 12, d: 8, a: 6.1, h: 7.3, kind: KIND.barn }, slope), far: -0.5 },
    { houses, poles: p } = unpackVillage(
      JSON.parse(JSON.stringify(pack({ houses: [h], poles: [{ x: 1.5, z: 2.25, colour: 'red' }], signs: [] }))),
    )
  for (const k of ['x', 'z', 'y', 'far', 'low', 'w', 'd', 'wall']) near(houses[0][k], h[k], 0.07)
  near(Math.cos(houses[0].a - h.a), 1, 1e-6)
  assert.deepEqual(p, [{ x: 1.5, z: 2.25, colour: 'red' }])
})

for (const { id, name } of REAL)
  test(`nothing in ${name} stands on a run`, async () => {
    const at = (n) => new URL(`../public/${id}/${n}`, import.meta.url),
      village = await readVillage(fs.readFileSync(at('village.bin'))),
      { runs } = JSON.parse(fs.readFileSync(at('area.json'))),
      wide = atlas(dots(runs, 2), 32, (p) => p.w + 60)
    assert.ok(village.houses.length > (small(id) || HIGH.includes(id) ? 0 : 2000))
    for (const h of village.houses) for (const p of wide.at(h.x, h.z)) assert.ok(apart(h, p.x, p.z) > p.w + 0.7)
    // A pole stands at the very edge, and the boards of a sign well outside it.
    for (const o of village.poles) for (const p of wide.at(o.x, o.z)) assert.ok(Math.hypot(p.x - o.x, p.z - o.z) > p.w)
    for (const s of village.signs)
      for (const u of [-2.3, 0, 2.3]) {
        const [x, z] = [s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a)]
        for (const p of wide.at(x, z)) assert.ok(Math.hypot(p.x - x, p.z - z) > p.w + 1)
        assert.ok(!village.houses.some((h) => inside(h, x, z, 1)))
      }
  })

for (const { id, name, stops } of REAL.filter((a) => !a.wild))
  test(`no house, pole or signpost in ${name} stands in the way of a lift or a train`, async () => {
    const file = (name) => fs.readFileSync(new URL(`../public/${id}/${name}`, import.meta.url)),
      about = { ...JSON.parse(file('area.json')), ways: JSON.parse(file('ways.json')) },
      { list } = rooms(about, await unpackFar(file('far.bin')), stops),
      { houses, poles, signs } = await readVillage(file('village.bin')),
      solid = atlas(
        list.filter((b) => b.under === undefined),
        32,
        (b) => Math.hypot(b.w, b.d) / 2 + 30,
      )
    assert.ok(list.length > (small(id) || HIGH.includes(id) ? 0 : 5000))
    // The file rounds the houses to an eighth of a metre.
    for (const h of houses) assert.ok(!solid.at(h.x, h.z).some((b) => meets(h, b, 0.5)), `the house at ${h.x}, ${h.z}`)
    for (const p of [...poles, ...signs]) assert.ok(!solid.at(p.x, p.z).some((b) => inside(b, p.x, p.z)), `${p.x}, ${p.z}`)
  })

for (const { id, name } of REAL.filter((a) => buildings(a.id)))
  test(`the buildings of ${name} stand where they really are`, async () => {
    // The stations of the lifts are left out, because the game builds those itself.
    const { lifts } = JSON.parse(fs.readFileSync(new URL(`../public/${id}/area.json`, import.meta.url))),
      ends = lifts.flatMap(({ points: p }) => [p[0], p.at(-1)]),
      real = buildings(id).filter((b) => b.w * b.d > 100 && ends.every((p) => Math.hypot(p[0] - b.x, p[2] - b.z) > 15 + Math.max(b.w, b.d) / 2)),
      { houses } = await readVillage(fs.readFileSync(new URL(`../public/${id}/village.bin`, import.meta.url))),
      near = atlas(houses, 32, () => 6),
      there = real.filter((b) => near.at(b.x, b.z).some((h) => Math.hypot(h.x - b.x, h.z - b.z) < 3.3 && h.w * h.d > 0.6 * b.w * b.d))
    // The others are parts of a station, or stand on a run or a road.
    // A small place has hardly more than those, so a few may always be missing.
    assert.ok(there.length > 0.9 * real.length - 3, `${there.length} of ${real.length}`)
  })

test('the snow is firm all over a village, and round a hut on its own only close to it', async () => {
  const { town } = await import('../public/houses.js'),
    row = Array.from({ length: 12 }, (_, i) => ({ x: (i % 4) * 40, z: Math.floor(i / 4) * 40, w: 10, d: 12 })),
    { firm } = town([...row, { x: 900, z: 900, w: 8, d: 8 }])
  for (let x = 0; x <= 120; x += 5) for (let z = 0; z <= 80; z += 5) assert.equal(firm(x, z), 1)
  assert.equal(firm(908, 900), 1)
  assert.equal(firm(925, 900), 0)
  assert.equal(firm(60, 200), 0)
})
