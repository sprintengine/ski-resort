import assert from 'node:assert/strict'
import { test } from 'node:test'
import { begin, CHEER, finished, follow, lessonFor, LESSONS, wanted, words } from '../public/lessons.js'
import { newSkier, press, SOON, step, tapped, TURNS } from '../public/ski.js'
import { dance, SCORES } from '../public/teacher.js'

const DT = 1 / 120,
  FALL = 0.3,
  world = {
    height: (x, z) => -FALL * z,
    normal: () => [0, 1 / Math.hypot(1, FALL), FALL / Math.hypot(1, FALL)],
    piste: () => 1,
    wall: () => null,
  }
// Skis for real with the keys that `keys(t)` says are down, while the lesson `id` can be seen, and answers when it was done.
function learn(id, keys, sec = 4, speed = 12, kind = 'ski', feel = TURNS) {
  const me = Object.assign(newSkier(0, 0, world, kind), { feel }),
    l = { ...begin(), i: LESSONS.findIndex((q) => q.id === id), phase: 'show', time: 1 },
    turning = { dir: 0, held: 0 },
    tap = { held: '', last: '', at: 0, time: 0 }
  me.v.set(0, -FALL * speed, speed)
  for (let t = 0; t < sec; t += DT) {
    const k = keys(t),
      side = (k.A ? 1 : 0) - (k.D ? 1 : 0),
      quick = tapped(tap, side, k.S ? 1 : 0, DT, SOON.keys)
    step(me, { turn: press(turning, side, k.W, DT), forward: k.W, back: k.S, tuck: k.space, quick, sprint: k.shift }, world, DT)
    if (follow(l, me, DT, false).phase === 'cheer') return t
  }
  return null
}
const between = (t, a, b) => t > a && t < b
const taps = {
  one: (t) => ({ A: between(t, 0.2, 0.4) }),
  carve: (t) => ({ A: between(t, 0.2, 0.5), D: between(t, 1, 1.5) }),
  hold: (t) => ({ A: between(t, 0.2, 1.8) }),
  twice: (t) => ({ A: between(t, 0.2, 0.3) || between(t, 0.4, 0.5) }),
  slowly: (t) => ({ A: between(t, 0.2, 0.3) || between(t, 0.9, 1) }),
}
test('a carve has to go both ways', () => {
  assert.ok(learn('carve', taps.carve))
  assert.equal(learn('carve', taps.one), null)
})
test('a turn that goes right round takes a long press, and so does a skid on a board', () => {
  assert.ok(learn('skid', taps.hold, 4, 12, 'board') < 1.8)
  assert.equal(learn('skid', taps.one, 4, 12, 'board'), null)
  assert.ok(learn('skid', taps.hold) < 1.8)
  assert.equal(learn('skid', taps.one), null)
  assert.equal(learn('skid', taps.one, 4, 3), null, 'not even when the skis are slow')
})
test('a flick takes two quick taps', () => {
  assert.ok(learn('flick', taps.twice) < 0.5)
  assert.equal(learn('flick', taps.slowly), null)
  assert.equal(
    learn('flick', (t) => ({ S: between(t, 0.2, 0.3) || between(t, 0.4, 0.5) })),
    null,
    'a stop is not a flick',
  )
})
test('a sharp turn takes three quick taps', () => {
  const thrice = (t) => ({ A: between(t, 0.2, 0.3) || between(t, 0.4, 0.5) || between(t, 0.6, 0.7) })
  assert.ok(learn('sharp', thrice) < 0.7)
  assert.equal(learn('sharp', taps.twice), null)
})
test('a turn is made tighter by a moment of the brake, and not by a stop', () => {
  assert.ok(learn('tight', (t) => ({ A: t > 0.2 && t < 1.5, S: between(t, 0.8, 1.1) })) < 1.2)
  assert.equal(learn('tight', (t) => ({ A: t > 0.2, S: t > 0.8 })), null)
})
test('pushing on counts with the poles when you are slow, and pressing forward when you are fast', () => {
  const hold = (t) => ({ W: t > 0.2 })
  assert.ok(learn('push', hold, 4, 1))
  assert.ok(learn('push', hold, 4, 14))
  assert.equal(
    learn('push', () => ({})),
    null,
  )
})
test('skating off counts once it has gone on for a while', () => {
  const t = learn('sprint', (t) => ({ W: t > 0.2, shift: t > 0.2 }), 4, 0)
  assert.ok(t > 0.9 && t < 1.8, String(t))
  assert.equal(
    learn('sprint', (t) => ({ W: t > 0.2 }), 4, 0),
    null,
  )
})
test('a jump comes when the crouch is let go, and not before', () => {
  const t = learn('jump', (t) => ({ space: between(t, 0.2, 1) }))
  assert.ok(t > 0.95 && t < 1.2, String(t))
  assert.equal(
    learn('jump', (t) => ({ space: t > 0.2 })),
    null,
  )
})
test('slowing down is not yet a stop, and turning as well is', () => {
  assert.equal(
    learn('stop', (t) => ({ S: t > 0.2 })),
    null,
  )
  assert.ok(learn('stop', (t) => ({ S: t > 0.2, D: t > 1 })))
})

