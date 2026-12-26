// Finds the roads in the cover of the chunks, joins them to the runs, the lifts and the stations, and works out how somebody who comes
// off a run gets to the next lift or train. It reads the chunks, area.json, ways.json and far.bin in public/wengen, and writes
// roads.bin there. village.js moves the houses out of the way of these roads, so it has to run after this:
//   node tools/ways.js [folder] && node tools/roads.js [folder] && node tools/village.js [folder]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { atlas, dots, inside } from '../public/houses.js'
import { BRIDGE, LINK, packRoads, ROUTE } from '../public/roads.js'
import { CELL, COLUMNS, COVER, FIRST, nearest, NORTH, ROWS, SIDE, SIZE, unpack, unpackFar, WEST } from '../public/unpack.js'
import { rooms } from './rooms.js'
const dir = process.argv[2] || new URL('../public/wengen', import.meta.url).pathname,
  read = (name) => fs.readFileSync(path.join(dir, name)),
  area = { ...JSON.parse(read('area.json')), ways: JSON.parse(read('ways.json')) },
  { level, lifts, trains, boxes } = rooms(area, await unpackFar(read('far.bin')))

/* ---------- the map ---------- */
const W = (COLUMNS - FIRST) * SIDE,
  L = ROWS * SIDE,
  LEFT = WEST + FIRST * SIZE,
  cover = new Uint8Array(W * L),
  chunks = new Map()
for (let c = FIRST; c < COLUMNS; c++)
  for (let r = 0; r < ROWS; r++) {
    if (!fs.existsSync(path.join(dir, `${c}_${r}.bin`))) continue
    const chunk = await unpack(read(`${c}_${r}.bin`), c, r)
    chunks.set(`${c}_${r}`, chunk.height)
    for (let j = 0; j < SIDE; j++)
      cover.set(chunk.cover.subarray(j * SIDE, j * SIDE + SIDE), (r * SIDE + j) * W + (c - FIRST) * SIDE)
  }
const survey = (x, z) => chunks.get(nearest(Math.floor((x - WEST) / SIZE), Math.floor((z - NORTH) / SIZE)).join('_'))(x, z),
  height = (x, z) => level(x, z, survey(x, z)),
  coverAt = (x, z) => cover[Math.round((z - NORTH) / CELL) * W + Math.round((x - LEFT) / CELL)],
  far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  long = (p) => p.reduce((s, q, i) => (i ? s + far(q, p[i - 1]) : 0), 0),
  mean = (list) => list.reduce((a, b) => a + b, 0) / list.length
// Points at even distances along a line, and at both of its ends.
function even(p, gap) {
  const all = long(p),
    n = Math.max(1, Math.round(all / gap)),
    out = [p[0]]
  let i = 1,
    gone = 0
  for (let k = 1; k < n; k++) {
    const at = (all * k) / n
    while (gone + far(p[i - 1], p[i]) < at) gone += far(p[i - 1], p[i++])
    const t = (at - gone) / (far(p[i - 1], p[i]) || 1)
    out.push([0, 1].map((e) => p[i - 1][e] + (p[i][e] - p[i - 1][e]) * t))
  }
  return [...out, p.at(-1)]
}
// Each point goes half of the way to the middle of its neighbours, `n` times. The ends stay.
function smooth(p, n) {
  for (let k = 0; k < n; k++)
    p = p.map((a, i) => (i && i < p.length - 1 ? a.map((v, e) => (p[i - 1][e] + 2 * v + p[i + 1][e]) / 4) : a))
  return p
}

/* ---------- lines through the cells that are road ---------- */
const road = Uint8Array.from(cover, (c) => (c === COVER.road ? 1 : 0)),
  thin = road.slice(),
  ring = [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1]
