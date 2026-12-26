// The other people: that they ski like people, that they stay on the runs, and that every game shows the same ones.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { at, attend, BEGINNER, course, EXPERT, INTERMEDIATE, knock, late, LEVELS, patience, person, populate, spread, stands, swerve } from '../public/crowd.js'
import { coarse } from '../public/maps.js'
import { ROCK, pitch } from '../public/ski.js'
import { atlas, readVillage, solids } from '../public/houses.js'
import { offPiste } from '../public/lines.js'
import { runOf } from '../public/stream.js'
import { trace, unpack, unpackFar } from '../public/unpack.js'
import { build, obstacles } from '../public/world.js'
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const slope = (x, z) => -z * (0.2 + 0.1 * Math.sin(z / 200)),
  line = { pts: Array.from({ length: 900 }, (_, i) => [30 * Math.sin(i / 90), i * 1.6, 12]) },
  courses = LEVELS.map((l) => course(line, slope, l)),
  folkOf = (l, n = 60, from = 0) => Array.from({ length: n }, (_, i) => person(i + from, courses[l], LEVELS[l]))

const mix = (a, b, t) => a + (b - a) * t
// Whether there is a cliff on the way from one place to another, and not only a steep slope. The ground is measured in every direction, because someone who leaves a shelf at a
// slant also crosses the face of the cliff at a slant.
function sheer(height, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)) + 1
  for (let i = 0; i <= n; i++) {
    const x = mix(a.x, b.x, i / n),
      z = mix(a.z, b.z, i / n)
    for (let way = 0; way < 8; way++) {
      const u = 2.5 * Math.sin((way * Math.PI) / 4),
        v = 2.5 * Math.cos((way * Math.PI) / 4)
      if (height(x - u, z - v) - height(x + u, z + v) > 12) return true
    }
  }
  return false
}

test('everybody moves without a jump, no faster than a person can and with turns that legs can hold', () => {
  for (const l of [BEGINNER, INTERMEDIATE, EXPERT]) {
    let fastest = 0,
      quick = 0,
      sharp = 0,
      hops = 0
    for (const o of folkOf(l, 30)) {
      let old = null
      for (let t = 100; t < 500; t += 1 / 20) {
        const p = {}
        at(o, t, p)
        assert.ok(Object.values(p).flat().every(Number.isFinite))
        if (old && old.lap === p.lap) {
          const d = Math.hypot(p.x - old.x, p.z - old.z) * 20
          fastest = Math.max(fastest, d)
          hops = Math.max(hops, Math.abs(d - p.speed))
          quick = Math.max(quick, Math.abs(p.speed - old.speed) * 20)
          sharp = Math.max(sharp, Math.abs(wrap(p.yaw - old.yaw)) * 20)
        }
        old = p
      }
    }
    assert.ok(fastest < [7, 14, 20][l], `${LEVELS[l].name}: ${fastest} m/s`)
    assert.ok(hops < 2.5 && quick < 14 && sharp < 5, `${LEVELS[l].name}: ${hops} ${quick} ${sharp}`)
  }
})

