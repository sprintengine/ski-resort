// Breaks the ice of an icefall: crevasses across the way that it flows, and seracs, the towers that stand where it has been torn apart. It writes them into
// area.json, as `crevasses`, which public/crevasse.js knows, and `seracs`, which public/seracs.js draws. Run it with
//   node tools/icefall.js everest
// after the area has been made, and after tools/ridge.js. Whatever it wrote before is replaced, so it can be run again.
// The survey sees where the ice is broken, but no single tower, and all of them fall and move within weeks. So each one here is made up. The way through is
// kept free, as wide as a piste.
import fs from 'node:fs'
import path from 'node:path'
import { distance } from '../public/crevasse.js'
import { LANDMARKS } from '../public/landmarks.js'
import { chunks, openArea } from './open.js'

const { ceil, cos, floor, hypot, max, min, PI, round, sin } = Math
// `way` is the way down through it. The ice is broken `wide` metres to each side, from one part of the way to another, from 0 at its top to 1.
const FALLS = { everest: { way: 'Khumbu Icefall', wide: 300, from: 0.06, to: 0.9 } }
const FREE = 11, // metres from the middle of the way to whatever is nearest
  CRACKS = 40, // metres along the side of a square with one crevasse at the most
  TOWERS = 21 // and the same for seracs
const tidy = (v) => +v.toFixed(1)
const chance = (a, b, c = 0) => {
  const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return v - floor(v)
}
const id = process.argv[2],
  set = FALLS[id]
if (!set) throw new Error(`No icefall is known for ${id}`)
const opened = await openArea(id),
  { about, dir } = opened,
  way = about.downs.find((d) => d.name === set.way).points,
  course = way.flatMap(([x, z]) => [x, z]),
  others = about.downs.filter((d) => d.name !== set.way).map((d) => d.points.flatMap(([x, z]) => [x, z])),
  xs = way.map((p) => p[0]),
  zs = way.map((p) => p[1]),
  box = [min(...xs) - set.wide, max(...xs) + set.wide, min(...zs) - set.wide, max(...zs) + set.wide],
  wanted = new Set()
for (let c = floor((box[0] - 60 - about.west) / 512); c <= floor((box[1] + 60 - about.west) / 512); c++) for (let r = floor((box[2] - 60 - about.north) / 512); r <= floor((box[3] + 60 - about.north) / 512); r++) wanted.add(`${c}_${r}`)
const at = await chunks(opened, ({ height }) => height, wanted),
  height = (x, z) => at(x, z)(x, z),
  // Which way the ice flows, from the slope over 80 m, and how steep it is.
  flow = (x, z) => {
    const u = (height(x - 40, z) - height(x + 40, z)) / 80,
      v = (height(x, z - 40) - height(x, z + 40)) / 80,
      l = hypot(u, v) || 1
    return { x: u / l, z: v / l, slope: l }
  },
  // How far a place is from the way, and which part of the way is the nearest.
  beside = (x, z) => {
    let best = [Infinity, 0]
    way.forEach((p, i) => {
      const d = hypot(p[0] - x, p[1] - z)
      if (d < best[0]) best = [d, i / (way.length - 1)]
    })
    return best
  },
  within = (x, z) => {
    const [off, t] = beside(x, z)
    return off < set.wide * (0.75 + 0.25 * sin(t * 23)) && t > set.from && t < set.to ? off : null
  },
  marks = [...LANDMARKS[id], ...opened.place.starts],
  open = (x, z, r) =>
    distance(course, x, z) > FREE + r &&
    others.every((l) => distance(l, x, z) > 45 + r) &&
    marks.every((m) => hypot(m.x - x, m.z - z) > r + (m.kind === 'guide' ? 9 : 45)) &&
    flow(x, z).slope < 0.75

