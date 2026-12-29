import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Book, categories, dayOf, ROWS } from '../public/book.js'
import '../courses.js'
import { clean } from '../names.js'
import { TITLE } from '../public/text.js'

const noon = Date.UTC(2027, 0, 10, 11)
test('a run is won by the shortest time, and everything else by the most', () => {
  const b = new Book()
  assert.deepEqual(b.offer('run:lauberhorn', 'a', 'Ada', 160, noon), { day: 1, all: 1, news: true })
  assert.deepEqual(b.offer('run:lauberhorn', 'b', 'Ben', 150, noon), { day: 1, all: 1, news: true })
  assert.equal(b.offer('run:lauberhorn', 'c', 'Cleo', 155, noon).all, 2)
  assert.equal(b.offer('jump', 'a', 'Ada', 20, noon).all, 1)
  assert.equal(b.offer('jump', 'b', 'Ben', 30, noon).all, 1)
  assert.deepEqual(
    b.board(noon, 'c').all['run:lauberhorn'].map((r) => [r[0], r[1], r[4]]),
    [
      ['Ben', 150, 0],
      ['Cleo', 155, 1],
      ['Ada', 160, 0],
    ],
  )
})
test('everybody has one row, which only gets better, and whoever was first stays in front', () => {
  const b = new Book()
  b.offer('jump', 'a', 'Ada', 30, noon)
  assert.deepEqual(b.offer('jump', 'a', 'Ada L', 25, noon), { day: 0, all: 0, news: false })
  assert.equal(b.offer('jump', 'b', 'Ben', 30, noon).all, 2)
  b.offer('jump', 'a', 'Ada L', 31, noon)
  assert.deepEqual(
    b.board(noon).all.jump.map((r) => r.slice(0, 2)),
    [
      ['Ada L', 31],
      ['Ben', 30],
    ],
  )
  for (let i = 0; i < 30; i++) b.offer('jump', `k${i}`, `P${i}`, i, noon)
  assert.equal(b.board(noon).all.jump.length, ROWS)
  assert.equal(b.offer('jump', 'z', 'Zoe', 3, noon).all, 0)
})
test('a day of records ends at midnight in Switzerland, in summer and in winter', () => {
  assert.equal(dayOf(Date.UTC(2027, 0, 10, 22, 59)), '2027-01-10')
  assert.equal(dayOf(Date.UTC(2027, 0, 10, 23, 1)), '2027-01-11')
  assert.equal(dayOf(Date.UTC(2027, 6, 10, 21, 59)), '2027-07-10')
  assert.equal(dayOf(Date.UTC(2027, 6, 10, 22, 1)), '2027-07-11')
  const b = new Book(),
    late = Date.UTC(2027, 0, 10, 22, 59)
  b.offer('speed', 'a', 'Ada', 30, late)
  assert.equal(b.board(late).day.speed.length, 1)
  assert.equal(b.board(late + 120e3).day.speed, undefined)
  assert.equal(b.board(late + 120e3).all.speed.length, 1)
  assert.deepEqual(b.offer('speed', 'b', 'Ben', 20, late + 120e3), { day: 1, all: 2, news: false }, 'the first of the day is no news')
  assert.ok(b.offer('speed', 'c', 'Cleo', 25, late + 121e3).news, 'but whoever is better than somebody is')
})
test('the keys never leave the book, and somebody can be forgotten', () => {
  const b = new Book()
  b.offer('jump', 'secret', 'Ada', 30, noon)
  b.offer('jump', 'other', 'Ben', 20, noon)
  assert.ok(!JSON.stringify(b.board(noon, 'secret')).includes('secret'))
  assert.equal(b.forget('secret'), 2)
  assert.equal(b.remove('ben'), 2)
  assert.deepEqual(b.board(noon), { day: {}, all: {} })
})
test('it is the same after it has been written down, rows go after two years, and a broken one is empty', () => {
  const b = new Book()
  b.offer('trick', 'a', 'Ada', 400, noon, 'Back flip')
  const c = new Book(JSON.parse(JSON.stringify(b.dump(noon))))
  assert.deepEqual(c.board(noon), b.board(noon))
  assert.equal(c.board(noon).all.trick[0][3], 'Back flip')
  assert.deepEqual(new Book(b.dump(noon + 3 * 365 * 864e5)).board(noon).all.trick, [])
  for (const bad of [null, 7, 'x', { v: 2, all: { jump: [] } }, { v: 1, all: 5 }]) assert.deepEqual(new Book(bad).board(noon).all, {})
})
test('every place has a list of what there are records of', () => {
  assert.ok(categories('wengen').some((o) => o.c === 'run:lauberhorn') && categories('home').some((o) => o.c === 'trap:vermilion'))
  assert.equal(categories('nowhere').length, 3)
})
test('names keep their letters, and lose what cannot be seen and what nobody wants to read', () => {
  for (const good of ['Ada', 'Zoë 2', 'Jean-Luc', "O'Neil", 'Søren', '李雷', 'Мария', 'Cassandra', 'Scunthorpe', 'Raphael']) assert.equal(clean(good), good)
  assert.equal(clean('  A\u202Ed\u200Ba\n '), 'Ada')
  assert.equal(clean('Ａｄａ'), 'Ada')
  assert.equal(clean('<b>Ada</b>'), 'bAdab')
  assert.equal(clean('x'.repeat(400)).length, 16)
  for (const bad of ['', '   ', null, {}, 7, '🎿', 'H1tler', 'f.u.c.k', 'fück', 'n4zis']) assert.equal(clean(bad), TITLE.noName, String(bad))
})