// Zhang and Suen's thinning takes cells off the edges until a line one cell wide is left.
let cells = []
for (let i = W + 1; i < thin.length - W - 1; i++) if (thin[i]) cells.push(i)
for (let more = true; more;) {
  more = false
  for (const second of [false, true]) {
    const gone = cells.filter((i) => {
      const p = ring.map((d) => thin[i + d]),
        n = p.reduce((a, b) => a + b, 0)
      if (n < 2 || n > 6) return false
      let turns = 0
      for (let k = 0; k < 8; k++) turns += !p[k] && p[(k + 1) % 8]
      if (turns !== 1) return false
      return second ? !(p[0] && p[2] && p[6]) && !(p[0] && p[4] && p[6]) : !(p[0] && p[2] && p[4]) && !(p[2] && p[4] && p[6])
    })
    if (!gone.length) continue
    for (const i of gone) thin[i] = 0
    cells = cells.filter((i) => thin[i])
    more = true
  }
}
// The cells next to one on its line. A diagonal does not count if there is a way round its corner.
const next = (i) =>
  ring.filter((d, k) => thin[i + d] && (k % 2 === 0 || !(thin[i + ring[k - 1]] || thin[i + ring[(k + 1) % 8]]))).map((d) => i + d)
const spot = (i) => [LEFT + (i % W) * CELL, NORTH + Math.floor(i / W) * CELL],
  corners = new Set(cells.filter((i) => next(i).length !== 2)),
  used = new Set(),
  lines = []
for (const a of corners)
  for (const b of next(a)) {
    if (used.has(`${a} ${b}`)) continue
    const q = [a, b]
    while (!corners.has(q.at(-1))) {
      const n = next(q.at(-1)).find((i) => i !== q.at(-2))
      if (n === undefined || n === a) break
      q.push(n)
    }
    used.add(`${a} ${b}`).add(`${q.at(-1)} ${q.at(-2)}`)
    if (q.at(-1) !== a && corners.has(q.at(-1))) lines.push(q)
  }
// How many metres of the map are road across a line, which tells a track from a street.
const breadth = (q) =>
  CELL *
  mean(
    q.map((i) =>
      Math.min(
        ...[1, W].map((d) => {
          let k = 1
          for (const s of [-1, 1]) for (let t = 1; t < 5 && road[i + s * t * d]; t++) k++
          return k
        }),
      ),
    ),
  )
// Where a street is wide or a square is drawn, thinning leaves little loops. Corners that are close together become one.
const boss = new Map(),
  chief = (i) => (boss.has(i) && boss.get(i) !== i ? chief(boss.get(i)) : i),
  metres = (q) => long(q.map(spot))
for (const q of lines) if (metres(q) < 8 && q.every((i) => next(i).length > 1)) boss.set(chief(q[0]), chief(q.at(-1)))
const heaps = new Map()
for (const i of corners) heaps.set(chief(i), [...(heaps.get(chief(i)) || []), i])
const middle = new Map([...heaps].map(([k, list]) => [k, [0, 1].map((e) => mean(list.map((i) => spot(i)[e])))]))
// The corners of a turned box, in order, and `room` metres outside of it.
const corner = ({ x, z, w, d, a }, room = 0) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => {
    const [u, v] = [i * (w / 2 + room), j * (d / 2 + room)]
    return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]
  })
// The stations of the game are not on the map, and some stand on a street. Such a street goes round them, on the shorter side.
// The walls and platforms of a station are one thing here, or the way round one of them would lead into the next.
const whole = []
for (const b of boxes.filter((b) => b.stops || b.w * b.d > 30).sort((a, b) => b.w * b.d - a.w * a.d)) {
  const on = whole.find((o) => corner(b).some((p) => inside(o, ...p, 4)))
  if (!on) {
    whole.push({ ...b })
    continue
  }
  const [c, s] = [Math.cos(on.a), Math.sin(on.a)],
    seen = [...corner(on), ...corner(b)].map(([x, z]) => [(x - on.x) * c - (z - on.z) * s, (x - on.x) * s + (z - on.z) * c]),
    [[u0, u1], [v0, v1]] = [0, 1].map((e) => [Math.min, Math.max].map((f) => f(...seen.map((q) => q[e])))),
    [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2]
  Object.assign(on, { x: on.x + u * c + v * s, z: on.z - u * s + v * c, w: u1 - u0, d: v1 - v0 })
  on.reach = Math.hypot(on.w, on.d) / 2 + 1
}
const halls = atlas(whole, 32, (b) => b.reach + 6),
  AWAY = 2.4,
  hall = (p, room = AWAY) => halls.at(...p).find((b) => inside(b, ...p, room)),
  round = (b) => corner(b, AWAY + 0.4)
