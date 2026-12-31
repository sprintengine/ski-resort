// The race from the top to the bottom. Everybody who is in it works out the racers for themselves, so they have to come to the same.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../courses.js'
import { COURSES, EVENTS } from '../public/courses.js'
import { along, field, grid, KNOT, lay, learned, packed, spot, unlearned } from '../public/field.js'
import { timesFor } from '../public/goals.js'
import { coarse } from '../public/maps.js'
import { lineup, RIVALS } from '../public/rivals.js'
import { RACERS } from '../public/text.js'
import { watchers } from '../public/watchers.js'
import { build } from '../public/world.js'
import { openArea } from '../tools/open.js'
import { TESTED } from './tested.js'

const LONG = 1100 // seconds
// The ground as it is before the fine one has come. It has no trees and no houses.
const grounds = async ({ id, data }) => {
  const { height } = data ? { height: coarse([(await openArea(id)).maps.near, (await openArea(id)).maps.rim]) } : build()
  return {
    height,
    piste: () => 1,
    wall: () => null,
    normal(x, z) {
      const u = (height(x - 2, z) - height(x + 2, z)) / 4,
        v = (height(x, z - 2) - height(x, z + 2)) / 4,
        l = 1 / Math.hypot(u, 1, v)
      return [u * l, l, v * l]
    },
  }
}
const lineOf = async (id) => learned((await import(`../public/lines/${id}.js`)).line)
const run = (lane, seed, world, plan, level) => {
  const f = field(lane, lineup(seed), seed, level, { world, plan })
  for (let t = 0; t < LONG && f.home(LONG).length < RIVALS.length; t += 5) f.ready(t)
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
      world = await grounds(area),
      { height } = world,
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
    const plan = await lineOf(area.id)
    assert.ok(Math.abs(plan.length - (Math.ceil(lane.long / KNOT) + 1)) <= 1, `the race has moved, so run node tools/practise.js ${area.id}`)
    const f = field(lane, lineup(77), 77, 'red', { world, plan }),
      p = {},
      last = [],
      [easy] = timesFor(event)
    let far = 0,
      steps = 0
    for (let t = 0; t < LONG && f.home(t).length < RIVALS.length; t += 0.1) {
      f.ready(t)
      for (const i of RIVALS.keys()) {
        f.at(i, t, p)
        assert.ok(Number.isFinite(p.x + p.z + p.yaw + p.pull + p.crouch), `${i} is nowhere at ${t}`)
        // On the ground they slide straight on, and slower all the time.
        const was = last[i]
        if (was?.down && p.down && !was.fresh) assert.ok(p.speed <= was.speed + 1e-6, `${i} gets faster while they lie there`)
        last[i] = { down: p.down, fresh: !was?.down, speed: p.speed }
        steps++
        if (Math.abs(p.off) > p.room + 3) far++
      }
    }
    const home = f.home(LONG),
      times = home.map(([, t]) => t)
    assert.equal(home.length, RIVALS.length, 'all of them get there')
    assert.ok(far / steps < 0.04, `they are beside the run for ${((far / steps) * 100).toFixed(1)}% of the time`)
    assert.ok(times[0] < easy, `${times[0]} with ${easy} for a goal`)
    assert.ok(times.at(-1) - times[0] > 8, 'and not all at once')
    // Whoever watches does not stand in the way.
    const all = watchers(lane, { height, clear: () => true }, 40)
    assert.ok(all.length > 20)
    for (const o of all) {
      const at = along(lane, o.x, o.z, o.s)
      assert.ok(Math.abs(at.w) > spot(lane, at.s, 0).room + 1, `somebody stands on the way at ${o.s}`)
    }
  })
const small = TESTED.find(({ id }) => EVENTS[id]?.length),
  on = async () => {
    const world = await grounds(small)
    return { world, plan: await lineOf(small.id), lane: lay(EVENTS[small.id][0], { height: world.height }) }
  }
