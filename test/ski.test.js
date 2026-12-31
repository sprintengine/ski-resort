import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BALANCE, deepAt, equip, newSkier, PACE, press, slipping, SOON, SETTLED, step, sunk, tapped, TIGHT, wadeAt, way, drifted } from '../public/ski.js'
import { SKIS } from '../public/skis.js'
import { build } from '../public/world.js'
import { joints } from '../public/riders.js'
import { facing, towardsView } from '../public/skier.js'

// A plain slope that falls away towards positive z.
const slope = (fall, piste = 1, wall = () => null) => {
  const l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => piste, powder: () => 1, wall }
}
const still = { turn: 0, forward: false, back: false, tuck: false }
function ski(world, input, seconds, speed = 14, heard = [], skis = 0) {
  const me = equip(newSkier(0, 0, world), 'ski', skis)
  me.v.set(0, 0, speed)
  for (let i = 0; i < seconds * 120; i++)
    step(me, { ...still, ...(typeof input === 'function' ? input(i / 120) : input) }, world, 1 / 120, (...e) => heard.push(e))
  return me
}
const path = (me) => Math.atan2(me.v.x, me.v.z)
test('a little turn is a carve that keeps its speed, and a lot is a skid that does not', () => {
  const carve = ski(slope(0), { turn: 0.45 }, 2),
    skid = ski(slope(0), { turn: 1 }, 2)
  assert.ok(carve.v.length() > skid.v.length() + 1.5, `${carve.v.length()} against ${skid.v.length()}`)
  assert.ok(carve.slip < 0.1 && skid.slip > 0.6, `${carve.slip} and ${skid.slip}`)
})
test('at speed a carve is what turns you, and a skid carries on the way you were going', () => {
  const carve = ski(slope(0.28), { turn: 0.45 }, 2, 20),
    skid = ski(slope(0.28), { turn: 1 }, 2, 20)
  assert.ok(path(carve) > path(skid) + 0.1, `${path(carve)} against ${path(skid)}`)
  assert.ok(skid.yaw > 1.3, 'the skis are across the hill')
  assert.ok(path(skid) < 0.7, 'and the skier still goes down it')
})
test('slow skis are swung round, and stop when they are across the hill', () => {
  const me = ski(slope(0.28), { turn: 1 }, 1.2, 3)
  assert.ok(me.over > 0.5 && path(me) > 1, `${me.over} ${path(me)}`)
  assert.ok(ski(slope(0.28), { turn: 1 }, 5, 3).yaw < 2)
})
test('a key that is tapped carves, one that is held skids, and holding forward keeps the carve', () => {
  const hold = (seconds, forward) => {
    const key = { dir: 0, held: 0 }
    let turn = 0
    for (let i = 0; i < seconds * 120; i++) turn = press(key, 1, forward, 1 / 120)
    return turn
  }
  assert.ok(hold(0.4) < 0.5 && hold(1.1) > 0.99 && hold(3, true) < 0.5)
})
test('the body faces down the hill while the skis point across it', () => {
  assert.ok(facing(1.2, 0) > 0.8 && facing(-1.2, 0) < -0.8)
  assert.ok(Math.abs(facing(3.1, 0)) < 0.05, 'but not when you are climbing')
  const J = joints({ skid: 1 })
  assert.ok(J.hand[0].distanceTo(J.shoulder[0]) < 0.6 && J.knee[0].distanceTo(J.hipSide[0]) < 0.47)
})
test('the body faces wherever the player looks, but no further round than a back can turn', () => {
  for (const yaw of [0, 2, -3]) {
    // The body is turned against `skid`.
    const faces = (view) => -towardsView(yaw, yaw + view)
    for (const view of [-0.9, -0.3, 0, 0.5, 1]) assert.ok(Math.abs(faces(view) - view) < 1e-9, `${view}: ${faces(view)}`)
    for (const view of [1.2, 1.6, 2.2]) assert.ok(faces(view) === faces(1.2) && faces(view) < 1.2 && faces(-view) === -faces(view), `stays at the limit for ${view}`)
    assert.ok(Math.abs(faces(Math.PI)) < 1e-9, 'straight on when the player looks back at them')
    for (let v = -4; v < 4; v += 0.01) assert.ok(Math.abs(faces(v + 0.01) - faces(v)) < 0.04, `swings round at ${v}`)
  }
})
const turnOf = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
test('the body faces along a run that crosses the mountain, and nothing jumps on the way off it', () => {
  const world = build(),
    { pts, w } = world.runs[0],
    i = pts.findIndex(([x, z]) => z > -20 && x > 280),
    [x, z] = pts[i],
    along = Math.atan2(pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1])
  assert.ok(along > 0.7, 'the run crosses the mountain here')
  for (const side of [-1, -0.5, 0, 0.5, 1])
    assert.ok(turnOf(way(world, x + Math.cos(along) * w * side, z - Math.sin(along) * w * side), along) < 0.15)
  // Straight across all three runs, and through the place at the top where they part.
  for (const z of [-790, -740, -600, -300, 0, 400, 780])
    for (let x = -400, was = way(world, x, z); x < 450; x += 0.5) {
      const now = way(world, x, z)
      assert.ok(turnOf(now, was) < 0.25, `${x} ${z}: ${was} and then ${now}`)
      was = now
    }
})
// What comes of holding the stick or the keys at each place for so many seconds.
const taps = (soon, ...moves) => {
  const tap = { held: '', last: '', at: 0, time: 0 },
    got = []
  for (const [seconds, x = 0, y = 0] of moves)
    for (let i = 0; i < Math.round(seconds * 120); i++) got.push(tapped(tap, x, y, 1 / 120, soon))
  return got.filter(Boolean).join()
}
test('two quick taps are a double tap, and slow or single ones are not', () => {
  const { keys, stick } = SOON
  assert.equal(taps(keys, [0.08, 1], [0.08], [0.08, 1]), 'left')
  assert.equal(taps(keys, [0.08, -1], [0.08], [0.5, -1]), 'right', 'the second one may be held')
  assert.equal(taps(keys, [0.08, 0, 1], [0.08], [0.08, 0, 1]), 'back')
  assert.equal(taps(keys, [0.08, 1], [1]), '')
  assert.equal(taps(keys, [0.1, 1], [0.3], [0.1, 1], [0.3], [0.1, 1]), '', 'steady little steering taps')
  assert.equal(taps(keys, [0.4, 1], [0.05], [0.4, 1]), '', 'a long press and then another')
  assert.equal(taps(keys, [0.08, 1], [0.05], [0.08, -1]), '', 'one to each side')
  assert.equal(taps(keys, [0.08, 1], [0.05], [0.08, 1], [0.05], [0.08, 1]), 'left,hard left', 'the third tap makes more of the second, which does not wait for it')
  assert.equal(taps(keys, [0.08, 1], [0.05], [0.08, 1], [0.3], [0.08, 1]), 'left', 'a third one that comes late begins again')
  assert.equal(taps(keys, ...Array(6).fill([[0.08, -1], [0.08]]).flat()), 'right,hard right,right,hard right')
  assert.equal(taps(keys, ...Array(3).fill([[0.08, 0, 1], [0.08]]).flat()), 'back', 'there is no more of a stop')
  assert.equal(taps(stick, ...Array(3).fill([[0.1, 0.9], [0.1]]).flat()), 'left,hard left')
  assert.equal(taps(keys, [0.1, 1], [0.05], [0.1, 1], [0.05], [0.1, -1], [0.05], [0.1, -1]), 'left,right')
  assert.equal(taps(keys, [0.5, 0, 1], [0.08, 1, 1], [0.08, 0, 1], [0.08, 1, 1]), '', 'turns while S is held are hard stops')
  assert.equal(taps(stick, [0.05, 0.4], [0.1, 0.9], [0.05, 0.4], [0.1, 0.1], [0.1, 0.8]), 'left')
  assert.equal(taps(stick, [0.1, 0.4], [0.1], [0.1, 0.4]), '', 'little pushes only steer')
  assert.equal(taps(stick, [0.1, 0, 0.65], [0.05, 0, 0.5], [0.1, 0, 0.65]), '', 'a thumb that trembles')
})
const flick =
  (quick, at = 0) =>
  (t) => ({ quick: Math.abs(t - at) < 1e-6 ? quick : '' })
