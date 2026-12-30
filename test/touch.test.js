import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newSkier, step, TURNS } from '../public/ski.js'
import { sided, lean, stays, steer, thumbTo } from '../public/touch.js'

const nothing = { turn: 0, forward: false, back: false }
test('a thumb that rests on the middle of the stick asks for nothing', () => assert.deepEqual(steer(0.1, -0.1), nothing))
test('the stick does what the keys do', () => {
  assert.deepEqual(steer(0, -1), { turn: 0, forward: true, back: false })
  assert.deepEqual(steer(-1, 0), { turn: 1, forward: false, back: false }, 'all the way to the left is a skid to the left')
  assert.deepEqual(steer(1, 0), { turn: -1, forward: false, back: false })
  const carve = steer(-0.4, 0).turn
  assert.ok(carve > 0.2 && carve < 0.5, 'a little to the side is a carve')
  const stop = steer(1, 1)
  assert.ok(stop.back && stop.turn < -0.98)
})
test('a small push is a gentle turn, and a thumb that slips past the edge changes nothing', () => {
  const gentle = steer(-0.4, 0).turn
  assert.ok(gentle > 0.2 && gentle < 0.5, String(gentle))
  assert.deepEqual(steer(5, 0), steer(1, 0))
})
test('pulling back a little off straight slows you down without the hard stop', () =>
  assert.deepEqual(steer(0.3, 0.95), { turn: 0, forward: false, back: true }))
test('on the snow a thumb points where to go on the screen, whichever way the skis lie', () => {
  for (const cam of [0, 1.2, -3]) {
    assert.deepEqual(thumbTo(0, -1, cam, cam), { turn: 0, forward: true, back: false, aimed: true }, 'up is the way that the camera looks')
    assert.ok(thumbTo(-1, 0, cam, cam).turn > 0.9 && thumbTo(1, 0, cam, cam).turn < -0.9)
    // The skis come towards the camera, so the left of the screen is on their right.
    assert.ok(thumbTo(-0.7, -0.7, cam, cam + 2.6).turn < 0)
    assert.equal(thumbTo(-1, 0, cam, cam + Math.PI / 2).turn, 0, 'and once they point there, they go')
    assert.ok(thumbTo(-1, 0, cam, cam + Math.PI / 2).forward && !thumbTo(-1, 0, cam, cam).forward)
    assert.deepEqual(thumbTo(0.2, 0.9, cam, cam + 1), { turn: 0, forward: false, back: true })
    assert.deepEqual(thumbTo(0.1, -0.1, cam, cam + 1), { turn: 0, forward: false, back: false })
  }
})
test('a thumb that points up the hill brings them right round, and they go up', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const fall of [0.03, 0.1, 0.2]) {
      const l = Math.hypot(1, fall),
        world = { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => 1, wall: () => null },
        me = Object.assign(newSkier(0, 0, world), { kind })
      for (let i = 0; i < 960; i++) step(me, { tuck: false, ...thumbTo(0, -1, Math.PI, me.yaw) }, world, 1 / 120)
      assert.ok(Math.cos(me.yaw) < -0.6 && me.v.z < -0.2, `${kind} ${fall}: ${me.yaw} ${me.v.z}`)
    }
})
test('left on a stick is the left of the screen as well once they come towards the camera, and never brings them round to the right', () => {
  const l = Math.hypot(1, 0.2),
    world = { height: (x, z) => -z * 0.2, normal: () => [0, 1 / l, 0.2 / l], piste: () => 1, wall: () => null }
  for (const side of [1, -1])
    for (const from of [0, 1.6, 1.9, 2.2, 2.6, 3.1, -2.9, -2.4])
      for (const speed of [0, 8])
        for (const forward of [false, true]) {
          const me = Object.assign(newSkier(0, 0, world), { yaw: from * side, feel: TURNS }),
            at = { side: 0 }
          me.v.set(Math.sin(me.yaw) * speed, 0, Math.cos(me.yaw) * speed)
          for (let i = 0; i < 600; i++) step(me, { tuck: false, forward, ...sided(at, side, 0, me.yaw) }, world, 1 / 120)
          assert.ok(Math.sin(me.yaw) * side > -0.1, `${side} ${from} ${speed} ${forward}: ${me.yaw}`)
          if (Math.abs(from) > 2.3) assert.ok(Math.sin(me.yaw) * side > 0.95, `and from there it is straight across the screen: ${side} ${from} ${me.yaw}`)
        }
})
test('a tap of a key is a small push, and a key that is held goes all the way', () => {
  const at = { x: 0, y: 0 }
  for (let i = 0; i < 6; i++) lean(at, 1, 0, 1 / 120)
  assert.ok(at.x > 0.2 && at.x < 0.5, String(at.x))
  for (let i = 0; i < 120; i++) lean(at, 1, -1, 1 / 120)
  assert.ok(Math.abs(at.x - Math.SQRT1_2) < 0.01 && Math.abs(at.y + Math.SQRT1_2) < 0.01, 'two keys go between them')
  for (let i = 0; i < 60; i++) lean(at, 0, 0, 1 / 120)
  assert.ok(Math.hypot(at.x, at.y) < 0.01)
})
test('a board swings back once the brake is let go', () => {
  const l = Math.hypot(1, 0.2),
    world = { height: (x, z) => -z * 0.2, normal: () => [0, 1 / l, 0.2 / l], piste: () => 1, wall: () => null },
    me = Object.assign(newSkier(0, 0, world), { kind: 'board' }),
    at = { x: 0, y: 0 }
  me.v.z = 10
  for (let i = 0; i < 200; i++) {
    const s = i >= 60 && i < 108
    lean(at, 0, s ? 1 : 0, 1 / 120)
    step(me, { tuck: false, ...(s ? steer(0, 1) : thumbTo(at.x, at.y, 0, me.yaw)) }, world, 1 / 120)
    if (i === 107) assert.ok(Math.abs(me.yaw) > 0.8, `across: ${me.yaw}`)
  }
  assert.ok(Math.abs(me.yaw) < 0.4, String(me.yaw))
})
test('a thumb that has not moved since they left the snow means nothing in the air', () => {
  assert.ok(stays({ x: -1, y: 0 }, -0.9, 0.1))
  assert.ok(!stays({ x: -1, y: 0 }, 0, 0) && !stays({ x: 0, y: 0 }, -1, 0) && !stays(null, 0, 0))
})
