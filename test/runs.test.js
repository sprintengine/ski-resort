// The three runs and the shelf: how steep they are, and what becomes of people who ski down them in different ways.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fallen, newSkier, step } from '../public/ski.js'
import { build, LIFT } from '../public/world.js'
import { plan } from '../public/village.js'
const world = build(),
  [blue, red, black, shelf] = world.runs
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const place = (run, m) => run.far.findIndex((d) => d >= m)
// Whether someone who comes down the snow from one place to another falls over a deadly wall on the way.
const deadly = (a, b) => {
  const me = newSkier(a.x, a.z, world),
    n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2)
  for (let i = 0; i <= n; i++)
    if (fallen(me, world, { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }, true, 0)) return true
  return false
}
// How steep a run is between two places on it, in degrees.
const steep = (run, a, b) => {
  const [i, j] = [place(run, a), place(run, b)],
    y = (k) => world.height(...run.pts[k])
  return Math.atan((y(i) - y(j)) / (run.far[j] - run.far[i])) * 57.3
}
// Skis along a run from one distance to another. `how` is given where the skier is and answers with the keys.
function down(run, from, to, how, speed = 5) {
  let i = place(run, from),
    top = 0,
    aside = 0,
    side = 1
  const { pts, far } = run,
    way = (k) => Math.atan2(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]),
    me = newSkier(...pts[i], world),
    falls = [],
    memory = {}
  me.yaw = way(i)
  me.v.set(Math.sin(me.yaw) * speed, 0, Math.cos(me.yaw) * speed)
  for (let t = 0; t < 200; t += 1 / 120) {
    const off = (k) => Math.hypot(pts[k][0] - me.p.x, pts[k][1] - me.p.z)
    while (i < pts.length - 2 && off(i + 1) < off(i)) i++
    if (far[i] >= to) return { t, top, aside, falls, mean: (to - from) / t, me }
    const a = way(i),
      lat = -(me.p.x - pts[i][0]) * Math.cos(a) + (me.p.z - pts[i][1]) * Math.sin(a),
      v = me.v.length()
    side = lat > 4 ? 1 : lat < -4 ? -1 : side
    const asks = how(Object.assign(memory, { t, v, air: me.air, lat, side, off: wrap(a - me.yaw) }))
    step(me, { turn: 0, forward: false, back: false, tuck: false, quick: '', ...asks }, world, 1 / 120, (what, _, why) => {
      if (what === 'crash') falls.push(why)
    })
    if (falls.length) return { t, top, aside, falls, me }
    top = Math.max(top, v)
    aside = Math.max(aside, Math.abs(lat))
  }
  return { t: 200, top, aside, falls, me }
}
const homeward = (s) => clamp(s.off * 2, -0.45, 0.45)
const skiers = {
  none: () => ({}),
  // Holds a skid until it is slow, lets the skis run, and holds the other way.
  skid(s) {
    if (s.v > 7 && !s.on) Object.assign(s, { on: true, way: Math.abs(s.lat) > 4 ? s.side : -(s.way || 1) })
    if (s.v < 4.5) s.on = false
    return s.on ? { turn: s.way } : { turn: homeward(s), forward: s.v < 2.5 }
  },
  // Taps twice, to one side and then to the other, and holds the second tap so that every turn brakes.
  flicks(s) {
    if (s.air) return {}
    if (s.v < 2.5) return { turn: homeward(s), forward: true }
    const since = s.t - (s.at ?? -9)
    if (s.way && (s.v > 4 || since < 0.5) && (s.v > 8 || since < 1)) return { turn: s.way }
    Object.assign(s, { way: s.lat > 4 ? 1 : s.lat < -5 ? -1 : -(s.way || 1), at: s.t })
    return { quick: s.way > 0 ? 'left' : 'right', turn: s.way }
  },
  fast: (s) => ({ turn: clamp((s.off + s.lat * 0.05) * 1.5, -0.45, 0.45), tuck: true }),
  carves: (s) => ({ turn: clamp((s.off + s.side * 0.75) * 2, -0.45, 0.45) }),
}

