// What is the same for every mountain that people climb on foot, with the area in the address: that their path goes the whole way, that people walk on it as
// people do, that the way down is marked, and that it can be skied. `rope` and `free` are metres along the path with a rope and without one, `named` is how
// many famous places there are, `astray` is the way down that people take by mistake, and `ski` are the ones that lead to the base camp.
import assert from 'node:assert/strict'
import { test } from 'node:test'
const { about, bring } = await import('./ground.js'),
  { climb, climbers, flags, guide, pass, roped, spot, whereabouts } = await import('../public/climb.js'),
  { LANDMARKS } = await import('../public/landmarks.js'),
  { ASTRAY, DEEDS, PLACES, SIGNPOSTS, TOPPED } = await import('../public/text.js'),
  { TOPS, topper } = await import('../public/deeds.js'),
  { area, AREAS } = await import('../public/areas.js')
const { abs, hypot } = Math,
  { id } = area(),
  line = climb(
    id,
    about.downs.map((d) => ({ ...d, pts: d.points })),
  ),
  all = climbers(line),
  marks = LANDMARKS[id]

export { line }
export function ascent({ rope, free, named, astray, ski }) {
  test('the path goes from the base camp to the summit without a gap', () => {
    const [low, high] = [line.pts[0], line.pts.at(-1)],
      camp = marks.find((m) => m.id === 'base-camp'),
      top = marks.find((m) => m.id === 'summit')
    assert.ok(hypot(low.x - camp.x, low.z - camp.z) < 60)
    assert.ok(hypot(high.x - top.x, high.z - top.z) < 10)
    for (let i = 1; i < line.pts.length; i++) assert.ok(hypot(line.pts[i].x - line.pts[i - 1].x, line.pts[i].z - line.pts[i - 1].z) < 4.6, `${i}`)
    assert.ok(roped(line, line.long - 100) && roped(line, rope) && !roped(line, free))
  })
  test('climbers walk on the path, never jump, and are always there on the last ridge', () => {
    for (const sec of [0, 1234, 1e5, 1.7e9]) {
      let ridge = 0
      for (const who of all) {
        const a = whereabouts(line, who, sec),
          b = whereabouts(line, who, sec + 1),
          near = Math.min(...line.pts.filter((p) => abs(p.s - a.s) < 12).map((p) => hypot(p.x - a.x, p.z - a.z)))
        if (a.there > 0.9 && b.there > 0.9) assert.ok(hypot(a.x - b.x, a.z - b.z) < 5, `${who.n} jumps at ${sec}`)
        assert.ok(near < 9, `${who.n} is ${near.toFixed(0)} m off the path`)
        if (line.long - a.s < 600) ridge++
      }
      assert.ok(ridge > 5, `${ridge} on the ridge at ${sec}`)
    }
  })
  test('whoever walks has their boots on the trodden path, and nobody walks through somebody else', () => {
    let met = 0
    for (let sec = 0; sec < 40000; sec += 97) {
      const now = all.map((who) => whereabouts(line, who, sec))
      pass(now)
      const walk = now.filter((a) => a.going === 1)
      for (const a of walk) {
        const p = spot(line, a.s),
          side = (a.z - p.z) * p.dx - (a.x - p.x) * p.dz
        assert.ok(side > -0.45 && side < 0.3, `${side.toFixed(2)} m beside the middle at ${sec}`)
      }
      const [up, down] = [1, -1].map((way) => walk.filter((a) => a.way === way && a.there > 0.9))
      for (const a of up)
        for (const b of down)
          if (abs(a.s - b.s) < 1) {
            met++
            assert.ok(hypot(a.x - b.x, a.z - b.z) > 0.55, `they bump into each other at ${sec}`)
          }
    }
    assert.ok(met > 20, `only ${met} met`)
  })
  test('every arm of a post has words, and points to where it says', () => {
    for (const m of marks.filter((m) => m.arms)) for (const { says, to } of m.arms) assert.ok(SIGNPOSTS[says]?.length === 2 && hypot(to[0] - m.x, to[1] - m.z) > 10, `${m.id}: ${says}`)
  })
  test('flags show the way from the top to the base camp, and from each of them one is near the next', () => {
    const all = flags(line)
    assert.ok(line.long - all[0].s < 60 && all.at(-1).s < 40)
    for (let i = 1; i < all.length; i++) assert.ok(all[i - 1].s - all[i].s < 64, `${all[i].s}`)
    for (const f of all) assert.ok(Math.min(...line.pts.filter((p) => abs(p.s - f.s) < 30).map((p) => hypot(p.x - f.x, p.z - f.z))) > 1.5, 'nobody walks into one')
  })
  test('every famous place on the way down is named, and whoever goes the other way from the top is told so', () => {
    const names = guide(line),
      seen = []
    assert.equal(line.places.length, named)
    for (const p of [...line.places, line.wrong]) assert.equal(PLACES[p.id]?.length, 3, p.id)
    for (let i = line.pts.length - 1; i >= 0; i--) seen.push(names(line.pts[i]))
    assert.deepEqual(seen.filter(Boolean), line.places.map((p) => p.id))
    assert.equal(ASTRAY[id].length, 3)
    const north = about.downs.find((d) => d.name === astray).points,
      told = north.slice(0, 40).map(([x, z]) => names({ x, z }))
    assert.deepEqual(told.filter(Boolean), ['astray'])
  })
  test('whoever comes to the sign on their own feet has reached the summit, once for each visit', () => {
    const { x, z } = TOPS[id],
      { first, again } = TOPPED[id],
      sign = marks.find((m) => m.id === 'summit'),
      start = AREAS.find((a) => a.id === id).starts.find((s) => s.id === id),
      seen = topper(id)
    assert.ok(first.length === 3 && again.length === 3 && DEEDS[`${id}-summit`])
    assert.ok(hypot(sign.x - x, sign.z - z) < 1)
    assert.equal(seen({ x: start.x, z: start.z }), null, 'the last steps are to be made')
    assert.equal(seen({ x, z: z + 3, carried: true }), null)
    assert.equal(seen({ x, z: z + 3 }), `${id}-summit`)
    assert.equal(seen({ x, z: z + 3 }), null)
    assert.equal(seen({ x: x + 90, z }), null)
    assert.equal(seen({ x, z }), `${id}-summit`)
    assert.equal(topper('home')({ x, z }), null)
  })
  // Somebody who takes care, but knows nothing except where the line goes: they look a little ahead, brake when they get fast and push when they get slow.
  test('one can ski from the summit to the base camp without a fall, in one go', async () => {
    const { newSkier, step } = await import('../public/ski.js'),
      { stone } = await import('../public/stone.js'),
      { drifts } = await import('../public/maps.js'),
      { bare, world: ground } = await import('./ground.js'),
      { fluted, packed } = AREAS.find((a) => a.id === id),
      world = { ...ground, bare, fluted, packed, piste: () => 0 },
      points = (name) => about.downs.find((d) => d.name === name).points,
      way = [...points(ski[0])]
    world.stone = stone(world, drifts(), true)
    for (const name of ski.slice(1)) {
      const [x, z] = way.at(-1),
        next = points(name),
        far = next.map((p) => hypot(p[0] - x, p[1] - z))
      way.push(...next.slice(far.indexOf(Math.min(...far)) + 1))
    }
    for (const [x, z] of way) await bring(x, z)
    const to = (me, k) => Math.atan2(way[k][0] - me.p.x, way[k][1] - me.p.z),
      me = newSkier(way[0][0], way[0][1], world)
    me.yaw = to(me, 3)
    let at = 0,
      slow = 0,
      crash = null
    for (let i = 0; i < 120 * 60 * 40 && at < way.length - 2; i++) {
      const off = (k) => hypot(way[k][0] - me.p.x, way[k][1] - me.p.z)
      while (at < way.length - 2 && off(at + 1) < off(at) + 1) at++
      const speed = me.v.length()
      let k = at
      for (let l = 0; k < way.length - 1 && l < 8 + speed * 0.8; k++) l += hypot(way[k + 1][0] - way[k][0], way[k + 1][1] - way[k][1])
      const round = to(me, k) - me.yaw,
        turn = Math.atan2(Math.sin(round), Math.cos(round))
      step(me, { turn: Math.max(-1, Math.min(1, turn * 1.6)), forward: speed < 4 && abs(turn) < 0.6, back: speed > 10, tuck: false }, world, 1 / 120, (what, how, why) => what === 'crash' && (crash = why))
      slow = speed < 0.4 ? slow + 1 : 0
      const here = `at ${me.p.x.toFixed(0)}, ${me.p.z.toFixed(0)}`
      assert.equal(crash, null, here)
      assert.ok(slow < 120 * 12, `stuck ${here}`)
      assert.ok(off(at) < 20, `${off(at).toFixed(0)} m off the way ${here}`)
    }
    assert.ok(at >= way.length - 2 && world.height(me.p.x, me.p.z) < 400, 'they are at the foot of the mountain')
  })
}