const idle = { ...newSkier(0, 0, world), time: 100 }
const pass = (l, sec, away = false) => {
  for (let t = 0; t < sec; t += 0.05) follow(l, idle, 0.05, away)
  return l
}
test('a lesson gives way to everything else, and comes back with the time that it had left', () => {
  const l = pass(begin(), 5)
  assert.deepEqual([l.i, l.phase], [0, 'show'])
  const { shown } = l
  pass(l, 60, true)
  assert.deepEqual([l.i, l.phase, l.shown], [0, 'wait', shown])
  pass(l, 0.5)
  assert.equal(l.phase, 'wait', 'it does not come back at once')
  pass(l, 1)
  assert.equal(l.phase, 'show')
})
test('a lesson that nobody does moves on after 20 seconds, and the last one ends them all', () => {
  const l = pass(begin(), 20)
  assert.equal(l.i, 0)
  assert.equal(pass(l, 3).i, 1)
  assert.equal(pass(l, 22 * LESSONS.length).phase, 'over')
})
test('a lesson that has been cheered does not come back', () => {
  const l = { ...begin(), phase: 'cheer' }
  assert.deepEqual([follow({ ...l }, idle, 0.1, true).i, follow({ ...l }, idle, 0.1, false).i], [1, 0])
  assert.equal(follow({ ...l }, idle, CHEER + 0.1, false).i, 1)
})
test('they are remembered, and an address can bring them back', () => {
  const kept = {},
    store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) },
    broken = {
      getItem() {
        throw new Error('no')
      },
      setItem() {
        throw new Error('no')
      },
    }
  assert.ok(wanted('', store))
  finished(store)
  assert.ok(!wanted('', store))
  assert.ok(wanted('?area=wengen&lessons', store))
  assert.ok(wanted('', broken))
  assert.doesNotThrow(() => finished(broken))
})
test('every lesson has something to say for every control, and a score that ends where it began', () => {
  for (const l of LESSONS) {
    for (const by of ['keys', 'touch', 'pad']) {
      const mine = lessonFor(LESSONS.indexOf(l), 'ski', by)
      if (mine) assert.ok(words(mine, by) && SCORES[mine.score || mine.id], `${l.id} ${by}`)
    }
    const all = dance(SCORES[l.id]),
      [a, z] = [all[0], all.at(-1)]
    for (const k of ['x', 'yaw', 'low', 'high', 'plough']) assert.ok(Math.abs(a[k] - z[k]) < 0.02, `${l.id} ${k}`)
    assert.ok(z.s > 5, 'the tracks reach past the edge of the picture')
    all.forEach((p, i) => i && assert.ok(p.s >= all[i - 1].s, 'they never go backwards'))
    for (const p of SCORES[l.id].press) assert.ok(p.from < p.until && p.until < SCORES[l.id].time)
  }
})
test('the taps that are shown are as quick as the ones that count', () => {
  for (const [a, b] of [SCORES.flick.press, SCORES.sharp.press, SCORES.sharp.press.slice(1)]) assert.ok(b.from - a.from < SOON.keys && b.from > a.until)
})
test('on a board and on a sledge the same keys teach what these can do', () => {
  assert.ok(learn('stop', (t) => ({ S: t > 0.2 }), 5, 9, 'board') !== null, 'a board stops across the hill')
  for (const kind of ['board', 'sledge']) {
    const all = LESSONS.map((_, i) => lessonFor(i, kind)).filter(Boolean)
    assert.ok(all.length > 3, `${all.length} for a ${kind}`)
    for (const l of all)
      for (const by of ['keys', 'touch', 'pad']) {
        assert.ok(words(l, by), `${l.id} ${by}`)
        assert.ok(!/poles|skis/i.test(words(l, by)), `${kind}: ${words(l, by)}`)
      }
  }
})
