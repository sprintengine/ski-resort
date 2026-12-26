// Finds where somebody who only slides down the hill beside a run comes to a deadly wall. There are few such places, and the resort puts
// a rope along the edge of the run there, and signs where the wall is further off. It reads the chunks, area.json, ways.json,
// far.bin, roads.bin and village.bin in public/wengen, and writes cliffs.json there, so it runs after the tools that make those:
//   node tools/cliffs.js [folder]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { apart, atlas, dots, readVillage } from '../public/houses.js'
import { readRoads } from '../public/roads.js'
import { DEADLY, pitch, ROCK } from '../public/ski.js'
import { COVER, nearest, NORTH, SIZE, unpack, unpackFar, WEST } from '../public/unpack.js'
import { level } from '../public/ropeway.js'
import { rooms } from './rooms.js'
import { paving } from './streets.js'

const EVERY = 6, // metres between two places along an edge
  STEP = 3, // metres that somebody slides between two looks
  ROPED = 60, // a wall within so many metres has a rope in front of it
  SIGNED = 200, // and within so many a sign
  JOIN = 24, // two ropes with a shorter gap than this between them are one
  MORE = 9, // how much longer a rope is at each end, in metres
  OUTSIDE = 2, // and how far beyond the edge of the run it hangs
  APART = 60, // metres between two signs
  AWAY = SIGNED + 140 // how far from a run anybody is followed