test('everybody leans into their turns, to both sides', () => {
  for (const l of [INTERMEDIATE, EXPERT]) {
    const o = Object.assign(folkOf(l, 1, 4)[0], { holds: [] })
    let left = 0,
      right = 0,
      slow = 1e9,
      fast = 0
    for (let t = 0; t < 60; t += 0.1) {
      const [q, p, r] = [-0.1, 0, 0.1].map((d) => (at(o, o.lap * 2 - o.from + o.waits + 20 + t + d, (o.q = {})), o.q))
      const bend = wrap(r.yaw - r.skid - q.yaw + q.skid)
      if (Math.abs(p.pull) > 0.1) assert.equal(Math.sign(p.pull), Math.sign(bend), 'the lean and the turn go to the same side')
      left = Math.max(left, p.pull)
      right = Math.min(right, p.pull)
      slow = Math.min(slow, p.speed)
      fast = Math.max(fast, p.speed)
    }
    assert.ok(left > 0.12 && right < -0.12 && fast > slow * 1.1, `${left} ${right} ${slow} ${fast}`)
  }
})
test('beginners are slow and wander over the whole run, and experts are fast and turn short', () => {
  const [slow, middle, quick] = LEVELS.map((_, l) => {
    let [v, n, turns, metres, wide] = [0, 0, 0, 0, 0]
    for (const o of folkOf(l, 40)) {
      o.holds = []
      let [low, high, side] = [1e9, -1e9, 0]
      for (let t = 0; t < Math.min(o.moves - 20, 140); t += 0.2) {
        const p = {}
        at(o, o.lap * 2 - o.from + o.waits + 10 + t, p)
        v += p.speed
        metres += p.speed * 0.2
        n++
        ;[low, high] = [Math.min(low, p.off), Math.max(high, p.off)]
        assert.ok(l === BEGINNER ? p.plough > 0.4 || p.slip : p.plough === 0)
        const way = Math.sign(p.pull)
        if (way && way !== side) {
          turns++
          side = way
        }
      }
      wide += (high - low) / 40
    }
    return { v: v / n, each: metres / turns, wide }
  })
  assert.ok(slow.v < 4 && slow.v < middle.v * 0.6 && middle.v < quick.v * 0.8, `${slow.v} ${middle.v} ${quick.v}`)
  assert.ok(slow.wide > 14 && slow.wide > middle.wide * 1.3, `${slow.wide} ${middle.wide} m of a run of 24`)
  assert.ok(quick.each < 15 && quick.each < middle.each, `a turn every ${quick.each} and ${middle.each} m`)
})
test('where somebody is only depends on the time, and those who follow never pass', () => {
  const way = courses[INTERMEDIATE],
    lead = person(7, way),
    all = [lead, ...[1, 2, 3].map((k) => person(7 + k, way, LEVELS[INTERMEDIATE], lead, k))].map((o, k) => Object.assign(o, { tail: k === 3 })),
    a = {},
    b = {}
  at(lead, 1234.5, a)
  for (let t = 0; t < 900; t += 7) at(all[2], t, b)
  at(lead, 1234.5, b)
  assert.deepEqual(a, b)
  for (let t = 100; t < 900; t += 0.5) {
    const z = all.map((o) => (at(o, t, b), { ...b }))
    for (let k = 1; k < 4; k++) {
      const [a, b] = [z[k - 1], z[k]]
      if (a.lap === b.lap) assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.6 && b.phi <= a.phi + 1e-6, `${t} ${k}`)
    }
  }
})

test('whoever is knocked down slides, lies there, gets up and has caught up again a while later', () => {
  for (const l of [BEGINNER, INTERMEDIATE, EXPERT])
    for (const o of folkOf(l, 12, 30)) {
      const twin = { ...o },
        plain = { ...o }
      let sec = 400
      const p = {}
      while ((at(o, sec, p), p.speed < 1.5 || p.down)) sec++
      assert.ok(knock(o, sec, 5, 2) && knock(twin, sec, 5, 2))
      assert.ok(!knock(o, sec + 3, 5, 0), 'not while they are down')
      const { down } = o.hit
      let old = null,
        slid = 0
      for (let t = sec; t < sec + 60; t += 1 / 30) {
        const a = {},
          b = {}
        at(o, t, a)
        at(twin, t, b)
        assert.deepEqual(a, b)
        if (t < sec + down - 0.1 && t > sec + 0.1) assert.ok(a.down > 0 && a.speed === 0)
        if (t > sec + 0.9 && t < sec + 2) assert.equal(a.down, 1)
        assert.ok(Math.abs(a.off) <= a.room + 0.01, `${a.off} of ${a.room}`)
        if (old && old.lap === a.lap) {
          const d = Math.hypot(a.x - old.x, a.z - old.z)
          assert.ok(d * 30 < 32, `${d * 30} m/s at ${t - sec}`)
          if (t < sec + down) slid += d
        }
        old = a
      }
      assert.ok(slid > 0.4 && slid < 12.1, `${slid}`)
      assert.equal(late(o, sec + 50), 0)
      const [a, b] = [{}, {}]
      at(o, sec + 60, a)
      at(plain, sec + 60, b)
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6)
    }
})
test('nobody appears or disappears while somebody looks', () => {
  const folk = folkOf(INTERMEDIATE, 60),
    // Whoever watches sees everything between two lines, and later looks elsewhere.
    looks = (t) => (x, z) => ((t % 400 < 260 ? z > 300 && z < 900 : z < 300) ? 1 : z > 1300 ? -1 : 0),
    open = () => true
  let changes = 0
  for (const o of folk) {
    let old = 0,
      q = {}
    for (let t = 0; t < 1500; t += 0.1) {
      const p = {},
        seen = looks(t),
        there = attend(o, t, open, p, { seen, near: () => true, anew: t === 0, dt: 0.1 })
      if (t && !!there !== !!old) {
        changes++
        const at = there ? p : q
        assert.ok(seen(at.x, at.z) <= 0 || (!there && old < 0.1), `at ${at.z} after ${t} s`)
        if (seen(at.x, at.z) < 0) assert.ok(Math.max(there, old) < 0.15, 'far away it goes little by little')
      }
      // Nor does anybody hop from the bottom to the top.
      if (there && old) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 3 || seen(p.x, p.z) < 1)
      ;[old, q] = [there, p]
    }
  }
  assert.ok(changes > 40)
})
test('they do not gather by the hundred at the end of a run that somebody looks at', () => {
  const folk = folkOf(INTERMEDIATE, 300),
    waits = patience(),
    p = {},
    // Somebody stands near the end and never looks away from it.
    seen = (x, z) => (z > 900 ? 1 : 0),
    view = { seen, near: () => true, dt: 0.1, tired: (x, z) => waits.tired(Math.hypot(x, z - 1500)) }
  let most = 0
  for (let t = 500; t < 1700; t += 0.1) {
    let over = 0
    waits.next(0.1)
    for (const o of folk) {
      const old = o.there
      attend(o, t, () => true, p, { ...view, anew: t === 500 })
      if (t > 500 && old && !o.there) assert.ok(old < 0.1 || seen(p.x, p.z) < 1, 'nobody goes all at once')
      const time = t + o.from
      if (o.on !== null && o.on !== undefined && o.on !== Math.floor(time / o.lap)) over++
    }
    most = Math.max(most, over)
  }
  assert.ok(most > 10 && most < 60, `${most}`)
})
test('good skiers make way for a player and stay on the run, and beginners do not', () => {
  for (const l of [BEGINNER, EXPERT]) {
    let near = 0
    for (const o of folkOf(l, 20, 50)) {
      o.holds = []
      let least = 9
      const start = o.lap * 2 - o.from + o.waits + 25,
        me = {}
      at(o, start + 5, me)
      for (let t = 0; t < 8; t += 1 / 60) {
        const p = {}
        at(o, start + t, p)
        swerve(o, p, [me], 1 / 60)
        assert.ok(Math.abs(p.off) <= p.room + 1e-6)
        least = Math.min(least, Math.hypot(p.x - me.x, p.z - me.z))
      }
      near += least / 20
    }
    assert.ok(l === BEGINNER ? near < 0.1 : near > 1.2, `${LEVELS[l].name}: ${near} m`)
  }
})

