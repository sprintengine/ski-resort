// Makes public/relief.json, which holds the small copies of the mountains that you choose from before you ski. Run it with
//   node tools/relief.js <folder>
// The folder holds H.npy, the heights of swissALTI3D every 4 metres from E 2634000 to 2647000 and from N 1165000 down to 1151000,
// and osm.json, the runs, the lifts and the railways from OpenStreetMap.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build, LIFT } from '../public/world.js'
import { plan } from '../public/village.js'

const PER = 4000 // places are whole numbers, so many to the longer side of a mountain
const [folder] = process.argv.slice(2)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
let seed = 5
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// The mean height round each point of a grid, which starts at x0 and z0. North is up, so z grows southwards.
function grid(height, x0, z0, wide, deep, cols) {
  const rows = Math.round(((cols - 1) * deep) / wide) + 1,
    u = wide / (cols - 1),
    v = deep / (rows - 1),
    h = new Float32Array(rows * cols)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      let sum = 0
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) sum += height(x0 + (i + a / 5) * u, z0 + (j + b / 5) * v)
      h[j * cols + i] = sum / 25
    }
  return { h, cols, rows, wide, deep }
}
// The parts of a line that are inside the map, with a point about every `every` places.
function inside(line, every, wide = PER) {
  const parts = []
  let part = null
  const put = (x, z) => {
    if (x < 0 || z < 0 || x > wide || z > PER) return void (part = null)
    if (!part) parts.push((part = []))
    const n = part.length
    if (n && Math.hypot(x - part[n - 2], z - part[n - 1]) < every * 0.5) return
    part.push(Math.round(x), Math.round(z))
  }
  line.forEach(([x, z], i) => {
    if (!i) return put(x, z)
    const [u, v] = line[i - 1],
      n = Math.max(1, Math.ceil(Math.hypot(x - u, z - v) / every))
    for (let k = 1; k <= n; k++) put(u + ((x - u) * k) / n, v + ((z - v) * k) / n)
  })
  return parts.filter((p) => p.length > 2)
}
// Joins pieces of one colour that meet end to end.
function joined(lines) {
  const left = lines.map((l) => [...l]),
    done = [],
    ends = (l) => [l.slice(0, 2), l.slice(-2)],
    meet = ([a, b], [c, d]) => Math.hypot(a - c, b - d) < 5,
    back = (l) => l.reduce((r, _, i) => (i % 2 ? r : [l[i], l[i + 1], ...r]), [])
  while (left.length) {
    let line = left.pop()
    for (let k = 0; k < left.length; k++) {
      const [a, b] = ends(line),
        [c, d] = ends(left[k])
      if (meet(b, c)) line = [...line, ...left[k]]
      else if (meet(b, d)) line = [...line, ...back(left[k])]
      else if (meet(a, d)) line = [...left[k], ...line]
      else if (meet(a, c)) line = [...back(left[k]), ...line]
      else continue
      left.splice(k, 1)
      k = -1
    }
    done.push(line)
  }
  return done
}
const long = (l) => l.reduce((s, _, i) => (i % 2 || !i ? s : s + Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1])), 0)
// Draws a tangle of lines as a hand would. The long ones come first, a piece of another that lies within `apart` of what is drawn
// already is left out, and what is left has no small wiggles. Each line is [colour, x, z, x, z ...].
function tidy(lines, { apart, least, soft }) {
  const drawn = [],
    out = []
  for (const [c, ...l] of lines.filter((l) => long(l.slice(1)) > least).sort((a, b) => long(b.slice(1)) - long(a.slice(1)))) {
    let part = []
    const parts = [],
      points = Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]])
    for (const p of points) {
      const near = drawn.reduce(
        (a, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? q : a),
        [1e9, 0],
      )
      if (Math.hypot(near[0] - p[0], near[1] - p[1]) > apart) {
        if (!part.length) parts.push(part)
        part.push(p)
        part.end = null
      } else if (part.length) {
        part.end = near // it runs into the line that is there
        part = []
      } else part.start = near
    }
    for (const q of parts) {
      const all = [q.start, ...q, q.end].filter(Boolean)
      if (long(all.flat()) < least) continue
      const smooth = all.map((p, i) => {
        const r = Math.min(soft, i, all.length - 1 - i),
          near = all.slice(i - r, i + r + 1)
        return [0, 1].map((k) => Math.round(near.reduce((s, p) => s + p[k], 0) / near.length))
      })
      drawn.push(...smooth)
      out.push([c, ...smooth.flat()])
    }
  }
  return out
}
function pack(id, { span, raise }, { h, cols, rows, wide, deep }, { runs, lifts, rails, trees, houses, top }) {
  const low = h.reduce((a, b) => Math.min(a, b)),
    high = h.reduce((a, b) => Math.max(a, b)),
    heights = Uint16Array.from(h, (v) => Math.round(((v - low) / (high - low)) * 65535))
  console.log(
    id,
    'from',
    Math.round(low),
    'to',
    Math.round(high),
    'metres,',
    runs.length,
    'runs,',
    lifts.length,
    'lifts,',
    trees.length,
    'trees',
  )
  return {
    id,
    per: PER,
    cols,
    rows,
    span, // how long its longer side is on the table
    wide: wide / deep,
    tall: ((high - low) / deep) * raise,
    heights: Buffer.from(heights.buffer).toString('base64'),
    runs,
    lifts,
    rails,
    trees: trees.flat().map(Math.round),
    houses: houses.flat().map(Math.round),
    top: top.map(Math.round),
  }
}

