// Rides every lift and every train of the real Wengen, from the queue to skiing away at the other end.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
globalThis.location = new URL('http://x/?area=wengen')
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
  THREE = await import('three'),
  { DAY, EMPTIES, NIGHT, untilLast } = await import('../public/clock.js'),
  { coarse } = await import('../public/maps.js'),
  { plan, rides, stand } = await import('../public/rides.js'),
  { needed } = await import('../public/railway.js'),
  { cleared, gone, level, TRIPS } = await import('../public/ropeway.js'),
  { newSkier, step } = await import('../public/ski.js'),
  { unpack, unpackFar } = await import('../public/unpack.js'),
  { obstacles } = await import('../public/world.js')

const { west, north, stops } = area(),
  LONG = 512,
  file = (name) => readFileSync(new URL(`../public/wengen/${name}`, import.meta.url)),
  about = JSON.parse(file('area.json')),
  maps = await unpackFar(file('far.bin')),
  far = coarse([maps.near, maps.rim]),
  edge = [west + about.first * LONG + 40, west + about.columns * LONG - 40, north + 40, north + about.rows * LONG - 40],
  planned = plan({ ...about, stops, edge }, far)

// The ground as the worker makes it, with only the pieces near by in memory.
const pieces = new Map(),
  at = (v, from) => Math.floor((v - from) / LONG)
async function bring(x, z) {
  for (let r = at(z - 150, north); r <= at(z + 150, north); r++)
    for (let c = at(x - 150, west); c <= at(x + 150, west); c++) {
      const key = `${c}_${r}`
      const had = pieces.get(key)
      if (had) {
        // The ones that were used last are kept.
        pieces.delete(key)
        pieces.set(key, had)
        continue
      }
      const { H, trees } = await unpack(file(`${key}.bin`), c, r),
        [x0, z0] = [west + c * LONG, north + r * LONG],
        pads = planned.pads.filter((p) => p.x > x0 - 60 && p.z > z0 - 60 && p.x < x0 + LONG + 60 && p.z < z0 + LONG + 60)
      for (let i = 0; pads.length && i < H.length; i++)
        H[i] = level(pads, x0 + ((i % 264) - 4) * 2, z0 + (Math.floor(i / 264) - 4) * 2, H[i])
      const wood = Array.from({ length: trees.length / 5 }, (_, i) => Array.from(trees.subarray(i * 5, i * 5 + 5)))
        .filter(([x, , z]) => !cleared(planned.stands.clear, x, z))
        .map(([x, y, z, h]) => [x, level(pads, x, z, y), z, h])
      world.plant(wood)
      pieces.set(key, { H, x0, z0, wood })
      if (pieces.size > 24) {
        const [old, { wood }] = pieces.entries().next().value
        world.fell(wood)
        pieces.delete(old)
      }
    }
}
const pieceAt = (x, z) => pieces.get(`${at(x, west)}_${at(z, north)}`)
function height(x, z) {
  const p = pieceAt(x, z)
  if (!p) return far(x, z)
  const u = (x - p.x0) / 2 + 4,
    v = (z - p.z0) / 2 + 4,
    i = (v | 0) * 264 + (u | 0),
    [s, t] = [u % 1, v % 1]
  return (p.H[i] * (1 - s) + p.H[i + 1] * s) * (1 - t) + (p.H[i + 264] * (1 - s) + p.H[i + 265] * s) * t
}
const world = {
  ...obstacles(),
  runs: [],
  edge,
  height,
  sure: (x, z) => !!pieceAt(x, z),
  piste: () => 1,
  normal(x, z) {
    const u = (height(x - 2, z) - height(x + 2, z)) / 4,
      v = (height(x, z - 2) - height(x, z + 2)) / 4,
      l = 1 / Math.hypot(u, 1, v)
    return [u * l, l, v * l]
  },
}
stand(planned, world)

const open = (ready = bring) => rides(new THREE.Scene(), world, planned, { ready })
const api = open(),
  { stations } = planned.trains,
  hero = { visible: true, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), pose() {} },
  rig = { on: false },
  noon = 100
