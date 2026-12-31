// The discoveries, see public/finds.js. A name in a message here would give one away, so it only has the ids.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { aprons, flattened, press } from '../public/apron.js'
import { AREAS } from '../public/areas.js'
import { COUNTS, enter, foundOn, isFind, SORTS } from '../public/finds.js'
import { HIDDEN } from '../public/hidden.js'
import { LANDMARKS, partsOf } from '../public/landmarks.js'
import { SHAPES } from '../public/monuments.js'
import { APRONS, TRAILS } from '../public/world.js'

const TOP = new URL('../public/finds/', import.meta.url),
  files = Object.fromEntries(readdirSync(TOP).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(new URL(f, TOP), 'utf8'))])),
  every = Object.entries(files).flatMap(([area, list]) => list.map((f) => [`${area} ${f.id}`, f]))

test('every mountain has some, and the menu knows how many', () => {
  assert.deepEqual(Object.keys(files).sort(), AREAS.map((a) => a.id).sort())
  assert.deepEqual(Object.fromEntries(Object.entries(files).map(([id, list]) => [id, list.length])), COUNTS)
  for (const [id, list] of Object.entries(files)) {
    assert.ok(list.length > 1, id)
    assert.equal(new Set(list.map((f) => f.id)).size, list.length, id)
  }
})
test('each has its words, and where they come from', () => {
  for (const [id, f] of every) {
    assert.ok(f.name.length > 2 && f.name.length <= 40, id)
    assert.ok(f.fact.length > 20 && f.fact.length <= 90, `${id} ${f.fact.length}`)
    assert.ok(f.story.length > 80 && f.story.length <= 460, `${id} ${f.story.length}`)
    assert.ok(SORTS.includes(f.sort), id)
    assert.match(f.source, /^https?:\/\/[^ ]+$/, id)
    assert.doesNotMatch(f.name + f.fact + f.story, /[—–→]|undefined| {2}/, id)
  }
})
test('whoever lives in a village stands near its board, and has a name of their own there', () => {
  for (const [area, list] of Object.entries(files)) {
    const names = list.filter((f) => f.host).map((f) => f.host.name)
    assert.equal(new Set(names).size, names.length, area)
    for (const f of list) if (f.host) assert.ok(f.town && Math.hypot(f.host.x - f.x, f.host.z - f.z) < 10 && Number.isFinite(f.host.yaw), `${area} ${f.id}`)
  }
})
test('each has a place on snow that is nearly level, and is solid', () => {
  for (const [id, f] of every) {
    for (const v of [f.x, f.z, f.yaw]) assert.ok(Number.isFinite(v), id)
    const [part] = partsOf(f, () => 100)
    assert.ok(part.top > 100 && part.w > 0 && part.d > 0, id)
    if (id.startsWith('home ') || f.town) continue
    const [x, z, r, y, gx, gz] = f.flat
    assert.ok(Math.hypot(x - f.x, z - f.z) < 4 && r > 5 && Number.isFinite(y), id)
    assert.ok(Math.hypot(gx, gz) < 0.35, `${id} ${Math.hypot(gx, gz)}`)
    if (f.way) assert.ok(f.way.length >= 4 && f.way.length % 2 === 0 && f.way.every(Number.isFinite), id)
  }
})
test('those of the first mountain lie where world.js flattens the snow', () => {
  assert.equal(APRONS.length, files.home.length)
  for (const f of files.home) assert.ok(APRONS.some((a) => Math.hypot(a.x - f.x, a.z - f.z) < 4), f.id)
  assert.ok(TRAILS.every((t) => t.length >= 4 && t.every(Number.isFinite)))
})
test('each kind of thing can be drawn', () => {
  const seen = new Set()
  for (const [id, f] of every) {
    const key = `${f.kind} ${f.as || ''}`
    if (seen.has(key)) continue
    seen.add(key)
    assert.ok(SHAPES[f.kind], id)
    const [pieces] = SHAPES[f.kind](f, () => 0)
    assert.ok(pieces.length, id)
    for (const g of pieces) {
      for (const name of ['position', 'normal', 'along', 'col']) assert.ok(g.attributes[name], `${id} ${name}`)
      assert.ok(g.attributes.position.array.every(Number.isFinite), id)
    }
  }
})
test('they join the hidden spots and the landmarks once, and leave the others there', () => {
  const [id, list] = ['wengen', files.wengen],
    others = (HIDDEN[id]?.spots || []).filter((s) => !isFind(s.id)).length,
    marks = (LANDMARKS[id] || []).filter((m) => !isFind(m.id)).length
  enter(id, list)
  enter(id, list)
  assert.equal(HIDDEN[id].spots.length, others + list.length)
  assert.equal(LANDMARKS[id].length, marks + list.length)
  assert.equal(foundOn({ spots: [HIDDEN[id].spots.at(-1).id, 'a-lake'] }), 1)
  assert.equal(foundOn(undefined), 0)
})
test('the snow round them is flat and firm, and further off it is as it was', () => {
  const { list, clear } = aprons([{ yaw: 0.4, flat: [50, 50, 8, 10, 0.1, 0] }]),
    H = new Float32Array(101 * 101).fill(20),
    firm = press(list, H, 101, 1, 0, 0)
  assert.equal(H[50 * 101 + 50], 10)
  assert.ok(Math.abs(H[50 * 101 + 54] - 10.4) < 1e-4)
  assert.equal(H[50 * 101 + 80], 20)
  assert.equal(flattened(list, 80, 50, 20), 20)
  assert.ok(firm.length > 150 && firm.every((f) => f.firm >= 0 && f.firm <= 1))
  assert.equal(clear.length, 1)
})
