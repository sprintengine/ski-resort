// The snow parks: that everybody gets down every line of them on their feet, that the rails hold whoever comes onto them, and that the walls of a
// halfpipe bring people back in. This is Mürren, and the other mountains have files of their own.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bring, height, inHouse, parks, world } from './ground.js'
import { area } from '../public/areas.js'
import { floored, JIBS, JUMPS, pipeOf } from '../public/parks.js'
import { newSkier, step } from '../public/ski.js'
import { partsOf, worth } from '../public/tricks.js'
import { work } from '../tools/parks.js'

const REAL = area().data ? area().id : 'wengen',
  { abs, atan, atan2, cos, hypot, max, min, sin } = Math,
  wrap = (a) => atan2(sin(a), cos(a)),
  lines = parks.flatMap((p) => p.lines.map((l, i) => ({ ...l, park: p, who: `${p.name}, line ${i + 1}` }))),
  on = (l, { x, z }) => [(x - l.x) * sin(l.yaw) + (z - l.z) * cos(l.yaw), (x - l.x) * cos(l.yaw) - (z - l.z) * sin(l.yaw)],
  at = (l, s, lat = 0) => [l.x + sin(l.yaw) * s + cos(l.yaw) * lat, l.z + cos(l.yaw) * s - sin(l.yaw) * lat]

// Skis down a line. `steer(s, lat, me)` answers what is asked for, and the way to go.
async function ride(l, steer, { lat = 0, fast = 4, kind } = {}) {
  const [x, z] = at(l, 0, lat)
  await bring(x, z)
  const me = newSkier(x, z, world, kind),
    seen = []
  me.yaw = l.yaw
  me.v.set(sin(l.yaw) * fast, 0, cos(l.yaw) * fast)
  for (let i = 0, s = 0, off = lat; i < 60 * 120 && s < l.long; i++) {
    if (i % 60 === 0) await bring(me.p.x, me.p.z)
    const { yaw, ...keys } = steer(s, off, me),
      turn = me.air ? 0 : max(-1, min(1, wrap(yaw - me.yaw) * 2.5))
    step(me, { turn, forward: !keys.tuck, back: false, quick: '', ...keys }, world, 1 / 120, (what, how, more) => seen.push({ what, how, more, s, lat: off }))
    ;[s, off] = on(l, me.p)
    if (seen.at(-1)?.what === 'crash') break
  }
  return { me, seen }
}
const straight = (l, lat, tuck = () => false) => (s, off) => ({ yaw: l.yaw - atan((off - lat) / 12), tuck: tuck(s) }),
  fell = (seen) => seen.filter((e) => e.what === 'crash').map((e) => `${e.more} at ${e.s.toFixed(0)} m`)