test('a slow flick brings the skis round from one side of the hill to the other', () => {
  for (const [quick, side] of [
    ['left', 1],
    ['right', -1],
  ]) {
    const world = slope(0.25),
      me = newSkier(0, 0, world)
    me.yaw = -side * 1.25
    me.v.set(Math.sin(me.yaw) * 2, 0, Math.cos(me.yaw) * 2)
    for (let i = 0; i < 42; i++) step(me, { ...still, quick: i ? '' : quick }, world, 1 / 120)
    assert.ok(me.yaw * side > 1.1 && me.yaw * side < 1.4, String(me.yaw))
    for (let i = 0; i < 180; i++) step(me, still, world, 1 / 120)
    assert.ok(path(me) * side > 1 && Math.abs(me.yaw) < 1.6, `and off that way: ${path(me)}`)
  }
})
test('a flick at speed kicks the tails out, and neither stops you nor throws you over', () => {
  const heard = [],
    me = ski(slope(0.25), flick('left'), 0.35, 16, heard),
    after = ski(slope(0.25), flick('left'), 1.5, 16, heard)
  assert.ok(me.yaw > 0.45 && me.yaw < 0.7, String(me.yaw))
  assert.ok(after.v.length() > 13, String(after.v.length()))
  assert.ok(!after.air && !heard.length)
})
// Taps a key so many times, as quickly as people do.
const tapping = (n, from = 0.1) => {
  const tap = { held: '', last: '', at: 0, time: 0 }
  return (t) => {
    const nth = (t - from) / 0.16,
      down = nth >= 0 && nth < n && nth % 1 < 0.5
    return { turn: down ? 0.45 : 0, quick: tapped(tap, down ? 1 : 0, 0, 1 / 120, SOON.keys) }
  }
}
test('a third tap turns much more sharply than two, at any speed, and more taps never put that off', () => {
  for (const speed of [6, 10, 14, 20]) {
    const [two, three, six] = [2, 3, 6].map((n) => ski(slope(0.28), tapping(n), 1.7, speed))
    assert.ok(path(three) > path(two) + 0.6, `at ${speed}: ${path(three)} against ${path(two)}`)
    assert.ok(path(three) < 1.5 && three.yaw < 1.55, `never up the hill: ${path(three)} ${three.yaw}`)
    assert.ok(three.v.length() > speed * 0.6, `at ${speed}, ${three.v.length()} is left`)
    assert.ok(path(six) > path(three) - 0.05, `${path(six)} against ${path(three)}`)
  }
  // The second tap does all that it did before while nobody has tapped again.
  assert.equal(ski(slope(0.28), tapping(3), 0.41).yaw, ski(slope(0.28), tapping(2), 0.41).yaw)
})
test('a sharp turn the other way brings them back again, and slowly it goes from one side of the hill to the other', () => {
  for (const side of [1, -1]) {
    const from = (speed) => {
      const world = slope(0.25),
        me = newSkier(0, 0, world),
        yaw = side * 1.25,
        taps = tapping(3, 0)
      me.yaw = yaw
      me.v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
      for (let i = 0; i < 150; i++) {
        const { turn, quick } = taps(i / 120)
        step(me, { ...still, turn: -side * turn, quick: side > 0 ? quick.replace('left', 'right') : quick }, world, 1 / 120)
      }
      return path(me) * side
    }
    assert.ok(Math.abs(from(12)) < 0.35, `down the hill: ${from(12)}`)
    assert.ok(from(3) < -0.9, `and across it: ${from(3)}`)
  }
})
test('among the moguls three taps turn you as well, although the bumps throw you up', () => {
  const world = build()
  let two = 0,
    three = 0
  for (let i = 0; i < 12; i++)
    for (const n of [2, 3]) {
      const me = newSkier(-294 + i, -329 + i, world),
        taps = tapping(n),
        fell = []
      me.v.set(0, 0, 8)
      for (let i = 0; i < 200; i++) step(me, { ...still, ...taps(i / 120) }, world, 1 / 120, (w) => w === 'crash' && fell.push(w))
      assert.deepEqual(fell, [])
      n === 2 ? (two += path(me) / 12) : (three += path(me) / 12)
    }
  assert.ok(three > two + 0.4, `${three} against ${two}`)
})
test('a moment of the brake in a turn makes it tighter, and more of it is still a stop', () => {
  const brake = (sec, from = 0.5) => ski(slope(0.28), (t) => ({ turn: 0.45, back: t >= from && t < from + sec }), from + 0.7)
  const [none, some, long] = [0, 0.3, 0.45].map((s) => brake(s))
  assert.ok(path(some) > path(none) + 0.2 && path(long) > path(some) + 0.1, [none, some, long].map(path).join())
  assert.ok(long.v.length() > none.v.length() * 0.75, `${long.v.length()} against ${none.v.length()}`)
  assert.ok(ski(slope(0.28), (t) => ({ turn: 0.45, back: t >= 0.5 }), 3).v.length() < 1, 'held on to, it stops them')
  assert.equal(ski(slope(0.28), { turn: 1, back: true }, TIGHT.last / 2).mode, 'stop', 'and at once for whoever brakes and turns together')
  assert.equal(ski(slope(0.28), (t) => ({ turn: t > 0.3 ? 1 : 0, back: true }), 0.4).mode, 'stop', 'or brakes first')
})
test('two taps of S stop you with both skis across the hill, on the side that they lean to', () => {
  for (const [turn, side] of [
    [0.45, 1],
    [-0.45, -1],
  ]) {
    const start = { turn: (t) => (t < 0.5 ? turn : 0), quick: flick('back', 0.75) },
      input = (t) => ({ turn: start.turn(t), ...start.quick(t) }),
      swung = ski(slope(0.25), input, 1.2),
      stopped = ski(slope(0.25), input, 3.5)
    assert.ok(swung.yaw * side > 1.2 && swung.plough < 0.05, String(swung.yaw))
    assert.ok(stopped.v.length() < 0.1 && !stopped.halt, String(stopped.v.length()))
    assert.ok(Math.abs(stopped.yaw * side - 1.55) < 0.15, String(stopped.yaw))
  }
})
test('a parallel stop holds without a key, and steering, pushing or crouching ends it', () => {
  const halt = (more) => ski(slope(0.25), (t) => ({ ...flick('back')(t), ...(t > 0.4 && more) }), 0.5)
  assert.equal(halt({}).mode, 'stop')
  assert.equal(halt({ back: true }).mode, 'stop', 'the second tap may be held')
  for (const more of [{ turn: 0.45 }, { forward: true }, { tuck: true }]) assert.notEqual(halt(more).mode, 'stop')
})
test('someone who stands still steps round, one ski after the other', () => {
  const world = slope(0),
    me = newSkier(0, 0, world),
    turned = []
  me.v.set(0, 0, 0)
  for (let i = 0; i < 240; i++) {
    const { yaw, stride } = me
    step(me, { ...still, turn: 1 }, world, 1 / 120)
    if (i > 60) turned.push([(stride * 2) % 1, (me.yaw - yaw) * 120])
  }
  assert.ok(me.yaw > 2.8 && me.yaw < 4, `about as fast as ever: ${me.yaw}`)
  assert.ok(Math.abs(me.yaw / PACE - me.stride) < 0.4, 'the feet go round as far as the body does')
  for (const [foot, rate] of turned) {
    if (foot < 0.05 || foot > 0.95) assert.ok(rate < 0.6, `a foot is coming down: ${rate}`)
    if (foot > 0.4 && foot < 0.6) assert.ok(rate > 1.9, `a foot is in the air: ${rate}`)
  }
  assert.ok(ski(slope(0), { turn: 1 }, 0.3, 4).pace === 0, 'but not while gliding')
  for (let i = 0; i < 120; i++) step(me, still, world, 1 / 120)
  assert.equal(me.pace, 0)
})
test('a step round lifts the inside ski and opens it, and then closes the other one up to it', () => {
  const angle = (d) => Math.atan2(d.x, d.z)
  for (const pace of [-1, 1]) {
    const inside = pace > 0 ? 1 : 0,
      [first, middle, second] = [0.25, 0.5, 0.75].map((stride) => joints({ pace, stride }))
    assert.ok(first.skiAt[inside].y > first.skiAt[1 - inside].y + 0.05)
    assert.ok(second.skiAt[1 - inside].y > second.skiAt[inside].y + 0.05)
    assert.ok(Math.abs(angle(middle.skiDir[1]) - angle(middle.skiDir[0]) - PACE) < 0.01, 'the tips are apart')
    assert.ok(Math.abs(angle(joints({ pace, stride: 1 }).skiDir[1])) < 0.01, 'and together again')
  }
})
test('back and turn stops hard', () => {
  const stop = ski(slope(0.2), { turn: 1, back: true }, 2),
    plough = ski(slope(0.2), { back: true }, 2)
  assert.ok(stop.v.length() < 1.5, String(stop.v.length()))
  assert.ok(plough.v.length() > stop.v.length())
})
test('poles push you uphill, slowly', () => {
  const me = ski(slope(-0.2), { forward: true }, 8, 0)
  assert.ok(me.p.z > 5 && me.p.z < 30, String(me.p.z))
  assert.ok(ski(slope(-0.2), {}, 4, 0).p.z > -4, 'the skis should hold when nothing is pressed')
})
test('up a hill they slide on every push, and never stop pushing while the key is down', () => {
  const me = newSkier(0, 0, slope(-0.18)),
    speeds = []
  me.v.set(0, 0, 1)
  for (let i = 0; i < 1200; i++) {
    step(me, { ...still, forward: true }, slope(-0.18), 1 / 120)
    if (i < 400) continue
    speeds.push(me.v.length())
    assert.ok(me.poling > 0.9, String(me.poling))
  }
  const mean = speeds.reduce((a, b) => a + b) / speeds.length
  assert.ok(Math.max(...speeds) - Math.min(...speeds) > 0.4 && mean > 2.2 && mean < 2.6, String(mean))
})
test('holding forward kicks you up to a good speed on the flat, and then helps no more', () => {
  const flat = ski(slope(0.01), { forward: true }, 25, 1).v.length()
  assert.ok(flat > 5.5 && flat < 9, String(flat))
  assert.ok(ski(slope(0.01), {}, 25, 1).v.length() < 1)
})
test('holding forward at speed is faster than standing up, and slower than a crouch', () => {
  const [stood, pressed, tucked] = [{}, { forward: true }, { tuck: true }].map((k) => ski(slope(0.35), k, 25))
  assert.ok(pressed.v.length() > stood.v.length() * 1.08, `${pressed.v.length()} ${stood.v.length()}`)
  assert.ok(pressed.v.length() < tucked.v.length())
  assert.ok(pressed.drive > 0.95 && !pressed.poling && !pressed.air)
  const heard = []
  ski(slope(0.35), (t) => ({ forward: t < 1 }), 2, 14, heard)
  assert.ok(!heard.some(([w]) => w === 'hop' || w === 'boost'), 'letting go of it is not a jump')
})
test('pressing forward does not change how the skis turn', () => {
  const at = (forward) => {
    const me = ski(slope(0.28), { turn: 0.45, forward }, 0.8)
    return me.yaw
  }
  assert.ok(Math.abs(at(true) - at(false)) < 0.03, `${at(true)} ${at(false)}`)
})
test('powder is slower than a groomed run', () =>
  assert.ok(ski(slope(0.3, 1), {}, 6).v.length() > ski(slope(0.3, 0), {}, 6).v.length()))
