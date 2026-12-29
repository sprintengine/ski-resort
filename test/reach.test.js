// How far a jump goes: forward spreads out and flies further, back tucks in and lands sooner, and neither gets in the way of anything else.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newSkier, step } from '../public/ski.js'
import { joints } from '../public/riders.js'
import { reached, reachHint } from '../public/score.js'

const slope = (fall = 0.25) => {
  const l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => 1, wall: () => null }
}
const still = { turn: 0, forward: false, back: false, tuck: false, grab: false, shape: false, about: false, quick: '' }
// A crouched hop, and `how(seconds since the snow, me)` from then on, for a second after the landing.
function jump(how, { speed = 14, fall = 0.25, kind = 'ski', before = {} } = {}) {
  const world = slope(fall),
    me = newSkier(0, 0, world),
    o = { crash: '', most: 0, least: 0, after: [], falls: [] }
  me.kind = kind
  me.v.set(0, 0, speed)
  let left = 0
  for (let i = 0; i < 4 * 120 && o.after.length < 120; i++) {
    const t = i / 120
    if (me.air && !left) left = t
    const vy = me.v.y
    step(me, { ...still, ...(left ? how(t - left, me) : { ...before, tuck: t < 0.5 }) }, world, 1 / 120, (what, much, why) => {
      if (what === 'crash') o.crash = why
      if (what === 'jump') Object.assign(o, { far: much, air: why.air })
      if (what === 'trick') o.trick = why
    })
    if (me.air && me.airTime > 0.05) o.falls.push((vy - me.v.y) * 120)
    o.most = Math.max(o.most, me.reach)
    o.least = Math.min(o.least, me.reach)
    if (o.far) o.after.push(me.v.length())
  }
  return o
}
const held = (keys, from = 0.15) => (t) => (t > from ? keys : {})
const KINDS = ['ski', 'board', 'sledge']

test('forward flies further and back lands sooner, whatever they ride', () => {
  for (const kind of KINDS)
    for (const speed of [12, 20]) {
      const [near, plain, far] = [{ back: true }, {}, { forward: true }].map((keys) => jump(held(keys), { kind, speed }))
      assert.ok(far.far > plain.far * 1.08 && far.far < plain.far * 1.35, `${kind}: ${far.far} and ${plain.far}`)
      assert.ok(near.far < plain.far * 0.92 && near.far > plain.far * 0.6, `${kind}: ${near.far} and ${plain.far}`)
      assert.ok(!far.crash && !near.crash)
    }
})
test('what was held before the jump changes nothing until it is let go once', () => {
  for (const key of ['forward', 'back']) {
    const keys = { [key]: true }
    assert.deepEqual([jump(() => keys, { before: keys }).most, jump(() => keys, { before: keys }).least], [0, 0], key)
    const again = jump((t) => (t > 0.1 && t < 0.2 ? {} : keys), { before: keys })
    assert.ok(Math.max(again.most, -again.least) > 0.9, key)
  }
})
test('a trick has the way to itself, and what steered it does nothing afterwards', () => {
  for (const key of ['forward', 'back']) {
    const o = jump((t) => (t > 0.1 ? { tuck: t < 0.85, [key]: true } : {}))
    assert.equal(Math.abs(o.trick.flips), 1)
    assert.ok(o.most < 1e-9 && o.least > -1e-9, key)
    const grab = jump((t) => (t > 0.1 ? { grab: t < 0.6, [key]: true } : {}))
    assert.ok(grab.most < 1e-9 && grab.least > -1e-9, key)
  }
  const flip = jump((t) => (t > 0.1 ? { forward: true, tuck: t > 0.2 && t < 0.95 } : {}))
  assert.ok(flip.trick.flips === -1 && !flip.crash, 'and a flip still begins out of it')
})
test('a half turn still comes from pushing forward twice', () => {
  const o = jump((t) => ({ forward: (t > 0.1 && t < 0.18) || t > 0.26, about: t > 0.26 && t < 0.27 }))
  assert.equal(Math.abs(o.trick.halves), 1)
  assert.ok(!o.crash)
})
test('landing sooner costs no speed, but back that is held on brakes', () => {
  const plain = jump(() => ({})),
    near = jump(held({ back: true }))
  assert.ok(near.after[24] > plain.after[24] - 0.6, `${near.after[24]} and ${plain.after[24]}`)
  assert.ok(near.after[119] < plain.after[119] - 2, `${near.after[119]} and ${plain.after[119]}`)
})
test('a drop that could be landed can still be landed when they come down sooner', () => {
  for (const kind of KINDS)
    for (let high = 1; high < 14; high++) {
      const land = (back) => {
        const world = { height: (x, z) => (z < 10 ? high : 0) - z * 0.3, normal: () => [0, 0.958, 0.287], piste: () => 1, wall: () => null },
          me = newSkier(0, 0, world)
        me.kind = kind
        me.v.set(0, 0, 15)
        let crash = ''
        for (let i = 0; i < 480 && !crash; i++)
          step(me, { ...still, back: back && me.air && me.airTime > 0.1 }, world, 1 / 120, (what, much, why) => what === 'crash' && (crash = why))
        return crash
      }
      if (!land(false)) assert.equal(land(true), '', `${kind} from ${high} m`)
    }
})
test('they get lighter and heavier gently, so the camera has nothing sudden to follow', () => {
  for (const key of ['forward', 'back']) {
    const { falls } = jump((t) => (t > 0.15 && t < 0.5 ? { [key]: true } : {}))
    for (let i = 1; i < falls.length; i++) assert.ok(Math.abs(falls[i] - falls[i - 1]) < 0.5, `${key}: ${falls[i - 1]} to ${falls[i]}`)
  }
})
test('spread out, nobody comes apart', () => {
  for (const kind of KINDS)
    for (const reach of [0.5, 1]) {
      const J = joints({ air: 1, crouch: 0.2, reach }, kind)
      for (const i of [0, 1]) {
        assert.ok(J.hipSide[i].distanceTo(J.knee[i]) < 0.5 && J.knee[i].distanceTo(J.foot[i]) < 0.5, `${kind} leg`)
        assert.ok(J.shoulder[i].distanceTo(J.elbow[i]) < 0.34 && J.elbow[i].distanceTo(J.hand[i]) < 0.34, `${kind} arm`)
      }
    }
})
test('the hint comes three times at the most, and never to whoever has done it', () => {
  assert.equal(reachHint(0.5), null)
  assert.match(reachHint(1)('keys'), /<b>W<\/b>.*<b>S<\/b>/)
  assert.match(reachHint(1)('touch'), /up.*down/)
  reached()
  assert.equal(reachHint(1), null)
})
