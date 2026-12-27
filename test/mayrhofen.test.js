// What is special about Mayrhofen: that all of it can be found, that every page of its sketchbook can be filled, and where its herds are.
// The other tests of the real mountains take it from areas.js, or have a file of their own that ends in -mayrhofen.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
globalThis.location = new URL('http://x/?area=mayrhofen')
const { about, bring, far, height, inHouse, planned, world } = await import('./ground.js'),
  { area } = await import('../public/areas.js'),
  { CHALLENGES, PEAKS } = await import('../public/challenges.js'),
  { survey } = await import('../public/explore.js'),
  { HIDDEN } = await import('../public/hidden.js'),
  { newJournal } = await import('../public/journal.js'),
  { places } = await import('../public/places.js'),
  { readRoads } = await import('../public/roads.js'),
  { summit } = await import('../public/subjects.js'),
  { HERDS } = await import('../public/wildlife.js'),
  { approaches, search } = await import('../tools/explore.js')
const here = area(),
  spots = places(here, about, planned),
  facts = survey(here, { runs: about.runs, places: spots, planned, hidden: HIDDEN.mayrhofen }),
  { hypot } = Math

test('every place, lift and start has a name and a spot of its own on the model', () => {
  const { x, z, size, wide } = here.model
  assert.equal(new Set(spots.map((p) => p.id)).size, spots.length)
  assert.equal(new Set(spots.map((p) => p.name)).size, spots.length, spots.map((p) => p.name).join())
  assert.equal(new Set(facts.lifts.map((l) => l.key)).size, facts.lifts.length)
  for (const p of spots) {
    assert.ok(p.x > x && p.x < x + wide && p.z > z && p.z < z + size, p.name)
    for (const q of spots) assert.ok(p === q || hypot(p.x - q.x, p.z - q.z) > 45, `${p.name} and ${q.name}`)
  }
})
// The Penken and the Ahorn are only joined by the valley, so somebody has to follow the signs through Mayrhofen from one to the other.
test('all of it can be found from the Ahorn by lift, by train and on skis, except for two lifts that begin far from everything', async () => {
  const ways = new Map(),
    dots = facts.pieces.flatMap((p) => p.dots)
  for (const s of facts.spots) {
    for (const u of [-280, 0, 280]) for (const v of [-280, 0, 280]) await bring(s.x + u, s.z + v)
    const y = height(s.x, s.z)
    for (let k = 0; k < 8; k++)
      assert.ok(Math.abs(height(s.x + 3 * Math.cos((k * Math.PI) / 4), s.z + 3 * Math.sin((k * Math.PI) / 4)) - y) < 1.4, `${s.name} is steep`)
    assert.ok(!inHouse(s.x, s.z, 3) && !world.wall({ x: s.x, y: y + 0.5, z: s.z }, 2), `${s.name} is in the way of something`)
    ways.set(
      s.id,
      approaches(
        height,
        s,
        dots.filter((d) => hypot(d.x - s.x, d.z - s.z) < 430),
      ),
    )
  }
  const got = search(
      facts,
      planned.trains,
      far,
      spots.find((p) => p.from === here.summit),
      (s) => ways.get(s.id),
      (await readRoads(readFileSync(new URL('../public/mayrhofen/roads.bin', import.meta.url)))).routes,
    ),
    left = [
      ...facts.lifts.filter((l) => !got.lifts.has(l.key)).map((l) => l.key),
      ...facts.places.filter((p) => !got.places.has(p.id)).map((p) => p.name),
      ...facts.pieces.filter((p) => !got.pieces.has(p.key)).map((p) => p.key),
      ...facts.spots.filter((s) => !got.spots.has(s.id)).map((s) => s.name),
    ]
  assert.deepEqual(left.sort(), HIDDEN.mayrhofen.without.toSorted())
  for (const p of facts.pieces) assert.ok(got.best[p.i] < 0.15 * p.dots.length || p.dots[got.best[p.i]].s < 60, `${p.key} is only joined far down`)
})
test('every mountain that a page asks for can be seen from the places that it asks for', () => {
  const journal = newJournal({ area: 'mayrhofen', world: { height: far, runs: [] }, about: () => [], survey: about.places, photos: {} }),
    dots = about.runs.flatMap((r) => r.points.filter((_, i) => i % 12 === 0)),
    at = (id) => {
      const p = about.places.find((p) => p.name === id) || PEAKS.find((p) => p.id === id)
      return [p.x, Math.max(far(p.x, p.z), p.y || 0), p.z]
    }
  for (const { id, need } of CHALLENGES.mayrhofen.filter((c) => c.need.peak)) {
    const ids = [need.peak].flat(),
      from = need.from ? dots.filter(([x, z]) => hypot(x - need.from.x, z - need.from.z) < need.from.r) : dots,
      fit = from.filter(([x, z]) => {
        const eye = [x, far(x, z) + 1.6, z]
        if (!ids.every((id) => summit(eye, at(id), far))) return false
        return [30, 45, 60, 75].some((fov) => {
          const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.3, 26000)
          cam.position.set(...eye)
          cam.lookAt(...at(ids[ids.length >> 1]))
          cam.updateMatrixWorld()
          cam.updateProjectionMatrix()
          const matrix = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements,
            seen = journal.recognise({ eye, fov, hour: 12, sun: null, disc: 1, matrix }).subjects.map((o) => o.id)
          return ids.every((id) => seen.includes(id))
        })
      })
    assert.ok(fit.length > 1 && fit.length >= 0.01 * from.length, `${id}: ${fit.length} of ${from.length}`)
  }
})
test('the herds stand on open ground, beside a run and not on it', async () => {
  for (const { kind, x, z } of HERDS.mayrhofen) {
    await bring(x, z)
    const off = Math.min(...about.runs.flatMap((r) => r.points.map((p) => hypot(p[0] - x, p[1] - z) - p[2]))),
      n = world.normal(x, z)
    assert.ok(off > 40 && off < 200, `${kind} ${x} ${z}: ${off.toFixed(0)} m from a run`)
    assert.ok(hypot(n[0], n[2]) / n[1] < 0.8, `${kind} ${x} ${z} stands on steep ground`)
    for (const [a, b] of [
      [0, 3.5],
      [3, -1.7],
      [-3, -1.7],
    ])
      assert.ok(world.clear(x + a, z + b, 1) && !inHouse(x + a, z + b, 1), `${kind} ${x} ${z}`)
  }
})
