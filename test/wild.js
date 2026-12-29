// What is special about the great mountains that have a helicopter and no lifts, with the area in the address: that they are as high as they are,
// that all of them can be found, that every page of the sketchbook can be filled and that the ways down can be skied.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
const { about, bare, bring, far, height, inHouse, planned, world } = await import('./ground.js'),
  { area } = await import('../public/areas.js'),
  { CHALLENGES, PEAKS } = await import('../public/challenges.js'),
  E = await import('../public/explore.js'),
  { HIDDEN } = await import('../public/hidden.js'),
  { newJournal } = await import('../public/journal.js'),
  { alight, steep } = await import('../public/land.js'),
  { drifts } = await import('../public/maps.js'),
  { places } = await import('../public/places.js'),
  { stony } = await import('../public/ski.js'),
  { stone } = await import('../public/stone.js'),
  { summit } = await import('../public/subjects.js'),
  { HERDS } = await import('../public/wildlife.js')
const here = area(),
  { id } = here,
  spots = places(here, about, planned),
  downs = about.downs.map((r) => ({ ...r, pts: r.points })), // the game gives a line its points as `pts`, see stream.js
  facts = E.survey(here, { runs: downs, places: spots, planned, hidden: HIDDEN[id] }),
  { cos, hypot, max, min, sin } = Math
if (bare) world.bare = bare
world.fluted = here.fluted
world.stone = stone({ ...world, piste: () => 0 }, drifts(), true)

// The heights above the sea that everybody knows.
export const summits = (known) =>
  test('the summits are as high as they are', async () => {
    for (const [name, high] of Object.entries(known)) {
      const p = about.places.find((p) => p.name === name)
      let top = -Infinity
      for (let x = -40; x <= 40; x += 4)
        for (let z = -40; z <= 40; z += 4) {
          await bring(p.x + x, p.z + z)
          top = max(top, height(p.x + x, p.z + z))
        }
      assert.ok(Math.abs(top + about.base - high) < 10, `${name}: ${(top + about.base).toFixed(0)} m`)
    }
  })
