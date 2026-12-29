// Where somebody who is stuck comes back to: near by, on a part of a run that goes on down, and on every mountain.
import assert from 'node:assert/strict'
import { test } from 'node:test'
globalThis.location ??= new URL('http://x/')
const { AREAS } = await import('../public/areas.js'),
  { coarse } = await import('../public/maps.js'),
  { nearestSlope, struggle } = await import('../public/rescue.js'),
  { openArea } = await import('../tools/open.js')
const { hypot, min } = Math
// A plain slope that goes down towards positive z, with a run in the middle.
const plain = (more) => ({
  height: (x, z) => 1000 - 0.3 * z,
  normal: () => [0, 0.958, 0.287],
  clear: () => true,
  runs: [{ w: 8, pts: Array.from({ length: 51 }, (_, i) => [0, i * 20, 8]) }],
  ...more,
})
const off = (runs, p) => min(...runs.flatMap((r) => r.pts.map((q) => hypot(q[0] - p.x, q[1] - p.z))))

test('they come to the nearest part of the run, and look down it', () => {
  const p = nearestSlope(plain(), { x: 90, z: 400 })
  assert.equal(p.x, 0)
  assert.ok(Math.abs(p.z - 400) <= 8 && Math.abs(p.yaw) < 0.01)
})
test('never where they are already, nor twice to one spot, nor to the end of a run', () => {
  const at = { x: 0, z: 400 },
    p = nearestSlope(plain(), at)
  assert.ok(hypot(p.x - at.x, p.z - at.z) >= 10)
  const q = nearestSlope(plain(), p, { last: p })
  assert.ok(hypot(q.x - p.x, q.z - p.z) >= 60)
  assert.ok(nearestSlope(plain(), { x: 0, z: 1100 }).z <= 930)
})
test('trees and holes on the run are left out', () => {
  const clear = (x, z) => z < 380 || z > 420
  assert.ok(clear(0, nearestSlope(plain({ clear }), { x: 50, z: 400 }).z))
  const lip = (x, z) => (z > 380 && z < 420 && x < 10 ? { x: 1, z: 425, yaw: 0.2 } : null)
  assert.ok(!lip(0, nearestSlope(plain({ lip }), { x: 50, z: 400 }).z))
  assert.deepEqual(nearestSlope(plain({ lip }), { x: 0, z: 400 }), { x: 1, z: 425, yaw: 0.2 }, 'whoever is in one comes to its edge')
})
test('on a wild mountain any open slope does, but not flat ground', () => {
  const height = (x, z) => 500 - 0.3 * Math.max(0, x),
    p = nearestSlope(plain({ runs: [], downs: [], height }), { x: -200, z: 0 })
  assert.ok(p.x > -10 && Math.abs(p.yaw - Math.PI / 2) < 0.5)
})
for (const a of AREAS.filter((a) => a.data))
  test(`everywhere at ${a.name} has a slope to go back to`, async () => {
    const { about, maps } = await openArea(a.id),
      height = coarse([maps.near, maps.rim]),
      lines = (list = []) => list.map((r) => ({ ...r, pts: r.points })),
      runs = lines(about.runs),
      inside = (x, z) => !a.sea || height(x, z) > 1,
      world = { height, runs, downs: lines(about.downs), sure: () => false },
      { x, z, size, wide = size } = a.model
    let n = 0
    for (let u = 0.06; u < 1; u += 0.11)
      for (let v = 0.06; v < 1; v += 0.11) {
        const at = { x: x + u * wide, z: z + v * size }
        if (!inside(at.x, at.z)) continue
        n++
        const p = nearestSlope(world, at, { inside }),
          where = `${at.x.toFixed(0)} ${at.z.toFixed(0)}`,
          drop = (d) => height(p.x, p.z) - height(p.x + d * Math.sin(p.yaw), p.z + d * Math.cos(p.yaw))
        assert.ok([p.x, p.z, p.yaw].every(Number.isFinite) && inside(p.x, p.z), where)
        assert.ok(drop(20) > -1, `${where} goes up from ${p.x.toFixed(0)} ${p.z.toFixed(0)}`)
        if (runs.length) assert.ok(off(runs, p) < 40, `${where} is not on a run`)
        else assert.ok(hypot(p.x - at.x, p.z - at.z) < 1300, `${where} is far away`)
      }
    assert.ok(n > 30)
  })
test('whoever pushes on and gets nowhere is stuck, and whoever stands still is not', () => {
  const s = struggle()
  for (let t = 0; t < 20; t++) s.step(1, { x: 0, z: 0 }, false)
  assert.ok(!s.stuck)
  for (let t = 0; t < 8; t++) s.step(1, { x: t / 4, z: 0 }, true)
  assert.ok(s.stuck)
  s.step(1, { x: 12, z: 0 }, true)
  assert.ok(!s.stuck)
})
