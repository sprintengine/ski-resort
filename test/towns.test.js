// The villages that somebody skis into, see public/towns.js.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { towns, visits } from '../public/towns.js'

const about = (id) => new URL(`../public/${id}/area.json`, import.meta.url),
  all = Object.fromEntries(AREAS.filter((a) => existsSync(about(a.id))).map((a) => [a.id, towns(JSON.parse(readFileSync(about(a.id), 'utf8')))]))

test('most of the mountains have a village, and each of them only counts once', () => {
  assert.ok(Object.values(all).filter((l) => l.length).length > 60)
  for (const [id, list] of Object.entries(all)) {
    assert.equal(new Set(list.map((t) => t.id)).size, list.length, id)
    for (const t of list) assert.ok(t.name && Number.isFinite(t.x) && Number.isFinite(t.z), id)
  }
  assert.deepEqual(towns(), [])
})
test('somebody who skis into one comes to it once, and not where they set off or in a gondola over it', () => {
  const [t] = towns({ places: [{ name: 'Dorf', kind: 'village', x: 0, z: 0 }, { name: 'Kirche', kind: 'church', x: 90, z: 0 }] }),
    known = new Set(),
    at = (x, more) => ({ x, z: 0, riding: false, snow: true, ...more })
  assert.ok(t.church)
  let step = visits([t], () => 0, (id) => known.has(id))
  assert.equal(step(at(20)), null)
  assert.equal(step(at(700)), null)
  assert.equal(step(at(100, { riding: true })), null)
  assert.equal(step(at(100, { snow: false })), null)
  assert.equal(step(at(100)), t)
  known.add(t.id)
  assert.equal(step(at(700)), null)
  assert.equal(step(at(100)), null)
  known.clear()
  step = visits([t], (x) => (x ? 200 : 0), (id) => known.has(id))
  step(at(700))
  assert.equal(step(at(100)), null)
})
