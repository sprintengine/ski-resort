// Lays out the timed runs and the speed traps: where their gates, their signs and their beams stand. It reads the runs of every
// mountain and writes public/courses.js, which the game, the server and the tests all use:
//   node tools/courses.js
import fs from 'node:fs'
import { AREAS } from '../public/areas.js'
import { apart, atlas, dots, readVillage } from '../public/houses.js'
import { nearest, SIZE } from '../public/unpack.js'
import { build } from '../public/world.js'
import { plan } from '../public/signs.js'
import { chunks, openArea } from './open.js'
import { rooms } from './rooms.js'

// A new number starts every list of times afresh. It has to grow when a gate moves.
const VERSION = 1
// The first and the last gate stand this far inside a run, in metres. No line between two gates is longer than MOST, and the run is
// never further than ASIDE from it, so that there is nothing to gain by leaving the run.
const IN = 6,
  OUT = 12,
  MOST = 420,
  ASIDE = 35,
  STEP = 4,
  BEAMS = 30 // metres between the two beams of a trap
// `runs` are places in the list of area.json. A course that goes down many of them only names its two ends. `skip` and `out` are metres
// that are left out at its ends, where something stands in the way.
const COURSES = {
  wengen: [
    { id: 'lauberhorn', name: 'Long Downhill', runs: [101] },
    { id: 'slalom', name: 'Village Slalom', runs: [104] },
    { id: 'stocki', name: 'Stöckipiste', runs: [93] },
    { id: 'blackrock', name: 'Black Rock', runs: [83] },
    { id: 'punchball', name: 'Punchball', runs: [75] },
    { id: 'mannlichen', name: 'Männlichen to Grindelwald', from: [-1937, -4564], to: [2850, -5214], skip: 36 }, // past the signpost
    { id: 'wengen', name: 'Kleine Scheidegg to Wengen', runs: [87], out: 190 }, // before the lanes of the village
    { id: 'grund', name: 'Kleine Scheidegg to Grund', runs: [61] },
    { id: 'schilthorn', name: 'Schilthorn', runs: [35] },
    { id: 'direttissima', name: 'Direttissima', runs: [34] },
  ],
  stanton: [
    { id: 'kandahar', name: 'Kandahar', runs: [42, 41] },
    { id: 'ulmer', name: 'Old Hut to St. Anton', runs: [80, 60, 49] },
    { id: 'galzig', name: 'Kandahar-Galzig', runs: [54] },
    { id: 'steissbachtal', name: 'Steißbachtal', runs: [60] },
    { id: 'rendl', name: 'Rendl Talabfahrt', runs: [0] },
    { id: 'rauz', name: 'Valfagehr', runs: [92] },
    { id: 'seelehang', name: 'Seelehang', runs: [110] },
    { id: 'jazzi', name: 'Jazzi', runs: [154] },
    { id: 'taeli', name: 'Muggengrat-Täli', runs: [150] },
    { id: 'madloch', name: 'Madlochalm', runs: [163] },
  ],
  whistler: [
    { id: 'peak-to-creek', name: 'Peak to Creek', runs: [3] },
    { id: 'downhill', name: 'Creekside Downhill', runs: [6] },
    { id: 'franz', name: 'Franz’s', runs: [12] },
    { id: 'highway', name: 'Highway 86', runs: [9] },
    { id: 'harmony', name: 'Harmony Ridge', runs: [14] },
    { id: 'ode', name: 'Jeff’s Ode To Joy', runs: [15] },
    { id: 'burnt-stew', name: 'Burnt Stew Trail', runs: [7] },
    { id: 'cruiser', name: 'Cruiser', runs: [21] },
    { id: 'cloud-nine', name: 'Cloud Nine', runs: [22] },
    { id: 'jersey', name: 'Jersey Cream', runs: [34] },
  ],
  valleys: [
    { id: 'combe-saulire', name: 'Combe de la Saulire', runs: [101] },
    { id: 'praz', name: 'Descente du Praz', runs: [149, 294] },
    { id: 'folyeres', name: 'Folyères', runs: [93] },
    { id: 'chanrossa', name: 'Chanrossa', runs: [154] },
    { id: 'mauduit', name: 'Mauduit', runs: [53] },
    { id: 'vallon', name: 'Combe du Vallon', runs: [58] },
    { id: 'pramint', name: 'Pramint', runs: [38] },
    { id: 'rocher-noir', name: 'Rocher Noir', runs: [29] },
    { id: 'beranger', name: 'Béranger', runs: [82] },
    { id: 'caron', name: 'Combe de Caron', runs: [144] },
  ],
  mayrhofen: [
    { id: 'plumb-line', name: 'Plumb Line', runs: [70] },
    { id: 'upper-wall', name: 'Upper Wall', runs: [42] },
    { id: 'lower-wall', name: 'Lower Wall', runs: [29] },
    { id: 'ahorn', name: 'Ahorn Talabfahrt', runs: [19] },
    { id: 'neuraut', name: 'Neurautabfahrt', runs: [71] },
    { id: 'gerent', name: 'Gerent', runs: [23] },
    { id: 'panorama', name: 'Rastkogel Panorama', runs: [112] },
    { id: 'horberggrube', name: 'Horberggrube', runs: [95] },
    { id: 'eggalm', name: 'Eggalm Nord', runs: [125], skip: 36 },
    { id: 'tux', name: 'Eggalm to Vorderlanersbach', runs: [124] },
  ],
  davos: [
    { id: 'hoehenweg', name: 'Weissfluhjoch to Davos Dorf', runs: [21, 41] },
    { id: 'nord', name: 'Gipfel Nord', runs: [0] },
    { id: 'klosters', name: 'Kreuzweg to Klosters', runs: [86] },
    { id: 'wolfgang', name: 'Gruobenalp to Wolfgang', runs: [76] },
    { id: 'strela', name: 'Strelapass to Schatzalp', runs: [121, 22] },
    { id: 'brama', name: 'Bräma', runs: [1] },
    { id: 'gampen', name: 'Gämpen to Davos Platz', runs: [63, 64] },
    { id: 'nullisch', name: 'Nüllischgratweg', runs: [51] },
    { id: 'rinerhorn', name: 'Rinerhorn', runs: [45] },
    { id: 'madrisa', name: 'Madrisa to Klosters Dorf', runs: [61] },
  ],
}
// Where the middle of the trap is, in metres down the run. `warn` puts a sign in front of one that comes as a surprise.
const TRAPS = {
  wengen: [
    { id: 'lauberhorn', name: 'Long Downhill', runs: [101], at: 3102 },
    { id: 'direttissima', name: 'Direttissima', runs: [34], at: 190, warn: true },
    { id: 'gimmelwald', name: 'Gimmelwald', runs: [80], at: 1022 },
    { id: 'blackrock', name: 'Black Rock', runs: [83], at: 704 },
    { id: 'mannlichen', name: 'Männlichen', from: [-1937, -4564], to: [2850, -5214], at: 348 },
  ],
  stanton: [
    { id: 'kandahar', name: 'Kandahar', runs: [42], at: 872 },
    { id: 'galzig', name: 'Kandahar-Galzig', runs: [54], at: 306, warn: true },
    { id: 'platti', name: 'Platti', runs: [30], at: 560 },
    { id: 'valfagehr', name: 'Valfagehr', runs: [92], at: 1950 },
    { id: 'seelehang', name: 'Seelehang', runs: [110], at: 942 },
    { id: 'jazzi', name: 'Jazzi', runs: [154], at: 1440 },
  ],
  whistler: [
    { id: 'downhill', name: 'Creekside Downhill', runs: [6], at: 1484 },
    { id: 'ptarmigan', name: 'Ptarmigan', runs: [39], at: 928, warn: true },
    { id: 'ode', name: 'Jeff’s Ode To Joy', runs: [15], at: 1408 },
    { id: 'cloud-nine', name: 'Cloud Nine', runs: [22], at: 636 },
    { id: 'glacier-drive', name: 'Glacier Drive', runs: [19], at: 988 },
    { id: 'jersey', name: 'Jersey Cream', runs: [34], at: 1328 },
  ],
  valleys: [
    { id: 'caron', name: 'Combe de Caron', runs: [144], at: 600, warn: true },
    { id: 'suisses', name: 'Suisses', runs: [141], at: 994 },
    { id: 'vallon', name: 'Combe du Vallon', runs: [58], at: 1706 },
    { id: 'rocher-noir', name: 'Rocher Noir', runs: [29], at: 500 },
    { id: 'beranger', name: 'Béranger', runs: [82], at: 750 },
    { id: 'face', name: 'Face', runs: [157], at: 790, warn: true },
  ],
  mayrhofen: [
    { id: 'plumb-line', name: 'Plumb Line', runs: [70], at: 482, warn: true },
    { id: 'lower-wall', name: 'Lower Wall', runs: [29], at: 834, warn: true },
    { id: 'ahorn', name: 'Ahorn Talabfahrt', runs: [19], at: 2514 },
    { id: 'nordhang', name: 'Penken Nordhang', runs: [92], at: 1064 },
    { id: 'horberggrube', name: 'Horberggrube', runs: [95], at: 796 },
    { id: 'eggalm', name: 'Eggalm Nord', runs: [125], at: 942 },
  ],
  davos: [
    { id: 'hoehenweg', name: 'Höhenweg', runs: [41], at: 436, warn: true },
    { id: 'nord', name: 'Gipfel Nord', runs: [0], at: 1136 },
    { id: 'schifer', name: 'Schifer', runs: [88], at: 1604 },
    { id: 'brama', name: 'Bräma', runs: [1], at: 1176 },
    { id: 'nullisch', name: 'Nüllischgratweg', runs: [51], at: 2240 },
    { id: 'madrisa', name: 'Madrisa', runs: [61], at: 960 },
  ],
}
const HOME = [
    { id: 'watercolour', run: 0, colour: 'blue' },
    { id: 'vermilion', run: 1, colour: 'red' },
    { id: 'india-ink', run: 2, colour: 'black' },
  ],
  HOME_TRAPS = [
    { id: 'vermilion', run: 1, at: 1158 },
    { id: 'india-ink', run: 2, at: 568 },
  ]