test('hitting something solid at speed is a crash', () => {
  const heard = [],
    wall = (p) => (p.z > 10 ? { x: 0, y: 0, z: -1 } : null)
  const me = newSkier(0, 0, slope(0))
  me.v.set(0, 0, 14)
  for (let i = 0; i < 240 && !heard.length; i++) step(me, still, slope(0, 1, wall), 1 / 120, (...e) => heard.push(e))
  assert.equal(heard[0][0], 'crash')
})

test('a long fall is told from a hard landing before the ground comes', () => {
  const cliff = { ...slope(0), height: (x, z) => (z > 10 ? -30 : 0) }
  const heard = [],
    me = newSkier(0, 0, cliff)
  me.v.set(0, 0, 14)
  for (let i = 0; i < 900 && !heard.length; i++) step(me, still, cliff, 1 / 120, (...e) => heard.push(e))
  assert.deepEqual([heard[0][0], heard[0][2]], ['crash', 'drop'])
  assert.ok(me.top - me.p.y > 1 && me.p.y > -30, 'which is known while there is still a long way to go')
})

// Bumps one metre high and ten metres apart.
const bumps = {
  ...slope(0),
  height: (x, z) => -z * 0.2 + 0.5 * Math.cos((z * Math.PI) / 5),
  normal: (x, z) => {
    const fall = 0.2 + 0.1 * Math.PI * Math.sin((z * Math.PI) / 5),
      l = Math.hypot(1, fall)
    return [0, 1 / l, fall / l]
  },
}
const flown = (input, speed) => {
  const me = newSkier(0, 0, bumps)
  me.v.set(0, 0, speed)
  let air = 0
  for (let i = 0; i < 180; i++) {
    step(me, { ...still, ...input }, bumps, 1 / 120)
    air += me.air
  }
  return air
}
test('bumps throw you into the air at speed, but not when you are slow', () => {
  assert.equal(flown({}, 5), 0)
  assert.ok(flown({}, 13) > 40, String(flown({}, 13)))
})
test('crouching soaks up the bumps', () => assert.ok(flown({ tuck: true }, 10) < flown({}, 10)))