for (const p of middle.values())
  for (let n = 0; n < 8 && hall(p); n++) {
    const c = round(hall(p)),
      sides = c.map((a, i) => {
        const b = c[(i + 1) % 4],
          t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / far(a, b) ** 2
        return [0, 1].map((e) => a[e] + (b[e] - a[e]) * t)
      })
    sides.sort((a, b) => far(a, p) - far(b, p))
    p.splice(0, 2, ...(sides.find((q) => !hall(q)) || sides[0]))
  }
function detour(p) {
  for (let n = 0; n < 12; n++) {
    p = even(p, 1)
    const i = p.findIndex((q) => hall(q))
    if (i < 0) return p
    const b = hall(p[i]),
      k = p.findLastIndex((q) => inside(b, ...q, AWAY))
    if (i < 1 || k > p.length - 2) return null
    const [from, to] = [p[i - 1], p[k + 1]],
      c = round(b),
      // Whether a straight line stays off this station.
      free = (s, t) => even([s, t], 0.5).every((q) => !inside(b, ...q, AWAY)),
      ways = [1, -1].flatMap((turn) =>
        [0, 1, 2, 3].flatMap((first) =>
          [1, 2, 3].map((count) => [from, ...Array.from({ length: count }, (_, s) => c[(first + turn * s + 8) % 4]), to]),
        ),
      )
    const way = ways.filter((w) => w.every((q, i) => !i || free(w[i - 1], q))).sort((s, t) => long(s) - long(t))[0]
    if (!way) return null
    p = [...p.slice(0, i - 1), ...way, ...p.slice(k + 2)]
  }
  return null
}
const streets = lines
  .map((q) => {
    const [a, b] = [chief(q[0]), chief(q.at(-1))],
      p = q.map(spot)
    p[0] = middle.get(a)
    p[p.length - 1] = middle.get(b)
    return { a, b, wide: breadth(q), p: detour(smooth(p, 6)), stub: next(q[0]).length === 1 || next(q.at(-1)).length === 1 }
  })
  .filter((e) => e.p && e.a !== e.b && !(e.stub && long(e.p) < 9))
console.log(
  `${cells.length} cells in ${streets.length} streets, ${Math.round(streets.reduce((s, e) => s + long(e.p), 0) / 1000)} km`,
)

/* ---------- a net of roads and runs ---------- */
// Every street has a node about every 8 metres, so that a run or a queue can be joined to it anywhere.
const nodes = [],
  node = (x, z, more) => {
    const n = { p: [x, z], ways: [], ...more }
    nodes.push(n)
    return n
  },
  join = (a, b, p, kind, street) => {
    const way = { p, long: Math.max(1, long(p)), kind, street, a, b }
    a.ways.push(way)
    if (kind !== 'run') b.ways.push(way) // nobody goes up a run
    return way
  }
const ends = new Map(),
  endAt = (i) => ends.get(i) || ends.set(i, node(...middle.get(i))).get(i)
for (const e of streets) {
  const q = even(e.p, 4)
  let last = endAt(e.a),
    from = 0
  for (let i = 2; i <= q.length + 1; i += 2) {
    const over = i >= q.length - 2,
      n = over ? endAt(e.b) : node(...q[i])
    join(last, n, q.slice(from, over ? q.length : i + 1), 'street', e)
    if (over) break
    last = n
    from = i
  }
}
const net = atlas(
  nodes.map((n) => ({ x: n.p[0], z: n.p[1], n })),
  32,
  () => 48,
)
const near = (p, r) =>
  net
    .at(...p)
    .map(({ n }) => ({ n, d: far(n.p, p) }))
    .filter((o) => o.d < r)
    .sort((a, b) => a.d - b.d)
// The straight way between two places must go round the stations, and may not climb a bank.
const walls = atlas(
    boxes.filter((b) => b.stops),
    32,
    (b) => b.reach + 4,
  ),
  // `room` is how far it has to stay away from their walls.
  open = (a, b, room = 1.6) => {
    const n = Math.ceil(far(a, b) / 2) || 1,
      p = Array.from({ length: n + 1 }, (_, i) => [0, 1].map((e) => a[e] + ((b[e] - a[e]) * i) / n)),
      y = p.map((q) => height(...q))
    return (
      p.every((q) => !walls.at(...q).some((w) => inside(w, ...q, room)) && coverAt(...q) !== COVER.water) &&
      y.every((v, i) => !i || Math.abs(v - y[i - 1]) < 0.45 * Math.max(1, far(p[i], p[i - 1])))
    )
  }
