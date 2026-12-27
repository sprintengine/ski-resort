// The track under a drag lift: it is firm, level from side to side, and the same in two pieces of ground that share an edge.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { route } from '../public/ropeway.js'
import { ramps, track, tread } from '../public/tow.js'

const W = 60,
  CELL = 2,
  slope = (x, z) => 0.3 * x + 0.2 * z, // up along x, and across as well
  ground = (x0, z0) => Float32Array.from({ length: W * W }, (_, i) => slope(x0 + (i % W) * CELL, z0 + Math.floor(i / W) * CELL)),
  way = route({ kind: 'drag', name: 'x', points: [[10, slope(10, 50), 50, 5], [220, slope(220, 50), 50, 5]] }, slope),
  pts = track(way)

test('the track goes up below the rope that pulls people', () => {
  for (let i = 0; i < pts.length; i += 2) assert.ok(Math.abs(pts[i + 1] - way.at(100, 1).z) < 0.01)
  assert.ok(pts[0] > 10 && pts[0] < 13)
  assert.ok(pts.at(-2) > 216 && pts.at(-2) < 220)
})
test('it is firm and level from side to side, and the snow beside it stays as it was', () => {
  const H = ground(0, 0),
    was = H.slice(),
    all = tread([{ pts }], H, W, CELL, 0, 0),
    middle = way.at(100, 1).z
  assert.ok(all.length > 50)
  for (const { id, across, firm } of all) {
    const [x, z] = [(id % W) * CELL, Math.floor(id / W) * CELL]
    if (x < 14) continue
    assert.ok(Math.abs(Math.abs(across) - Math.abs(z - middle)) < 1e-4)
    if (Math.abs(across) < 1.3) {
      assert.equal(firm, 1)
      assert.ok(Math.abs(H[id] - slope(x, middle)) < 1e-3)
    }
    if (Math.abs(across) > 2.9) assert.equal(H[id], was[id])
  }
  const touched = new Set(all.map((a) => a.id))
  H.forEach((h, i) => touched.has(i) || assert.equal(h, was[i]))
})
test('two pieces that share an edge agree about it', () => {
  const from = 50 * CELL,
    [A, B] = [ground(0, 0), ground(from, 0)]
  tread([{ pts }], A, W, CELL, 0, 0)
  tread([{ pts }], B, W, CELL, from, 0)
  for (let r = 0; r < W; r++) for (let c = 2; c < W - 52; c++) assert.ok(Math.abs(A[r * W + 50 + c] - B[r * W + c]) < 1e-3)
})
test('where there is no track nothing changes', () => {
  const H = ground(5000, 5000)
  assert.deepEqual(tread([{ pts }], H, W, CELL, 5000, 5000), [])
  assert.deepEqual(H, ground(5000, 5000))
})
test('a bank as steep as a cliff becomes a ramp that keeps clear of the rope, and the rest stays as it was', () => {
  const cliff = (x) => (x < 150 ? 0 : x > 160 ? 14 : (x - 150) * 1.4),
    up = route({ kind: 'drag', name: 'x', points: [[10, 0, 50, 5], [110, 0, 50, 12], [220, 14, 50, 5]] }, cliff),
    line = track(up),
    all = ramps(up, cliff)
  assert.equal(all.length, 1)
  const x0 = 110,
    S = Float32Array.from({ length: W * W }, (_, i) => cliff(x0 + (i % W) * CELL)),
    middle = up.at(100, 1).z
  tread([{ pts: line, ramps: all }], S, W, CELL, x0, 0)
  const row = Math.round(middle / CELL),
    y = Array.from({ length: 45 }, (_, c) => S[row * W + c])
  y.forEach((h, c) => {
    if (c) assert.ok(h - y[c - 1] < 0.65 * CELL, `${h - y[c - 1]} m up in ${CELL} m`)
    assert.ok(up.height(x0 + c * CELL - 10) - h > 2.2)
  })
  assert.ok(Math.abs(S[2 * W + 23] - cliff(x0 + 46)) < 1e-4)
  const gentle = (x) => 0.2 * Math.max(0, Math.min(130, x - 45)) // level at both ends, as at a station
  assert.deepEqual(ramps(route({ kind: 'drag', name: 'x', points: [[10, 0, 50, 5], [220, 26, 50, 5]] }, gentle), gentle), [])
})