// Somebody who is about to ski in between the ropes of a lane.
function comes(lane) {
  const [a, b] = [lane.pts[3], lane.pts[2]],
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1]),
    me = newSkier(a[0] + Math.sin(yaw) * 0.6, a[1] + Math.cos(yaw) * 0.6, world)
  me.yaw = yaw
  me.v.set(2 * Math.sin(yaw), 0, 2 * Math.cos(yaw))
  return me
}
const stationButton = (i) => names.find((b) => b.textContent === stations[i].name)
// Lets time run until `done` says yes, and answers with the time.
async function run(r, me, t, secs, done, ask = { forward: true }) {
  for (const end = t + secs; t < end && !done(t);) {
    const dt = r.on?.mode === 'ride' ? 0.25 : 0.05
    t += dt
    if (r.on) r.step(me, t, dt, ask, rig)
    if (!r.on) r.enter(me, t)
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
  assert.equal(crash, '', `${what}: skis on`)
  assert.ok(me.p.distanceTo(from) > 5, `${what}: gets away, and not only ${me.p.distanceTo(from).toFixed(1)} m`)
}
const name = (l) => `${l.id} ${l.way.name}`

test('nothing on the map is too near its edge, and a lift that stands twice in the survey is there once', () => {
  assert.deepEqual(planned.without, [])
  assert.equal(planned.lifts.filter((l) => /^Bodmi/.test(l.way.name)).length, 1)
  assert.deepEqual(plan({ ...about, edge: [edge[0], 6300, -6600, 6800] }, far).without, ['Zweilütschinen'])
})
test('every lane can be skied into, and none goes through a wall or across another one', () => {
  const lanes = [
    ...planned.lifts.flatMap((l) => (l.lanes || l.ends.map((e) => e.lane)).map((lane) => [name(l), lane])),
    ...stations.map((s) => [s.name, s.lane]),
  ]
  const spots = ({ pts }) =>
    [1, 2, 3].flatMap((i) =>
      Array.from({ length: 21 }, (_, k) => [0, 1].map((j) => pts[i - 1][j] + ((pts[i][j] - pts[i - 1][j]) * k) / 20)),
    )
  lanes.forEach(([who, lane], i) => {
    assert.ok(Math.hypot(lane.pts[2][0] - lane.pts[3][0], lane.pts[2][1] - lane.pts[3][1]) > 8, `${who}: the lane is long enough`)
    for (const [x, z] of spots(lane)) {
      assert.equal(world.wall({ x, y: height(x, z), z }, 0.4), null, `${who}: the lane is clear`)
      for (const [other, l] of lanes.slice(i + 1))
        if (other !== who) for (const [a, b] of spots(l)) assert.ok(Math.hypot(a - x, b - z) > 3, `${who} and ${other} are apart`)
    }
  })
})
for (const skip of [false, true])
  test(`every lift takes people to its other end, ${skip ? 'when they skip the ride' : 'when they ride all the way'}`, async () => {
    for (const l of planned.lifts)
      for (const [lane, to] of l.lanes ? l.lanes.map((q) => [q, l.ends[1]]) : l.ends.map((e, i) => [e.lane, l.ends[1 - i]])) {
        await bring(...lane.pts[3])
        const me = comes(lane)
        let t = await run(api, me, noon, 200, () => api.on?.mode === 'ride')
        assert.equal(api.on?.lift, l, `${name(l)}: gets on`)
        if (skip) api.press('KeyE')
        else await bring(to.x, to.z)
        t = await run(api, me, t, 260, () => !api.on)
        assert.equal(api.on, null, `${name(l)}: gets off`)
        assert.ok(Math.hypot(me.p.x - to.x, me.p.z - to.z) < 32, `${name(l)}: is at the other end`)
        skisOn(me, name(l))
      }
  })
test('every train goes where you choose, within a few seconds, however long you take to choose', async () => {
  for (const s of stations)
    for (const [k, to] of s.reach.entries()) {
      await bring(...s.lane.pts[3])
      const me = comes(s.lane),
        what = `${s.name} to ${stations[to].name}`
      let t = await run(api, me, noon + k * 37, 60, () => api.on?.s < 1)
      t = await run(api, me, t, k * 17, () => false)
      stationButton(to).click()
      const chosen = t
      t = await run(api, me, t, 60, () => api.on?.mode === 'pull')
      assert.ok(t - chosen < 13, `${what}: leaves after ${(t - chosen).toFixed(1)} s`)
      t = await run(api, me, t, 60, () => !api.on)
      assert.ok(Math.hypot(me.p.x - stations[to].x, me.p.z - stations[to].z) < 32, `${what}: arrives`)
      skisOn(me, what)
    }
})
test('you can always leave a platform, also after you have chosen, and the train that was called leaves too', async () => {
  const s = stations.find((s) => s.name === 'Wengen')
  await bring(...s.lane.pts[3])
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
  t = await run(api, me, t, 60, () => !api.on, { back: true })
  assert.equal(api.on, null)
  // Nothing more is heard from them. Once the train is out of the way, it is as quiet as if nobody had called one.
  const quiet = open()
  for (let u = t; u < t + 40; u += 0.1) friend.update(u, eye, 0.1)
  for (const r of [api, friend, quiet]) r.update(t + 40, eye, 0.1)
  assert.equal(friend.hum, quiet.hum)
  assert.equal(api.hum, quiet.hum)
})
test('nobody gets on when nothing leaves any more, and whoever waits then can ski out again', async () => {
  for (const l of [planned.lifts.find((l) => l.cable), planned.lifts.find((l) => l.loop?.secs > 140)]) {
    const lane = l.cable ? l.ends[0].lane : l.lanes[0]
    await bring(...lane.pts[3])
    for (const early of [1, 4, 8, 20, 40]) {
      const last = l.cable ? untilLast(0) + 1 : untilLast(0) - Math.max(0, l.loop.secs - 85),
        me = comes(lane)
      let t = await run(api, me, last - early, 60, () => api.on?.mode === 'ride')
      if (api.on?.mode === 'ride') {
        await bring(l.ends[1].x, l.ends[1].z)
        t = await run(api, me, t, 200, () => !api.on)
        assert.ok(t % (DAY + NIGHT) < EMPTIES + 20, `${name(l)}: arrives before the night`)
      } else if (api.on) {
        assert.match(api.hint(me, ''), /shut/)
        await run(api, me, t, 60, () => !api.on, { back: true })
      }
      assert.equal(api.on, null, `${name(l)}: is free again`)
    }
  }
  const { cable } = planned.lifts.find((l) => l.cable)
  assert.ok(gone(cable, DAY + 60) && !gone(cable, noon) && TRIPS > 1)
})
test('when the ground at the other end does not come, you are back where you left', async () => {
  const s = stations.find((s) => s.name === 'Wengen'),
    lift = planned.lifts.find((l) => l.loop)
  let asked = 0
  const r = open(async (x, z) => {
    if (asked++ % 2 === 0) throw new Error('no network')
    await bring(x, z)
  })
  for (const lane of [s.lane, lift.lanes[0]]) {
    await bring(...lane.pts[3])
    const me = comes(lane)
    let t = await run(r, me, noon, 200, () => r.on?.mode === 'ride' || (r.on?.station && r.on.s < 1))
    if (r.on.station) stationButton(s.reach[0]).click()
    else r.press('KeyE')
    t = await run(r, me, t, 60, () => !r.on)
    assert.equal(r.on, null)
    assert.ok(Math.hypot(me.p.x - lane.pts[3][0], me.p.z - lane.pts[3][1]) < 4)
    skisOn(me, 'back again')
  }
})
test('from every station you can go to Mürren, and the houses on the tops are solid', () => {
  const at = planned.trains.stations,
    there = at.findIndex((s) => s.name === 'Mürren')
  assert.ok(there >= 0)
  at.forEach((s, i) => assert.ok(i === there || s.reach.includes(there), `${s.name} has no way to Mürren`))
  assert.deepEqual(planned.lodges.map((l) => l.kind).sort(), ['chalet', 'lookout'])
  for (const l of planned.lodges)
    assert.ok(
      planned.boxes.some((b) => b.stops && Math.hypot(b.x - l.x, b.z - l.z) < 6),
      l.kind,
    )
})
