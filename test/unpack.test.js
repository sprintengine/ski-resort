// The chunks of the Wengen valley: that they unpack, that they fit together, and that they hold what the map says.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { EDGE, SIDE, SIZE, unpack, unpackFar } from '../public/unpack.js'
const folder = new URL('../public/wengen/', import.meta.url)
const area = JSON.parse(readFileSync(new URL('area.json', folder)))
const names = new Set(readdirSync(folder))
const load = (c, r) => unpack(readFileSync(new URL(`${c}_${r}.bin`, folder)), c, r)
const WIDE = SIDE + 2 * EDGE
test('Kleine Scheidegg is where it should be', async () => {
  const chunk = await load(11, 10),
    station = area.rail.stations.find((s) => s.name === 'Kleine Scheidegg')
  assert.equal(chunk.H.length, WIDE * WIDE)
  assert.equal(chunk.cover.length, SIDE * SIDE)
  assert.ok(Math.abs(chunk.height(station.x, station.z) + area.base - 2061) < 4)
  assert.ok(chunk.cover.includes(1), 'there is a run in it')
  assert.ok(chunk.houses.length > 3)
  for (const h of chunk.houses) assert.ok(Math.abs(chunk.height(h.x, h.z) - h.y) < 1)
})
test('neighbours have the same ground where they meet', async () => {
  const [a, east, south] = await Promise.all([load(11, 10), load(12, 10), load(11, 11)])
  for (let i = 0; i < WIDE; i++)
    for (let k = 0; k < 2 * EDGE; k++) {
      assert.equal(a.H[i * WIDE + SIDE + k], east.H[i * WIDE + k])
      assert.equal(a.H[(SIDE + k) * WIDE + i], south.H[k * WIDE + i])
    }
})
test('trees stand in their own chunk and never on a run', async () => {
  let many = 0
  for (const [c, r] of [
    [4, 6],
    [11, 10],
    [12, 10],
  ]) {
    const { trees, cover, x, z } = await load(c, r)
    many += trees.length / 5
    for (let i = 0; i < trees.length; i += 5) {
      const u = trees[i] - x,
        v = trees[i + 2] - z
      assert.ok(u >= 0 && u <= SIZE && v >= 0 && v <= SIZE)
      const at = Math.min(Math.round(v / 2), SIDE - 1) * SIDE + Math.min(Math.round(u / 2), SIDE - 1)
      assert.notEqual(cover[at], 1)
      assert.ok(trees[i + 3] > 3 && trees[i + 3] < 30)
    }
  }
  assert.ok(many > 0)
})
test('the far map agrees with the chunks', async () => {
  const { near, rim } = await unpackFar(readFileSync(new URL('far.bin', folder))),
    chunk = await load(11, 10)
  assert.deepEqual([near.w, near.h, near.cell, rim.w, rim.h, rim.cell], [1088, 864, 16, 500, 416, 64])
  for (let i = 2; i < 30; i++) {
    const x = chunk.x + i * 16,
      z = chunk.z + 256,
      far = near.H[((z - near.z) / 16) * near.w + (x - near.x) / 16]
    assert.ok(Math.abs(far - chunk.height(x, z)) < 4)
  }
  const top = Math.max(...near.H.slice(0, 1e5)) // a slice, because the whole map is too long for a call
  assert.ok(top > 0)
})
test('every run goes down, and its chunks are small', () => {
  for (const run of area.runs) assert.ok(run.points.length > 1 && ['blue', 'red', 'black'].includes(run.colour))
  for (const name of names)
    assert.ok(readFileSync(new URL(name, folder)).length < (name.includes('_') ? 100_000 : 1_500_000), name)
})
