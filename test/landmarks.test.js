// The landmarks stand where nobody has to ski, on ground that is there, and nobody lands on them or is shut in by a wall. The places with
// lifts are looked at one after the other here, because ground.js knows only one, so each has a process of its own.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { AREAS } from '../public/areas.js'
import { HIDDEN } from '../public/hidden.js'
import { keeps, LANDMARKS, partsOf, pieces, stiles, turned, wallKeeps, wallParts } from '../public/landmarks.js'
import { BESIDE, ROOM } from '../public/flight.js'
import { alight } from '../public/land.js'
import { obstacles } from '../public/world.js'

const { hypot, max, min, abs } = Math,
  here = process.env.LANDMARKS_OF
if (here) {
  // Inside of one of those processes: how far each landmark is from everything that it could be in the way of.
  globalThis.location = new URL(`http://x/?area=${here}`)
  const { about, bring, height, planned, world } = await import('./ground.js'),
    lines = [...about.runs, ...(about.downs || [])],
    ropes = about.lifts || [],
    starts = AREAS.find((a) => a.id === here).starts,
    out = []
  for (const m of LANDMARKS[here]) {
    if (m.kind === 'falls') continue
    const circles = keeps(m),
      from = (list, wide = () => 0) => list.reduce((d, q) => min(d, ...circles.map((c) => hypot(q[0] - c.x, q[1] - c.z) - c.reach - wide(q))), 1e9)
    await bring(m.x, m.z)
    out.push({
      id: m.id,
      run: from(lines.flatMap((r) => r.points), (q) => q[2] || 4),
      start: from(starts.map((s) => [s.x, s.z])),
      tree: circles.every((c) => world.clear(c.x, c.z, 0) || c.reach > 4),
      lift: from(ropes.flatMap((l) => (l.points || []).slice(0, 1).concat((l.points || []).slice(-1)))),
      high: height(m.x, m.z),
      kind: m.kind,
      planned: planned.boxes.every((b) => circles.every((c) => hypot(b.x - c.x, b.z - c.z) > c.reach)),
    })
  }
  console.log(JSON.stringify(out))
  process.exit(0)
}

const run = promisify(execFile),
  self = fileURLToPath(import.meta.url),
  wild = AREAS.find((a) => a.id === 'donard'),
  far = JSON.parse(readFileSync(new URL('../public/donard/walls.json', import.meta.url), 'utf8')),
  wall = pieces(far, wild.starts)

// A resort that is made from one small file may do without, see tools/README.md.
const known = AREAS.filter((a) => LANDMARKS[a.id])
test('the big mountains have landmarks, each with a name of its own', () => {
  for (const { id } of AREAS.slice(0, 10)) assert.ok(LANDMARKS[id]?.length > 2, id)
  for (const list of Object.values(LANDMARKS)) assert.equal(new Set(list.map((m) => m.id)).size, list.length)
  for (const a of AREAS) assert.equal(!!a.walls, existsSync(new URL(`../public/${a.data || a.id}/walls.json`, import.meta.url)), a.id)
})
for (const { id } of known.filter((a) => a.data))
  test(`the landmarks of ${id} are out of the way`, async () => {
    const { stdout } = await run(process.execPath, [self], { env: { ...process.env, LANDMARKS_OF: id, NODE_TEST_CONTEXT: '' }, maxBuffer: 1e8 })
    for (const m of JSON.parse(stdout)) {
      assert.ok(m.run > 0, `${m.id} is ${m.run.toFixed(1)} m from a run`)
      assert.ok(m.start > 4, `${m.id} is ${m.start.toFixed(1)} m from where somebody sets off`)
      assert.ok(m.lift > 4, `${m.id} is ${m.lift.toFixed(1)} m from the end of a lift`)
      assert.ok(m.tree, `a tree or a house stands in ${m.id}`)
      assert.ok(m.planned, `a station stands in ${m.id}`)
      assert.ok(Number.isFinite(m.high), m.id)
    }
  })
test('an easel with a line about a landmark stands beside it, and not in it', () => {
  for (const [area, { spots }] of Object.entries(HIDDEN))
    for (const s of spots.filter((s) => s.fact && LANDMARKS[area])) {
      const list = LANDMARKS[area].filter((m) => m.kind !== 'falls')
      if (s.id === 'lookout') continue // Piz Gloria stands with the lifts
      const near = min(...list.flatMap(keeps).map((c) => hypot(c.x - s.x, c.z - s.z) - c.reach))
      assert.ok(near > 0.5 && near < 45, `${area} ${s.id}: ${near.toFixed(1)} m`)
    }
})
test('what is solid stands on the ground, turned as it is drawn', () => {
  const ground = (x) => x / 10
  for (const m of Object.values(LANDMARKS).flat())
    for (const p of partsOf(m, ground)) {
      assert.ok(p.top > p.low && p.w > 0 && p.d > 0, m.id)
      assert.equal(p.a, turned(m))
    }
})
test('the wall is as long as it is, and is open where people ski and where they set off', () => {
  const long = wall.reduce((n, { pts }) => n + pts.slice(1).reduce((n, b, i) => n + hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0), 0)
  assert.ok(long > 20e3 && long < 23e3, `${long.toFixed(0)} m`)
  const { downs } = JSON.parse(readFileSync(new URL('../public/donard/area.json', import.meta.url), 'utf8')),
    solid = wall.flatMap((p) => wallParts(p, () => 0))
  assert.ok(solid.length > 3000)
  for (const p of solid) assert.ok(p.top > 0.25 && p.top < 1.1, 'somebody who jumps gets over it') // see ski.js
  for (const s of wild.starts) assert.ok(solid.every((p) => hypot(p.x - s.x, p.z - s.z) > 6), s.name)
  // Every line down goes through the wall where there is a drift.
  for (const { name, points } of downs)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      for (let t = 0; t < 1; t += 0.1) {
        const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        assert.ok(solid.every((p) => abs(p.x - x) > 6 || abs(p.z - z) > 6 || hypot(p.x - x, p.z - z) > 3.4), `${name} runs into the wall at ${x.toFixed(0)}, ${z.toFixed(0)}`)
      }
    }
})
test('the helicopter lands beside a tower or the wall, and never on it', () => {
  const world = obstacles()
  world.build([...LANDMARKS.donard.flatMap(keeps), ...wall.flatMap(wallKeeps)])
  const solid = [...LANDMARKS.donard, ...stiles(far, wall)].flatMap((m) => partsOf(m, () => 0)).concat(wall.flatMap((p) => wallParts(p, () => 0)))
  for (const m of [...LANDMARKS.donard, ...wall.filter((_, i) => i % 40 === 0), ...wild.starts]) {
    const at = alight({ height: () => 0, clear: world.clear }, { x: m.x, z: m.z, yaw: 0 })
    assert.ok(hypot(at.x - m.x, at.z - m.z) < 60)
    for (const p of solid) assert.ok(hypot(p.x - at.x, p.z - at.z) > ROOM + BESIDE - max(p.w, p.d) / 2, `${m.id} ${at.x} ${at.z}`)
  }
})
