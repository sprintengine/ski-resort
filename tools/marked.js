// Finds a way down from every place where a lift or a train sets people down and no run begins, and writes it into public/<area>/area.json as `marked`. The game
// puts a signpost and orange flags there, see public/marked.js. Run it with
//   node tools/marked.js <area>
// after tools/ways.js, or without a name for every area. Whatever it wrote before is replaced, so it can be run again.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'
import './asked.js'
import { AREAS } from '../public/areas.js'
import { apart, unpackVillage } from '../public/houses.js'
import { drifts } from '../public/maps.js'
import { stone } from '../public/stone.js'
import { COVER, SIZE } from '../public/unpack.js'
import { smoothed } from './glacier.js'
import { chunks, openArea } from './open.js'
import { rooms } from './rooms.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math
const FAR = 60, // metres from the edge of the nearest run, or of a way to it. Whoever is nearer can see it
  LONG = 70, // metres of a run that have to be left where the way comes to it
  LEAST = 60, // metres that a lift goes up, or it is only for practice and nobody needs to be shown the way
  STEP = 8, // metres from one place to the next while the way is looked for
  ROUND = 2600, // metres round the top in which it is looked for
  TRIES = 16,
  EASY = 0.6, // how steep it may be before it is avoided,
  LOOSE = [14, 32], // metres round the top in which it does not matter what is painted as rock. The second is only for where there is no other way, and then it may also climb a little
  STEEP = [0.95, 1.15] // and how steep it is at the most. The second is only for where there is no other way
const WIDER = [[STEEP[0], 700, LOOSE[0]], [STEEP[0], ROUND, LOOSE[0]], [STEEP[1], 700, LOOSE[0]], [STEEP[1], ROUND, LOOSE[0]], [STEEP[1], ROUND, LOOSE[1]]] // where it looks, one after another
const BLOTCHES = drifts()
const tidy = (v, n = 1) => +v.toFixed(n)

// The nearest a place comes to any of these lines, less half their width.
function off(lines, x, z) {
  let least = Infinity
  for (const q of lines)
    for (let i = 1; i < q.length; i++) {
      const [ax, az, w = 4] = q[i - 1],
        [dx, dz] = [q[i][0] - ax, q[i][1] - az],
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      least = min(least, hypot(x - ax - dx * t, z - az - dz * t) - w)
    }
  return least
}

// The easiest way from a place to any of the goals, or null. `goal(x, z)` gives what is there, and `ground(x, z)` how much more a metre costs, or Infinity.
function search(height, ground, blocked, goal, [sx, sz], steepest, around, loose) {
  const n = 2 * round(around / STEP) + 1,
    m = (n - 1) / 2,
    x = (i) => sx + ((i % n) - m) * STEP,
    z = (i) => sz + (floor(i / n) - m) * STEP,
    cost = new Float64Array(n * n).fill(Infinity),
    came = new Int32Array(n * n).fill(-1),
    dear = new Float32Array(n * n).fill(-1),
    ys = new Float32Array(n * n).fill(NaN),
    y = (i) => (Number.isNaN(ys[i]) ? (ys[i] = height(x(i), z(i))) : ys[i]),
    d = (i) => (dear[i] < 0 ? (dear[i] = ground(x(i), z(i))) : dear[i]),
    first = m * n + m,
    heap = [[0, first]],
    push = (e) => {
      let i = heap.push(e) - 1
      while (i && heap[(i - 1) >> 1][0] > heap[i][0]) ([heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]), (i = (i - 1) >> 1)
    },
    pop = () => {
      const top = heap[0],
        last = heap.pop()
      if (heap.length) {
        heap[0] = last
        for (let i = 0; ;) {
          let k = i
          for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[k][0]) k = j
          if (k === i) break
          ;[heap[i], heap[k]] = [heap[k], heap[i]]
          i = k
        }
      }
      return top
    }
  cost[first] = 0
  while (heap.length) {
    const [c, i] = pop()
    if (c > cost[i]) continue
    const found = goal(x(i), z(i), y(i))
    if (found) {
      const line = []
      for (let k = i; k >= 0; k = came[k]) line.unshift([x(k), z(k)])
      return { line, found }
    }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
      const [p, q] = [(i % n) + a, floor(i / n) + b]
      if (p < 0 || q < 0 || p >= n || q >= n) continue
      const j = q * n + p
      // The first steps lead out of the station, whatever is there.
      const near = hypot(p - m, q - m) * STEP < loose,
        worse = d(j)
      if (worse === Infinity && !near) continue
      const far = hypot(a, b) * STEP,
        falls = (y(i) - y(j)) / far
      if (falls < (loose === LOOSE[1] ? -0.4 : near ? -0.2 : -0.1) || falls > steepest) continue
      // Nor may anything be in the way between the two.
      if (!near && far > STEP && blocked((x(i) + x(j)) / 2, (z(i) + z(j)) / 2)) continue
      const next = c + far * (1 + 10 * max(0, 0.08 - falls) + 90 * max(0, -falls) + 25 * max(0, falls - EASY) + (near ? min(worse, 3) : worse))
      if (next < cost[j]) push([(cost[j] = next), j]), (came[j] = i)
    }
  }
  return null
}