// A road is hidden on the map where a run, a railway or a house was drawn over it. Its two ends are joined across the gap, but not
// two streets that only come near to each other.
for (const n of [...ends.values()]) {
  if (n.ways.length !== 1) continue
  const [w] = n.ways,
    q = w.a === n ? w.p : [...w.p].reverse(),
    out = Math.atan2(n.p[0] - q[Math.min(3, q.length - 1)][0], n.p[1] - q[Math.min(3, q.length - 1)][1]),
    to = near(n.p, 16).find(({ n: m }) => {
      const turn = Math.atan2(m.p[0] - n.p[0], m.p[1] - n.p[1]) - out
      return m !== n && !m.ways.some((o) => o.street === w.street) && Math.cos(turn) > 0.5 && open(n.p, m.p)
    })
  if (to) join(n, to.n, [n.p, to.n.p], 'street', { p: [n.p, to.n.p], wide: w.street.wide })
}
// The runs. Every point of one leads on to the next, and to the roads beside it.
const starts = area.runs.map((run, r) => {
  let last = null
  return run.points.map(([x, z, w], i) => {
    const n = node(x, z, { run: r, w, i, left: run.points.length - 1 - i })
    if (last) join(last, n, [last.p, n.p], 'run')
    return (last = n)
  })
})
const slopes = atlas(
  starts.flat().map((n) => ({ x: n.p[0], z: n.p[1], n })),
  32,
  () => 48,
)
for (const n of starts.flat()) {
  const { run, w, i, left, p } = n
  for (const { n: m, d } of near(p, left < 2 ? 30 : Math.min(15, w + 8)).slice(0, 4))
    if (open(p, m.p) || d < w) join(n, m, [p, m.p], 'link')
  for (const { n: m } of slopes.at(...p))
    if (m.run !== run && i % 2 === 0 && far(m.p, p) < Math.max(w, m.w)) join(n, m, [p, m.p], 'run')
}

/* ---------- where people want to go ---------- */
const NAME = { cable: 'Cable car', gondola: 'Gondola', chair: 'Chairlift', drag: 'Drag lift' },
  tail = (l) => l.pts.slice(l.mouth ?? 3), // a queue from its mouth on
  hubs = [
    ...trains.stations.map((s) => ({ name: s.name, kind: 'rail', mouths: [tail(s.lane)], foot: [] })),
    ...lifts.flatMap(({ kind, way, lanes, ends }) =>
      kind === 'cable'
        ? ends.map((e) => ({ name: way.name || NAME[kind], kind, mouths: [tail(e.lane)], foot: [] }))
        : [{ name: way.name || NAME[kind], kind, mouths: lanes.map(tail), foot: [[ends[0].x, ends[0].z]] }],
    ),
  ]
