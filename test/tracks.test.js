// What people leave in the snow, as numbers.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { KINDS } from '../public/loadout.js'
import { leave, lift, mark, newTrail } from '../public/tracks.js'
const [X, Z, INNER, OUTER, ACROSS_X, ACROSS_Z, DEEP, LOP] = Array(8).keys()

test('every mark is a pair of bands that can be drawn', () => {
  for (const kind of KINDS)
    for (const slide of [-1.6, -0.3, 0, 0.3, 1.6, 3])
      for (const plough of [0, 0.5, 1])
        for (const edge of [-1, 0, 1])
          for (const [dx, dz] of [
            [0, 0],
            [0, 9],
            [-3, 1],
          ]) {
            const m = mark(kind, 5, 6, dx, dz, { slide, plough, edge, deep: 0.5 })
            assert.ok(m.length === 8 && m.every(Number.isFinite), `${m}`)
            assert.ok(m[OUTER] > m[INNER] && m[INNER] >= 0 && m[DEEP] > 0 && Math.abs(m[LOP]) <= 1)
            assert.ok(Math.abs(Math.hypot(m[ACROSS_X], m[ACROSS_Z]) - 1) < 1e-9)
            assert.ok(Math.hypot(m[X] - 5, m[Z] - 6) < 0.11)
          }
})
test('skis leave two lines, a snowplough a wide wedge, a skid one sweep and a board one line', () => {
  const of = (kind, o) => mark(kind, 0, 0, 0, 1, o)
  assert.ok(of('ski', {})[INNER] > 0.1 && of('ski', {})[OUTER] < 0.25)
  assert.ok(of('ski', { plough: 1 })[OUTER] * 2 > 1.3)
  assert.ok(of('ski', { slide: 1.5 })[INNER] === 0 && of('ski', { slide: 1.5 })[OUTER] * 2 > 1.7)
  assert.equal(of('board', {})[INNER], 0)
  assert.ok(of('board', { edge: 1 })[OUTER] < of('board', {})[OUTER])
  assert.ok(of('ski', { deep: 1 })[DEEP] > 4 * of('ski', {})[DEEP], 'powder is deeper')
  assert.ok(of('ski', { deep: 1 })[INNER] < 0.02 && of('ski', { deep: 1 })[OUTER] > 0.25, 'in powder both skis leave one trough')
  // Somebody who goes along z and turns to the left, which is x, throws the snow to the right.
  const m = of('ski', { edge: 1 })
  assert.ok(m[ACROSS_X] * m[LOP] < 0)
})
test('a track has no gaps, grows with the skis, and stops where they leave the snow', () => {
  const pieces = [],
    put = (from, to, born, life, run, long, slot) => {
      if (slot < 0) slot = pieces.length
      pieces[slot] = { from: [...from], to: [...to], long }
      return slot
    },
    trail = newTrail(),
    go = (z, live) => leave(trail, mark('ski', 0, z, 0, 1, {}), 1, put, z / 10, 9, live)
  for (let z = 0; z < 10; z += 0.13) go(z, true)
  assert.ok(pieces.length >= 9 && pieces.length <= 11, `${pieces.length}`)
  pieces.forEach((p, i) => i && assert.equal(p.from[Z], pieces[i - 1].to[Z]))
  assert.ok(pieces.at(-1).to[Z] > 9.7, 'right up to the skis')
  assert.ok(pieces[0].from[OUTER] === pieces[0].from[INNER], 'it begins at a point')
  const n = pieces.length
  lift(trail)
  go(14)
  assert.equal(pieces.length, n)
  go(40)
  assert.equal(pieces.length, n, 'nobody leaves a track over a gap')
})
