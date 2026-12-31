import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import WebSocket from 'ws'
import { Book } from '../public/book.js'
import '../courses.js'
import { COURSES, VERSION } from '../public/courses.js'
import { AIR, OPEN, OPENBALL } from '../public/flags.js'
import { ABLE, broom, Group } from '../group.js'
import { start } from '../server.js'

// A group with a clock of its own. Each player has `got`, which is everything that they were sent.
function mountain(area = 'home') {
  const book = new Book(),
    waiting = [],
    g = new Group(1e12, { area, book, later: (p) => waiting.push(p) })
  let now = 1e12 + 1e6
  const come = (name, who = `${name.padEnd(4, '-')}-secret-0123456789`) => {
    const got = [],
      id = g.add((s) => got.push(JSON.parse(s)))
    const o = {
      id,
      got,
      say: (m) => g.hear(id, JSON.stringify(m), now),
      at: (x, z, flags = 0) => o.say({ s: [x, 0, z, 0, 0, 0, 0, 0, 0, flags] }),
      last: (k) => got.filter((m) => k in m).at(-1)?.[k],
      count: (k) => got.filter((m) => k in m).length,
    }
    o.say({ hi: { name, outfit: 1, who } })
    return o
  }
  return { g, book, come, wait: (s) => (now += s * 1000), done: () => Promise.all(waiting.splice(0)), clock: () => now / 1000 - 1e9 }
}
test('the first answer says what this server can do, and nobody hears the secret of anybody', () => {
  const { come } = mountain(),
    a = come('Ada'),
    b = come('Ben')
  assert.equal(a.got[0].v, ABLE)
  assert.equal(b.got[0].all[0].name, 'Ada')
  assert.ok(!JSON.stringify([a.got, b.got]).includes('secret'))
})
test('somebody who runs into you is believed when they are close and you can be knocked over', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben'),
    c = m.come('Cleo')
  a.at(0, 0)
  b.at(3, 0, OPEN)
  c.at(500, 0, OPEN)
  a.say({ e: ['hit', c.id, 1, 2, 9] })
  a.say({ e: ['hit', a.id, 1, 2, 9] })
  a.say({ e: ['hit', b.id, 1, 200, 9] })
  a.say({ e: ['hit', b.id, 1, 2, 3] })
  a.say({ e: ['hit', b.id, 1, 2, '9'] })
  assert.equal(b.count('e'), 0)
  m.wait(1)
  a.at(0, 0)
  b.at(3, 0, OPEN)
  a.say({ e: ['hit', b.id, 1, 2, 9] })
  assert.deepEqual(b.last('e'), [a.id, 'hit', b.id, 1, 2, 9])
  assert.deepEqual(c.last('e'), [a.id, 'hit', b.id, 1, 2, 9])
  assert.equal(a.count('e'), 0)
  const again = (s, flags = OPEN) => {
    m.wait(s)
    a.at(0, 0)
    b.at(3, 0, flags)
    c.at(3, 1)
    a.say({ e: ['hit', b.id, 1, 2, 9] })
    return b.count('e')
  }
  assert.equal(again(20), 1, 'not twice by the same person')
  c.say({ e: ['hit', b.id, 1, 2, 9] })
  assert.equal(b.count('e'), 2, 'but by another one')
  assert.equal(again(11, 0), 2, 'and never when they cannot be')
  assert.equal(again(1), 3)
})
test('a snowball has to be thrown before it hits, and hits once', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben'),
    both = () => {
      a.at(0, 0)
      b.at(20, 0, OPENBALL)
    },
    toss = (...v) => a.say({ e: ['throw', 1, b.id, 0, 1, 0, ...v] })
  both()
  a.say({ e: ['ball', b.id, 1, 1] })
  assert.equal(b.count('e'), 0)
  toss(90, 0, 0)
  toss(30, 0)
  assert.equal(b.count('e'), 0)
  toss(30, 1, 0)
  assert.equal(b.count('e'), 1)
  a.say({ e: ['ball', b.id, 1, 1] })
  assert.equal(b.count('e'), 1, 'it takes a moment to get there')
  m.wait(0.6)
  both()
  a.say({ e: ['ball', b.id, 1, 1] })
  a.say({ e: ['ball', b.id, 1, 1] })
  assert.deepEqual(b.last('e'), [a.id, 'ball', b.id, 1, 1])
  assert.equal(b.count('e'), 2)
  toss(30, 1, 0)
  assert.equal(b.count('e'), 2, 'one throw at a time')
})
test('another skier is knocked over once, for everybody', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben')
  a.at(0, 0)
  b.at(0, 9)
  const down = (o, bot, at = m.clock()) => o.say({ e: ['down', bot, at, 1, 1, 3] })
  down(a, 7)
  down(b, 7)
  down(a, 8)
  down(b, 5000)
  down(b, 9, m.clock() - 9)
  down(b, 1.5)
  assert.deepEqual([a.count('e'), b.count('e')], [0, 1])
  m.wait(1.1)
  a.at(0, 0)
  down(a, 8)
  assert.equal(b.count('e'), 2)
})
test('a race from the top to the bottom is told to everybody, as long as it can be true', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben')
  const race = (number, start, state, value) => {
    const n = b.count('e')
    m.wait(1)
    a.at(0, 0)
    a.say({ e: ['race', number, start, state, value] })
    return b.count('e') - n
  }
  const now = Math.floor(m.clock())
  assert.equal(race(now, now + 45, 0, 3), 1)
  assert.deepEqual(b.last('e'), [a.id, 'race', now, now + 45, 0, 3])
  assert.equal(race(now, now + 45, 2, 251300), 1)
  assert.equal(race(now, now + 45, 3, 0), 1)
  for (const no of [[now, now + 500, 0, 0], [now, now - 60, 0, 0], [now + 9000, now + 9001, 0, 0], [now, now, 1, 0], [now, now, 0, -1], [now, now, 2, 9e9], [now + 0.5, now, 0, 0], [now, 'soon', 0, 0]])
    assert.equal(race(...no), 0, no.join())
})
test('where the racers are is told to everybody, but not too often', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben'),
    pack = (sec, ...all) => {
      const n = b.count('e')
      m.wait(sec)
      a.at(0, 0)
      a.say({ e: ['pack', ...all] })
      return b.count('e') - n
    }
  assert.equal(pack(1, 12, 30.5, 'AAb-_9'), 1)
  assert.deepEqual(b.last('e'), [a.id, 'pack', 12, 30.5, 'AAb-_9'])
  assert.equal(pack(0.2, 12, 30.7, 'AAb-_9'), 0)
  for (const no of [[12, 'soon', 'AAA'], [12, 30, ''], [12, 30, 'A'.repeat(241)], [12, 30, '<b>'], [12, 30, 7], [-1, 30, 'AAA']]) assert.equal(pack(1, ...no), 0, no.join())
})
test('nonsense goes nowhere, and does no harm', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben')
  const all = [
    ['hit'],
    ['hit', b.id, null, 0, 9],
    ['hit', b.id, '1', 0, 9],
    ['hit', {}, 0, 0, 9],
    ['hit', b.id, 0, 0, 9, 'more'],
    ['toString', 1],
    ['__proto__', 1],
    [['hit'], b.id, 0, 0, 9],
    ['throw', 1, b.id, 0, 0, 0, null, 0, 0],
    ['throw', 9, b.id, 0, 0, 0, 0, 0, 0],
    ['ball', b.id, {}, []],
    ['down', -1, 0, 0, 0, 0],
    Array(400).fill(1),
    {},
    'hit',
    7,
    true,
  ]
  for (const e of all) {
    m.wait(1)
    a.at(0, 0)
    b.at(1, 0, OPEN | OPENBALL)
    a.say({ e })
  }
  for (const rec of [{}, 7, { c: {} }, { c: 'run:none', v: 1 }, { c: '__proto__', v: 1 }, { c: 'jump', v: 'x' }]) {
    m.wait(1)
    a.say({ rec })
  }
  a.at(0, 0)
  assert.equal(b.count('e'), 0)
  assert.equal(b.count('rec'), 0)
  assert.ok(b.count('move') > 15, 'and the reports go on')
})
test('six of these a second are enough for anybody', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben')
  a.at(0, 0)
  for (let i = 0; i < 7; i++) a.say({ e: ['nothing'] })
  a.say({ e: ['down', 7, m.clock(), 1, 1, 3] })
  assert.equal(b.count('e'), 0)
  m.wait(1)
  a.at(0, 0)
  a.say({ e: ['down', 7, m.clock(), 1, 1, 3] })
  assert.equal(b.count('e'), 1)
})
test('a number that is used again has no past', () => {
  const m = mountain(),
    a = m.come('Ada'),
    b = m.come('Ben')
  a.at(0, 0)
  b.at(3, 0, OPENBALL | OPEN)
  a.say({ e: ['throw', 1, b.id, 0, 1, 0, 9, 0, 0] })
  a.say({ e: ['hit', b.id, 1, 2, 9] })
  m.g.drop(b.id)
  const c = m.come('Cleo')
  assert.equal(c.id, b.id)
  m.wait(0.5)
  a.at(0, 0)
  c.at(3, 0, OPENBALL | OPEN)
  a.say({ e: ['ball', c.id, 1, 1] })
  assert.equal(c.count('e'), 0)
  a.say({ e: ['hit', c.id, 1, 2, 9] })
  assert.equal(c.count('e'), 1)
})
// Skis a course at 20 metres a second, and answers with the time.
function race(m, o, c) {
  const pts = c.gates.map((g) => [g[0], g[1]]),
    way = c.gates[0][2]
  pts.unshift([pts[0][0] - Math.sin(way) * 15, pts[0][1] - Math.cos(way) * 15])
  const out = c.gates.at(-1)
  pts.push([out[0] + Math.sin(out[2]) * 9, out[1] + Math.cos(out[2]) * 9])
  let whole = 0
  for (let i = 1; i < pts.length; i++) {
    const [[x, z], [X, Z]] = [pts[i - 1], pts[i]],
      l = Math.hypot(X - x, Z - z)
    if (i > 1 && i < pts.length - 1) whole += l
    for (let d = 0; d < l; d += 1.4) {
      m.wait(0.07)
      o.at(x + ((X - x) * d) / l, z + ((Z - z) * d) / l)
    }
  }
  return whole / 20
}
test('a run that was seen goes into the book, and everybody hears of a new number one', async () => {
  const m = mountain('wengen'),
    a = m.come('Ada'),
    b = m.come('Ben'),
    c = COURSES.wengen.find((c) => c.id === 'slalom')
  const claim = async (o, v) => {
    o.say({ rec: { c: 'run:slalom', v, ver: VERSION } })
    await m.done()
    return o.last('rec')
  }
  assert.equal((await claim(a, 25)).no, 'unseen')
  const t = race(m, a, c)
  assert.deepEqual(await claim(a, t), { c: 'run:slalom', name: 'Ada', v: Math.round(t * 1000) / 1000, day: 1, all: 1, mine: 1 })
  assert.equal(b.last('rec').name, 'Ada')
  assert.ok(!b.last('rec').mine)
  race(m, b, c)
  assert.equal((await claim(b, t + 0.5)).all, 2)
  assert.equal(a.count('rec'), 2, 'and nobody hears of a second place')
  b.say({ board: 1 })
  b.say({ board: 1 })
  await m.done()
  assert.equal(b.count('board'), 1)
  assert.deepEqual(
    b.last('board').all['run:slalom'].map((r) => [r[0], r[4]]),
    [
      ['Ada', 0],
      ['Ben', 1],
    ],
  )
  b.say({ forget: 1 })
  await m.done()
  assert.equal(b.last('forget'), 1)
  assert.equal(m.book.board(1e12 + 2e6).all['run:slalom'].length, 1)
})
test('an older game that has no secret can do everything but be written down', async () => {
  const m = mountain(),
    a = m.come('Ada', 5)
  for (let i = 0; i < 40; i++) {
    m.wait(0.07)
    a.at(i, 0, i > 5 && i < 30 ? AIR : 0)
  }
  a.say({ rec: { c: 'jump', v: 24 } })
  await m.done()
  assert.equal(a.last('rec').no, 'who')
})
test('somebody who said hello without the secret can still be written down, and taken out again', async () => {
  const m = mountain(),
    who = 'a-secret-of-her-own',
    jump = async (o, v, more = {}) => {
      for (let i = 0; i < 40; i++) {
        m.wait(0.07)
        o.at(i, 0, i > 5 && i < 30 ? AIR : 0)
      }
      o.say({ rec: { c: 'jump', v }, ...more })
      await m.done()
    }
  const a = m.come('Ada', 5)
  await jump(a, 24, { who })
  assert.equal(a.last('rec').all, 1)
  a.say({ rec: { c: 'jump', v: 24.1 }, who })
  await m.done()
  assert.equal(a.count('rec'), 1, 'one of a kind in a second')
  m.g.drop(a.id)
  const b = m.come('Ada', 5)
  m.wait(1)
  b.say({ forget: 1 })
  await m.done()
  assert.equal(b.count('forget'), 0)
  b.say({ forget: 1, who })
  await m.done()
  assert.equal(b.count('forget'), 1)
  assert.deepEqual(m.book.board(1e12 + 2e6).all, {})
})
test('the broom needs its secret', () => {
  assert.equal(broom('/play?area=home&name=Ada', 'Bearer x', 'x'), 'Ada')
  assert.equal(broom('/play?name=Ada', 'Bearer y', 'x'), '')
  assert.equal(broom('/play?name=Ada', 'Bearer undefined', undefined), '')
  assert.equal(broom('/play?name=Ada', undefined, ''), '')
})

