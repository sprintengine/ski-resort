// Adds what OpenStreetMap does not say about a glacier: the last stage of the railway that goes up to it, the way down that people ski,
// and the crevasses. It writes them into public/<area>/area.json, and the way down into public/relief/<area>.json. Run it with
//   node tools/glacier.js wengen
// after the area has been made, and before the tools of step 8. Whatever it wrote before is replaced, so it can be run again.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { COVER } from '../public/unpack.js'
import { distance } from '../public/crevasse.js'
import { chunks, openArea } from './open.js'

const { abs, atan2, ceil, cos, exp, floor, hypot, max, min, round, sin } = Math
const GLACIERS = {
  wengen: {
    // The Jungfrau railway goes through the Eiger and the Mönch in one long tunnel. Nobody sees it, so its bends are only roughly
    // where they are. The real station is inside the rock. This one stands outside, where people come out onto the snow.
    rail: {
      line: { name: 'Jungfraubahn, tunnel', kind: 'rack' },
      from: 'Eigergletscher',
      through: [[1500, -480], [2450, -420], [3080, 380], [2650, 1100], [1900, 1700], [1470, 2250], [1540, 2480]],
      out: [[1655, 2566], [1700, 2580], [1745, 2595], [1790, 2610], [1840, 2627]], // over the snow
      station: { name: 'Jungfraujoch', x: 1790, z: 2610, face: [1810, 2700] }, // the glacier is on that side
      y: 2265,
    },
    // By way of the Jungfraufirn, as the ski tours go from the Jungfraujoch towards the Konkordiaplatz.
    down: { name: 'Aletsch Glacier', colour: 'red', by: [[1790, 2650], [2350, 4300], [4850, 6790]] },
    // Where people are set down, and what has to stay whole round it.
    keep: [[1760, 2700, 190]],
  },
}
const CLEAR = 24, // metres from the middle of the way down to the nearest crevasse
  STEP = 8, // metres from one place to the next while the way is looked for
  SQUARE = 34 // metres. In each square there is one crevasse at the most
const tidy = (v, n = 1) => +v.toFixed(n)

// Always the same numbers, so that the crevasses do not move when this is run again.
const chance = (a, b, c = 0) => {
  const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return v - floor(v)
}
// The easiest way over the snow between two places: down wherever there is a slope, and round whatever is steep or broken.
function easiest(height, broken, [ax, az], [bx, bz]) {
  const pad = 700,
    [x0, z0] = [min(ax, bx) - pad, min(az, bz) - pad],
    [w, h] = [ceil((max(ax, bx) + pad - x0) / STEP), ceil((max(az, bz) + pad - z0) / STEP)],
    y = Float32Array.from({ length: w * h }, (_, i) => height(x0 + (i % w) * STEP, z0 + floor(i / w) * STEP)),
    bad = Float32Array.from({ length: w * h }, (_, i) => broken(x0 + (i % w) * STEP, z0 + floor(i / w) * STEP)),
    cost = new Float64Array(w * h).fill(Infinity),
    came = new Int32Array(w * h).fill(-1),
    name = (x, z) => round((z - z0) / STEP) * w + round((x - x0) / STEP),
    goal = name(bx, bz),
    heap = [[0, name(ax, az)]]
  cost[heap[0][1]] = 0
  const push = (e) => {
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
  while (heap.length) {
    const [c, i] = pop()
    if (i === goal) break
    if (c > cost[i]) continue
    const [u, v] = [i % w, floor(i / w)]
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
      const [p, q] = [u + a, v + b]
      if (p < 0 || q < 0 || p >= w || q >= h) continue
      const j = q * w + p,
        far = hypot(a, b) * STEP,
        falls = (y[i] - y[j]) / far,
        // An even slope of 7 in a hundred is enough to glide. Less is slow, up is work, and more than 45 is steep.
        next = c + far * (1 + 14 * max(0, 0.07 - falls) + 60 * max(0, -falls) + 30 * max(0, falls - 0.45) + bad[j])
      if (next < cost[j]) push([(cost[j] = next), j]), (came[j] = i)
    }
  }
  const out = []
  for (let i = goal; i >= 0; i = came[i]) out.unshift([x0 + (i % w) * STEP, z0 + floor(i / w) * STEP])
  return out
}
// Takes the corners out of a line, and puts a point every `every` metres.
export function smoothed(line, every, soft = 70) {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const whole = far.at(-1),
    n = round(whole / every)
  return Array.from({ length: n + 1 }, (_, k) => {
    const d = (whole * k) / n,
      wide = min(soft, d + 1, whole - d + 1) // the ends stay where they are
    let [x, z, s] = [0, 0, 0]
    line.forEach((p, i) => {
      const w = exp(-(((far[i] - d) / wide) ** 2) * 2)
      x += p[0] * w
      z += p[1] * w
      s += w
    })
    return [x / s, z / s]
  })
}

