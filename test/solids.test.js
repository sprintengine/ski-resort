import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { chase, clear, newRig } from '../public/camera.js'
import { bake, choose, MADE, parts, pieces, SHAPES } from '../public/homes.js'
import { newSkier, step } from '../public/ski.js'
import { solidity, topAt } from '../public/solids.js'
import { dice } from '../public/shapes.js'
import { obstacles } from '../public/world.js'

const house = (x, z, more = {}) => ({ x, y: 0, z, w: 10, d: 12, a: 0, wall: 5.5, low: 1, kind: 0, ...more })
const built = (...houses) => {
  const s = solidity()
  s.add(houses.flatMap(parts))
  return s
}
const within = (b, p, r = 0) => {
  const [c, s, x, z] = [Math.cos(b.a), Math.sin(b.a), p.x - b.x, p.z - b.z],
    [u, v] = [x * c - z * s, x * s + z * c]
  return Math.abs(u) < b.w / 2 + r && Math.abs(v) < b.d / 2 + r && p.y > b.low - r && p.y < topAt(b, u) + r
}
// A flat place with a few houses on it, for a skier.
function hamlet(houses, height = () => 0) {
  const things = obstacles()
  things.build(houses.map((h) => ({ x: h.x, z: h.z, reach: 12, parts: parts(h) })))
  const normal = (x, z) => {
    const [u, v] = [(height(x - 1, z) - height(x + 1, z)) / 2, (height(x, z - 1) - height(x, z + 1)) / 2],
      l = 1 / Math.hypot(u, 1, v)
    return [u * l, l, v * l]
  }
  return { ...things, height, normal, piste: () => 1 }
}

test('a building in the grid stops you just as one in the list does, also far from its middle', () => {
  const barn = { x: 15, z: -33, w: 40, d: 12, a: 0.6, top: 9, reach: 22 },
    [listed, gridded, empty] = [obstacles(), obstacles(), obstacles()]
  listed.solids.push(barn)
  gridded.build([barn])
  let stopped = 0
  for (let x = -20; x < 50; x += 1.7)
    for (let z = -70; z < 5; z += 1.7) {
      const p = { x, y: 2, z },
        q = { ...p }
      assert.deepEqual(gridded.wall(p, 0.4), listed.wall(q, 0.4))
      assert.deepEqual(p, q)
      assert.equal(gridded.clear(x, z, 5), listed.clear(x, z, 5))
      if (p.x !== x) stopped++
    }
  assert.ok(stopped > 50)
  assert.equal(empty.wall({ x: 15, y: 2, z: -33 }), null)
})
test('a point is within a house that stands at a slant, and not beside or over it', () => {
  const o = obstacles(),
    barn = { x: 15, z: -33, w: 40, d: 12, a: 0.6, top: 9, reach: 22 }
  o.build([barn])
  const at = (u, v, y, r) => {
    const c = Math.cos(barn.a),
      s = Math.sin(barn.a)
    return o.within(barn.x + u * c + v * s, y, barn.z - u * s + v * c, r)
  }
  assert.ok(at(0, 0, 5, 0) && at(19, 5, 5, 0) && at(-19, -5, 5, 0))
  assert.ok(!at(21, 0, 5, 0) && !at(0, 7, 5, 0) && !at(19, 0, 9.5, 0))
  assert.ok(at(21, 0, 5, 2) && at(0, 0, 10, 2), 'and near it is within as well, for somebody who needs room')
})
test('the crown of a tree gets narrower towards the top, and trees can be left out', () => {
  const o = obstacles()
  o.plant([[3, 100, 4, 10, 0.5]])
  assert.ok(o.within(5, 101, 4, 0) && !o.within(5, 108, 4, 0) && o.within(3, 109, 4, 0))
  assert.ok(!o.within(3, 111, 4, 0) && !o.within(3, 105, 4, 0, false) && !o.within(9, 101, 4, 0))
})