export async function marked(id, folder, say = () => {}) {
  const opened = await openArea(id, folder),
    { about, dir, maps, place } = opened,
    out = []
  // On the glacier people have found the way already.
  for (const r of about.lifts.length ? about.downs || [] : []) out.push({ name: r.name, points: r.points })
  const { guided } = await import('../test/guided.js')
  const { list, lifts, trains, boxes, pads, level } = rooms(about, maps, place.stops),
    { houses } = unpackVillage(JSON.parse(zlib.inflateSync(opened.read('village.bin')))),
    runs = about.runs.map((r) => r.points),
    links = Object.values(about.ways?.links || {}).map((l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]])),
    lines = [...runs, ...links, ...out.map((o) => o.points)],
    called = ({ ends }) => about.lifts.find((l) => [l.points[0], l.points.at(-1)].every(([x, , z]) => ends.some((e) => hypot(e.x - x, e.z - z) < 30)))?.name || '',
    tops = lifts.filter(({ ends }) => ends[1].off && abs(ends[1].top - ends[0].top) > LEAST).map((l) => ({ from: l.ends[1].off.to, gaze: l.ends[1].off.gaze, of: called(l) || l.kind })),
    lost = tops.filter((t) => off(lines, ...t.from) > FAR)
  if (lost.length) {
    const { west, north } = about,
      wanted = new Set(lost.flatMap(({ from: [x, z] }) => {
        const all = [],
          k = ceil(ROUND / SIZE) + 1,
          [c, r] = [floor((x - west) / SIZE), floor((z - north) / SIZE)]
        for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) all.push(`${c + i}_${r + j}`)
        return all
      })),
      at = await chunks(opened, (c) => {
        const trees = new Map()
        for (let i = 0; i < c.trees.length; i += 5) {
          for (const [a, b] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) {
            const k = floor((c.trees[i] + a) / 2) * 1e5 + floor((c.trees[i + 2] + b) / 2)
            trees.set(k, (trees.get(k) || 0) + 1)
          }
        }
        return { ...c, trees }
      }, wanted),
      raw = (x, z) => at(x, z).height(x, z),
      measured = (x, z) => level(x, z, raw(x, z)),
      // The heights on a net of 2 m round the top, because most questions are about the same places again.
      net = { x: 0, z: 0, n: ROUND + 41, y: new Float32Array((ROUND + 41) ** 2) },
      height = (x, z) => {
        const [i, j] = [(x - net.x) / 2, (z - net.z) / 2]
        if (i % 1 || j % 1 || i < 0 || j < 0 || i >= net.n || j >= net.n) return measured(x, z)
        const k = j * net.n + i
        return (net.y[k] ||= measured(x, z))
      },
      cover = (x, z) => {
        const c = at(x, z)
        return c.cover[max(0, min(255, floor((z - c.z) / 2))) * 256 + max(0, min(255, floor((x - c.x) / 2)))]
      },
      steep = (x, z, e = 4) => hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e),
      // What is painted as rock is rock, and nobody can ski over it. See public/stone.js.
      normal = (x, z) => {
        const u = (height(x - 2, z) - height(x + 2, z)) / 4,
          v = (height(x, z - 2) - height(x, z + 2)) / 4,
          l = 1 / hypot(u, 1, v)
        return [u * l, l, v * l]
      },
      rock = stone({ height, normal, piste: () => 0 }, BLOTCHES, true),
      edge = [west + about.first * SIZE + 80, west + about.columns * SIZE - 80, north + 80, north + about.rows * SIZE - 80],
      solid = [...boxes.filter((b) => b.stops), ...houses],
      halls = new Map(),
      built = (x, z) => (halls.get(floor(x / 64) * 1e5 + floor(z / 64)) || []).some((b) => apart(b, x, z) < 3),
      treed = (x, z) => at(x, z).trees.get(floor(x / 2) * 1e5 + floor(z / 2)) || 0,
      blocked = (x, z, steepest) => steep(x, z) > steepest || rock(x, z) || treed(x, z) > 0 || built(x, z),
      ground = (x, z, steepest) => {
        if (x < edge[0] || x > edge[1] || z < edge[2] || z > edge[3]) return Infinity
        const s = steep(x, z)
        if (s > steepest || rock(x, z) || built(x, z)) return Infinity
        const c = cover(x, z)
        if (c === COVER.building || c === COVER.water || c === COVER.rail) return Infinity
        // It stays away from the edge of whatever is much steeper, so that a turn that goes wide does not end in the air.
        let wall = 0
        for (const [a, b] of [[14, 0], [-14, 0], [0, 14], [0, -14]]) wall = max(wall, steep(x + a, z + b))
        let rocks = 0
        for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 8], [-8, 8], [8, -8], [-8, -8]]) if (s > 0.35 && rock(x + a, z + b)) rocks++
        let trees = 6 * treed(x, z)
        for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) trees += treed(x + a, z + b)
        return 30 * max(0, s - EASY) + 14 * max(0, wall - 0.8) + 9 * rocks + 3 * trees + (c === COVER.forest ? 0.8 : 0)
      },
      // The runs that can be joined, on squares.
      cells = new Map(),
      joins = (x, z, y, from) => {
        for (const e of cells.get(floor(x / 16) * 1e5 + floor(z / 16)) || []) if (hypot(e.x - x, e.z - z) < 13 && height(e.x, e.z) < y + 3 && height(e.x, e.z) < from - (e.of.run ? 0 : 25)) return e.of
        return null
      },
      put = (x, z, of) => {
        const k = floor(x / 16) * 1e5 + floor(z / 16)
        for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) cells.set(k + a * 1e5 + b, [...(cells.get(k + a * 1e5 + b) || []), { x, z, of }])
      }
    for (const b of solid) {
      const reach = hypot(b.w, b.d) / 2 + 3
      for (let i = floor((b.x - reach) / 64); i <= floor((b.x + reach) / 64); i++)
        for (let j = floor((b.z - reach) / 64); j <= floor((b.z + reach) / 64); j++) halls.set(i * 1e5 + j, [...(halls.get(i * 1e5 + j) || []), b])
    }
    for (const r of about.runs) {
      let left = 0
      for (let i = r.points.length - 1; i > 0; i--) {
        left += hypot(r.points[i][0] - r.points[i - 1][0], r.points[i][1] - r.points[i - 1][1])
        if (left > LONG) put(r.points[i - 1][0], r.points[i - 1][1], { run: r })
      }
    }
    for (const l of lifts) put(l.ends[0].x, l.ends[0].z, { lift: l })
    for (const s of trains.stations) put(s.x, s.z, { station: s })
    for (const { from, gaze, of } of lost) {
      Object.assign(net, { x: from[0] - ROUND - 40, z: from[1] - ROUND - 40 })
      net.y.fill(0)
      if (out.some((o) => hypot(o.points[0][0] - from[0], o.points[0][1] - from[1]) < 90)) continue
      const top = height(...from),
        goal = (x, z, y) => hypot(x - from[0], z - from[1]) > 50 && joins(x, z, y, top)
      // Somebody skis down it, and where they fall or get stuck the next way keeps away from there.
      const bad = []
      const once = (f) => {
        const known = new Map()
        return (x, z, steepest) => {
          const k = (round((x - net.x) / 2) * 1e4 + round((z - net.z) / 2)) * 2 + (steepest === STEEP[0] ? 0 : 1)
          if (!known.has(k)) known.set(k, f(x, z, steepest))
          return known.get(k)
        }
      },
        [costs, bars] = [once(ground), once(blocked)]
      let way, line, ends
      for (let k = 0; k < TRIES; k++) {
        let steepest = STEEP[0],
          loose = LOOSE[0]
        const cost = (x, z) => costs(x, z, steepest) + bad.reduce((s, b) => s + 40 * max(0, 1 - hypot(b.x - x, b.z - z) / 24), 0)
        for (const [slope, around, out] of WIDER) {
          steepest = slope
          if ((way = search(height, cost, (x, z) => bars(x, z, steepest), goal, from, slope, around, (loose = out)))) break
        }
        if (!way) break
        // As round as it can be without going over anything steep.
        const worst = (l) => max(...l.flatMap((p, i) => (i ? [p, [(p[0] + l[i - 1][0]) / 2, (p[1] + l[i - 1][1]) / 2]] : [p])).map(([x, z]) => (hypot(x - from[0], z - from[1]) < loose ? 0 : ground(x, z, steepest))))
        for (const soft of [45, 25, 14, 9, 6]) if (worst((line = smoothed(way.line, 10, soft))) < Infinity) break
        line = line.map((p) => p.map((v) => tidy(v))) // as they are written down
        ends = await guided(line)
        // And once more by itself, because the ground remembers what has been loaded for the ways before, and the test comes to it afresh.
        if (!ends.why) ends = JSON.parse(spawnSync(process.execPath, [fileURLToPath(new URL('guide.js', import.meta.url)), id], { input: JSON.stringify(line), encoding: 'utf8' }).stdout)
        if (!ends.why) break
        bad.push(ends)
      }
      if (!way || ends.why) {
        say(`${id}: no way down from ${of}${way ? `, ${ends.why} at ${round(ends.x)}, ${round(ends.z)}` : ''}`)
        continue
      }
      const { run, lift, station } = way.found
      out.push({ name: run ? run.name || run.number : lift ? called(lift) : station.name, kind: run ? undefined : lift?.kind || 'rail', of, gaze, points: line })
    }
    for (const o of out) if (o.of) o.sign = signed(o, height, list, houses, lifts.flatMap((l) => l.ends))
  }
  for (const o of out) if (!o.of) {
    const near = new Set()
    for (const [x, z] of o.points.slice(0, 8)) for (const a of [-60, 0, 60]) for (const b of [-60, 0, 60]) near.add(`${floor((x + a - about.west) / SIZE)}_${floor((z + b - about.north) / SIZE)}`)
    const at = await chunks(opened, (c) => c.height, near)
    o.sign = signed(o, (x, z) => level(x, z, at(x, z)(x, z)), list, houses, lifts.flatMap((l) => l.ends))
  }
  return {
    dir,
    marked: out.map(({ name, kind, of, points, sign }) => ({
      name,
      kind,
      of,
      long: round(points.reduce((s, p, i) => s + (i && hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])), 0)),
      sign,
      points: points.map(([x, z]) => [tidy(x), tidy(z)]),
    })),
  }
}
// A place for the board where it can be read from the top: beside the first metres of the way, or in front of whoever gets off there if the way goes off behind
// something. `way` is where its arrow points, as in public/boards.js.
function signed({ points: q, gaze = 0 }, height, rooms, houses, ends) {
  let best = null,
    least = Infinity
  const [x0, z0] = q[0],
    eye = height(x0, z0) + 2,
    at = (d) => {
      let i = 0
      while (i < q.length - 2 && d > hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1])) d -= hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i++][1])
      const l = hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) || 1
      return [q[i][0] + ((q[i + 1][0] - q[i][0]) * d) / l, q[i][1] + ((q[i + 1][1] - q[i][1]) * d) / l]
    }
  const attempt = (x, z, cost, way) => {
    const a = atan2(x - x0, z - z0), // whoever stands at the top looks straight at it
      sides = [-2.6, 0, 2.6].map((u) => [x + cos(a) * u, z - sin(a) * u]),
      y = sides.map((p) => height(...p)),
      leans = max(...y) - min(...y)
    if (cost + 8 * leans >= least || leans > 2.4 || abs(y[1] + 2 - eye) > 12) return
    if (rooms.some((r) => (r.under === undefined || r.under < y[1] + 6) && sides.some((p) => apart(r, ...p) < 2)) || houses.some((h) => sides.some((p) => apart(h, ...p) < 2))) return
    // Nothing may stand between, and nor may the snow.
    for (const k of [0.2, 0.4, 0.6, 0.8, 1]) {
      const [u, v] = [x0 + (x - x0) * k, z0 + (z - z0) * k]
      if (houses.some((h) => apart(h, u, v) < 1) || ends.some((e) => hypot(e.x - u, e.z - v) < 9)) return
      if (k < 1 && height(u, v) > eye + (y[1] + 2 - eye) * k) return
    }
    least = cost + 8 * leans
    best = { x: tidy(x), y: tidy(y[1]), z: tidy(z), a: tidy(a, 3), way: way(a) }
  }
  for (let d = 14; d <= 70; d += 4)
    for (const o of [6, 7.5, 9, 12])
      for (const side of [-1, 1]) {
        const [px, pz] = at(d),
          [nx, nz] = at(d + 12),
          b = atan2(nx - px, nz - pz)
        attempt(px + cos(b) * o * side, pz - sin(b) * o * side, abs(d - 26) + o * 2, () => 0)
      }
  if (best) return best
  const [gx, gz] = at(50)
  for (let t = -1.2; t <= 1.2; t += 0.1)
    for (let d = 12; d <= 34; d += 3)
      attempt(x0 + sin(gaze + t) * d, z0 + cos(gaze + t) * d, 20 * abs(t) + abs(d - 18), (a) => {
        const turn = atan2(gx - x0, gz - z0) - a,
          left = atan2(sin(turn), cos(turn))
        return left > 0.45 ? -1 : left < -0.45 ? 1 : 0
      })
  return best || undefined
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const asked = process.argv.slice(2)
  // The ground of the tests is that of one place, so each has a process of its own.
  if (asked.length !== 1) {
    const all = AREAS.filter((a) => a.data && !a.wild && (!asked.length || asked.includes(a.id)))
    for (const { id } of all) spawnSync(process.execPath, [fileURLToPath(import.meta.url), id], { stdio: 'inherit' })
  } else {
    const [id] = asked,
      { marked: list, dir } = await marked(id, undefined, console.log),
      file = path.join(dir, 'area.json'),
      about = JSON.parse(fs.readFileSync(file, 'utf8')),
      had = !!about.marked
    if (list.length) about.marked = list
    else delete about.marked
    if (list.length || had) fs.writeFileSync(file, JSON.stringify(about))
    for (const m of list) console.log(`${id}: from ${m.of || 'the top'} to ${m.name || '?'}, ${m.long} m${m.sign ? '' : ', and no room for a sign'}`)
  }
}
