import assert from 'node:assert/strict'
import test from 'node:test'
import { about, bring, height, inHouse, planned, world } from './ground.js'
import { area as here } from '../public/areas.js'
import { hourAt } from '../public/clock.js'
import { join, newGuest, step } from '../public/guest.js'
import { JOBS } from '../public/jobs.js'
import { PEOPLE, greeting, nextLight } from '../public/people.js'
import * as Q from '../public/queue.js'
import * as W from '../public/ways.js'
import { build } from '../public/world.js'

const REAL = here().data ? here().id : 'wengen',
  home = build(),
  near = (list, x, z) => list.reduce((best, [a, b]) => Math.min(best, Math.hypot(a - x, b - z)), Infinity),
  lanes = {
    [REAL]: [...Object.values(about.ways.queues).flatMap((q) => q.pts), ...planned.lifts.flatMap((l) => l.ends.map((e) => [e.x, e.z]))],
    home: [-1, 1].flatMap((side) => Q.lane(side).pts.map((p) => [p[0], p[1]])),
  }
// How steep it is, which is the drop over 4 m.
const slope = (high, x, z) => Math.max(Math.abs(high(x + 2, z) - high(x - 2, z)), Math.abs(high(x, z + 2) - high(x, z - 2))) / 4
async function look(area, name, x, z, { steep, free, lane }) {
  let high = home.height,
    clear = home.clear(x, z, free)
  if (area === REAL) {
    await bring(x, z)
    high = height
    clear = world.clear(x, z, free) && !inHouse(x, z, free)
  }
  assert.ok(clear, `${name} stands in nothing`)
  const is = slope(high, x, z)
  assert.ok(is < steep, `${name} stands on ground that is not too steep: ${is.toFixed(2)}`)
  const to = near(lanes[area], x, z)
  assert.ok(to > lane, `${name} is out of the way of the queue: ${to.toFixed(1)} m`)
}

