import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

// What a browser has, for the parts that keep something.
const kept = new Map()
let room = Infinity
globalThis.localStorage = {
  getItem: (k) => kept.get(k) ?? null,
  setItem: (k, v) => {
    if (v.length > room) throw new Error('full')
    kept.set(k, String(v))
  },
}
const { open, secret } = await import('../public/records.js'),
  { settings } = await import('../public/settings.js'),
  { load, save } = await import('../public/progress.js'),
  { make } = await import('../public/use.js'),
  { fastest } = await import('../public/feats.js'),
  { value } = await import('../public/ledger.js'),
  { nth } = await import('../public/race.js'),
  ghosts = await import('../public/ghost.js')
beforeEach(() => {
  kept.clear()
  room = Infinity
  settings.reset()
})
const later = () => new Promise((r) => setTimeout(r, 650))
test('alone, the best is kept on this computer from one visit to the next', () => {
  const a = open('home')
  assert.deepEqual(a.done('run:vermilion', 95, { more: { splits: [30, 60] } }), { best: true, today: true, was: undefined })
  assert.deepEqual(a.done('run:vermilion', 99), { best: false, today: false, was: 95 })
  assert.equal(a.done('run:vermilion', 90, { more: { splits: [28, 57] } }).was, 95)
  a.done('jump', 31)
  const b = open('home')
  assert.equal(b.best('run:vermilion').v, 90)
  assert.deepEqual(b.best('run:vermilion').m.splits, [28, 57])
  assert.equal(b.today('jump'), 31)
  assert.deepEqual([b.board().shared, b.board().all.jump[0].slice(0, 2)], [false, ['You', 31]])
  assert.equal(open('wengen').best('jump'), undefined, 'every mountain has its own')
  b.forget()
  assert.equal(open('home').best('jump'), undefined)
})
test('a page that may not keep anything still knows the best of this visit', () => {
  room = 0
  const a = open('home')
  a.done('speed', 20)
  assert.equal(a.best('speed').v, 20)
})
test('an older server is never told of a record, and a newer one of the best of the day', async () => {
  const told = [],
    line = { can: 1, tell: (m) => told.push(m) },
    a = open('home', { line: () => line })
  a.done('jump', 20)
  await later()
  assert.equal(told.length, 0)
  assert.ok(!a.shared() && !a.board().shared)
  line.can = 2
  a.done('jump', 19)
  a.done('jump', 18)
  a.done('trick', 300, { more: 'Back flip', made: { flips: 1 } })
  await later()
  assert.deepEqual(
    told.map((m) => [m.rec.c, m.rec.v]),
    [
      ['jump', 19],
      ['trick', 300],
    ],
  )
  assert.deepEqual(told[1].rec.more, { flips: 1 })
  settings.set('game.board', false)
  a.done('jump', 40)
  await later()
  assert.equal(told.length, 2, 'and nothing at all when the player does not want it')
})
test('the shared board takes the place of your own while there is one', () => {
  const told = [],
    a = open('home', { line: () => ({ can: 2, tell: (m) => told.push(m) }) })
  a.done('jump', 20)
  let came = 0
  a.ask(() => came++)
  assert.deepEqual(told, [{ board: 1 }])
  a.on.board({ day: {}, all: { jump: [['Ada', 40, 1, '', 0], ['Ben', 20, 1, '', 1]] } })
  assert.equal(came, 1)
  assert.equal(a.board().all.jump[0][0], 'Ada')
  assert.ok(a.forget())
  assert.equal(a.board().all.jump.length, 1)
  a.lost()
  assert.ok(!a.board().shared)
})
test('the secret is made up once', () => {
  assert.match(secret(), /^[0-9a-f]{32}$/)
  assert.equal(secret(), secret())
})
test('a drawer keeps what is in it, and one from a newer game is not written over', () => {
  assert.deepEqual(load('x'), {})
  assert.ok(save('x', { a: 1 }))
  assert.deepEqual(load('x'), { a: 1, v: 1 })
  kept.set('progress.x', '{"v":2,"a":5}')
  assert.equal(save('x', { a: 1 }), false)
  assert.equal(load('x').a, 5)
  for (const bad of ['', '[1]', '7', '{"a"', 'null']) {
    kept.set('progress.x', bad)
    assert.deepEqual(load('x'), {})
  }
  room = 0
  assert.equal(save('x', { a: 1 }), false)
})
test('E goes to the nearest thing that can be used, and to one that is more important before that', () => {
  const use = make(),
    did = []
  let open = true
  use.offer('far', { x: 0, z: 6, act: () => did.push('far') })
  use.offer('near', { x: 0, z: 2, act: () => did.push('near'), when: () => open })
  assert.equal(use.near({ x: 0, z: 0 }).id, 'near')
  open = false
  assert.equal(use.near({ x: 0, z: 0 }).id, 'far')
  assert.equal(use.near({ x: 0, z: 0 }, 9), null, 'nobody reads a sign as they fly past')
  assert.equal(use.near({ x: 50, z: 0 }), null)
  use.offer('any', { r: Infinity, fast: Infinity, rank: 5, act: () => did.push('any') })
  assert.ok(use.press({ x: 50, z: 0 }, 30))
  use.drop('any')
  assert.ok(!use.press({ x: 50, z: 0 }, 30))
  use.press({ x: 0, z: 0 }, 0)
  assert.deepEqual(did, ['any', 'far'])
})
test('a ghost does the same run again', () => {
  const start = [-1538.5, -1553.4],
    tape = ghosts.recorder(start),
    at = (t) => ({ x: start[0] + 20 * t, y: 900 - 4 * t, z: start[1] + 30 * Math.sin(t / 3) }),
    yaw = (t) => Math.atan2(20, 10 * Math.cos(t / 3))
  for (let t = 0; t < 200; t += 1 / 120) tape.add(t, at(t), yaw(t))
  const data = tape.done()
  assert.ok(ghosts.keep('wengen/x', 1, 200, data))
  assert.ok(kept.get('ghosts').length < 12e3, `${kept.get('ghosts').length}`)
  const back = ghosts.find('wengen/x', 1, 200),
    shade = ghosts.player(start, back)
  for (let t = 0.03; t < 199; t += 1.37) {
    const s = shade(t),
      a = at(t)
    assert.ok(Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z) < 0.4, `${t}`)
    assert.ok(Math.abs(s.yaw - yaw(t)) < 0.03 && Math.abs(s.lean) <= 1)
  }
  assert.equal(shade(260), null)
  assert.equal(ghosts.find('wengen/x', 2, 200), null, 'not on another layout')
  assert.equal(ghosts.find('wengen/x', 1, 180), null, 'nor for another time')
})
test('when there is no more room, the oldest ghost goes', () => {
  const data = Int16Array.from({ length: 400 }, (_, i) => i)
  ghosts.keep('a', 1, 1, data)
  ghosts.keep('b', 1, 1, data)
  room = kept.get('ghosts').length + 10
  assert.ok(ghosts.keep('c', 1, 1, data))
  assert.equal(ghosts.find('a', 1, 1), null)
  assert.ok(ghosts.find('b', 1, 1) && ghosts.find('c', 1, 1))
  room = 5
  assert.equal(ghosts.keep('d', 1, 1, data), false)
})
test('a top speed has to be held for a second, and is told once it is over', () => {
  const f = fastest(10),
    go = (v, s, off = false) => {
      let got = 0
      for (let t = 0; t < s; t += 1 / 120) got = f(1 / 120, v, off) || got
      return got
    }
  assert.equal(go(8, 3), 0)
  assert.equal(go(30, 0.5) + go(8, 2), 0, 'only half a second')
  assert.equal(go(20, 2), 0)
  assert.equal(go(12, 0.5), 20)
  assert.equal(go(19, 3) + go(5, 1), 0)
  assert.ok(go(25, 12) === 25, 'and it does not wait for ever')
})
test('values are written as people say them', () => {
  assert.equal(value('run:x', 151.239), '2:31.23')
  assert.equal(value('jump', 31.26), '31.3 m')
  assert.equal(value('trap:x', 30), '108.0 km/h')
  assert.equal(value('trick', 1240), '1,240 points')
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21].map(nth).join(' '), '1st 2nd 3rd 4th 11th 12th 13th 21st')
})
