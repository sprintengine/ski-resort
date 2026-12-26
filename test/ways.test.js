// The ways to every lift and away from it, on the fine ground of the real Wengen and on the first mountain.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { about, bring, height, inHouse, planned, survey, village, world } from './ground.js'
import { gateAt, lane, mouthAt, spot } from '../public/queue.js'
import { newSkier, step } from '../public/ski.js'
import * as W from '../public/ways.js'
import { level } from '../public/ropeway.js'
import { build, LIFT } from '../public/world.js'
import { text, work } from '../tools/ways.js'

const { abs, cos, hypot, sin } = Math,
  loops = planned.lifts.filter((l) => l.loop),
  { stations } = planned.trains,
  stands = planned.pads.filter((p) => p.gx === undefined), // the stations, without the queues
  runs = W.known(about.runs),
  name = (l) => `${l.id} ${l.way.name}`,
  slope = (x, z) => hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2
// Places in the middle of a queue and at both of its sides, one every metre from `from` to `to` metres.
function* rails([a, b], from, to, sides = [-2.2, 0, 2.2]) {
  for (let s = from; s <= to; s++) {
    const [p, q] = [spot(a, s), spot(b, s)]
    for (const o of sides) yield [(p.x + q.x) / 2 + cos(p.yaw) * o, (p.z + q.z) / 2 - sin(p.yaw) * o, s]
  }
}

test('ways.json is what tools/ways.js makes now, and it knows every lift', async () => {
  const { out } = await work('wengen')
  assert.ok(text(out) === text(about.ways), 'run node tools/ways.js wengen && node tools/village.js wengen')
  for (const l of loops) assert.ok(about.ways.queues[W.named(l.kind, l.low)], name(l))
  assert.equal(Object.keys(about.ways.offs).length, loops.length + 2 * (planned.lifts.length - loops.length) + stations.length)
})
test('every queue lies on snow that is as good as level, clear of everything, with room for all who wait', async () => {
  for (const l of loops) {
    await bring(l.low.x, l.low.z)
    const [gate, mouth] = [gateAt(l.lanes[0]), mouthAt(l.lanes[0])]
    for (const [x, z, s] of rails(l.lanes, gate, mouth)) {
      const at = `${name(l)}, ${s} m back`
      assert.ok(slope(x, z) <= 0.22, `${at}: a slope of ${slope(x, z)}`)
      assert.ok(abs(height(x, z) - l.low.foot) < 3, `${at}: ${height(x, z) - l.low.foot} m above the floor`)
      const before = level(stands, x, z, survey(x, z))
      assert.ok(abs(height(x, z) - before) <= W.DIG + 0.1, `${at}: ${height(x, z) - before} m heaped up`)
      assert.equal(world.wall({ x, y: height(x, z), z }, 0.4), null, `${at}: something stands there`)
      assert.ok(!inHouse(x, z, 0.4), `${at}: a house`)
    }
    // From the gate to the seat, and in front of the mouth.
    for (const [x, z, s] of rails(l.lanes, 0, gate, [0]))
      assert.ok(slope(x, z) < 0.25, `${name(l)}, ${s} m back: ${slope(x, z)}`)
    const { x, z, yaw } = W.doorOf(l.lanes)
    for (let d = 1; d <= 8; d++) {
      const [a, b] = [x - sin(yaw) * d, z - cos(yaw) * d]
      assert.ok(slope(a, b) < 0.62, `${name(l)}, ${d} m before the mouth: ${slope(a, b)}`)
      assert.equal(world.wall({ x: a, y: height(a, b), z: b }, 0.8), null, `${name(l)}: the mouth is free`)
    }
    // The way that strangers come.
    const long = l.lanes[0].far.at(-1)
    if (long - mouth > 13)
      // or there was no good way, and they only come the last few metres
      for (const [x, z, s] of rails(l.lanes, mouth + 8, long, [0])) {
        assert.ok(slope(x, z) < 0.62, `${name(l)}, ${s} m back: strangers come down ${slope(x, z)}`)
        assert.ok(!inHouse(x, z), `${name(l)}, ${s} m back: strangers come through a house`)
      }
    const on =
      [...rails(l.lanes, gate, mouth)].filter(([x, z]) => runs.on(x, z, 120)).length / [...rails(l.lanes, gate, mouth)].length
    assert.ok(on <= 0.5, `${name(l)}: ${on} of the queue is in the way of a run`)
  }
})
test('the two lanes stay side by side round every bend', () => {
  for (const l of loops) {
    const [a, b] = l.lanes
    for (let i = 2; i <= a.mouth; i++) {
      const apart = hypot(a.pts[i][0] - b.pts[i][0], a.pts[i][1] - b.pts[i][1])
      assert.ok(apart > 1.4 && apart < 2.2, `${name(l)}: ${apart}`)
    }
  }
})

