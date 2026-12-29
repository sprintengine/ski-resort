import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spot } from '../public/earth.js'
import { labels, nextRow, pushes, read, rolled, stick, toward, way } from '../public/pads.js'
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
  assert.ok(read(made([0, 0, 0, 0], [0])).held.a)
  assert.ok(read(made([0, 0, 0, 0], [5])).held.rb && read(made([0, 0, 0, 0], [1])).held.b)
  const more = read(made([0, 0, 0, 0], [2, 3, 4, 10])).held
  assert.ok(more.x && more.y && more.lb && more.l3 && !more.a)
  const p = made([0, 0, 0, 0])
  p.buttons[7].value = 0.6
  assert.ok(read(p).held.rt)
  p.buttons[6].value = 0.3
  assert.ok(!read(p).held.lt)
})
test('a pad that the browser does not know has its stick and one button, and nothing that turns by itself', () => {
  const p = read(made([0, -1, -1, 1], [0, 3, 4, 6, 10, 12], 'x'))
  assert.ok(p.held.a && p.y < -0.9)
  assert.deepEqual(p.look, { x: 0, y: 0 })
  assert.ok(!p.held.lt && !p.held.up && !p.held.b)
  assert.ok(!p.held.y && !p.held.lb && !p.held.l3)
  assert.doesNotThrow(() => read({ axes: [], buttons: [], mapping: '' }))
})
test('a menu moves with the stick and with the cross', () => {
  assert.equal(way(read(made([0, 1, 0, 0]))), 1)
  assert.equal(way(read(made([-1, 0, 0, 0]))), -1)
  assert.equal(way(read(made([0, 0, 0, 0], [15]))), 1)
  assert.equal(way(read(made([0.3, 0, 0, 0]))), 0)
})
test('the words name the button that is on the pad', () => {
  assert.equal(labels('DualSense Wireless Controller (Vendor: 054c Product: 0ce6)').a, 'Cross')
  assert.equal(labels('Pro Controller (Vendor: 057e Product: 2009)').a, 'B')
  assert.equal(labels('Pro Controller Extended Gamepad').x, 'Y')
  assert.equal(labels('Backbone One').y, 'Y')
  assert.deepEqual(['DualSense', 'Pro Controller', 'Backbone One', ''].map((id) => labels(id).kind), ['playstation', 'nintendo', 'xbox', 'xbox'])
  assert.deepEqual([labels('DualSense').x, labels('DualSense').lb], ['Square', 'L1'])
  assert.equal(labels('Xbox Wireless Controller').a, 'A')
  assert.deepEqual([labels('Xbox Wireless Controller').x, labels('Xbox Wireless Controller').rt], ['X', 'RT'])
})
test('the triggers zoom, one in and one out', () => {
  const p = made([0, 0, 0, 0])
  p.buttons[7].value = 0.8
  assert.equal(read(p).zoom, 0.8)
  p.buttons[7].value = 0
  p.buttons[6].value = 0.5
  assert.equal(read(p).zoom, -0.5)
})
test('the stick goes to the nearest button that way', () => {
  const all = [
    [100, 100],
    [200, 110],
    [400, 100],
    [110, 300],
  ]
  assert.equal(toward(all[0], all, 1, 0), 1)
  assert.equal(toward(all[1], all, 1, 0), 2)
  assert.equal(toward(all[0], all, 0, 1), 3)
  assert.equal(toward(all[2], all, 1, 0), -1, 'and stays where it is at the edge')
  assert.equal(toward([650, 340], [[650, 340], [387, 297], [253, 340]], -1, 0), 2, 'along a row, past what lies over it')
})
test('the earth goes the way that the stick is pushed', () => {
  // Where the place that you look at now is once the globe has turned a little, to the right and up as you see it.
  const seen = (x, y) => {
    const { lon, lat } = rolled(x, y)
    return spot(-lon, -lat).slice(0, 2).map((v) => Math.sign(Math.round(v * 1e6)) || 0)
  }
  assert.deepEqual(seen(-1, 0), [-1, 0], 'left')
  assert.deepEqual(seen(1, 0), [1, 0], 'right')
  assert.deepEqual(seen(0, 1), [0, -1], 'down')
  assert.deepEqual(seen(0, -1), [0, 1], 'up')
  assert.deepEqual(seen(0, 0), [0, 0])
  assert.ok(rolled(0.5, 0).lon === -0.25 && rolled(1, 1).lat <= 1, 'a small push is a slow one')
})
test('up and down in the menu goes through every row, however wide the buttons are', () => {
  // The menu while you ski, as [left, top, width, height] in a window of 1280 by 720: names on the left, then two columns, then a row.
  const names = [138, 322, 170, 100, 300, 138].map((w, i) => [44, 116 + i * 47, w, 45]),
    tiles = [0, 1, 2, 3].flatMap((k) => [[48, 420 + k * 42, 240, 42], [298, 420 + k * 42, 240, 42]]),
    all = [...names, ...tiles, [48, 603, 128, 40], [184, 603, 102, 40], [294, 603, 84, 40]],
    go = (i, dx, dy) => nextRow(all[i], all, dx, dy),
    trip = (i, dy) => {
      const seen = [i]
      while ((i = go(i, 0, dy)) >= 0) seen.push(i)
      return seen
    }
  assert.deepEqual(trip(0, 1), [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14])
  assert.deepEqual(trip(14, -1), [14, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0])
  assert.equal(go(7, 0, -1), 5, 'from the right column to the name right above it, though that is a short one')
  assert.deepEqual([go(6, 1, 0), go(7, -1, 0), go(7, 1, 0)], [7, 6, -1])
  assert.equal(go(3, 1, 0), -1, 'to the side never goes to another row')
})
test('one push of the stick is one step, also when the thumb is not still', () => {
  const steps = (all) => {
    const push = pushes()
    let was = 0,
      n = 0
    for (const [x, y] of all) {
      const to = way({ ...push(x, y), held: {} })
      if (to && to !== was) n++
      was = to
    }
    return n
  }
  assert.equal(steps([0, 0.4, 0.62, 0.58, 0.63, 1, 0.61, 0.55, 0.64, 0.5, 0].map((y) => [0, y])), 1)
  assert.equal(steps([0, 1, 0.1, 1, 0].map((y) => [0, y])), 2, 'and two are two')
  assert.equal(steps([[0, 0.8], [-0.7, 0.68], [-0.66, 0.7], [0, 0.8]]), 1, 'a push that is not quite straight does not turn round')
  assert.equal(steps([[0, 1], [0, -1]]), 2, 'but the other way counts at once')
})
