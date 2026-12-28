import assert from 'node:assert/strict'
import { test } from 'node:test'
import { area, areaOf, AREAS, choose, roomOf } from '../public/areas.js'
import { SNOW } from '../public/conditions.js'
import { freeze } from '../public/frost.js'
import { newSkier, step } from '../public/ski.js'
import { TEST } from '../public/text.js'

choose('test')
const { BEGIN, BUMPS, cold, degrees, END, LIMITS, make, RUNS, SHAPES, START, steepness, SURFACES, surfaceAt, tidy, TOP } = await import('../public/slope.js')
const { open } = await import('../public/world.js')
const build = (set) => open({ ...make(set), runs: RUNS })

test('the test slope can only be reached by its address, and has no room on the server', () => {
  assert.equal(area().id, 'test')
  assert.equal(areaOf('test').test, true)
  assert.ok(!AREAS.some((a) => a.id === 'test'))
  assert.equal(roomOf('/play?area=test'), undefined)
  const [{ x, z, yaw }] = area().starts
  assert.deepEqual({ x, z, yaw }, START)
})
test('an address may say anything', () => {
  assert.deepEqual(tidy(), BEGIN)
  assert.deepEqual(tidy({ slope: 'x', shape: 'round', bumps: '', surface: null }), BEGIN)
  assert.equal(tidy({ slope: '900' }).slope, LIMITS.slope[1])
  assert.equal(tidy({ slope: '31', surface: 'all' }).surface, 'all')
})
test('the hill is as steep as it is told to be', () => {
  for (const slope of [5, 20, 35, 45]) {
    const w = build({ slope })
    for (const z of [-600, 0, 500]) assert.ok(Math.abs(degrees(w.height, 0, z) - slope) < 0.3, `${slope}° at ${z}`)
  }
  const set = tidy({ slope: 32, shape: 'steps' }),
    w = build(set)
  for (const part of [0, 1, 2, 3]) {
    const z = TOP + ((END - TOP) * (part + 0.36)) / 4
    assert.equal(steepness(set, z), 8 * (part + 1))
    assert.ok(Math.abs(degrees(w.height, 0, z) - 8 * (part + 1)) < 0.5)
  }
})
test('a hill that is tilted falls to that side', () => {
  const w = build({ slope: 0, tilt: 10 })
  assert.ok(Math.abs(w.height(0, 0) - w.height(50, 0) - 50 * Math.tan(Math.PI / 18)) < 0.1)
})
test('side by side there is every surface, and the ice is there on any day', () => {
  const set = tidy({ surface: 'all' }),
    w = build(set)
  assert.deepEqual([66, 0, -66].map((x) => surfaceAt(set, x)), SURFACES)
  assert.equal(surfaceAt(set, 150), undefined)
  assert.ok(w.piste(66, 0) > 0.95 && w.piste(0, 0) < 0.05 && w.piste(-66, 0) > 0.95)
  for (const snow of Object.values(SNOW)) {
    w.freeze = cold(set, freeze(snow))
    assert.ok(w.ice(-66, 0) > 0.9, 'the ice lane')
  }
  w.freeze = cold(set, freeze(SNOW.good))
  assert.ok(w.ice(66, 0) < 0.05, 'the groomed lane on a good day')
})
test('everything that can be chosen has a name, and can be skied down', () => {
  for (const s of SHAPES) assert.ok(TEST.shapes[s], s)
  for (const s of [...SURFACES, 'all']) assert.ok(TEST.surfaces[s], s)
  for (const b of BUMPS) {
    assert.ok(TEST.bumpsOf[b], b)
    const w = build({ slope: 22, bumps: b, shape: SHAPES[BUMPS.indexOf(b) % SHAPES.length] })
    w.snow = { ...SNOW.good }
    w.freeze = freeze(w.snow)
    assert.ok(w.H.every(Number.isFinite), b)
    const me = Object.assign(newSkier(START.x, START.z, w), { yaw: 0 })
    me.v.set(0, 0, 3)
    for (let i = 0; i < 1200; i++) step(me, { turn: 0, tuck: false, brake: false }, w, 1 / 60)
    assert.ok(me.p.z > START.z + 100, `${b}: only as far as ${me.p.z}`)
    assert.ok(Math.abs(me.p.y - w.height(me.p.x, me.p.z)) < 15, b)
  }
})