test('the parks are what the tool makes of the list', async () => {
  const { parks: made, said } = await work(REAL)
  assert.deepEqual(made, parks)
  assert.ok(parks.length)
  assert.deepEqual(said.filter((s) => /something stands|too near|only /.test(s)), [])
})
test('nothing stands on the lines, and their snow is firm', async () => {
  for (const l of lines)
    for (let s = 0; s <= l.long; s += 4)
      for (const lat of [-l.half, 0, l.half]) {
        const [x, z] = at(l, s, lat)
        await bring(x, z)
        assert.ok(world.clear(x, z, 0.5) && !inHouse(x, z, 1), `${l.who} at ${s} m`)
        assert.ok(floored(l.park, x, z)?.firm > 0.9, `${l.who} at ${s} m`)
      }
})
test('whoever goes straight on lands every jump, also in a tuck and with a hop at the lip', async () => {
  for (const l of lines.filter((l) => !l.pipe)) {
    const lips = l.put.filter((o) => JUMPS[o.kind]),
      crouch = (s) => lips.some((o) => s > o.s - 12 && s < o.s - 1.6)
    for (const [how, lat, tuck] of [['easily', 0], ['on the left', 1.7], ['on the right', -1.7], ['in a tuck', 0, () => true], ['with a hop', 0, crouch]]) {
      const { seen } = await ride(l, straight(l, lat, tuck), { lat })
      assert.deepEqual(fell(seen), [], `${l.who}, ${how}`)
      const flown = seen.filter((e) => e.what === 'jump')
      for (const o of lips) {
        const jump = flown.find((e) => e.s > o.s && e.s - e.how < o.s + 3)
        assert.ok(jump && jump.how > 5 && jump.more.landed, `${l.who}, ${how}: no jump at ${o.s} m`)
      }
    }
  }
})
test('a rail or a box holds whoever comes up its ramp, all the way to its end', async () => {
  for (const l of lines)
    for (const o of l.put.filter((o) => JIBS[o.kind])) {
      const from = { ...l, x: at(l, o.s - 16, o.lat)[0], z: at(l, o.s - 16, o.lat)[1], long: JIBS[o.kind].long + 26 }
      for (const side of [0, 1]) {
        const { seen, me } = await ride(from, (s, off, me) => ({ yaw: l.yaw - atan(off / 6), ...(side && me.rail && { turn: 1 }) }), { fast: 8 }),
          slid = seen.find((e) => e.more?.rail)
        assert.deepEqual(fell(seen), [], `${l.who}, ${o.kind}`)
        assert.ok(slid, `${l.who}: nobody slides on the ${o.kind}`)
        assert.ok(slid.more.rail.long > JIBS[o.kind].long - 1.8 && slid.how > 0, `${o.kind}: ${slid.more.rail.long}`)
        assert.equal(slid.more.rail.across, !!side)
        assert.equal(slid.how, worth(slid.more))
        assert.equal(partsOf(slid.more).length, 1)
        // The skis have come back to the way that they go.
        assert.ok(abs(wrap(me.yaw - atan2(me.v.x, me.v.z))) < 0.6, `${o.kind}: ${me.yaw}`)
      }
    }
})
test('whoever skis into the side of a rail falls, and whoever walks into it is only stopped', async () => {
  const l = lines.find((l) => l.put.some((o) => JIBS[o.kind]))
  if (!l) return
  const o = l.put.find((o) => JIBS[o.kind]),
    [x, z] = at(l, o.s + 4, o.lat + 4)
  await bring(x, z)
  for (const [fast, falls] of [[10, true], [2, false]]) {
    const me = newSkier(x, z, world)
    me.yaw = l.yaw - Math.PI / 2
    me.v.set(sin(me.yaw) * fast, 0, cos(me.yaw) * fast)
    let crashed = false
    for (let i = 0; i < 240 && !crashed; i++) step(me, { turn: 0 }, world, 1 / 120, (what) => (crashed ||= what === 'crash'))
    assert.equal(crashed, falls)
  }
})
test('the walls of a halfpipe throw people up and let them back in', async () => {
  for (const l of lines.filter((l) => l.pipe)) {
    const { edge } = pipeOf(l.pipe)
    for (const how of ['plain', 'with a hop']) {
      let side = 1
      const { seen } = await ride(
          l,
          (s, off, me) => {
            if (me.air && abs(off) > edge / 2) side = off > 0 ? -1 : 1
            return { yaw: s < 14 ? l.yaw : l.yaw + side * 1.05, tuck: how !== 'plain' && !me.air && off * side > 1 && off * side < edge * 0.75 }
          },
          { fast: 6 },
        ),
        flown = seen.filter((e) => e.what === 'jump' && e.more.air > 0.8)
      assert.deepEqual(fell(seen), [], `${l.who}, ${how}`)
      assert.ok(flown.length >= 2, `${l.who}, ${how}: ${flown.length} jumps`)
      // The last one may end below the pipe.
      for (const e of flown.slice(0, -1)) assert.ok(abs(e.lat) < edge + 0.5, `${l.who}, ${how}: down at ${e.lat.toFixed(1)}`)
    }
  }
})
test('the snow beside a park is as it was', async () => {
  const l = lines[0],
    [x, z] = at(l, l.long / 2, 60)
  await bring(x, z)
  assert.ok(hypot(x - l.x, z - l.z) > 0 && Number.isFinite(height(x, z)))
  assert.equal(floored(l.park, x, z), null)
  const file = JSON.parse(readFileSync(new URL(`../public/${REAL}/parks.json`, import.meta.url)))
  assert.ok(file.every((p) => p.name && p.sign.length === 3 && p.floor.length === 5))
})