test('a parallel stop outlives the bumps that throw you into the air, and can be asked for up there', () => {
  for (const above of [false, true]) {
    const me = newSkier(0, 0, bumps)
    me.v.set(0, 0, 16)
    let asked = false,
      flew = false
    for (let i = 0; i < 1200; i++) {
      const now = !asked && i > 12 && me.air === above
      step(me, { ...still, quick: now ? 'back' : '' }, bumps, 1 / 120)
      asked ||= now
      flew ||= asked && me.air
    }
    assert.ok(asked && flew)
    assert.ok(me.v.length() < 0.5 && !me.halt, `${above}: ${me.v.length()}`)
  }
  const me = newSkier(0, 0, bumps)
  me.v.set(0, 0, 16)
  for (let i = 0; i < 240 && !me.air; i++) step(me, still, bumps, 1 / 120)
  step(me, { ...still, quick: 'back' }, bumps, 1 / 120)
  assert.ok(me.air && me.halt)
  step(me, { ...still, turn: 0.45 }, bumps, 1 / 120)
  assert.equal(me.halt, 0, 'steering in the air ends it')
})
test('a parallel stop among the moguls ends across the hill, and stays there', () => {
  const world = build(),
    me = newSkier(-294, -329, world)
  me.v.set(0, 0, 6)
  for (let i = 0; i < 840; i++) step(me, { ...still, quick: i === 30 ? 'back' : '' }, world, 1 / 120)
  assert.ok(me.v.length() < 0.5 && !me.halt, String(me.v.length()))
})

