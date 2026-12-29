// The glacier above Kleine Scheidegg: the train up to it, the way down, and what happens to whoever leaves it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about, bring, cracks, height, planned, survey, world } from './ground.js'
import { newSkier, step } from '../public/ski.js'
import { distance } from '../public/crevasse.js'

const { hypot, atan2, max, min, sin, cos, PI } = Math,
  [down] = about.downs,
  course = down.points.flatMap(([x, z]) => [x, z]),
  firm = (x, z) => (distance(course, x, z) < 5 ? 1 : 0),
  ice = { ...world, piste: firm, brink: cracks.brink, gap: (x, z) => cracks.depth(x, z) > 1.5, lip: (x, z) => cracks.lip(x, z, height) }

test('a train goes from Eigergletscher to the Jungfraujoch, and the other trains keep their times', () => {
  const { stations, sections, beat } = planned.trains,
    [from, to] = ['Eigergletscher', 'Jungfraujoch'].map((n) => stations.findIndex((s) => s.name === n)),
    way = sections.find((s) => s.from === from && s.to === to)
  assert.ok(way, 'there is no such train')
  assert.ok(stations.every((s, i) => i === to || !s.reach.length || s.reach.includes(to)))
  assert.ok(way.secs + 26 <= beat && beat > max(...sections.filter((s) => s !== way).map((s) => s.secs)) + 25.9)
  assert.ok(sections.some((s) => s !== way && s.secs >= way.secs), `${way.secs} seconds is more than any other takes`)
})
test('the way down the glacier can be skied to its end without a fall', async () => {
  const q = down.points,
    me = newSkier(q[0][0], q[0][1], ice)
  let k = 1,
    t = 0
  me.yaw = atan2(q[1][0] - q[0][0], q[1][1] - q[0][1])
  for (; k < q.length - 1 && t < 1500; t += 1 / 30) {
    if (Math.round(t * 30) % 30 === 0) await bring(me.p.x, me.p.z)
    const v = hypot(me.v.x, me.v.z)
    while (k < q.length - 1 && hypot(q[k][0] - me.p.x, q[k][1] - me.p.z) < 8 + v * 0.6) k++
    const want = atan2(q[k][0] - me.p.x, q[k][1] - me.p.z),
      off = atan2(sin(want - me.yaw), cos(want - me.yaw))
    for (let j = 0; j < 4; j++)
      step(me, { turn: max(-1, min(1, off * 2.5)), forward: v < 9, back: v > 14, tuck: false, quick: 0 }, ice, 1 / 120, (what, _, why) =>
        assert.notEqual(what, 'crash', `${why} at ${me.p.x.toFixed()}, ${me.p.z.toFixed()}`))
  }
  assert.equal(k, q.length - 1)
  assert.ok(t < 720, `it takes ${t.toFixed()} seconds`)
})
test('no crevasse is on the way down, at the station or where anybody is set down', () => {
  for (const { line, wide } of cracks.all) for (let i = 0; i < line.length; i += 2) assert.ok(distance(course, line[i], line[i + 1]) > wide / 2 + 12)
  for (const { points } of about.runs) for (const [x, z] of points) assert.equal(cracks.depth(x, z), 0)
  const s = planned.trains.stations.find((s) => s.name === 'Jungfraujoch')
  for (let a = 0; a < 2 * PI; a += 0.2) for (let r = 0; r < 100; r += 5) assert.equal(cracks.depth(s.x + r * cos(a), s.z + r * sin(a)), 0)
})
test('whoever skis into a crevasse falls to its floor, lives, stays in there, and is helped out onto firm snow', async () => {
  const some = cracks.all.filter((c, i) => i % 90 === 0)
  let inside = 0,
    over = 0
  for (const c of some) {
    const n = c.line.length / 2,
      m = (n >> 1) * 2,
      [x, z] = [c.line[m], c.line[m + 1]],
      l = hypot(c.line[m + 2] - x, c.line[m + 3] - z),
      [nx, nz] = [-(c.line[m + 3] - z) / l, (c.line[m + 2] - x) / l]
    await bring(x, z)
    assert.ok(survey(x, z) - height(x, z) > 5, `the one at ${x}, ${z} is only ${(survey(x, z) - height(x, z)).toFixed(1)} m deep`)
    const s = height(x + nx * 15, z + nz * 15) > height(x - nx * 15, z - nz * 15) ? 1 : -1,
      me = newSkier(x + nx * s * 12, z + nz * s * 12, ice)
    me.yaw = atan2(-nx * s, -nz * s)
    me.v.set(sin(me.yaw) * 7, 0, cos(me.yaw) * 7)
    let fell = null
    for (let t = 0; t < 12 && !fell; t += 1 / 120) step(me, { turn: 0, forward: false, back: false, tuck: false, quick: 0 }, ice, 1 / 120, (what, _, why) => what === 'crash' && (fell = why))
    assert.notEqual(fell, 'drop', `it kills at ${x}, ${z}`)
    if (!ice.gap(me.p.x, me.p.z)) {
      over++
      continue
    }
    inside++
    const at = ice.lip(me.p.x, me.p.z)
    assert.ok(at && cracks.depth(at.x, at.z) === 0 && hypot(at.x - me.p.x, at.z - me.p.z) < 40)
    assert.equal(ice.lip(at.x, at.z), null)
  }
  assert.ok(inside > some.length * 0.7, `${inside} fell in, and ${over} came to the other side`)
})