const cracks = []
for (let j = floor(box[2] / CRACKS); j <= box[3] / CRACKS; j++)
  for (let i = floor(box[0] / CRACKS); i <= box[1] / CRACKS; i++) {
    const [x, z] = [(i + 0.15 + 0.7 * chance(i, j)) * CRACKS, (j + 0.15 + 0.7 * chance(i, j, 1)) * CRACKS],
      off = within(x, z)
    if (off === null || chance(i, j, 2) > 0.8) continue
    const { x: fx, z: fz, slope } = flow(x, z)
    if (slope < 0.05) continue
    const wide = 3.6 + 4.6 * chance(i, j, 7)
    // As long as there is room for, with an end near the way if it lies beside it, so that one skis past the open ends of them.
    for (let half = 13 + 24 * chance(i, j, 3); half > 9; half *= 0.8) {
      const turn = (chance(i, j, 5) - 0.5) * 0.6,
        bow = (chance(i, j, 4) - 0.4) * half * 0.3,
        [ax, az] = [-fz * cos(turn) - fx * sin(turn), fx * cos(turn) - fz * sin(turn)],
        line = [-1, -0.5, 0, 0.5, 1].flatMap((t) => {
          const o = bow * (1 - t * t) + (chance(i + t, j, 6) - 0.5) * 3
          return [round(x + ax * half * t + fx * o), round(z + az * half * t + fz * o)]
        }),
        dots = [0, 1, 2, 3, 4].map((k) => [line[k * 2], line[k * 2 + 1]])
      if (!dots.every(([u, v]) => open(u, v, wide / 2)) || way.some((p) => distance(line, p[0], p[1]) < FREE + wide / 2)) continue
      if (cracks.some((c) => hypot(c.line[4] - x, c.line[5] - z) < 110 && (dots.some(([u, v]) => distance(c.line, u, v) < 15) || [0, 2, 4, 6, 8].some((k) => distance(line, c.line[k], c.line[k + 1]) < 15)))) continue
      cracks.push({ line, wide: tidy(wide), deep: tidy(9 + 8 * chance(i, j, 8)) })
      break
    }
  }
// Each serac is x, z, how wide, how tall, how it is turned and how far it leans downhill, in metres at its top.
const seracs = []
for (let j = floor(box[2] / TOWERS); j <= box[3] / TOWERS; j++)
  for (let i = floor(box[0] / TOWERS); i <= box[1] / TOWERS; i++) {
    const [x, z] = [(i + 0.1 + 0.8 * chance(i, j, 11)) * TOWERS, (j + 0.1 + 0.8 * chance(i, j, 12)) * TOWERS],
      off = within(x, z)
    // They stand in groups, with open snow between them.
    if (off === null || chance(floor(i / 3), floor(j / 3), 13) > 0.72 || chance(i, j, 14) > 0.75) continue
    // The big ones are further from the way.
    const wide = 3 + (3 + 5 * min(1, off / 90)) * chance(i, j, 15) ** 1.4,
      tall = wide * (0.9 + 1.1 * chance(i, j, 16)),
      reach = wide * 0.75
    if (!open(x, z, reach) || cracks.some((c) => distance(c.line, x, z) < c.wide / 2 + reach * 0.8) || seracs.some((s) => hypot(s[0] - x, s[1] - z) < (s[2] + wide) * 0.62)) continue
    seracs.push([tidy(x), tidy(z), tidy(wide), tidy(tall), tidy(chance(i, j, 17) * 2 * PI), tidy(tall * 0.16 * chance(i, j, 18))])
  }
about.crevasses = cracks.map(({ line, wide, deep }) => [wide, deep, ...line.map((v, i) => (i < 2 ? v : v - line[i - 2]))])
about.seracs = seracs
const { ways, ...kept } = about
fs.writeFileSync(path.join(dir, 'area.json'), JSON.stringify(kept))
const near = seracs.filter((s) => beside(s[0], s[1])[0] < 60).length
console.log(`${cracks.length} crevasses and ${seracs.length} seracs, ${near} of them within 60 m of the way, ${JSON.stringify([about.crevasses, seracs]).length} bytes. The tallest has ${max(...seracs.map((s) => s[3]))} m.`)
