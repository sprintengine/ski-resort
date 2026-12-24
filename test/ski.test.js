import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newSkier, step } from '../public/ski.js'

// A plain slope that falls away towards positive z.
const slope = (fall, piste = 1, wall = () => null) => {
  const l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => piste, wall }
}
const still = { turn: 0, forward: false, back: false, tuck: false }
function ski(world, input, seconds, speed = 14, heard = []) {
  const me = newSkier(0, 0, world)
  me.v.set(0, 0, speed)
  for (let i = 0; i < seconds * 120; i++)
    step(me, { ...still, ...(typeof input === 'function' ? input(i / 120) : input) }, world, 1 / 120, (...e) => heard.push(e))
  return me
}
test('a carve keeps more speed than a slide', () => {
  const carve = ski(slope(0), { turn: 1, forward: true }, 1),
    slide = ski(slope(0), { turn: 1 }, 1)
  assert.ok(carve.v.length() > slide.v.length() + 0.5, `${carve.v.length()} against ${slide.v.length()}`)
  assert.ok(carve.slip < 0.25 && slide.slip > 0.5)
})
test('a carve lets go when it is held too hard at speed', () => {
  const me = ski(slope(0), { turn: 1, forward: true }, 1.4, 25)
  assert.ok(me.slip > 0.5, String(me.slip))
})
test('back and turn stops hard', () => {
  const stop = ski(slope(0.2), { turn: 1, back: true }, 2),
    plough = ski(slope(0.2), { back: true }, 2)
  assert.ok(stop.v.length() < 1.5, String(stop.v.length()))
  assert.ok(plough.v.length() > stop.v.length())
})
test('poles push you uphill, slowly', () => {
  const me = ski(slope(-0.2), { forward: true }, 8, 0)
  assert.ok(me.p.z > 5 && me.p.z < 30, String(me.p.z))
  assert.ok(ski(slope(-0.2), {}, 4, 0).p.z > -4, 'the skis should hold when nothing is pressed')
})
test('powder is slower than a groomed run', () =>
  assert.ok(ski(slope(0.3, 1), {}, 6).v.length() > ski(slope(0.3, 0), {}, 6).v.length()))
test('hitting something solid at speed is a crash', () => {
  const heard = [],
    wall = (p) => (p.z > 10 ? { x: 0, y: 0, z: -1 } : null)
  const me = newSkier(0, 0, slope(0))
  me.v.set(0, 0, 14)
  for (let i = 0; i < 240 && !heard.length; i++) step(me, still, slope(0, 1, wall), 1 / 120, (...e) => heard.push(e))
  assert.equal(heard[0][0], 'crash')
})

test('a jump remembers how high it was, so that a long fall can be told from a hard landing', () => {
  const cliff = { ...slope(0), height: (x, z) => (z > 10 ? -30 : 0) }
  const heard = [],
    me = newSkier(0, 0, cliff)
  me.v.set(0, 0, 14)
  for (let i = 0; i < 900 && !heard.length; i++) step(me, still, cliff, 1 / 120, (...e) => heard.push(e))
  assert.deepEqual([heard[0][0], heard[0][2]], ['crash', 'fall'])
  assert.ok(me.top - me.p.y > 29)
})
