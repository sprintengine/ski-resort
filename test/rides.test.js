// Rides every lift and every train of a real place, from the queue to skiing away at the other end.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LIFTS } from '../public/text.js'
// Only one place can be loaded at a time, so each of the others has a file of its own that names it and then loads this one.
globalThis.location ??= new URL('http://x/?area=wengen')
// Just enough of a page for the names of the stations.
let names = []
const element = () => ({
  style: {},
  children: [],
  hidden: false,
  append() {},
  replaceChildren(...all) {
    this.children = all
    names = all
  },
  get firstChild() {
    return this.children[0]
  },
  focus() {
    document.activeElement = this
  },
  blur() {},
  click() {
    this.onclick()
  },
  getContext: () => ({ fillRect() {}, fillText() {} }),
})
globalThis.document = { createElement: element, querySelector: element, body: element(), activeElement: null }

const { area } = await import('../public/areas.js'),
  { about, bring, edge, far, height, planned, world } = await import('./ground.js'),
  THREE = await import('three'),
  { DAY, NIGHT, START, TILL_LATE, untilLast } = await import('../public/clock.js'),
  { plan, rides } = await import('../public/rides.js'),
  { needed } = await import('../public/railway.js'),
  { air, gone, TRIPS, trodden } = await import('../public/ropeway.js'),
  { newSkier, step } = await import('../public/ski.js'),
  { onLift, tops } = await import('../public/ways.js'),
  { spot } = await import('../public/queue.js')
const { id, stops } = area(),
  WENGEN = id === 'wengen'
const told = []
onLift((what) => told.push(what))

const open = (ready = bring) => rides(new THREE.Scene(), world, planned, { ready })
const api = open(),
  { stations } = planned.trains,
  hero = { visible: true, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), pose() {} },
  rig = { on: false },
  noon = 100
const mouth = (lane) => lane.pts[lane.mouth ?? 3]
// Somebody who is about to ski in between the ropes of a lane.
function comes(lane) {
  const m = lane.mouth ?? 3,
    [a, b] = [lane.pts[m], lane.pts[m - 1]],
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1]),
    me = newSkier(a[0] + Math.sin(yaw) * 0.6, a[1] + Math.cos(yaw) * 0.6, world)
  api.drop()
  me.yaw = yaw
  me.v.set(2 * Math.sin(yaw), 0, 2 * Math.cos(yaw))
  return me
}
// Not every mountain has a cable car or a railway.
const CABLE = { skip: !planned.lifts.some((l) => l.cable) && 'there is no cable car' },
  TRAIN = { skip: !stations.length && 'there is no railway' }
const stationButton = (i) => names.find((b) => b.textContent === stations[i].name)
// Lets time run until `done` says yes, and answers with the time.
async function run(r, me, t, secs, done, ask = {}) {
  for (const end = t + secs; t < end && !done(t);) {
    const dt = r.on?.mode === 'ride' ? 0.25 : 0.05
    t += dt
    if (r.on) r.step(me, t, dt, ask, rig)
    if (!r.on && !done(t)) r.enter(me, t)
    r.update(t, me.p, dt)
    r.pose(me, hero)
    if (r.on?.mode === 'leap') await new Promise((q) => setImmediate(q))
  }
  return t
}
// Whether somebody who has just got off is on the snow, inside the map and clear of walls, and can ski on.
function skisOn(me, what) {
  const { x, z } = me.p,
    from = me.p.clone()
  assert.ok(x > edge[0] && x < edge[1] && z > edge[2] && z < edge[3], `${what}: gets off inside the map`)
  assert.ok(world.sure(x, z), `${what}: the ground is there`)
  assert.ok(Math.abs(me.p.y - height(x, z)) < 0.5, `${what}: gets off on the snow, not ${me.p.y - height(x, z)} m above it`)
  assert.equal(world.wall(me.p.clone(), 0.4), null, `${what}: gets off clear of walls`)
  // Whoever faces a bank that is too steep to climb turns away from it first.
  const rise = (yaw) => (height(x + Math.sin(yaw) * 8, z + Math.cos(yaw) * 8) - height(x, z)) / 8
  if (rise(me.yaw) > 0.4) me.yaw = [0.8, -0.8, 1.6, -1.6, 2.4].map((a) => me.yaw + a).find((yaw) => rise(yaw) < 0.2) ?? me.yaw
  let crash = ''
  for (let t = 0; t < 4 && !crash; t += 1 / 120)
    step(me, { turn: 0, forward: true }, world, 1 / 120, (name, much, why) => name === 'crash' && (crash = why || 'crash'))
  // A house further on is for them to steer round.
  assert.ok(!crash || (crash === 'wall' && me.p.distanceTo(from) > 18), `${what}: skis on, and not into a ${crash} after ${me.p.distanceTo(from)} m`)
  assert.ok(me.p.distanceTo(from) > 5, `${what}: gets away, and not only ${me.p.distanceTo(from).toFixed(1)} m`)
}
const name = (l) => `${l.id} ${l.way.name}`

