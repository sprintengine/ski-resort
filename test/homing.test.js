// Whoever is down skis on to a lift, joins its queue in the place of somebody else, and rides up again. Also what happens when they are knocked over there.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { arrivals } from '../public/arrivals.js'
import { liftSeconds } from '../public/clock.js'
import { dolls, strays } from '../public/dolls.js'
import { mouthOf, setOut, toLift } from '../public/homing.js'
import { coming, HURRY, lane, misses, named, PACE, people, SKI, spot } from '../public/queue.js'

const flat = { height: () => 0, clear: () => true },
  lanes = [lane(-1), lane(1)],
  none = new Set()
test('a way down is cut short where it passes a lift, and left alone where there is none', () => {
  const m = mouthOf({ lanes }, flat.height),
    [fx, fz] = [Math.sin(m.yaw), Math.cos(m.yaw)],
    // It comes from behind the queue, 40 m beside it, and goes on for a kilometre.
    pts = Array.from({ length: 400 }, (_, i) => [m.x + fx * (i * 5 - 1000) + fz * 40, m.z + fz * (i * 5 - 1000) - fx * 40, 10]),
    to = toLift(pts, [m], 900, flat)
  assert.equal(to.to, 0)
  assert.ok(to.pts.length < 205 && to.pts.length > 120, String(to.pts.length))
  assert.equal(toLift(pts, [{ ...m, x: m.x + 5000 }], 900, flat), null)
  assert.equal(toLift(pts, [{ ...m, foot: 50 }], 900, flat), null, 'nobody skis uphill to a lift')
  assert.equal(toLift(pts, [m], 900, { ...flat, clear: () => false }), null, 'or through a house')
})
test('somebody who sets out steps round on the spot, never goes sideways, and ends in the queue', () => {
  const l = lanes[0],
    end = spot(l, l.far.at(-1))
  for (const yaw of [0, 1.5, 3, -2]) {
    const go = setOut({ x: end.x - Math.sin(end.yaw) * 40, z: end.z - Math.cos(end.yaw) * 40, yaw }, l),
      was = {},
      is = {}
    go.at(0, was)
    assert.ok(Math.abs(Math.atan2(Math.sin(was.yaw - yaw), Math.cos(was.yaw - yaw))) < 1e-6)
    for (let t = 0.05; t < go.takes; t += 0.05) {
      go.at(t, is)
      const [dx, dz] = [is.x - was.x, is.z - was.z],
        d = Math.hypot(dx, dz)
      assert.ok(d < SKI * 0.05 * 1.1, `${d / 0.05} m a second`)
      if (d > 0.01) assert.ok((dx * Math.sin(is.yaw) + dz * Math.cos(is.yaw)) / d > 0.97, 'sideways')
      Object.assign(was, is)
    }
    assert.ok(Math.hypot(was.x - end.x, was.z - end.z) < 0.5)
  }
})