/* ---------- the two mountains ---------- */
const levelsOf = (folk) => LEVELS.map((l) => folk.filter((o) => o.level === l))
test('at home they stay on the groomed runs, but for a few of the best, who go round the trees', async () => {
  const world = build(),
    ways = offPiste(world).filter((l) => l.path),
    folk = await populate(800, { runs: world.runs, ways, height: world.height, clear: world.clear }),
    wild = folk.filter((o) => o.wild),
    p = {}
  assert.equal(folk.length, 800)
  assert.ok(wild.length > 5 && wild.length < 50 && wild.every((o) => o.level === LEVELS[EXPERT]), `${wild.length}`)
  for (const o of folk)
    for (let t = 0; t < o.lap; t += o.wild ? 0.5 : 4) {
      at(o, 9000 + t, p)
      if (o.wild) assert.ok(world.clear(p.x, p.z, 0.45), `into a tree at ${p.x}, ${p.z}`)
      else assert.ok(world.piste(p.x, p.z) > 0.7, `off the run at ${p.x}, ${p.z}`)
    }
})
test('in Wengen nobody leaves the groomed snow, and nobody comes near a cliff, a rock or a house', async () => {
  const folder = new URL('../public/wengen/', import.meta.url),
    file = (name) => readFileSync(new URL(name, folder)),
    about = JSON.parse(file('area.json')),
    runs = about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
    maps = await unpackFar(file('far.bin')),
    { houses } = await readVillage(file('village.bin')),
    things = obstacles()
  things.build(houses.flatMap(solids))
  const folk = await populate(2400, { runs, height: coarse([maps.near, maps.rim]), clear: things.clear }),
    [slow, middle, quick] = levelsOf(folk)
  assert.ok(slow.length > 500 && middle.length > 700 && quick.length > 400, `${slow.length} ${middle.length} ${quick.length}`)
  // The real ground, in the pieces that anybody comes to.
  const pieces = new Map(),
    keyOf = (x, z) => `${Math.floor((x - about.west) / 512)}_${Math.floor((z - about.north) / 512)}`,
    places = folk.flatMap((o) => Array.from({ length: 24 }, (_, i) => ({ ...(at(o, 7000 + (i * o.lap) / 23.7, (o.q = {})), o.q), o })))
  for (const { x, z } of places) for (const a of [-12, 12]) for (const b of [-12, 12]) pieces.set(keyOf(x + a, z + b), null)
  await Promise.all([...pieces.keys()].map(async (k) => pieces.set(k, await unpack(file(`${k}.bin`), ...k.split('_').map(Number), about))))
  const height = (x, z) => pieces.get(keyOf(x, z)).height(x, z),
    points = atlas(runs.flatMap((r) => r.pts.map(([x, z, w]) => ({ x, z, w, r }))), 32, () => 20),
    far = (p, x, z) => Math.hypot(p.x - x, p.z - z),
    near = (x, z) => Math.min(...points.at(x, z).map((p) => far(p, x, z) - p.w))
  let edge = -9,
    over = 0
  for (const { x, z, o } of places) {
    const off = near(x, z)
    edge = Math.max(edge, off)
    if (off > 0) over++
    assert.ok(pitch(height, x, z) < ROCK, `${o.i} is on rock at ${x}, ${z}`)
    assert.ok(!sheer(height, { x, z }, { x, z }), `${o.i} is at a cliff at ${x}, ${z}`)
    const inside = !things.clear(x, z, 0) && houses.some((h) => far(h, x, z) < Math.min(h.w, h.d) / 2)
    assert.ok(!inside, `${o.i} is in a house at ${x}, ${z}`)
  }
  // Beside the width that the map gives a run there are two more metres of groomed snow. Only one hairpin needs a little of that.
  assert.ok(edge < 1 && over < places.length / 2000, `${edge} m over the side, ${over} of ${places.length}`)
  // Who skis where: the easy runs belong to the beginners, and the steep ones to the best.
  const colourAt = (x, z) => points.at(x, z).reduce((a, b) => (far(b, x, z) < far(a, x, z) ? b : a)).r.colour,
    on = (level, colour) => places.filter((p) => p.o.level === level && colourAt(p.x, p.z) === colour).length
  const [beginner, , expert] = LEVELS
  const total = (l) => places.filter((p) => p.o.level === l).length
  assert.ok(on(beginner, 'blue') > total(beginner) * 0.9 && on(beginner, 'black') < total(beginner) * 0.02)
  assert.ok(on(expert, 'blue') < total(expert) * 0.35 && on(expert, 'black') > total(expert) * 0.3)
})
test('some ride a board, and those with a sledge only go where it is gentle, but for the end of their way', async () => {
  const world = build(),
    folk = await populate(800, { runs: world.runs, height: world.height, clear: world.clear }),
    of = (kind) => folk.filter((o) => (o.kind || 0) === kind)
  assert.ok(of(1).length > 160 && of(1).length < 320, `${of(1).length} on boards`)
  assert.ok(of(2).length > 0 && of(2).length < 60, `${of(2).length} on sledges`)
  for (const o of of(2)) {
    let steep = 0
    for (let i = 0; i < 40; i++) {
      const p = at(o, 7000 + (i * o.lap) / 40, {})
      if (p && !p.still) steep += pitch(world.height, p.x, p.z) > 0.45 ? 1 : 0
    }
    assert.ok(steep < 5, `${o.i} is on a steep slope ${steep} times`)
  }
})
test('2,400 people cost little', () => {
  const all = Array.from({ length: 2400 }, (_, i) => person(i, courses[i % 3], LEVELS[i % 3])),
    p = {},
    near = (x, z) => z < 200,
    go = () => {
      for (let k = 0; k < 20; k++) for (const o of all) at(o, k, p, near)
    }
  go()
  const t = performance.now()
  go()
  assert.ok((performance.now() - t) / 20 < 8, `${(performance.now() - t) / 20} ms for each picture`)
})