export async function glacier(id, folder) {
  const opened = await openArea(id, folder),
    { about, dir } = opened,
    { rail, down, keep } = GLACIERS[id],
    at = await chunks(opened, ({ height, cover, x, z }) => ({ height, on: (u, v) => cover[min(255, floor((v - z) / 2)) * 256 + min(255, floor((u - x) / 2))] === COVER.glacier })),
    height = (x, z) => at(x, z).height(x, z),
    glacial = (x, z) => at(x, z).on(x, z),
    edge = [about.west + 60, about.west + about.columns * 512 - 60, about.north + 60, about.north + about.rows * 512 - 60],
    inside = (x, z) => x > edge[0] && x < edge[1] && z > edge[2] && z < edge[3],
    held = new Map(),
    // The shape of the ice without its cracks, on squares of 8 m.
    even = (x, z) => {
      const [i, j] = [round(x / 8), round(z / 8)],
        key = i * 100000 + j
      if (!held.has(key)) {
        let s = 0
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s += height((i + a) * 8, (j + b) * 8)
        held.set(key, s / 25)
      }
      return held.get(key)
    },
    // How broken the survey says the ice is: how far it is from an even slope, in metres.
    rough = (x, z) => {
      let s = 0
      for (const [a, b] of [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, 7], [7, -7], [-7, -7]]) s += abs(height(x + a, z + b) - (height(x + a - 9, z + b) + height(x + a + 9, z + b) + height(x + a, z + b - 9) + height(x + a, z + b + 9)) / 4)
      return s / 9
    }
  // The railway.
  about.rail.lines = about.rail.lines.filter((l) => l.name !== rail.line.name)
  about.rail.stations = about.rail.stations.filter((s) => s.name !== rail.station.name)
  const foot = about.rail.stations.find((s) => s.name === rail.from),
    points = [[foot.x, foot.y, foot.z, 1]],
    all = [...rail.through.map((p) => [...p, 1]), ...rail.out.map((p) => [...p, 0])],
    long = [[foot.x, foot.z], ...all].reduce((s, p, i, q) => s + (i && hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1])), 0)
  let [x, z, gone] = [foot.x, foot.z, 0]
  for (const [u, v, dark] of all) {
    const d = hypot(u - x, v - z),
      n = ceil(d / 12)
    for (let k = 1; k <= n; k++) {
      const y = min(rail.y, foot.y + ((rail.y - foot.y) * (gone + (d * k) / n)) / (long - 260))
      points.push([tidy(x + ((u - x) * k) / n), tidy(y), tidy(z + ((v - z) * k) / n), dark])
    }
    ;[x, z, gone] = [u, v, gone + d]
  }
  about.rail.lines.push({ ...rail.line, points })
  about.rail.stations.push({ ...rail.station, y: rail.y })

  // The way down.
  const broken = (x, z) => (glacial(x, z) ? 0 : 6) + 7 * max(0, rough(x, z) - 0.12),
    legs = down.by.slice(1).map((to, i) => easiest(even, broken, down.by[i], to)),
    way = smoothed(legs.flatMap((l, i) => l.slice(i ? 1 : 0)), 12)
  about.downs = [{ number: '', name: down.name, colour: down.colour, points: way.map(([x, z]) => [tidy(x), tidy(z), 12]) }]

  // The crevasses. They open across the way that the ice flows, where the survey shows it broken and where it bends over a step.
  const course = way.flat(),
    cracks = [],
    near = new Map(),
    cell = (x, z) => `${floor(x / 64)} ${floor(z / 64)}`,
    beside = (x, z) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => near.get(cell(x + a * 64, z + b * 64)) || [])),
    others = [...opened.place.starts, ...(await import('../public/drops.js')).DROPS[id]],
    free = (x, z) =>
      inside(x, z) &&
      glacial(x, z) &&
      keep.every(([a, b, r]) => hypot(x - a, z - b) > r) &&
      others.every((o) => hypot(x - o.x, z - o.z) > 90) &&
      distance(course, x, z) > CLEAR
  const [i0, i1] = [floor((about.west + about.first * 512) / SQUARE), ceil(edge[1] / SQUARE)]
  for (let j = floor(edge[2] / SQUARE); j <= edge[3] / SQUARE; j++)
    for (let i = i0; i <= i1; i++) {
      const [x, z] = [(i + 0.2 + 0.6 * chance(i, j)) * SQUARE, (j + 0.2 + 0.6 * chance(i, j, 1)) * SQUARE]
      if (!inside(x, z) || !glacial(x, z)) continue
      const u = (even(x - 24, z) - even(x + 24, z)) / 48,
        v = (even(x, z - 24) - even(x, z + 24)) / 48,
        slope = hypot(u, v)
      if (slope < 0.04 || slope > 0.62) continue
      const [fx, fz] = [u / slope, v / slope],
        falls = (d) => (even(x + fx * (d - 24), z + fz * (d - 24)) - even(x + fx * (d + 24), z + fz * (d + 24))) / 48,
        bends = falls(32) - falls(-32), // steeper below than above, so the ice is pulled apart
        // Most of them are where people ski, because each one has to be loaded.
        likely = (0.05 + 1.5 * max(0, rough(x, z) - 0.08) + 2 * max(0, bends)) * (distance(course, x, z) < 450 ? 1 : 0.22)
      if (chance(i, j, 2) > likely) continue
      const half = 14 + 34 * chance(i, j, 3) ** 1.5,
        bow = (chance(i, j, 4) - 0.35) * half * 0.35, // the middle flows faster than the sides
        turn = (chance(i, j, 5) - 0.5) * 0.5,
        [c, s] = [cos(turn), sin(turn)],
        [ax, az] = [-fz * c - fx * s, fx * c - fz * s],
        line = [-1, -0.5, 0, 0.5, 1].flatMap((t) => {
          const off = bow * (1 - t * t) + (chance(i + t, j, 6) - 0.5) * 2.4
          return [round(x + ax * half * t + fx * off), round(z + az * half * t + fz * off)]
        })
      let ok = true
      for (let k = 0; ok && k < line.length; k += 2) ok = free(line[k], line[k + 1])
      // Between two of them there is room to stand.
      for (const o of ok ? beside(x, z) : []) {
        for (let k = 0; ok && k < line.length; k += 2) ok = distance(o.line, line[k], line[k + 1]) > 17 && distance(line, o.line[k], o.line[k + 1]) > 17
        if (!ok) break
      }
      if (!ok) continue
      const crack = { line, wide: tidy(4.4 + 3.4 * chance(i, j, 7)), deep: tidy(9 + 6 * chance(i, j, 8)) }
      cracks.push(crack)
      for (let k = 0; k < line.length; k += 4) {
        const key = cell(line[k], line[k + 1])
        near.set(key, [...(near.get(key) || []), crack])
      }
    }
  about.crevasses = cracks.map(({ line, wide, deep }) => [wide, deep, ...line.map((v, i) => (i < 2 ? v : v - line[i - 2]))])
  return { about, dir, way, height, place: opened.place }
}
// The way down on the small copy of the mountain, in its whole numbers.
function drawn(relief, { model: { x, z, size, turned } }, way) {
  const { per, wide } = relief,
    line = way
      .filter((_, i) => i % 6 === 0 || i === way.length - 1)
      .map(([a, b]) => [((a - x) / size) * per, ((b - z) / size) * per])
      .map((p) => (turned ? [wide * per - p[0], per - p[1]] : p))
  return line.flat().map(round)
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const id = process.argv[2],
    { about, dir, way, height, place } = await glacier(id),
    { ways, ...kept } = about,
    file = fileURLToPath(new URL(`../public/relief/${id}.json`, import.meta.url)),
    relief = JSON.parse(fs.readFileSync(file)),
    colour = ['blue', 'red', 'black'].indexOf(about.downs[0].colour),
    ys = way.map((p) => height(...p))
  fs.writeFileSync(path.join(dir, 'area.json'), JSON.stringify(kept))
  relief.runs = [...relief.runs.slice(0, relief.groomed ?? relief.runs.length), [colour, ...drawn(relief, place, way)]]
  relief.groomed = relief.runs.length - 1 // so many of them are pistes
  fs.writeFileSync(file, JSON.stringify(relief))
  let up = 0,
    flat = 0
  ys.forEach((y, i) => i && ((up += max(0, y - ys[i - 1])), (flat += ys[i - 1] - y < 0.04 * 12 ? 12 : 0)))
  console.log(`${about.downs[0].name}: ${way.length * 12} m, from ${round(ys[0] + about.base)} to ${round(ys.at(-1) + about.base)} m. It climbs ${round(up)} m, and ${flat} m are nearly flat.`)
  console.log(`${about.crevasses.length} crevasses, ${JSON.stringify(about.crevasses).length} bytes`)
}