// Steps through `secs` seconds at a lift without any runs, with somebody who has come down to it.
function arrive({ fall = null, waits = 0 } = {}) {
  let chairs = PACE * liftSeconds(200)
  const who = new Map(),
    all = arrivals({ queues: [{ lanes, now: () => chairs, who }], runs: [], ...flat }),
    m = mouthOf({ lanes }, flat.height),
    o = { outfit: 'mine', side: 1, there: 1, p: { x: m.x - Math.sin(m.yaw) * 30, z: m.z - Math.cos(m.yaw) * 30, yaw: m.yaw + 2 } },
    slot = waits === null ? null : all.claim(0, 15, 'mine'),
    it = all.sets(o, slot, 0),
    dt = 1 / 20
  let t = 0,
    seen = 0,
    last = null
  for (; t < 300 && all.own.size; t += dt, chairs += dt * PACE) {
    if (fall && t > 1) it.fall = t < 1 + fall ? { x: 2, z: 0 } : null
    seen = 0
    all.step(m, { seen: () => 1, anew: false, dt }, (s) => s === it && seen++)
    if (all.own.size) {
      assert.equal(seen, 1, `gone after ${t} seconds`)
      if (last && !fall) assert.ok(Math.hypot(it.p.x - last[0], it.p.z - last[1]) < SKI * dt * 1.2, 'a jump')
      last = [it.p.x, it.p.z]
    }
  }
  return { t, who, slot, chairs, it, last }
}
test('whoever has claimed a place in the queue is in it when they get there, in their own clothes', () => {
  const { t, who, slot, chairs, last } = arrive(),
    end = spot(slot.lane, slot.lane.far.at(-1))
  assert.ok(t < 200)
  assert.ok(Math.hypot(last[0] - end.x, last[1] - end.z) < 0.6, String(last))
  const mine = people(chairs, slot.side, none, undefined, who).filter((c) => c.p.outfit === 'mine')
  assert.equal(mine.length, 1)
  assert.equal(named(mine[0].p, slot.side), slot.name)
})
test('nobody else gets a place that is taken, and when nobody comes for it, nobody stands there', () => {
  const chairs = PACE * liftSeconds(200),
    who = new Map(),
    all = arrivals({ queues: [{ lanes, now: () => chairs, who }], runs: [], ...flat }),
    slots = Array.from({ length: 6 }, (_, i) => all.claim(0, 20, `outfit ${i}`)).filter(Boolean)
  assert.ok(slots.length > 2)
  assert.equal(new Set(slots.map((s) => s.name)).size, slots.length)
  assert.ok(slots.every((s) => s.left >= 20))
  const [s] = slots,
    after = chairs + (s.left + 1) * PACE,
    there = () => people(after, s.side, none, undefined, who).some((c) => named(c.p, s.side) === s.name)
  assert.ok(there())
  const n = coming(chairs, lanes.find((l) => l.side === s.side), 170).length
  assert.ok(n > 0)
  all.gives(s)
  assert.ok(!there())
  assert.equal(coming(chairs, lanes.find((l) => l.side === s.side), 170).length, n)
})
test('whoever falls on the way to the queue gets up there and still goes to it', () => {
  const { t, who } = arrive({ fall: 5 })
  assert.ok(t > 6 && t < 300)
  assert.equal([...who.values()].filter((w) => w === 'mine').length, 1)
  assert.ok([...who.values()].includes(null), 'the place that they had before is given up')
})
test('somebody who lies in the queue when their chair comes misses it, and the others do not', () => {
  const fall = { up: false, age: 0, long: 5 }
  assert.ok(misses({ fall, s: 2 }, 2 * PACE))
  assert.ok(!misses({ fall, s: 2 }, 30 * PACE))
  assert.ok(misses({ fall, s: 20 * HURRY }, 12 * PACE), 'they have to get there too')
  assert.ok(!misses({ s: 2 }, 0) && !misses({ fall: { ...fall, up: true }, s: 2 }, 0))
})
test('whoever only stands there falls as a ragdoll, slides, gets up and is back in their place', () => {
  const world = { height: () => 0, normal: () => [0, 1, 0], wall: () => null, trees: () => [], near: () => [] },
    all = dolls(world, ['ski']),
    o = { x: 0, y: 0, z: 0, yaw: 0 }
  assert.ok(all.fells(o, new THREE.Vector3(4, 0, 0), 9))
  assert.ok(o.doll, 'a ragdoll')
  assert.ok(!all.fells(o, new THREE.Vector3(4, 0, 0), 9), 'not twice')
  let far = 0,
    t = 0,
    was = 0,
    walked = false
  for (; t < 20 && o.fall; t += 1 / 60) {
    all.step(1 / 60)
    const at = { x: 0, z: 0, yaw: 0 }
    walked = strays(o, at) || walked
    if (o.fall?.up) assert.ok(Math.abs(Math.hypot(at.x, at.z) - was) < 0.05, 'they walk')
    was = Math.hypot(at.x, at.z)
    far = Math.max(far, was)
    assert.ok(Number.isFinite(was) && was < 5.1, `${was} m after ${t}`)
  }
  assert.ok(far > 0.3 && walked, `${far} m`)
  assert.ok(t > 4 && t < 12, `${t} seconds`)
  assert.ok(!o.doll && !o.p.down && !all.falls.size && !all.all.size)
})