const hypot = Math.hypot,
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  round = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n
export const long = (pts) => pts.reduce((n, p, i) => (i ? n + hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)
// A line of [x, z, half width] with a point every `d` metres.
export function resample(pts, d) {
  const out = [[...pts[0]]]
  let left = d
  for (let i = 1; i < pts.length; i++) {
    let [x, z, w = 8] = pts[i - 1]
    const [X, Z, W = 8] = pts[i]
    let l = hypot(X - x, Z - z)
    while (l >= left) {
      const f = left / l
      x += (X - x) * f
      z += (Z - z) * f
      w += (W - w) * f
      l -= left
      left = d
      out.push([x, z, w])
    }
    left -= l
  }
  return out
}
const yawAt = (q, i, k = 3) => {
  const a = q[Math.max(0, i - k)],
    b = q[Math.min(q.length - 1, i + k)]
  return Math.atan2(b[0] - a[0], b[1] - a[1])
}
// Halves the line again and again, until every piece of it is short and nearly straight. Answers with the places of the gates in `q`.
function cuts(q) {
  const keep = new Set([0, q.length - 1])
  const cut = (a, b) => {
    const [x, z] = q[a],
      [X, Z] = q[b],
      l = hypot(X - x, Z - z) || 1
    let worst = 0,
      at = 0
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((q[i][0] - x) * (X - x) + (q[i][1] - z) * (Z - z)) / l / l)),
        d = hypot(q[i][0] - x - (X - x) * t, q[i][1] - z - (Z - z) * t)
      if (d > worst) [worst, at] = [d, i]
    }
    if (!(worst > ASIDE && at - a > 12 && b - at > 12)) {
      if ((b - a) * STEP <= MOST) return
      at = (a + b) >> 1
    }
    keep.add(at)
    cut(a, at)
    cut(at, b)
  }
  cut(0, q.length - 1)
  return [...keep].sort((a, b) => a - b)
}
// The least time that the run can take: down the middle in a tuck, without a turn or a brake.
export function floor(pts, height) {
  const q = resample(pts, 5),
    y = q.map((p) => height(p[0], p[1]))
  let v = 2,
    t = 0
  for (let i = 1; i < q.length; i++) {
    const s = (y[i - 1] - y[i]) / 5
    v = Math.max(6, Math.sqrt(Math.max(0, v * v + 10 * ((9.81 * s) / hypot(1, s) - 0.035 * 9.81 - 0.0028 * v * v))))
    t += 5 / v
  }
  return t
}

