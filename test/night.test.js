// Skiing in the evening: which lifts go on, that their chairs never jump and leave nobody behind, and that the masts have room.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { about, bring, height, inHouse, planned, village, world } from './ground.js'
import { area } from '../public/areas.js'
import { BY_DAY, DAY, EVENING, hourAt, liftOpen, liftRuns, liftSeconds, NIGHT, TILL_LATE, untilLast } from '../public/clock.js'
import * as night from '../public/night.js'
import { pubsOf } from '../public/pubs.js'
import * as queue from '../public/queue.js'
import { readRoads, traced } from '../public/roads.js'
import * as rope from '../public/ropeway.js'
import { runOf } from '../public/stream.js'
import { trace } from '../public/unpack.js'
import { fill, LIFTS } from '../public/text.js'
import { plan } from '../public/village.js'
import { build } from '../public/world.js'

const REAL = area().data ? area().id : 'wengen',
  WHOLE = DAY + NIGHT,
  at = (hour) => DAY + ((hour - 17) / 4) * EVENING,
  after = DAY + EVENING + 20, // soon after nine
  lifts = planned.lifts.filter((l) => l.loop),
  open = lifts.filter((l) => l.hours === TILL_LATE)

test('only the lifts of the lit runs are open in the evening', () => {
  assert.equal(Math.round(hourAt(at(20))), 20)
  assert.equal(open.length, 1, open.map((l) => l.way.name).join())
  assert.ok(night.LIT[REAL].lifts.includes(open[0].way.name))
  for (const day of [0, WHOLE]) {
    for (const l of lifts) {
      const is = (sec) => rope.open(l.loop.secs, day + sec, l.hours)
      assert.ok(is(DAY / 2), l.way.name)
      assert.equal(is(DAY + 1), l === open[0], l.way.name)
      assert.equal(is(at(20)), l === open[0], l.way.name)
      assert.ok(!is(after), l.way.name)
    }
  }
  const { secs } = open[0].loop
  assert.ok(hourAt(untilLast(0, TILL_LATE) - Math.max(0, secs - 85) - 1) > 20.8, 'and it is open until about nine')
  for (const h of [BY_DAY, TILL_LATE]) assert.ok(h.empties < WHOLE, 'every lift stands still before the morning')
  assert.equal(night.hoursOf('home'), TILL_LATE)
})
test('no chair ever jumps, at either kind of lift', () => {
  for (const hours of [BY_DAY, TILL_LATE])
    for (let s = 0; s < 2.2 * WHOLE; s += 0.5) {
      const d = liftSeconds(s + 0.5, hours) - liftSeconds(s, hours)
      assert.ok(d >= 0 && d <= 0.5001, `${s}: ${d}`)
      if (liftRuns(s, hours) && liftRuns(s + 0.5, hours)) assert.ok(d > 0.49 || s % WHOLE > WHOLE - 1, `it stops at ${s}`)
    }
})
test('everybody in the queue gets up in the evening, and it is quieter then', () => {
  const none = new Set(),
    now = (sec) => queue.PACE * liftSeconds(sec, TILL_LATE),
    waiting = (sec, side) => queue.people(now(sec), side, none, TILL_LATE).filter((c) => c.ticket > now(sec))
  for (const day of [0, WHOLE])
    for (const side of [-1, 1]) {
      const evening = queue.people(now(day + after), side, none, TILL_LATE).filter((c) => c.p.came > now(day + DAY))
      assert.ok(evening.length > 15, `${evening.length} people`)
      assert.ok(Math.max(...evening.map((c) => c.ticket)) / queue.PACE + 95 < liftSeconds(day + WHOLE - 1, TILL_LATE), 'the last one is at the top')
      assert.equal(waiting(day + after + 60, side).length, 0)
      assert.ok(waiting(day + at(20), side).length < waiting(day + DAY / 2, side).length)
      assert.ok(queue.coming(now(day + at(19)), queue.lane(side), 60, TILL_LATE).length > 1, 'and more of them ski down to it')
      assert.equal(queue.coming(queue.PACE * liftSeconds(day + at(19)) - 1, queue.lane(side), 60).length, 0, 'but not to the others')
    }
})
test('whoever sits down at the last moment is at the top before the lift stands still', () => {
  const { loop, hours, way } = open[0]
  for (let sec = DAY; sec < WHOLE; sec += 0.5) {
    if (!rope.arrives(loop.secs, sec, hours)) continue
    // The chair that is at the seat now, and where it is once the ride is over.
    const ticket = Math.ceil(loop.count(liftSeconds(sec, hours))),
      late = sec + (ticket - loop.count(liftSeconds(sec, hours))) / queue.PACE,
      c = loop.carrier(loop.chairFor(ticket), liftSeconds(late + loop.secs + 0.5, hours))
    if (!rope.arrives(loop.secs, late, hours)) continue
    assert.ok(c.off || c.d > way.whole - 3, `${sec}: ${c.d} of ${way.whole}`)
  }
  assert.ok(rope.arrives(loop.secs, untilLast(0, hours) + 40, hours), 'there is time to get through the queue')
})
test('at a lift that is shut you hear where the skiing goes on, and only while it does', () => {
  const said = area().data ? night.LIT[REAL].name : ''
  const words = (sec, hours = BY_DAY) => night.shutWords(sec, hours)
  assert.equal(words(at(18)), said ? `${LIFTS.closed}. ${fill(LIFTS.openLate, { lift: said })}` : LIFTS.closed)
  assert.equal(words(after), LIFTS.closed)
  assert.equal(words(after, TILL_LATE), LIFTS.closed)
  if (said) assert.ok(night.lastCall(untilLast(0) - 60).includes(fill(LIFTS.openLate, { lift: said })))
  assert.equal(night.lastCall(untilLast(0, TILL_LATE) - 60), LIFTS.lastSoon)
  assert.equal(night.lastCall(DAY / 2), '')
})
test('the lights burn from dusk to nine, and are out at 21:20', () => {
  assert.equal(night.power(12), 0)
  assert.ok(night.power(18) === 1 && night.power(21) === 1)
  for (const h of [21.34, 23, 3, 7]) assert.equal(night.power(h), 0)
})

