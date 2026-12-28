import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GRADES, needed } from '../public/film.js'
import { choice, custom, EASED, GRAIN, guess, heavy, judge, LOOK, PARTS, picksOf, QUALITY, sharpness, STROKES } from '../public/quality.js'

// Looks at a card that needs `cost(at)` seconds for a frame, on a screen that shows `screen` frames in a second.
function play(s, seconds, cost, limit = 60, screen = 60) {
  const seen = []
  for (let i = 0; i < seconds / LOOK; i++) {
    s = judge(s, Math.max(1 / screen, 1 / (limit || 1e9), cost(s.at)), limit)
    seen.push(s.at)
  }
  return { s, seen }
}
const swaps = (a) => a.filter((v, i) => i && v !== a[i - 1]).length

test('each step up costs more, and shows more', () => {
  const all = Object.values(QUALITY)
  for (let i = 1; i < all.length; i++) {
    for (const k of ['trees', 'live', 'near']) assert.ok(all[i][k] > all[i - 1][k], k)
    if (i > 1) for (const k of ['sharp', 'least']) assert.ok(all[i][k] > all[i - 1][k], k)
    assert.ok((all[i].far ?? Infinity) >= (all[i - 1].far ?? Infinity), 'and the trees keep their boughs for longer')
  }
  assert.equal(QUALITY.low.close, false)
})
test('only the strongest cards draw more dots than the screen has', () => {
  for (const [k, q] of Object.entries(QUALITY)) assert.equal(q.over > 1, k === 'ultra', k)
  assert.ok(QUALITY.high.steady && QUALITY.very.steady && QUALITY.ultra.steady && !QUALITY.medium.steady)
  assert.ok(QUALITY.ultra.least <= 1, 'and a plain screen is never made to have more')
})
test('the strokes are as big in every quality, and the player can only make them bigger', () => {
  for (const k of [...Object.keys(QUALITY), 'custom']) assert.equal(choice(k, 'normal').grain, GRAIN, k)
  assert.equal(choice('low', 'coarse').grain, GRAIN * STROKES.coarse)
  assert.ok(STROKES.coarse / STROKES.normal > 1.4, 'and one can be told from the other at a glance')
  assert.equal(choice('ultra', 'fine').grain, GRAIN, 'the small ones are gone, also for whoever had chosen them')
  assert.deepEqual(choice('toString', 'constructor'), { ...QUALITY.medium, grain: GRAIN }, 'a name that nobody knows')
})
test('each part can be chosen by itself, beginning with any of the qualities', () => {
  for (const name of ['low', 'medium', 'high', 'very', 'ultra']) {
    const made = custom(picksOf(name)),
      { sharp, least, spare, dots, thick, ...rest } = QUALITY[name]
    for (const [k, v] of Object.entries(rest)) assert.deepEqual(made[k], v, `${name} ${k}`)
  }
  const picks = { ...picksOf('low'), trees: 'ultra', rays: true }
  assert.equal(choice('custom', 'normal', 'plain', picks).rays, 1, 'and the other choice of effects does not count then')
  assert.equal(custom(picks).trees, QUALITY.ultra.trees)
  assert.equal(custom(picks).houses, 0)
  assert.equal(custom({}).far, QUALITY.medium.far, 'whatever is missing is in the middle')
  assert.deepEqual(Object.keys(picksOf('phone')), Object.keys(PARTS))
})
test('the effects of a camera that not everybody likes are only for whoever chooses them', () => {
  for (const q of Object.values(QUALITY)) for (const k of ['dof', 'motion', 'fringe', 'film', 'crisp', 'flare', 'grade']) assert.ok(!q[k], k)
  assert.ok(QUALITY.medium.vignette && !needed(QUALITY.medium), 'and dark corners alone need no picture of their own')
  assert.ok(needed(QUALITY.high) && needed(QUALITY.very) && needed({ grade: 'warm' }) && !needed({}))
  const made = custom({ ...picksOf('high'), aniso: 16, grade: 'mono', motion: true, vignette: false })
  assert.deepEqual([made.aniso, made.grade, made.motion, made.vignette], [16, 'mono', true, undefined])
  assert.equal(custom({ grade: 'pink', aniso: 3 }).grade, undefined, 'and a name that nobody knows is none')
  assert.deepEqual(PARTS.grade.from, GRADES)
})
test('light and paint come with the quality, unless somebody says otherwise', () => {
  const { relief, rays, cast } = QUALITY.ultra
  assert.ok(relief && rays && cast)
  assert.ok(QUALITY.very.relief)
  for (const k of ['phone', 'hand', 'low', 'medium', 'high']) assert.ok(!QUALITY[k].relief && !QUALITY[k].rays && !QUALITY[k].cast, k)
  assert.equal(choice('ultra', 'normal', 'plain').relief, 0)
  assert.equal(choice('medium', 'normal', 'full').cast, QUALITY.very.cast)
  assert.deepEqual(choice('high', 'normal', 'auto'), { ...QUALITY.high, grain: GRAIN })
  assert.equal(choice('ultra', 'normal', 'full').cast, cast, 'and all of the light is never less than what comes with it')
  assert.ok(cast > QUALITY.very.cast)
})
test('the graphics card decides where to begin', () => {
  for (const [card, touch, want] of [
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0 ps_5_0, D3D11)', false, 'ultra'],
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU Direct3D11)', false, 'high'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', false, 'high'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620)', false, 'medium'],
    ['Google SwiftShader', false, 'low'],
    ['Apple GPU', true, 'low'],
    ['', false, 'medium'],
    [undefined, undefined, 'medium'],
  ])
    assert.equal(guess(card, touch), want, card)
})
test('a card that keeps up is left alone, at any limit', () => {
  for (const [limit, screen] of [
    [60, 60],
    [30, 60],
    [120, 144],
    [0, 144],
    [60, 144],
  ])
    assert.equal(swaps(play(sharpness(1.5, 0.8), 120, () => 0.004, limit, screen).seen), 0, `${limit} on ${screen}`)
})
test('late frames make it less sharp, but never less than allowed', () => {
  const { s, seen } = play(sharpness(1.5, 0.8), 60, () => 0.05)
  assert.equal(s.at, 0.8)
  assert.ok(seen[0] < 1.5)
  assert.equal(sharpness(0.5, 0.8).least, 0.5, 'a plain screen has no more dots than that')
})
test('a card that draws three frames in a second has the fewest dots within ten seconds', () => {
  const { seen } = play(sharpness(2.5, 1, 2), 10, (at) => 0.33 * (at / 2) ** 2)
  assert.equal(seen.at(-1), 1)
})
test('more dots than the screen has are only drawn by a card that has shown that it can', () => {
  const s = sharpness(2.5, 1, 2)
  assert.equal(s.at, 2)
  assert.equal(play(s, 60, () => 0.004).s.at, 2.5)
  const { seen } = play(s, 600, (at) => 0.0039 * at ** 2) // enough for all the dots of the screen, and for hardly any more
  assert.ok(Math.max(...seen.slice(-20)) < 2.2, `${seen.slice(-20)}`)
  assert.equal(sharpness(1.5, 1, 2).at, 1.5, 'and it never begins with more than it may have')
})
test('a card that is a little late all the time gets fewer dots as well', () => {
  assert.ok(play(sharpness(2, 0.9), 60, (at) => 0.0185 * (at / 2) ** 2).s.at < 2)
})
test('Ultra gives up its extra detail where even the fewest dots come far too late', () => {
  const least = sharpness(2.5, 1, 1)
  assert.ok(heavy(least, 0.05) && !heavy(least, 0.02) && !heavy(sharpness(2.5, 1, 2), 0.05))
  assert.ok(!heavy(least, 1 / 30, 30))
  for (const [k, v] of Object.entries(EASED)) assert.equal(v, QUALITY.very[k] ?? { many: 1, finest: 0 }[k], k)
})
test('it gets all of it back after a heavy place', () => {
  const heavy = play(sharpness(1.5, 0.8), 30, () => 0.05).s
  assert.equal(play(heavy, 90, () => 0.012).s.at, 1.5)
})
test('a card that is just too slow does not swing to and fro', () => {
  const { seen } = play(sharpness(2, 1), 1800, (at) => 0.0067 * at ** 2)
  assert.ok(Math.min(...seen) > 1.3, 'and it is not less sharp than it needs to be')
  assert.ok(swaps(seen.slice(0, 450)) < 14 && swaps(seen.slice(450)) < 10, `${swaps(seen)}`)
})
test('a limit of 30 frames is not mistaken for a slow card, and a slow card is still found', () => {
  assert.equal(judge(sharpness(1.5, 0.8), 1 / 30, 30).at, 1.5)
  assert.ok(judge(sharpness(1.5, 0.8), 1 / 30, 60).at < 1.5)
  assert.ok(judge(sharpness(1.5, 0.8), 1 / 20, 30).at < 1.5)
  assert.equal(judge(sharpness(1.5, 0.8), 1 / 72, 144).at, 1.5, '72 frames are enough for anybody who asks for 144')
})
test('nothing that is handed in is changed', () => {
  const s = Object.freeze(sharpness(1.5, 0.8))
  judge(s, 0.05)
  judge(s, 0.01)
  assert.equal(s.at, 1.5)
})
test('a step up is taken back when it costs a fast screen the pictures that it had', () => {
  let s = sharpness(2, 1, 1, 0.8)
  for (let i = 0; i < 5; i++) s = judge(s, 1 / 144, 144)
  assert.equal(s.at, 1.25, 'few steps, because each of them can be seen')
  assert.equal(judge(s, 1 / 144, 144).at, 1.25)
  assert.equal(judge(s, 1 / 100, 144).at, 1, 'even though 100 is more than anybody needs')
  assert.equal(judge(s, 1 / 100, 0).at, 1)
})