// The best place beside a run for a sign, for somebody who is at `i`. `free(x, z)` says whether nothing else is there. Its two posts go
// deep, but the flatter it is the better.
function beside(q, i, place) {
  const [x, z, w] = q[i],
    yaw = yawAt(q, i),
    [s, c] = [Math.sin(yaw), Math.cos(yaw)],
    { height, free, stood, gap = 25 } = place,
    all = []
  for (const side of [-1, 1])
    for (let off = 2.5; off <= 14; off += 0.5) {
      const X = x + side * c * (w + off),
        Z = z - side * s * (w + off),
        steep = hypot(height(X - 3, Z) - height(X + 3, Z), height(X, Z - 3) - height(X, Z + 3)) / 6
      if (steep > 0.6 || !free(X, Z) || stood.some((o) => hypot(o[0] - X, o[1] - Z) < gap)) continue
      // Whoever comes down the run has it a little turned towards them.
      all.push({ cost: steep * 30 + off, at: [round(X), round(Z), round(yaw + side * 0.25, 2)] })
    }
  return all.sort((a, b) => a.cost - b.cost)[0]
}
function best(id, list, f) {
  const all = list
    .map(f)
    .filter((o) => o.spot)
    .sort((a, b) => a.spot.cost + a.more - b.spot.cost - b.more)
  if (!all[0]) throw new Error(`No room for a sign of ${id}`)
  return { ...all[0], sign: all[0].spot.at }
}
function course({ id, name, colour, pts, skip = 0, out = OUT }, place) {
  const whole = resample(pts, STEP),
    back = Math.ceil(6 / STEP),
    end = whole.length - Math.round(out / STEP)
  // The start may move a little way down the run, to where there is a better place for its sign.
  const { first, sign } = best(
    id,
    Array.from({ length: 80 / STEP }, (_, i) => Math.round((IN + skip) / STEP) + i),
    (first, i) => ({ first, more: i * STEP * 0.2, spot: beside(whole, Math.max(0, first - back), place) }),
  )
  place.stood.push(sign)
  const q = whole.slice(first, end),
    at = cuts(q),
    gates = at.map((i, k) => {
      const [x, z, w] = q[i],
        yaw = yawAt(whole, first + i),
        // In a hairpin a gate faces a little towards the one before, or somebody who comes straight from there would never go through it.
        off = k ? wrap(Math.atan2(x - q[at[k - 1]][0], z - q[at[k - 1]][1]) - yaw) : 0
      return [round(x), round(z), round(wrap(yaw + off - Math.max(-1, Math.min(1, off))), 2), round(Math.max(5, w))]
    }),
    total = long(q),
    splits = [0.25, 0.5, 0.75].map((f) =>
      at.reduce((a, _, i) => (i && i < at.length - 1 && Math.abs(at[i] - f * q.length) < Math.abs(at[a] - f * q.length) ? i : a), 1),
    )
  return {
    ...{ id, name, colour, long: Math.round(total), drop: Math.round(place.height(...q[0]) - place.height(...q.at(-1))) },
    ...{ floor: Math.round(floor(q, place.height)), gates, sign },
    splits: at.length > 2 ? [...new Set(splits)] : [],
  }
}
function trap({ id, name, pts, at, warn }, place) {
  const q = resample(pts, 2),
    i = at / 2,
    a = q[i - 8],
    b = q[i - 8 + BEAMS / 2],
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1])
  const put = (metres) => {
      const { sign } = best(id, metres, (m, j) => ({ more: j * 0.5, spot: beside(q, i - 8 + Math.round(m / 2), place) }))
      place.stood.push(sign)
      return sign
    },
    board = put([40, 44, 36, 48, 52, 32, 56, 60, 64, 68, 72].map((m) => BEAMS + m))
  return {
    ...{ id, name, a: a.slice(0, 2).map((v) => round(v)), b: b.slice(0, 2).map((v) => round(v)) },
    ...{ yaw: round(yaw, 2), w: round(q[i][2]), board },
    ...(warn ? { warn: put([80, 84, 76, 88, 72, 92, 68, 64, 60].map((m) => -m)) } : {}),
  }
}

