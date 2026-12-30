import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FEELS, LIVE, stronger } from '../public/feels.js'
import { choose } from '../public/areas.js'
import { SNOW } from '../public/conditions.js'
import { newSkier, step, TURNS } from '../public/ski.js'
import { keyed, stickTo, steer } from '../public/touch.js'
import { open } from '../public/world.js'
import { goes, measure, plain, ride } from '../tools/turns.js'

const at50 = Object.fromEntries(Object.keys(FEELS).map((f) => [f, measure(f, { speeds: [50] })[0]]))
test('the first one is the game as it was, and the live one is what the game gives every skier', () => {
  assert.equal(Object.keys(FEELS)[0], 'now')
  assert.equal(FEELS.now.ride, null)
  assert.equal(FEELS[LIVE].ride, TURNS)
  assert.match(readFileSync(new URL('../public/main.js', import.meta.url), 'utf8'), /newSkier\(start\.x, [^\n]*feel: TURNS/)
  for (const file of ['ski.js', 'main.js']) assert.ok(!readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8').includes("from './feels.js'"), `${file} is public and must not need it`)
})
test('every other one turns sooner than before when the stick is held, and loses less speed', () => {
  for (const [f, { hold, swap }] of Object.entries(at50)) {
    if (f === 'now') continue
    assert.ok(hold.skier < at50.now.hold.skier / 2, `${f}: ${hold.skier}`)
    assert.ok(swap.skier < at50.now.swap.skier / 2, `${f}: ${swap.skier}`)
    assert.ok(hold.left > at50.now.hold.left, `${f}: ${hold.left}`)
  }
})
test('the brake whips the skis round where a feel says so, and still stops whoever holds on to it', () => {
  const { riders, both, sooner } = at50
  assert.ok(riders.dab.turned > riders.dab.without + 25, JSON.stringify(riders.dab))
  assert.ok(both.dab.turned > sooner.dab.without)
  for (const [f, { hard, plough }] of Object.entries(at50)) assert.ok(hard.time < 2 && plough.time < 4, f)
  // It does not matter whether the brake or the stick comes first.
  const turned = (stick, brake) => goes(ride('riders', plain(), { seconds: 1, hands: (t) => ({ x: t > stick ? -1 : 0, brake: t > brake && t < 0.6 }) }))
  assert.ok(turned(0.1, 0) > 1 && turned(0, 0.1) > 1, `${turned(0.1, 0)} ${turned(0, 0.1)}`)
})
test('whoever goes on holding ends up across the hill, on either side, and nobody falls', () => {
  for (const f of Object.keys(FEELS).slice(1))
    for (const x of [-1, 1])
      for (const speed of [6, 14, 25]) {
        const me = ride(f, plain({ slope: 20 }), { speed, seconds: 6, hands: () => ({ x }) })
        assert.equal(me.fell, '')
        assert.ok(goes(me) * -x > 1.2 && goes(me) * -x < 1.7, `${f} ${x} ${speed}: ${goes(me)}`)
      }
})
test('in deep snow they lean into a round turn, and nothing jerks the skis round', () => {
  // The most that they are turned in a second, once they have come up out of the snow. The turn or the brake begins after a second.
  const most = (snow, hands) => {
    let was = 0,
      fast = 0
    ride(LIVE, plain({ slope: 20, snow }), { speed: 11, seconds: 4, hands: (t) => (t < 1 ? {} : hands(t - 1)), each(me) {
      fast = Math.max(fast, Math.abs(me.yaw - was) * 120)
      was = me.yaw
    } })
    return fast
  }
  const hold = () => ({ x: -1 }),
    dab = (t) => ({ x: -1, brake: t > 0.4 && t < 0.8 })
  assert.ok(most('deep', hold) < 0.7 * most('groomed', hold), `${most('deep', hold)} ${most('groomed', hold)}`)
  assert.ok(most('deep', dab) < 0.7 * most('groomed', dab), `${most('deep', dab)} ${most('groomed', dab)}`)
})
test('a board and a sledge turn as ever', () => {
  for (const kind of ['board', 'sledge']) {
    const [a, b] = [undefined, TURNS].map((feel) => {
      const me = Object.assign(newSkier(0, 0, plain(), kind), { feel })
      me.v.set(0, 0, 12)
      for (let i = 0; i < 300; i++) step(me, { turn: 1, back: i > 100 && i < 140, forward: false, tuck: false }, plain(), 1 / 120)
      return [me.p.x, me.p.z, me.yaw]
    })
    assert.deepEqual(a, b, kind)
  }
})
test('they can be made sharper and softer', () => {
  assert.equal(stronger(null, 1.5), null)
  const { ride: r } = FEELS.both,
    more = stronger(r, 1.5)
  assert.ok(more.turn.bite > r.turn.bite && more.brake.rate > r.brake.rate && more.brake.last === r.brake.last)
  assert.ok(stronger(r, 0.5).turn.lead < r.turn.lead)
})
test('what is an imitation of another game says where it comes from', () => {
  for (const { name, from } of Object.values(FEELS)) assert.equal(/style$/.test(name), !!from, name)
})
choose('test')
const { apart, levels, make, RUNS, START, tidy } = await import('../public/slope.js')
test('among moguls nobody goes round in a circle, however they turn and brake', () => {
  const world = apart(open({ ...make({ slope: 20, bumps: 'moguls' }), runs: RUNS }))
  world.snow = { ...SNOW.good }
  world.freeze = levels(tidy(), world.snow).cold
  const hands = { held: () => [1, true], late: (t) => [1, t > 0.6], dabs: (t) => [1, t % 1.2 > 0.7], swings: (t) => [t % 2.4 < 1.2 ? 1 : -1, t % 1.2 > 0.4] }
  for (const [f, { ride }] of Object.entries(FEELS))
    for (const [how, does] of Object.entries(hands))
      for (let k = 0; k < 8; k++) {
        const me = Object.assign(newSkier(START.x - 20 + k * 4, START.z + 120 + k * 2, world), { feel: ride })
        me.v.set(0, 0, 8 + (k % 3) * 3)
        let round = 0,
          fell = false
        for (let i = 0; i < 600 && !fell; i++) {
          const [turn, back] = does(i / 120),
            was = me.yaw
          step(me, { turn, back, forward: false, tuck: false }, world, 1 / 120, (what) => (fell ||= what === 'crash'))
          round += Math.atan2(Math.sin(me.yaw - was), Math.cos(me.yaw - was))
          assert.ok(Math.abs(round) < 2.8, `${f}, ${how}, ${k}: ${round}`)
        }
      }
})
test('whoever pushes on can turn up the hill and climb it, but not go round in a circle', () => {
  const world = plain({ slope: 14 }),
    // Skis for eight seconds, and answers how far round they came at most and how many metres they climbed.
    goes = (speed, yaw, wish) => {
      const me = Object.assign(newSkier(0, 0, world), { feel: TURNS, yaw })
      me.v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
      let was = yaw,
        round = yaw,
        most = yaw,
        low = 0
      for (let i = 0; i < 960; i++) {
        step(me, { tuck: false, ...wish(me) }, world, 1 / 120)
        round += Math.atan2(Math.sin(me.yaw - was), Math.cos(me.yaw - was))
        was = me.yaw
        most = Math.max(most, round)
        low = Math.min(low, me.p.y)
      }
      return { most, up: me.p.y - low }
    }
  for (const [speed, yaw] of [[14, 0], [5, 1.4], [0, 1.5]])
    for (const [how, wish] of Object.entries({ stick: () => ({ turn: 1, forward: true }), screen: (me) => keyed({ x: 0, y: -1 }, false, Math.PI - 0.05, me.yaw) })) {
      const { most, up } = goes(speed, yaw, wish)
      assert.ok(most > 2.6 && most < 3.4 && up > 1, `${how} at ${speed}: ${most} ${up}`)
    }
  assert.ok(goes(14, 0, () => ({ turn: 1 })).most < 1.7, 'holding a turn alone still ends across the hill')
  assert.ok(goes(14, 0, () => ({ turn: 1, forward: true, back: true })).most < 1.7, 'and so does a brake')
})
test('on a road along the hill they can turn up the bank as well as down it, and brake there', () => {
  // The bank is on their left. The way down the hill is far to the right of the road, so they are across the hill already.
  for (const [bank, along] of [[0.12, 0.1], [0.35, 0.08], [0.2, 0.2]]) {
    const l = Math.hypot(1, bank, along),
      world = { height: (x, z) => x * bank - z * along, normal: () => [-bank / l, 1 / l, along / l], piste: () => 1, ice: () => 0, wall: () => null }
    for (const speed of [3, 8, 15])
      for (const wish of [{ turn: 1 }, { turn: 0.45 }, { turn: 1, forward: true }, { turn: 1, back: true }]) {
        const me = Object.assign(newSkier(0, 0, world), { feel: TURNS })
        me.v.set(0, -along * speed, speed)
        let most = 0,
          was = 0,
          round = 0
        for (let i = 0; i < 600; i++) {
          step(me, { tuck: false, ...wish }, world, 1 / 120)
          round += Math.atan2(Math.sin(me.yaw - was), Math.cos(me.yaw - was))
          was = me.yaw
          most = Math.max(most, round)
        }
        assert.ok(most > 1.2 && most < 2.8, `${bank} ${along} ${speed} ${JSON.stringify(wish)}: ${most}`)
      }
  }
})
test('a stick that points turns them until they go that way and no further, and does not turn them back up the hill', () => {
  const world = plain()
  for (const [x, y, to] of [[-0.7, -0.7, Math.PI / 4], [0.5, -0.87, -Math.PI / 6], [-0.8, 0.6, Math.PI / 2]]) {
    const me = Object.assign(newSkier(0, 0, world), { feel: FEELS.point.ride })
    me.v.set(0, 0, 14)
    for (let i = 0; i < 400; i++) step(me, { ...steer(0, 0), tuck: false, ...stickTo({ x, y }, 0, me.yaw) }, world, 1 / 120)
    assert.ok(Math.abs(goes(me) - to) < 0.2, `${x} ${y}: ${goes(me)}`)
  }
  assert.ok(stickTo({ x: 0.1, y: 0.9 }, 0, 0).back && stickTo({ x: 1, y: 0, brake: true }, 0, 0).back)
  assert.ok(!stickTo({ x: 0.8, y: 0.6 }, 0, 0).back)
})
test('S with A or D turns across the hill and not back up it, and A never turns them to the right after that', () => {
  for (const [x, side] of [[-1, 1], [1, -1]])
    for (let yaw = 0; yaw < 1.5; yaw += 0.1) {
      const to = keyed({ x: x * 0.7, y: 0.7 }, true, 0, yaw * side)
      assert.ok(to.back && !to.round && !to.forward && to.turn * side > 0, `${x} ${yaw}`)
    }
  assert.ok(Math.abs(keyed({ x: -0.7, y: 0.7 }, true, 0, Math.PI / 2).turn) < 0.01, 'and there it is done')
})
