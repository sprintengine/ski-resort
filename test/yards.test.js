// What the piste machines comb besides the runs: round the lifts, and along the ways between them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about, planned } from './ground.js'
import { comb, HALF, TOP, yards } from '../public/yards.js'

const N = 200,
  CELL = 2,
  at = (x, z) => (z / CELL) * N + x / CELL
test('the snow round a lift is firm where it is gentle, and as it was on a cliff', () => {
  const plan = { yards: [{ x: 200, z: 200, r: TOP, a: 0.4 }], ways: [] },
    flat = comb(plan, N, CELL, 0, 0, () => 0.1),
    slope = comb(plan, N, CELL, 0, 0, () => 0.34),
    cliff = comb(plan, N, CELL, 0, 0, () => 1)
  assert.equal(flat.get(at(200, 200)).firm, 1)
  assert.equal(flat.get(at(200, 300)).firm, 1, 'further out as well, where it is flat')
  assert.equal(slope.get(at(200, 250)).firm, 1)
  assert.equal(slope.get(at(200, 300)), undefined)
  assert.equal(cliff.size, 0)
  // The picture of the runs keeps the water in the same numbers, from 20 upwards.
  for (const { across } of flat.values()) assert.ok(Math.abs(across) < 10)
})
test('a way between two lifts is firm over its whole width, also from one piece of ground to the next', () => {
  const plan = { yards: [], ways: [[20, 100, 600, 100]] },
    [a, b] = [0, 398].map((x0) => comb(plan, N, CELL, x0, 0, () => 0.3))
  for (let x = 20; x <= 398; x += CELL) for (let z = 100 - HALF + 1; z < 100 + HALF; z += CELL) assert.equal(a.get(at(x, z)).firm, 1)
  for (let z = 0; z < 200; z += CELL) assert.deepEqual(a.get(at(398, z)), b.get(at(0, z)))
})
test('every lift and every station has a yard, and the ways between the lifts are known', () => {
  assert.equal(yards(planned).length, planned.lifts.length * 2 + planned.trains.stations.length + planned.lodges.length)
  assert.ok(Object.keys(about.ways.links).length > 20)
  assert.equal(planned.stands.ways.length, Object.keys(about.ways.links).length + (about.downs || []).length) // and the track down the glacier
})
