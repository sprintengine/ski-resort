// What public/<id>/extra.json says of a resort with a small file in tools/areas: that all of it can be found, except for what it says is cut
// off, that every page of its sketchbook can be filled, and that its herds have room. The older mountains have a test of their own each.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { about, bring, far, height, inHouse, planned, world } from './ground.js'
import { area } from '../public/areas.js'
import * as E from '../public/explore.js'
import { CHALLENGES, PEAKS, SPOTS } from '../public/challenges.js'
import { HIDDEN } from '../public/hidden.js'
import { newJournal } from '../public/journal.js'
import { keeps } from '../public/landmarks.js'
import { drawing } from '../public/pencil.js'
import { places } from '../public/places.js'
import { summit } from '../public/subjects.js'
import { readRoads } from '../public/roads.js'
import { SIGNPOSTS } from '../public/text.js'
import { HERDS } from '../public/wildlife.js'
import { missing } from '../tools/without.js'
import './extra.js'

const here = area(),
  { id: ID } = here,
  spots = places(here, about, planned),
  { hypot } = Math,
  herds = HERDS[ID] || [],
  pages = CHALLENGES[ID] || [],
  hidden = HIDDEN[ID] || { spots: [], without: [] }

test(`every place in ${here.name} has a spot of its own on the model`, () => {
  const { x, z, size, wide = size } = here.model
  assert.equal(new Set(spots.map((p) => p.id)).size, spots.length)
  for (const p of spots) assert.ok(p.x > x && p.x < x + wide && p.z > z && p.z < z + size, p.name)
})
test('there is room for every easel', async () => {
  assert.equal(new Set(hidden.spots.map((s) => s.id)).size, hidden.spots.length)
  for (const s of hidden.spots) {
    await bring(s.x, s.z)
    const y = height(s.x, s.z)
    for (let k = 0; k < 8; k++)
      assert.ok(Math.abs(height(s.x + 3 * Math.cos((k * Math.PI) / 4), s.z + 3 * Math.sin((k * Math.PI) / 4)) - y) < 1.4, `${s.name} is steep`)
    assert.ok(s.name && !inHouse(s.x, s.z, 3) && !world.wall({ x: s.x, y: y + 0.5, z: s.z }, 2), `${s.name} is in the way of something`)
  }
})
test('a discovery that is far from the runs stands beside a road', async () => {
  const list = hidden.spots.filter((s) => s.road)
  if (!list.length) return
  const { roads } = await readRoads(readFileSync(new URL(`../public/${ID}/roads.bin`, import.meta.url)))
  for (const s of list) assert.ok(roads.some((r) => r.points.some(([x, , z]) => Math.hypot(x - s.x, z - s.z) < 35)), s.id)
})
test('all of it can be found by lift, by train and on skis, except for what is known to be cut off', { skip: here.wild && 'only a helicopter goes there' }, async () => {
  assert.deepEqual(await missing(), hidden.without.toSorted(), `run node tools/without.js ${ID}`)
})
test('it begins at nothing, and whoever skis every run, rides every lift and finds everything has a hundred', { skip: here.wild && 'it has a test of its own' }, () => {
  const facts = E.survey(here, { runs: about.runs, places: spots, planned, hidden }),
    map = E.newMap(facts),
    look = (x, z, riding = false) => E.step(map, { x, z, riding, snow: !riding }, 1)
  E.beginAt(map, spots.find((p) => p.from === here.summit))
  assert.ok(E.share(map).all < 0.15, `${E.percent(E.share(map).all)}% at the start`)
  for (const p of facts.pieces) if (p.counts) for (const d of p.dots) look(d.x, d.z)
  look(1e5, 1e5)
  for (const l of facts.lifts)
    if (l.counts) {
      const [a, b] = l.line
      for (let i = 0; i <= 100; i++) look(a.x + ((b.x - a.x) * i) / 100, a.z + ((b.z - a.z) * i) / 100, true)
      for (const e of l.line) E.arrive(map, { ...e, n: l.n })
    }
  for (const p of [...facts.places.filter((p) => p.counts), ...facts.spots]) look(p.x, p.z)
  assert.equal(E.percent(E.share(map).all), 100)
})
test('every page of the sketchbook has its words and its drawing, and the mountain on it can be seen from where it asks for', () => {
  const journal = newJournal({ area: ID, world: { height: far, runs: [] }, about: () => [], survey: about.places, photos: {} }),
    dots = [...about.runs, ...(about.downs || [])].flatMap((r) => r.points.filter((_, i) => i % 12 === 0)),
    at = (id) => {
      const p = about.places.find((p) => p.name === id) || PEAKS.find((p) => p.id === id)
      return [p.x, Math.max(far(p.x, p.z), p.y || 0), p.z]
    }
  assert.equal(new Set(pages.map((c) => c.id)).size, pages.length)
  for (const { id, need, text, draw } of pages) {
    assert.ok(text?.length && text.length <= 45, id)
    assert.ok(drawing(draw).length > 1500, draw)
    if (['spot', 'village'].includes(need.see?.kind)) assert.ok(SPOTS[ID]?.some((s) => s.id === need.see.id), id)
    if (need.see?.kind === 'animal') assert.ok(herds.some((h) => [need.see.id].flat().includes(h.kind) || (h.kind === 'deer' && need.see.id === 'stag')), `no ${need.see.id} live there`)
    if (!need.peak) continue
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
  for (const { kind, x, z } of herds) {
    await bring(x, z)
    const off = Math.min(...[...about.runs, ...(about.downs || [])].flatMap((r) => r.points.map((p) => hypot(p[0] - x, p[1] - z) - p[2]))),
      n = world.normal(x, z)
    assert.ok(['ibex', 'chamois', 'deer'].includes(kind), kind)
    assert.ok(off > 40 && off < 200, `${kind} ${x} ${z}: ${off.toFixed(0)} m from a run`)
    assert.ok(hypot(n[0], n[2]) / n[1] < 0.8, `${kind} ${x} ${z} stands on steep ground`)
    for (const [a, b] of [[0, 3.5], [3, -1.7], [-3, -1.7]]) // prettier-ignore
      assert.ok(world.clear(x + a, z + b, 1) && !inHouse(x + a, z + b, 1), `${kind} ${x} ${z}`)
  }
})

const marks = JSON.parse(readFileSync(new URL(`../public/${ID}/extra.json`, import.meta.url), 'utf8')).landmarks || []
if (marks.length)
  test(`the landmarks of ${here.name} are out of the way, and its posts point to what can be seen from there`, async () => {
    assert.equal(new Set(marks.map((m) => m.id)).size, marks.length)
    const inside = marks.filter((m) => m.kind !== 'hotel') // that one is only looked at, and stands beyond the edge
    for (const m of inside) {
      await bring(m.x, m.z)
      for (const c of keeps(m)) {
        for (const r of [...about.runs, ...(about.downs || [])]) for (const q of r.points) assert.ok(hypot(q[0] - c.x, q[1] - c.z) > c.reach + (q[2] || 4), `${m.id} stands on ${r.name}`)
        for (const s of here.starts) assert.ok(hypot(s.x - c.x, s.z - c.z) > c.reach + 6, `${m.id} stands at ${s.name}`)
        assert.ok(world.clear(c.x, c.z, 0), `${m.id} stands in something`)
        assert.ok(planned.boxes.every((b) => hypot(b.x - c.x, b.z - c.z) > c.reach), `${m.id} stands in a lift`)
      }
      const eye = [m.x, height(m.x, m.z) + 2, m.z]
      for (const { says, to } of m.arms || []) {
        assert.equal(SIGNPOSTS[says]?.length, 2, says)
        assert.ok(summit(eye, [to[0], far(...to), to[1]], far), `${says} is hidden from ${m.id}`)
      }
    }
  })
