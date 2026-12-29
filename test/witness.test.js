import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beam } from '../public/course.js'
import '../courses.js'
import { COURSES, TRAPS, VERSION } from '../public/courses.js'
import { AIR, FALLEN, RIDING, TRICK } from '../public/flags.js'
import { nameOf, worth } from '../public/tricks.js'
import { dearest, tidy, Witness } from '../witness.js'

const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Skis from gate to gate at one speed, and reports it as a game does: 15 times a second, with a delay that changes and is now and then
// long. Answers with the time that the player's own clock would show.
function ski(w, gates, { v = 25, jitter = null, from = 100, skip = () => false } = {}) {
  const pts = gates.filter((_, i) => !skip(i)).map((g) => [g[0], g[1]]),
    out = [Math.sin(gates[0][2]), Math.cos(gates[0][2])],
    end = gates.at(-1)
  pts.unshift([gates[0][0] - out[0] * 20, gates[0][1] - out[1] * 20])
  pts.push([end[0] + Math.sin(end[2]) * 20, end[1] + Math.cos(end[2]) * 20])
  let t = from,
    heard = 0,
    next = 0,
    before = 0
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1],
      [X, Z] = pts[i],
      l = Math.hypot(X - x, Z - z)
    if (i === 1) before = t + l / v
    for (let d = 0; d < l; d += v / 120, t += 1 / 120) {
      if (t < next) continue
      next = t + 0.0667
      heard = Math.max(heard, t + (jitter ? 0.03 + 0.12 * jitter() * (jitter() < 0.05 ? 6 : 1) : 0))
      w.hear(heard, [x + ((X - x) * d) / l, 0, z + ((Z - z) * d) / l, 0, 0, 0, 0, 0, 0, 0])
    }
  }
  return { mine: t - 20 / v - before, now: heard + 0.5 }
}
const all = Object.entries(COURSES).flatMap(([area, list]) => list.map((c) => [area, c]))
test('an honest run is believed on every course, however uneven the reports come', () => {
  for (const [area, c] of all)
    for (let seed = 1; seed <= 12; seed++) {
      const w = new Witness(area),
        { mine, now } = ski(w, c.gates, { jitter: dice(seed), v: Math.min(28, c.long / c.floor) })
      assert.equal(w.doubt(now, `run:${c.id}`, mine, VERSION), '', `${c.id} ${seed} ${mine} ${w.done.get(c.id)}`)
      assert.equal(w.doubt(now, `run:${c.id}`, mine, VERSION), 'unseen', 'and one run is one time')
    }
})
test('a run that was not skied, or not all of it, is not', () => {
  const [, c] = all.find(([, c]) => c.id === 'lauberhorn'),
    id = 'run:lauberhorn',
    fresh = () => new Witness('wengen')
  assert.equal(fresh().doubt(10, id, 151, VERSION), 'unseen')
  let w = fresh(),
    run = ski(w, c.gates)
  assert.equal(w.doubt(run.now, id, run.mine / 2, VERSION), 'time')
  assert.equal(w.doubt(run.now, id, run.mine, VERSION + 1), 'version')
  assert.equal(w.doubt(run.now, id, NaN, VERSION), 'number')
  assert.equal(w.doubt(run.now, 'run:slalom', run.mine, VERSION), 'unseen')
  assert.equal(w.doubt(run.now, 'run:nowhere', run.mine, VERSION), 'what')
  w = fresh()
  run = ski(w, c.gates, { skip: (i) => i === 7 || i === 8 })
  assert.equal(w.doubt(run.now, id, run.mine, VERSION), 'unseen', 'two gates were left out')
  w = fresh()
  run = ski(w, [c.gates[0], c.gates[1], c.gates.at(-1)])
  assert.equal(w.doubt(run.now, id, run.mine, VERSION), 'unseen', 'straight from the second gate to the last')
  w = fresh()
  run = ski(w, c.gates, { v: 58 })
  assert.equal(w.doubt(run.now, id, run.mine, VERSION), 'time', 'faster than anybody can be')
})
test('a run that goes past the start of another one still counts', () => {
  const [, c] = all.find(([, c]) => c.id === 'wengen'),
    [x, z, yaw] = COURSES.wengen.find((c) => c.id === 'slalom').gates[0],
    // They go wide between two gates, and through the first gate of the slalom.
    i = c.gates.findIndex((g, i) => i && Math.hypot(g[0] - x, g[1] - z) < 250 && g[1] > z && c.gates[i + 1][1] < z),
    aside = [-4, 4].map((d) => [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, yaw, 5]),
    w = new Witness('wengen'),
    { mine, now } = ski(w, [...c.gates.slice(0, i + 1), ...aside, ...c.gates.slice(i + 1)], { v: 13 })
  assert.ok(i > 0)
  assert.equal(w.doubt(now, 'run:wengen', mine, VERSION), '')
})
test('nobody jumps ahead, takes a lift or goes quiet in the middle of a run', () => {
  const [, c] = all.find(([, c]) => c.id === 'lauberhorn'),
    half = Math.floor(c.gates.length / 2)
  for (const cheat of [
    (w, t) => w.hear(t + 0.07, [c.gates[half][0] + 200, 0, c.gates[half][1], 0, 0, 0, 0, 0, 0, 0]),
    (w, t) => w.hear(t + 0.07, [c.gates[half][0], 0, c.gates[half][1], 0, 0, 0, 0, 0, 0, RIDING]),
    (w, t) => w.hear(t + 5, [c.gates[half][0], 0, c.gates[half][1], 0, 0, 0, 0, 0, 0, 0]),
  ]) {
    const w = new Witness('wengen')
    ski(w, c.gates.slice(0, half + 1))
    assert.ok(w.runs.has(c.id))
    cheat(w, w.last.t)
    assert.equal(w.runs.size, 0)
  }
})
test('a trap needs both beams and the speed', () => {
  for (const [area, list] of Object.entries(TRAPS))
    for (const trap of list)
      for (let seed = 1; seed <= 12; seed++) {
        const w = new Witness(area),
          { now } = ski(w, [beam(trap, 'a'), beam(trap, 'b')], { v: 30, jitter: dice(seed) })
        assert.equal(w.doubt(now, `trap:${trap.id}`, 56), 'speed')
        assert.equal(w.doubt(now, `trap:${trap.id}`, 30), '', `${trap.id} ${seed}`)
        assert.equal(w.doubt(now, `trap:${trap.id}`, 30), 'unseen')
        assert.equal(w.doubt(now + 60, 'speed', 30), 'speed')
      }
  assert.equal(new Witness('home').doubt(5, 'speed', 30), 'speed')
})
// A jump of so many seconds at 20 metres a second.
function fly(w, air, flags = AIR, after = 0) {
  let x = 0,
    t = 50
  const say = (f) => w.hear((t += 0.0667), [(x += 20 * 0.0667), 0, 300, 0, 0, 0, 0, 0, 0, f])
  for (let i = 0; i < 20; i++) say(0)
  const from = x
  for (let i = 0; i < Math.round(air / 0.0667); i++) say(flags)
  const long = x - from
  for (let i = 0; i < 5; i++) say(after)
  return { t, long }
}
test('a jump is as long as it was seen to be, and a fall takes it away', () => {
  let w = new Witness('home'),
    { t, long } = fly(w, 2)
  assert.equal(w.doubt(t, 'jump', long), '')
  assert.equal(w.doubt(t, 'jump', long + 20), 'unseen')
  assert.equal(w.doubt(t + 60, 'jump', long), 'unseen')
  w = new Witness('home')
  ;({ t, long } = fly(w, 2, AIR, FALLEN))
  assert.equal(w.doubt(t, 'jump', long), 'unseen')
})
test('a trick needs the air that it takes, and is worth what it is worth', () => {
  const flip = { flips: 1, halves: 0, off: false, held: [], landing: 'clean' },
    w = new Witness('home'),
    { t } = fly(w, 1.2, AIR | TRICK)
  assert.equal(w.doubt(t, 'trick', worth(flip), 0, flip), '')
  assert.equal(w.doubt(t, 'trick', worth(flip) + 50, 0, flip), 'points')
  assert.equal(w.doubt(t, 'trick', worth(flip), 0, { ...flip, landing: 'sketchy' }), 'points')
  const four = { ...flip, flips: 4 }
  assert.equal(w.doubt(t, 'trick', worth(four), 0, four), 'unseen')
  for (const bad of [null, 5, {}, { held: [{ shape: 99, time: 1 }] }, { held: [{ shape: '__proto__' }] }, { ...flip, flips: 1e9 }])
    assert.equal(w.doubt(t, 'trick', 5, 0, bad), 'what')
  const flat = new Witness('home'),
    end = fly(flat, 1.2).t
  assert.equal(flat.doubt(end, 'trick', worth(flip), 0, flip), 'unseen', 'nothing turned over')
})
test('a trick keeps the names of whatever it was done on', () => {
  const made = { flips: 0, halves: 0, off: false, held: [{ shape: 1, time: 1 }], landing: 'clean' }
  assert.equal(nameOf(tidy(made)), 'Safety grab')
  assert.equal(nameOf(tidy({ ...made, kind: 'board' })), 'Indy grab')
  assert.equal(nameOf(tidy({ ...made, kind: 'sledge' })), nameOf({ ...made, kind: 'sledge' }))
  for (const kind of ['constructor', '__proto__', 7, {}]) assert.equal(nameOf(tidy({ ...made, kind })), 'Safety grab')
})

