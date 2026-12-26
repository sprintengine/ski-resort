import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { along } from '../public/along.js'
import { AREAS } from '../public/areas.js'
import { apart, atlas, dots, inside, readVillage } from '../public/houses.js'
import { lay, levelled, packRoads, readRoads, traced, unpackRoads } from '../public/roads.js'
import { newSkier, step } from '../public/ski.js'
import { nearest, SIZE, unpack, unpackFar } from '../public/unpack.js'
import { rooms } from '../tools/rooms.js'
import { paving, settle, shared, waymarks } from '../tools/streets.js'

const file = (name) => fs.readFileSync(new URL(`../public/wengen/${name}`, import.meta.url)),
  { roads, routes } = await readRoads(file('roads.bin')),
  village = await readVillage(file('village.bin'))
const straight = (x0, z0, x1, z1, y = () => 0, w = 3) => ({
  w,
  points: Array.from({ length: 21 }, (_, i) => [x0 + ((x1 - x0) * i) / 20, y(i / 20), z0 + ((z1 - z0) * i) / 20]),
})

test('roads are the same after they have been packed', () => {
  const r = { ...straight(-5, 7, 90, 33, (t) => 40 - 9 * t), flags: 5 },
    way = { to: 'Wengen', kind: 'rail', long: 98, points: [[1.5, 2], [8, 9.25], [-4, 3]] }, // prettier-ignore
    back = unpackRoads(JSON.parse(JSON.stringify(packRoads({ roads: [r], routes: [way] }))))
  assert.equal(back.roads[0].flags, 5)
  assert.equal(back.roads[0].w, 3)
  back.roads[0].points.forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - r.points[i][k]) < 0.07)))
  assert.deepEqual(back.routes, [way])
})
test('a road is level from side to side, and the snow beside it stays as it was', () => {
  // It goes across a slope.
  const hill = (x) => x * 0.3,
    points = traced(straight(0, -30, 0, 30, () => 0)),
    all = Array.from({ length: points.length / 4 }, (_, i) => points.subarray(i * 4, i * 4 + 4)),
    H = Float32Array.from({ length: 41 * 41 }, (_, i) => hill((i % 41) - 20))
  lay(H, 41, 1, -20, -20, all)
  for (const x of [-3, -1, 0, 2, 3]) assert.ok(Math.abs(H[20 * 41 + 20 + x]) < 0.01)
  for (const x of [-7, 7, 15]) assert.ok(Math.abs(H[20 * 41 + 20 + x] - hill(x)) < 1e-5)
  // The tools ask for one place at a time, and get the same.
  for (let i = 0; i < H.length; i += 7) {
    const [x, z] = [(i % 41) - 20, Math.floor(i / 41) - 20]
    assert.ok(Math.abs(levelled(() => all, x, z, hill(x)) - H[i]) < 1e-3)
  }
})
test('two pieces of ground that lie side by side agree about a road that goes over the edge between them', () => {
  const all = [straight(-30, -8, 40, 21, (t) => 5 * t), straight(10, -40, 14, 40, (t) => 3 - t)].flatMap((r) => {
      const t = traced(r)
      return Array.from({ length: t.length / 4 }, (_, i) => t.subarray(i * 4, i * 4 + 4))
    }),
    make = (x0) => {
      const H = new Float32Array(40 * 40).fill(2)
      lay(H, 40, 2, x0, -40, all)
      return H
    },
    [a, b] = [make(-60), make(4)] // 8 columns are in both
  for (let j = 0; j < 40; j++) for (let k = 0; k < 8; k++) assert.ok(Math.abs(a[j * 40 + 32 + k] - b[j * 40 + k]) < 1 / 32)
})
test('two houses share as much ground as they do', () => {
  const a = { x: 0, z: 0, w: 10, d: 10, a: 0 }
  assert.equal(shared(a, { x: 20, z: 0, w: 4, d: 4, a: 1 }), 0)
  assert.ok(Math.abs(shared(a, { x: 5, z: 0, w: 10, d: 4, a: 0 }) - 20) < 1e-6)
  assert.ok(Math.abs(shared(a, { x: 0, z: 0, w: 2, d: 3, a: 0.7 }) - 6) < 1e-6)
  assert.ok(Math.abs(shared(a, { x: 0, z: 0, w: 10, d: 10, a: Math.PI / 4 }) - 82.843) < 0.01)
})
test('a house on a road moves beside it, and a big one stays where a small one stands in it', () => {
  const at = (x, z, more) => ({ x, z, y: 0, w: 9, d: 9, a: 0, h: 7, kind: 0, ...more }),
    road = paving([straight(0, -50, 0, 50)]),
    { houses } = settle([at(6, 0), at(20, 10, { w: 14, d: 14 }), at(28.5, 10, { w: 6, d: 6 })], {
      ...{ runs: [], rooms: [], roads: road },
      height: () => 0,
    })
  assert.equal(houses.length, 3)
  assert.deepEqual([houses[0].x, houses[0].z], [20, 10])
  const small = houses.find((h) => h.z < 5 && h.x < 15)
  assert.ok(apart(small, 0, small.z) >= 3.2 && Math.hypot(small.x - 6, small.z) <= 3)
  for (const [i, a] of houses.entries()) for (const b of houses.slice(i + 1)) assert.ok(shared(a, b) <= 0.02 * 36)
})
test('a sign says where the way turns, and stands beside it where it can be seen', () => {
  const points = [
      ...Array.from({ length: 20 }, (_, i) => [0, i * 6]),
      ...Array.from({ length: 20 }, (_, i) => [(i + 1) * 6, 114]), // to the left of somebody who goes towards positive z
    ],
    road = paving([straight(0, 0, 0, 114), straight(0, 114, 120, 114)]),
    signs = waymarks([{ to: 'Dorf', kind: 'rail', long: 234, points }], [], [], [], () => 0, road.busy)
  assert.equal(signs.length, 2)
  assert.deepEqual(
    signs.map((s) => s.rows[0].way),
    [0, -1],
  )
  assert.deepEqual([signs[0].rows[0].name, signs[0].rows[0].long], ['Dorf', 230])
  for (const s of signs)
    for (const u of [-2.4, 0, 2.4]) assert.ok(!road.busy(s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a), 0.3))
})
test('on a road the view goes along it, whichever way you take, and a run still leads where there is one', () => {
  const pts = Array.from({ length: 40 }, (_, i) => [i * 5, 0, 3]),
    world = { runs: [], ways: [pts], height: (x, z) => -z * 0.2 },
    ask = (x, moved, more = {}) => along({ ...world, ...more }, x, 0, moved, { at: -1, view: 0, sure: 1 }).view
  assert.ok(Math.abs(ask(100, [6, 0]) - Math.PI / 2) < 0.05)
  assert.ok(Math.abs(ask(100, [-6, 0]) + Math.PI / 2) < 0.05)
  // Away from it only the way that they are going counts.
  assert.ok(Math.abs(along(world, 100, 60, [4, 4], { at: -1, view: 0, sure: 1 }).view - Math.PI / 4) < 0.05)
  const run = { w: 10, pts: Array.from({ length: 60 }, (_, i) => [100, i * 5 - 150]) }
  assert.ok(Math.abs(ask(100, [0, 6], { runs: [run] })) < 0.05)
})