const long = (line) => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0)
// How far a place is from the edge of the nearest of some runs.
const beside = (runs, x, z) => Math.min(...runs.map((r) => Math.min(...r.pts.map((p, i) => Math.hypot(p[0] - x, p[1] - z) - (r.wide?.[i] ?? r.w)))))
const about_ = (id, lines, masts) => {
  const metres = lines.map(long)
  console.log(`# ${id}: ${metres.map(Math.round).join(' + ')} m are lit by ${masts.length} masts`)
  assert.equal(metres.length, night.LIT[id].runs.length, 'every lit run is in the data')
  assert.ok(masts.length > metres.reduce((a, b) => a + b) / 60, 'the light goes all the way')
  for (const m of masts) {
    const least = Math.min(...lines.flat().map(([x, z]) => Math.hypot(x - m.lamp[0], z - m.lamp[1])))
    assert.ok(least < 14, 'every mast lights the run')
  }
}
test('the masts at home stand clear of the run, the lift, the trees and the buildings', () => {
  const home = build()
  plan(home)
  const lines = night.litParts(home.runs),
    masts = night.masts(lines, home.runs, night.roomAtHome(home))
  about_('home', lines, masts)
  for (const { x, z } of masts) {
    assert.ok(home.clear(x, z, 1.5))
    assert.ok(beside(home.runs, x, z) > 1, `${beside(home.runs, x, z)}`)
  }
})
test('the masts in the valley stand clear of the runs, the lifts, the houses, the roads and the trees', async () => {
  const file = readFileSync(new URL(`../public/${REAL}/roads.bin`, import.meta.url)),
    roads = (await readRoads(file)).roads.map((r) => traced(r)),
    runs = about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
    lines = night.litParts(runs),
    masts = night.masts(lines, runs, night.room({ roads, village, pubs: pubsOf(REAL) }, planned.stands, lines))
  about_(REAL, lines, masts)
  assert.deepEqual(night.litParts(about.runs).length, lines.length, 'the runs are also known by what area.json says')
  for (let i = 1; i < lines.length; i++) {
    const [x, z] = lines[i - 1].at(-1)
    assert.ok(Math.min(...lines[i].map((p) => Math.hypot(p[0] - x, p[1] - z))) < 15, 'one lit run goes on where the last one ends')
  }
  const l = open[0],
    [top, foot] = [l.ends[1].off.to, l.lanes[0].pts.at(-1)],
    near = ([x, z], line) => Math.min(...line.map((p) => Math.hypot(p[0] - x, p[1] - z)))
  assert.ok(near(top, lines[0]) < 40 && near(foot, lines.at(-1)) < 60, 'from the top of the lift to its foot')
  planned.stands.clear.push(...night.felled(masts))
  for (const { x, z } of masts) {
    await bring(x, z)
    assert.ok(world.clear(x, z, 1.2), `${x} ${z} is not clear`)
    assert.ok(!inHouse(x, z, 1.5))
    assert.ok(beside(runs, x, z) > 1)
    for (const p of roads) for (let i = 0; i < p.length; i += 4) assert.ok(Math.hypot(p[i] - x, p[i + 2] - z) > p[i + 3] + 1)
    assert.ok(Number.isFinite(height(x, z)))
  }
})