test('the black run is long pitches of 30 to 35 degrees, with ledges between them that you can stop on', () => {
  for (const [a, b] of black.pitches) {
    assert.ok(b - a > 150)
    const s = steep(black, a + 15, b - 15)
    assert.ok(s > 30 && s < 35.5, `${s} from ${a} to ${b}`)
  }
  black.pitches.slice(1).forEach(([a], i) => {
    const s = steep(black, black.pitches[i][1] + 20, a - 20)
    assert.ok(s > 1 && s < 8, `a ledge of ${s}`)
  })
})
test('the red run has two pitches of 24 to 28 degrees, and then turns that are close together', () => {
  for (const [a, b] of red.pitches.slice(0, 2)) {
    const s = steep(red, a + 15, b - 15)
    assert.ok(b - a > 120 && s > 24 && s < 28.5, `${s} from ${a} to ${b}`)
  }
  const bends = red.curve.filter((_, i) => red.far[i] > 1230 && red.far[i] < 1600),
    turns = bends.filter(
      (c, i) => i && Math.abs(c) > 0.05 && Math.sign(c) !== Math.sign(bends.slice(0, i).findLast((d) => Math.abs(d) > 0.05)),
    )
  assert.ok(turns.length >= 3, `${turns.length} changes of direction`)
})
test('the shelf is narrow for a hundred metres, with a bank on the right and a deadly drop on the left', () => {
  const [a, b] = shelf.narrow
  assert.ok(b - a >= 80 && b - a <= 120)
  for (let m = a; m <= b; m += 10) {
    const i = place(shelf, m),
      [x, z] = shelf.pts[i],
      [u, v] = shelf.pts[i + 1],
      l = Math.hypot(u - x, v - z),
      at = (lat) => [x - ((v - z) / l) * lat, z + ((u - x) / l) * lat],
      y = world.height(x, z)
    assert.ok(shelf.wide[i] * 2 >= 8 && shelf.wide[i] * 2 <= 10)
    assert.ok(world.piste(...at(3)) > 0.9 && world.piste(...at(-3)) > 0.9 && world.piste(...at(-7)) < 0.1)
    assert.ok(world.height(...at(14)) > y + 5, 'the bank')
    assert.ok(world.height(...at(-12)) < y - 18, 'the drop')
    const [p, q] = [at(0), at(-14)].map(([x, z]) => ({ x, z }))
    assert.ok(deadly(p, q))
  }
  const { me, falls } = down(shelf, a + 20, b, () => ({ turn: 0.45 }), 12)
  assert.equal(falls[0], 'drop')
  // Where they come down, if nothing is in the way.
  const [far, t] = [me.p.clone(), 1.5]
  far.addScaledVector(me.v, t)
  assert.ok(me.top - world.height(far.x, far.z) > 16 && deadly(me.left, far), 'over the edge')
  // Someone who drifts off it slowly goes much further along the face than away from it.
  const [p, q] = [
    [170, -5],
    [215, -11],
  ].map(([m, lat]) => {
    const i = place(shelf, m),
      [x, z] = shelf.pts[i],
      [u, v] = shelf.pts[i + 1],
      l = Math.hypot(u - x, v - z)
    return { x: x - ((v - z) / l) * lat, z: z + ((u - x) / l) * lat }
  })
  assert.ok(deadly(p, q), 'over the edge at a slant')
})
test('a fall on the steepest pitch is not taken for a cliff', () => {
  for (const [a, b] of black.pitches) {
    const [p, q] = [a, b].map((m) => black.pts[place(black, m)]).map(([x, z]) => ({ x, z }))
    assert.ok(!deadly(p, q))
  }
})
test('the blue run is where it always was, and has no ice until all of the runs end beside the lift', () => {
  const was = [
    [546.41, 544.58, 542.14],
    [523.33, 523.3, 522.4],
    [487.15, 484.11, 481.33],
    [422.75, 424.67, 426.08],
    [387.65, 389.73, 392.55],
    [316.42, 315.34, 313.76],
    [283.15, 280.31, 277.88],
    [182.77, 186.8, 189.32],
    [133.79, 135.89, 138.44],
    [74.33, 76.95, 79.32],
    [23.07, 24.72, 26.39],
  ]
  assert.equal(blue.pts.length, 1139)
  was.forEach((ys, k) => {
    const [x, z] = blue.pts[40 + k * 100]
    ys.forEach((y, j) => assert.ok(Math.abs(world.height(x + (j - 1) * 15, z) - y) < 0.02, `${x} ${z}`))
  })
  for (const [x, z] of blue.pts.filter((p) => p[1] < 760))
    for (let u = -24; u <= 24; u += 4) assert.equal(world.ice(x + u, z) + world.ice(x, z + u), 0)
  assert.deepEqual(down(blue, 40, 1900, skiers.fast).falls, [])
})
test('ice lies on the black run and on the steep parts of the red one, with a way round every patch', () => {
  assert.equal(world.patches.length, 7)
  for (const run of [red, black])
    for (const [m, lat] of run.ice) {
      const i = place(run, m),
        [x, z] = run.pts[i],
        a = Math.atan2(run.pts[i + 1][0] - x, run.pts[i + 1][1] - z),
        at = (u) => world.ice(x - Math.cos(a) * u, z + Math.sin(a) * u)
      assert.ok(at(lat) > 0.9 && steep(run, m - 15, m + 15) > 20)
      let free = 0
      for (let u = -run.w; u <= run.w; u++) free += at(u) < 0.1
      assert.ok(free > 12, `${free} m beside it`)
    }
})
test('on a black pitch, doing nothing or carving gets much too fast, and flicks and long skids do not', () => {
  const [a, b] = black.pitches[2],
    go = (how) => down(black, a - 10, b, skiers[how])
  for (const how of ['none', 'fast', 'carves']) assert.ok(go(how).top > 20, `${how}: ${go(how).top}`)
  const flicks = go('flicks'),
    skid = go('skid')
  assert.deepEqual(
    [...flicks.falls, ...skid.falls].filter((why) => why !== 'ice'),
    [],
  )
  assert.ok(flicks.top < 16 && skid.top < 16, `${flicks.top} ${skid.top}`)
})
test('the bumps throw anyone who goes straight and fast, and let slow flicks through', () => {
  const [a, b] = black.moguls,
    fast = down(black, a, b, skiers.fast, 14),
    slow = down(black, a, b, skiers.flicks, 5)
  assert.deepEqual(fast.falls, ['fall'])
  assert.deepEqual(slow.falls, [])
  // They swing out into the firm snow beside the bumps on the way, which slows them down little, and how they come back decides how fast the last bumps are.
  assert.ok(slow.mean > 2.5 && slow.top < 18, `${slow.mean} ${slow.top}`)
})
test('the chairs hang clear of the snow, all the way up', () => {
  const { posts } = plan(world),
    n = posts.length - 1
  for (let i = 0; i < n; i++)
    for (let f = 0; f < 1; f += 0.05) {
      const z = posts[i][0] + (posts[i + 1][0] - posts[i][0]) * f,
        cable = posts[i][1] + (posts[i + 1][1] - posts[i][1]) * f - 10.4 * f * (1 - f)
      if (Math.min(LIFT.z0 - z, z - LIFT.z1) > 25)
        assert.ok(cable - world.height(LIFT.x, z) > 5.5, `${cable - world.height(LIFT.x, z)} at ${z}`)
    }
})
