// The queues and the people who ski past them: no queue lies on a run where there is snow beside it, and nobody skis through one.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { at, BEGINNER, course, EXPERT, LEVELS, past, person, populate, swerve } from '../public/crowd.js'
import { readVillage, solids } from '../public/houses.js'
import { coarse } from '../public/maps.js'
import { corral } from '../public/boarding.js'
import { filled, LANES, mouthAt, spot } from '../public/queue.js'
import { plan } from '../public/rides.js'
import { runOf } from '../public/stream.js'
import { trace, unpackFar } from '../public/unpack.js'
import { known } from '../public/ways.js'
import { build, obstacles } from '../public/world.js'
import { REAL, small } from './tested.js'

const { cos, floor, hypot, min, sin } = Math
const nearest = (line, x, z) => min(...line.map(([u, v]) => hypot(u - x, v - z)))
// How often somebody of `folk` is within 2 m of the middle of a queue in one lap, and whose queue it is.
function through(folk, queues) {
  const cells = new Map(),
    key = (x, z) => `${floor(x / 64)} ${floor(z / 64)}`,
    out = [],
    p = {}
  for (const q of queues)
    for (const [x, z] of q.line)
      for (const a of [-20, 20]) for (const b of [-20, 20]) (cells.get(key(x + a, z + b)) || cells.set(key(x + a, z + b), new Set()).get(key(x + a, z + b))).add(q)
  const close = (x, z) => cells.has(key(x, z))
  for (const o of folk)
    for (let t = 0; t < o.lap; t += 0.4)
      if (at(o, 9000 + t, p, close)) for (const q of cells.get(key(p.x, p.z)) || []) if (nearest(q.line, p.x, p.z) < 2) out.push(`${o.i} ${q.name}`)
  return [...new Set(out)]
}

for (const { id, data, stops } of REAL.filter((a) => !a.hidden && !a.wild))
  test(`in ${id} the queues keep off the runs, and nobody of the crowd skis through one`, async () => {
    const file = (name) => readFileSync(new URL(`../public/${data}${name}`, import.meta.url)),
      about = { ...JSON.parse(file('area.json')), ways: JSON.parse(file('ways.json')) },
      maps = await unpackFar(file('far.bin')),
      height = coarse([maps.near, maps.rim]),
      { west, north } = about,
      edge = [west + about.first * 512 + 40, west + about.columns * 512 - 40, north + 40, north + about.rows * 512 - 40],
      loops = plan({ ...about, stops, edge }, height).lifts.filter((l) => l.loop),
      snow = known(about.runs),
      on = []
    for (const { id, way, lanes } of loops) {
      const { middle } = corral(lanes)
      let all = 0,
        busy = 0
      // The first few metres go right up to the station, wherever that stands.
      for (let s = middle.far[3]; s <= mouthAt(middle); s++)
        for (const o of [-2.2, 0, 2.2]) {
          const p = spot(middle, s)
          all++
          if (snow.on(p.x + cos(p.yaw) * o, p.z - sin(p.yaw) * o)) busy++
        }
      if (busy > all * 0.02) on.push(`${id} ${way.name} ${((busy / all) * 100).toFixed(0)}%`)
      // One queue in Wengen lies half on a run, give or take one of the places that are looked at.
      assert.ok(busy <= all * 0.52, `${id} ${way.name}: ${busy} of ${all} places are on a run`)
    }
    // Whoever comes to a queue does not ski through it, nor over the place where people sit down.
    for (const { id, way, lanes } of loops) {
      const [l] = lanes,
        queue = Array.from({ length: floor(mouthAt(l)) + 1 }, (_, s) => [spot(l, s).x, spot(l, s).z])
      for (let s = mouthAt(l) + 9; s < l.far.at(-1); s++) assert.ok(nearest(queue, spot(l, s).x, spot(l, s).z) > 3.5, `${id} ${way.name}: the way to the queue goes through it`)
    }
    // Some stations stand on a run themselves, and their queue has to begin there. In the largest places every fourth or fifth one does, and in a
    // small one, where all runs come down to the same few lifts, it may be most of them.
    assert.ok(on.length <= loops.length * (small(id) ? 0.7 : 0.25), `on a run: ${on}`)
    const things = obstacles()
    things.build((await readVillage(file('village.bin'))).houses.flatMap(solids))
    const queues = loops.map((l) => ({ name: l.way.name, line: filled(l.lanes) })),
      folk = await populate(2400, {
        ...{ height, clear: things.clear, lines: queues.map((q) => q.line) },
        runs: about.runs.map((r) => runOf(r, trace(r.points))).filter((r) => r.pts.length > 8),
      })
    assert.deepEqual(through(folk, queues), [])
  })
test('at home nobody of the crowd skis through the queue', async () => {
  const world = build(),
    line = filled(LANES),
    folk = await populate(800, { runs: world.runs, height: world.height, clear: world.clear, lines: [line] })
  assert.deepEqual(through(folk, [{ name: 'home', line }]), [])
})

const straight = Array.from({ length: 200 }, (_, i) => [0, i * 1.5, 10]),
  slope = (x, z) => -z * 0.2
test('a way goes round a queue on the side that has more room, and one that ends at a queue stops before it', () => {
  // A queue along the run, and one that comes in from its side.
  for (const line of [Array.from({ length: 20 }, (_, i) => [3, 140 + i]), Array.from({ length: 12 }, (_, i) => [12 - i, 150])]) {
    const pts = past(straight, [line])
    assert.equal(pts.length, straight.length)
    assert.ok(pts.every(([x, z]) => nearest(line, x, z) > 3), 'clear of the queue')
    assert.ok(pts.every(([x, , room]) => room >= 0 && Math.abs(x) + room <= 10.01), 'on the run')
    assert.ok(pts.every((p, i) => !i || Math.abs(p[0] - pts[i - 1][0]) < 0.6), 'without a corner')
    assert.deepEqual([pts[0], pts.at(-1)], [straight[0], straight.at(-1)])
    for (const level of [BEGINNER, EXPERT]) {
      const o = person(3, course({ pts }, slope, LEVELS[level]), LEVELS[level]),
        p = {}
      for (let t = 0; t < o.lap; t += 0.2) assert.ok((at(o, 900 + t, p), nearest(line, p.x, p.z) > 2), `${LEVELS[level].name}: ${p.x}, ${p.z}`)
    }
  }
  const last = past(straight, [Array.from({ length: 20 }, (_, i) => [i - 10, 290])])
  assert.ok(last.length > 150 && last.at(-1)[1] < 285)
  assert.equal(past(straight, [[[80, 100]]]), straight, 'what is far away changes nothing')
})
test('also a beginner goes round whoever stands in a queue, though not round a player on the run', () => {
  const least = (line, players) => {
    const o = { level: LEVELS[BEGINNER], i: 1 }
    let d = 1e9
    for (let t = 0; t < 14; t += 1 / 60) {
      const p = { x: 0, z: t * 3, off: 0, room: 8, speed: 3, across: [1, 0], still: 0, down: 0 }
      swerve(o, p, players, 1 / 60, line)
      d = min(d, hypot(p.x - 0.2, p.z - 24))
    }
    return d
  }
  assert.ok(least([{ x: 0.2, z: 24 }], []) > 1.5)
  assert.ok(least([], [{ x: 0.2, z: 24 }]) < 0.5)
})