/* ---------- the mountains ---------- */
function atHome() {
  const world = build(),
    run = (i) => world.runs[i].pts.map((p) => [p[0], p[1], world.runs[i].w * (p[2] ?? 1)]),
    all = world.runs.flatMap((r, i) => run(i)),
    place = {
      height: world.height,
      free: (x, z) => world.clear(x, z, 2.6) && !all.some((p) => hypot(p[0] - x, p[1] - z) < p[2] + 1.6),
      stood: plan(world).map((s) => [s.x, s.z]),
      gap: 14, // the three runs begin side by side
    }
  return {
    courses: HOME.map((c) => course({ ...c, name: world.runs[c.run].title, pts: run(c.run), skip: 24 }, place)),
    traps: HOME_TRAPS.map((t) => trap({ ...t, name: world.runs[t.run].title, pts: run(t.run) }, place)),
  }
}
async function real(id) {
  const opened = await openArea(id),
    { place: area, about, maps, read } = opened,
    { runs, west, north } = about,
    { list, level } = rooms({ ...about, ways: undefined }, maps, area.stops),
    { houses, signs } = await readVillage(read('village.bin')),
    spots = dots(runs, 2),
    wide = atlas(spots, 32, (p) => p.w + 10),
    built = atlas([...houses, ...list], 32, (b) => hypot(b.w, b.d) / 2 + 8),
    trees = new Map(),
    wanted = new Set()
  for (const [x, z] of runs.flatMap((r) => r.points))
    for (const dx of [-60, 60])
      for (const dz of [-60, 60])
        wanted.add(nearest(about, Math.floor((x + dx - west) / SIZE), Math.floor((z + dz - north) / SIZE)).join('_'))
  const chunk = await chunks(
    opened,
    (part) => {
      for (const t of part.trees) {
        const k = `${Math.floor(t.x / 8)} ${Math.floor(t.z / 8)}`
        trees.has(k) ? trees.get(k).push(t) : trees.set(k, [t])
      }
      return part.height
    },
    wanted,
  )
  const height = (x, z) => level(x, z, chunk(x, z)(x, z))
  const treed = (x, z) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const t of trees.get(`${Math.floor(x / 8) + a} ${Math.floor(z / 8) + b}`) || []) if (hypot(t.x - x, t.z - z) < 3) return true
    return false
  }
  const place = {
      height,
      free: (x, z) =>
        !wide.at(x, z).some((p) => hypot(p.x - x, p.z - z) < p.w + 1.6) &&
        !built.at(x, z).some((b) => apart(b, x, z) < 3.5) &&
        !treed(x, z),
      stood: signs.map((s) => [s.x, s.z]),
    },
    line = (o) => (o.runs ? o.runs.flatMap((i) => runs[i].points) : route(runs, height, o.from, o.to))
  const hardest = (o) => {
    const own = o.runs ? o.runs.map((i) => runs[i].colour) : ['blue']
    return ['black', 'red', 'blue'].find((c) => own.includes(c))
  }
  return {
    courses: (COURSES[id] || []).map((c) => course({ ...c, colour: hardest(c), pts: line(c) }, place)),
    traps: (TRAPS[id] || []).map((t) => trap({ ...t, pts: line(t) }, place)),
  }
}
// The shortest way down the runs from one place to another. Going up costs forty times as much as going down.
function route(runs, height, from, to) {
  const at = [],
    of = [],
    ways = [],
    cells = new Map(),
    cell = (x, z) => `${x >> 5} ${z >> 5}`
  const link = (a, b) => {
    const d = hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]),
      up = height(...at[b]) - height(...at[a])
    ways[a].push([b, d + Math.max(0, up) * 40])
    ways[b].push([a, d + Math.max(0, -up) * 40])
  }
  runs.forEach((r, n) => {
    const q = resample(r.points, 12).concat([r.points.at(-1)])
    q.forEach((p, i) => {
      at.push(p)
      of.push(n)
      ways.push([])
      if (i) link(at.length - 2, at.length - 1)
    })
  })
  at.forEach(([x, z], i) => {
    const k = cell(x, z)
    cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i])
  })
  // Two runs that come this close to each other are joined.
  at.forEach(([x, z], i) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const j of cells.get(`${(x >> 5) + a} ${(z >> 5) + b}`) || [])
          if (j > i && of[j] !== of[i] && hypot(x - at[j][0], z - at[j][1]) < 22) link(i, j)
  })
  const closest = ([x, z]) => at.reduce((a, p, i) => (hypot(p[0] - x, p[1] - z) < hypot(at[a][0] - x, at[a][1] - z) ? i : a), 0),
    [start, end] = [closest(from), closest(to)],
    cost = at.map(() => Infinity),
    came = [],
    done = new Set()
  cost[start] = 0
  const open = new Set([start])
  while (open.size) {
    let i = -1
    for (const o of open) if (i < 0 || cost[o] < cost[i]) i = o
    open.delete(i)
    done.add(i)
    if (i === end) break
    for (const [j, c] of ways[i])
      if (!done.has(j) && cost[i] + c < cost[j]) {
        cost[j] = cost[i] + c
        came[j] = i
        open.add(j)
      }
  }
  const out = []
  for (let i = end; i !== undefined; i = came[i]) out.unshift(at[i])
  return out
}