test('whoever stands in two houses that stand in each other gets out of both', () => {
  const two = [house(0, 0), house(7, 3, { a: 0.4 })],
    s = built(...two)
  for (let x = -8; x < 16; x += 0.9)
    for (let z = -9; z < 12; z += 0.9) {
      const p = { x, y: 0.1, z }
      s.push(p, 0.55)
      assert.equal(s.push({ ...p }, 0.5), null, `${x}, ${z}`)
    }
})
test('you can go under a balcony that is high enough, and not under one that is low', () => {
  // The floor of the lowest balcony is 2.6 m over the ground, and it stands out 1.4 m in front of the wall.
  const s = built(house(0, 0)),
    out = parts(house(0, 0)).find((b) => b.low > 1 && !b.pitch)
  assert.equal(s.push({ x: out.x, y: 0.2, z: out.z }, 0.2, 1.75), null)
  assert.ok(s.push({ x: out.x, y: out.low - 1, z: out.z }, 0.2, 1.75))
})
test('the view ends where a house begins, as a look at every step of the way says', () => {
  const roll = dice(11),
    houses = Array.from({ length: 12 }, () => house(roll() * 70, roll() * 70, { a: roll() * 6, w: 7 + roll() * 9 })),
    all = houses.flatMap(parts),
    s = built(...houses)
  let blocked = 0
  for (let n = 0; n < 500; n++) {
    const [a, b] = [0, 1].map(() => ({ x: roll() * 70, y: 1 + roll() * 9, z: roll() * 70 }))
    if (all.some((o) => within(o, a, 0.02))) continue
    const t = s.sight(a, b, 0, 0)
    let first = 1
    for (let i = 0; i <= 2000 && first === 1; i++) {
      const k = i / 2000
      if (all.some((o) => within(o, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }))) first = k
    }
    if (first < 1) blocked++
    assert.ok(Math.abs(t - first) < 0.002 || (first === 1 && t < 1), `${t} is not ${first}`)
  }
  assert.ok(blocked > 100)
})
test('all that is drawn of a house is in what is solid of it', () => {
  for (const [i, shape] of SHAPES.entries()) {
    const kind = { church: 2, hotel: 3, barn: 4 }[shape.style] || 0,
      // A little larger than the shape, so that it is stretched.
      [w, d] = shape.front ? [shape.d, shape.w] : [shape.w, shape.d],
      h = house(0, 0, { w: w * 1.1, d: d * 1.05, wall: shape.h * 1.05, kind, a: 0.3 }),
      { size, turn, shape: got } = choose(h)
    if (got !== i) continue
    const b = bake(pieces(i, 0)),
      list = parts(h)
    let out = 0
    for (let k = 0; k < b.solid * 3; k++) {
      const what = b.col[k * 4 + 3] % 8,
        [x, y, z] = b.at.subarray(k * 3, k * 3 + 3)
      // Chimneys and the top of a tower are too high for anybody. The struts under a balcony are left out, or nobody could go there.
      // The steps are low enough to ski over, and the skis and the lantern beside the door give way.
      if (y > shape.h + 1 || y < 0.2 || shape.style === 'church' || what === MADE.plain) continue
      const low = y < shape.h - 1,
        far = (v, half, k) =>
          Math.sign(v) * (Math.min(Math.abs(v), half) * k + Math.max(0, Math.abs(v) - half) * (low && kind !== 4 ? 1 : k)),
        [u, t] = [far(x, shape.w / 2, size[0]), far(z, shape.d / 2, size[2])],
        up = y > shape.h ? shape.h * size[1] + (y - shape.h) * size[3] : y * size[1],
        p = { x: u * Math.cos(turn) + t * Math.sin(turn), y: up, z: t * Math.cos(turn) - u * Math.sin(turn) }
      if (what === MADE.snow || list.some((o) => within(o, p, 0.3))) continue
      if (low && Math.max(Math.abs(u) - w / 2, Math.abs(t) - d / 2) > 0) out++
    }
    assert.ok(out < b.solid * 0.02, `shape ${i}: ${out} of ${b.solid * 3}`)
  }
})
const idle = { turn: 0, forward: false, back: false, tuck: false }
test('along the front of a house you scrape past, and into it you fall', () => {
  const world = hamlet([house(0, 0, { w: 40, d: 12 })]),
    go = (yaw, x, z, v = 14) => {
      const me = newSkier(x, z, world)
      me.yaw = yaw
      me.v.set(v * Math.sin(yaw), 0, v * Math.cos(yaw))
      const heard = []
      for (let i = 0; i < 120 && !heard.length; i++)
        step(me, idle, world, 1 / 120, (what) => what === 'crash' && heard.push(what))
      return { me, heard }
    },
    past = go(Math.PI / 2 - 0.2, -15, 7.6 + 1.5)
  // It goes towards positive x, and a little towards the wall behind z = 6.
  const along = go(Math.PI / 2 + 0.2, -15, 7.6)
  assert.deepEqual(past.heard, [])
  assert.deepEqual(along.heard, [])
  assert.ok(along.me.v.length() > 8 && along.me.p.z > 6.5)
  assert.deepEqual(go(Math.PI, 5, 14).heard, ['crash'])
  // As fast as people go in a street, it only stops them.
  const slow = go(Math.PI, 5, 11, 7)
  assert.deepEqual(slow.heard, [])
  assert.ok(slow.me.v.length() < 1 && slow.me.p.z > 6)
})
test('whoever pushes on beside a wall gets along it, even with the skis turned towards it', () => {
  const world = hamlet([house(0, 0, { w: 40, d: 12 })]),
    me = newSkier(-12, 6.7, world)
  me.yaw = Math.PI / 2 + 0.7
  for (let i = 0; i < 600; i++) step(me, { ...idle, forward: true }, world, 1 / 120, (what) => assert.notEqual(what, 'crash'))
  assert.ok(me.p.x > -2, `${me.p.x}`)
})
test('whoever jumps on a roof slides off it, and is never inside the house', () => {
  const h = house(0, 0),
    world = hamlet([h]),
    me = newSkier(1.5, 0, world),
    [walls] = parts(h)
  me.p.set(1.5, 14, -1)
  me.v.set(0, 0, 2)
  me.air = true
  const heard = []
  for (let i = 0; i < 480; i++) {
    step(me, idle, world, 1 / 120, (what) => heard.push(what))
    assert.ok(!within(walls, { ...me.p, y: me.p.y + 0.9 }), `${i}`)
  }
  assert.ok(!heard.includes('crash'))
  assert.ok(!me.air && Math.abs(me.p.x) > 6 && me.p.y < 0.01)
})
test('the camera stays out of the houses in a narrow lane, and sees the skier', () => {
  const row = [-24, -8, 8, 24, 40].flatMap((z) => [house(-9, z, { d: 15, w: 11 }), house(9, z, { d: 15, w: 11 })]),
    s = built(...row),
    all = row.flatMap(parts),
    rig = newRig(),
    p = new THREE.Vector3(0, 0, -30)
  for (let i = 0; i < 700; i++) {
    const t = i / 60
    p.z = -30 + t * 6
    p.x = 2.4 * Math.sin(t * 1.1)
    chase(rig, p, 0.9 * Math.sin(t * 0.8), 6, 1 / 60, () => 0)
    clear(rig, new THREE.Vector3(rig.mid.x, p.y + 1.5, rig.mid.z), 1 / 60, s.sight, () => 0)
    if (i > 5) assert.ok(!all.some((b) => within(b, rig.eye)), `${i}`)
    assert.ok(s.sight({ x: p.x, y: 1.5, z: p.z }, rig.eye, 0, 0) === 1 || i < 6, `it cannot see at ${i}`)
  }
})
