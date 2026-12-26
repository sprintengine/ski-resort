// The view and the body follow the run, whichever way it goes, and they do it slowly.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { along, downhill, follow, newCourse } from '../public/along.js'
import { chase, newRig } from '../public/camera.js'
import { way } from '../public/ski.js'
import { build, LIFT } from '../public/world.js'

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const apart = (a, b) => Math.abs(wrap(a - b))
// A plain slope that falls away towards `fall`, with runs on it that are 15 m to each side of their points.
const slope = (fall, lines, steep = 0.25) => ({
  height: (x, z) => -steep * (x * Math.sin(fall) + z * Math.cos(fall)),
  runs: lines.map((pts) => ({ pts, w: 15 })),
})
// A place so many metres along a line, and so many to the left of it.
function on(pts, m, aside = 0) {
  for (let i = 1; ; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (m > long && i < pts.length - 1) m -= long
    else {
      const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      return [a[0] + u * m + v * aside, a[1] + v * m - u * aside]
    }
  }
}
// Someone who moves from place to place at 60 frames a second, and what the camera does.
function film(world, at, seconds, speed = 12, facing = 0) {
  const course = newCourse(),
    rig = newRig(),
    seen = []
  for (let i = 0, turn = 0; i < seconds * 60; i++) {
    const [x, z] = at((i / 60) * speed, i / 60),
      { view, at: place } = follow(course, world, x, z, 1 / 60, facing)
    chase(rig, new THREE.Vector3(x, world.height(x, z), z), view, speed, 1 / 60, world.height)
    seen.push({ x, z, place, view, yaw: rig.yaw, turn: Math.abs(rig.turn), gather: Math.abs(rig.turn - turn) * 60 })
    turn = rig.turn
  }
  return seen
}
const most = (seen, what) => Math.max(...seen.map((s) => s[what]))
const gentle = (seen) => {
  assert.ok(most(seen, 'turn') <= 0.45, `turned at ${most(seen, 'turn')}`)
  assert.ok(most(seen, 'gather') < 0.72, `gathered ${most(seen, 'gather')}`)
}
const compass = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)

