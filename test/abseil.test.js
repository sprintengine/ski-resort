import './here.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { descend, HIGH, LONG, overEdge, tie } from '../public/abseil.js'
import { back } from '../public/foot.js'
import { joints, tiedAt } from '../public/riders.js'
import { KINDS } from '../public/loadout.js'
import { newSkier } from '../public/ski.js'
import { tight } from '../public/ropework.js'

const DT = 1 / 120
// Ground that goes down towards positive z, as `high` says, and is rock where it is steep.
const land = (high, more) => {
  const height = (x, z) => high(z, x),
    normal = (x, z) => {
      const a = (height(x - 1, z) - height(x + 1, z)) / 2,
        b = (height(x, z - 1) - height(x, z + 1)) / 2,
        l = Math.hypot(a, 1, b)
      return [a / l, 1 / l, b / l]
    }
  return { height, normal, wall: () => null, piste: () => 0, stone: (x, z) => normal(x, z)[1] < 0.72, ...more }
}
// 20 m of snow, a wall as high and as steep as it is asked to be, and snow again.
const wall = (tall, steep = 2.5) => land((z) => (z < 20 ? -0.2 * z : z < 20 + tall / steep ? -4 - steep * (z - 20) : -4 - tall - 0.2 * (z - 20 - tall / steep)))
const walker = (world, z = 17, x = 0) => {
  const me = newSkier(x, z, world)
  me.v.set(0, 0, 0)
  return Object.assign(me, { afoot: true, foot: 1, yaw: 0 })
}
const goes = (me, world, ask, secs, heard) => {
  let t = 0
  for (; t < secs && me.rope; t += DT) descend(me, ask, world, DT, heard)
  return t
}

