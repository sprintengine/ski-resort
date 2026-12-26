// The ropes and the signs in front of the cliffs, and the word that somebody gets before one.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { crossed, hang } from '../public/ropes.js'
import { cliffAhead } from '../public/ski.js'
import { cliffs } from '../tools/cliffs.js'

const dir = fileURLToPath(new URL('../public/wengen', import.meta.url)),
  about = JSON.parse(readFileSync(`${dir}/area.json`)),
  text = readFileSync(`${dir}/cliffs.json`, 'utf8'),
  { ropes, signs } = JSON.parse(text)
const { hypot } = Math

test('the ropes and the signs are where the mountain needs them now', async () => {
  assert.equal(JSON.stringify(await cliffs('wengen')), text, 'run node tools/cliffs.js wengen again')
})
test('there are few ropes, and none across a run', () => {
  let long = 0
  const on = (x, z) =>
    about.runs.some(({ points: q }) =>
      q.some((b, i) => {
        if (!i || hypot(b[0] - x, b[1] - z) > 200) return false
        const a = q[i - 1],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
        return hypot(a[0] + dx * t - x, a[1] + dz * t - z) < Math.min(a[2], b[2]) - 0.5
      }),
    )
  for (const l of ropes)
    for (let i = 2; i < l.length; i += 2) {
      const step = hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1])
      long += step
      assert.ok(step < 30, `${step} m from pole to pole`)
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const x = l[i - 2] + (l[i] - l[i - 2]) * t,
          z = l[i - 1] + (l[i + 1] - l[i - 1]) * t
        assert.ok(!on(x, z), `a rope on a run at ${x}, ${z}`)
      }
    }
  assert.ok(long > 500 && long < 1100, `${long} m of rope`)
  for (const [x, z] of signs) assert.ok(!on(x, z), `a sign on a run at ${x}, ${z}`)
})

// A rope along z = 0 from x = 0 to 14. The cliff is where z is more than nothing.
const line = [[0, 0, 7, 0, 14, 0]]
test('a rope holds the slow, lets the fast through, and is open from the other side', () => {
  assert.equal(crossed(line, 5, -1, { x: 5, z: -0.1 }, 2), null)
  assert.equal(crossed(line, 5, 1, { x: 5, z: -1 }, 2), null, 'back to the run')
  assert.equal(crossed(line, 20, -1, { x: 20, z: 1 }, 2), null, 'past its end')
  assert.equal(crossed(line, 5, -1, { x: 5, z: 1 }, 2).held, true)
  assert.equal(crossed(line, 9, -1, { x: 9, z: 1 }, 8).held, false)

  // Whoever leans on it and slides along it is held, however fast that goes, or the hill would pull them through.
  assert.equal(crossed(line, 5, -0.05, { x: 5.2, z: 0.02 }, 6).held, true)
  assert.equal(crossed(line, 5, -0.05, { x: 5.1, z: 0.05 }, 6).held, false)
  // The poles may stand far apart, and the rope between them holds up to the next one.
  assert.equal(crossed([[0, 0, 28, 0]], 27, -1, { x: 27, z: 1 }, 2)?.held, true)

  let words = 0
  const rope = hang(new THREE.Scene(), { ropes: line }, () => words++),
    go = (speed, over = 0) => {
      const me = { p: new THREE.Vector3(5, 0, 0.1), v: new THREE.Vector3(0, 0, speed) }
      rope.cross(me, 5, -0.1, over)
      return me
    }
  const slow = go(2)
  assert.ok(slow.p.z < 0 && slow.v.z === 0 && words === 0)
  const fast = go(10)
  assert.ok(fast.p.z > 0 && Math.abs(fast.v.z - 8.5) < 1e-9 && words === 1)
  assert.ok(go(10, 2).v.z === 10 && words === 1, 'whoever jumps over it touches nothing')
})
test('a place without cliffs has no ropes', () => {
  const scene = new THREE.Scene(),
    none = hang(scene, {})
  none.draw({ x: 0, z: 0 })
  none.swing(0.1)
  none.cross({}, 0, 0, 0)
  assert.equal(scene.children.length, 0)
})

test('a deadly wall ahead is known before its edge, and a small one is not spoken of', () => {
  const wall = (high) => ({
      height: (x, z) => -0.2 * z - Math.max(0, Math.min(high, (z - 40) * 3)),
      piste: () => 0,
    }),
    ahead = (high, z, vz) => cliffAhead(wall(high), { x: 0, z }, { x: 0, z: vz })
  assert.equal(ahead(40, 0, 12), true)
  assert.equal(ahead(8, 0, 12), false)
  assert.equal(ahead(40, 0, -12), false)
  assert.equal(ahead(40, -200, 12), false)
  assert.equal(ahead(40, 0, 0), false)
})