test('the view and the body look along a straight run in every direction, across a slope and on the flat', () => {
  for (const to of compass)
    for (const [fall, steep] of [
      [to, 0.3],
      [to + Math.PI / 2, 0.3],
      [to - Math.PI / 2, 0.3],
      [to, 0],
    ]) {
      const line = [
          [0, 0],
          [Math.sin(to) * 900, Math.cos(to) * 900],
        ],
        world = slope(fall, [line], steep),
        seen = film(world, (m) => on(line, m, 12 * Math.sin(m / 12)), 30, 12, to)
      // Until it is clear that they follow the run, the wide turns may draw the view a little to the side.
      seen.forEach((s, i) => assert.ok(apart(s.yaw, to) < (i < 900 ? 0.3 : 0.01), `${s.yaw} and not ${to}`))
      const { x, z } = seen.at(-1)
      assert.ok(apart(way(world, x, z), to) < 0.01)
    }
})
test('beside the runs the view goes the way that they move, whatever the hill does, and stays while they stand still', () => {
  for (const to of compass) assert.ok(apart(downhill(slope(to, []), 5, 5), to) < 0.001)
  assert.ok(apart(downhill({ ...slope(Math.PI / 2, []), lean: 0.25 }, 5, 5), Math.PI / 2) > 0.5)
  const was = { at: -1, view: 2, sure: 1 }
  for (const to of compass)
    assert.ok(apart(along(slope(0, []), 0, 0, [9 * Math.sin(to), 9 * Math.cos(to)], was).view, to) < 0.001)
  assert.ok(apart(along(slope(0, []), 0, 0, [0.5, 0], was).view, 2) < 0.001)
  const world = slope(0, [
    [
      [0, 0],
      [0, 900],
    ],
  ])
  assert.equal(along(world, 15 + 25, 400, [0, 9]).on, 0, 'the run has let go 25 m beyond its edge')
  assert.ok(along(world, 14, 400, [0, 9]).on > 0.99)
})
test('it begins to turn before a bend, and turns with it', () => {
  const line = [
      [0, 0],
      [0, 300],
      [300, 300],
    ],
    seen = film(slope(0.8, [line]), (m) => on(line, m), 45)
  assert.ok(seen[Math.round((290 / 12) * 60)].yaw > 0.2)
  assert.ok(apart(seen.at(-1).yaw, Math.PI / 2) < 0.05)
  gentle(seen)
})
test('in turns that are close together it takes the middle course', () => {
  const line = Array.from({ length: 200 }, (_, i) => [25 * Math.sin((i * 4 * Math.PI) / 70), i * 4]),
    seen = film(slope(0, [line]), (m) => on(line, m), 60)
  assert.ok(Math.atan2(line[1][0], line[1][1]) > 0.8, 'the run itself swings far')
  for (const s of seen.slice(600, 3000)) assert.ok(Math.abs(s.yaw) < 0.25, String(s.yaw))
  gentle(seen)
})
test('where a run forks it stays with the one that you take, and changes at most once', () => {
  const left = [
      [0, 0],
      [0, 300],
      [300, 600],
    ],
    right = [
      [0, 296],
      [-300, 600],
    ],
    world = slope(0, [left, right])
  for (const line of [left, [[0, 0], ...right]])
    for (const wide of [0, 10]) {
      const seen = film(world, (m) => on(line, m, wide * Math.sin(m / 14)), 48),
        runs = seen.map((s) => s.place > 180),
        changes = runs.filter((r, i) => i && r !== runs[i - 1]).length,
        [a, b] = line.slice(-2)
      assert.ok(changes <= 1, `${changes} changes`)
      assert.equal(runs.at(-1), line !== left)
      assert.ok(apart(seen.at(-1).yaw, Math.atan2(b[0] - a[0], b[1] - a[1])) < 0.1)
      gentle(seen)
    }
})
test('where runs start together, the view begins the way that you face, and how you move decides which one it follows', () => {
  // Like the top of the lift at home: three runs part within a few metres, and the nearest one is not the one that you take.
  const ways = [-0.95, -0.1, 0.85],
    world = slope(
      0,
      ways.map((a, i) => [
        [10 * i - 10, 0],
        [10 * i - 10 + Math.sin(a) * 600, Math.cos(a) * 600],
      ]),
    )
  ways.forEach((a, i) => {
    const seen = film(world, (m) => [-15 + Math.sin(a) * m, 5 + Math.cos(a) * m], 25, 6, 0.9),
      after = (s) => apart(seen[s * 60].yaw, a)
    assert.ok(apart(seen[0].yaw, 0.9) < 0.01, 'the way that they face')
    for (let s = 1; s < 25; s++) assert.ok(after(s) < after(s - 1) + 0.12, `run ${i}: ${after(s)} after ${s} seconds`)
    assert.ok(after(10) < 0.35 && after(24) < 0.1, `run ${i}: ${after(10)} and then ${after(24)}`)
    assert.ok(ways.every((b, j) => i === j || apart(seen.at(-1).view, b) > 0.5))
    gentle(seen)
  })
  // Someone who gets off and stands there keeps the view that they had.
  for (const s of film(world, () => [-15, 5], 10, 0, 0.9)) assert.ok(apart(s.view, 0.9) < 0.01)
})
test('getting off the lift at home, the view begins ahead and no run turns it away from where you go', () => {
  const world = build()
  for (const [x, z] of [
    [-20, -700],
    [130, -715],
    [-150, -720],
  ]) {
    const [u, v] = [LIFT.x + 5, LIFT.z1 + 3],
      to = Math.atan2(x - u, z - v),
      seen = film(world, (m) => [u + Math.sin(to) * m, v + Math.cos(to) * m], 14, 5, 0.9)
    assert.ok(apart(seen[0].yaw, 0.9) < 0.01)
    for (const s of seen.slice(8 * 60)) assert.ok(apart(s.yaw, to) < 0.5, `${s.yaw} and not ${to}`)
    gentle(seen)
  }
})
test('a run that crosses yours does not turn the view, and one that yours ends on does', () => {
  const mine = [
      [0, 0],
      [0, 600],
    ],
    other = [
      [-400, 300],
      [400, 300],
    ],
    end = [
      [-400, 610],
      [400, 610],
    ]
  for (const s of film(slope(0.5, [mine, other]), (m) => on(mine, m, 8 * Math.sin(m / 12)), 45).slice(900))
    assert.ok(Math.abs(s.yaw) < 0.01)
  const seen = film(slope(0.8, [mine, end]), (m) => (m < 600 ? on(mine, m) : [m - 600, 605]), 70)
  assert.ok(apart(seen.at(-1).yaw, Math.PI / 2) < 0.05)
  gentle(seen)
})
test('leaving a run lets the view go where they go, bit by bit, and joining it again turns it back', () => {
  const line = [
      [0, 0],
      [1500, 0],
    ],
    out = (m) => 45 * (1 - Math.cos((Math.min(m, 900) / 900) * 2 * Math.PI)),
    seen = film(slope(0, [line]), (m) => [m, out(m)], 100)
  const far = seen.filter((s) => s.z > 70)
  far.forEach((s) =>
    assert.ok(
      apart(s.view, Math.atan2(1, (45 * 2 * Math.PI * Math.sin((s.x / 900) * 2 * Math.PI)) / 900)) < 0.2,
      'the way they move',
    ),
  )
  assert.ok(apart(seen.at(-1).yaw, Math.PI / 2) < 0.02, 'and along the run again')
  seen.forEach((s, i) => assert.ok(!i || apart(s.view, seen[i - 1].view) < 0.03, 'the way to look never jumps'))
  gentle(seen)
})
test('someone who goes the wrong way along a run looks where they go, and someone who stands still looks along it', () => {
  const world = slope(0, [
    [
      [0, 0],
      [900, 0],
    ],
  ])
  assert.ok(apart(along(world, 400, 3, [-9, 0]).view, -Math.PI / 2) < 0.01)
  assert.ok(apart(along(world, 400, 3).view, Math.PI / 2) < 0.01)
  assert.ok(apart(along(world, 400, 3, [0, 9]).view, Math.PI / 2) < 0.01, 'and so does someone who cuts across it')
})
test('a run may say how wide it is at each point', () => {
  const pts = [
      [0, 0, 5],
      [900, 0, 60],
    ],
    world = { ...slope(0, []), runs: [{ pts }] }
  assert.ok(along(world, 20, 40).on < 0.1 && along(world, 800, 40).on > 0.99)
  assert.ok(apart(way(world, 800, 40), Math.PI / 2) < 0.01 && Math.abs(way(world, 20, 40)) < 0.01)
})
test('the way that the body faces is what it was when every point of every run was looked at', () => {
  const world = build(),
    smooth = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
    h = world.height
  for (let x = -450; x <= 450; x += 29)
    for (let z = -840; z <= 900; z += 31) {
      let u = 0,
        v = 0,
        on = 0
      for (const { pts, w } of world.runs)
        pts.slice(1).forEach(([a, b], i) => {
          const part = Math.max(0, 1 - ((a - x) ** 2 + (b - z) ** 2) / (w + 17) ** 2) ** 2
          u += (a - pts[i][0]) * part
          v += (b - pts[i][1]) * part
          on = Math.max(on, 1 - smooth(w, w + 15, Math.hypot(a - x, b - z)))
        })
      const [a, b] = [h(x - 20, z) - h(x + 20, z), h(x, z - 20) - h(x, z + 20) + 6],
        [run, hill] = [on && on / Math.hypot(u, v), (1 - on) / Math.hypot(a, b)]
      assert.ok(apart(way(world, x, z), Math.atan2(u * run + a * hill, v * run + b * hill)) < 1e-9, `${x} ${z}`)
    }
})