function home() {
  const world = build()
  plan(world) // puts the buildings on it
  const x0 = -960,
    z0 = -960,
    size = 1920,
    to = ([x, z]) => [((x - x0) / size) * PER, ((z - z0) / size) * PER],
    colour = { blue: 0, red: 1, black: 2, shelf: 1 }
  return pack('home', { span: 1, raise: 1 }, grid(world.height, x0, z0, size, size, 190), {
    runs: world.runs.flatMap((r) => inside(r.pts.map(to), 24).map((p) => [colour[r.name], ...p])),
    lifts: inside([to([LIFT.x, LIFT.z0]), to([LIFT.x, LIFT.z1])], 80),
    rails: [],
    trees: world.trees.filter((_, i) => i % 5 === 0).map((t) => to([t[0], t[2]])),
    houses: world.solids.filter((b) => b.w > 5 && b.z > 0).map((b) => to([b.x, b.z])),
    top: to([0, -790]),
  })
}

function wengen() {
  const raw = readFileSync(join(folder, 'H.npy')),
    start = 10 + raw.readUInt16LE(8),
    [rows, cols] = raw
      .toString('latin1', 10, start)
      .match(/\((\d+), (\d+)\)/)
      .slice(1)
      .map(Number),
    H = new Float32Array(raw.buffer.slice(raw.byteOffset + start, raw.byteOffset + start + rows * cols * 4)),
    x0 = 2634100,
    z0 = -1164924,
    wide = 12800,
    deep = 13824
  const height = (e, z) => {
    // There is no survey of the far south-west corner, so the ground beside it is mirrored there.
    if (e < 2635010 && z > -1155010) e = 2 * 2635010 - e
    const x = clamp((e - 2634000) / 4 - 0.5, 0, cols - 1.001),
      y = clamp((z + 1165000) / 4 - 0.5, 0, rows - 1.001),
      i = x | 0,
      j = y | 0,
      a = j * cols + i
    return (
      (H[a] * (1 - x + i) + H[a + 1] * (x - i)) * (1 - y + j) + (H[a + cols] * (1 - x + i) + H[a + cols + 1] * (x - i)) * (y - j)
    )
  }
  // The steep faces look to the north, so the block stands with the south at its back, like someone who looks up at them from the
  // valley. That turns the map half way round.
  const EAST = (wide / deep) * PER,
    to = (e, z) => [EAST - ((e - x0) / deep) * PER, PER - ((z - z0) / deep) * PER],
    turned = (x, z) => height(2 * x0 + wide - x, 2 * z0 + deep - z)
  // From latitude and longitude to the Swiss grid, as swisstopo gives it.
  const spot = ({ lat, lon }) => {
    const p = (lat * 3600 - 169028.66) / 1e4,
      l = (lon * 3600 - 26782.5) / 1e4,
      e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3,
      n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
    return to(e, -n)
  }
  const ways = JSON.parse(readFileSync(join(folder, 'osm.json'))).elements.filter((e) => e.type === 'way' && e.geometry),
    lines = (want, every) => ways.filter((w) => want(w.tags || {})).flatMap((w) => inside(w.geometry.map(spot), every, EAST)),
    runs = tidy(
      Object.entries({ easy: 0, novice: 0, intermediate: 1, advanced: 2 }).flatMap(([hard, c]) =>
        joined(lines((t) => t['piste:type'] === 'downhill' && t.area !== 'yes' && t['piste:difficulty'] === hard, 12)).map(
          (p) => [c, ...p],
        ),
      ),
      { apart: 52, least: 190, soft: 5 },
    ),
    plain = (l, how) =>
      tidy(
        l.map((p) => [0, ...p]),
        how,
      ).map((p) => p.slice(1)),
    lifts = plain(
      lines((t) => ['chair_lift', 'gondola', 'cable_car'].includes(t.aerialway), 40),
      { apart: 40, least: 330, soft: 0 },
    ),
    rails = plain(joined(lines((t) => t.railway === 'narrow_gauge' && !t.tunnel && t.service === undefined, 14)), {
      apart: 26,
      least: 120,
      soft: 2,
    })
  // The survey is of the bare ground, so the forest is where forest can stand: under the tree line, on ground that is neither flat
  // meadow nor cliff, and not on a run.
  const cell = 60,
    box = (x, z) => `${(x / 22) | 0} ${(z / 22) | 0}`,
    taken = new Set()
  for (const r of runs) for (let i = 1; i < r.length; i += 2) taken.add(box(r[i], r[i + 1]))
  const trees = []
  for (let k = 0; k < 90000 && trees.length < 9000; k++) {
    const e = x0 + rnd() * wide,
      s = z0 + rnd() * deep,
      [x, z] = to(e, s),
      y = height(e, s),
      slope = Math.hypot(height(e + cell, s) - height(e - cell, s), height(e, s + cell) - height(e, s - cell)) / 2 / cell,
      patch = Math.sin(e / 210 + 2 * Math.sin(s / 330)) + Math.sin(s / 160 + 2 * Math.sin(e / 260))
    if (y + 70 * patch > 1840 || slope < 0.3 - 0.07 * patch || slope > 1.2 || taken.has(box(x, z))) continue
    trees.push([x, z])
  }
  // The villages, each with its number of houses and how many metres it spreads over.
  const houses = [
    [46.6056, 7.9217, 46, 520], // Wengen
    [46.6244, 8.0413, 60, 800], // Grindelwald
    [46.5937, 7.908, 34, 520], // Lauterbrunnen
    [46.559, 7.8925, 26, 330], // Mürren
    [46.5853, 7.9611, 7, 130], // Kleine Scheidegg
    [46.6129, 7.941, 3, 70], // Männlichen
  ].flatMap(([lat, lon, many, metres]) =>
    Array.from({ length: many }, () => {
      const [x, z] = spot({ lat, lon }),
        a = rnd() * 6.283,
        r = ((Math.sqrt(rnd()) * metres) / deep) * PER
      return [x + Math.cos(a) * r * 0.75, z + Math.sin(a) * r * 1.2]
    }),
  )
  // Like most models of high mountains this one is taller than it should be, or it would look flat from above.
  return pack('wengen', { span: 1.51, raise: 1.7 }, grid(turned, x0, z0, wide, deep, 300), {
    runs,
    lifts,
    rails,
    trees,
    houses: houses.filter(([x, z]) => x > 30 && z > 30 && x < EAST - 30 && z < PER - 30),
    top: spot({ lat: 46.5907, lon: 7.95 }),
  })
}

const out = new URL('../public/relief.json', import.meta.url)
writeFileSync(out, JSON.stringify([home(), wengen()]))