test('what they have learned can be written down and read again', () => {
  const plan = [[-1, 0.3], [0, 1], [0.5, 1.7], [1, 2.2]]
  plan.ledges = [[2, 9], [130, 12]]
  learned(packed(plan)).forEach(([w, k], i) => assert.ok(Math.abs(w - plan[i][0]) < 0.02 && Math.abs(k - plan[i][1]) < 0.02))
  assert.deepEqual(learned(packed(plan)).ledges, plan.ledges)
  assert.equal(packed(unlearned({ long: 100 })).includes('.'), false)
})
test('the harder the level, the faster they are, and what they have learned helps', { skip: !small }, async () => {
  const { world, plan, lane } = await on(),
    first = (level, p = plan) => run(lane, 3, world, p, level).home(LONG)[0][1],
    [easy, medium, hard] = ['blue', 'red', 'black'].map((l) => first(l))
  assert.ok(easy > medium * 1.08 && medium > hard * 1.02, `${easy} ${medium} ${hard}`)
  // This is the rough ground, where there are no ledges to brake for. A short straight race like that of Yongpyong has nothing to learn, so there it is a tie.
  assert.ok(first('black', Object.assign(plan.slice(), { ledges: [] })) < first('black', unlearned(lane)) * 1.03, 'practice makes them faster')
})
test('the same number gives the same race, and another one another', { skip: !small }, async () => {
  const { world, plan, lane } = await on(),
    a = run(lane, 5, world, plan),
    b = field(lane, lineup(5), 5, 'red', { world, plan })
  for (let t = 0; b.home(LONG).length < RIVALS.length; t += 3.7) b.ready(t)
  assert.deepEqual(a.home(LONG), b.home(LONG))
  const won = new Set([1, 2, 3, 4, 5, 6].map((n) => ((f) => f.who[f.home(LONG)[0][0]].id)(run(lane, n, world, plan))))
  assert.ok(won.size >= 2, `only ${[...won]} ever win`)
})
test('somebody who is knocked over slides, gets up and loses time', { skip: !small }, async () => {
  const { world, plan, lane } = await on(),
    make = () => field(lane, lineup(9), 9, 'red', { world, plan }),
    [a, b] = [make(), make()],
    p = {}
  a.ready(20)
  b.ready(20)
  const i = RIVALS.findIndex((_, i) => !b.at(i, 20, p).down && p.speed > 5)
  assert.ok(b.knock(i, 20, 1, 1))
  assert.equal(b.knock(i, 20, 1, 1), false, 'nobody is knocked over while they lie there')
  a.ready(23)
  b.ready(23)
  assert.ok(b.gone(i) < a.gone(i) - 5)
  b.ready(40)
  assert.equal(b.place(LONG, 0, 0.1), 1)
})
test('two games stay together when one of them says where the racers are', { skip: !small }, async () => {
  const { world, plan, lane } = await on(),
    [a, b] = [field(lane, lineup(4), 4, 'red', { world, plan }), field(lane, lineup(4), 4, 'red', { world, plan })],
    apart = () => a.all.reduce((n, o, i) => n + Math.abs(o.s - b.all[i].s), 0) / RIVALS.length
  a.ready(15)
  b.ready(15)
  for (let i = 0; i < 39; i += 2) b.push(i, 0, 0, 0, 0), (b.all[i].me.v.x *= 0.5), (b.all[i].me.v.z *= 0.5)
  a.ready(17)
  b.ready(17)
  const before = apart()
  for (let t = 18; t < 40; t++) {
    a.ready(t)
    b.ready(t)
    b.hears(a.now, a.says())
  }
  assert.ok(before > 1 && apart() < Math.max(8, before), `${before} and then ${apart()}`)
  assert.equal(a.says().length, 3 * RIVALS.length)
  assert.match(a.says(), /^[\w-]+$/)
})