test('those who are close to each other make room, and whoever is down can be told from whoever is not', () => {
  const run = (makes) => {
    // One behind the other on the same line, and the one behind is faster.
    const one = (z, speed) => ({ p: { x: 0, z, yaw: 0, skid: 0, speed, across: [1, 0], still: 0, down: 0, off: 0, room: 6 }, level: LEVELS[INTERMEDIATE] }),
      a = one(0, 11),
      b = one(20, 4)
    let least = 1e9,
      quick = 0
    for (let t = 0; t < 6; t += 1 / 60) {
      for (const o of [a, b]) {
        const was = o.aside || 0
        Object.assign(o.p, { x: 0, off: 0, z: o.p.z + o.p.speed / 60 })
        swerve(o, o.p, [], 1 / 60)
        quick = Math.max(quick, Math.abs((o.aside || 0) - was) * 60)
      }
      if (makes) spread([a, b], 1 / 60)
      least = Math.min(least, Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z))
    }
    return { least, quick }
  }
  assert.ok(run(false).least < 0.2)
  const { least, quick } = run(true)
  assert.ok(least > 0.9, `${least} m`)
  assert.ok(quick < 4, `${quick} m/s to the side`)

  const [o] = folkOf(EXPERT, 1, 40),
    p = {}
  let sec = 400
  while ((at(o, sec, p), p.speed < 2 || p.down)) sec++
  assert.ok(stands(o, sec, p))
  assert.ok(knock(o, sec, 6, 0))
  for (const t of [1, 4, 9, 18, 19.9]) {
    at(o, sec + t, p)
    assert.ok(!stands(o, sec + t, p) && !knock(o, sec + t, 6, 0))
  }
  at(o, sec + 40, p)
  assert.equal(stands(o, sec + 40, p), !p.down)
})
