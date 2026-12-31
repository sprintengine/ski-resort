import './here.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { back, byRock, footing, gait, mayPutOn, mayTakeOff, onFoot, putOn, STEEPEST, takeOff, walk } from '../public/foot.js'
import { newSkier, step } from '../public/ski.js'

const DT = 1 / 120,
  IDLE = { turn: 0, forward: false, back: false, tuck: false, quick: '' }
// Ground that goes down towards positive z, as `high` says, and is rock where it is steep.
const land = (high, more) => {
  const height = (x, z) => high(z, x),
    normal = (x, z) => {
      const a = (height(x - 1, z) - height(x + 1, z)) / 2,
        b = (height(x, z - 1) - height(x, z + 1)) / 2,
        l = Math.hypot(a, 1, b)
      return [a / l, 1 / l, b / l]
    }
  return { height, normal, wall: () => null, piste: () => 0, stone: (x, z) => normal(x, z)[1] < 0.72, ...more }
}
const DOWN = { go: { yaw: 0, much: 1 } }
const goes = (me, world, ask, secs, heard) => {
  for (let t = 0; t < secs; t += DT) walk(me, ask, world, DT, heard)
}
const stander = (world, x = 0, z = 0) => {
  const me = newSkier(x, z, world)
  me.v.set(0, 0, 0)
  return me
}
// 30 m of snow, 40 m of rock at 50 degrees, and snow again.
const step50 = land((z) => (z < 30 ? -0.2 * z : z < 70 ? -6 - 1.2 * (z - 30) : -54 - 0.2 * (z - 70)))

test('they take their skis off, walk down the rock and put them on again below it', () => {
  const me = stander(step50, 0, 22)
  assert.ok(byRock(me, step50) && mayTakeOff(me))
  takeOff(me)
  goes(me, step50, DOWN, 1)
  assert.ok(me.foot > 0.2 && me.foot < 0.6 && me.p.z === 22, 'nobody walks before they have them off')
  goes(me, step50, DOWN, 2)
  assert.equal(me.foot, 1)
  let falls = 0,
    feet = 0,
    secs = 0
  while (me.p.z < 78 && secs < 90) {
    goes(me, step50, DOWN, 0.5, (what) => (what === 'foot' ? feet++ : falls++))
    secs += 0.5
    if (me.p.z > 35 && me.p.z < 65) assert.ok(!mayPutOn(me, step50), 'no skis on the rock')
    assert.ok(Math.abs(me.p.y - step50.height(me.p.x, me.p.z)) < 1e-9)
  }
  assert.ok(secs > 30 && secs < 70, `${secs} s`)
  assert.equal(falls, 0)
  assert.ok(feet > 60, `${feet} steps`)
  assert.ok(mayPutOn(me, step50))
  putOn(me)
  goes(me, step50, DOWN, 3)
  assert.ok(!onFoot(me))
  assert.ok(Math.abs(Math.abs(me.yaw) - Math.PI / 2) < 0.1, 'across the hill, so that they do not slide off')
  for (let t = 0; t < 2; t += DT) step(me, IDLE, step50, DT)
  assert.ok(me.v.length() < 1)
})
test('on foot nobody slides, whatever the ground does', () => {
  const me = stander(step50, 0, 50)
  Object.assign(me, { afoot: true, foot: 1 })
  goes(me, step50, { go: null }, 5)
  assert.ok(Math.abs(me.p.z - 50) < 0.01)
})
test('they stop at the edge of a cliff, and go along it when they are pointed a little past it', () => {
  const cliff = land((z) => (z < 20 ? 0 : -2.5 * (z - 20)))
  const me = stander(cliff, 0, 10)
  Object.assign(me, { afoot: true, foot: 1 })
  goes(me, cliff, { ...DOWN, run: true }, 20)
  assert.ok(me.p.z > 17 && me.p.z < 20.6, `${me.p.z}`)
  goes(me, cliff, { go: { yaw: 0.9, much: 1 } }, 10)
  assert.ok(me.p.x > 8 && me.p.z < 20.6, `${me.p.x} ${me.p.z}`)
})
test('up is harder than down, and what is too steep is not walked at all', () => {
  const hill = (g) => land((z) => -g * z)
  assert.ok(footing(hill(0.6), 0, 0, 0) > footing(hill(0.6), 0, 0, Math.PI))
  assert.equal(footing(hill(STEEPEST.down + 0.05), 0, 0, 0), 0)
  assert.equal(footing(hill(STEEPEST.up + 0.05), 0, 0, Math.PI), 0)
  assert.ok(footing(hill(STEEPEST.down - 0.05), 0, 0, 0) > 0.15)
  assert.ok(gait(1, 1) < gait(0, 1) && gait(0, 3.5) > 1)
})
test('nobody steps out of their skis on the move, and a lift finds them on them', () => {
  const me = stander(step50)
  me.v.set(0, 0, 6)
  assert.ok(!mayTakeOff(me))
  me.v.set(0, 0, 0)
  takeOff(me)
  goes(me, step50, {}, 3)
  back(me)
  assert.ok(!onFoot(me) && me.poling === 0)
})
test('away from the runs they sink in to the knees on foot, and hardly at all on skis', () => {
  const flat = { height: () => 0, normal: () => [0, 1, 0], wall: () => null, piste: () => 0 },
    [walks, skis] = [newSkier(0, 0, flat), newSkier(0, 0, flat)]
  takeOff(walks)
  for (let i = 0; i < 600; i++) {
    walk(walks, { go: { yaw: 0, much: 1 } }, flat, 1 / 120)
    step(skis, { turn: 0, forward: true, back: false, tuck: false }, flat, 1 / 120)
  }
  assert.ok(walks.sink > 0.3 && walks.sink < 0.4, `${walks.sink}`)
  assert.ok(skis.sink < 0.15, `${skis.sink}`)
})
