import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { about, bring, height, inHouse, planned, village, world } from './ground.js'
import { area as here, AREAS } from '../public/areas.js'
import { chatter, GUESTS, POSTS, PUBS, pubsOf, spot, TABLES } from '../public/pubs.js'
import { readRoads } from '../public/roads.js'
import { paving } from '../tools/streets.js'

const REAL = here().data ? here().id : 'wengen',
  pubs = PUBS[REAL],
  lanes = [...Object.values(about.ways.queues).flatMap((q) => q.pts), ...planned.lifts.flatMap((l) => l.ends.map((e) => [e.x, e.z]))]
// How far a place is from a line of points, and how wide it is there.
const beside = (points, x, z) =>
  points.slice(1).reduce((least, b, i) => {
    const a = points[i],
      [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
    return Math.min(least, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - Math.max(a[2], b[2]))
  }, Infinity)

test('there is room for every pub: on level snow, clear of trees, houses, runs and queues', async () => {
  for (const p of pubs) {
    await bring(p.x, p.z)
    assert.ok(Math.abs(height(p.x, p.z) - p.y) < 0.3, `${p.name} is at ${height(p.x, p.z).toFixed(1)}`)
    for (const [u, v] of [...TABLES, ...GUESTS, ...POSTS]) {
      const [x, z] = spot(p, u, v)
      assert.ok(world.clear(x, z, 0.4) && !inHouse(x, z, 0.4), `${p.name} stands in nothing`)
      assert.ok(Math.abs(height(x, z) - p.y) < 0.85, `${p.name} is on a slope: ${(height(x, z) - p.y).toFixed(2)}`)
      for (const r of about.runs) assert.ok(beside(r.points, x, z) > 0, `${p.name} stands on run ${r.number}`)
    }
    const queue = Math.min(...lanes.map(([x, z]) => Math.hypot(x - p.x, z - p.z)))
    assert.ok(queue > 20, `${p.name} is ${queue.toFixed(0)} m from a queue`)
    // A pub needs a house behind it.
    assert.ok([3, 4, 5, 6, 7, 8].some((back) => inHouse(...spot(p, 0, -back), 0)), `${p.name} has a house`)
  }
})
test('no pub stands on a road, on the way to a lift or a station, or at a sign or a place to start', async () => {
  const { roads, routes } = await readRoads(fs.readFileSync(new URL(`../public/${REAL}/roads.bin`, import.meta.url))),
    { busy } = paving(roads),
    { starts } = here().data ? here() : AREAS.find((a) => a.id === REAL)
  assert.ok(roads.some(({ points: [[x, , z]] }) => busy(x, z, 0)), 'the roads are there')
  for (const p of pubs) {
    for (const [x, z] of [...TABLES, ...GUESTS, ...POSTS].map(([u, v]) => spot(p, u, v))) {
      assert.ok(!busy(x, z, 0.5), `${p.name} stands on a road`)
      for (const r of routes) assert.ok(beside(r.points.map(([x, z]) => [x, z, 0]), x, z) > 2, `${p.name} is on the way to ${r.to}`)
    }
    for (const o of [...village.signs, ...starts]) assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > 12, p.name)
  }
})
test('no pub is on the rails', () => {
  for (const p of pubs)
    for (const { points = [] } of about.rail?.lines || [])
      for (const q of points) assert.ok(Math.hypot(q[0] - p.x, q[2] - p.z) > 7, p.name)
})
test('every pub has a name of its own', () => {
  const names = Object.values(PUBS).flat().map((p) => p.name)
  assert.equal(new Set(names).size, names.length)
  assert.deepEqual(pubsOf('home'), [])
})
test('a pub gets louder as you come near, and cannot be heard from far away or from high above', () => {
  const p = pubs[0],
    at = (far, up = 0) => chatter([p], { x: p.x + far, y: p.y + up, z: p.z })
  assert.equal(at(0), 1)
  assert.ok(at(10) > at(30) && at(30) > at(60) && at(60) > 0)
  assert.equal(at(90), 0)
  assert.equal(at(0, 100), 0)
  assert.equal(chatter([], p), 0)
})