for (const h of hubs) {
  h.n = node(...h.mouths[0][0], { hub: h })
  // It may be joined to a street anywhere along the tail of its queue, and to a run that ends there.
  for (const lane of h.mouths)
    for (const p of lane) {
      const m = lane[0],
        list = [...near(p, 60), ...slopes.at(...p).map(({ n }) => ({ n, d: far(n.p, p) }))].filter(({ d }) => d < 60)
      for (const { n, d } of list.sort((a, b) => a.d - b.d).slice(0, 12)) {
        if (!open(n.p, p, 0.7) || (p !== m && !open(p, m, 0.7))) continue
        const q = p === m ? [n.p, m] : [n.p, p, m]
        n.ways.push({ p: q, long: Math.max(1, long(q)) + d * 0.5, kind: 'link', a: n, b: h.n })
        h.met = true
      }
    }
}
// Ways that the map does not show. In Lauterbrunnen the run ends in a meadow over the street, and the station stands across the lane that
// leads to its trains.
const LINKS = [
  [
    [-4619, -2818],
    [-4606, -2822],
    [-4588, -2820],
  ],
  [
    [-4554, -2832],
    [-4530, -2848],
    [-4511, -2853],
    [-4507, -2870],
    [-4506.4, -2887.4],
  ],
]
for (const p of LINKS) {
  const [n, m] = [p[0], p.at(-1)].map(
    (q) =>
      [...near(q, 12), ...[...slopes.at(...q).map((o) => o.n), ...hubs.map((h) => h.n)].map((n) => ({ n, d: far(n.p, q) }))]
        .filter((o) => o.d < 12)
        .sort((a, b) => a.d - b.d)[0]?.n,
  )
  if (n && m) {
    join(n, m, [n.p, ...p.slice(1, -1), m.p], 'link')
    if (m.hub) m.hub.met = true
  } else console.log(`a link at ${p[0]} joins nothing`)
}
for (const h of hubs) if (!h.met) console.log(`no road and no run comes to ${h.kind} ${h.name}`)
// The easiest ways from any of the `seeds`, which are places with what it costs to begin there. Climbing is slow work, and so is a road that does not fall.
const UP = 25,
  MOST = 2600
function reach(seeds) {
  const cost = new Map(),
    via = new Map(),
    done = new Set(),
    heap = []
  const push = (e) => {
    heap.push(e)
    for (let i = heap.length - 1, up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up)
      [heap[i], heap[up]] = [heap[up], heap[i]]
  }
  const pop = () => {
    const top = heap[0],
      last = heap.pop()
    if (!heap.length) return top
    heap[0] = last
    for (let i = 0; ;) {
      const k = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length).sort((a, b) => heap[a][0] - heap[b][0])[0]
      if (k === undefined || heap[k][0] >= heap[i][0]) return top
      ;[heap[i], heap[k]] = [heap[k], heap[i]]
      i = k
    }
  }
  for (const [n, c] of seeds) {
    cost.set(n, c)
    push([c, n])
  }
  while (heap.length) {
    const [c, n] = pop()
    if (done.has(n) || c > MOST) continue
    done.add(n)
    if (n.hub && !seeds.some(([s]) => s === n)) continue
    for (const w of n.ways) {
      const to = w.a === n ? w.b : w.a,
        fall = ((n.y ??= height(...n.p)) - (to.y ??= height(...to.p))) / w.long,
        k = c + w.long * (fall < 0 ? 1 + UP * Math.min(0.5, -fall) : fall < 0.02 ? 1.3 : 1) * (w.kind === 'link' ? 1.5 : 1)
      if (k < (cost.get(to) ?? 1e9)) {
        cost.set(to, k)
        via.set(to, [n, w])
        push([k, to])
      }
    }
  }
  return { cost, via }
}
const routes = [],
  cuts = [], // the straight ways of `trim`, which have to be cleared as well
  taken = new Set()