test('letting go of a skid sends you off the way the skis point', () => {
  const me = ski(slope(0.28), (t) => ({ turn: t < 1.2 ? 1 : 0 }), 3)
  assert.ok(path(me) > 1.4 && Math.abs(me.yaw - path(me)) < 0.1, `${path(me)} ${me.yaw}`)
  assert.ok(me.v.length() > 6, String(me.v.length()))
})

test('in a carve both skis stay on the snow, with the inside knee bent and the outside leg long', () => {
  for (const way of [-1, 1]) {
    const roll = way * 0.7,
      J = joints({ crouch: 0.3, lean: way * 0.8, roll }),
      above = J.skiAt.map((p) => p.x * Math.sin(roll) + p.y * Math.cos(roll)),
      leg = J.foot.map((f) => f.distanceTo(J.hip)),
      inside = way > 0 ? 0 : 1
    for (const y of above) assert.ok(y > 0.02 && y < 0.1, String(above))
    assert.ok(leg[1 - inside] > leg[inside] + 0.12, String(leg))
    assert.ok(leg[1 - inside] < 0.93, 'the outside leg can reach')
  }
})

// A steep slope with ice on it between two lines across the hill.
const icy = (from, to) => ({ ...slope(0.5), ice: (x, z) => (z > from && z < to ? 1 : 0) })
const over = (world, input, seconds = 4, speed = 12, skis = 0) => {
  const heard = [],
    me = ski(world, input, seconds, speed, heard, skis)
  return {
    me,
    fell: heard.some(([what, , why]) => what === 'crash' && why === 'ice'),
    slipped: heard.some(([w]) => w === 'slip'),
  }
}
test('ice only counts against skis that ask something of it', () => {
  assert.equal(slipping(0, 1, false, 0, 0.1), 0)
  assert.equal(slipping(0.4, 1, true, 5, 0.1), 0.5)
  assert.equal(slipping(0.4, 1, false, 5, 0.1), 0.4, 'still sideways')
  assert.ok(slipping(0.4, 1, false, 0, 0.1) < 0.2 && slipping(0.4, 0, true, 5, 0.1) < 0.2)
  assert.equal(slipping(0, 0.4, true, 5, 0.1), 0, 'the ragged edge is only snow')
})
test('upright or leaning a little, skis hold on ice, and they slip only when somebody leans hard on them', () => {
  const ice = icy(-9, 500)
  for (const input of [{}, { tuck: true }, { back: true }, { turn: 0.15 }, { turn: -0.2 }])
    assert.deepEqual([over(ice, input).slipped, over(ice, input).fell], [false, false], JSON.stringify(input))
  assert.ok(!over(ice, (t) => ({ turn: t < 0.2 ? 0.45 : 0 })).slipped, 'a tap is no hard turn')
  assert.ok(over(ice, { turn: 0.45 }).slipped && !over(ice, { turn: 0.45 }).fell, 'a full carve slips, and does not throw anybody')
  for (const input of [{ turn: -1 }, { back: true, turn: 1 }]) {
    assert.ok(over(ice, input).fell, JSON.stringify(input))
    assert.ok(!over(slope(0.5), input).fell)
  }
  assert.ok(!over({ ...slope(0.05), ice: () => 1 }, { turn: 1 }, 4, 5).fell, 'nobody falls when they are slow')
  assert.ok(over(ice, { back: true }).me.v.length() > over(slope(0.5), { back: true }).me.v.length() + 1, 'and a brake finds little hold')
})
test('nothing swings from side to side on ice by itself', () => {
  for (const turn of [0, 0.2, 0.45]) {
    let last = 0
    const me = newSkier(0, 0, icy(-9, 500))
    me.v.set(0, -6, 12)
    for (let i = 0; i < 360; i++) {
      const was = me.yaw
      step(me, { turn, forward: false, back: false, tuck: false }, icy(-9, 500), 1 / 120)
      const way = Math.sign(Math.round((me.yaw - was) * 1e5))
      if (way) assert.ok(way === (last ||= way), `it swings back after ${i} steps of ${turn}`)
    }
  }
})
test('sharper edges hold a harder turn on ice', () => {
  const pair = (name) => SKIS.findIndex((s) => s.id === name),
    slips = (name, turn) => over(icy(-9, 500), { turn }, 4, 12, pair(name)).slipped
  assert.deepEqual(['powder', 'all', 'racing'].map((name) => slips(name, 0.45)), [true, true, false])
  assert.ok(slips('racing', 1), 'but no edge holds a hard skid')
})
test('straightening up in time saves you, and the skis run straight again', () => {
  const ice = icy(0.1, 500)
  for (const turn of [0.45, 1]) {
    const { me, fell, slipped } = over(ice, (t) => ({ turn: t < BALANCE * 0.85 ? turn : 0 }), 6)
    assert.ok(slipped && !fell, String(turn))
    assert.ok(Math.abs(wrapped(me.yaw - path(me))) < 0.1 && me.lost === 0 && me.strain === 0)
  }
  assert.ok(over(ice, (t) => ({ turn: t < BALANCE * 1.15 ? 1 : 0 })).fell)
})
test('a turn that only clips a patch does not end in a fall', () => {
  for (const turn of [0.45, 1]) {
    const { fell, slipped } = over(icy(6, 18), { turn }, 4, 12)
    assert.ok(slipped && !fell)
  }
})
const wrapped = (a) => Math.atan2(Math.sin(a), Math.cos(a))
// Deep snow beside the runs: a run has `piste` 1 and this has 0.
const powder = (fall) => slope(fall, 0)
test('deep snow turns less on an edge than a run does, and comes further round without a skid when the key is held', () => {
  const degrees = (piste, turn) => path(ski(slope(0.2, piste), { turn }, 1.5, 14)) * 57.3
  assert.ok(degrees(0, 0.45) < degrees(1, 0.45) * 0.9, `${degrees(0, 0.45)} and ${degrees(1, 0.45)}`)
  assert.ok(degrees(0, 0.45) > 15)
  assert.ok(degrees(0, 1) > degrees(1, 1) + 3, `${degrees(0, 1)} and ${degrees(1, 1)}`)
  const held = ski(powder(0.45), { turn: 1 }, 1, 14)
  assert.ok(held.slip < 0.35 && ski(slope(0.45, 1), { turn: 1 }, 1, 14).slip > 0.6, `${held.slip}`)
})
// Beside a run where nobody has put any powder.
const settled = (fall) => ({ ...slope(fall, 0), powder: undefined })
test('beside a run the snow is firm: skis go in to the ankles at most, however they stand, turn and crouch', () => {
  const rests = ski(settled(0), {}, 6, 0)
  assert.ok(rests.sink > 0.08 && rests.sink < 0.15, `${rests.sink}`)
  for (const input of [{}, { turn: 0.45 }, { turn: 1 }, { tuck: true }, { back: true }, (t) => ({ turn: t % 3 < 1.5 ? 0.45 : -0.45 })])
    for (const speed of [3, 8, 14, 22]) {
      const me = newSkier(0, 0, settled(0.4))
      me.v.set(0, 0, speed)
      let most = 0
      for (let i = 0; i < 960; i++) {
        step(me, { ...still, ...(typeof input === 'function' ? input(i / 120) : input) }, settled(0.4), 1 / 120, (what) => assert.notEqual(what, 'shot'))
        most = Math.max(most, me.sink)
      }
      assert.ok(most < 0.16, `${most} at ${speed} with ${JSON.stringify(input)}`)
    }
})
test('it is much faster than powder and a little slower than a run, and turns nearly as a run does', () => {
  const speed = (world) => ski(world, {}, 20, 5).v.length()
  for (const fall of [0.25, 0.4, 0.6]) {
    const [deep, firm, run] = [powder(fall), settled(fall), slope(fall)].map(speed)
    assert.ok(firm > deep * 1.15 && firm < run && firm > run * 0.88, `${deep}, ${firm} and ${run}`)
  }
  const round = (world) => path(ski(world, { turn: 0.45 }, 1.5, 14))
  assert.ok(round(settled(0.2)) > round(slope(0.2)) * 0.85)
})
test('on foot nobody is carried, and only the wind makes it less deep', () => {
  assert.equal(deepAt(settled(0), 0, 0), SETTLED)
  assert.equal(wadeAt(settled(0), 0, 0), 1)
  assert.equal(wadeAt({ ...settled(0), packed: 0.36 }, 0, 0), 0.36)
  assert.equal(wadeAt(slope(0), 0, 0), 0)
})
test('powder lies where it has been put, and nowhere else', () => {
  const world = { ...settled(0), powder: drifted([[100, 0, 30], [200, 0, 60]]) }
  assert.deepEqual([0, 100, 200, 131, 300].map((x) => deepAt(world, x, 0)), [SETTLED, 1, 1, SETTLED, SETTLED])
  const edge = deepAt(world, 125, 0)
  assert.ok(edge > SETTLED && edge < 1, `${edge}`)
  assert.equal(deepAt({ ...world, piste: () => 1 }, 100, 0), 0, 'a run through it is groomed')
  assert.equal(drifted(), null)
})
test('whoever stands in deep snow is in it to the thighs, and fast skis glide on top', () => {
  const rests = ski(powder(0), {}, 6, 0),
    flies = [10, 11, 12, 13].map((t) => ski(powder(0.45), {}, t, 14).sink)
  assert.ok(rests.sink > 0.55 && rests.sink < 0.65, `${rests.sink}`)
  assert.ok(flies.every((sink) => Math.abs(sink) < 0.13), `${flies}`)
  assert.ok(rests.p.y === 0, 'and all that counts on the ground is still on top of the snow')
})
test('linked turns press the skis down into deep snow and throw them up out of it, and it never grows', () => {
  let ranges = [
    [9, -9],
    [9, -9],
  ]
  const world = powder(0.45),
    me = newSkier(0, 0, world),
    shots = []
  me.v.set(0, 0, 12)
  for (let i = 0; i < 40 * 120; i++) {
    const t = i / 120
    step(
      me,
      { ...still, turn: Math.floor(t / 1.5) % 2 ? -0.45 : 0.45 },
      world,
      1 / 120,
      (what) => what === 'shot' && shots.push(t),
    )
    const r = t > 8 && t < 20 ? ranges[0] : t > 28 ? ranges[1] : null
    if (r) Object.assign(r, [Math.min(r[0], me.sink), Math.max(r[1], me.sink)])
  }
  const [a, b] = ranges.map(([low, high]) => high - low)
  assert.ok(a > 0.3 && a < 0.6, `${a}`)
  assert.ok(ranges[0][0] < 0.06, `right up to the top of the snow: ${ranges[0]}`)
  assert.ok(Math.abs(a - b) < 0.02, `${a} and then ${b}`)
  assert.ok(shots.length > 3 && shots.every((t, i) => !i || t - shots[i - 1] > 0.7), shots.join())
})
test('deep snow is no trap: a gentle hill gets you going from rest, and it is slower than a run', () => {
  const on = (fall, piste) => ski(slope(fall, piste), {}, 40, 0).v.length() * 3.6
  assert.ok(on(0.21, 0) > 25, `${on(0.21, 0)}`)
  for (const fall of [0.25, 0.4, 0.6]) assert.ok(on(fall, 0) < on(fall, 1) * 0.92 && on(fall, 0) > on(fall, 1) * 0.55)
})
test('wide skis sink less, come up sooner and are faster in deep snow, and are the same as any others on a run', () => {
  const on = (float, piste, fall, speed, seconds) => {
    const world = slope(fall, piste),
      me = Object.assign(newSkier(0, 0, world), { float })
    me.v.set(0, 0, speed)
    for (let i = 0; i < seconds * 120; i++) step(me, still, world, 1 / 120)
    return me
  }
  assert.ok(on(1.35, 0, 0, 0, 6).sink < on(0.75, 0, 0, 0, 6).sink - 0.1)
  assert.ok(sunk(1, 6, 1.35) < sunk(1, 6, 1) - 0.05 && sunk(1, 6, 1) < sunk(1, 6, 0.75) - 0.05)
  assert.ok(on(1.35, 0, 0.4, 5, 20).v.length() > on(0.75, 0, 0.4, 5, 20).v.length() * 1.04)
  assert.equal(on(1.35, 1, 0.4, 5, 20).v.length(), on(0.75, 1, 0.4, 5, 20).v.length())
  assert.ok(on(1.35, 0, 0.4, 5, 20).v.length() < on(1, 1, 0.4, 5, 20).v.length() * 0.9, 'and a groomed run is still faster')
})
test('of all the skis there are, the wider ones come further round in deep snow', () => {
  const round = SKIS.map(({ width }, i) => {
    const world = powder(0.35),
      me = newSkier(0, 0, world)
    equip(me, 'ski', i)
    me.v.set(0, 0, 11)
    for (let t = 0; t < 1.5 * 120; t++) step(me, { ...still, turn: 0.45 }, world, 1 / 120)
    return { width, way: path(me) }
  }).sort((a, b) => a.width - b.width)
  assert.ok(round.at(-1).way > round[0].way * 1.12, JSON.stringify(round))
  assert.ok(round[3].way > round[2].way && round[4].way > round[3].way, JSON.stringify(round))
})
test('racing skis are the fastest on a run and the slowest in deep snow', () => {
  const tops = (piste) => SKIS.map((_, i) => ski(slope(0.35, piste), {}, 25, 14, [], i).v.length()),
    racing = SKIS.findIndex((s) => s.id === 'racing'),
    wide = SKIS.findIndex((s) => s.id === 'powder'),
    [run, deep] = [tops(1), tops(0)]
  assert.equal(Math.max(...run), run[racing])
  assert.equal(Math.min(...deep), deep[racing])
  assert.equal(Math.max(...deep), deep[wide])
  assert.ok(deep[wide] > deep[racing] * 1.1 && deep[wide] < Math.min(...run) * 0.9, `${run} and ${deep}`)
})
test('a run, a road and bare rock are not deep', () => {
  const deep = (world) => ski(world, {}, 1, 10).deep
  assert.equal(deep(slope(0.3, 1)), 0)
  assert.equal(deep(slope(0.3, 0.5)), 0)
  assert.equal(deep({ ...powder(0.3), road: () => 1 }), 0)
  assert.equal(deepAt(powder(1.3), 0, 0), 0)
  assert.ok(deep(powder(0.3)) > 0.95)
})
test('deep snow never makes a number that is none', () => {
  for (const speed of [0, 0.001, 30])
    for (const input of [{ turn: 1 }, { back: true }, { tuck: true }, { forward: true, turn: -0.4 }]) {
      const me = ski(powder(0.1), input, 4, speed)
      assert.ok([me.p.x, me.p.y, me.p.z, me.yaw, me.sink, me.rise].every(Number.isFinite), JSON.stringify(input))
      assert.ok(me.sink >= -0.1 && me.sink <= 0.7)
    }
})

