// The piste machines: that they are where the clock says, only at night, on their run, and clear of everything that is solid.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about, bring, inHouse, planned, world } from './ground.js'
import { area as here } from '../public/areas.js'
import { DAY, EVENING, hourAt, NIGHT } from '../public/clock.js'
import { lane } from '../public/crowd.js'
import { at, BODY, groomers, inWay, night, shove, shut, strips, wait, WIDE, works } from '../public/groomers.js'
import { runOf } from '../public/stream.js'
import { trace } from '../public/unpack.js'
import { build, LIFT } from '../public/world.js'
import { small } from './tested.js'

const REAL = here().data ? here().id : 'wengen',
  home = build(),
  hills = {
    home: { runs: home.runs, height: home.height, clear: home.clear, closed: shut(null, [{ x: LIFT.x, z: LIFT.z0 }]) },
    [REAL]: {
      runs: about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
      height: world.height,
      clear: (x, z, r) => world.clear(x, z, r) && !inHouse(x, z, r),
      closed: shut(planned, []),
    },
  },
  crews = {}
for (const [name, hill] of Object.entries(hills)) crews[name] = await groomers(hill)

for (const name of Object.keys(hills)) {
  const all = crews[name],
    machines = all.flatMap((c) => Array.from({ length: c.machines }, (_, k) => [c, k]))
  test(`${name}: there are machines, often two together, and they only work at night`, () => {
    const pairs = all.filter((c) => c.machines === 2).length
    console.log(`# ${name}: ${all.length} crews, ${pairs} of them pairs, on ${(all.reduce((n, c) => n + c.pts.length * 2, 0) / 1000).toFixed(1)} km`)
    // Where most of the runs are narrow only a few have room for two machines side by side, and around Mayrhofen hardly any.
    if (small(name)) assert.ok(all.length)
    else assert.ok(all.length > 5 && pairs > Math.min(all.length / (name === 'mayrhofen' ? 40 : 5), 30))
    for (let sec = 0; sec < DAY + NIGHT; sec += 2) {
      const hour = hourAt(sec),
        on = all.filter((c) => works(c, sec)).length
      if (hour > 7.01 && hour < 17.3) assert.equal(on, 0, `${on} at ${hour}`)
      if (hour > 19 || hour < 6) assert.equal(on, all.length, `${on} at ${hour}`)
    }
  })
  test(`${name}: they drive without a jump, and the same second always finds them in the same place`, () => {
    const dt = 0.1
    for (const [c, k] of machines.filter((_, i) => i % 7 === 0)) {
      let was = null
      for (let t = 0; t < c.until - c.from; t += dt) {
        const p = at(c, k, t, {})
        assert.deepEqual(at(c, k, t, {}), p)
        assert.ok([p.x, p.z, p.yaw, p.speed].every(Number.isFinite))
        if (was) {
          const v = Math.hypot(p.x - was.x, p.z - was.z) / dt,
            turn = Math.abs(Math.atan2(Math.sin(p.yaw - was.yaw), Math.cos(p.yaw - was.yaw))) / dt
          assert.ok(v < 7.5, `${v.toFixed(1)} m a second`)
          assert.ok(turn < 1.2, `turns by ${turn.toFixed(2)} a second`)
        }
        was = p
      }
    }
  })
  test(`${name}: they stay on their run, and nothing solid is in their way`, async () => {
    let many = 0,
      bad = 0
    for (const [c, k] of machines) {
      const middle = lane(c.run),
        wide = c.run.w + 6
      if (name !== 'home') await bring(c.x, c.z)
      for (let t = 0; t < c.leg * c.rows; t += 1.3) {
        const { x, z } = at(c, k, t, {})
        assert.ok(middle.some((p) => Math.hypot(p[0] - x, p[1] - z) < Math.max(wide, p[2] + 6)), `${c.run.name} at ${x}, ${z}`)
        if (name !== 'home' && !world.sure(x, z)) continue // the ground is only here around the middle
        many++
        if (!hills[name].clear(x, z, BODY.w / 2)) bad++
      }
    }
    console.log(`# ${name}: ${bad} of ${many} places are not clear`)
    assert.ok(many > (small(name) ? 200 : 1000) && bad <= many * 0.0005)
  })
  test(`${name}: no two machines come into each other`, () => {
    for (let t = 60; t < NIGHT - 60; t += 7) {
      const now = machines.map(([c, k]) => at(c, k, t - c.from, {})),
        by = now.sort((a, b) => a.x - b.x)
      by.forEach((p, i) => {
        for (let j = i + 1; j < by.length && by[j].x - p.x < 12; j++) {
          // The middle of one is always further from the other than half of its width.
          const q = by[j]
          assert.equal(shove({ ...p, y: 0 }, { ...q, y: 0 }, BODY.w / 2), null, `at ${p.x.toFixed()}, ${p.z.toFixed()}`)
        }
      })
    }
  })
}
test('the snow is combed where a machine has been, and not before', () => {
  for (const c of crews.home)
    for (let k = 0; k < c.machines; k++)
      for (const all of strips(c, k))
        for (const { x, z, t } of all.slice(3, -3)) {
          const m = at(c, k, t, {}),
            behind = Math.hypot(m.x - x, m.z - z)
          assert.ok(behind > 2 && behind < 5.5, `${behind.toFixed(1)} m behind it`)
        }
})
test('a run with floodlights is left alone until 21:20', async () => {
  const lit = home.runs[0],
    all = await groomers({ ...hills.home, lit: (r) => r === lit })
  assert.ok(all.some((c) => c.run === lit) && all.some((c) => c.run !== lit))
  for (const c of all) {
    if (c.run !== lit) continue
    assert.ok(hourAt(DAY + c.from) > 21.33, `${hourAt(DAY + c.from)}`)
    assert.ok(!works(c, DAY + EVENING))
  }
})
test('a machine waits for somebody in front of it, and has caught up some time after they have gone', () => {
  const c = { ...crews.home[0] },
    dt = 1 / 60
  let last = 0
  for (let t = 0; t < 10; t += dt) wait(c, true, dt)
  assert.ok(c.pace === 0 && c.behind > 9)
  for (let t = 0; t < 60; t += dt) {
    wait(c, false, dt)
    assert.ok(c.behind <= last + dt || !last)
    last = c.behind
  }
  assert.ok(c.behind < 0.05 && Math.abs(c.pace - 1) < 0.5)
})
test('nobody stays inside of a machine', () => {
  const m = { x: 5, y: 10, z: -3, yaw: 0.7 }
  assert.ok(inWay(m, 5 + Math.sin(0.7) * 8, -3 + Math.cos(0.7) * 8) && !inWay(m, 5 - Math.sin(0.7) * 8, -3 - Math.cos(0.7) * 8))
  for (let a = -6; a <= 6; a += 0.5)
    for (let b = -6; b <= 6; b += 0.5) {
      const p = { x: 5 + a, y: 10, z: -3 + b },
        way = shove(m, p, 0.4)
      if (way) assert.ok(Math.abs(Math.hypot(way.x, way.z) - 1) < 1e-9)
      assert.equal(shove(m, { ...p, x: p.x + (way?.x || 0) * 0.01, z: p.z + (way?.z || 0) * 0.01 }, 0.4), null)
    }
  assert.equal(shove(m, { x: 5, y: 20, z: -3 }, 0.4), null, 'somebody in the air over it')
  assert.ok(night(DAY + 5) === 5 && night(5) < 0 && WIDE > 4)
})
