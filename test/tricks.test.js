// Turning over in the air, what the landing makes of it, and what friends are told.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { known } from '../public/buttons.js'
import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { judge, newSkier, slant, step } from '../public/ski.js'
import { labels, whirls } from '../public/pads.js'
import { steer } from '../public/touch.js'
import { hold, moves, MOST, nameOf, SHAPES, shapeFor, timesOf, worth } from '../public/tricks.js'
import { shapeBits, shapeOf } from '../public/flags.js'
import * as flags from '../public/flags.js'
import { hint, jump as jumped, onJump } from '../public/score.js'
import { joints } from '../public/riders.js'
import { ragdoll, stand } from '../public/skier.js'
import { between } from '../public/net.js'
import { fill, TRICKS } from '../public/text.js'

const slope = (fall = 0.25, bump = () => 0) => {
  const l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall + bump(z), normal: () => [0, 1 / l, fall / l], piste: () => 1, wall: () => null }
}
const still = { turn: 0, forward: false, back: false, tuck: false, grab: false, shape: false, quick: '' }
// Crouches, jumps, and does as `how(seconds in the air)` says until a while after the landing.
function jump(how, { world = slope(), speed = 14, seconds = 3, before = {} } = {}) {
  const me = newSkier(0, 0, world),
    heard = []
  me.v.set(0, 0, speed)
  let left = 0,
    over = 0
  for (let i = 0; i < seconds * 120; i++) {
    const t = i / 120
    if (me.air && !left) left = t
    const input = left ? how(t - left, me) : { ...before, tuck: t < 0.5 }
    step(me, { ...still, ...input }, world, 1 / 120, (what, much, why) => heard.push({ what, much, why }))
    over = Math.max(over, Math.abs(me.trick?.flip.at || 0))
    if (heard.some((h) => h.what === 'crash')) break
  }
  return {
    me,
    heard,
    over,
    trick: heard.find((h) => h.what === 'trick')?.why,
    points: heard.find((h) => h.what === 'trick')?.much,
    flown: heard.find((h) => h.what === 'jump'),
  }
}
const during = (from, to, keys) => (t) => (t > from && t < to ? { tuck: true, ...keys } : {})
// A flip that is begun late and let go of at once does not come round in time.
const late = during(0.38, 0.55, { back: true })
test('Space and back in the air is one back flip, on an ordinary hop, and forward is a front flip', () => {
  for (const [keys, flips] of [
    [{ back: true }, 1],
    [{ forward: true }, -1],
  ]) {
    const { trick, heard } = jump(during(0.12, 0.85, keys))
    assert.ok(trick.flips === flips && trick.landing !== 'crash', JSON.stringify(trick))
    assert.ok(!heard.some((h) => h.what === 'crash'))
  }
})
test('left and right spin that way, and a half spin comes round to the front by itself', () => {
  for (const side of [1, -1]) {
    const { me, trick } = jump(during(0.12, 0.8, { turn: side }))
    assert.equal(Math.sign(trick.halves), side)
    assert.ok(Math.abs(Math.sin(me.yaw)) < 0.3 && Math.cos(me.yaw) > 0.9, `ends at ${me.yaw}`)
    assert.ok(me.v.z > 9, `and still goes on: ${me.v.z}`)
  }
})
test('Space alone is a safety, and the grab button with a way is each of the others', () => {
  assert.deepEqual(
    jump(during(0.12, 0.6, {})).trick.held.map((h) => h.shape),
    [1],
  )
  const asks = [
    [{}, 'Safety'],
    [{ forward: true }, 'Nose'],
    [{ back: true }, 'Tail'],
    [{ turn: 0.45 }, 'Mute'],
    [{ turn: -0.45 }, 'Japan'],
    [{ back: true, turn: 1 }, 'Stalefish'],
    [{ forward: true, turn: -0.45 }, 'Truck driver'],
  ]
  for (const [keys, name] of asks) {
    const { trick, over, me } = jump((t) => (t > 0.12 && t < 0.7 ? { grab: true, ...keys } : {}))
    assert.deepEqual(
      trick.held.map((h) => SHAPES[h.shape].name),
      [name],
    )
    assert.ok(!over && !trick.halves && Math.abs(me.yaw) < 0.2, `${name} does not turn anybody`)
  }
  for (const [keys, shape] of [
    [{}, 8],
    [{ forward: true }, 9],
    [{ back: true }, 10],
  ])
    assert.equal(nameOf(jump((t) => (t > 0.12 && t < 0.7 ? { shape: true, ...keys } : {})).trick), SHAPES[shape].name)
})
test('a grab in the middle of a flip leaves it going round, and counts as well', () => {
  const { trick, points } = jump((t) =>
    t > 0.1 && t < 0.4 ? { tuck: true, back: true } : t >= 0.4 && t < 0.85 ? { grab: true, forward: true } : {},
  )
  assert.equal(nameOf(trick), called('{back} + {2}'))
  assert.equal(trick.times, 2)
  assert.equal(points, worth(trick) * (trick.landing === 'clean' ? 1 : 0.5))
})
test('a hand that holds on until the snow comes lets go by itself', () => {
  const { trick, heard } = jump((t) => (t > 0.12 ? { grab: true } : {}))
  assert.equal(trick.landing, 'clean')
  assert.ok(!heard.some((h) => h.what === 'crash'))
})
test('a flip and a spin at once go round on a slant, and one after the other they do not', () => {
  const { trick } = jump(during(0.1, 0.9, { back: true, turn: 1 }))
  assert.ok(trick.off && /^(Cork|Rodeo) \d+$/.test(nameOf(trick)), nameOf(trick))
  assert.ok(!slant(null) && !slant({ off: true, flip: { at: 0 }, spin: { at: 1 } }))
  assert.ok(Math.abs(slant({ off: true, flip: { at: Math.PI * 2 }, spin: { at: 1 } })) < 1e-9, 'level again when it is round')
  assert.ok(slant({ off: true, flip: { at: Math.PI }, spin: { at: 1 } }) < -0.5)
})
test('nobody is turned over who did not press Space again in the air', () => {
  const bumps = slope(0.25, (z) => 0.8 * Math.sin(z / 4))
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const tuck of [false, true])
    for (let i = 0; i < 30; i++) {
      const me = newSkier(0, 0, bumps),
        asks = { ...still, tuck, grab: i % 2 > 0, shape: i % 3 > 1 }
      me.v.set(0, 0, 8 + 12 * rnd())
      for (let j = 0; j < 600; j++) {
        if (j % 30 === 0) Object.assign(asks, { turn: Math.round(rnd() * 2 - 1), forward: rnd() < 0.5, back: rnd() < 0.3 })
        step(me, asks, bumps, 1 / 120)
        assert.equal(me.trick, null)
      }
    }
})
test('what was held since the ground does not turn you, and low air never does', () => {
  assert.equal(jump((t) => ({ forward: true, tuck: t > 0.55 }), { before: { forward: true } }).over, 0)
  assert.equal(jump(() => ({ grab: true }), { before: { grab: true } }).trick, undefined, 'a sprint is not a grab')
  const flat = slope(0),
    me = newSkier(0, 0, flat)
  me.p.y = 0.5
  me.air = true
  me.v.set(0, 0, 14)
  for (let i = 0; i < 60; i++) {
    step(me, { ...still, back: i > 8, turn: i > 8 ? 1 : 0, tuck: i > 8, grab: i > 8 }, flat, 1 / 120)
    assert.ok(!me.trick?.flip.at && !me.trick?.spin.at)
  }
})
test('the trick button soon after the jump takes the way that was held since the ground', () => {
  for (const [keys, flips] of [[{ back: true }, 1], [{ forward: true }, -1]]) {
    const { trick } = jump((t) => ({ ...keys, tuck: t > 0.2 && t < 0.85 }), { before: keys })
    assert.ok(trick?.flips === flips && trick.landing === 'clean', JSON.stringify(trick))
  }
  assert.ok(jump((t) => ({ turn: 1, tuck: t > 0.2 && t < 0.8 }), { before: { turn: 1 } }).trick.halves > 0)
})
// What main.js makes of the stick of a pad.
const pulled = (x, y) => ({ ...steer(x, y), stick: whirls({ x, y }), further: false, sooner: false })
// The stick from `from` to `to` seconds after the jump, and what it was before.
const pulls = (x, y, from, to, { crouch = 0.5, before = [0, 0], world = slope(), hold } = {}) => {
  const me = newSkier(0, 0, world),
    heard = []
  me.v.set(0, 0, 14)
  let left = 0
  for (let i = 0; i < 360 && !heard.some((h) => /jump|crash/.test(h.what)); i++) {
    const t = i / 120
    if (me.air && !left) left = t
    const on = left && t - left > from && t - left < to
    step(me, { ...still, ...pulled(...(on ? [x, y] : left && !hold ? [0, 0] : before)), tuck: t < crouch }, world, 1 / 120, (what, much, why) => heard.push({ what, why }))
  }
  return { me, trick: heard.find((h) => h.what === 'trick')?.why, fell: heard.some((h) => h.what === 'crash') }
}
test('the stick of a pad flips and spins you in a jump without any button, and a flick is enough', () => {
  for (const to of [0.35, 0.6, 2]) {
    assert.equal(pulls(0, 1, 0.15, to).trick?.flips, 1, `back ${to}`)
    assert.equal(pulls(0.2, -1, 0.15, to).trick?.flips, -1, `forward ${to}, a little off straight`)
    assert.ok(pulls(-1, 0, 0.15, to).trick?.halves > 0 && pulls(1, 0.2, 0.15, to).trick?.halves < 0, `sides ${to}`)
  }
  assert.ok(pulls(0.7, 0.7, 0.15, 2).trick.off, 'and between two of them both at once')
})
test('a short press jumps high enough to flip or spin at once, and a flip that does not fit never begins', () => {
  for (const [x, y] of [[0, 1], [0, -1], [1, 0]])
    for (let from = 0.05; from < 0.8; from += 0.05)
      for (const long of [0.15, 0.3, 1])
        for (const crouch of [0.06, 0.2, 0.5]) assert.ok(!pulls(x, y, from, from + long, { crouch }).fell, `${x} ${y} at ${from} for ${long} after ${crouch}`)
  assert.equal(pulls(0, 1, 0.1, 1, { crouch: 0.06 }).trick?.flips, 1)
  assert.ok(pulls(1, 0, 0.1, 1, { crouch: 0.06 }).trick?.halves)
})
test('a stick that has been pushed since the snow, or only a little, turns nobody over, and neither does a bump', () => {
  assert.equal(pulls(0, -1, 0, 2, { before: [0, -1], hold: true }).trick, undefined)
  assert.equal(pulls(0, 0.5, 0.15, 2).trick, undefined)
  const world = slope(),
    me = newSkier(0, 0, world)
  me.p.y = 4
  me.air = true
  me.v.set(0, 0, 14)
  for (let i = 0; i < 60; i++) step(me, { ...still, ...pulled(0, i > 8 ? 1 : 0) }, world, 1 / 120)
  assert.ok(me.air && !me.trick)
})
test('the triggers of a pad say how far you fly', () => {
  const far = (o) => {
    const me = newSkier(0, 0, slope())
    me.v.set(0, 0, 14)
    for (let i = 0; i < 400; i++) {
      if (i > 70 && !me.air) break
      step(me, { ...still, ...pulled(0, 0), tuck: i < 60, ...(i > 70 && o) }, slope(), 1 / 120)
    }
    return me.p.z
  }
  assert.ok(far({ further: true }) > far({}) + 1 && far({ sooner: true, back: true }) < far({}) - 1)
})
test('landing on your head is a fall, a little off is sketchy, and level is clean', () => {
  const v = new THREE.Vector3(0, -4, 12),
    land = (at, yaw = 0, spin = 0) => judge({ flip: { at }, spin: { at: spin }, off: false, held: [] }, yaw, v, 5)
  assert.equal(land(6.2).landing, 'clean')
  assert.equal(land(5.6).landing, 'sketchy')
  assert.equal(land(4).landing, 'crash')
  assert.equal(land(0), null)
  assert.equal(land(0, Math.PI / 2, 2).landing, 'crash')
  assert.ok(land(0, 3.1, 3.1).backward)
  const { heard } = jump(late)
  assert.ok(heard.some((h) => h.what === 'crash' && h.why === 'trick'))
})
// The name of a trick in the words of text.js: '{back} + {2}' is a back flip and the second grab. A name begins with a capital letter.
const called = (text, n) => {
  const name = fill(fill(text, { ...TRICKS.words, ...Object.fromEntries(SHAPES.map((s, i) => [i, s?.name])) }), { n }).toLowerCase()
  return name[0].toUpperCase() + name.slice(1)
}
const made = (flips, halves, held = [], off = false) => ({
  flips,
  halves,
  off,
  held: held.map(([shape, time = 0.5]) => ({ shape, time })),
})
test('several tricks in one jump are worth two, three, four and at most five times as much', () => {
  const alone = worth(made(1, 0))
  assert.equal(timesOf(made(1, 0)), 1)
  assert.equal(worth(made(2, 0)), 2 * 2 * alone)
  const whole = made(1, 2, [[2], [4]])
  assert.equal(timesOf(whole), 4)
  const apart = worth(made(1, 0)) + worth(made(0, 2)) + worth(made(0, 0, [[2]])) + worth(made(0, 0, [[4]]))
  assert.equal(worth(whole), 4 * apart)
  assert.equal(timesOf(made(3, 4, [[2], [4], [8]])), MOST)
  assert.equal(MOST, 5)
  // One jump has nothing to do with the one before it.
  const got = [],
    world = slope(0.3),
    me = newSkier(0, 0, world)
  me.v.set(0, 0, 12)
  let at = 0
  for (let i = 0; i < 120 * 6; i++) {
    at = me.air ? at + 1 / 120 : 0
    const spin = at > 0.12 && at < 0.8
    step(
      me,
      { ...still, tuck: me.air ? spin : i % 120 < 60, turn: spin ? 1 : 0 },
      world,
      1 / 120,
      (w, h, c) => w === 'trick' && got.push(c.times),
    )
  }
  assert.deepEqual(got.slice(0, 3), [1, 1, 1])
})
test('a fall loses everything, whatever it was that they ran into', () => {
  const all = [jump(late)]
  // A tree in the way of someone who has a grab already.
  const tree = { ...slope(), wall: (p) => (p.z > 18 ? new THREE.Vector3(0, 0, -1) : null) }
  all.push(jump((t) => (t > 0.1 ? { grab: true } : {}), { world: tree }))
  for (const { heard } of all) {
    const names = heard.map((h) => h.what)
    assert.equal(names.filter((n) => n === 'crash').length, 1)
    const trick = heard.find((h) => h.what === 'trick')
    assert.ok(trick.much === 0 && trick.why.landing === 'crash')
    const end = heard.find((h) => h.what === 'jump').why
    assert.ok(!end.landed && end.points === 0)
  }
  const lost = all[1].trick
  assert.equal(lost.lost, worth(lost))
  assert.ok(lost.lost > 0, 'and they are told how much it was')
})
test('a sketchy landing keeps half', () => {
  const v = new THREE.Vector3(0, -4, 12)
  assert.equal(judge({ flip: { at: 5.7 }, spin: { at: 0 }, held: [] }, 0, v, 5).landing, 'sketchy')
  const found = [0.25, 0.3, 0.35, 0.4]
    .map((from) => jump(during(from, from + 0.25, { back: true })))
    .find((j) => j.trick?.landing === 'sketchy')
  assert.equal(found.points, Math.round(worth(found.trick) / 10) * 5)
})
test('every jump is told of once, with how far, how high and how long it was', () => {
  const { flown, heard } = jump(() => ({}))
  assert.equal(heard.filter((h) => h.what === 'jump').length, 1)
  assert.ok(flown.much > 10 && flown.much < 25, String(flown.much))
  assert.ok(flown.why.landed && flown.why.points === 0)
  assert.ok(flown.why.air > 0.8 && flown.why.height > 0.8 && flown.why.height < 3, JSON.stringify(flown.why))
})
test('tricks have the names that skiers give them', () => {
  assert.equal(nameOf(made(2, 0)), called(fill(TRICKS.times[2], { trick: '{back}' })))
  assert.equal(nameOf(made(-1, 0)), called('{front}'))
  assert.equal(nameOf(made(0, -1, [[3]])), called('{right} + {3}', 180))
  assert.equal(nameOf(made(0, 4)), called('{left}', 720))
  assert.equal(nameOf(made(0, 0, [[1]])), fill(TRICKS.grab, { name: SHAPES[1].name }))
  assert.equal(nameOf(made(0, 0, [[9]])), SHAPES[9].name)
  assert.equal(nameOf(made(1, 2, [], true)), called('{cork}', 720))
  assert.equal(nameOf(made(2, -2, [], true)), called(fill(TRICKS.times[2], { trick: '{cork}' }), 1080))
  assert.equal(nameOf(made(1, 1, [], true)), called('{rodeo}', 540))
  assert.equal(nameOf(made(-1, 2, [[6]], true)), called('{misty} + {6}', 720))
  assert.equal(nameOf(made(1, 2)), called('{back} + {left}', 360))
  assert.equal(nameOf(made(0, 0)), '')
})
test('the list names every trick once, with what to press', () => {
  const all = moves().flatMap((g) => g.moves)
  assert.equal(new Set(all.map((m) => m.id)).size, all.length)
  for (const m of all)
    assert.ok(m.name && m.what && (m.points > 0 || ['far', 'near'].includes(m.id)) && m.keys.length && m.pad.length && m.touch.length, JSON.stringify(m))
  assert.deepEqual(all.find((m) => m.name === SHAPES[2].name).pad, ['lb', 'lsUp'])
  for (const kind of ['ski', 'board', 'sledge']) for (const m of moves(kind).flatMap((g) => g.moves)) assert.ok(m.pad.every(known), m.id)
  for (const s of SHAPES.slice(1)) assert.ok(all.some((m) => m.name === s.name))
  for (const g of [true, false])
    for (const forward of [true, false])
      for (const back of [true, false])
        for (const side of [-1, 0, 1]) assert.ok(SHAPES[shapeFor({ grab: g, shape: !g, forward, back, side })])
})
test('no two flags share a bit, and a shape comes back as it was sent', () => {
  const one = Object.values(flags).filter((v) => typeof v === 'number')
  let all = shapeBits(15)
  for (const bit of one) {
    assert.equal(all & bit, 0)
    all |= bit
  }
  for (let i = 0; i < 16; i++) assert.equal(shapeOf(shapeBits(i) | one.reduce((a, b) => a | b)), i)
})
test('a hand lets go of one grab before it takes the next', () => {
  const look = { grab: 0, grip: 1 }
  for (let i = 0; i < 40; i++) hold(look, 1, 1 / 60)
  assert.ok(look.grab > 0.95)
  let low = 1
  for (let i = 0; i < 40; i++) {
    const was = look.grip
    hold(look, 2, 1 / 60)
    if (look.grip !== was) low = look.grab
  }
  assert.ok(low < 0.2 && look.grip === 2 && look.grab > 0.9)
})
test('a flip goes round the middle of the body, and a hand reaches the ski in a grab', () => {
  const o = new THREE.Object3D(),
    up = new THREE.Vector3(0, 1, 0)
  stand(o, new THREE.Vector3(0, 10, 0), up, 0, 0, { flip: Math.PI / 2 })
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion).z < -0.99, 'a back flip begins with the head going back')
  stand(o, new THREE.Vector3(0, 10, 0), up, 0, 0, { flip: Math.PI })
  assert.ok(Math.abs(o.position.y - 11.5) < 1e-6)
  SHAPES.forEach((s, grip) => {
    if (!s) return
    for (const crouch of [0, 0.95])
      for (const grab of [0.3, 0.7, 1]) {
        const J = joints({ crouch, air: 1, grab, grip })
        for (const i of [0, 1]) {
          assert.ok(J.hand[i].distanceTo(J.shoulder[i]) < 0.62, `${s.name} arm ${J.hand[i].distanceTo(J.shoulder[i])}`)
          assert.ok(J.hipSide[i].distanceTo(J.foot[i]) < 0.92, `${s.name} leg`)
          for (const k in J)
            for (const v of [J[k]].flat()) assert.ok(!v.toArray || v.toArray().every(Number.isFinite), `${s.name} ${k}`)
        }
      }
    const J = joints({ crouch: 0.5, air: 1, grab: 1, grip })
    s.hands.forEach((h, i) => {
      if (h.along === undefined) return
      const away = J.hand[i].clone().sub(J.skiAt[h.ski])
      away.addScaledVector(J.skiDir[h.ski], -away.dot(J.skiDir[h.ski]))
      assert.ok(away.length() < 0.08, `${s.name} holds the ski`)
    })
  })
})
test('someone who lands on their head is not shot out of the snow', () => {
  const o = new THREE.Object3D()
  stand(o, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 0, 0, { flip: 2.6 })
  o.show = () => {}
  const doll = ragdoll(o, new THREE.Vector3(0, -4, 12), { height: () => 0, wall: () => null }, false, 7)
  let top = 0
  for (let i = 0; i < 240; i++) {
    doll.step(1 / 120)
    top = Math.max(top, doll.hip.y)
  }
  assert.ok(top < 2.6, `${top}`)
})
test('a flip that begins between two reports is not blended with the strides', () => {
  const s = (stride, flags) => [0, 0, 0, 0, 0, 0, 0, stride, 0, flags]
  assert.equal(
    between(
      [
        { t: 0, s: s(37, 4) },
        { t: 66, s: s(0.4, 260) },
      ],
      193,
    )[7],
    0.4,
  )
  assert.ok(
    Math.abs(
      between(
        [
          { t: 0, s: s(1, 260) },
          { t: 66, s: s(2, 260) },
        ],
        193,
      )[7] - 1.5,
    ) < 1e-9,
  )
})
test('whoever listens is told of every jump until they stop', () => {
  const heard = [],
    stop = onJump((j) => heard.push(j)),
    about = { height: 2, air: 1.1, points: 0, landed: true }
  jumped(18, about)
  stop()
  jumped(19, about)
  assert.deepEqual(heard, [{ distance: 18, ...about }])
})
test('someone who jumps high and does nothing is told how, three times and no more', () => {
  assert.equal(hint(0.5), null)
  const words = hint(1)
  assert.match(words('keys', {}), /Space/)
  assert.match(words('pad', labels('DualSense')), /aria-label="left stick down"/)
  assert.match(words('touch', {}), /Trick/)
  assert.ok(hint(1) && hint(1) && !hint(1))
})
test('a flip comes round for people who are not exact', () => {
  // Whoever holds on until the snow comes, and lets go some time after it.
  for (const from of [0.1, 0.2, 0.3])
    for (const fall of [0.1, 0.25, 0.4]) {
      const { trick } = jump((t, me) => (t > from && me.air ? { tuck: true, back: true } : {}), { world: slope(fall) })
      assert.ok(trick.flips === 1 && trick.landing === 'clean', `from ${from} on ${fall}: ${JSON.stringify(trick)}`)
    }
  // And whoever lets go much too early.
  for (const from of [0.1, 0.2])
    for (const time of [0.25, 0.35, 0.5]) {
      const { trick } = jump(during(from, from + time, { back: true }))
      assert.ok(trick.flips === 1 && trick.landing !== 'crash', `from ${from} for ${time}: ${JSON.stringify(trick)}`)
    }
})
test('the way may be pressed a moment before the jump', () => {
  for (const [keys, is] of [
    [{ back: true }, (t) => t.flips === 1],
    [{ turn: 1 }, (t) => t.halves > 0],
  ]) {
    const me = newSkier(0, 0, slope()),
      heard = []
    me.v.set(0, 0, 14)
    let left = 0
    for (let i = 0; i < 240 && !heard.length; i++) {
      const t = i / 120
      if (me.air && !left) left = t
      const again = left > 0 && t - left > 0.15
      step(me, { ...still, ...(t > 0.3 ? keys : {}), tuck: t < 0.5 || again }, slope(), 1 / 120, (w, h, c) => w === 'trick' && heard.push(c))
    }
    assert.ok(is(heard[0]), JSON.stringify(heard[0]))
  }
})
test('letting go just after a flip stands you up, and a crouch after that is a hop again', () => {
  const run = (after) => {
    const me = newSkier(0, 0, slope()),
      heard = []
    me.v.set(0, 0, 14)
    let left = 0,
      down = 0
    for (let i = 0; i < 400; i++) {
      const t = i / 120
      if (me.air && !left) left = t
      if (left && !me.air && !down) down = t
      const on = left ? t - left > 0.12 && (!down || t - down < after) : t < 0.5
      step(me, { ...still, back: on && !!left && !down, tuck: on }, slope(), 1 / 120, (w) => heard.push(w))
    }
    return heard.filter((w) => w === 'hop').length
  }
  assert.equal(run(0.15), 1)
  assert.equal(run(0.8), 2)
})
test('someone who only pulls up their knees in the air skis just as if there were no tricks', () => {
  // Later than half a second after the jump, because before that it takes the way that they steer. `kept` is what makes a button that was held since the ground mean nothing, so this is the same jump without any trick.
  for (const speed of [8, 14, 20])
    for (const drop of [0, 6]) {
      const world = slope(0.25, (z) => -drop * Math.min(1, Math.max(0, (z - speed * 0.5) / 6))),
        ways = [false, true].map((plain) => {
          const me = newSkier(0, 0, world)
          me.v.set(0, 0, speed)
          for (let i = 0; i < 300; i++) {
            const t = i / 120
            if (plain && me.kept) me.kept.tuck = true
            step(me, { ...still, tuck: t < 0.5 || (t > 1.05 && t < 1.9), turn: 0.45, forward: true }, world, 1 / 120)
          }
          return me
        })
      assert.ok(ways[0].p.distanceTo(ways[1].p) < 1e-9 && ways[0].v.distanceTo(ways[1].v) < 1e-9, `${speed} ${drop}`)
      assert.equal(ways[0].wobble, 0)
    }
})
// Two quick pushes forward in the air, the first of them `from` seconds after the jump.
const twice = (from) => (t) => ({ about: Math.abs(t - from) < 0.005 })
const behind = (me) => Math.cos(me.yaw - Math.atan2(me.v.x, me.v.z)) < -0.8
test('forward twice in the air turns you to ski backwards, on anything, and again turns you back', () => {
  for (const kind of ['ski', 'board', 'sledge']) {
    const world = slope(),
      me = newSkier(0, 0, world, kind),
      made = []
    me.v.set(0, 0, 14)
    let jumps = 0
    const hop = () => {
      jumps++
      let up = 0
      for (let i = 0; i < 300; i++) {
        up = me.air ? up + 1 / 120 : up
        step(me, { ...still, tuck: i < 40, about: me.air && Math.abs(up - 0.25) < 0.005 }, world, 1 / 120, (w, h, c) => {
          assert.notEqual(w, 'crash', `${kind}, jump ${jumps}`)
          if (w === 'trick') made.push(c)
        })
      }
    }
    hop()
    assert.ok(me.fakie && behind(me) && me.v.length() > 8, `${kind} goes on backwards`)
    hop()
    assert.ok(!me.fakie && !behind(me) && me.v.length() > 8, `${kind} goes on forwards`)
    assert.deepEqual(made.map((m) => [Math.abs(m.halves), m.landing]), [[1, 'clean'], [1, 'clean']])
  }
})
test('a half spin with the trick button is skied away backwards too, and a bump does not turn you round', () => {
  const { me } = jump((t, me) => (me.air && t > 0.45 ? { tuck: true, turn: 1 } : {}))
  assert.ok(me.fakie && behind(me), String(me.yaw))
  const bumps = slope(0.25, (z) => 0.4 * Math.sin(z / 4))
  let flew = 0
  for (let i = 0; i < 480; i++) {
    step(me, still, bumps, 1 / 120)
    flew += me.air
    assert.ok(me.fakie)
  }
  assert.ok(flew > 20)
})
test('backwards the keys still turn you to the same side, and somebody who gets slow comes round to the front', () => {
  for (const side of [1, -1]) {
    const world = slope(),
      { me } = jump(twice(0.15), { world })
    const way = () => Math.atan2(me.v.x, me.v.z),
      was = way()
    for (let i = 0; i < 90; i++) step(me, { ...still, turn: 0.45 * side }, world, 1 / 120)
    assert.ok((way() - was) * side > 0.2 && me.fakie, `${way() - was}`)
    for (let i = 0; i < 1200 && me.v.length() > 0.2; i++) step(me, { ...still, back: true }, world, 1 / 120)
    for (let i = 0; i < 60; i++) step(me, { ...still, back: true }, world, 1 / 120)
    assert.ok(!me.fakie && Math.cos(me.yaw) > 0.3, `faces down the hill again: ${me.yaw}`)
  }
})
test('whoever steers themselves across the way that they fly catches an edge, but not with a small turn or a stop', () => {
  const steers = (turn, more) => jump(() => ({ turn, ...more })).heard.find((h) => h.what === 'crash')?.why
  assert.equal(steers(1), 'edge')
  assert.equal(steers(0.45), undefined)
  assert.equal(steers(1, { back: true }), undefined)
})
