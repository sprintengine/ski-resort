// What is special about Whistler: that all of it can be found, that every page of its sketchbook can be filled, and where its herds are.
// The other tests of the real mountains take it from areas.js, or have a file of their own that ends in -whistler.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
globalThis.location = new URL('http://x/?area=whistler')
const { about, bring, far, height, inHouse, planned, world } = await import('./ground.js'),
  { area } = await import('../public/areas.js'),
  { CHALLENGES, PEAKS } = await import('../public/challenges.js'),
  { survey } = await import('../public/explore.js'),
  { HIDDEN } = await import('../public/hidden.js'),
  { newJournal } = await import('../public/journal.js'),
  { places } = await import('../public/places.js'),
  { summit } = await import('../public/subjects.js'),
  { HERDS } = await import('../public/wildlife.js'),
  { approaches, search } = await import('../tools/explore.js')
const here = area(),
  spots = places(here, about, planned),
  facts = survey(here, { runs: about.runs, places: spots, planned, hidden: HIDDEN.whistler }),
  { hypot } = Math

test('every place, lift and start has a name and a spot of its own on the model', () => {
  const { x, z, size, wide = size } = here.model
  assert.equal(new Set(spots.map((p) => p.id)).size, spots.length)
  assert.equal(new Set(spots.map((p) => p.name)).size, spots.length, spots.map((p) => p.name).join())
  assert.equal(new Set(facts.lifts.map((l) => l.key)).size, facts.lifts.length)
  for (const p of spots) {
    assert.ok(p.x > x && p.x < x + wide && p.z > z && p.z < z + size, p.name)
    for (const q of spots) assert.ok(p === q || hypot(p.x - q.x, p.z - q.z) > 45, `${p.name} and ${q.name}`)
  }
})
test('all of it can be found from 7th Heaven by lift and on skis', async () => {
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
  const start = spots.find((p) => p.from === here.summit),
    best = facts.pieces.map(() => Infinity),
    got = { lifts: new Set(), places: new Set(), pieces: new Set(), spots: new Set() },
    late = (p) => !(best[p.i] < 0.15 * p.dots.length || p.dots[best[p.i]]?.s < 60)
  const from = (at) => {
    const more = search(facts, planned.trains, far, at, (s) => ways.get(s.id))
    more.best.forEach((k, i) => (best[i] = Math.min(best[i], k)))
    for (const k of Object.keys(got)) for (const o of more[k]) got[k].add(o)
  }
  from(start)
  // Nobody comes to the top of some chutes, or of the bowls beyond the last lift, without a look for the way over the snow, as to a spot.
  // The top of one of them may be the way to the next.
  for (let on = true; on; ) {
    on = false
    for (const p of facts.pieces.filter(late)) {
      const [top] = p.dots
      for (const u of [-420, -140, 140, 420]) for (const v of [-420, -140, 140, 420]) await bring(top.x + u, top.z + v)
      const near = dots.filter((d) => d.piece !== p && best[d.piece.i] <= d.piece.dots.indexOf(d) && hypot(d.x - top.x, d.z - top.z) < 430)
      if (!approaches(height, top, near).length) continue
      from(top)
      best[p.i] = 0
      got.pieces.add(p.key)
      on = true
    }
  }
  for (const s of facts.spots) if (ways.get(s.id).some((d) => best[d.piece.i] <= d.piece.dots.indexOf(d))) got.spots.add(s.id)
  const left = [
    ...facts.lifts.filter((l) => !got.lifts.has(l.key)).map((l) => l.name),
    ...facts.places.filter((p) => !got.places.has(p.id)).map((p) => p.name),
    ...facts.pieces.filter((p) => !got.pieces.has(p.key)).map((p) => p.key),
    ...facts.spots.filter((s) => !got.spots.has(s.id)).map((s) => s.name),
  ]
  assert.deepEqual(left, [])
  assert.deepEqual(facts.pieces.filter(late).map((p) => p.key), [], 'only joined far down')
})
test('every mountain that a page asks for can be seen from the places that it asks for', () => {
  const journal = newJournal({ area: 'whistler', world: { height: far, runs: [] }, about: () => [], survey: about.places, photos: {} }),
    dots = about.runs.flatMap((r) => r.points.filter((_, i) => i % 12 === 0)),
    at = (id) => {
      const p = about.places.find((p) => p.name === id) || PEAKS.find((p) => p.id === id)
      return [p.x, Math.max(far(p.x, p.z), p.y || 0), p.z]
    }
  for (const { id, need } of CHALLENGES.whistler.filter((c) => c.need.peak)) {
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
  for (const { kind, x, z } of HERDS.whistler) {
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
