// The chunks of the real places: that they unpack, that they fit together, and that they hold what the map says.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { EDGE, nearest, pieces, SIDE, SIZE, unpack, unpackFar, unpackFine } from '../public/unpack.js'
import { fine, kept } from '../tools/fine.js'
import { about as small } from '../tools/resorts.js'
import { HIGH, REAL } from './tested.js'
const WIDE = SIDE + 2 * EDGE,
  // A station of each place, or a village or a summit where there is no railway, and how high it is. A resort with a small file says it there.
  KNOWN = { wengen: ['Kleine Scheidegg', 2061], stanton: ['St. Anton', 1301], whistler: ['Whistler Village', 675], valleys: ['Val Thorens', 2317], mayrhofen: ['Mayrhofen', 630], davos: ['Davos Platz', 1540], donard: ['Slieve Donard', 850], everest: ['Mount Everest', 8849], k2: ['K2', 8611] }
for (const place of REAL) {
  const folder = new URL(`../public/${place.data}`, import.meta.url),
    area = JSON.parse(readFileSync(new URL('area.json', folder))),
    names = new Set(readdirSync(folder)),
    load = (c, r) => unpack(readFileSync(new URL(`${c}_${r}.bin`, folder)), c, r, area),
    { first, columns, rows, deep, west, north } = area,
    all = pieces(area),
    // A dozen of them from all over the map.
    some = Array.from({ length: 12 }, (_, i) => all[Math.floor(((i + 0.5) / 12) * all.length)])
  const named = (what) => `${place.name}: ${what}`
  test(named('every station stands on the ground, and the houses do too'), async () => {
    // On a pointed summit the map and the survey may be some metres apart, so a small file can say `within` how many. Where nothing on the map has a height that is
    // known, it says where on the ground it is.
    const { name: known, height: high, within = 4, x: kx, z: kz } = small(place.id)?.known || { name: KNOWN[place.id][0], height: KNOWN[place.id][1] },
      y = kx === undefined ? [...area.rail.stations, ...area.places].find((s) => s.name === known).y : (await load(Math.floor((kx - west) / SIZE), Math.floor((kz - north) / SIZE))).height(kx, kz)
    assert.ok(within <= 15 && Math.abs(y + area.base - high) < within, `${known} is at ${y + area.base}`)
    for (const { name, x, y, z } of area.rail.stations) {
      const chunk = await load(Math.floor((x - west) / SIZE), Math.floor((z - north) / SIZE))
      assert.equal(chunk.H.length, WIDE * WIDE)
      assert.equal(chunk.cover.length, SIDE * SIDE)
      assert.ok(Math.abs(chunk.height(x, z) - y) < 4, `${name} is ${y - chunk.height(x, z)} m above the ground`)
      for (const h of chunk.houses) assert.ok(Math.abs(chunk.height(h.x, h.z) - h.y) < 1)
    }
  })
  test(named('neighbours have the same ground where they meet'), async () => {
    const near = (a, b, where) => assert.ok(Math.abs(a - b) <= 1 / 32, `${where}: a step of ${a - b} m`)
    for (const [c, r] of some) {
      const a = await load(c, r)
      const [east, south] = [
        [c + 1, r],
        [c, r + 1],
      ].map(([p, q]) => (names.has(`${p}_${q}.bin`) ? load(p, q) : null))
      for (let i = 0; i < WIDE; i++)
        for (let k = 0; k < 2 * EDGE; k++) {
          if (east) near(a.H[i * WIDE + SIDE + k], (await east).H[i * WIDE + k], `${c}_${r}`)
          if (south) near(a.H[(SIDE + k) * WIDE + i], (await south).H[k * WIDE + i], `${c}_${r}`)
        }
    }
  })
  test(named('the map has every piece that it says it has, and no other'), () => {
    assert.deepEqual([...names].filter((n) => n.includes('_')).sort(), all.map(([c, r]) => `${c}_${r}.bin`).sort())
    assert.deepEqual([west, north], [place.west, place.north])
    for (let c = first - 3; c < columns + 3; c++)
      for (let r = -3; r < rows + 3; r++) {
        const [a, b] = nearest(area, c, r)
        assert.ok(names.has(`${a}_${b}.bin`), `${a}_${b} is not a piece`)
        if (names.has(`${c}_${r}.bin`)) assert.deepEqual([a, b], [c, r])
      }
  })
  if (first < 0) {
    test(named('the west side joins the older ground without a step, all the way down'), async () => {
      for (let r = 0; r < deep; r++) {
        const [a, b] = await Promise.all([load(-1, r), load(0, r)])
        assert.equal(a.x + SIZE, b.x)
        for (let i = 0; i < WIDE; i++)
          for (let k = 0; k < 2 * EDGE; k++) {
            const d = Math.abs(a.H[i * WIDE + SIDE + k] - b.H[i * WIDE + k])
            assert.ok(d <= 1 / 32, `a step of ${d} m in row ${r}`)
          }
      }
    })
    test(named('runs go on across the old west edge'), () => {
      const across = area.runs.filter((r) => r.points.some((p) => p[0] < west) && r.points.some((p) => p[0] > west))
      assert.ok(across.length >= 3)
      // One that ends right at the old edge does so because it meets another run there.
      for (const run of area.runs)
        for (const [x, z] of [run.points[0], run.points.at(-1)])
          if (Math.abs(x - west) < 8) {
            const meets = area.runs.some((o) => o !== run && o.points.some((p) => Math.hypot(p[0] - x, p[1] - z) < 5))
            assert.ok(meets, `${run.number} ${run.name} is cut off at ${x}, ${z}`)
          }
    })
  }
  test(named('trees stand in their own chunk and never on a run'), async () => {
    let many = 0
    for (const [c, r] of some) {
      const { trees, cover, x, z } = await load(c, r)
      many += trees.length / 5
      for (let i = 0; i < trees.length; i += 5) {
        const u = trees[i] - x,
          v = trees[i + 2] - z
        assert.ok(u >= 0 && u <= SIZE && v >= 0 && v <= SIZE)
        const at = Math.min(Math.round(v / 2), SIDE - 1) * SIDE + Math.min(Math.round(u / 2), SIDE - 1)
        assert.notEqual(cover[at], 1)
        assert.ok(trees[i + 3] > 3 && trees[i + 3] <= 40)
      }
    }
    if (HIGH.includes(place.id)) assert.equal(many, 0, 'nothing grows up there')
    else if (small(place.id)?.treeless) assert.ok(many < 200)
    else assert.ok(many > 0)
  })
  test(named('the far map agrees with the chunks'), async () => {
    const { near, rim } = await unpackFar(readFileSync(new URL('far.bin', folder)))
    assert.deepEqual([near.w, near.h, near.cell, rim.cell], [(columns - first) * 32, rows * 32, 16, 64])
    assert.ok(rim.w * 64 > near.w * 16 + 9000 && rim.h * 64 > near.h * 16 + 9000)
    for (const [c, r] of some) {
      const chunk = await load(c, r),
        off = []
      for (let i = 2; i < 30; i++) {
        const x = chunk.x + i * 16,
          z = chunk.z + 256
        off.push(Math.abs(near.H[((z - near.z) / 16) * near.w + (x - near.x) / 16] - chunk.height(x, z)))
      }
      off.sort((a, b) => a - b)
      assert.ok(off[20] < 4, `${c}_${r}: ${off[20]} m`)
    }
  })
  test(named('every run is whole, and the files are small'), () => {
    for (const { number, name, colour, points } of area.runs) {
      assert.ok(points.length > 1 && ['blue', 'red', 'black'].includes(colour))
      for (let i = 1; i < points.length; i++)
        assert.ok(
          Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) < 12,
          `${number} ${name} has a gap`,
        )
    }
    for (const name of names)
      assert.ok(readFileSync(new URL(name, folder)).length < (name.includes('_') ? 100_000 : 2_000_000), name)
  })
}
// The finer map of a famous mountain has to be made again when the ground has changed.
for (const place of REAL.filter((a) => a.fine))
  test(`the finer map of ${place.name} fits the ground`, async () => {
    const data = readFileSync(new URL(`../public/${place.data}fine.bin`, import.meta.url)),
      area = JSON.parse(readFileSync(new URL(`../public/${place.data}area.json`, import.meta.url))),
      { w, h, x, z, cell, H, T } = await unpackFine(data)
    assert.deepEqual([x, z, w * cell, cell], place.fine)
    assert.equal(w, h)
    assert.equal(T.length, 2 * H.length)
    assert.ok(data.equals(await fine(place.id, undefined, await kept(data, area.base))), `run node tools/fine.js ${place.id}`)
    // A volcano under snow has very little rock, but some of it always shows.
    const share = (least) => H.reduce((n, _, i) => n + (T[2 * i + 1] % 16 >= least), 0) / H.length
    assert.ok(share(1) > 0.005 && share(8) < 0.8, `${(100 * share(1)).toFixed(1)}% of it has some rock, and ${(100 * share(8)).toFixed(0)}% is rock`)
  })