test('the helicopter finds level snow at every place to start', async () => {
  for (const s of here.starts) {
    for (let x = -260; x <= 260; x += 130) for (let z = -260; z <= 260; z += 130) await bring(s.x + x, s.z + z)
    const at = alight(world, s)
    assert.ok(steep(height, at.x, at.z) < 0.6 && hypot(at.x - s.x, at.z - s.z) < 80, `${s.name}: ${steep(height, at.x, at.z).toFixed(2)}`)
  }
})
test('whoever sets off straight ahead from where the helicopter lands is not on bare rock at once', async () => {
  for (const s of here.starts)
    for (let d = 0; d < 80; d += 4) {
      const [x, z] = [s.x + sin(s.yaw) * d, s.z + cos(s.yaw) * d]
      await bring(x, z)
      assert.ok(!stony(world, x, z), `${s.name}: rock after ${d} m`)
    }
})
// Where somebody takes the skis off and walks down over rock along each of `walks`. People on foot can go down steeper ground.
const onFoot = (x, z) => about.walks?.some((w) => w.points.some((p) => hypot(p[0] - x, p[1] - z) < 14))
test('every way down goes down, and nobody has to jump', async () => {
  for (const r of downs) {
    let low = Infinity,
      was = null,
      rock = 0
    for (const [x, z] of r.points) {
      await bring(x, z)
      const y = height(x, z)
      // On Everest the way goes over the South Summit, which stands above the ridge on both sides.
      assert.ok(y < low + (here.seen ? 30 : 12), `${r.name} climbs ${(y - low).toFixed(0)} m at ${x}, ${z}`)
      if (was) assert.ok(was.y - y < (onFoot(x, z) ? 1.5 : here.seen ? 1.28 : 1.12) * hypot(was.x - x, was.z - z) + 0.5, `${r.name} is too steep at ${x}, ${z}`)
      if (stony(world, x, z) && !onFoot(x, z)) rock++
      low = min(low, y)
      was = { x, z, y }
    }
    assert.ok(far(r.points[0][0], r.points[0][1]) - low > 150, `${r.name} is short`)
    assert.ok(rock < 0.03 * r.points.length, `${r.name} has ${rock} places of ${r.points.length} with bare rock`)
  }
})
test('somebody who has been everywhere has found all of it', () => {
  const map = E.newMap(facts)
  E.beginAt(map, spots.find((p) => p.from === here.summit))
  for (const p of spots) E.arrive(map, p)
  for (const s of facts.spots) E.step(map, { x: s.x, z: s.z, snow: true }, 1)
  for (const r of downs) for (const [x, z] of r.points) E.step(map, { x, z, snow: true }, 0.5)
  const s = E.share(map)
  for (const k of ['places', 'spots', 'runs']) assert.equal(s[k].have, s[k].of, k)
  assert.equal(s.lifts.of, 0)
})
test('the easels stand on open ground', async () => {
  for (const { name, x, z } of HIDDEN[id].spots) {
    await bring(x, z)
    const n = world.normal(x, z)
    assert.ok(hypot(n[0], n[2]) / n[1] < 0.6, `${name} is steep`)
    assert.ok(world.clear(x, z, 1.5) && !inHouse(x, z, 1.5), name)
  }
})
test('every mountain that a page asks for can be seen from the places that it asks for', () => {
  const journal = newJournal({ area: id, world: { height: far, runs: [] }, about: () => [], survey: about.places, photos: {} }),
    dots = [...downs.flatMap((r) => r.points.filter((_, i) => i % 12 === 0)), ...spots.map((p) => [p.x, p.z])],
    at = (id) => {
      const p = about.places.find((p) => p.name === id) || PEAKS.find((p) => p.id === id)
      return [p.x, max(far(p.x, p.z), p.y || 0), p.z]
    }
  for (const { id: page, need } of CHALLENGES[id].filter((c) => c.need.peak)) {
    const ids = [need.peak].flat(),
      from = need.from ? dots.filter(([x, z]) => hypot(x - need.from.x, z - need.from.z) < need.from.r) : dots,
      fit = from.filter(([x, z]) => {
        const eye = [x, far(x, z) + 1.6, z]
        if (!ids.every((id) => summit(eye, at(id), far))) return false
        return [20, 30, 45, 60, 75].some((fov) => {
          const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.3, here.seen ? 38000 : 26000)
          cam.position.set(...eye)
          cam.lookAt(...at(ids[ids.length >> 1]))
          cam.updateMatrixWorld()
          cam.updateProjectionMatrix()
          const matrix = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements,
            seen = journal.recognise({ eye, fov, hour: 12, sun: null, disc: 1, matrix }).subjects.map((o) => o.id)
          return ids.every((id) => seen.includes(id))
        })
      })
    assert.ok(fit.length > 1 && fit.length >= 0.01 * from.length, `${page}: ${fit.length} of ${from.length}`)
  }
})
test('the animals stand on open ground, away from the ways down', async () => {
  for (const { kind, x, z } of HERDS[id]) {
    await bring(x, z)
    const off = min(...downs.flatMap((r) => r.points.map((p) => hypot(p[0] - x, p[1] - z) - p[2]))),
      n = world.normal(x, z)
    assert.ok(off > 25 && off < 900, `${kind} ${x} ${z}: ${off.toFixed(0)} m from a way down`)
    assert.ok(hypot(n[0], n[2]) / n[1] < 0.8, `${kind} ${x} ${z} stands on steep ground`)
    for (const [a, b] of [[0, 3.5], [3, -1.7], [-3, -1.7]]) assert.ok(world.clear(x + a, z + b, 1) && !inHouse(x + a, z + b, 1), `${kind} ${x} ${z}`)
  }
})
