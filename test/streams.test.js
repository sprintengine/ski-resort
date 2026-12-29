// The rivers and the streams of the real places.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { byPiece, mark, readStreams, shows, WET } from '../public/streams.js'
import { HIGH, REAL, small } from './tested.js'

test('a river is marked where it flows, and not where something crosses it', () => {
  const parts = byPiece([{ w: 4, points: [[-20, 50], [120, 50]] }], 100, 0, 0) // prettier-ignore
  assert.deepEqual([...parts.keys()].sort(), ['-1_0', '0_0', '1_0'])
  const lane = new Float32Array(2500)
  mark(lane, (v) => v, new Float32Array(2500), 50, 2, 0, 0, parts.get('0_0'), (id, x) => x < 60)
  const at = (x, z) => lane[(z / 2) * 50 + x / 2]
  assert.equal(at(20, 50), WET)
  assert.equal(at(20, 58), 0)
  assert.equal(at(80, 50), 0)
})
test('a stream is open in the valley and under the snow high up, but a river always shows', () => {
  const open = (y, w) => {
    let sum = 0
    for (let i = 0; i < 400; i++) sum += shows(i * 7, y, i * 3, w)
    return sum / 400
  }
  assert.ok(open(-300, 1) > 0.95 && open(300, 1) < 0.9 && open(1000, 1) < 0.1, `${[-300, 300, 1000].map((y) => open(y, 1))}`)
  assert.equal(open(1000, 5), 1)
})
for (const place of REAL) {
  const folder = new URL(`../public/${place.data}`, import.meta.url)
  const streams = await readStreams(fs.readFileSync(new URL('water.bin', folder)))
  if (!streams.length) continue // the map of that place does not have them
  test(`${place.name}: every stream is whole and on the map`, async () => {
    const about = JSON.parse(fs.readFileSync(new URL('area.json', folder))),
      [x0, z0] = [about.west + about.first * 512, about.north],
      [x1, z1] = [about.west + about.columns * 512, about.north + about.rows * 512]
    assert.ok(streams.length > (small(place.id) || HIGH.includes(place.id) ? 0 : 100))
    for (const { w, points } of streams) {
      assert.ok(w >= 0.8 && w < 20)
      points.forEach(([x, z], i) => {
        assert.ok(x >= x0 && x <= x1 && z >= z0 && z <= z1)
        if (i) assert.ok(Math.hypot(x - points[i - 1][0], z - points[i - 1][1]) < 14)
      })
    }
  })
}