export async function cliffs(dir) {
  const read = (name) => fs.readFileSync(path.join(dir, name)),
    about = { ...JSON.parse(read('area.json')), ways: JSON.parse(read('ways.json')) },
    paved = paving((await readRoads(read('roads.bin'))).roads),
    chunks = new Map()
  // Only the ground near the runs matters.
  const wanted = new Set()
  for (const { points } of about.runs)
    for (const [x, z] of points)
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          wanted.add(nearest(Math.floor((x + u * AWAY - WEST) / SIZE), Math.floor((z + v * AWAY - NORTH) / SIZE)).join('_'))
  for (const key of wanted) {
    const [c, r] = key.split('_').map(Number),
      { height, cover } = await unpack(read(`${key}.bin`), c, r)
    chunks.set(key, { height, cover, c, r })
  }
  let last = null // most questions are about the piece that the one before was about
  const chunk = (x, z) => {
      const c = Math.floor((x - WEST) / SIZE),
        r = Math.floor((z - NORTH) / SIZE)
      if (last?.c !== c || last.r !== r) last = chunks.get(nearest(c, r).join('_'))
      return last
    },
    { list, pads } = rooms(about, await unpackFar(read('far.bin'))),
    flat = atlas(pads, 64, (p) => p.w + p.d + 32),
    height = (x, z) => level(flat.at(x, z), x, z, paved.level(x, z, chunk(x, z).height(x, z))),
    cover = (x, z) => {
      const { c, r, cover } = chunk(x, z),
        n = Math.sqrt(cover.length),
        at = (v) => Math.max(0, Math.min(n - 1, Math.round((v / SIZE) * n)))
      return cover[at(z - NORTH - r * SIZE) * n + at(x - WEST - c * SIZE)]
    },
    near = atlas(dots(about.runs, 2), 32, (p) => p.w + 8),
    // How far a place is outside the nearest run, or less than nothing on it.
    beside = (x, z) => near.at(x, z).reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z) - p.w), 99),
    built = atlas(
      list.filter((b) => b.under === undefined || !chunk(b.x, b.z) || b.under < height(b.x, b.z) + 4),
      32,
      (b) => Math.hypot(b.w, b.d) / 2 + 6,
    ),
    { signs, houses } = await readVillage(read('village.bin')),
    stands = atlas(houses, 32, (b) => Math.hypot(b.w, b.d) / 2 + 4),
    // Nobody ropes off a road, a queue, a door or another run.
    free = (x, z) =>
      beside(x, z) > 0.8 &&
      ![COVER.road, COVER.rail].includes(cover(x, z)) &&
      !paved.busy(x, z, 1) &&
      !built.at(x, z).some((b) => apart(b, x, z) < 2) &&
      !stands.at(x, z).some((b) => apart(b, x, z) < 2) &&
      !signs.some((s) => Math.hypot(s.x - x, s.z - z) < 6)
  // How many metres it is to the lip of a wall that kills, for somebody who leaves the run along `ox` and `oz` and lets the skis run.
  function falls(x, z, ox, oz) {
    let below = 0,
      firm = 0,
      lip = null,
      last = height(x, z)
    for (let d = 0; d < SIGNED + 120; d += STEP) {
      const u = (height(x - 6, z) - height(x + 6, z)) / 12,
        v = (height(x, z - 6) - height(x, z + 6)) / 12
      ox = ox * 0.8 + u * 0.5
      oz = oz * 0.8 + v * 0.5
      const l = Math.hypot(ox, oz) || 1
      ox /= l
      oz /= l
      x += ox * STEP
      z += oz * STEP
      const y = height(x, z)
      if (pitch(height, x, z) > ROCK) {
        lip ??= { d, x: x - ox * 12, z: z - oz * 12, yaw: Math.atan2(ox, oz) }
        below = Math.max(0, below + last - y)
        firm = 0
      } else if ((firm += STEP) > 8) {
        below = 0
        lip = null
        if (d > SIGNED) return null
      }
      if (below > DEADLY) return lip
      if (beside(x, z) < 0) return null // another run catches them
      last = y
    }
    return null
  }

  const ropes = [],
    warn = [] // places for a sign, and how badly it is needed
  for (const { points: q } of about.runs)
    for (const side of [-1, 1]) {
      const edge = []
      let far = EVERY
      for (let i = 1; i < q.length; i++) {
        const [a, b] = [q[i - 1], q[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (!l) continue
        far += l
        if (far < EVERY) continue
        far = 0
        const [fx, fz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          [nx, nz] = [-fz * side, fx * side],
          out = b[2] + OUTSIDE,
          from = [b[0] + nx * (b[2] + 1), b[1] + nz * (b[2] + 1)],
          // Some leave straight across the edge, and some at a slant.
          lips = [0, 0.7]
            .map((t) => falls(...from, nx * Math.cos(t) + fx * Math.sin(t), nz * Math.cos(t) + fz * Math.sin(t)))
            .filter(Boolean),
          lip = lips.sort((a, b) => a.d - b.d)[0]
        edge.push({ x: b[0] + nx * out, z: b[1] + nz * out, lip, yaw: Math.atan2(nx, nz) })
      }
      const gap = Math.round(JOIN / EVERY),
        more = Math.ceil(MORE / EVERY),
        bad = edge.map((e) => !!e.lip && e.lip.d <= ROPED)
      for (let i = 0; i < edge.length; i++) {
        if (!bad[i]) continue
        for (let k = i + gap; k > i; k--) if (bad[k]) for (let j = i; j < k; j++) bad[j] = true
      }
      const roped = bad.map((_, i) => bad.slice(Math.max(0, i - more), i + more + 1).some(Boolean))
      let line = []
      const done = () => {
        // The cliff is always to the same side of a rope, for somebody who goes along it: x and z there are -dz and dx.
        if (line.length > 2) ropes.push(side > 0 ? line : line.reverse())
        line = []
      }
      edge.forEach((e, i) => {
        // Round a bend, the straight piece from the last pole to this one must not cut across the run either.
        const from = line.at(-1),
          cuts = from && [0.25, 0.5, 0.75].some((t) => beside(from.x + (e.x - from.x) * t, from.z + (e.z - from.z) * t) < 0.3)
        if (cuts) done()
        if (roped[i] && free(e.x, e.z)) line.push(e)
        else done()
        if (e.lip) warn.push({ x: e.x, z: e.z, yaw: e.yaw, first: e.lip.d <= ROPED ? 0 : 1 })
        // Where the wall is far from the run, a sign stands at the lip as well.
        if (e.lip && e.lip.d > ROPED) warn.push({ x: e.lip.x, z: e.lip.z, yaw: e.lip.yaw, first: 2 })
      })
      done()
    }
  // Two runs that share a piece of the mountain would each have their own rope there.
  const kept = []
  for (const line of ropes.sort((a, b) => b.length - a.length)) {
    const alone = line.filter((p) => !kept.some((k) => k.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 5)))
    if (alone.length === line.length) kept.push(line)
  }
  const boards = []
  for (const s of warn.sort((a, b) => a.first - b.first))
    if (free(s.x, s.z) && pitch(height, s.x, s.z) < 1 && !boards.some((b) => Math.hypot(b.x - s.x, b.z - s.z) < APART))
      boards.push(s)
  const short = (v) => Math.round(v * 10) / 10
  return {
    v: 1,
    ropes: kept.map((line) => line.flatMap(({ x, z }) => [short(x), short(z)])),
    signs: boards.map(({ x, z, yaw }) => [short(x), short(z), Math.round(yaw * 100) / 100]),
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] || fileURLToPath(new URL('../public/wengen', import.meta.url)),
    made = await cliffs(dir),
    text = JSON.stringify(made)
  fs.writeFileSync(path.join(dir, 'cliffs.json'), text)
  const long = made.ropes.reduce((s, r) => {
    for (let i = 2; i < r.length; i += 2) s += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1])
    return s
  }, 0)
  console.log(`${made.ropes.length} ropes, ${Math.round(long)} m of them, ${made.signs.length} signs, ${text.length} bytes`)
}
