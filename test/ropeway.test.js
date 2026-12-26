import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, EMPTIES, liftSeconds, NIGHT, untilLast } from '../public/clock.js'
import { lane, PACE } from '../public/queue.js'
import { build, LIFT } from '../public/world.js'
import * as rope from '../public/ropeway.js'

const slope = (x, z) => 900 - 0.45 * z + 20 * Math.sin(x / 90) + 14 * Math.sin(z / 70)
const line = (kind, long, turn, pylons = 0, ground = slope) => {
  const at = (d) => [d * Math.sin(turn), 600 - d * Math.cos(turn)]
  const points = Array.from({ length: pylons + 2 }, (_, i) => at((long * i) / (pylons + 1)))
  return rope.route({ kind, name: 'x', points: points.map(([x, z]) => [x, ground(x, z), z]) }, ground)
}
const cliff = (x, z) => 100 + (z < 100 ? 380 : 0) + (600 - z) * 0.2
const ALL = [
  line('chair', 1500, 0.3, 12),
  line('chair', 400, 1.2, 0),
  line('chair', 2400, -1.1, 18),
  line('drag', 600, 0.9, 5),
  line('gondola', 6400, 0.4, 40),
  line('gondola', 3000, -0.9, 0),
]

test('chairs, gondolas and bars clear the snow all the way, on pylons of a sensible height', () => {
  for (const way of ALL) {
    for (let d = 30; d < way.whole - 30; d += 5) {
      const room = way.height(d) - slope(...way.plan(d))
      assert.ok(room > way.k.clear - 1.2, `${way.kind} of ${way.whole | 0} m has ${room} m of room at ${d}`)
    }
    for (const p of way.posts.slice(1, -1)) {
      assert.ok(p.top - p.foot <= (way.kind === 'gondola' ? 72 : rope.HIGHEST + 2) && p.top - p.foot >= way.k.tall)
      assert.equal(Math.round(p.top - p.foot) % 2, 0)
    }
  }
})
test('a lift that is made like the one at home goes round like the one at home', () => {
  const world = build(),
    points = [LIFT.z0, LIFT.z1].map((z) => [LIFT.x, world.height(LIFT.x, z), z]),
    way = rope.route({ kind: 'chair', name: '', points }, world.height),
    p = rope.loop(way).carrier(0, 0.01)
  assert.ok(Math.abs(p.x - LIFT.x - 2.9) < 0.1 && p.z < LIFT.z0 + 0.1)
  rope.lanes(way).forEach((l, i) =>
    l.pts.forEach((q, j) => {
      const h = lane(i ? 1 : -1).pts[j]
      assert.ok(Math.hypot(q[0] - h[0], q[1] - h[1]) < 1e-6)
    }),
  )
})
test('the carriers keep their distance, never jump, and take every ticket in turn', () => {
  for (const way of ALL) {
    const l = rope.loop(way)
    assert.ok(l.secs > 12 && l.secs < way.k.most + 25, `${way.kind} takes ${l.secs}`)
    let was = l.carrier(3, 1000)
    for (let t = 1000; t < 1000 + l.n / PACE; t += 0.1) {
      const c = l.carrier(3, t),
        gone = Math.hypot(c.x - was.x, c.y - was.y, c.z - was.z)
      assert.ok(gone < 9.5, `${way.kind} jumped ${gone} m at ${c.d}`)
      was = c
    }
    const now = l.count(5000),
      next = Math.ceil(now),
      c = l.carrier(l.chairFor(next), 5000 + (next - now) / PACE)
    assert.equal(c.ticket, next)
    assert.ok(Math.abs(c.d - 2.4) < 0.3, `the chair for a ticket is at ${c.d}`)
  }
})
test('whoever gets on before a lift shuts is at the top before it stands still', () => {
  for (const way of ALL) {
    const { secs } = rope.loop(way)
    let sec = 0
    while (rope.open(secs, sec)) sec++
    assert.ok(sec + 95 + secs < EMPTIES, `${way.kind} ${sec} ${secs}`)
  }
  assert.equal(liftSeconds(DAY + NIGHT - 1), EMPTIES)
})