test('whoever comes up behind you in a queue waits there, and does not walk through you', async () => {
  let many = 0
  for (const l of planned.lifts.filter((l) => l.loop).slice(0, 12))
    for (const from of [700, 797, 894, 991]) {
      await bring(l.low.x, l.low.z)
      const me = comes(l.lanes[from % l.lanes.length])
      let t = from
      assert.ok(api.enter(me, t), name(l))
      const behind = new Set()
      let { lane } = api.on, // which may be another one, where it is shorter
        since = 0
      for (let i = 0; i < 500 && api.on && api.on.mode !== 'ride'; i++, t += 0.05) {
        api.step(me, t, 0.05, {}, rig)
        api.update(t, me.p, 0.05)
        if (i < 24 || api.on?.mode !== 'lane') continue // they step back first if you ski in right in front of them
        // Whoever goes over to another gate takes a moment to get there, and has others behind them.
        if (lane !== api.on.lane) {
          lane = api.on.lane
          since = i
          behind.clear()
        }
        if (since && i < since + 24) continue
        for (const o of api.folk) {
          if (o.how !== 'walk' || !l.lanes.includes(o.lane)) continue
          const near = Math.hypot(o.x - me.p.x, o.z - me.p.z)
          if (o.lane !== lane) {
            assert.ok(near > 0.45, `${name(l)}: ${near} m from somebody at the next gate after ${i / 20} s, ${api.on.s.toFixed(1)} m and ${o.s.toFixed(1)} m back`)
            continue
          }
          if (o.s > api.on.s) behind.add(o)
          if (!behind.has(o)) continue // you may ski up close to whoever is ahead
          const d = near
          many++
          assert.ok(o.s > api.on.s, `${name(l)}: somebody has gone past after ${i / 20} s`)
          assert.ok(d > 0.9, `${name(l)}: ${d} m from somebody after ${i / 20} s`)
        }
      }
      api.drop()
    }
  assert.ok(many > 1000, `${many}`)
})
test('nothing on the map is too near its edge, and a lift that stands twice in the survey is there once', () => {
  assert.deepEqual(planned.without, [])
  if (!WENGEN) return
  assert.equal(planned.lifts.filter((l) => /^Bodmi/.test(l.way.name)).length, 1)
  assert.deepEqual(plan({ ...about, edge: [edge[0], 6300, -6600, 6800] }, far).without, ['Zweilütschinen'])
})
test('whatever hangs from a rope clears the snow that people see, on both sides, from one house to the other', async () => {
  const low = []
  for (const l of planned.lifts) {
    const { way } = l
    if (!way.k.air) continue
    // The cabins are out of the house from 9 metres on. From there to 30 metres they may be nearer to the snow, but not in it.
    for (let d = 9; d <= way.whole - 9; d++) {
      const { x, z } = way.at(d, 0),
        need = Math.min(d, way.whole - d) < 30 ? 0 : way.k.air
      await bring(x, z)
      const room = air(way, d, height)
      if (room < need) low.push(`${name(l)}: ${room.toFixed(1)} m at ${d} of ${Math.round(way.whole)}`)
    }
  }
  assert.deepEqual(low, [])
})
test('every lane can be skied into, and none goes through a wall or across another one', () => {
  const lanes = [
    ...planned.lifts.flatMap((l) => (l.lanes || l.ends.map((e) => e.lane)).map((lane) => [name(l), lane])),
    ...stations.map((s) => [s.name, s.lane]),
  ]
  const spots = ({ pts, mouth: m = 3 }) =>
    Array.from({ length: m }, (_, i) => i + 1).flatMap((i) =>
      Array.from({ length: 21 }, (_, k) => [0, 1].map((j) => pts[i - 1][j] + ((pts[i][j] - pts[i - 1][j]) * k) / 20)),
    )
  lanes.forEach(([who, lane], i) => {
    assert.ok(lane.far[lane.mouth ?? 3] - lane.far[2] > 8, `${who}: the lane is long enough`)
    for (const [x, z] of spots(lane)) {
      // The door of a house and the steps of a platform are shut to everybody who is not in the lane.
      const inside = lane.pts.length === 4 && Math.hypot(x - lane.pts[2][0], z - lane.pts[2][1]) + Math.hypot(x - lane.pts[0][0], z - lane.pts[0][1]) < lane.far[2] + 2.5
      if (!inside) assert.equal(world.wall({ x, y: height(x, z), z }, 0.4), null, `${who}: the lane is clear`)
      for (const [other, l] of lanes.slice(i + 1))
        if (other !== who) for (const [a, b] of spots(l)) assert.ok(Math.hypot(a - x, b - z) > 3, `${who} and ${other} are apart`)
    }
  })
})
test('nobody is taken along who has not asked, and whoever has left can get on again at once', CABLE, async () => {
  const l = planned.lifts.find((l) => l.cable),
    { lane } = l.ends[0]
  await bring(...mouth(lane))
  const me = comes(lane)
  for (let t = noon; t < noon + 5; t += 0.05) api.update(t, me.p, 0.05)
  assert.equal(api.on, null)
  const door = api.doors.find((d) => Math.hypot(d.x - mouth(lane)[0], d.z - mouth(lane)[1]) < 0.1)
  assert.ok(door.open() && door.what === 'cable car')
  assert.ok(api.enter(me, noon, door))
  let t = await run(api, me, noon, 60, () => api.on.s < 9)
  api.press('KeyE')
  assert.equal(api.on.mode, 'quit')
  t = await run(api, me, t, 1, () => false)
  api.press('KeyE')
  assert.equal(api.on.mode, 'lane', 'they turn round on the way out')
  t = await run(api, me, t, 1, () => false)
  api.press('KeyE')
  t = await run(api, me, t, 30, () => !api.on)
  assert.equal(api.on, null)
  assert.ok(door.open() && api.enter(me, t, door), 'and get on from right there')
  await run(api, me, t, 200, () => api.on?.mode === 'ride')
  assert.equal(api.on?.lift, l)
  api.drop()
  told.length = 0
})
test('nobody skis into the house of a cable car or onto a platform, from any side', async () => {
  const at = [
    ...planned.lifts.filter((l) => l.cable).flatMap((l) => l.ends.map((e) => [name(l), e.lane, 1.5])),
    ...stations.map((s) => [s.name, s.lane, 4]), // the platform begins that far behind the place where its steps end
  ]
  for (const [who, lane, far] of at) {
    const [x, z] = lane.pts[1],
      [a, b] = lane.pts[2],
      yaw = Math.atan2(x - a, z - b)
    await bring(x, z)
    for (const speed of [2, 8, 16])
      for (const aside of [-1, 0, 1]) {
        const me = newSkier(a - Math.sin(yaw) * 5 + Math.cos(yaw) * aside, b - Math.cos(yaw) * 5 - Math.sin(yaw) * aside, world)
        me.yaw = yaw
        me.v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
        for (let i = 0; i < 360; i++) step(me, { turn: 0, forward: true }, world, 1 / 120, () => {})
        const past = (me.p.x - a) * Math.sin(yaw) + (me.p.z - b) * Math.cos(yaw)
        assert.ok(past < far, `${who}: ${past.toFixed(1)} m past the door at ${speed} m/s`)
      }
  }
})
test('the snow is firm wherever people walk to a lift', () => {
  for (const [who, lane, m] of [
    ...planned.lifts.flatMap((l) => (l.lanes ? l.lanes.map((q) => [name(l), q, q.mouth ?? 3]) : l.ends.map((e) => [name(l), e.lane, 3]))),
    ...stations.map((s) => [s.name, s.lane, 3]),
  ])
    for (let i = 1; i <= m; i++) {
      const firm = trodden(planned.stands.pads, ...lane.pts[i])
      assert.ok(firm > 0.45, `${who}: ${firm.toFixed(2)} at ${i}`)
    }
})
for (const skip of [false, true])
  test(`every lift takes people to its other end, ${skip ? 'when they skip the ride' : 'when they ride all the way'}`, async () => {
    told.length = 0
    for (const l of planned.lifts)
      for (const [lane, to] of l.lanes ? l.lanes.map((q) => [q, l.ends[1]]) : l.ends.map((e, i) => [e.lane, l.ends[1 - i]])) {
        await bring(...mouth(lane))
        const me = comes(lane)
        let t = await run(api, me, noon, 200, () => api.on?.mode === 'ride')
        assert.equal(api.on?.lift, l, `${name(l)}: gets on`)
        if (skip) api.press('KeyE')
        else await bring(to.x, to.z)
        t = await run(api, me, t, 260, () => !api.on)
        assert.equal(api.on, null, `${name(l)}: gets off`)
        assert.ok(Math.hypot(me.p.x - to.x, me.p.z - to.z) < 50, `${name(l)}: is at the other end`)
        // Whoever listens hears of both ends, and the last top is where a day may go on from.
        const end = l.ends.indexOf(to)
        assert.deepEqual(
          told.splice(0).map((w) => [w.id, w.name, w.end, w.on]),
          [
            [l.id, l.way.name, 1 - end, true],
            [l.id, l.way.name, end, false],
          ],
        )
        if (end) assert.ok(tops.last.id === l.id && Math.hypot(tops.last.x - to.x, tops.last.z - to.z) < 50)
        skisOn(me, name(l))
      }
  })
