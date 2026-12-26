import assert from 'node:assert/strict'
import { test } from 'node:test'
import { labels, read, stick, way } from '../public/pads.js'
import { steer } from '../public/touch.js'

const made = (axes, down = [], mapping = 'standard') => ({
  axes,
  mapping,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })),
})
test('a stick that has drifted a little asks for nothing, and a full push is still a full push', () => {
  assert.deepEqual(stick(0.1, -0.1), { x: 0, y: 0 })
  assert.deepEqual(stick(), { x: 0, y: 0 })
  assert.ok(Math.abs(stick(-1, 0).x + 1) < 1e-9)
  assert.ok(stick(0.2, 0).x < 0.06, 'and it begins from nothing')
})
test('the stick steers as a thumb does', () => {
  const at = (x, y) => {
    const p = read(made([x, y, 0, 0]))
    return steer(p.x, p.y)
  }
  assert.equal(at(-1, 0).turn, 1)
  assert.ok(at(-0.5, 0).turn > 0.2 && at(-0.5, 0).turn < 0.5, 'half way is a carve')
  assert.ok(at(0, -1).forward && at(0, 1).back)
})
test('the buttons are found, and a trigger counts once it is half way down', () => {
  assert.ok(read(made([0, 0, 0, 0], [0])).held.act)
  assert.ok(read(made([0, 0, 0, 0], [2])).held.use && !read(made([0, 0, 0, 0], [2])).held.act, 'the left button is only for what is offered')
  assert.ok(read(made([0, 0, 0, 0], [5])).held.shape && read(made([0, 0, 0, 0], [1])).held.flick)
  const more = read(made([0, 0, 0, 0], [3, 4, 10])).held
  assert.ok(more.view && more.photo && more.sprint)
  const p = made([0, 0, 0, 0])
  p.buttons[7].value = 0.6
  assert.ok(read(p).held.go)
  p.buttons[6].value = 0.3
  assert.ok(!read(p).held.brake)
})
test('a pad that the browser does not know has its stick and one button, and nothing that turns by itself', () => {
  const p = read(made([0, -1, -1, 1], [0, 3, 4, 6, 10, 12], 'x'))
  assert.ok(p.held.act && p.y < -0.9)
  assert.deepEqual(p.look, { x: 0, y: 0 })
  assert.ok(!p.held.brake && !p.held.up && !p.held.flick)
  assert.ok(!p.held.view && !p.held.photo && !p.held.sprint)
  assert.doesNotThrow(() => read({ axes: [], buttons: [], mapping: '' }))
})
test('a menu moves with the stick and with the cross', () => {
  assert.equal(way(read(made([0, 1, 0, 0]))), 1)
  assert.equal(way(read(made([-1, 0, 0, 0]))), -1)
  assert.equal(way(read(made([0, 0, 0, 0], [15]))), 1)
  assert.equal(way(read(made([0.3, 0, 0, 0]))), 0)
})
test('the words name the button that is on the pad', () => {
  assert.equal(labels('DualSense Wireless Controller (Vendor: 054c Product: 0ce6)').act, 'Cross')
  assert.equal(labels('Pro Controller (Vendor: 057e Product: 2009)').act, 'B')
  assert.equal(labels('Xbox Wireless Controller').act, 'A')
  assert.equal(labels('Xbox Wireless Controller').use, 'X')
})