test('the points of a trick run have to fit with the jumps that were seen on it', () => {
  const [, c] = all.find(([, c]) => c.id === 'lauberhorn'),
    id = 'tricks:lauberhorn',
    // A jump of 1.2 seconds in the middle of the run, `flags` is what the last report of it says.
    jumps = (flags) => {
      const w = new Witness('wengen'),
        hear = w.hear.bind(w)
      let from = 0
      w.hear = (t, s) => {
        from ||= t + 20
        hear(t, [...s.slice(0, 9), t > from && t < from + 1.2 ? AIR | TRICK : t >= from + 1.2 && t < from + 1.4 ? flags : 0])
      }
      return { w, ...ski(w, c.gates) }
    },
    flip = worth({ flips: 1, halves: 0, off: false, held: [{ shape: 1, time: 0.5 }] })
  let { w, now } = jumps(0)
  assert.equal(w.doubt(now, id, 1e6, VERSION), 'points')
  assert.equal(w.doubt(now, id, flip, VERSION + 1), 'version')
  assert.equal(w.doubt(now, id, flip, VERSION), '')
  assert.equal(w.doubt(now, id, flip, VERSION), 'unseen', 'one run counts once')
  ;({ w, now } = jumps(FALLEN))
  assert.equal(w.doubt(now, id, flip, VERSION), 'points', 'they fell')
  assert.equal(new Witness('wengen').doubt(10, id, flip, VERSION), 'unseen')
  for (const [air, made] of [
    [0.6, { flips: 1, halves: 0, held: [] }],
    [1.9, { flips: 2, halves: 2, off: true, held: [1, 2].map((shape) => ({ shape, time: 0.5 })) }],
    [2, { flips: 0, halves: 7, held: [{ shape: 7, time: 1.5 }] }],
  ])
    assert.ok(dearest(air) > worth(made), `${air}`)
})
