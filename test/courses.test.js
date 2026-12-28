import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { clockOf, find, gap, measure, newRun, newTrap, through, track } from '../public/course.js'
import '../courses.js'
import { COURSES, TRAPS } from '../public/courses.js'
import { apart, readVillage } from '../public/houses.js'
import { build } from '../public/world.js'
import { long, resample, text } from '../tools/courses.js'

const file = (area, name) => fs.readFileSync(new URL(`../public/${area.data}${name}`, import.meta.url)),
  real = AREAS.filter((a) => a.data),
  home = build(),
  lines = {
    home: home.runs.map((r) => r.pts.map((p) => [p[0], p[1], r.w * (p[2] ?? 1)])),
    ...Object.fromEntries(real.map((a) => [a.id, JSON.parse(file(a, 'area.json')).runs.map((r) => r.points)])),
  },
  all = Object.entries(COURSES).flatMap(([area, list]) => list.map((c) => ({ area, c })))
// The way down a course, through the middle of every gate and along the run that is nearest between two of them.
function middle(area, { gates }) {
  const pts = lines[area].flatMap((l) => resample(l, 4))
  return gates.map((g) => pts.reduce((a, p) => (Math.hypot(p[0] - g[0], p[1] - g[1]) < Math.hypot(a[0] - g[0], a[1] - g[1]) ? p : a)))
}
test('the file is what the tool makes of the maps', async () => {
  assert.equal(await text(), fs.readFileSync(new URL('../public/courses.js', import.meta.url), 'utf8'))
})
test('every gate stands on a run, wide enough to ski through, and there is little to gain by going straight', () => {
  for (const { area, c } of all) {
    middle(area, c).forEach((p, i) => assert.ok(Math.hypot(p[0] - c.gates[i][0], p[1] - c.gates[i][1]) < 3, `${c.id} ${i}`))
    for (const g of c.gates) assert.ok(g[3] >= 5, c.id)
    assert.ok(long(c.gates) / c.long > 0.9, `${c.id} ${long(c.gates) / c.long}`)
    assert.ok(c.drop > 100 && c.floor > 10, c.id)
    c.splits.forEach((s, i) => assert.ok(s > (c.splits[i - 1] ?? 0) && s < c.gates.length - 1, c.id))
  }
})
test('no two signs stand in each other, and each is close to its start', () => {
  for (const [area, list] of Object.entries(COURSES)) {
    const signs = [...list.map((c) => c.sign), ...TRAPS[area].flatMap((t) => (t.warn ? [t.board, t.warn] : [t.board]))]
    signs.forEach((a, i) => signs.forEach((b, j) => i < j && assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 12, `${area} ${i} ${j}`)))
    for (const c of list) assert.ok(Math.hypot(c.sign[0] - c.gates[0][0], c.sign[1] - c.gates[0][1]) < 40, c.id)
  }
})
test('nothing stands on the straight way from the start to the first gate, or around the finish', async () => {
  for (const place of real) {
    const { houses, signs } = await readVillage(file(place, 'village.bin'))
    for (const { id, gates } of COURSES[place.id]) {
      const [a, b] = gates,
        n = Math.ceil(Math.min(60, Math.hypot(b[0] - a[0], b[1] - a[1]))),
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (let i = -3; i < n; i++) {
        const [x, z] = [a[0] + ((b[0] - a[0]) * i) / l, a[1] + ((b[1] - a[1]) * i) / l]
        assert.ok(!signs.some((s) => Math.hypot(s.x - x, s.z - z) < 4), `a signpost on ${id}`)
      }
      const [x, z] = gates.at(-1)
      assert.ok(!houses.some((h) => apart(h, x, z) < 12), `a house at the finish of ${id}`)
    }
  }
})
// Goes through the points at one speed, and answers with everything that happened.
function ride(c, pts, v = 20, run = newRun(c)) {
  const got = []
  let at = pts[0]
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1],
      [X, Z] = pts[i],
      n = Math.max(1, Math.ceil((Math.hypot(X - x, Z - z) / v) * 120))
    for (let k = 0; k < n; k++) {
      const to = [x + ((X - x) * (k + 1)) / n, z + ((Z - z) * (k + 1)) / n],
        e = track(run, 1 / 120, at, to)
      at = to
      if (e) got.push(e)
      if (e?.finish || e?.over) return { got, run }
    }
  }
  return { got, run }
}
const past = (g, m) => [g[0] + Math.sin(g[2]) * m, g[1] + Math.cos(g[2]) * m]
const ends = (c, mid = c.gates) => [past(c.gates[0], -10), ...mid, past(c.gates.at(-1), 10)]
test('a skier who goes down the run passes every gate, on either side of it as well', () => {
  for (const { area, c } of all) {
    const pts = lines[area].map((l) => resample(l, 4)),
      single = pts.find((l) => c.gates.every((g) => l.some((p) => Math.hypot(p[0] - g[0], p[1] - g[1]) < 3)))
    const ways = [ends(c)]
    // A course down a single run is also skied along its bends, in the middle and near both edges.
    if (single) {
      const near = (g) => single.reduce((a, p, i) => (Math.hypot(p[0] - g[0], p[1] - g[1]) < Math.hypot(single[a][0] - g[0], single[a][1] - g[1]) ? i : a), 0),
        [a, b] = [near(c.gates[0]), near(c.gates.at(-1))]
      for (const f of [-0.6, 0, 0.6])
        ways.push(
          single.slice(Math.max(1, a - 3), b + 3).map((p, i, l) => {
            const [u, v] = [l[Math.max(0, i - 2)], l[Math.min(l.length - 1, i + 2)]],
              d = Math.hypot(v[0] - u[0], v[1] - u[1])
            return [p[0] + ((v[1] - u[1]) / d) * p[2] * f, p[1] - ((v[0] - u[0]) / d) * p[2] * f]
          }),
        )
    }
    ways.forEach((w, k) => {
      const { got } = ride(c, w)
      assert.ok(got.at(-1)?.finish, `${c.id} way ${k}: ${JSON.stringify(got.at(-1))} after ${got.length} of ${c.gates.length} gates`)
      assert.equal(got.length, c.gates.length)
      assert.equal(got.filter((e) => Number.isInteger(e.split)).length, c.splits.length)
    })
  }
})
test('the clock starts at the first gate, and is right to a hundredth whatever the steps are', () => {
  const c = find('home', 'vermilion'),
    way = long(c.gates.map((g) => g))
  for (const v of [7, 19, 31]) {
    const { got } = ride(c, ends(c), v)
    assert.ok(got[0].start)
    assert.ok(Math.abs(got.at(-1).finish - way / v) < 0.35, `${got.at(-1).finish} ${way / v}`)
  }
  const run = newRun(c),
    g = c.gates[0]
  assert.ok(track(run, 0.05, past(g, -0.5), past(g, 1)).start)
  assert.ok(Math.abs(run.t - 0.05 * (1 / 1.5)) < 1e-9)
})
test('whoever misses a gate, gets lost, stands still or takes for ever is out', () => {
  const c = find('home', 'vermilion'),
    [a, b] = c.gates,
    begun = () => {
      const run = newRun(c)
      track(run, 0.01, past(a, -0.5), past(a, 0.5))
      return run
    }
  const wide = [b[0] + Math.cos(b[2]) * 25, b[1] - Math.sin(b[2]) * 25, b[2]]
  assert.deepEqual(track(begun(), 0.01, past(wide, -1), past(wide, 1)), { over: 'gate' })
  assert.equal(through([...b], ...past(b, 1), ...past(b, -1)), null, 'backwards is nothing')
  let run = begun(),
    e
  const stay = (at, s) => {
    for (let t = 0; t < s && !(e = track(run, 0.1, at, at)); t += 0.1);
    return e
  }
  assert.equal(stay([a[0], a[1] + 5], 50), null)
  assert.deepEqual(stay([a[0], a[1] + 5], 15), { over: 'still' })
  run = begun()
  assert.deepEqual(stay([a[0] + 300, a[1]], 6), { over: 'lost' })
  run = begun()
  let i = 0
  while (!(e = track(run, 0.5, [a[0], a[1] + (i++ % 40)], [a[0], a[1] + (i % 40)])));
  assert.deepEqual(e, { over: 'slow' })
})
test('a trap measures the speed between its beams, but not of somebody who flies through', () => {
  const trap = TRAPS.wengen[0],
    go = (v, air) => {
      const m = newTrap(trap),
        s = [Math.sin(trap.yaw), Math.cos(trap.yaw)]
      for (let d = -5; d < 60; d += v / 120) {
        const at = (d) => [trap.a[0] + s[0] * d, trap.a[1] + s[1] * d],
          got = measure(m, 1 / 120, at(d), at(d + v / 120), air)
        if (got !== null) return got
      }
      return null
    }
  for (const v of [5, 17.3, 33]) assert.ok(Math.abs(go(v, false) - v) < 0.02 * v, String(go(v, false)))
  assert.equal(go(20, true), null)
})
test('times are written so that they never look better than they were', () => {
  assert.equal(clockOf(151.239), '2:31.23')
  assert.equal(clockOf(9.999), '9.99')
  assert.equal(clockOf(60), '1:00.00')
  assert.equal(clockOf(125.96, 1), '2:05.9')
  assert.equal(gap(-0.42), '−0.42')
  assert.equal(gap(1.1), '+1.10')
})