const high = rope.route(
    {
      kind: 'cable',
      name: 'x',
      points: [
        [-300, cliff(-300, 600), 600],
        [300, cliff(300, 60), 60],
        [900, cliff(900, -500), -500],
      ],
    },
    cliff,
  ),
  cars = rope.shuttle(high)
test('the cable car clears the cliffs, and its mast is not taller than a mast can be', () => {
  for (let d = 60; d < high.whole - 60; d += 5) {
    const under = high.height(d) - high.k.hang - cliff(...high.plan(d))
    assert.ok(under > 1.5, `${under} m under the floor at ${d}`)
  }
  assert.ok(high.posts[1].top - high.posts[1].foot <= 95)
})
test('the two cabins pass half way, and are at opposite ends when the doors are open', () => {
  let met = 0,
    was = null
  for (let sec = 0; sec < 2 * (DAY + NIGHT); sec += 0.25) {
    const [a, b] = [0, 1].map((c) => cars.cabin(c, sec))
    assert.ok(Math.abs(a.d + b.d - high.whole) < 1e-6)
    if (was) {
      assert.ok(Math.abs(a.d - was.d) < 14, `a cabin jumped at ${sec}`)
      if ((a.d - high.whole / 2) * (was.d - high.whole / 2) < 0) met++
    }
    if (cars.doors(sec) > 0) assert.ok(a.d < 0.01 || a.d > high.whole - 0.01)
    assert.ok(Math.abs(a.swing) < 0.12)
    was = a
  }
  assert.equal(met, 2 * rope.TRIPS)
})
test('a ride takes about a minute, the doors stay open long enough, and the last cabin leaves after the lifts shut', () => {
  assert.ok(cars.ride >= 60 && cars.ride <= 75)
  assert.ok(cars.wait > 11 && cars.wait < 30, `${cars.wait}`)
  const shut = untilLast(0),
    { leaves } = cars.when(shut - 0.5)
  assert.ok(leaves < 2 && cars.when(shut + 2).moving)
  assert.ok(!cars.when(DAY + NIGHT - 1).moving)
})
test('nobody is let in when the doors are closing or the cabin is on its way', () => {
  for (let sec = 0; sec < DAY; sec += 0.2)
    if (rope.canBoard(cars, sec)) assert.ok(cars.doors(sec + 1.6) > 0 && !cars.when(sec + 1.6).moving)
  assert.ok(
    [0, 100, 200, 300].every((from) => Array.from({ length: 90 }, (_, i) => from + i).some((s) => rope.canBoard(cars, s))),
  )
})
test('you join a lane only between its ropes', () => {
  const l = rope.straight(rope.frame(10, 20, 0, -1), [0, 6, 12, 24])
  assert.ok(Math.abs(rope.entered(l, 2, 10, 20 + 20, 1.4) - 20) < 1e-6)
  assert.equal(rope.entered(l, 2, 13, 40, 1.4), -1)
  assert.equal(rope.entered(l, 2, 10, 60, 1.4), -1)
})
test('the snow is level where a station stands, and untouched away from it', () => {
  const pads = [{ x: 100, z: 50, w: 20, d: 40, a: 0.6, y: 7 }]
  assert.equal(rope.level(pads, 100, 50, 3), 7)
  assert.equal(rope.level(pads, 100 + 15 * Math.sin(0.6), 50 + 15 * Math.cos(0.6), 3), 7)
  assert.equal(rope.level(pads, 160, 50, 3), 3)
  const edge = rope.level(pads, 100 + 16 * Math.cos(0.6), 50 - 16 * Math.sin(0.6), 3)
  assert.ok(edge > 3 && edge < 7)
})
test('a pad may be tilted, and where two meet there is no step', () => {
  const pads = [
    { x: 0, z: 0, w: 20, d: 20, a: 0, y: 5 },
    { x: 18, z: 0, w: 12, d: 6, a: 0, y: 6, gx: 0.1, gz: 0, rim: 8 },
  ]
  assert.ok(Math.abs(rope.level(pads.slice(1), 22, 1, 0) - 6.4) < 1e-9)
  // The edge of the second one hardly lifts the first one, which has a station on it.
  assert.ok(Math.abs(rope.level(pads, 5, 0, 3) - 5) < 0.1)
  for (let x = -40, was = 3; x < 60; x += 0.1) {
    const y = rope.level(pads, x, 0.5, 3)
    assert.ok(Math.abs(y - was) < 0.1, `a step of ${y - was} m at ${x}`)
    was = y
  }
})
test('a cutting takes snow away in front of a station, and never puts any there', () => {
  // The rope falls steeply from the upper station, which stands on level ground at the top of a slope.
  const pads = [high.posts[0], high.posts.at(-1)].map((p) => ({ x: p.x, z: p.z, w: 20, d: 36, a: p.yaw, y: p.foot })),
    all = [...pads, ...rope.cuttings(high, pads)]
  assert.ok(all.length > pads.length)
  let most = 0
  for (let d = 0; d < high.whole; d += 1.5)
    for (const u of [-12, -5, 0, 5, 12]) {
      const p = high.at(d, 0),
        [x, z] = rope.frame(p.x, p.z, p.fx, p.fz)(u, 0),
        [was, now] = [pads, all].map((list) => rope.level(list, x, z, cliff(x, z)))
      assert.ok(now <= was + 1e-9, `${now - was} m more at ${d}`)
      most = Math.max(most, was - now)
    }
  assert.ok(most > 1, `${most}`)
})
test('a rope is lifted to where the real snow needs it, and only there', () => {
  const l = { kind: 'chair', name: '', points: Array.from({ length: 9 }, (_, i) => [0, slope(0, 600 - i * 100), 600 - i * 100]) },
    was = rope.route(l, slope),
    now = rope.route({ ...l, snow: [[350, was.height(350) + 4]] }, slope)
  assert.ok(now.height(350) > was.height(350) + 3.9)
  for (let d = 0; d <= was.whole; d++) assert.ok(now.height(d) >= was.height(d) - 1e-9)
  for (const d of [100, 700]) assert.equal(now.height(d), was.height(d))
})
test('no tree may stand in a strip, and those beside it and past its ends may', () => {
  const all = [rope.strip([0, 0], [100, 0], 5), rope.strip([0, 50], [0, 50], 3)]
  for (const [x, z] of [
    [50, 4],
    [0, -4],
    [103, 0],
    [0, 52],
  ])
    assert.ok(rope.cleared(all, x, z), `${x}, ${z}`)
  for (const [x, z] of [
    [50, 6],
    [106, 0],
    [-6, 0],
    [4, 50],
  ])
    assert.ok(!rope.cleared(all, x, z), `${x}, ${z}`)
})

test('what hangs from a rope is where the rope is, although the way is only kept for every metre', () => {
  const way = rope.route({ kind: 'gondola', name: '', points: [[0, 0, 0], [90, 60, 700], [400, 300, 1500]] }, (x, z) => 0.1 * z + 0.3 * x),
    l = rope.loop(way)
  let far = 0
  for (let i = 0; i < l.n; i++)
    for (let t = 0; t < 40; t += 0.37) {
      const c = l.carrier(i, 1000 + t)
      if (c.d >= way.whole) continue
      const p = way.at(c.d, 1)
      far = Math.max(far, Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z), Math.abs(c.fx - p.fx), Math.abs(c.fz - p.fz))
    }
  assert.ok(far < 0.02, `off by ${far} m`)
})
