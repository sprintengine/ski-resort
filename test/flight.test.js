import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BESIDE, flight, pad, wants } from '../public/flight.js'

const { abs, atan2, cos, hypot, max, sin } = Math
const flat = { height: () => 100 },
  // A round hill that falls away on every side, with a wall of rock behind it.
  hill = { height: (x, z) => 100 - 0.0004 * (x * x + z * z) + Math.min(180, max(0, -120 - z)) },
  ways = [0, 1, 2.5, -2]
const off = (a, b) => abs(atan2(sin(a - b), cos(a - b)))

test('it lands beside the skier, on the side that has room', () => {
  for (const yaw of ways) {
    const spot = { x: 5, z: -9, yaw },
      p = pad(flat, spot)
    assert.ok(abs(hypot(p.x - spot.x, p.z - spot.z) - BESIDE) < 1e-9)
    // The door on that side of it looks at them.
    const right = [cos(yaw) * p.side, -sin(yaw) * p.side]
    assert.ok((spot.x - p.x) * right[0] + (spot.z - p.z) * right[1] > BESIDE - 0.01)
  }
  const left = pad({ ...flat, clear: (x) => x > 0 }, { x: 0, z: 0, yaw: 0 })
  assert.ok(left.x > 0)
  assert.equal(pad({ ...flat, clear: () => false }, { x: 0, z: 0 }), null)
})
test('nobody can be fetched from where it cannot land, but it always brings those who have been promised a place', () => {
  const wood = { ...flat, clear: () => false }
  assert.equal(flight(wood, { x: 0, z: 0 }, { call: true }), null)
  assert.ok(flight(wood, { x: 0, z: 0 }))
})
test('it stays over the ground, lands where it said, and goes away again', () => {
  for (const world of [flat, hill])
    for (const yaw of ways)
      for (const call of [false, true]) {
        const f = flight(world, { x: 0, z: 0, yaw }, { call })
        let was = f.at(0)
        assert.ok(hypot(was.x, was.z) > 250)
        for (let t = 0; t < f.gone; t += 1 / 60) {
          const h = f.at(t)
          assert.ok(h.y > world.height(h.x, h.z) - 0.01, `under the ground at ${t}`)
          assert.ok(hypot(h.x - was.x, h.z - was.z) < 4, `a jump at ${t}`)
          assert.ok(abs(h.y - was.y) < 2, `a leap at ${t}`)
          assert.ok(off(h.yaw, was.yaw) < 0.08, `a sudden turn at ${t}`)
          was = h
        }
        const down = f.at(f.there + 0.5)
        assert.ok(hypot(down.x - f.pad.x, down.z - f.pad.z) < 1e-9 && off(down.yaw, yaw) < 1e-9)
        assert.ok(down.y - world.height(down.x, down.z) < 0.6)
        if (!call) assert.ok(hypot(was.x, was.z) > 200)
      }
})
test('whoever it brings looks the way that they are going to ski all along, so nothing swings round', () => {
  for (const world of [flat, hill])
    for (const yaw of ways) {
      const f = flight(world, { x: 0, z: 0, yaw })
      for (let t = 0; t < f.out; t += 0.1) assert.ok(off(f.at(t).yaw, yaw) < 0.8, `it looks elsewhere at ${t}`)
      // It leaves without crossing in front of them.
      for (let t = f.out; t < f.gone; t += 0.1) {
        const h = f.at(t)
        assert.ok((h.x * cos(yaw) - h.z * sin(yaw)) * f.pad.side < 0, `it is on their other side at ${t}`)
      }
    }
})
test('somebody gets out once it has landed, and gets in before it leaves', () => {
  const to = flight(flat, { x: 0, z: 0 }),
    away = flight(flat, { x: 0, z: 0 }, { call: true })
  assert.equal(to.stepped(to.there), 0)
  assert.equal(to.stepped(to.out), 1)
  assert.equal(away.stepped(away.there), 1)
  assert.equal(away.stepped(away.out), 0)
  assert.ok(away.end > away.out)
})
test('it is only offered to somebody who has come down some way', () => {
  const top = { x: 0, y: 800, z: 0 }
  assert.ok(!wants({ x: 30, y: 790, z: 0 }, top))
  assert.ok(wants({ x: 300, y: 600, z: 0 }, top))
  assert.ok(wants({ x: 900, y: 780, z: 0 }, top))
})