/* ---------- the server on your own computer ---------- */
async function jumpOf(port, name) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/play?area=home`),
    got = []
  ws.on('message', (d) => got.push(JSON.parse(d)))
  await new Promise((r) => ws.on('open', r))
  const send = (m) => ws.send(JSON.stringify(m)),
    until = async (k) => {
      for (let i = 0; i < 200 && !got.some((m) => k in m); i++) await new Promise((r) => setTimeout(r, 10))
      return got.find((m) => k in m)?.[k]
    }
  send({ hi: { name, outfit: 1, who: `${name}-0123456789abcdef` } })
  await until('all')
  for (let i = 0; i < 12; i++) {
    send({ s: [i * 2, 0, 0, 0, 0, 0, 0, 0, 0, i > 2 && i < 9 ? AIR : 0] })
    await new Promise((r) => setTimeout(r, 40))
  }
  send({ rec: { c: 'jump', v: 12 } })
  return { rec: await until('rec'), ask: () => (send({ board: 1 }), until('board')), close: () => ws.close() }
}
test('the records are still there when the server starts again, and a broken file is put aside', async () => {
  const dir = await fs.mkdtemp(join(tmpdir(), 'book-')),
    book = join(dir, 'records.json')
  try {
    let s = await start({ port: 0, book, admin: 'x' })
    const a = await jumpOf(s.port, 'Ada')
    assert.equal(a.rec.all, 1, JSON.stringify(a.rec))
    a.close()
    await s.close()
    s = await start({ port: 0, book, admin: 'x' })
    const b = await jumpOf(s.port, 'Ben')
    assert.equal(b.rec.all, 2)
    assert.deepEqual(
      (await b.ask()).all.jump.map((r) => r[0]),
      ['Ada', 'Ben'],
    )
    b.close()
    const sweep = (key) =>
      fetch(`http://127.0.0.1:${s.port}/play?area=home&name=ada`, { method: 'DELETE', headers: { authorization: `Bearer ${key}` } })
    assert.equal((await sweep('y')).status, 404)
    assert.equal(await (await sweep('x')).text(), '2 taken out')
    await s.close()
    assert.ok(!(await fs.readFile(book, 'utf8')).includes('Ada'))
    await fs.writeFile(book, '{"home": ')
    s = await start({ port: 0, book })
    await s.close()
    assert.equal(await fs.readFile(`${book}.bad`, 'utf8'), '{"home": ')
  } finally {
    await fs.rm(dir, { recursive: true })
  }
})