/* ---------- the file ---------- */
export async function text() {
  const all = { home: atHome() }
  for (const { id, data } of AREAS) if (data) all[id] = await real(id)
  const lit = (v) =>
      typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(lit).join(', ')}]` : typeof v === 'object' ? obj(v) : String(v),
    obj = (o) =>
      `{ ${Object.entries(o)
        .map(([k, v]) => `${k}: ${lit(v)}`)
        .join(', ')} }`
  const block = (name, key) =>
    `export const ${name} = {\n${Object.entries(all)
      .map(([area, o]) => `  ${area}: [\n${o[key].map((c) => `    ${obj(c)},`).join('\n')}\n  ],`)
      .join('\n')}\n}\n`
  return (
    `// The timed runs and the speed traps of every mountain. tools/courses.js makes this file, so change it there.\n` +
    `// A gate is [x, z, which way it faces, half its width], in metres. \`floor\` is the least time that a run can take, in seconds, and\n` +
    `// \`splits\` are the gates where a time is shown. A sign is [x, z, which way people look at it].\n` +
    `// prettier-ignore\n` +
    `export const VERSION = ${VERSION}\n// prettier-ignore\n${block('COURSES', 'courses')}` +
    `// \`a\` and \`b\` are the two beams, ${BEAMS} m apart, and \`w\` is half of how wide they are.\n// prettier-ignore\n${block('TRAPS', 'traps')}`
  )
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const out = await text()
  fs.writeFileSync(new URL('../public/courses.js', import.meta.url), out)
  console.log(`${out.length} bytes`)
}
