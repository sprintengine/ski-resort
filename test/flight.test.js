import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BESIDE, flight, pad, pilot, settling, wants } from '../public/flight.js'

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

const fly = (world, begin, wish, time) => {
  const h = pilot(world, begin)
  let was = { ...h.now }
  for (let t = 0; t < time; t += 1 / 60) {
    h.step(1 / 60, wish(t, h))
    const { x, y, z, yaw } = h.now
    assert.ok(y >= world.height(x, z), `in the ground at ${t}`)
    assert.ok(hypot(x - was.x, z - was.z) < 1 && abs(y - was.y) < 1.2 && off(yaw, was.yaw) < 0.03, `a jump at ${t}`)
    was = { ...h.now }
  }
  return h
}
test('somebody can fly it: forwards, round, up and down, and it hovers when they let go', () => {
  const begin = { x: 0, y: 160, z: 0, yaw: 0 }
  assert.ok(fly(flat, begin, () => ({ ahead: 1 }), 10).now.z > 250)
  assert.ok(fly(flat, begin, () => ({ turn: 1 }), 3).now.yaw > 1)
  assert.ok(fly(flat, begin, () => ({ up: 1 }), 4).now.y > 200)
  const down = fly(flat, begin, () => ({ up: -1 }), 15)
  assert.ok(down.above() < 0.2 && down.speed < 1)
  const still = fly(flat, begin, (t) => ({ ahead: t < 3 ? 1 : 0 }), 12)
  assert.ok(still.speed < 0.2 && abs(still.now.y - 160) < 3)
})
test('it climbs over a mountain by itself, stays above trees, and does not leave the map', () => {
  const wall = { height: (x, z) => 100 + 400 * Math.min(1, max(0, (z - 200) / 350)) }
  assert.ok(fly(wall, { x: 0, y: 120, z: 0, yaw: 0 }, () => ({ ahead: 1 }), 30).now.y > 495)
  assert.ok(fly({ ...flat, clear: () => false }, { x: 0, y: 160, z: 0, yaw: 0 }, () => ({ up: -1 }), 15).above() > 14)
  const edge = fly(flat, { x: 0, y: 160, z: 0, yaw: 0 }, () => ({ ahead: 1 }), 40)
  assert.ok(edge.now.z <= 900 && edge.speed < 30)
})
test('it comes down beside the skier without turning round', () => {
  for (const world of [flat, hill])
    for (const [x, z, y] of [[0, 0, 101], [60, 40, 190], [-150, 90, 300]]) {
      const from = { x, z, y, yaw: 1.2, pitch: 0.1, bank: -0.2 },
        s = settling(world, from, { x: 5, z: 8 })
      let was = s.at(0)
      assert.ok(hypot(was.x - x, was.y - y, was.z - z) < 1e-9)
      for (let t = 0; t < s.gone; t += 1 / 60) {
        const h = s.at(t)
        assert.ok(h.y > world.height(h.x, h.z) - 0.01, `under the ground at ${t}`)
        assert.ok(hypot(h.x - was.x, h.z - was.z) < 4 && abs(h.y - was.y) < 2)
        if (t < s.out) assert.equal(h.yaw, 1.2)
        was = h
      }
      const down = s.at(s.there)
      assert.ok(abs(hypot(down.x - 5, down.z - 8) - BESIDE) < 1e-9)
    }
})
