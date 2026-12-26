import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { AREAS } from '../public/areas.js'
import * as deeds from '../public/deeds.js'

let box, told
beforeEach(() => {
  box = new Map()
  told = []
  globalThis.desktop = {
    store: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) },
    deed: (id) => told.push(id),
    presence() {},
  }
  deeds.forget()
})
const noon = { speed: 10, hour: 12, carried: false, lift: false, off: false, friends: 0 }
// Skis in a straight line in steps of about 10 metres.
function ski(watch, from, to, more = {}) {
  const n = Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / 10)
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = from.map((a, k) => a + ((to[k] - a) * i) / n)
    watch(0.25, { ...noon, ...more, p: { x, y, z } })
  }
}

test('a deed is done once, and Steam hears of it again at each start', () => {
  assert.equal(deeds.deed('photo'), true)
  assert.equal(deeds.deed('photo'), false)
  assert.equal(deeds.deed('nonsense'), false)
  assert.equal(deeds.deed('toString'), false)
  assert.deepEqual(told, ['photo'])
  deeds.forget() // the game is started again
  deeds.again()
  assert.deepEqual(told, ['photo', 'photo'])
  assert.deepEqual(deeds.deeds(), ['photo'])
})
test('it works on the web, with a broken store and with none', () => {
  delete globalThis.desktop
  deeds.again()
  deeds.presence('x')
  assert.equal(deeds.deed('flip'), true)
  globalThis.desktop = { store: { getItem: () => '{broken', setItem: () => assert.ok(true) }, deed() {} }
  deeds.forget()
  assert.equal(deeds.deed('flip'), true)
})
test('a run counts metres down on your own skis', () => {
  const watch = deeds.watcher('home')
  ski(watch, [0, 500, 0], [0, 350, 500])
  watch(0.25, { ...noon, carried: true, lift: true, p: { x: 0, y: 350, z: 500 } })
  ski(watch, [0, 500, 0], [0, 350, 500])
  assert.deepEqual(told, [], 'the lift lies between them')
  ski(watch, [0, 350, 500], [0, 290, 700])
  assert.deepEqual(told, ['first-run'])
})
test('being carried far away is no run', () => {
  const watch = deeds.watcher('home')
  watch(0.25, { ...noon, p: { x: 0, y: 900, z: 0 } })
  watch(0.25, { ...noon, p: { x: 2000, y: 100, z: 0 } })
  assert.deepEqual(told, [])
})
test('the dark, company, speed and the last lift', () => {
  ski(deeds.watcher('home'), [0, 500, 0], [0, 380, 500], { hour: 19 })
  assert.deepEqual(told.splice(0), ['night-run'])
  ski(deeds.watcher('home'), [0, 500, 0], [0, 280, 500], { friends: 1, speed: 28 })
  assert.deepEqual(told.splice(0).sort(), ['first-run', 'speed-100', 'together'])
  const watch = deeds.watcher('home'),
    p = { x: 0, y: 0, z: 0 }
  watch(0.25, { ...noon, p, hour: 16.4, carried: true })
  assert.deepEqual(told, [], 'the queue is not the lift')
  watch(0.25, { ...noon, p, hour: 16.4, carried: true, lift: true })
  assert.deepEqual(told, ['last-lift'])
})
test('the ways from place to place count only when they are skied', () => {
  const at = (id) => AREAS[1].starts.find((s) => s.id === id),
    from = at('schilthorn'),
    to = at('murren'),
    watch = deeds.watcher('wengen')
  ski(watch, [from.x, 2970, from.z], [to.x, 1640, to.z], { carried: true })
  assert.deepEqual(told, [])
  ski(watch, [from.x, 2970, from.z], [to.x, 1640, to.z])
  assert.deepEqual(told, ['first-run', 'schilthorn'])
  ski(watch, [at('wengen').x, 1270, at('wengen').z], [at('lauterbrunnen').x, 800, at('lauterbrunnen').z])
  assert.ok(told.includes('wengen-to-lauterbrunnen'))
})
test('all the runs of the mountain are remembered from day to day', () => {
  const pts = (x) => Array.from({ length: 101 }, (_, i) => [x, i * 10]),
    runs = [
      { name: 'one', w: 15, pts: pts(0) },
      { name: 'two', w: 15, pts: pts(200) },
    ]
  ski(deeds.watcher('home', runs), [0, 100, 0], [0, 0, 1000])
  ski(deeds.watcher('home', runs), [200, 0, 1000], [200, 100, 0]) // uphill is not skiing it
  assert.ok(!told.includes('all-home-runs'))
  deeds.forget()
  ski(deeds.watcher('home', runs), [200, 100, 0], [200, 0, 1000])
  assert.ok(told.includes('all-home-runs'))
})
