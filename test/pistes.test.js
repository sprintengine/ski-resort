// Skis every run of the real places from the top to the bottom, with the lifts, the stations and the houses in place, and looks at
// how steep the runs are.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS, choose } from '../public/areas.js'
const REAL = AREAS.filter((a) => a.data)
choose(REAL[0].id) // the size of the ground is settled when the modules load, and it is the same for all of them
const { coarse } = await import('../public/maps.js'),
  { plan, stand } = await import('../public/rides.js'),
  { level } = await import('../public/ropeway.js'),
  { readVillage, solids } = await import('../public/houses.js'),
  { newSkier, step } = await import('../public/ski.js'),
  { nearest, SIZE, unpack, unpackFar } = await import('../public/unpack.js'),
  { obstacles } = await import('../public/world.js')
const STEEP = 45 // degrees. Off the runs, ground that is a little steeper than this makes people fall.

for (const place of REAL) {
  const file = (name) => readFileSync(new URL(`../public/${place.data}${name}`, import.meta.url)),
    about = JSON.parse(file('area.json')),
    maps = await unpackFar(file('far.bin')),
    planned = plan({ ...about, stops: place.stops }, coarse([maps.near, maps.rim])),
    { west, north } = about,
    pieces = new Map()
  // The ground as the worker makes it. Only what lies round the runs is loaded.
  for (const { points } of about.runs)
    for (const [x, z] of points)
      for (const [a, b] of [-40, 40].flatMap((a) => [-40, 40].map((b) => [a, b]))) {
        const [c, r] = nearest(about, Math.floor((x + a - west) / SIZE), Math.floor((z + b - north) / SIZE)),
          key = c * 1000 + r
        if (pieces.has(key)) continue
        const { H, x: x0, z: z0 } = await unpack(file(`${c}_${r}.bin`), c, r, about),
          pads = planned.pads.filter((p) => p.x > x0 - 60 && p.z > z0 - 60 && p.x < x0 + SIZE + 60 && p.z < z0 + SIZE + 60)
        for (let i = 0; pads.length && i < H.length; i++)
          H[i] = level(pads, x0 + ((i % 264) - 4) * 2, z0 + (Math.floor(i / 264) - 4) * 2, H[i])
        pieces.set(key, H)
      }
  const height = (x, z) => {
    const [c, r] = nearest(about, Math.floor((x - west) / SIZE), Math.floor((z - north) / SIZE)),
      H = pieces.get(c * 1000 + r)
    if (!H) return 0
    const u = (x - west - c * SIZE) / 2 + 4,
      v = (z - north - r * SIZE) / 2 + 4,
      i = (v | 0) * 264 + (u | 0),
      [s, t] = [u % 1, v % 1]
    return (H[i] * (1 - s) + H[i + 1] * s) * (1 - t) + (H[i + 264] * (1 - s) + H[i + 265] * s) * t
  }
  const slope = (x, z, e) => [height(x - e, z) - height(x + e, z), height(x, z - e) - height(x, z + e)].map((d) => d / 2 / e)
  const world = {
    ...obstacles(),
    runs: [],
    height,
    drawn: height,
    piste: () => 1,
    normal(x, z) {
      const [u, v] = slope(x, z, 2),
        l = 1 / Math.hypot(u, 1, v)
      return [u * l, l, v * l]
    },
  }
  stand(planned, world)
  world.build((await readVillage(file('village.bin'))).houses.flatMap(solids))

  // Where a station stands the snow is level, and the edge of that is a bank, which does not count.
  const bank = (x, z) => planned.pads.some((p) => Math.hypot(p.x - x, p.z - z) < 32)
  test(`no run in ${place.name} is steeper than ${STEEP} degrees over 8 m`, () => {
    const bad = []
    for (const { number, name, points } of about.runs)
      for (const [x, z] of points) {
        if (bank(x, z)) continue
        const steep = Math.atan(Math.hypot(...slope(x, z, 4))) * 57.3
        if (steep > STEEP) bad.push(`${number} ${name} at ${x}, ${z}: ${steep.toFixed(1)}`)
      }
    assert.deepEqual(bad, [])
  })
  // Whoever skis here only looks at the run, so a short piece that ends behind a station is too much for them.
  test(`every run in ${place.name} can be skied from top to bottom`, () => {
    const bad = []
    for (const { number, name, points: q } of about.runs) {
      if (q.length < 25) continue
      const me = newSkier(q[0][0], q[0][1], world),
        crashes = []
      me.yaw = Math.atan2(q[1][0] - q[0][0], q[1][1] - q[0][1])
      let k = 1
      for (let t = 0; k < q.length - 1 && t < 60 + q.length * 3; t += 1 / 30) {
        const v = Math.hypot(me.v.x, me.v.z)
        while (k < q.length - 1 && Math.hypot(q[k][0] - me.p.x, q[k][1] - me.p.z) < 6 + v * 0.6) k++
        const want = Math.atan2(q[k][0] - me.p.x, q[k][1] - me.p.z),
          off = Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)),
          how = { turn: Math.max(-1, Math.min(1, off * 2.5)), forward: v < 8, back: v > 11, tuck: false, quick: 0 }
        for (let j = 0; j < 4; j++)
          step(me, how, world, 1 / 120, (what, _, why) => {
            if (what === 'crash') crashes.push(`${why || 'snow'} at ${me.p.x.toFixed(0)}, ${me.p.z.toFixed(0)}`)
          })
        if (crashes.length > 2) break
      }
      if (k < q.length - 6 || crashes.length)
        bad.push(
          `${number} ${name}: point ${k} of ${q.length}, at ${me.p.x.toFixed(0)}, ${me.p.z.toFixed(0)}; ${crashes.join('; ')}`,
        )
    }
    assert.deepEqual(bad, [])
  })
}
