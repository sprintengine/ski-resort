// The paper of explorer mode, the choice of it, and the moments that it brings.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { EXPLORE, fill } from '../public/text.js'

const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, `${v}`) }
const { sheet } = await import('../public/sheet.js'),
  mode = await import('../public/mode.js'),
  { settings } = await import('../public/settings.js')
await import('../public/options.js')

const COLS = 128
// The dot of a picture, `cols` wide, that shows a place on the mountain.
function dot(area, cols, all, x, z) {
  const { x: x0, z: z0, size, wide = size, turned } = area.model,
    k = Math.floor(((z - z0) * cols) / wide) * cols + Math.floor(((x - x0) * cols) / wide)
  return turned ? all - 1 - k : k
}
const maker = (area) => {
  const { x, z, size, wide = size } = area.model,
    rows = Math.round((size / wide) * COLS),
    bits = new Uint8Array(Math.ceil((COLS * rows) / 8)),
    at = (u, v) => [x + u * wide, z + v * size]
  return {
    bits,
    at,
    see(u, v) {
      const [px, pz] = at(u, v),
        i = Math.floor(((px - x) * COLS) / wide),
        j = Math.floor(((pz - z) * COLS) / wide)
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          const k = (j + a) * COLS + i + b
          bits[k >> 3] |= 1 << (k & 7)
        }
    },
  }
}

test('land that has been seen lies where the model has it, and the rest stays blank', () => {
  for (const area of AREAS) {
    const s = sheet(area.id, COLS),
      m = maker(area),
      land = s.land.image.data
    m.see(0.25, 0.3)
    assert.equal(s.take(m.bits, []), false, 'nothing is painted while nobody looks')
    assert.equal(land[dot(area, COLS, land.length, ...m.at(0.25, 0.3))], 255, area.id)
    assert.equal(land[dot(area, COLS, land.length, ...m.at(0.75, 0.7))], 0, area.id)
  }
})
test('what is new is painted from where you are outwards, and a whole run comes last', () => {
  for (const area of AREAS) {
    const s = sheet(area.id, COLS),
      m = maker(area),
      [land, ink] = [s.land.image.data, s.ink.image.data],
      you = m.at(0.3, 0.3),
      a = m.at(0.35, 0.3),
      b = m.at(0.35, 0.8),
      dots = Array.from({ length: 201 }, (_, i) => ({ s: i * 10, x: a[0], z: a[1] + ((b[1] - a[1]) * i) / 200 })),
      seen = (p) => land[dot(area, COLS, land.length, ...p)],
      drawn = (p) => ink[dot(area, 512, ink.length, ...p)]
    s.take(m.bits, [])
    m.see(0.35, 0.3)
    m.see(0.35, 0.8)
    assert.equal(s.take(m.bits, [[dots, true]], { x: you[0], z: you[1] }), true)
    assert.equal(seen(a), 0, 'nothing yet')
    s.flow(0.35)
    assert.ok(seen(a) > seen(b))
    assert.ok(drawn(b) < 255)
    s.flow(0.6)
    assert.equal(drawn(a), 255)
    assert.ok(drawn(b) < 255, 'the line has not come there')
    s.flow(1)
    assert.deepEqual([seen(a), seen(b), drawn(a), drawn(b)], [255, 255, 255, 255])
    assert.equal(s.take(m.bits, [[dots, true]], { x: you[0], z: you[1] }), false, 'and the next time nothing is new')
  }
})
test('everybody can go anywhere until they choose to explore, and neither loses anything', () => {
  assert.equal(mode.free(), true)
  assert.equal(mode.about('wengen').title, EXPLORE.blank)
  mode.keep('wengen', { all: 12, last: { name: 'The top' } })
  assert.equal(mode.about('wengen').title, fill(EXPLORE.explored, { percent: 12 }))
  assert.equal(mode.about('wengen').note, fill(EXPLORE.goOnFrom, { place: 'the top' }))
  settings.set('game.free', false)
  assert.equal(mode.free(), false)
  assert.equal(mode.kept('wengen').all, 12)
  settings.set('game.free', true)
  assert.equal(mode.free(), true)
})
test('every mountain counts the same for the whole game, and what was kept before counts too', () => {
  kept.clear()
  const of = AREAS.length
  assert.deepEqual(mode.total(), { all: 0, been: 0, done: 0, of, each: {} })
  assert.equal(mode.percent(0), '0')
  mode.keep('wengen', { all: 50 }) // from before there was a finer number
  mode.keep('davos', { all: 100, part: 1 })
  mode.keep('gone', { all: 100, part: 1 }) // a mountain that is not in the game any more
  mode.keep('vail', { all: 0, part: 0.0019 })
  const { all, each, ...n } = mode.total()
  assert.ok(Math.abs(all - 1.5019 / of) < 1e-9)
  assert.deepEqual(n, { been: 3, done: 1, of })
  assert.deepEqual(each, { wengen: 0.5, davos: 1, vail: 0.0019 })
  for (const part of ['x', null, -3, 7, NaN]) {
    mode.keep('wengen', { part, all: 'much' })
    assert.ok(mode.total().all >= 0 && mode.total().all <= 1)
  }
  mode.keep('zermatt', { all: 85 }) // it said so before anybody had skied there
  assert.equal(mode.total().each.zermatt, 0)
  for (const { id } of AREAS) mode.keep(id, { all: 100, part: 1 })
  assert.equal(mode.percent(mode.total().all), '100')
  mode.keep('vail', { all: 99, part: 0.9999 })
  assert.equal(mode.percent(mode.total().all), '99.9', 'it is not all of it while something is left')
  kept.clear()
})
test('one run already shows in the whole game', () => {
  assert.deepEqual([0.00001, 0.0042, 0.0123, 0.29, 0.5, 1].map(mode.percent), ['0.01', '0.42', '1.2', '29', '50', '100'])
  assert.equal(mode.explored(0.29), '29% explored')
  assert.equal(mode.explored(1), '100% explored')
})
test('whatever is broken in what was kept does not stop anybody from choosing a mountain', () => {
  for (const map of ['x', 7, [], { last: {} }, { last: { name: 5 }, all: 'much' }, { last: 'here' }]) {
    kept.set('progress.explore', JSON.stringify({ v: 1, maps: { wengen: map } }))
    assert.equal(mode.about('wengen').title, EXPLORE.blank)
  }
  kept.set('progress.explore', '{"maps":{"weng')
  assert.equal(mode.keep('wengen', { all: 1 }), true)
  assert.equal(kept.get('progress.explore.bad'), '{"maps":{"weng', 'it is put aside')
  kept.set('progress.explore', JSON.stringify({ v: 9, maps: { wengen: { all: 4 } } }))
  assert.equal(mode.keep('wengen', { all: 1 }), false, 'a newer game has kept it')
  assert.equal(JSON.parse(kept.get('progress.explore')).maps.wengen.all, 4)
  kept.clear()
})