const lanesOf = [
  ...planned.lifts.flatMap((l) =>
    l.lanes ? [[name(l), l.lanes, false]] : l.ends.map((e, i) => [`${name(l)} ${i}`, [e.lane], false]),
  ),
  ...stations.map((s) => [s.name, [s.lane], true]),
]
const REST = { turn: 0, forward: false, back: false, tuck: false }
const from = (door, d, a, speed, w = world) => {
  // `d` metres in front of the mouth, `a` to the side of straight, on the way to it.
  const x = door.x - sin(door.yaw + a) * d,
    z = door.z - cos(door.yaw + a) * d,
    me = newSkier(x, z, w)
  me.yaw = door.yaw + a
  me.v.set(sin(me.yaw) * speed, 0, cos(me.yaw) * speed)
  return me
}
const flat = { ...world, height: () => 0, normal: () => [0, 1, 0], wall: () => null, runs: [], clear: () => true, B: null }
const flatDoor = () => W.doorOf(loops.find((l) => l.lanes[0].mouth === 3).lanes)

test('whoever asks for a lift gets in from any side in front, at any speed that it is offered at, and glides to the mouth without crossing a rope or a wall', async () => {
  let all = 0,
    missed = []
  for (const [who, lanes, town] of lanesOf) {
    const door = W.doorOf(lanes, town)
    await bring(door.x, door.z)
    for (const d of town ? [8] : [10, 16])
      for (const a of town ? [-0.5, 0, 0.5] : [-1, -0.5, 0, 0.5, 1])
        for (const speed of [0, 3, 10]) {
          const me = from(door, d, a, speed)
          // Not from inside a house, or from a wall of snow.
          if (
            world.wall(me.p.clone(), 1) ||
            slope(me.p.x, me.p.z) > 0.4 ||
            abs(height(me.p.x, me.p.z) - height(door.x, door.z)) > 0.35 * d
          )
            continue
          all++
          const got = W.wayIn(me, door, world)
          if (!got) {
            missed.push(`${who} ${d} ${a} ${speed}`)
            continue
          }
          if (!got.path) continue
          for (let s = 0; s < got.path.long; s += 0.5) {
            const { x, z } = got.path.spot(s)
            assert.equal(world.wall({ x, y: height(x, z) + 0.5, z }, 0.5), null, `${who}: glides through something`)
          }
          const q = W.joins(me, got),
            floor = (s, x, z) => height(x, z)
          for (let t = 0; t < 30 && q.mode === 'glide'; t += 1 / 60)
            W.moveIn(q, me, 1 / 60, REST, 0, { floor, normal: () => [0, 1, 0] })
          assert.equal(q.mode, 'lane', `${who}: gets to the mouth`)
          assert.ok(q.v < 5.5, `${who}: goes in at ${q.v} m/s`)
        }
  }
  assert.ok(all > 250, `only ${all} tries`)
  assert.ok(missed.length < 0.05 * all, `${missed.length} of ${all}: ${missed.slice(0, 12)}`)
})
test('whoever asks at the back of a station is taken round it', () => {
  const home = build(),
    door = W.doorOf([-1, 1].map((s) => lane(s)))
  for (const turn of [0, 2, -2]) {
    const me = newSkier(-65, 827, home)
    me.yaw = Math.atan2(door.x + 65, door.z - 827) + turn
    const { path } = W.wayIn(me, door, home)
    for (let d = 0; d < path.long; d += 0.5) {
      const { x, z } = path.spot(d)
      assert.equal(home.wall({ x, y: home.height(x, z) + 0.5, z }, 0.5), null, 'glides through something')
    }
    const end = path.spot(path.long)
    assert.ok(hypot(end.x - door.x, end.z - door.z) < 1.5)
  }
})
test('wherever a lift is offered there is a way to it, also from its door and from right beside a wall', async () => {
  let all = 0
  const none = []
  for (const [who, lanes, town] of lanesOf) {
    const door = W.doorOf(lanes, town),
      hall = lanes.length === 1 && !town
    await bring(door.x, door.z)
    if (hall) {
      // Right at the door of a cable car, a little to each side.
      const [a, b] = lanes[0].pts[2]
      for (const o of [-1.4, 0, 1.4]) {
        const me = newSkier(a - sin(door.yaw) * 0.8 + cos(door.yaw) * o, b - cos(door.yaw) * 0.8 - sin(door.yaw) * o, world)
        assert.ok(W.wayIn(me, door, world), `${who}: at the door`)
      }
    }
    for (let i = 0; i < 40; i++) {
      const d = (town ? W.JOIN.town : W.JOIN.near) * Math.sqrt((i + 0.5) / 40),
        [u, v] = [sin(i * 2.4) * d, cos(i * 2.4) * d], // across the way in, and along it
        x = door.x + cos(door.yaw) * u + sin(door.yaw) * v,
        z = door.z - sin(door.yaw) * u + cos(door.yaw) * v,
        p = { x, y: height(x, z), z }
      if ((hall && v > 11 && abs(u) < 8) || abs(p.y - height(door.x, door.z)) > 4) continue // in the house, or up or down a cliff
      world.wall(p, 0.4) // they lean on whatever is there
      if (world.wall({ ...p }, 0.38)) continue
      const me = newSkier(p.x, p.z, world)
      me.yaw = i * 7
      all++
      const got = W.wayIn(me, door, world)
      if (!got) none.push(`${who} ${u.toFixed(0)} ${v.toFixed(0)}`)
      for (let s = 2.5; s < (got?.path?.long ?? 0); s += 0.5) {
        const { x, z } = got.path.spot(s)
        assert.equal(world.wall({ x, y: height(x, z) + 0.5, z }, 0.45), null, `${who}: through something from ${u} ${v}`)
      }
    }
  }
  assert.ok(all > 1500, `only ${all} tries`)
  assert.ok(none.length < 0.01 * all, `${none.length} of ${all}: ${none.slice(0, 20)}`)
})
test('whoever stands between the ropes is in the queue at once, whichever way they look', () => {
  const door = flatDoor(),
    [a, b] = door.ropes.slice(-2)
  for (const turn of [0, 1.6, 3.1]) {
    const me = from(door, 0, turn, 0, flat)
    me.p.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
    const got = W.wayIn(me, door, flat)
    assert.ok(got.lane && !got.path)
  }
})
test('the view stays under the roof with whoever gets off, and before the posts', () => {
  for (const { ends } of loops) {
    const { off } = ends[1]
    for (let d = 0; d < off.long; d += 0.5) {
      const p = off.spot(d),
        yaw = W.looks({ way: off, d }),
        room = W.roomBehind(off, p, yaw)
      if (room === Infinity) continue
      assert.ok(room > 1.3 && room < 3.5)
      if (room > 1.5) assert.ok(!off.post(p.x - sin(yaw) * room, p.z - cos(yaw) * room, 0.2), 'inside a post')
    }
    const { x, z, yaw } = off.spot(off.long)
    assert.equal(W.roomBehind(off, { x: x + sin(yaw) * 30, z: z + cos(yaw) * 30 }, yaw), Infinity)
  }
})
test('you can turn back while you glide, in the queue and at the seat, but not with the brake that you came in on', () => {
  const door = flatDoor(),
    on = { floor: () => 0, normal: () => [0, 1, 0] },
    begin = () => {
      const me = from(door, 16, 0.3, 5, flat)
      return [me, W.joins(me, W.wayIn(me, door, flat))]
    }
  const path = (q) => q.path.long
  const until = (me, q, ask, secs, done = () => false) => {
    let said = ''
    for (let t = 0; t < secs && said !== 'free' && !done(q); t += 1 / 60) said = W.moveIn(q, me, 1 / 60, ask, 0, on) || said
    return said
  }
  let [me, q] = begin()
  assert.equal(
    until(me, q, { ...REST, back: true }, 8, (q) => q.mode === 'lane'),
    '',
    'they were braking already',
  )
  ;[me, q] = begin()
  until(me, q, REST, 0.2)
  assert.equal(until(me, q, { ...REST, back: true }, 1), 'free')
  assert.ok(me.v.length() > 1, 'and they keep going')
  // Steering and pushing on do nothing there, so nobody falls out of the queue by a key that they still hold.
  for (const turn of [-1, 1]) {
    ;[me, q] = begin()
    assert.equal(until(me, q, { ...REST, turn, forward: true }, 40, (q) => q.s < 1), '')
    assert.equal(q.mode, 'lane')
  }
  for (const s of [30, 14, 6, 1]) {
    ;[me, q] = begin()
    until(me, q, REST, 40, (q) => q.mode === 'lane' && q.s < s)
    assert.equal(q.mode, 'lane')
    assert.equal(until(me, q, { ...REST, back: true }, 15), 'free', `from ${s} m`)
    assert.ok(hypot(me.p.x - door.x, me.p.z - door.z) < 5, 'they come out where they went in')
    assert.ok(me.v.x * sin(door.yaw) + me.v.z * cos(door.yaw) < -2, 'on their way out')
  }
  // Somebody who came in from beside the ropes steps over once, and never jumps, whatever they press then.
  me = from(door, 0, 0, 0, flat)
  me.p.x += cos(door.yaw) * 3
  me.p.z -= sin(door.yaw) * 3
  q = W.joins(me, W.wayIn(me, door, flat))
  for (let i = 0, was = me.p.clone(); i < 400; i++) {
    if (i === 150) W.quits(q)
    if (i === 200) W.backIn(q)
    W.moveIn(q, me, 1 / 60, REST, 0, on)
    assert.ok(me.p.distanceTo(was) < 0.15, `jumps ${me.p.distanceTo(was)} m in picture ${i}`)
    was = me.p.clone()
  }
  // Whoever is still on the way out can turn round.
  ;[me, q] = begin()
  until(me, q, REST, 40, (q) => q.mode === 'lane' && q.s < 6)
  W.quits(q)
  assert.ok(!W.returns(q), 'not by the press that has only just turned them')
  until(me, q, REST, 1)
  assert.ok(W.returns(q))
  W.backIn(q)
  assert.equal(until(me, q, REST, 40, (q) => q.s < 1), '')
  assert.equal(q.mode, 'lane')
})