test('people take their skis off for a cabin and walk in, and keep them on for a chair and a drag lift', async () => {
  for (const kind of ['cable', 'gondola', 'chair', 'drag']) {
    const l = planned.lifts.find((l) => l.kind === kind)
    if (!l) continue
    const lane = l.lanes ? l.lanes[0] : l.ends[0].lane,
      to = l.ends[1],
      foot = kind === 'cable' || kind === 'gondola',
      seen = { in: new Set(), out: new Set() }
    await bring(...mouth(lane))
    const me = comes(lane)
    let was = null,
      far = 0
    // Nobody is anywhere else from one picture to the next, neither at the door of the cabin nor when they get out of it.
    const watch = (part) => () => {
      const { on } = api
      if (on && /lane|off/.test(on.mode)) seen[part].add(on.gear === 1 ? 'hand' : on.gear ? 'between' : 'on')
      if (on && was && foot) far = Math.max(far, me.p.distanceTo(was))
      was = on && on.mode !== 'ride' ? me.p.clone() : null
      return false
    }
    const both = (f, g) => () => (f(), g())
    let t = await run(api, me, noon, 200, both(watch('in'), () => api.on?.mode === 'ride'))
    assert.equal(api.on?.lift, l)
    await bring(to.x, to.z)
    t = await run(api, me, t, 260, () => api.on?.mode === 'off')
    t = await run(api, me, t, 30, both(watch('out'), () => !api.on))
    for (const part of ['in', 'out']) assert.deepEqual([...seen[part]].sort(), foot ? ['between', 'hand', 'on'] : ['on'], `${name(l)}: ${part}`)
    assert.ok(far < 0.4, `${name(l)}: jumps ${far} m`)
    told.length = 0
  }
})
test('every train goes where you choose, within a few seconds, however long you take to choose', async () => {
  for (const s of stations)
    for (const [k, to] of s.reach.entries()) {
      await bring(...mouth(s.lane))
      const me = comes(s.lane),
        what = `${s.name} to ${stations[to].name}`
      let t = await run(api, me, noon + k * 37, 60, () => api.on?.s < 1)
      t = await run(api, me, t, k * 17, () => false)
      stationButton(to).click()
      const chosen = t
      t = await run(api, me, t, 60, () => api.on?.mode === 'pull')
      assert.ok(t - chosen < 13, `${what}: leaves after ${(t - chosen).toFixed(1)} s`)
      t = await run(api, me, t, 60, () => !api.on)
      assert.ok(Math.hypot(me.p.x - stations[to].x, me.p.z - stations[to].z) < 50, `${what}: arrives`)
      skisOn(me, what)
    }
})
test('you can always leave a platform, also after you have chosen, and the train that was called leaves too', TRAIN, async () => {
  const s = stations.find((s) => s.name === stops[1])
  await bring(...mouth(s.lane))
  let t = noon
  while (!needed(planned.trains.due(s.i, t))) t++
  const me = comes(s.lane),
    friend = open(),
    body = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), pose() {} },
    eye = new THREE.Vector3(s.x + 20, s.foot + 5, s.z)
  t = await run(api, me, t, 60, () => api.on?.s < 1)
  friend.friend(7, api.report(), body)
  friend.update(t + 0.1, eye, 0.05)
  stationButton(s.reach[0]).click()
  // Where no train stands ready, the first pull on the brakes only takes back the choice, and the second one leaves.
  const ask = { back: true },
    from = t
  t = await run(api, me, t, 60, (now) => ((ask.back = (now - from) % 1 > 0.2), !api.on), ask)
  assert.equal(api.on, null)
  // Nothing more is heard from them. Once the train is out of the way, it is as quiet as if nobody had called one.
  const quiet = open()
  for (let u = t; u < t + 40; u += 0.1) friend.update(u, eye, 0.1)
  for (const r of [api, friend, quiet]) r.update(t + 40, eye, 0.1)
  assert.equal(friend.hum, quiet.hum)
  assert.equal(api.hum, quiet.hum)
})
test('whoever leaves a platform and goes back in gets the train that they had called, and not a second one', TRAIN, async () => {
  const s = stations.find((s) => s.name === stops[1])
  await bring(...mouth(s.lane))
  let t = noon
  while (!needed(planned.trains.due(s.i, t))) t++
  const me = comes(s.lane)
  api.enter(me, t)
  const { call } = api.on
  assert.ok(call)
  t = await run(api, me, t, 2, () => false)
  api.press('KeyE')
  t = await run(api, me, t, 0.9, () => false)
  assert.ok(call.t1 > t)
  api.press('KeyE')
  assert.equal(api.on.mode, 'lane')
  assert.equal(api.on.call, call)
  assert.equal(call.t1, 0)
  api.drop()
})
test('nobody gets on when nothing leaves any more, and whoever waits then can ski out again', async () => {
  const loops = planned.lifts.filter((l) => l.loop),
    long = loops.find((l) => l.loop.secs > 140) || loops.reduce((a, b) => (b.loop.secs > a.loop.secs ? b : a))
  for (const l of [planned.lifts.find((l) => l.cable), long, loops.find((l) => l.hours === TILL_LATE)].filter(Boolean)) {
    const lane = l.cable ? l.ends[0].lane : l.lanes[0]
    await bring(...mouth(lane))
    for (const early of [1, 4, 8, 20, 40]) {
      const last = l.cable ? untilLast(0) + 1 : untilLast(0, l.hours) - Math.max(0, l.loop.secs - 85),
        me = comes(lane)
      let t = await run(api, me, last - early, 60, () => api.on?.mode === 'ride')
      if (api.on?.mode === 'ride') {
        await bring(l.ends[1].x, l.ends[1].z)
        t = await run(api, me, t, 200, () => !api.on)
        assert.ok(t % (DAY + NIGHT) < l.hours.empties + 20, `${name(l)}: arrives before the night`)
      } else if (api.on) {
        assert.match(api.hint(me), new RegExp(`^(${LIFTS.closed}|${LIFTS.allClosed})$`))
        await run(api, me, t, 60, () => !api.on, { back: true })
      }
      assert.equal(api.on, null, `${name(l)}: is free again`)
    }
  }
  const cable = planned.lifts.find((l) => l.cable)?.cable
  if (cable) assert.ok(gone(cable, DAY + 60) && !gone(cable, noon) && TRIPS > 1)
})
test('when the ground at the other end does not come, you are back where you left', TRAIN, async () => {
  const s = stations.find((s) => s.name === stops[1]),
    lift = planned.lifts.find((l) => l.loop)
  let asked = 0
  const r = open(async (x, z) => {
    if (asked++ % 2 === 0) throw new Error('no network')
    await bring(x, z)
  })
  for (const lane of [s.lane, lift.lanes[0]]) {
    await bring(...mouth(lane))
    const me = comes(lane)
    let t = await run(r, me, noon, 200, () => r.on?.mode === 'ride' || (r.on?.station && r.on.s < 1))
    if (r.on.station) stationButton(s.reach[0]).click()
    else r.press('KeyE')
    t = await run(r, me, t, 60, () => !r.on)
    assert.equal(r.on, null)
    assert.ok(Math.hypot(me.p.x - mouth(lane)[0], me.p.z - mouth(lane)[1]) < 4)
    if (lane !== s.lane) skisOn(me, 'back again') // there are houses across the road from the station
  }
})
test('a day that begins at the top of a chairlift begins on the chair, and nowhere else or at night', async () => {
  const begun = []
  for (const at of area().starts) {
    await bring(at.x, at.z)
    const me = newSkier(at.x, at.z, world),
      r = open()
    r.update(START, me.p, 0)
    assert.ok(!r.arrive(me, DAY + NIGHT - 5), `${at.name}: the chairs stand still`)
    if (!r.arrive(me, START)) continue
    begun.push(at.id)
    const { lift } = r.on
    assert.equal(lift.kind, 'chair')
    assert.ok(me.p.y > height(me.p.x, me.p.z) + 1, `${at.name}: up on the rope`)
    const off = await run(r, me, START, 30, () => r.on?.mode !== 'ride')
    assert.ok(off - START > 8 && off - START < 14, `${at.name}: off after ${off - START} s`)
    const beside = r.tops.find((t) => t.off === lift.ends[1].off).got(2)
    assert.ok(beside.length < 4 && !beside.some((o) => o.side === r.on.side), `${at.name}: whoever had that seat does not get off as well`)
    await run(r, me, off, 60, () => !r.on)
    skisOn(me, at.name)
    assert.ok(Math.hypot(me.p.x - at.x, me.p.z - at.z) < 150, `${at.name}: not far from there`)
  }
  if (WENGEN) assert.deepEqual(begun, ['lauberhorn', 'eigergletscher'])
})
test('from every station you can go to all the stops, and the houses on the tops are solid', () => {
  const at = planned.trains.stations
  for (const stop of stops) {
    const there = at.findIndex((s) => s.name === stop)
    assert.ok(there >= 0, `there is no station called ${stop}`)
    at.forEach((s, i) => assert.ok(i === there || s.reach.includes(there), `${s.name} has no way to ${stop}`))
  }
  if (WENGEN) assert.deepEqual(planned.lodges.map((l) => l.kind).sort(), ['chalet', 'lookout'])
  for (const l of planned.lodges)
    assert.ok(
      planned.boxes.some((b) => b.stops && Math.hypot(b.x - l.x, b.z - l.z) < 6),
      l.kind,
    )
})
