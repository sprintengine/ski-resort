// The climbers' path up Everest: that it goes the whole way, that people walk on it as people do, and that the ridge at the top is as sharp as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
globalThis.location = new URL('http://localhost/?area=everest')
const { about, bring, height } = await import('./ground.js'),
  { climb, climbers, roped, whereabouts } = await import('../public/climb.js'),
  { LANDMARKS } = await import('../public/landmarks.js'),
  { pitch } = await import('../public/ski.js'),
  { SIGNPOSTS } = await import('../public/text.js'),
  { TOPS, topper } = await import('../public/deeds.js'),
  { AREAS } = await import('../public/areas.js')
const { abs, hypot } = Math,
  line = climb(
    'everest',
    about.downs.map((d) => ({ ...d, pts: d.points })),
  ),
  all = climbers(line),
  marks = LANDMARKS.everest

test('the path goes from the base camp to the summit without a gap', () => {
  const [low, high] = [line.pts[0], line.pts.at(-1)],
    camp = marks.find((m) => m.id === 'base-camp'),
    top = marks.find((m) => m.id === 'summit')
  assert.ok(hypot(low.x - camp.x, low.z - camp.z) < 60)
  assert.ok(hypot(high.x - top.x, high.z - top.z) < 10)
  for (let i = 1; i < line.pts.length; i++) assert.ok(hypot(line.pts[i].x - line.pts[i - 1].x, line.pts[i].z - line.pts[i - 1].z) < 4.6, `${i}`)
  assert.ok(roped(line, line.long - 100) && roped(line, 1000) && !roped(line, 4000))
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
test('the ridge below the summit is a knife edge with a wall on one side only', async () => {
  for (let back = 30; back < 330; back += 30) {
    const p = line.pts.at(-Math.round(back / 3)),
      at = (off) => [p.x - p.dz * off, p.z + p.dx * off]
    for (const off of [-40, 0, 40]) await bring(...at(off))
    const [wall, side] = [height(...at(8)) - height(...at(28)), height(...at(0)) - height(...at(-20))]
    assert.ok(wall > 30, `${back} m below the top the wall falls ${wall.toFixed(0)} m in 20 m`)
    assert.ok(side > 5 && side < 24, `and the side to ski on ${side.toFixed(0)} m`)
    assert.ok(pitch(height, ...at(-12)) < 1.2)
  }
  assert.ok(about.cornices.length > 5)
})
test('every arm of a post has words, and points to where it says', () => {
  for (const m of marks.filter((m) => m.arms)) for (const { says, to } of m.arms) assert.ok(SIGNPOSTS[says]?.length === 2 && hypot(to[0] - m.x, to[1] - m.z) > 10, `${m.id}: ${says}`)
})
test('whoever comes to the sign on their own feet has reached the summit, once for each visit', () => {
  const { x, z } = TOPS.everest,
    sign = marks.find((m) => m.id === 'summit'),
    start = AREAS.find((a) => a.id === 'everest').starts.find((s) => s.id === 'everest'),
    seen = topper('everest')
  assert.ok(hypot(sign.x - x, sign.z - z) < 1)
  assert.equal(seen({ x: start.x, z: start.z }), null, 'the last steps are to be made')
  assert.equal(seen({ x, z: z + 3, carried: true }), null)
  assert.equal(seen({ x, z: z + 3 }), 'everest-summit')
  assert.equal(seen({ x, z: z + 3 }), null)
  assert.equal(seen({ x: x + 90, z }), null)
  assert.equal(seen({ x, z }), 'everest-summit')
  assert.equal(topper('home')({ x, z }), null)
})
test('the snow is a foot deep and no more', async () => {
  const { deepAt, sunk } = await import('../public/ski.js')
  for (const a of AREAS.filter((a) => a.packed)) {
    const world = { height: () => 0, piste: () => 0, packed: a.packed },
      deep = deepAt(world, 0, 0)
    assert.ok(sunk(deep, 0) > 0.1 && sunk(deep, 0, 0.75) <= 0.31, `${a.id}: ${sunk(deep, 0)}`)
  }
})