const offs = [
  ...planned.lifts.flatMap((l) => l.ends.filter((e) => e.off).map((e) => [`${name(l)} ${l.ends.indexOf(e)}`, e, !!l.loop])),
  ...stations.map((s) => [s.name, s, false]),
]
// Runs go both ways from these, or behind the station, so no way to face shows them all. The words and the sign do.
const BOTH = /Männlichenbahn|Tschuggen|Scheidegg|Muttleren|Kandahar|Allmendhubel|Gimmeln/
test('everybody who gets off comes to a place that is clear, with the snow falling away and a run ahead', async () => {
  for (const [who, end, loop] of offs) {
    await bring(end.x, end.z)
    const { off } = end,
      me = newSkier(...off.pts[0], world),
      q = W.setsOff(off, { side: loop ? 1 : 0 }),
      on = { floor: (s, x, z) => height(x, z), normal: (s, x, z) => world.normal(x, z) }
    for (let t = 0, done = false; !done; t += 1 / 60) {
      assert.ok(t < 14, `${who}: is still not free`)
      done = W.moveOff(q, me, 1 / 60, REST, on)
      // Out of a house or off a platform the way goes through the door, which is shut to everybody else.
      if (q.d > (loop ? 1.5 : end.lane.far[2] + 1.5)) assert.equal(world.wall(me.p.clone(), 0.4), null, `${who}: goes through something after ${q.d} m`)
    }
    assert.ok(abs(me.v.length() - W.SLIDE) < 0.1)
    const [x, z] = off.to,
      go = W.begins(runs, x, z, height(x, z), height)
    assert.ok(abs(W.wrap(off.gaze - off.yaw)) < 0.9, `${who}: the snow ahead is in view`)
    if (go[0]?.d < 60 && loop && !BOTH.test(who))
      assert.ok(abs(W.wrap(go[0].aim - off.gaze)) < 0.9, `${who}: the nearest run is in view`)
    const start = me.p.clone()
    for (let t = 0; t < 4; t += 1 / 120) step(me, REST, world, 1 / 120, () => {})
    if (go.length && loop) assert.ok(start.distanceTo(me.p) > 5, `${who}: gets ${start.distanceTo(me.p)} m further`)
  }
})
test('once you are clear of the roof you can turn left or right, and before that the way goes on by itself', async () => {
  for (const [who, end, loop] of offs) {
    if (!loop) continue
    await bring(end.x, end.z)
    for (const turn of [-1, 1]) {
      const me = newSkier(...end.off.pts[0], world),
        q = W.setsOff(end.off),
        on = { floor: (s, x, z) => height(x, z), normal: (s, x, z) => world.normal(x, z) }
      let t = 0
      while (!W.moveOff(q, me, 1 / 60, { ...REST, turn }, on)) t++
      assert.ok(q.d >= end.off.clear && q.d <= end.off.clear + 0.5, `${who}: free after ${q.d} m`)
      assert.ok(t < 60 * 6, `${who}: ${t / 60} s`)
      let crash = ''
      for (let k = 0; k < 240 && !crash; k++)
        step(me, { ...REST, turn }, world, 1 / 120, (n, much, why) => n === 'crash' && (crash = why || n))
      assert.notEqual(crash, 'wall', `${who}: turns ${turn} into something`)
    }
  }
})
test('strangers go out the way that you do, two abreast, and are gone soon after', () => {
  for (const [who, end, loop] of offs) {
    if (!loop) continue
    let was = null
    for (let t = 0; t < 12; t += 0.1) {
      const at = W.leaving(end.off, 1, t)
      if (!at) {
        assert.ok(t > 4, `${who}: gone after ${t} s`)
        was = null
        break
      }
      if (was) assert.ok(hypot(at.x - was.x, at.z - was.z) < 0.9, `${who}: jumps after ${t} s`)
      const other = W.leaving(end.off, -1, t)
      assert.ok(hypot(at.x - other.x, at.z - other.z) > 1)
      was = at
    }
    assert.equal(was, null, `${who}: they do not stay`)
  }
})
test('the words say which way each run goes, and a listener who has had enough hears no more', () => {
  const run = (number, name, aim, long) => ({ run: { number, name, colour: 'red' }, aim, long })
  const said = W.say(
    W.choices([run('3', '', 1, 900), run('6', 'Tschuggen', 0.1, 800), run('7', '<b>', -1, 700), run('8', '', 0, 100)], 0),
  )
  assert.equal(
    said,
    'Left: <b class="red">3</b> · Ahead: <b class="red">6</b> Tschuggen · Right: <b class="red">7</b> &#60;b&#62;',
  )
  let heard = 0
  const stop = W.onLift(() => heard++)
  W.tellLift({ id: 1, name: 'x', end: 1, on: false, x: 1, z: 2, yaw: 3 })
  stop()
  W.tellLift({ id: 2, name: 'y', end: 0, on: false, x: 1, z: 2, yaw: 3 })
  assert.equal(heard, 1)
  assert.equal(W.tops.last.id, 1, 'only a top counts')
})
test('at the top of a lift there is a signpost ahead, unless one stands close by', () => {
  let seen = 0,
    all = 0
  for (const [who, end, loop] of offs) {
    if (!loop) continue
    const [x, z] = end.off.to,
      go = runs.near(x, z, 55).filter((p) => p.left > 100 && (runs.all[p.run].number || runs.all[p.run].name))
    if (!go.length) continue
    all++
    if (village.signs.some((s) => hypot(s.x - x, s.z - z) < 45 && abs(W.wrap(Math.atan2(s.x - x, s.z - z) - end.off.gaze)) < 1))
      seen++
  }
  assert.ok(seen > 0.6 * all, `${seen} of ${all}`)
})
test('on the first mountain you glide in from the run, and see all the runs at the top', () => {
  const home = build(),
    lanes = [-1, 1].map((s) => lane(s)),
    door = W.doorOf(lanes),
    me = from(door, 15, 0.4, 6, home)
  assert.ok(W.wayIn(me, door, home)?.path)
  const top = { x: LIFT.x, z: LIFT.z1, fx: 0, fz: -1, s: -1, put: (u, v) => [LIFT.x - u, LIFT.z1 + v] },
    { from: at, yaw, under } = W.stepping(top, 'chair'),
    free = (x, z, r) => !home.wall({ x, y: home.height(x, z) + 0.5, z }, r),
    off = W.wayOut(at, yaw, { height: home.height, runs: W.known(home.runs), free, under }),
    go = W.begins(W.known(home.runs), ...off.to, home.height(...off.to), home.height)
  assert.ok(off.clear < 14)
  assert.deepEqual(
    W.choices(go, off.gaze)
      .flatMap(([, all]) => all.map((r) => r.name))
      .sort(),
    ['India Ink', 'Vermilion', 'Watercolour'],
  )
})