// Where streets meet, a way often runs past the corner and comes back, because the lines of the map meet a few metres beside it. Nobody
// who skis could follow that, so the way goes straight on there, as long as nothing stands in between.
function trim(points) {
  const p = even(points, 3),
    out = [p[0]]
  for (let i = 0; i < p.length - 1;) {
    let j = Math.min(p.length - 1, i + 10)
    // An end stays joined to what it was joined to.
    const straight = (j) =>
      long(p.slice(i, j + 1)) > 1.3 * far(p[i], p[j]) &&
      open(p[i], p[j], AWAY) &&
      even([p[i], p[j]], 1).every((q) => coverAt(...q) !== COVER.building)
    while (j > i + 1 && !(i && j < p.length - 1 && straight(j))) j--
    if (j > i + 1) cuts.push([p[i], p[j]])
    out.push(p[j])
    i = j
  }
  return out
}
// Keeps the best ways from somewhere to at most `most` of the places that `good` likes.
function goOn(name, seeds, most, good = () => true) {
  const { cost, via } = reach(seeds),
    first = new Set(seeds.map(([n]) => n)),
    found = hubs
      .filter((h) => cost.has(h.n) && !first.has(h.n))
      .sort((a, b) => cost.get(a.n) - cost.get(b.n))
      .map((h) => {
        const ways = []
        let from = h.n
        for (; via.has(from); from = via.get(from)[0]) ways.unshift(via.get(from))
        const points = [from.p],
          up = ways.reduce((s, [n, w]) => s + Math.max(0, (w.a === n ? w.b : w.a).y - n.y), 0)
        for (const [n, w] of ways) points.push(...(w.a === n ? w.p : [...w.p].reverse()).slice(1))
        return { h, ways, points, up, long: long(points) }
      })
      .filter((r) => r.up <= 15 && r.ways.some(([, w]) => w.kind !== 'run') && good(r))
      .filter((r, i, all) => all.findIndex((o) => o.h.name === r.h.name) === i)
      .slice(0, most)
  for (const { h, ways, points, up } of found) {
    for (const [, w] of ways) taken.add(w)
    const line = even(trim(points), 6),
      drop = height(...line[0]) - height(...line.at(-1))
    routes.push({ to: h.name, kind: h.kind, long: Math.round(long(line)), points: line })
    console.log(
      `${(name || '?').padEnd(36)} → ${h.kind} ${h.name}: ${Math.round(long(line))} m, ${Math.round(drop)} m down, ${Math.round(up)} m up`,
    )
  }
  return found.length
}
for (const list of starts) {
  const end = list.at(-1),
    { name, number } = area.runs[end.run]
  // Only where no other run goes on.
  if (starts.some((o) => o !== list && o.some((n) => n.i < o.length - 4 && far(n.p, end.p) < n.w + 8))) continue
  // Somebody who looks ahead leaves the run a little before it ends.
  const seeds = list.slice(-20).map((n) => [n, far(n.p, end.p) * 0.6]),
    here = hubs.filter((h) => [...h.foot, ...h.mouths.flat()].some((p) => far(p, end.p) < 45))
  // Where it ends at a lift, somebody may still want to go down into the village and home.
  if (here.length)
    goOn(name || number, seeds, 1, (r) => r.h.kind === 'rail' && !here.includes(r.h) && r.long > 150 && r.long < 1500)
  else if (!goOn(name || number, seeds, 3)) console.log(`no way on from ${name || number || 'a run'} at ${end.p.map(Math.round)}`)
}
// And from the trains to the lifts.
for (const h of hubs)
  if (h.kind === 'rail') {
    for (const o of near(h.n.p, 45)) if (open(o.n.p, h.n.p, 0.7)) join(o.n, h.n, [o.n.p, h.n.p], 'link')
    goOn(`station ${h.name}`, [[h.n, 0]], 2, (r) => r.h.kind !== 'rail' && r.long > 60 && r.long < 1200)
  }

/* ---------- which roads are cleared, and how high they are ---------- */
const middleOf = (e) => e.p[e.p.length >> 1],
  centres = [
    ...hubs.map((h) => h.n.p),
    ...area.runs.flatMap((r) => [r.points.at(-1)]),
    ...area.places.filter((p) => ['village', 'hamlet', 'town'].includes(p.kind)).map((p) => [p.x, p.z]),
  ],
  close = (p, r) => centres.some((c) => far(c, p) < r),
  busy = new Set([...taken].map((w) => w.street).filter(Boolean)),
  HIGH = 500, // over this, in the height of the game, a track is only a path
  wide = atlas(dots(area.runs, 2), 32, (p) => p.w + 8),
  // How deep inside a run a place is, in metres.
  onRun = (x, z) => wide.at(x, z).reduce((m, p) => Math.max(m, p.w - Math.hypot(p.x - x, p.z - z)), -99)