test('a rope is offered above a wall and nowhere else', () => {
  assert.ok(overEdge(walker(wall(30)), wall(30)).sheer)
  assert.equal(overEdge(walker(wall(30), 5), wall(30)), null, 'too far from the edge')
  assert.equal(overEdge(walker(wall(HIGH - 2)), wall(HIGH - 2)), null, 'too low')
  assert.equal(overEdge(walker(wall(30, 1)), wall(30, 1)), null, 'anybody can walk there')
  assert.equal(overEdge(walker(wall(30, 1.5)), { ...wall(30, 1.5), piste: () => 1 }), null, 'no wall beside a run')
  assert.equal(overEdge(walker(wall(30)), { ...wall(30), brink: () => true }), null, 'not into a crevasse')
  // Whoever has their skis on can still walk where it is not quite so steep.
  const skier = (world, z) => Object.assign(walker(world, z), { afoot: false, foot: 0 })
  assert.ok(overEdge(skier(wall(30), 18), wall(30)) && !overEdge(skier(wall(30, 1.5), 18), wall(30, 1.5)))
  assert.ok(overEdge(walker(wall(30, 1.5)), wall(30, 1.5)))
})
test('they go down with their face to the wall, and let go of the rope at the foot of it', () => {
  for (const steep of [1.5, 2.5, 8]) {
    const world = wall(30, steep),
      me = walker(world),
      heard = []
    tie(me, overEdge(me, world))
    const t = goes(me, world, { down: 1 }, 60, (what, how) => {
      heard.push(what)
      if (what === 'down') assert.ok(how > 28 && how < 36, `${how} m`)
    })
    assert.ok(!me.rope && me.afoot && t > 8 && t < 40, `${steep}: ${t} s`)
    assert.ok(Math.cos(me.yaw - Math.PI) > 0.95, 'they still face it')
    assert.ok(!heard.includes('kick') && heard.at(-1) === 'down')
    assert.ok(me.p.y === world.height(me.p.x, me.p.z) && me.p.y < -33)
  }
})
test('kicking off is faster, and the rope brings them back to the wall each time', () => {
  const world = wall(45),
    times = [false, true].map((kick) => {
      const me = walker(world)
      let kicks = 0,
        touches = 0,
        most = 0
      tie(me, overEdge(me, world))
      const t = goes(me, world, { down: 1, kick }, 60, (what) => {
        if (what === 'kick') kicks++
        if (what === 'touch') touches++
        most = Math.max(most, me.rope?.off || 0)
      })
      assert.equal(kicks, touches)
      assert.ok(kick ? kicks > 4 : !kicks)
      return t
    })
  assert.ok(times[1] < times[0] * 0.65, `${times}`)
})
test('whoever asks for nothing stays where they are, and nobody goes far to the side', () => {
  const world = wall(50),
    me = walker(world)
  tie(me, overEdge(me, world))
  goes(me, world, { down: 1 }, 14)
  const at = me.p.clone()
  goes(me, world, {}, 5)
  assert.ok(me.p.distanceTo(at) < 0.5)
  goes(me, world, { side: 1 }, 60)
  assert.ok(me.p.x > 3 && me.p.x < 60, `${me.p.x}`)
  const x = me.p.x
  goes(me, world, { side: -1 }, 5)
  assert.ok(me.p.x < x - 3, 'and they come back')
})
test('they can climb back up to where they began', () => {
  const world = wall(40),
    me = walker(world)
  tie(me, overEdge(me, world))
  goes(me, world, { down: 1 }, 12)
  assert.ok(me.p.y < -10)
  goes(me, world, { down: -1 }, 90)
  assert.ok(!me.rope && me.p.y > -5, `${me.p.y}`)
})
test('on a very high wall they tie another rope and go on', () => {
  const world = wall(200),
    me = walker(world)
  let ties = 0
  tie(me, overEdge(me, world))
  goes(me, world, { down: 1, kick: true }, 120, (what) => (ties += what === 'tied'))
  assert.ok(!me.rope && ties === Math.floor(200 / LONG) && me.p.y < -200, `${ties}`)
})
test('a skier takes their skis off before the rope holds them, and whatever takes them along takes the rope off', () => {
  const world = wall(30),
    me = Object.assign(walker(world, 18), { afoot: false, foot: 0 })
  tie(me, overEdge(me, world))
  goes(me, world, { down: 1 }, 2)
  assert.ok(me.foot > 0 && me.foot < 1 && me.p.z === 18)
  goes(me, world, { down: 1 }, 3)
  assert.ok(me.rope.on === 1 && me.p.z > 18)
  back(me)
  assert.ok(!me.rope && !me.afoot)
})
test('on the rope their boots are on the wall, their hips off it, one hand is on the rope, and nothing jumps', () => {
  for (const kind of KINDS)
    for (const goofy of [false, true])
      for (const rise of [0, 1, 2.5, 4]) {
        const l = Math.hypot(1, rise),
          away = (p) => (p.y - rise * p.z) / l,
          pose = (o) => joints({ carry: 1, goofy, pole: 1, ground: { ahead: Math.min(1, rise), left: 0, long: 1 }, stride: 0.3, ...o }, kind),
          J = pose({ rope: { on: 1, off: 0, rise, to: [0, 3, 1] } }),
          what = `${kind} at ${rise}`
        for (const f of J.foot) assert.ok(away(f) > 0.05 && away(f) < 0.2, `${what}: a boot ${away(f).toFixed(2)} m from the wall`)
        assert.ok(away(J.hip) > 0.5 && away(J.head) > 0.4 && J.chest.y > J.hip.y + 0.3, what)
        for (const i of [0, 1]) assert.ok(J.hipSide[i].distanceTo(J.foot[i]) < 0.935, `${what}: a leg is too long`)
        const tied = tiedAt(rise)
        assert.ok(Math.min(...J.hand.map((h) => h.distanceTo(tied))) < 0.6, what)
        assert.ok(J.skiAt[0].distanceTo(J.chest) < 0.6 && J.skiAt[0].z < J.hip.z, `${what}: it is on their back`)
        for (const change of [(k) => ({ on: Math.max(0.001, k), off: 0 }), (k) => ({ on: 1, off: k })]) {
          let was = null
          for (let k = 0; k <= 1.0001; k += 0.02) {
            const now = pose({ rope: { ...change(k), rise, to: [0, 3, 1] } })
            if (was) for (const n of ['hand', 'foot', 'skiAt']) for (const i of [0, 1]) assert.ok(now[n][i].distanceTo(was[n][i]) < 0.12, `${what}: ${n} jumps at ${k.toFixed(2)}`)
            was = now
          }
        }
      }
})
test('a tight rope is straight where it can be and never goes through the ground', () => {
  const { height } = wall(30),
    pts = tight(height, [0, -2.7, 17], [0, height(0, 28) + 0.6, 28.5])
  assert.ok(pts.length > 2 && pts.length < 10)
  for (let i = 1; i < pts.length; i++)
    for (let k = 0; k <= 1; k += 0.1) {
      const [x, y, z] = pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * k)
      assert.ok(y > height(x, z) - 0.6, `${z}`)
    }
})
