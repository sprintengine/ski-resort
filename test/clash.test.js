import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clashes } from '../public/clash.js'
import { at, course, EXPERT, LEVELS, person, VERSION } from '../public/crowd.js'
import { OPEN, withPage } from '../public/flags.js'

const slope = (x, z) => -z * 0.2
function game(more = {}) {
  const me = { p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } },
    said = [],
    floored = [],
    falls = [],
    way = course({ pts: Array.from({ length: 900 }, (_, i) => [30 * Math.sin(i / 90), i * 1.6, 12]) }, slope, LEVELS[EXPERT]),
    crowd = [0, 1].map((i) => person(i, way, LEVELS[EXPERT])),
    friends = new Map([[7, { id: 7, name: 'Ben', p: { x: 0, y: 0, z: 1 }, v: { x: 0, z: 0 }, flags: 0 }]])
  const clash = clashes({
    ...{ me, crowd, friends, nearby: [], began: 40 },
    net: () => ({ can: 2, tell: (m) => said.push(m.e) }),
    free: () => true,
    away: () => false,
    racing: () => false,
    calm: () => false,
    always: () => [],
    ok: () => true,
    fall: (close, cause, words) => falls.push(words),
    floor: (o, v, close) => floored.push(close) > 0,
    ...{ tumble() {}, burst() {}, nudge() {}, gust() {} },
    ...more,
  })
  return { me, said, falls, floored, crowd, friends, clash }
}
test('a push that somebody claims is only believed up to a point', () => {
  const { me, falls, clash } = game()
  clash.hit([7, 'hit', 1, 39, 39, 60])
  assert.equal(falls.length, 1)
  assert.ok(Math.hypot(me.v.x, me.v.z) < 16.01, `${me.v.x} ${me.v.z}`)
})
test('somebody who stands there is not shoved away by whoever runs into them', () => {
  const { me, falls, friends, clash } = game()
  for (let i = 0; i < 40; i++) clash.step(0.1, 0)
  const f = friends.get(7)
  Object.assign(f, { p: { x: 0, y: 0, z: -3.2 }, v: { x: 0, z: 15 } })
  clash.flags(f, withPage(OPEN, 1, 1))
  clash.step(0.05, 0)
  assert.equal(falls.length, 0)
  assert.ok(Math.hypot(me.v.x, me.v.z) < 0.01, `${me.v.z}`)
})
test('whoever is always there rocks when somebody brushes past, and both fall when it was too fast', () => {
  const rocks = [],
    lotti = { id: 'lotti', name: 'Lotti', x: 0, y: 0, z: 0, p: { yaw: 0, skid: 0, speed: 0, down: 0 }, rock: (much) => rocks.push(much) },
    against = (speed, more) => {
      rocks.length = 0
      const { me, falls, floored, said, clash } = game({ always: () => [lotti], ...more })
      for (let i = 0; i < 10; i++) {
        me.p.z = -3 + (3 * i) / 10
        me.v.z = speed
        clash.step(0.05, 0)
        if (falls.length) break
      }
      assert.ok(lotti.x === 0 && lotti.z === 0 && !lotti.hit && !said.length)
      return { falls: falls.length, floored: floored.length, rocks: Math.max(0, ...rocks), v: me.v.z }
    }
  const fast = against(12),
    light = against(3.5)
  assert.deepEqual([fast.falls, fast.floored, fast.rocks], [1, 1, 0])
  assert.deepEqual([light.falls, light.floored, light.rocks], [0, 0, 1])
  assert.equal(against(12, { calm: () => true }).falls, 0, 'not beside a lift')
  const slow = against(0.3)
  assert.ok(!slow.falls && !slow.rocks && slow.v < 0.3, 'whoever stops there to talk only touches them')
})
test('when two knock over the same one, both see what the server passed on', () => {
  const a = game(),
    b = game(),
    p = {}
  let sec = 500
  while ((at(a.crowd[0], sec, p), p.speed < 3 || p.down || p.still)) sec++
  assert.ok(a.clash.fells(a.crowd[0], sec, 6, 0, 8))
  assert.ok(b.clash.fells(b.crowd[0], sec + 0.08, -6, 2, 8))
  a.clash.step(0.1, sec)
  const [e] = a.said
  assert.deepEqual([e[0], e[1], e[5]], ['down', 0, VERSION])
  b.clash.down([3, ...e])
  assert.deepEqual(b.crowd[0].hit, a.crowd[0].hit)
  b.clash.anew()
  assert.equal(b.crowd[0].hit, null)
})
test('racers lean on each other shoulder to shoulder without a wobble, and only a real crash knocks both over', () => {
  const race = (speed, x) => {
    const leant = [],
      knocks = [],
      nudges = [],
      o = { i: 4001, x, y: 0, z: 1, there: 1, p: { x, z: 1, vx: 0, vz: 10, yaw: 0, skid: 0, speed: 10, down: 0 }, leans: (...all) => leant.push(all), knock: (...all) => knocks.push(all) },
      { me, falls, clash } = game({ nearby: [o], racing: () => true, away: () => true, nudge: (much) => nudges.push(much) })
    me.v.z = speed
    for (let i = 0; i < 30 && !falls.length; i++) {
      me.p.z += speed / 60
      o.z += 10 / 60
      clash.step(1 / 60, 0)
    }
    return { leant: leant.length, knocks: knocks.length, falls: falls.length, nudges, shaken: o.shaken, v: me.v }
  }
  const soft = race(13, 0.3),
    hard = race(19, 0)
  assert.ok(soft.leant > 0 && !soft.falls && !soft.knocks && !soft.shaken)
  assert.ok(soft.nudges.every((n) => n === 0) && soft.v.x < 0 && soft.v.z > 9, 'they slide apart and keep their speed')
  assert.deepEqual([hard.falls, hard.knocks], [1, 1])
  assert.equal(race(13, 0.9).leant, 0, 'nobody is touched from a metre away')
})
