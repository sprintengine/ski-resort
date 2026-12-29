// The people who have got off a lift: that each of them skis on down a run, without a jump, and that nobody goes while somebody looks.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about, bring, height, inHouse, planned, world } from './ground.js'
import { area as here } from '../public/areas.js'
import { fell, late, patience } from '../public/crowd.js'
import { departures, waysFrom } from '../public/departures.js'
import * as queue from '../public/queue.js'
import { runOf } from '../public/stream.js'
import { small } from './tested.js'
import { trace } from '../public/unpack.js'

const REAL = here().data ? here().id : 'wengen',
  runs = about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
  clear = (x, z, r) => world.clear(x, z, r) && !inHouse(x, z, r)
let sec = 900
const tops = planned.lifts.flatMap((l) =>
    l.loop
      ? {
          ...{ name: `${l.way.name} ${l.id}`, off: l.ends[1].off, v: 2, from: 0 },
          got: (secs) => l.lanes.flatMap((lane) => queue.arrived(queue.people(l.loop.count(sec), lane.side, new Set()), l.loop.count(sec), lane, l.loop.rides, secs)),
        }
      : l.ends.map((e, i) => ({
          ...{ name: `${l.way.name} ${l.id} end ${i}`, off: e.off, v: 3, from: 22, cable: true },
          got: (secs) => [0, 1].map((n) => ({ key: `${n}`, pair: n, outfit: 0, side: -0.9, ago: sec - 903 - n })).filter((o) => o.ago >= 0 && o.ago < secs),
        })),
  ),
  people = departures({ tops, runs, height, clear })

test('nobody who has got off is gone while somebody looks, and nobody jumps', async () => {
  const dt = 0.1
  let went = 0,
    most = 0
  for (const top of people.list) {
    const before = went
    await bring(top.x, top.z)
    // Whoever stands at the top looks at the snow in front of them all the time.
    const eye = { x: top.x, z: top.z },
      waits = patience(),
      sees = { seen: (x, z) => (Math.hypot(x - eye.x, z - eye.z) > 550 ? -1 : 1), tired: (x, z) => waits.tired(Math.hypot(x - eye.x, z - eye.z)), anew: true, dt },
      old = new Map()
    sec = 900
    for (let i = 0; i < 1000; i++, sec += dt) {
      const now = new Set()
      waits.next(dt)
      people.step(sec, eye, sees, (o) => {
        if (o.top !== top) return
        const { x, z, yaw, pull, speed, crouch } = o.p
        assert.ok([x, z, yaw, pull, speed, crouch, o.there].every(Number.isFinite))
        now.add(o)
        const was = old.get(o)
        if (was) {
          const v = Math.hypot(x - was[0], z - was[1]) / dt,
            turn = Math.abs(Math.atan2(Math.sin(yaw - was[2]), Math.cos(yaw - was[2])))
          assert.ok(v < 20, `${top.name}: ${v} m a second`)
          assert.ok(turn < 0.6, `${top.name}: turns ${turn} at once, ${sec - o.at} s after getting off`)
        }
        old.set(o, [x, z, yaw, o.there])
      })
      for (const [o, [x, z, , there]] of old)
        if (!now.has(o)) {
          const d = Math.hypot(x - eye.x, z - eye.z)
          assert.ok(there < 0.15, `${top.name}: somebody has gone all at once, ${d} m away`)
          // Those who ski on are never gone, and of those who have stood there for a while only a few near by, when there are many.
          assert.ok(d > 550 || (o.p.still === 1 && d > 15), `${top.name}: somebody has gone ${d} m away`)
          old.delete(o)
          went++
        }
      most = Math.max(most, now.size)
      sees.anew = false
    }
    assert.ok(old.size || went > before, `${top.name}: nobody`)
  }
  console.log(`# ${REAL}: at most ${most} from one lift, ${went} went`)
  assert.ok(most < 200, `${most} at once`)
})
test('whoever stands at the end goes once nobody looks, and does not come back', async () => {
  const top = people.list.find((q) => !q.cable)
  let looks = true
  sec = 900
  const eye = { x: top.x, z: top.z },
    sees = { seen: () => (looks ? 1 : 0), anew: true, dt: 0.1 },
    gone = new Set()
  let old = new Set()
  for (let i = 0; i < 4000; i++, sec += 0.1) {
    looks = i % 1000 < 700
    const now = new Set()
    people.step(sec, eye, sees, (o) => o.top === top && now.add(o))
    // Far off they are only a few dots, and may come and go as they please.
    for (const o of now) assert.ok(!gone.has(o) || !looks || o.p.still < 1 || Math.hypot(o.p.x - eye.x, o.p.z - eye.z) > 220, 'somebody has come back')
    for (const o of old) if (!now.has(o)) (assert.ok(!looks || Math.hypot(o.p.x - eye.x, o.p.z - eye.z) > 220), gone.add(o))
    old = now
    sees.anew = false
  }
})
test('most lifts have a run to go down from, and it is clear', async () => {
  let some = 0,
    bad = 0,
    all = 0
  const none = [],
    loops = people.list.filter((q) => !q.cable)
  for (const top of people.list) {
    await bring(top.x, top.z)
    const ways = waysFrom(top.off, runs, { height, clear })
    if (!ways.length) none.push(top.name)
    else if (!top.cable) some++
    for (const { T, count } of people.find(top).flat())
      for (let i = 1; i < count; i++) {
        const [x, z] = [T[i * 4], T[i * 4 + 1]]
        if (Math.hypot(x - top.x, z - top.z) > 140) continue // the ground is only here around the top
        all++
        if (!clear(x, z, 0.3)) bad++
      }
  }
  console.log(`# ${REAL}: ${some} of ${loops.length} lifts, none for ${none.join(', ')}, ${bad} of ${all} places are not clear`)
  assert.ok(bad < all * 0.005)
  // The first half of a long gondola ends where no run begins, and in a resort that nobody has gone over by hand there are more of those.
  assert.ok(some > loops.length * (small(REAL) ? 0.75 : 0.9) || some === loops.length - 1)
})
test('whoever a snowball knocks over after the lift lies there, gets up and catches up with their own time', () => {
  // Where there is only a short lift, nobody skis on for long.
  const longest = (q) => Math.max(0, ...(q.ways || []).flat().map((w) => w.long)),
    long = Math.min(90, Math.max(...people.list.map(longest)) - 1),
    top = people.list.find((q) => longest(q) > long),
    eye = { x: top.x, z: top.z },
    dt = 0.1,
    sees = { seen: () => 1, anew: true, dt }
  let who = null,
    was = null,
    lay = 0,
    since = 0
  sec = 900
  for (let i = 0; i < 1400; i++, sec += dt) {
    people.step(sec, eye, sees, (o) => {
      if (o.top !== top) return
      if (!who && o.open && o.p.speed > 4 && o.ends > long - 10 && sec - o.at < 30) {
        who = o
        since = sec
        fell(o, o.p, sec, 6, 0)
      } else if (o === who) {
        assert.ok(Math.hypot(o.p.x - was[0], o.p.z - was[1]) < 30 * dt, 'they jump')
        if (o.p.down) lay += dt
      }
      if (o === who) was = [o.p.x, o.p.z]
    })
    sees.anew = false
  }
  assert.ok(who, 'somebody was hit')
  assert.ok(lay > 4.5 && lay < 7.5, `they lay there for ${lay} s`)
  assert.equal(late(who, since + 50), 0)
})
