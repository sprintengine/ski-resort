// The photos in the sketchbook, and what is kept of its pages.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { album, FREE, memory, MOST, tooMany } from '../public/album.js'

const shelf = new Map()
globalThis.localStorage = { getItem: (k) => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }
const { newJournal } = await import('../public/journal.js')
const photo = (id, at) => ({ id, area: id.split('/')[0], at, blob: 1 })

test('only the newest of the others stay, and what is on a page never goes', () => {
  const all = [photo('wengen/eiger', 1), ...Array.from({ length: MOST + 3 }, (_, i) => photo(`wengen/${FREE}${i}`, 10 + i))]
  assert.deepEqual(tooMany(all).sort(), ['wengen/free/0', 'wengen/free/1', 'wengen/free/2'])
})
test('without a database the photos are there until the page is closed', async () => {
  const a = album(undefined)
  assert.equal(await a.keep(photo('wengen/eiger', 1)), true)
  await a.keep(photo('home/deer', 2))
  assert.deepEqual((await a.all('wengen')).map((p) => p.id), ['wengen/eiger'])
  await a.drop('wengen/eiger')
  assert.deepEqual(await a.all('wengen'), [])
})
test('the pictures that nobody has a page for are newest first, and the oldest go', async () => {
  const a = album(undefined)
  for (let i = 0; i < MOST + 2; i++) await a.keep(photo(`home/${FREE}${i}`, i))
  const all = await a.all('home')
  assert.equal(all.length, MOST)
  assert.equal(all[0].at, MOST + 1)
  assert.equal(typeof memory().put, 'function')
})
test('a page that is filled stays filled, also when its photo is lost, and a broken save starts a new book', () => {
  const book = () => newJournal({ area: 'home', world: { height: () => 0, runs: [] }, about: () => [], yaw: 0, photos: album(undefined) })
  shelf.set('progress.journal', JSON.stringify({ v: 1, done: { 'home/deer': 5, 'wengen/eiger': 6 }, more: 1 }))
  const j = book()
  assert.ok(j.filled('deer') && !j.filled('stag') && !j.filled('eiger'))
  assert.equal(j.count.n, 1)
  assert.equal(j.pictureOf([], 'deer'), undefined)
  assert.equal(j.pictureOf([{ id: 'home/stag', fits: ['stag', 'deer'] }], 'deer').id, 'home/stag')
  shelf.set('progress.journal', '{broken')
  assert.equal(book().count.n, 0)
})
test('a photo can take the place of the one on a page', async () => {
  const photos = album(undefined),
    j = newJournal({ area: 'home', world: { height: () => 0, runs: [] }, about: () => [], yaw: 0, photos }),
    free = { ...photo('home/free/9', 9), fits: ['deer'] }
  await photos.keep(photo('home/deer', 1))
  await photos.keep(free)
  assert.equal(await j.place(free, 'deer'), true)
  assert.deepEqual((await photos.all('home')).map((p) => [p.id, p.at]), [['home/deer', 9]])
})
test('a database that throws, never answers or is closed in between does not take the book with it', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const photo = { id: 'home/deer', area: 'home', at: 1 }
  for (const open of [() => { throw new Error('SecurityError') }, () => ({})]) {
    const book = album({ open }),
      kept = book.keep(photo)
    await new Promise(setImmediate)
    t.mock.timers.tick(5000)
    assert.equal(await kept, true)
    assert.deepEqual((await book.all('home')).map((p) => p.id), ['home/deer'])
  }
  // Closed: every transaction throws at once, and the next time it is opened again.
  let opened = 0,
    db
  const dead = album({
    open() {
      opened++
      db = { transaction() { throw new Error('InvalidStateError') } }
      const asked = { result: db }
      setImmediate(() => asked.onsuccess())
      return asked
    },
  })
  assert.equal(await dead.keep(photo), false)
  assert.deepEqual(await dead.all('home'), [])
  await dead.drop('home/deer')
  assert.equal(opened, 1)
  db.onclose()
  await dead.all('home')
  assert.equal(opened, 2)
})
