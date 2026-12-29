import assert from 'node:assert/strict'
import { test } from 'node:test'
import { input } from '../public/input.js'
import { again, finished, PRIMER, wanted } from '../public/lessons.js'
import { around, movesOn, pagesFor } from '../public/primer.js'
import { KEYS, PRIMER as PRIMER_TEXT } from '../public/text.js'

const shelf = (all = {}) => ({ getItem: (k) => all[k] ?? null, setItem: (k, v) => void (all[k] = v) })

test('every page has something on it, whatever they ride and play with', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const by of ['keys', 'touch', 'pad'])
      for (const p of pagesFor(kind, by).filter((p) => p.moves)) {
        const all = movesOn(p, kind, by)
        assert.ok(all.length, `${p.title}, ${kind}, ${by}`)
        assert.ok(all.every((l) => l.words && l.done))
      }
  assert.equal(movesOn({ moves: ['push', 'carve', 'stop'] }, 'ski', 'keys').length, 3, 'every name is that of a lesson')
})
test('the last page says what to press on whatever they have in their hands', () => {
  input.add('use', {})
  input.add('ball', {})
  input.add('photo', {})
  const keys = Object.fromEntries(around('keys', true).map(([icon, press]) => [icon, press]))
  assert.deepEqual(keys, { view: PRIMER_TEXT.mouse, lift: 'E', map: 'M', ball: 'F', camera: 'P', menu: KEYS.escape })
  assert.equal(around('keys', false)[0][1], PRIMER_TEXT.arrows)
  for (const by of ['touch', 'pad']) assert.ok(around(by, true).every((row) => row.every(Boolean)), by)
})
test('the pages are shown once, also to whoever finished the lessons long ago', () => {
  const store = shelf({ lessons: 'done' })
  assert.ok(wanted('', store, PRIMER))
  finished(store, PRIMER)
  assert.ok(!wanted('', store, PRIMER))
  assert.ok(wanted('?lessons', store, PRIMER))
  again(store)
  assert.ok(wanted('', store, PRIMER) && wanted('', store), 'and both come again for whoever asks')
})
