import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import '../courses.js'
import { COURSES } from '../public/courses.js'
import { find } from '../public/course.js'
import { forgetClean, goalsOf, isClean, keepClean, stars, target, timesFor, tricksOf } from '../public/goals.js'
import { pointsOf } from '../public/tricks.js'

const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)) }
beforeEach(() => kept.clear())
const all = Object.values(COURSES).flat(),
  made = (more = {}) => ({ flips: 1, halves: 0, off: false, held: [], landing: 'clean', ...more })

test('both times of every run can be beaten, and the second one is harder', () => {
  for (const c of all) {
    const [good, fast] = timesFor(c)
    assert.ok(fast < good, c.id)
    assert.ok(fast >= c.floor * 1.2, `${c.id} ${fast} ${c.floor}`)
  }
})
test('a goal that was reached once stays, and each one has a star', () => {
  const c = find('home', 'vermilion'),
    [good, fast] = timesFor(c)
  assert.equal(stars(goalsOf(c)), '☆☆☆')
  assert.equal(stars(goalsOf(c, { best: good - 1 })), '★☆☆')
  assert.equal(stars(goalsOf(c, { best: good, clean: true })), '☆★☆', 'the time itself is not under it')
  assert.equal(stars(goalsOf(c, { best: fast - 1, clean: true })), '★★★')
})
test('on the way it asks for the next time that is still to be had', () => {
  const c = find('home', 'vermilion'),
    [good, fast] = timesFor(c)
  assert.equal(target(c), good, 'the easier one comes first')
  assert.equal(target(c, Infinity, fast + 1), good)
  assert.equal(target(c, Infinity, good + 1), undefined)
  assert.equal(target(c, good - 1, 0), fast)
  assert.equal(target(c, good - 1, fast + 1), undefined)
  assert.equal(target(c, fast - 1, 0), fast)
})
test('a run without a fall is remembered for its own mountain, until the records are deleted', () => {
  const c = find('home', 'vermilion')
  assert.equal(isClean('home', c), false)
  keepClean('home', c)
  assert.ok(isClean('home', c) && !isClean('wengen', c) && !isClean('home', find('home', 'watercolour')))
  forgetClean('home')
  assert.equal(isClean('home', c), false)
})
test('points are only safe behind a gate, and a fall takes the others', () => {
  const run = tricksOf(),
    flip = pointsOf(made())
  assert.equal(run.land(made(), 'Back flip'), flip)
  assert.deepEqual([run.safe, run.open], [0, flip])
  assert.equal(run.bank(), flip)
  run.land(made({ halves: 2 }), 'Cork')
  assert.ok(run.fall() > 0)
  assert.deepEqual([run.safe, run.open, run.fall(), run.bank()], [flip, 0, 0, 0])
})
test('the same trick again is worth half as much, but not after it was lost', () => {
  const run = tricksOf(),
    flip = pointsOf(made())
  run.land(made(), 'Back flip')
  run.fall()
  assert.equal(run.land(made(), 'Back flip'), flip)
  run.bank()
  assert.equal(run.land(made(), 'Back flip'), Math.round(flip / 10) * 5)
  assert.equal(run.land(made({ flips: -1 }), 'Front flip'), pointsOf(made({ flips: -1 })))
  for (let i = 0; i < 40; i++) run.land(made(), 'Back flip')
  assert.ok(run.safe + run.open < flip * 2.2 + 200, 'nobody gets rich with one trick')
  assert.equal(run.bank() + flip, run.safe)
  assert.equal(run.best(2)[0].points >= run.best(2)[1].points, true)
})
