// What people leave in the snow, as numbers.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { KINDS } from '../public/loadout.js'
import { joints } from '../public/riders.js'
import { leave, lift, mark, newPushes, newTrail, pushes, skating, strides } from '../public/tracks.js'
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
// Somebody who goes along z at `speed` and pushes as `more` says, and the pieces that are drawn.
function pushing(kind, more, speed = 8, seconds = 4) {
  const lines = [],
    put = (from, to, born, life, run, long, slot) => {
      if (slot < 0) slot = lines.length
      lines[slot] = { from: [...from], to: [...to] }
      return slot
    },
    steps = newPushes(),
    skated = new Set()
  for (let t = 0; t < seconds; t += 1 / 120)
    skated.add(pushes(steps, kind, { x: 0, z: t * speed, way: [0, speed], stride: t / 0.62, pole: 1, ...more }, 0.5, put, t, 90))
  return { lines, skated }
}
test('skating leaves a line for each push, which leads outwards, now left and now right', () => {
  const { lines, skated } = pushing('ski', { kick: 1 })
  assert.deepEqual([...skated], [true], 'and not the two straight lines')
  const starts = lines.filter((p, i) => !lines.some((q, j) => j < i && q.to[X] === p.from[X] && q.to[Z] === p.from[Z])),
    sides = starts.slice(2).map((p) => Math.sign(p.from[X]))
  assert.ok(starts.length > 9 && starts.length < 16, `${starts.length}`)
  sides.forEach((s, i) => i && assert.equal(s, -sides[i - 1]))
  for (const { from, to } of lines) {
    assert.equal(Math.sign(from[X]), Math.sign(to[X]))
    assert.ok(Math.abs(to[X]) > Math.abs(from[X]) && to[Z] > from[Z], 'outwards')
  }
  assert.ok(Math.max(...lines.map((p) => Math.abs(p.to[X]))) > 0.45)
})
test('whoever only glides, or pushes with their poles alone, leaves no skating lines', () => {
  for (const more of [{ pole: 0, kick: 1 }, { kick: 0 }, { kick: 1, slide: 1 }]) {
    const { lines, skated } = pushing('ski', more)
    assert.ok(!lines.length && !skated.has(true))
  }
})
test('a board has footprints on one side of it and a sledge has them behind it on both', () => {
  const board = pushing('board', {}).lines
  assert.ok(board.length >= 5 && board.length <= 7 && board.every((p) => p.from[X] < -0.2), `${board.length}`)
  assert.ok(pushing('board', { goofy: true }).lines.every((p) => p.from[X] > 0.2))
  assert.equal(pushing('board', { pole: 0 }).lines.length, 0)
  const sledge = pushing('sledge', { sprint: 1 }).lines
  sledge.forEach((p, i) => i && assert.equal(Math.sign(p.from[X]), -Math.sign(sledge[i - 1].from[X])))
  assert.ok(sledge.length > 10)
  assert.equal(pushing('sledge', {}).lines.length, 0, 'who sits on it leaves none')
})
test('the skis of somebody who skates are where their lines are', () => {
  for (const climb of [0, 0.5, 1])
    for (let stride = 0; stride < 1; stride += 0.05)
      [-1, 1].forEach((side, i) => {
        const { aside, ahead, down } = skating(stride, side, climb),
          at = joints({ pole: 1, kick: 1, stride, climb, fan: 0.4 }).skiAt[i]
        assert.ok(Math.abs(at.x - side * aside) < 0.01 && Math.abs(at.z - ahead) < 0.01)
        assert.ok(!down || at.y < 0.06, 'and on the snow')
      })
})
test('up a steep hill each ski is set down in front and stands still until it is lifted, and on the flat it glides', () => {
  const slides = (speed, rise) => {
    const { climb } = strides(speed, rise),
      seconds = 1.25 * 0.7
    return speed * seconds + skating(0.699, 1, climb).ahead - skating(0, 1, climb).ahead
  }
  assert.ok(Math.abs(slides(1, 0.36)) < 0.25, String(slides(1, 0.36)))
  assert.ok(slides(2.4, 0.18) > 1.2, 'half way up to that it still does')
  assert.ok(strides(1, 0.36).fan > strides(6, 0).fan * 2, 'and its tip points further outwards')
  assert.equal(strides(1, 0).kick, 0, 'on the flat they begin with their poles alone')
  assert.equal(strides(1, 0.2).kick, 1)
  assert.equal(strides(1, -0.2).climb, 0)
})
