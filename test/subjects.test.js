// What a photo is said to have in it, on the real ground, and that every page of the sketchbook can be filled.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { CHALLENGES, needed, PEAKS, SPOTS } from '../public/challenges.js'
import { newJournal, stampsOf } from '../public/journal.js'
import { drawing } from '../public/pencil.js'
import { during, meets, names, range, seen, spot, summit } from '../public/subjects.js'
import { HERDS } from '../public/wildlife.js'
import { about, bring, far, height, inHouse, world } from './ground.js'
import { fill, PHOTO } from '../public/text.js'

const ground = { height: far }
// A camera at `eye` that looks at a place.
function look(eye, to, { fov = 55, hour = 12, sun = null, aspect = 16 / 9 } = {}) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.3, 26000)
  cam.position.set(...eye)
  cam.lookAt(...to)
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  return { eye, fov, hour, sun, disc: 1, matrix: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements }
}
const journal = newJournal({ area: 'wengen', world: { height: far, runs: [] }, about: () => [], survey: about.places, photos: {} }),
  peak = (id) => about.places.find((p) => p.name === id) || { ...PEAKS.find((p) => p.id === id) },
  at = (id) => [peak(id).x, Math.max(far(peak(id).x, peak(id).z), peak(id).y || 0), peak(id).z],
  stands = (x, z) => [x, far(x, z) + 1.6, z],
  got = (camera) => journal.recognise(camera).subjects.map((o) => o.id)
// Where the sun is, as paint.js has it.
const sunAt = (hour) => {
  const day = (hour - 6.7) / 11,
    high = Math.sin(Math.PI * day),
    e = high * (0.36 + 0.27 * high),
    z = 1.25 - 2.37 * day
  return [Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e)]
}