for (const area of [REAL, 'home']) {
  test(`everybody in ${area} stands on snow, clear of the houses and the queues`, async () => {
    for (const p of PEOPLE[area]) await look(area, p.name, p.x, p.z, { steep: 0.16, free: 1.6, lane: 8 })
  })
  test(`nobody in ${area} stands so close to a lift that E would be about both of them`, () => {
    const doors =
      area === 'home'
        ? [W.doorOf([-1, 1].map(Q.lane))]
        : [
            ...planned.lifts.flatMap((l) => (l.cable ? l.ends.map((e) => W.doorOf([e.lane])) : [W.doorOf(l.lanes)])),
            ...planned.trains.stations.filter((s) => s.reach.length).map((s) => W.doorOf([s.lane], true)),
          ]
    for (const p of PEOPLE[area])
      for (const d of doors) {
        // Whatever is nearer wins, so both have some metres of their own.
        const far = Math.hypot(d.x - p.x, d.z - p.z)
        assert.ok(far > (d.town ? 15 : 27), `${p.name} is ${far.toFixed(1)} m from the ropes`)
      }
  })
  test(`what is lost in ${area}, and whoever has lost their way, can be reached`, async () => {
    for (const job of JOBS[area]) {
      for (const [x, z] of job.spots || []) await look(area, `${job.name} at ${x}`, x, z, { steep: 0.6, free: 1.2, lane: 6 })
      if (job.guest) await look(area, job.guest.name, job.guest.x, job.guest.z, { steep: 0.5, free: 1.2, lane: 6 })
      if (!job.to.person) await look(area, job.to.name, job.to.x, job.to.z, { steep: 0.4, free: 1, lane: 0 })
    }
  })
  test(`the list of people in ${area} goes with the list of jobs`, () => {
    const ids = PEOPLE[area].map((p) => p.id),
      jobs = JOBS[area].map((j) => j.id)
    assert.equal(new Set(ids).size, ids.length)
    assert.equal(new Set(jobs).size, jobs.length)
    for (const id of ids) assert.ok(JOBS[area].some((j) => j.from === id || j.to.person === id), `${id} has something to do with somebody`)
    for (const j of JOBS[area]) {
      assert.ok(ids.includes(j.from), j.id)
      assert.ok(j.to.person ? ids.includes(j.to.person) : j.to.name && j.to.r > 0, j.id)
      assert.ok(j.ask && j.on && j.thanks, j.id)
      if (j.kind === 'find') assert.ok(j.found && j.what && j.spots.length > 1, j.id)
      if (j.kind === 'guide') assert.ok(j.met && j.lost && j.guest, j.id)
    }
    assert.equal(JOBS[area].filter((j) => j.gives === 'hat').length, 1)
  })
}
test('nobody talks for longer than the card has room', () => {
  for (const p of Object.values(PEOPLE).flat()) for (const line of [...p.hello, p.hour?.[2] || '']) assert.ok(line.length < 110, line)
  for (const p of Object.values(PEOPLE).flat()) assert.ok(p.splat.length < 60, `what ${p.name} says about a snowball is short`)
  for (const j of Object.values(JOBS).flat()) for (const key of ['ask', 'on', 'thanks', 'late', 'fell', 'met']) assert.ok((j[key] || '').length < 135, j[key])
})
test('they say what goes with the hour, and otherwise one line after the other', () => {
  const ida = PEOPLE.home[0]
  assert.equal(greeting(ida, 16.5, 0), ida.hour[2])
  assert.deepEqual([0, 1, 2].map((n) => greeting(ida, 12, n)), [ida.hello[0], ida.hello[1], ida.hello[0]])
})
test('the stove is for the next light that is worth it', () => {
  // The clock begins in the morning. Whatever time it is, the wait ends at one of the two lights and takes less than a whole day.
  for (let sec = 0; sec < 8000; sec += 111) {
    const next = nextLight(sec, hourAt)
    assert.ok(next.wait > 60 && next.wait < 6000, `${sec}: ${next.wait}`)
    assert.ok(Math.abs(hourAt(sec + next.wait) - next.hour) < 0.05, `${sec}: ${hourAt(sec + next.wait)}`)
  }
})
test('Tim can be shown the whole way down the real run, by somebody who makes turns', async () => {
  const job = JOBS[REAL].find((j) => j.guest),
    { x, z } = job.guest,
    away = (r) => Math.min(...r.points.map((p) => Math.hypot(p[0] - x, p[1] - z))),
    // Not every resort gives its runs numbers.
    known = (r) => r.number || r.name,
    nearest = known(about.runs.reduce((a, b) => (away(b) < away(a) ? b : a))),
    run = about.runs.filter((r) => known(r) === nearest).flatMap((r) => r.points),
    from = run.reduce((best, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(run[best][0] - x, run[best][1] - z) ? i : best), 0),
    g = newGuest(x, z),
    me = { x: run[from][0], z: run[from][1], on: true, ride: false },
    said = []
  await bring(x, z)
  join(g, me.x, me.z)
  let i = from,
    seconds = 0,
    far = 0
  const left = () => Math.hypot(me.x - job.to.x, me.z - job.to.z)
  while (left() > job.to.r && seconds < 900) {
    while (i < run.length - 1 && Math.hypot(run[i][0] - me.x, run[i][1] - me.z) < 12) i++
    const way = Math.atan2(run[i][0] - me.x, run[i][1] - me.z) + 0.5 * Math.sin(seconds * 0.8)
    me.x += Math.sin(way) * 9 * 0.05
    me.z += Math.cos(way) * 9 * 0.05
    if (Math.round(seconds * 20) % 40 === 0) await bring(me.x, me.z)
    const what = step(g, me, 0.05, height)
    if (what) said.push(what)
    far = Math.max(far, Math.hypot(me.x - g.x, me.z - g.z))
    seconds += 0.05
  }
  assert.ok(seconds < job.par, `${Math.round(seconds)} s, ${Math.round(left())} m left`)
  assert.ok(said.every((s) => s === 'call') && said.length < 4, said.join())
  assert.ok(far < 80, `${Math.round(far)} m behind`)
})
