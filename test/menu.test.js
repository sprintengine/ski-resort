import assert from 'node:assert/strict'
import { test } from 'node:test'
import { onRail, stepped } from '../public/menu.js'
import { read, repeater, sideways, updown } from '../public/pads.js'

const at = (x, y, down = []) =>
  read({
    axes: [x, y, 0, 0],
    mapping: 'standard',
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: 0 })),
  })
test('a control moves by its step and stops at both ends', () => {
  const range = { type: 'range', min: 25, max: 200, step: 5 }
  assert.equal(stepped(range, 100, 1), 105)
  assert.equal(stepped(range, 200, 1), 200)
  assert.equal(stepped(range, 27, -1), 25)
  const choice = {
    type: 'choice',
    options: [
      [30, '30'],
      [60, '60'],
      [0, 'All'],
    ],
  }
  assert.deepEqual([stepped(choice, 30, 1), stepped(choice, 30, -1), stepped(choice, 0, 1)], [60, 30, 0])
  assert.equal(stepped({ ...choice, options: () => choice.options }, 60, 1), 0)
  assert.equal(stepped(choice, 'gone', 1), 30)
  assert.deepEqual([stepped({ type: 'switch' }, false, 1), stepped({ type: 'switch' }, true, -1)], [true, false])
})
test('the stick and the cross tell up and down from left and right', () => {
  assert.deepEqual([updown(at(0, -1)), sideways(at(0, -1))], [-1, 0])
  assert.deepEqual([updown(at(1, 0.4)), sideways(at(1, 0.4))], [0, 1])
  assert.deepEqual([updown(at(0, 0, [13])), sideways(at(0, 0, [14]))], [1, -1])
  assert.deepEqual([updown(at(0.7, 0.7)), sideways(at(0.7, 0.7))], [1, 0], 'and never both')
})
test('what is held counts once, and after a moment again and again', () => {
  const nudge = repeater(400, 90)
  let n = 0
  for (let t = 0; t < 1000; t += 10) n += nudge(1, t)
  assert.equal(n, 1 + 7)
  assert.equal(nudge(0, 1000), 0)
  assert.equal(nudge(-1, 1010), -1)
})
test('a few short words stand side by side, and anything longer or more has arrows', () => {
  const all = (...texts) => texts.map((t, i) => [i, t])
  assert.ok(onRail(all('Left on my screen', 'The skier’s left')))
  assert.ok(onRail(all('Close', 'Far', 'Drone')))
  assert.ok(!onRail(all('Everyone', 'Only computer skiers', 'No one')))
  assert.ok(!onRail(all('30', '60', '120', '144')))
})