test('the Eiger is in a photo from Kleine Scheidegg that looks at it, and in no other', () => {
  const eye = stands(-440, -1409)
  assert.ok(got(look(eye, at('Eiger'))).includes('Eiger'))
  assert.ok(!got(look(eye, [eye[0] - 1000, eye[1], eye[2]])).includes('Eiger'))
  assert.equal(spot(look(eye, at('Eiger')).matrix, [eye[0] * 2 - at('Eiger')[0], eye[1], eye[2] * 2 - at('Eiger')[2]]), null)
  // From the floor of the valley the Männlichen is in front of it.
  assert.equal(summit(stands(-4560, -2937), at('Wetterhorn'), far), false)
})
test('a village counts when one side of it can be seen', () => {
  const eye = [0, 1.6, 0],
    village = { kind: 'village', id: 'wengen', name: 'Wengen', p: [0, 14, 200], tall: 25, wide: 80 },
    has = (within) => seen(look(eye, village.p), [village], { height: () => 0, within }).length
  assert.equal(has((x, y, z) => z > 20 && z < 30 && x > -20 && x < 3), 1)
  assert.equal(has((x, y, z) => z > 20 && z < 30), 0)
})
test('the edge of a hill a few metres away hides a mountain, and so does a wall the sun', () => {
  const eye = [0, 1.6, 0],
    top = [0, 1300, 8000]
  assert.equal(summit(eye, top, () => 0), true)
  assert.equal(summit(eye, top, (x, z) => (z > 12 && z < 20 ? 6 : 0)), false)
  const sun = [0, 0.3, 0.954],
    with_ = (world) => seen(look(eye, sun.map((v, i) => eye[i] + v * 100), { sun }), [], { height: () => 0, ...world }).map((o) => o.kind)
  assert.deepEqual(with_({}), ['sun'])
  assert.deepEqual(with_({ within: (x, y, z) => z > 5 && z < 12 && y < 9 }), [])
  assert.deepEqual(with_({ height: (x, z) => (z > 12 && z < 20 ? 9 : 0) }), [])
})
test('three mountains fit in one picture only while the lens is short', () => {
  const eye = stands(-1894, -4507),
    to = at('Mönch')
  assert.ok(['Eiger', 'Mönch', 'Jungfrau'].every((id) => got(look(eye, to)).includes(id)))
  assert.ok(!['Eiger', 'Mönch', 'Jungfrau'].every((id) => got(look(eye, to, { fov: 20 })).includes(id)))
})
test('every mountain that a page asks for can be seen from the places that it asks for', () => {
  const dots = about.runs.flatMap((r) => r.points.filter((_, i) => i % 12 === 0))
  for (const c of CHALLENGES.wengen.filter((c) => c.need.peak)) {
    const { from } = c.need,
      from_ = from ? dots.filter(([x, z]) => Math.hypot(x - from.x, z - from.z) < from.r) : dots,
      fit = from_.filter(([x, z]) => {
        const eye = stands(x, z),
          ids = [c.need.peak].flat()
        return ids.every((id) => summit(eye, at(id), far)) && [30, 45, 60, 75].some((fov) => ids.every((id) => got(look(eye, at(ids[ids.length >> 1]), { fov })).includes(id)))
      })
    assert.ok(fit.length > 1 && fit.length >= 0.01 * from_.length, `${c.id}: ${fit.length} of ${from_.length}`)
  }
})
test('the sun comes out beside the Eiger in the morning, seen from Männlichen', () => {
  const eye = stands(-1894, -4507),
    fits = [8.5, 9, 9.5, 10].map((hour) => journal.recognise(look(eye, at('Eiger'), { fov: 60, hour, sun: sunAt(hour) })).fits.some((c) => c.id === 'eiger-sun'))
  assert.ok(fits.filter(Boolean).length >= 2, String(fits))
  assert.equal(fits.at(-4), false) // it is still behind it
})
test('an animal counts through a long lens, and not when it is a dot, or when something is in the way', () => {
  const flat = { height: () => 0 },
    ibex = { kind: 'animal', id: 'ibex', name: 'An ibex', many: 'ibex', p: [0, 0.7, 110], tall: 1.4 },
    eye = [0, 1.6, 0]
  assert.equal(seen(look(eye, ibex.p, { fov: 12 }), [ibex], flat).length, 1)
  assert.equal(seen(look(eye, ibex.p), [ibex], flat).length, 0)
  assert.equal(seen(look(eye, ibex.p, { fov: 12 }), [ibex], { height: (x, z) => (Math.abs(z - 50) < 4 ? 3 : 0) }).length, 0)
  assert.equal(seen(look(eye, ibex.p, { fov: 12 }), [ibex], { ...flat, within: (x, y, z) => Math.abs(z - 70) < 2 }).length, 0)
  const two = seen(look(eye, ibex.p, { fov: 12 }), [ibex, { ...ibex, p: [2, 0.7, 111] }], flat)
  assert.deepEqual(names(two), [fill(PHOTO.many, { n: 2, things: PHOTO.plural.ibex })])
  assert.ok(meets({ see: { kind: 'animal', id: 'ibex', n: 2 } }, { subjects: two, hour: 12, eye }))
  assert.ok(!meets({ see: { kind: 'animal', id: 'ibex', n: 3 } }, { subjects: two, hour: 12, eye }))
})
test('a wall right in front of the camera hides a mountain and a village, and a house further on does not', () => {
  const flat = { height: () => 0 },
    eye = [0, 1.6, 0],
    wall = (from) => ({ ...flat, within: (x, y, z) => z > from && z < from + 8 && y < 9 })
  for (const thing of [{ kind: 'peak', id: 'Eiger', name: 'The Eiger', p: [0, 1300, 8000], tall: 1500 }, { kind: 'village', id: 'wengen', name: 'Wengen', p: [0, 14, 400], tall: 25 }]) {
    const has = (world) => seen(look(eye, thing.p), [thing], world).length
    assert.equal(has(flat), 1)
    assert.equal(has(wall(4)), 0)
    assert.equal(has(wall(150)), 1)
  }
})
test('hours may have midnight between them', () => {
  assert.ok(during(23, [18.2, 6]) && during(2, [18.2, 6]) && !during(12, [18.2, 6]))
  assert.ok(during(16, [15.9, 17.7]) && !during(15, [15.9, 17.7]))
})
test('the painted mountains are along one side, unless a hill is in front of them', () => {
  const eye = [0, 100, 0]
  assert.ok(range(look(eye, [0, 120, 100]), 0, () => 0))
  assert.ok(!range(look(eye, [0, 120, -100]), 0, () => 0))
  assert.ok(!range(look(eye, [0, 120, 100]), 0, (x, z) => (z > 50 ? 300 : 0)))
})
test('the pages have names of their own, words that fit and a drawing', () => {
  for (const [area, all] of Object.entries(CHALLENGES)) {
    assert.equal(new Set(all.map((c) => c.id)).size, all.length)
    assert.ok(needed(area).length >= 15)
    for (const c of all) {
      assert.ok(c.text.length <= 45, c.text)
      assert.ok(drawing(c.draw).length > 1500, c.draw)
      assert.equal(drawing(c.draw), drawing(c.draw))
      const { peak, see } = c.need
      for (const id of [peak ?? []].flat()) assert.ok(PEAKS.some((p) => p.id === id), id)
      if (['spot', 'village'].includes(see?.kind)) assert.ok(SPOTS[area].some((s) => s.id === see.id))
    }
  }
})
test('a stamp comes with the fifth page, the tenth and the last', () => {
  const ids = needed('wengen').map((c) => c.id),
    has = (n) => stampsOf('wengen', (id) => ids.indexOf(id) >= 0 && ids.indexOf(id) < n).map((s) => s.has)
  assert.deepEqual(has(4), [false, false, false])
  assert.deepEqual(has(5), [true, false, false])
  assert.deepEqual(has(10), [true, true, false])
  assert.deepEqual(has(ids.length), [true, true, true])
})
test('the herds stand on open ground, beside a run and not on it', async () => {
  for (const { kind, x, z } of HERDS.wengen) {
    await bring(x, z)
    const off = Math.min(...about.runs.flatMap((r) => r.points.map((p) => Math.hypot(p[0] - x, p[1] - z) - p[2]))),
      n = world.normal(x, z),
      steep = Math.hypot(n[0], n[2]) / n[1]
    assert.ok(off > 40 && off < 200, `${kind} ${x} ${z}: ${off.toFixed(0)} m from a run`)
    assert.ok(steep < 0.8, `${kind} ${x} ${z}: ${steep.toFixed(2)} steep`)
    for (const [a, b] of [[0, 3.5], [3, -1.7], [-3, -1.7]]) assert.ok(world.clear(x + a, z + b, 1) && !inHouse(x + a, z + b, 1), `${kind} ${x} ${z} stands in something`)
    assert.ok(height(x, z) > 100)
  }
})
