// The race from the top to the bottom. Everybody who is in it works out the racers for themselves, so they have to come to the same.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../courses.js'
import { COURSES, EVENTS } from '../public/courses.js'
import { along, field, grid, lay, spot } from '../public/field.js'
import { timesFor } from '../public/goals.js'
import { coarse } from '../public/maps.js'
import { lineup, RIVALS } from '../public/rivals.js'
import { RACERS } from '../public/text.js'
import { build } from '../public/world.js'
import { openArea } from '../tools/open.js'
import { TESTED } from './tested.js'

const LONG = 1000 // seconds
const heights = async ({ id, data }) => {
  if (!data) return build().height
  const { maps } = await openArea(id)
  return coarse([maps.near, maps.rim])
}
const run = (lane, seed) => {
  const f = field(lane, lineup(seed), seed)
  f.ready(LONG)
  return f
}

test('every racer has a name and something to say, and no two look the same', () => {
  assert.deepEqual(RIVALS.map((r) => r.id).sort(), Object.keys(RACERS).sort())
  for (const { name, about, says } of Object.values(RACERS)) assert.ok(name && about && says.length === 3, name)
  assert.equal(new Set(RIVALS.map((r) => `${r.kind} ${r.colours}`)).size, RIVALS.length)
  assert.deepEqual(lineup(7).map((r) => r.id), lineup(7).map((r) => r.id))
  assert.equal(new Set(lineup(7)).size, RIVALS.length)
})
test('there is a race wherever there are timed runs, and no more than one', () => {
  for (const { id } of TESTED) {
    const races = EVENTS[id]?.length || 0
    // A small mountain may have a way down that is long enough for a race, and no run for a timed one.
    assert.ok(COURSES[id]?.length ? races === 1 : races <= 1, `${id} has ${races}`)
  }
})
for (const area of TESTED.filter(({ id }) => EVENTS[id]?.length))
  test(`the race in ${area.id} goes down through its gates, and everybody gets there`, async () => {
    const [event] = EVENTS[area.id],
      height = await heights(area),
      lane = lay(event, { height }),
      marks = event.gates.map(([x, z, , w]) => {
        const at = along(lane, x, z)
        assert.ok(at.off < w + 3, `a gate is ${at.off} m from the way`)
        return at.s
      })
    marks.forEach((s, i) => i && assert.ok(s > marks[i - 1] + 20, `gate ${i} comes after the one before it`))
    assert.ok(Math.abs(marks[0] - lane.start) < 4 && Math.abs(marks.at(-1) - lane.finish) < 4)
    const [top, bottom] = [lane.start, lane.finish].map((s) => spot(lane, s, 0))
    assert.ok(Math.abs(height(top.x, top.z) - height(bottom.x, bottom.z) - event.drop) < 40)
    // All of them, and as many players as there can be, have room behind the start.
    const stands = Array.from({ length: RIVALS.length + 16 }, (_, n) => grid(lane, n))
    for (const [n, a] of stands.entries()) {
      assert.ok(a.s >= 0.5 && a.s < lane.start)
      for (const b of stands.slice(0, n)) assert.ok(Math.hypot(a.s - b.s, a.w - b.w) > 0.8, `${n} stands on somebody`)
    }
    const f = run(lane, 77),
      home = f.home(LONG),
      times = home.map(([, t]) => t),
      [easy] = timesFor(event)
    assert.equal(home.length, RIVALS.length, 'all of them get there')
    assert.ok(times[0] > event.floor * 1.05, `nobody is faster than anybody could be: ${times[0]}`)
    assert.ok(times[0] < easy && times.at(-1) < easy * 1.4, `${times[0]} to ${times.at(-1)} with ${easy} for a goal`)
    assert.ok(times.at(-1) - times[0] > 25, 'and not all at once')
    // Nobody leaves the run or jumps from one place to another.
    const p = {}
    for (const i of [0, 9, 20, 38])
      for (let t = 0, x = null, z = null; t < times.at(-1); t += 0.25) {
        f.at(i, t, p)
        assert.ok(Math.abs(p.off) <= p.room + 0.01 && Number.isFinite(p.yaw + p.pull + p.crouch))
        if (x !== null) assert.ok(Math.hypot(p.x - x, p.z - z) < 9.5, `${i} jumps at ${t}`)
        ;({ x, z } = p)
      }
  })
test('the same number gives the same race, and another one another', async () => {
  const area = TESTED.find(({ id }) => EVENTS[id]?.length)
  if (!area) return
  const lane = lay(EVENTS[area.id][0], { height: await heights(area) }),
    [a, b] = [run(lane, 5), field(lane, lineup(5), 5)]
  // One of them is worked out a little at a time, as in the game.
  for (let t = 0; t < LONG; t += 3.7) b.ready(t)
  b.ready(LONG)
  assert.deepEqual(a.home(LONG), b.home(LONG))
  const won = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => ((f) => f.who[f.home(LONG)[0][0]].id)(run(lane, n))))
  assert.ok(won.size >= 3, `only ${[...won]} ever win`)
})
test('somebody who is knocked over loses time, and the others do not', async () => {
  const area = TESTED.find(({ id }) => EVENTS[id]?.length)
  if (!area) return
  const lane = lay(EVENTS[area.id][0], { height: await heights(area) }),
    [a, b] = [run(lane, 9), run(lane, 9)],
    i = a.home(LONG)[12][0],
    t = 30
  let at = t
  while (a.at(i, at - 0.5, {}).down || !b.knock(i, at, 3, 1)) at += 1
  assert.equal(b.knock(i, at + 1, 3, 1), false, 'nobody is knocked over while they lie there')
  const lost = b.done(i, LONG) - a.done(i, LONG)
  assert.ok(lost > 4 && lost < 9, `${lost} seconds`)
  assert.ok(b.gone(i, at + 20) < a.gone(i, at + 20))
  assert.deepEqual(b.home(LONG).filter(([n]) => n !== i), a.home(LONG).filter(([n]) => n !== i))
  // Somebody else saw it a moment earlier, and that is what counts.
  const c = run(lane, 9)
  c.knock(i, at, 3, 1)
  c.knock(i, at - 0.5, 3, 1, true)
  assert.ok(Math.abs(c.gone(i, at + 60) - b.gone(i, at + 60)) < 20)
  assert.equal(c.place(LONG, 0, 0.1), 1)
  assert.equal(c.place(LONG, 0, LONG), RIVALS.length + 1)
})