// How fast somebody goes after so many seconds from standing still.
const off = (world, input, seconds) => ski(world, { forward: true, ...input }, seconds, 0).v.length()
const hard = { sprint: true }
test('skating off hard gets you going at twice the pace of pushing on', () => {
  const flat = slope(0)
  assert.ok(off(flat, hard, 1) > 4 && off(flat, hard, 1) > 2 * off(flat, {}, 1), `${off(flat, hard, 1)} and ${off(flat, {}, 1)}`)
  assert.ok(
    off(flat, hard, 2) > 8 && off(flat, hard, 2) > 1.8 * off(flat, {}, 2),
    `${off(flat, hard, 2)} and ${off(flat, {}, 2)}`,
  )
  const top = off(flat, hard, 15)
  assert.ok(top > 10 && top < 12, String(top))
  assert.ok(off(slope(0, 0), hard, 15) < top - 1.5, 'and powder holds you back')
})
test('it gets you up a hill slowly, and up a wall not at all', () => {
  const up = off(slope(-0.2), hard, 8)
  assert.ok(up > 3 && up < 7, String(up))
  const me = ski(slope(-1.2), { forward: true, ...hard }, 4, 0)
  assert.ok(me.p.z < 0.5, String(me.p.z))
})
test('it adds nothing to somebody who is fast already, who brakes or who is in the air', () => {
  const same = (input, speed = 14, seconds = 0.5) => {
    const [a, b] = [ski(slope(0), input, seconds, speed), ski(slope(0), { ...input, ...hard }, seconds, speed)]
    assert.ok(Math.abs(a.v.length() - b.v.length()) < 0.02, `${a.v.length()} ${b.v.length()}`)
  }
  same({ forward: true })
  same({ back: true }, 3)
  same({ tuck: true }, 3)
  const world = slope(0),
    me = newSkier(0, 0, world)
  me.p.y = 5
  me.air = true
  me.v.set(0, 0, 3)
  step(me, { ...still, forward: true, ...hard }, world, 1 / 120)
  assert.ok(me.v.z < 3 && me.sprint === 0)
})
test('a button that has grabbed a ski in the air does not skate off with you until it has been let go', () => {
  const world = slope(0),
    me = newSkier(0, 0, world)
  me.p.y = 1.5
  me.air = true
  me.v.set(0, 0, 2)
  const go = (input, seconds) => {
    for (let i = 0; i < seconds * 120; i++) step(me, { ...still, ...input }, world, 1 / 120)
  }
  go({}, 0.1)
  go({ grab: true, sprint: true }, 1.5)
  assert.ok(!me.air && me.sprint < 0.01, String(me.sprint))
  go({}, 0.05)
  go({ grab: true, sprint: true }, 0.5)
  assert.ok(me.sprint > 0.9)
})
test('beside the runs pushing on turns you to where you look first, and then goes there', () => {
  for (const input of [{}, hard])
    for (const to of [60, -90, 170].map((a) => (a * Math.PI) / 180)) {
      const me = ski(slope(0.05), { forward: true, face: to, ...input }, 1.5, 1)
      assert.ok(Math.abs(wrapped(me.yaw - to)) < 0.1, `${me.yaw} and not ${to}`)
    }
  assert.ok(Math.abs(ski(slope(0), { face: 1 }, 2, 1).yaw) < 0.01, 'and somebody who asks for nothing is not turned')
  assert.ok(Math.abs(ski(slope(0), { forward: true }, 2, 1).yaw) < 0.01)
  assert.ok(ski(slope(0), { forward: true, face: 1, turn: -1 }, 1, 1).yaw < -0.3, 'steering counts for more')
  assert.ok(Math.abs(ski(slope(0), { forward: true, face: 1 }, 1, 14).yaw) < 0.05, 'and at speed only the edges turn you')
})
test('whoever stands still and pulls back goes backwards, on anything, and on a slope only when they ask again', () => {
  for (const kind of ['ski', 'board', 'sledge']) {
    const go = (world, input, seconds, speed = 0) => {
      const me = Object.assign(newSkier(0, 0, world), { kind })
      me.v.set(0, 0, speed)
      for (let i = 0; i < seconds * 120; i++) step(me, { ...still, ...input(i / 120) }, world, 1 / 120)
      return me
    }
    const me = go(slope(0), () => ({ back: true }), 3)
    assert.ok(me.p.z < -3 && me.p.z > -6 && Math.abs(me.yaw) < 0.1, `${kind} ${me.p.z} ${me.yaw}`)
    // A board has stopped across, so it goes the way that its tail points.
    const after = go(slope(0), () => ({ back: true }), 8, 5)
    assert.ok(after.v.x * Math.sin(after.yaw) + after.v.z * Math.cos(after.yaw) < -1, `${kind} stops first`)
    assert.ok(go(slope(0), (t) => ({ back: t < 3 }), 7).v.length() < 0.6, `${kind} stops again`)
    assert.ok(go(slope(0.25), () => ({ back: true }), 8, 5).v.z > -0.1, `${kind} holds on a slope`)
    assert.ok(go(slope(0.1), (t) => ({ back: true, turn: t > 1 ? 0.6 : 0 }), 3).yaw > 0.2, `${kind} can turn`)
  }
})
test('letting go is always a jump: down the back of a bump, off one, into a rise and in the middle of a stop', () => {
  const l = (d) => Math.hypot(1, d)
  const ground = (y, d) => ({ height: (x, z) => y(z), normal: (x, z) => [0, 1 / l(d(z)), -d(z) / l(d(z))], piste: () => 1, wall: () => null })
  const waves = ground((z) => -0.25 * z + 0.7 * Math.sin(z / 5), (z) => -0.25 + 0.14 * Math.cos(z / 5)),
    dip = ground((z) => (z < 30 ? -0.3 * z : -9 + 0.2 * (z - 30)), (z) => (z < 30 ? -0.3 : 0.2))
  for (const [world, more] of [[waves, {}], [dip, {}], [waves, { back: true }], [waves, { turn: 1 }]])
    for (const speed of [3, 9, 16])
      for (let at = 40; at < 260; at += 7) {
        const me = newSkier(0, 0, world)
        me.v.set(0, 0, speed)
        let hops = 0,
          down = false,
          crashed = false
        for (let i = 0; i < at + 60 && !hops; i++) {
          const tuck = i > at - 12 && i <= at
          step(me, { ...still, ...more, tuck }, world, 1 / 120, (w) => {
            if (w === 'hop') hops++
            if (w === 'crash') crashed = true
          })
          if (crashed) break
          // In the middle of a real jump there is nothing to jump from.
          if (i === at && me.air && me.p.y - world.height(0, me.p.z) > 0.6) down = true
        }
        assert.ok(hops || down || crashed, `at ${at} with ${speed} m/s and ${JSON.stringify(more)}`)
        if (!hops) continue
        let air = 0
        for (; me.air && air < 5; air += 1 / 120) step(me, { ...still, ...more }, world, 1 / 120)
        assert.ok(air > 0.35, `only ${air} s in the air, at ${at} with ${speed} m/s`)
      }
})