/* ---------- the real valley ---------- */
const solid = atlas(village.houses, 32, (h) => Math.hypot(h.w, h.d) / 2 + 8)
test('every way to a lift or a station is a road or a run from end to end, and no house stands on it', () => {
  const { runs } = JSON.parse(file('area.json')),
    { busy } = paving(roads),
    wide = atlas(dots(runs, 2), 32, (p) => p.w + 10)
  assert.ok(routes.length >= 25)
  for (const { to, points } of routes)
    points.forEach(([x, z], i) => {
      const what = `on the way to ${to}: ${x}, ${z}`
      if (i) assert.ok(Math.hypot(x - points[i - 1][0], z - points[i - 1][1]) < 7.5, what)
      assert.ok(busy(x, z, 2) || wide.at(x, z).some((p) => Math.hypot(p.x - x, p.z - z) < p.w + 2), what)
      for (const h of solid.at(x, z)) assert.ok(apart(h, x, z) > 1.7, what)
    })
})
test('no house stands on a road or in another house, and neither do the poles and the signs', () => {
  const { at, busy } = paving(roads)
  for (const r of roads) for (const [x, , z] of r.points) for (const h of solid.at(x, z)) assert.ok(apart(h, x, z) > 1.7)
  const near = atlas(village.houses, 32, () => 30)
  for (const h of village.houses)
    for (const o of near.at(h.x, h.z)) if (o !== h) assert.ok(shared(h, o) < 0.06 * Math.min(h.w * h.d, o.w * o.d))
  for (const p of village.poles) assert.ok(!busy(p.x, p.z, 0.2), `${p.x}, ${p.z}`)
  const ways = village.signs.filter((s) => s.rows.some((r) => r.kind))
  assert.ok(ways.length > 30)
  for (const s of ways)
    for (const u of [-2.5, 0, 2.5]) {
      const [x, z] = [s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a)]
      assert.ok(!busy(x, z, 0.2) && !village.houses.some((h) => inside(h, x, z, 0.3)))
    }
  assert.ok(at(-3500, -3600).length)
})
test('from the end of the run in Wengen you can ski through the village to the station', async () => {
  const area = { ...JSON.parse(file('area.json')), ways: JSON.parse(file('ways.json')) },
    { level: flat } = rooms(area, await unpackFar(file('far.bin')), AREAS.find((a) => a.id === 'wengen').stops),
    paved = paving(roads),
    way = routes.find((r) => r.to === 'Wengen' && r.long < 300),
    chunks = new Map()
  for (const [x, z] of way.points) {
    const [c, r] = nearest(area, Math.floor((x - area.west) / SIZE), Math.floor((z - area.north) / SIZE))
    if (!chunks.has(`${c}_${r}`)) chunks.set(`${c}_${r}`, (await unpack(file(`${c}_${r}.bin`), c, r, area)).height)
  }
  const height = (x, z) => {
      const y = chunks.get(nearest(area, Math.floor((x - area.west) / SIZE), Math.floor((z - area.north) / SIZE)).join('_'))(x, z)
      return flat(x, z, paved.level(x, z, y))
    },
    world = {
      height,
      normal(x, z) {
        const [u, v] = [height(x - 1, z) - height(x + 1, z), height(x, z - 1) - height(x, z + 1)].map((d) => d / 2),
          l = 1 / Math.hypot(u, 1, v)
        return [u * l, l, v * l]
      },
      piste: () => 1,
      road: (x, z) => (paved.busy(x, z, 0) ? 1 : 0),
      wall: () => null,
    },
    p = way.points,
    me = newSkier(...p[0], world)
  me.yaw = Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1])
  me.v.set(5 * Math.sin(me.yaw), 0, 5 * Math.cos(me.yaw))
  let k = 1,
    time = 0
  while (k < p.length - 1 && time < 60) {
    while (k < p.length - 1 && Math.hypot(p[k][0] - me.p.x, p[k][1] - me.p.z) < 5) k++
    const off = Math.atan2(p[k][0] - me.p.x, p[k][1] - me.p.z) - me.yaw,
      turn = Math.atan2(Math.sin(off), Math.cos(off))
    const input = { turn: Math.abs(turn) > 0.1 ? Math.sign(turn) * Math.min(1, Math.abs(turn) * 2) : 0, forward: true }
    step(me, { ...input, back: false, tuck: false }, world, 1 / 60, (what) => assert.notEqual(what, 'crash'))
    time += 1 / 60
  }
  assert.ok(time < 55, `${Math.round(time)} s, ${way.long} m`)
})
test('a road goes over the rails, and not under them', async () => {
  const area = JSON.parse(file('area.json')),
    { at, busy, level } = paving(roads),
    chunks = new Map()
  let crossed = 0
  for (const { points: q } of area.rail.lines)
    for (let i = 1; i < q.length; i++) {
      const [a, b] = [q[i - 1], q[i]]
      if (a[3] || b[3]) continue
      for (let t = 0; t < 1; t += 1 / Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]))) {
        const [x, y, z] = [0, 1, 2].map((e) => a[e] + (b[e] - a[e]) * t)
        if (!at(x, z).length || !busy(x, z, -1)) continue
        const [c, r] = nearest(area, Math.floor((x - area.west) / SIZE), Math.floor((z - area.north) / SIZE)),
          key = `${c}_${r}`
        if (!chunks.has(key)) chunks.set(key, (await unpack(file(`${key}.bin`), c, r, area)).height)
        const ground = chunks.get(key)(x, z)
        if (Math.abs(ground - y) > 1) continue // a bridge
        crossed++
        assert.ok(level(x, z, ground) > y - 0.2, `${Math.round(x)}, ${Math.round(z)}`)
      }
    }
  assert.ok(crossed > 50)
})
