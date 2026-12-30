import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newSkier, step, TURNS } from '../public/ski.js'
import { headTo, lean, newPush, pushTo, sideOf, stays, steer } from '../public/touch.js'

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
    assert.deepEqual(headTo(0, -1, cam, cam), { turn: 0, forward: true, back: false, aimed: true }, 'up is the way that the camera looks')
    assert.ok(headTo(-1, 0, cam, cam).turn > 0.9 && headTo(1, 0, cam, cam).turn < -0.9)
    // The skis come towards the camera, so the left of the screen is on their right.
    assert.ok(headTo(-0.7, -0.7, cam, cam + 2.6).turn < 0)
    assert.equal(headTo(-1, 0, cam, cam + Math.PI / 2).turn, 0, 'and once they point there, they go')
    assert.ok(headTo(-1, 0, cam, cam + Math.PI / 2).forward && !headTo(-1, 0, cam, cam).forward)
    assert.deepEqual(headTo(0.1, -0.1, cam, cam + 1), { turn: 0, forward: false, back: false })
  }
})
test('a thumb that points up the hill brings them right round, and they go up', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const fall of [0.03, 0.1, 0.2]) {
      const l = Math.hypot(1, fall),
        world = { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => 1, wall: () => null },
        me = Object.assign(newSkier(0, 0, world), { kind })
      for (let i = 0; i < 960; i++) step(me, { tuck: false, ...headTo(0, -1, Math.PI, me.yaw) }, world, 1 / 120)
      assert.ok(Math.cos(me.yaw) < -0.6 && me.v.z < -0.2, `${kind} ${fall}: ${me.yaw} ${me.v.z}`)
    }
})
const hill = (fall, bank = 0) => {
  const l = Math.hypot(1, fall, bank)
  return { height: (x, z) => -z * fall + x * bank, normal: () => [-bank / l, 1 / l, fall / l], piste: () => 1, wall: () => null }
}
// Skis with one push held, as the game does it with the keys, a stick and a thumb. The camera looks along `cam`.
function held(push, { fall = 0.2, bank = 0, yaw = 0, speed = 0, cam = 0, kind = 'ski', sec = 5, each = () => {} }) {
  const world = hill(fall, bank),
    me = Object.assign(newSkier(0, 0, world), { yaw, kind, feel: TURNS }),
    at = newPush()
  me.v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
  for (let i = 0; i < sec * 120; i++) {
    const wish = pushTo(at, push, cam, me.yaw, { speed: me.v.length(), dt: 1 / 120 })
    step(me, { tuck: false, ...wish }, world, 1 / 120)
    each(me, i / 120, wish)
  }
  return me
}
test('left goes left on the screen and right goes right, from wherever they point, however the hill lies and on anything', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const side of [1, -1])
      for (const [fall, bank] of [[0.2, 0], [0, 0.2], [0, -0.2], [0.15, 0.15], [-0.2, 0]])
        for (const yaw of [0, 1, 1.9, 2.6, 3.1, -2.6, -1.6, -0.7])
          for (const speed of [0, 8]) {
            const name = `${kind} ${side} on ${fall} ${bank} from ${yaw} at ${speed}`
            let round = 0,
              was = yaw
            const me = held({ x: -side, y: 0 }, { kind, fall, bank, yaw, speed, sec: 4, each: (o) => {
                round += Math.atan2(Math.sin(o.yaw - was), Math.cos(o.yaw - was))
                was = o.yaw
              } })
            assert.ok(Math.sin(me.yaw) * side > 0.85, `${name}: points ${me.yaw}`)
            assert.ok(me.v.x * side > 0, `${name}: goes ${me.v.x}`)
            assert.ok(Math.abs(round) < 3.5, `${name}: by the shorter way ${round}`)
          }
})
test('pulling back stops them first, and then brings them back up the hill towards the camera', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const push of [{ x: 0, y: 1 }, { x: 0.25, y: 0.9 }, { x: -0.7, y: 0.7 }])
      for (const fall of [0, 0.1, 0.2])
        for (const speed of [0, 12]) {
          const name = `${kind} ${push.x} on ${fall} at ${speed}`
          let brakes = true,
            low = 0,
            flips = 0,
            last = 0
          const me = held(push, { kind, fall, speed, sec: 12, each: (o, t, wish) => {
              if (speed && o.v.length() > 1.5 && o.v.z > 0) brakes &&= wish.back
              low = Math.max(low, o.p.z)
              if (wish.turn * last < 0 && Math.cos(o.yaw) > -0.5 && !wish.back) flips++
              if (!wish.back) last = wish.turn
            } })
          assert.ok(brakes, `${name}: brakes while they come down`)
          assert.ok(me.p.z < low - 2, `${name}: ${low} to ${me.p.z}`)
          assert.ok(flips < 2, `${name}: does not dither ${flips}`)
        }
})
test('the brake of a pad only ever brakes, and so does pulling back where nobody can go back', () => {
  for (const speed of [0, 10]) {
    const at = newPush()
    for (let i = 0; i < 300; i++) assert.ok(pushTo(at, { x: 0, y: 1, brake: true }, 0, 0, { speed, dt: 0.01 }).back)
    for (let i = 0; i < 300; i++) assert.ok(pushTo(at, { x: 0, y: 1 }, 0, 0, { speed, dt: 0.01, climbs: false }).back)
  }
  assert.ok(pushTo(newPush(), { x: 0, y: 0, on: true }, 0, 1, { speed: 5, dt: 0.01 }).forward, 'and the other trigger pushes on')
})
test('pulling back and to a side goes across the hill and not back up it, and that side on its own then never turns them the other way', () => {
  for (const side of [1, -1])
    for (let yaw = 0; yaw < 1.5; yaw += 0.1) {
      const at = newPush(),
        to = pushTo(at, { x: -side * 0.7, y: 0.7 }, 0, yaw * side, { speed: 10, dt: 0.01 })
      assert.ok(to.back && !to.round && !to.forward && to.turn * side > 0, `${side} ${yaw}`)
      assert.ok(pushTo(at, { x: -side, y: 0 }, 0, yaw * side, { speed: 10, dt: 0.01 }).turn * side > 0)
    }
  const to = pushTo(newPush(), { x: -0.8, y: 0.45 }, 0, 0, { speed: 10, dt: 0.01 })
  assert.ok(!to.back && to.turn > 0, 'and a little down on the way to one side is no brake')
})
test('a push goes on meaning the way that it did while the view comes round', () => {
  const at = newPush()
  pushTo(at, { x: -1, y: 0 }, 0, 0, { speed: 9, dt: 0.01 })
  at.by = 0.6
  assert.equal(pushTo(at, { x: -1, y: 0 }, 0.6, Math.PI / 2, { speed: 9, dt: 0.01 }).turn, 0)
  assert.ok(pushTo(at, { x: 1, y: 0 }, 0.6, Math.PI / 2, { speed: 9, dt: 0.01 }).turn < 0)
  assert.equal(at.by, 0, 'and the next one begins afresh')
  assert.deepEqual([sideOf(-1, 0), sideOf(0.7, 0.7), sideOf(0, -1), sideOf(0.3, -0.9), sideOf(0.1, 0.1)], [-1, 'back', 0, 0, 0])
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
    step(me, { tuck: false, ...(s ? steer(0, 1) : headTo(at.x, at.y, 0, me.yaw)) }, world, 1 / 120)
    if (i === 107) assert.ok(Math.abs(me.yaw) > 0.8, `across: ${me.yaw}`)
  }
  assert.ok(Math.abs(me.yaw) < 0.4, String(me.yaw))
})
test('a thumb that has not moved since they left the snow means nothing in the air', () => {
  assert.ok(stays({ x: -1, y: 0 }, -0.9, 0.1))
  assert.ok(!stays({ x: -1, y: 0 }, 0, 0) && !stays({ x: 0, y: 0 }, -1, 0) && !stays(null, 0, 0))
})
