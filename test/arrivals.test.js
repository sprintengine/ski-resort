// The people who ski down to a queue: that they are there, that they get to it when queue.js says so, and that nobody pops up.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { about, bring, height, inHouse, planned, world } from './ground.js'
import { area as here } from '../public/areas.js'
import { arrivals } from '../public/arrivals.js'
import { liftSeconds } from '../public/clock.js'
import { fell, stands } from '../public/crowd.js'
import * as queue from '../public/queue.js'
import { readRoads } from '../public/roads.js'
import { runOf } from '../public/stream.js'
import { trace } from '../public/unpack.js'
import { build } from '../public/world.js'

const REAL = here().data ? here().id : 'wengen',
  home = build(),
  { roads } = await readRoads(readFileSync(new URL(`../public/${REAL}/roads.bin`, import.meta.url)))
let chairs = queue.PACE * liftSeconds(200)
const now = () => chairs,
  hill = {
    queues: [{ lanes: [queue.lane(-1), queue.lane(1)], now }],
    ...{ runs: home.runs, height: home.height, clear: home.clear },
  }
test('they come to the queue at home in time, without a jump, and nobody pops up', () => {
  const people = arrivals(hill),
    q = people.list[0],
    l = q.lanes[0],
    end = queue.spot(l, l.far.at(-1)),
    old = new Map()
  let seen = 0,
    arrived = 0,
    most = 0
  const dt = 1 / 20,
    sees = { seen: () => 1, anew: true, dt }
  for (let t = 0; t < 120; t += dt, chairs += dt * queue.PACE) {
    const there = new Set()
    let n = 0
    people.step({ x: end.x, z: end.z }, sees, (o) => {
      const { x, z, speed } = o.p
      assert.ok([x, z, speed, o.p.yaw, o.p.pull].every(Number.isFinite))
      n++
      there.add(o)
      const was = old.get(o)
      if (was) assert.ok(Math.hypot(x - was[0], z - was[1]) < 28 * dt, `${Math.hypot(x - was[0], z - was[1]) / dt} m a second`)
      else if (!sees.anew) assert.ok(Math.hypot(x - end.x, z - end.z) > 200, 'somebody has popped up')
      old.set(o, [x, z])
    })
    for (const [o, [x, z]] of old)
      if (!there.has(o)) {
        const far = Math.min(...q.lanes.map((k) => (({ x: a, z: b }) => Math.hypot(a - x, b - z))(queue.spot(k, k.far.at(-1)))))
        assert.ok(far < 2, `somebody has gone ${far.toFixed(1)} m from the queue`)
        old.delete(o)
        arrived++
      }
    seen += n
    most = Math.max(most, n)
    sees.anew = false
  }
  console.log(`# home: ${q.ways.map((w) => w.length)} ways, ${arrived} arrived, at most ${most} at once`)
  assert.ok(arrived > 20 && most > 5)
})
test('whoever leaves the slope is in the queue at that moment', () => {
  for (const side of [-1, 1]) {
    let came = 0
    const l = queue.lane(side),
      far = l.far.at(-1),
      c0 = queue.PACE * liftSeconds(260)
    for (const { p, left } of queue.coming(c0, l, 60)) {
      const at = (dt) => {
        const c = c0 + (left + dt) * queue.PACE
        return far + p.after * 2.5 - ((c - p.came) / queue.PACE - l.lag) * queue.SKI
      }
      came++
      assert.ok(at(-0.1) > far && at(0.1) < far)
      assert.ok(queue.people(c0 + (left + 0.1) * queue.PACE, side, new Set()).some((o) => o.p.came === p.came && o.p.after === p.after))
    }
    assert.ok(came > 3, `${came} came`)
  }
})
test('most lifts have a way down to their queue, clear of houses and trees', async () => {
  const queues = planned.lifts.filter((l) => l.lanes).map((l) => ({ lanes: l.lanes, now })),
    streets = roads.map((p) => Array.from({ length: Math.ceil(p.length / 12) }, (_, i) => [p[i * 12], p[i * 12 + 2], p[i * 12 + 3]])),
    runs = about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
    people = arrivals({ queues, runs, streets, height, clear: (x, z, r) => world.clear(x, z, r) && !inHouse(x, z, r) })
  let some = 0,
    bad = 0,
    all = 0
  const none = []
  for (const q of people.list) {
    await bring(q.x, q.z)
    const ways = people.find(q)
    if (ways.every((w) => w.length)) some++
    else none.push(q.x.toFixed() + ',' + q.z.toFixed())
    for (const { T, count } of ways.flat(2))
      for (let i = 0; i < count - 4; i++) {
        const [x, z] = [T[i * 4], T[i * 4 + 1]]
        if (Math.hypot(x - q.x, z - q.z) > 140) continue // the ground is only here around the queue
        all++
        if (!world.clear(x, z, 0.3) || inHouse(x, z, 0.3)) bad++
      }
  }
  console.log(`# ${REAL}: ${some} of ${queues.length} lifts, none for ${none.join(' ')}, ${bad} of ${all} places are not clear`)
  assert.ok(bad < all * 0.005)
  assert.ok(some > queues.length * 0.7)
})
test('whoever a snowball knocks over on the way to a queue slides, lies there, gets up and is still in time', () => {
  chairs = queue.PACE * liftSeconds(200)
  const people = arrivals(hill),
    end = queue.spot(people.list[0].lanes[0], people.list[0].lanes[0].far.at(-1)),
    dt = 1 / 20,
    sees = { seen: () => 1, anew: true, dt }
  let who = null,
    left = 0,
    lay = 0,
    was = null,
    gone = false
  for (let t = 0; t < 110 && !gone; t += dt, chairs += dt * queue.PACE) {
    let there = false
    people.step({ x: end.x, z: end.z }, sees, (o) => {
      if (!who && o.open && o.now > -60 && o.p.speed > 4) {
        who = o
        left = -o.now
        fell(o, o.p, o.now, 6, 0)
      } else if (o === who) {
        const { x, z, down, speed } = o.p
        if (was) assert.ok(Math.hypot(x - was[0], z - was[1]) < 28 * dt, 'they jump')
        if (down) lay += dt
        if (down === 1) assert.equal(speed, 0)
      }
      if (o === who) {
        there = true
        was = [o.p.x, o.p.z]
      }
    })
    sees.anew = false
    gone = who && !there
  }
  assert.ok(who && gone && left > 48, `${left}`)
  assert.ok(lay > 4.5 && lay < 7.5, `they lay there for ${lay} s`)
  const far = Math.min(...people.list[0].lanes.map((k) => (({ x, z }) => Math.hypot(x - was[0], z - was[1]))(queue.spot(k, k.far.at(-1)))))
  assert.ok(far < 2, `${far} m from the queue`)
  assert.ok(!stands(who, who.now, who.p) || who.now - who.hit.since > 20)
})