// The rails, wherever they are not in a tunnel. A road goes over them, and not through the snow that lies beside them.
const rails = atlas(
  area.rail.lines.flatMap(({ points: q }) =>
    q.slice(1).flatMap(([x, y, z, t], i) => {
      const [a, b, c, u] = q[i],
        n = Math.ceil(Math.hypot(x - a, z - c))
      if (t || u) return []
      return Array.from({ length: n }, (_, k) => ({
        x: a + ((x - a) * k) / n,
        y: b + ((y - b) * k) / n,
        z: c + ((z - c) * k) / n,
      }))
    }),
  ),
  16,
  () => 5,
)
// How high the snow is over the rails where a road crosses them, or nothing.
const crossing = (x, z) => {
  const away = (r) => Math.hypot(r.x - x, r.z - z),
    o = rails.at(x, z).reduce((m, r) => (!m || away(r) < away(m) ? r : m), null)
  return o && away(o) < 5 && Math.abs(o.y - survey(x, z)) < 1.5 ? o.y + 0.2 : undefined
}
// How steep the ground is across a road, or along it. A road that cannot be cut into such a slope would leave a scar in the rock.
const steep = (p, i) => {
  const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]],
    l = far(a, b) || 1,
    [u, v] = [((b[1] - a[1]) / l) * 4, (-(b[0] - a[0]) / l) * 4],
    [x, z] = p[i]
  return Math.max(Math.abs(survey(x + u, z + v) - survey(x - u, z - v)) / 8, Math.abs(survey(...a) - survey(...b)) / l)
}
const roads = []
// Cuts a road where it cannot stay, and works out its heights: the survey's, without its bumps, and never more than a metre off.
function clear(p, w, flags) {
  // Where it goes over rails its points are closer together, or it would sink between them and leave the rails above the snow.
  const rough = even(p, 6),
    fine = rough.some((a) => rails.at(...a).some((r) => Math.hypot(r.x - a[0], r.z - a[1]) < 9)),
    q = fine ? even(p, 2) : rough,
    route = flags & ROUTE,
    bad = rough.map((_, i) => steep(rough, i) > 0.45),
    scar = rough.filter((_, i) => !route && bad[i] && [1, 2].some((k) => bad[i - k] && bad[i + 2 - k])),
    gone = q.map((a) => onRun(...a) > 3 || scar.some((b) => far(a, b) < 3))
  const pieces = [[]]
  q.forEach((a, i) => (gone[i] ? pieces.push([]) : pieces.at(-1).push(a)))
  for (const part of pieces) {
    if (part.length < 2 || (!route && long(part) < 12)) continue
    const over = part.map((a) => crossing(...a)),
      own = part.map((a, i) => over[i] ?? height(...a))
    // A bridge is not in the survey, so the road goes straight from one bank to the other.
    const wet = part.map(([x, z]) => [-8, 0, 8].some((u) => [-8, 0, 8].some((v) => coverAt(x + u, z + v) === COVER.water)))
    let bridge = false
    for (let i = 1; i < part.length - 1; i++) {
      if (!wet[i]) continue
      let j = i
      while (j < part.length - 1 && wet[j]) j++
      const [a, b] = [i - 1, j]
      for (let k = i; k < j; k++) own[k] = Math.max(own[k], own[a] + ((own[b] - own[a]) * (k - a)) / (b - a))
      bridge = true
      i = j
    }
    const y = smooth(
      own.map((v) => [v]),
      6,
    ).map(([v], i) => over[i] ?? Math.max(own[i] - 1, Math.min(own[i] + 1, v)))
    roads.push({ w, points: part.map(([x, z], i) => [x, y[i], z]), flags: flags | (bridge ? BRIDGE : 0) })
  }
}
for (const street of new Set(nodes.flatMap((n) => n.ways.map((w) => w.street)).filter(Boolean))) {
  const m = middleOf(street),
    route = busy.has(street)
  if (!route) {
    if (!close(m, 700) && !(street.wide > 3.2 && close(m, 1300))) continue
    if (street.wide < 2.6 && survey(...m) > HIGH) continue
  }
  clear(street.p, Math.max(2.4, Math.min(4, street.wide / 2 + 0.7)), route ? ROUTE : 0)
}
for (const w of taken) if (w.kind === 'link') clear(w.p, 2.6, LINK | ROUTE)
for (const p of cuts) clear(p, 2.6, LINK | ROUTE)
console.log(`${cuts.length} corners cut`)

const bytes = zlib.deflateSync(JSON.stringify(packRoads({ roads, routes })), { level: 9 })
fs.writeFileSync(path.join(dir, 'roads.bin'), bytes)
console.log(
  `${roads.length} roads, ${Math.round(roads.reduce((s, r) => s + long(r.points.map(([x, , z]) => [x, z])), 0) / 1000)} km, ${routes.length} routes, ${bytes.length} bytes`,
)
