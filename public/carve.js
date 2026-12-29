// The shape of the model of a mountain, which stands on a table as a carved block. Wengen stands 1.7 times
// as high as it really is, so that its peaks tower as they do when you are there. The ground that you ski on is not changed. This works
// out where every stroke of paint goes. It runs in a worker, so that the title never stands still, and relief.js does the painting.

import { AREAS } from './areas.js'
const GAP = 0.13 // between two blocks
const FOOT = 0.05 // how much of a block is under its lowest ground
const ROUND = 0.09 // the radius of the corners of a block
export const TABLE = 1.62 // the radius of the table
const THICK = 0.07
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
let seed = 3
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const LATTICE = Float32Array.from({ length: 4096 }, rnd)
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v),
    p = (a, b) => LATTICE[((j + b) & 63) * 64 + ((i + a) & 63)]
  return mix(mix(p(0, 0), p(1, 0), s), mix(p(0, 1), p(1, 1), s), t)
}

/* ---------- the shape of a block ---------- */
// The stored heights of a mountain, and the same ground without its detail, which is what tells a hollow from a ridge.
function fieldsOf({ span, cols: n, rows, tall, heights }) {
  const raw = Uint8Array.from(atob(heights), (c) => c.charCodeAt(0)),
    H = Float32Array.from(new Uint16Array(raw.buffer), (v) => FOOT + (v / 65535) * tall * span)
  let wide = H
  for (let pass = 0; pass < 2; pass++)
    for (const step of [1, n]) {
      const from = wide
      wide = from.map((_, i) => {
        const place = step === 1 ? i % n : (i / n) | 0,
          most = (step === 1 ? n : rows) - 1
        let sum = 0
        for (let d = -5; d <= 5; d++) sum += from[i + (clamp(place + d, 0, most) - place) * step]
        return sum / 11
      })
    }
  return { H, wide }
}
// Turns them into a block that stands at `x` on the table. The worker sends its `fields` along, so that the page does not have to do it again.
export function block({ id, per, span, cols, rows, wide: ratio, top, sea, ...map }, x, z) {
  const broad = ratio * span,
    fields = map.fields || fieldsOf({ ...map, span, cols, rows }),
    { H, wide } = fields,
    n = cols,
    half = broad / 2,
    deep = span / 2,
    at = (G) => (px, pz) => {
      const u = clamp(((px - x + half) / broad) * (n - 1), 0, n - 1.001),
        v = clamp(((pz - z + deep) / span) * (rows - 1), 0, rows - 1.001),
        i = u | 0,
        j = v | 0,
        a = j * n + i
      return mix(mix(G[a], G[a + 1], u - i), mix(G[a + n], G[a + n + 1], u - i), v - j)
    }
  const height = at(H),
    peak = H.reduce((a, b) => Math.max(a, b)),
    spot = (u, v) => [x - half + u, height(x - half + u, z - deep + v), z - deep + v]
  return {
    id,
    x,
    z,
    half,
    deep,
    peak,
    fields,
    sea: sea === undefined ? -1 : FOOT + sea * map.tall * span,
    bare: id === 'home' ? 1.02 : 1.22, // how steep the ground is where snow no longer stays on it
    height,
    wide: at(wide),
    top: spot((top[0] / per) * span, (top[1] / per) * span),
  }
}
// Where a place of the real land is on its block.
export function onBlock(b, { x, z }) {
  const { model: m } = AREAS.find((a) => a.id === b.id),
    u = ((x - m.x) / m.size) * 2 * b.deep,
    v = ((z - m.z) / m.size) * 2 * b.deep,
    X = b.x + (m.turned ? b.half - u : u - b.half),
    Z = b.z + (m.turned ? b.deep - v : v - b.deep)
  return [X, b.height(X, Z), Z]
}
// The other way round: the place on the map that is at a spot of the block.
export function offBlock(b, X, Z) {
  const { model: m } = AREAS.find((a) => a.id === b.id),
    u = m.turned ? b.half - (X - b.x) : X - b.x + b.half,
    v = m.turned ? b.deep - (Z - b.z) : Z - b.z + b.deep
  return { x: m.x + (u / 2 / b.deep) * m.size, z: m.z + (v / 2 / b.deep) * m.size }
}
// How far a spot is outside a block, or less than nothing when it is inside.
const outside = (b, x, z) => {
  const u = Math.abs(x - b.x) - b.half + ROUND,
    v = Math.abs(z - b.z) - b.deep + ROUND
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - ROUND
}
// How far along a ray it is to the first ground of a block, or nothing if the ray goes past it.
export function hit(b, from, way) {
  let near = 0,
    far = 1e9
  const low = [b.x - b.half, 0, b.z - b.deep],
    high = [b.x + b.half, b.peak + 0.01, b.z + b.deep]
  for (let k = 0; k < 3; k++) {
    const d = Math.abs(way[k]) < 1e-9 ? 1e-9 : way[k],
      p = (low[k] - from[k]) / d,
      q = (high[k] - from[k]) / d
    near = Math.max(near, Math.min(p, q))
    far = Math.min(far, Math.max(p, q))
  }
  for (let t = near; t < far; t += 0.006) {
    const [x, y, z] = way.map((d, k) => from[k] + d * t)
    if (y <= b.height(x, z) && outside(b, x, z) <= 0) return t
  }
}

/* ---------- the paint ---------- */
const SNOW = hex('#fff0dd'),
  ROCKS = ['#8d6b8e', '#6a5490', '#4d4180', '#a9788c', '#57488c'].map(hex),
  RUNS = ['#2468ea', '#e02a22', '#17122c'].map(hex),
  EDGE = hex('#fff0da'), // the pale line on both sides of a run
  LIFTS = hex('#e8d3bd'),
  SEA = ['#3f5fae', '#35509c', '#4a6dba', '#2f4590'].map(hex),
  TREES = ['#4f7480', '#3c5a78', '#2f4270', '#5f7f86'].map(hex),
  WOOD = ['#2b2461', '#282159', '#302968', '#262055'].map(hex)
export const ROSE = 8 // the number of ways round in which the skyline is known
const WAYS = Array.from({ length: ROSE }, (_, k) => [Math.cos((k / ROSE) * 2 * Math.PI), Math.sin((k / ROSE) * 2 * Math.PI)])
// How steeply you look up from a spot to the skyline, each way round. The sun is hidden when it is lower than that.
function skyline(blocks, x, y, z, out, at = 0) {
  for (let k = 0; k < ROSE; k++) {
    const [c, s] = WAYS[k]
    let most = 0
    for (let d = 0.012; d < 0.9; d *= 1.32) {
      const u = x + c * d,
        v = z + s * d
      for (const b of blocks)
        if (Math.abs(u - b.x) < b.half && Math.abs(v - b.z) < b.deep) most = Math.max(most, (b.height(u, v) - y) / d)
    }
    out[at + k] = most
  }
}
// Most of the strokes lie on the ground of a block, so its skylines are worked out once on a grid, and each stroke blends the four round it.
// That is most of the work of a model, and it takes a fraction of the time this way.
const GRID = 0.0135, // from one to the next
  ON = 0.02 // how far above the ground or below it something still has the skyline of the ground
function skies(blocks, b) {
  const n = Math.ceil((2 * b.half) / GRID) + 1,
    m = Math.ceil((2 * b.deep) / GRID) + 1,
    all = new Float32Array(n * m * ROSE)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const x = b.x + ((i / (n - 1)) * 2 - 1) * b.half,
        z = b.z + ((j / (m - 1)) * 2 - 1) * b.deep
      skyline(blocks, x, b.height(x, z), z, all, (j * n + i) * ROSE)
    }
  // The answer says whether the spot is on this ground at all.
  return (x, y, z, out) => {
    const u = (((x - b.x) / b.half + 1) / 2) * (n - 1),
      v = (((z - b.z) / b.deep + 1) / 2) * (m - 1)
    if (u < 0 || v < 0 || u > n - 1 || v > m - 1 || Math.abs(y - b.height(x, z)) > ON) return false
    const i = Math.min(n - 2, u | 0),
      j = Math.min(m - 2, v | 0),
      at = (j * n + i) * ROSE,
      s = u - i,
      t = v - j
    for (let k = 0; k < ROSE; k++) out[k] = mix(mix(all[at + k], all[at + ROSE + k], s), mix(all[at + n * ROSE + k], all[at + (n + 1) * ROSE + k], s), t)
    return true
  }
}
// The numbers that the light needs to know about each point, and how many there are of each. A point is the corner of a surface or
// the middle of a stroke. `dir` is half of the stroke, `size` is its length, its breadth, a number of its own and how much it covers,
// and `more` is the wider ground (x and z) how much of a ridge it is, and how much of it is bare rock. `paint` is a colour, and how much of it hides the snow.
export const LAYOUT = { at: 3, dir: 3, size: 4, n: 3, more: 4, horA: 4, horB: 4, paint: 4 }
// `sky` knows the skylines of the ground, see skies.
function pot(blocks, sky) {
  const kinds = Object.entries(LAYOUT),
    data = Object.fromEntries(kinds.map(([k, n]) => [k, new Float32Array(4096 * n)])),
    seen = new Float32Array(ROSE)
  let count = 0,
    room = 4096
  return {
    add(p, { dir = [0, 0, 0], size = [0, 0, 0, 1], n = [0, 1, 0], more = [n[0], n[2], 0, 0], paint = [0, 0, 0, 0] }) {
      if (count === room) {
        room *= 2
        for (const [k, n] of kinds) {
          const old = data[k]
          data[k] = new Float32Array(room * n)
          data[k].set(old)
        }
      }
      if (!sky?.(...p, seen)) skyline(blocks, ...p, seen)
      data.at.set(p, count * 3)
      data.dir.set(dir, count * 3)
      data.size.set(size, count * 4)
      data.n.set(n, count * 3)
      data.more.set(more, count * 4)
      data.paint.set(paint, count * 4)
      for (let k = 0; k < 4; k++) {
        data.horA[count * 4 + k] = seen[k]
        data.horB[count * 4 + k] = seen[4 + k]
      }
      return count++
    },
    done: (index) => ({
      count,
      index: index && Uint32Array.from(index),
      ...Object.fromEntries(kinds.map(([k, n]) => [k, data[k].slice(0, count * n)])),
    }),
  }
}
// What the ground of a block is like at a spot: which way it faces, which way it falls, how much of a ridge it is, and how bare it is.
function ground(b, x, z, e = 0.006) {
  const slope = (h, e) => [(h(x - e, z) - h(x + e, z)) / 2 / e, (h(x, z - e) - h(x, z + e)) / 2 / e],
    [u, v] = slope(b.height, e),
    [p, q] = slope(b.wide, 0.03),
    l = Math.hypot(u, 1, v),
    m = Math.hypot(p, 1, q),
    y = b.height(x, z)
  return {
    ...(y <= b.sea && { paint: [...SEA[(rnd() * 4) | 0], 1] }),
    p: [x, y, z],
    n: [u / l, 1 / l, v / l],
    fall: [u, -(u * u + v * v), v],
    steep: Math.hypot(u, v),
    more: [p / m, q / m, clamp((y - b.wide(x, z)) * 24, -1, 1), ss(b.bare * 0.8, b.bare * 1.35, Math.hypot(u, v))],
  }
}
const along = (d, l) => {
  const k = l / 2 / (Math.hypot(...d) || 1)
  return d.map((v) => v * k)
}
// The outline of a block from above, as a point and the way out of the block for each part of the way round.
const outline = (b, f) => {
  let k = 0,
    d = (((f % 1) + 1) % 1) * (4 * b.half + 4 * b.deep - 8 * ROUND + 2 * Math.PI * ROUND)
  const bend = (Math.PI / 2) * ROUND,
    sides = [2 * b.half, 2 * b.deep].map((l) => l - 2 * ROUND)
  while (k < 3 && d > sides[k % 2] + bend) d -= sides[k++ % 2] + bend
  const side = sides[k % 2],
    a = clamp((d - side) / ROUND, 0, Math.PI / 2),
    u = Math.min(d, side) - side / 2 + Math.sin(a) * ROUND,
    v = (k % 2 ? b.half : b.deep) - ROUND + Math.cos(a) * ROUND,
    turn = (x, z) =>
      [
        [x, z],
        [z, -x],
        [-x, -z],
        [-z, x],
      ][k],
    [x, z] = turn(u, v),
    [nx, nz] = turn(Math.sin(a), Math.cos(a))
  return { x: b.x + x, z: b.z + z, nx, nz }
}

function carved(blocks, b, sky) {
  const paint = pot(blocks, sky),
    index = [],
    N = Math.round(170 * Math.sqrt(4 * b.half * b.deep))
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      // The corners of the square are pulled in to the round corners of the block.
      let x = (i / N - 0.5) * 2 * b.half,
        z = (j / N - 0.5) * 2 * b.deep
      const u = Math.abs(x) - b.half + ROUND,
        v = Math.abs(z) - b.deep + ROUND,
        l = Math.hypot(u, v)
      if (u > 0 && v > 0 && l > ROUND) {
        x = Math.sign(x) * (b.half - ROUND + (u / l) * ROUND)
        z = Math.sign(z) * (b.deep - ROUND + (v / l) * ROUND)
      }
      const g = ground(b, b.x + x, b.z + z)
      paint.add(g.p, g)
      const k = j * (N + 1) + i
      if (i < N && j < N) index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2)
    }
  const M = 480
  for (let i = 0; i <= M; i++) {
    const { x, z, nx, nz } = outline(b, i / M),
      h = b.height(x, z)
    let k
    for (const y of [h, h - 0.02, 0]) k = paint.add([x, y, z], { n: [nx, 0, nz], paint: [...ROCKS[y ? 1 : 2], 1] })
    if (i < M) index.push(k - 2, k - 1, k + 1, k - 1, k + 2, k + 1, k - 1, k, k + 2, k, k + 3, k + 2)
  }
  return paint.done(index)
}

// `paint` has a number that says how much of the colour hides the snow. Above 1 it says what else it is: a part of a run, with a bit for
// each place to start that it can be skied to from, the light of a window, or something that no light falls on.
export const RUN = 1.1,
  BITS = 1024,
  LAMP = 1.9
export const runOf = (bits) => RUN + (bits / BITS) * 0.3
// `leads` is from facts/<id>.json, see tools/facts.js.
function strokes(blocks, b, sky, { per, runs, lifts, rails, trees, houses }, leads = []) {
  const paint = pot(blocks, sky),
    area = 4 * b.half * b.deep,
    big = area > 1.5, // a big country has finer strokes and smaller trees
    long = 2 * b.deep,
    to = (x, z) => [b.x - b.half + (x / per) * long, b.z - b.deep + (z / per) * long],
    list = (l) => Array.from({ length: l.length / 2 }, (_, i) => to(l[i * 2], l[i * 2 + 1]))
  // How thick the forest is, so that the snow under it is dark.
  const W = 70,
    wood = new Float32Array(W * W),
    cell = (x, z) =>
      clamp((((z - b.z) / long + 0.5) * W) | 0, 0, W - 1) * W + clamp((((x - b.x) / long + 0.5) * W) | 0, 0, W - 1),
    forest = (x, z) => wood[cell(x, z)]
  for (const p of list(trees)) wood[cell(...p)] += 0.35
  // The ground: a few broad strokes, and then finer ones over them. They follow the way that the slope falls.
  for (const [many, length, broad, alpha] of [
    [2600 * area, 0.07, 0.019, 0.95],
    [(big ? 11000 : 9000) * area, big ? 0.03 : 0.036, big ? 0.0068 : 0.0085, 0.92],
    [(big ? 8000 : 5000) * area, big ? 0.018 : 0.023, big ? 0.0034 : 0.0044, 0.88],
  ]) {
    const n = Math.ceil(Math.sqrt(many))
    for (let k = 0, all = n * n; k < all; k++) {
      const c = (k * 7919) % all,
        x = b.x - b.half + (((c % n) + rnd()) / n) * 2 * b.half,
        z = b.z - b.deep + ((Math.floor(c / n) + rnd()) / n) * long
      if (outside(b, x, z) > -0.004) continue
      const g = ground(b, x, z),
        a = (noise(x * 9 + 7, z * 9) - 0.5) * 1.6 * ss(0.5, 0.1, g.steep) + (rnd() - 0.5) * 0.5,
        [u, , v] = Math.hypot(g.fall[0], g.fall[2]) > 0.01 ? g.fall : [1, 0, 0.3],
        d = [u * Math.cos(a) - v * Math.sin(a), 0, u * Math.sin(a) + v * Math.cos(a)],
        l = Math.hypot(d[0], d[2]),
        step = 0.008 / l
      d[1] = (b.height(x + d[0] * step, z + d[2] * step) - b.height(x - d[0] * step, z - d[2] * step)) / 2 / step
      const steep = ss(0.8, 1.5, g.steep),
        size = length * mix(1, 0.62, steep) * (0.6 + 0.7 * rnd()),
        reach = size / 2 / Math.hypot(...d)
      if (Math.max(outside(b, x + d[0] * reach, z + d[2] * reach), outside(b, x - d[0] * reach, z - d[2] * reach)) > 0.004)
        continue
      paint.add(g.p, {
        ...g,
        dir: along(d, size),
        size: [size, broad * (0.7 + 0.6 * rnd()), rnd(), alpha],
        paint: g.paint || [...TREES[2], 0.5 * Math.min(1, forest(x, z)) * ss(1.1, 0.8, g.steep)],
      })
    }
  }
  // The sides, where the block was cut: bands of rock, with the snow lying over the edge of them.
  for (let k = 0; k < 2600 * area; k++) {
    const { x, z, nx, nz } = outline(b, rnd()),
      h = b.height(x, z),
      y = h * (1 - rnd() ** 1.15),
      band = Math.floor((y + 0.035 * noise((x + z) * 5, (x - z) * 5) + 0.01 * rnd()) * 38),
      size = 0.05 + 0.05 * rnd(),
      tilt = (noise((x - z) * 6 + 20, y * 9) - 0.5) * 0.5
    paint.add([x, y, z], {
      n: [nx, 0.1, nz],
      dir: along([nz, tilt, -nx], size),
      size: [size, 0.008 + 0.01 * rnd(), rnd(), 0.95],
      paint: [...ROCKS[(((band * 7) % 5) + 5) % 5].map((v) => v * mix(0.62, 1, ss(0, 0.13, y))), 1],
    })
  }
  for (let k = 0; k < 900 * area; k++) {
    const f = rnd(),
      { x, z, nx, nz } = outline(b, f),
      next = outline(b, f + 0.003),
      g = ground(b, x - nx * 0.004, z - nz * 0.004)
    paint.add([x, g.p[1] - 0.003 * rnd(), z], {
      ...g,
      dir: along([next.x - x, b.height(next.x, next.z) - b.height(x, z), next.z - z], 0.034),
      size: [0.034, 0.005 + 0.004 * rnd(), rnd(), 0.95],
    })
  }
  const above = ([x, z], up = 0) => [x, b.height(x, z) + up, z]
  const line = (l, each) => l.slice(1).forEach((p, i) => each(l[i], p, i))
  const thread = (l, up, broad, colour) =>
    line(l, (p, q) => {
      const [s, e] = [above(p, up), above(q, up)],
        d = e.map((v, k) => v - s[k]),
        size = Math.hypot(...d) * 1.15
      paint.add(
        s.map((v, k) => (v + e[k]) / 2),
        { dir: along(d, size), size: [size, broad, 0.5, -1], paint: [...colour, 2] },
      )
    })
  for (const l of rails) thread(list(l), 0.003, 0.0017, hex('#6d3350'))
  // A tree is one upright stroke. The ones at the back are painted first, whichever side that is, because they are all as dark.
  const upright = ([x, z], up, tall, broad, colour, alpha = 1) => {
    const g = ground(b, x, z)
    paint.add([x, g.p[1] + up, z], {
      ...g,
      n: [g.n[0] * 0.5, 0.6, g.n[2] * 0.5],
      dir: [0, tall / 2, 0],
      size: [tall, broad, rnd(), alpha],
      paint: colour,
    })
  }
  for (const p of list(trees)) {
    if (outside(b, ...p) > -0.012) continue
    // In a big country one tree stands for a clump of them.
    for (let k = 0; k < (big ? 2 : 1); k++) {
      const tall = (big ? 0.0062 : 0.012) + (big ? 0.004 : 0.006) * rnd(),
        q = k ? p.map((v) => v + (rnd() - 0.5) * 0.02) : p
      if (outside(b, ...q) < -0.008) upright(q, tall * 0.42, tall, tall * 0.55, [...TREES[(rnd() * 4) | 0], 0.94])
    }
  }
  // The runs are drawn with a loaded brush, the railways with a thin one, and the lifts are drawn straight from post to post. Each run has
  // a pale edge, so that it can be told from the rock and from the shadows, and no tree covers it.
  const drawn = [...runs]
      .map(([c, ...l], i) => {
        const from = []
        for (let k = 0; k < (leads[i]?.length || 0); k += 2) for (let n = leads[i][k + 1]; n; n--) from.push(leads[i][k])
        return { c, pts: list(l), from }
      })
      .sort((p, q) => p.c - q.c),
    broad = big ? 0.0076 : 0.0108
  for (const [wide, colour] of [
    [1.75, () => EDGE],
    [1, (c) => RUNS[c]],
  ])
    for (const { c, pts, from } of drawn)
      line(pts, (p, q, i) => {
        const x = (p[0] + q[0]) / 2,
          z = (p[1] + q[1]) / 2,
          g = ground(b, x, z),
          [s, e] = [above(p), above(q)],
          d = e.map((v, k) => v - s[k]),
          size = Math.hypot(...d) * 2.3
        paint.add([x, g.p[1] + 0.002, z], {
          ...g,
          dir: along(d, size),
          size: [size, broad * wide * (0.85 + 0.3 * rnd()), rnd(), wide > 1 ? 0.62 : 0.97],
          paint: [...colour(c), runOf(from[i] || 0)],
        })
      })
  for (const l of lifts) {
    const posts = list(l)
    thread(posts, big ? 0.009 : 0.014, big ? 0.0012 : 0.0019, LIFTS)
    if (!big) posts.forEach((p, i) => i % 3 === 0 && upright(p, 0.007, 0.016, 0.0022, [...LIFTS, 2], -1))
    for (const p of [posts[0], posts.at(-1)]) upright(p, big ? 0.009 : 0.014, 0.0075, 0.0075, [...LIFTS, 2], 0.98)
  }
  // The houses, each with a roof of snow and a light in its window.
  const cosy = big ? 0.72 : 1.2
  for (const p of list(houses)) {
    upright(p, 0.004 * cosy, 0.009 * cosy, 0.01 * cosy, [...hex('#5a3350'), 0.9], 0.98)
    upright(p, 0.0085 * cosy, 0.0035 * cosy, 0.011 * cosy, [...SNOW, 0.5], 0.98)
    upright(p, 0.004, 0.036, 0.036, [...hex('#ff8f3d'), LAMP], 0.035)
    upright(p, 0.0045 * cosy, 0.0062 * cosy, 0.0062 * cosy, [...hex('#ffd873'), LAMP], 0.99)
  }
  // A little cloud hangs about the mountain, and drifts while the table turns.
  for (const [u, v, y] of [
    [0.24, 0.3, 0.72],
    [0.7, 0.2, 0.8],
    [0.8, 0.62, 0.66],
  ])
    for (let k = 0; k < 60; k++) {
      const a = rnd() * 2 * Math.PI,
        f = Math.sqrt(rnd()),
        up = rnd() * (1 - f * f),
        size = 0.032 + 0.03 * rnd()
      paint.add(
        [
          b.x + (u * 2 - 1) * b.half + Math.cos(a) * f * 0.12,
          b.peak * y + 0.04 + up * 0.035,
          b.z - b.deep + v * long + Math.sin(a) * f * 0.045,
        ],
        {
          n: [Math.cos(a) * f, 0.25 + up, Math.sin(a) * f],
          dir: along([1, 0.1 * (rnd() - 0.5), 0.2 * (rnd() - 0.5)], size),
          size: [size, 0.02 + 0.016 * rnd(), rnd(), 0.32],
          paint: [1, 1, 1, 3 + u],
        },
      )
    }
  return paint.done()
}

function table(blocks) {
  const under = pot(blocks),
    over = pot(blocks),
    index = [],
    R = 36,
    A = 150,
    turn = (i) => [Math.cos((i / A) * 2 * Math.PI), Math.sin((i / A) * 2 * Math.PI)]
  for (let r = 0; r <= R; r++)
    for (let i = 0; i <= A; i++) {
      const [c, s] = turn(i),
        k = under.add([(c * TABLE * r) / R, 0, (s * TABLE * r) / R], { paint: [...WOOD[1], 1] })
      if (r && i < A) index.push(k - A - 1, k - A, k, k, k - A, k + 1)
    }
  for (let i = 0; i <= A; i++) {
    const [c, s] = turn(i)
    let k
    for (const y of [0, -THICK]) k = under.add([c * TABLE, y, s * TABLE], { n: [c, 0, s], paint: [...WOOD[y ? 3 : 1], 1] })
    if (i < A) index.push(k - 1, k + 1, k, k, k + 1, k + 2)
  }
  // It was painted while it was turning, so the strokes run round it.
  for (let k = 0; k < 3000; k++) {
    const r = TABLE * Math.sqrt(rnd()) * 0.985,
      a = rnd() * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)],
      size = 0.1 + 0.1 * rnd()
    if (blocks.some((b) => outside(b, c * r, s * r) < -0.02)) continue
    over.add([c * r, 0, s * r], {
      dir: along([-s, 0, c], Math.min(size, r)),
      size: [size, 0.012 + 0.014 * rnd(), rnd(), 0.6],
      paint: [...WOOD[(rnd() * 4) | 0], 1],
    })
  }
  for (let k = 0; k < 900; k++) {
    const a = rnd() * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)],
      lip = k > 600
    over.add([c * TABLE, lip ? -0.002 : -THICK * rnd(), s * TABLE], {
      n: lip ? [c * 0.6, 0.8, s * 0.6] : [c, 0, s],
      dir: along([-s, 0, c], 0.12),
      size: [0.12, lip ? 0.008 : 0.014 + 0.012 * rnd(), rnd(), 0.9],
      paint: [...(lip ? hex('#5b4f9c') : WOOD[(rnd() * 4) | 0].map((v) => v * 0.9)), 1],
    })
  }
  return { surface: under.done(index), strokes: over.done() }
}

// Stands the mountains side by side with their front edges in line, or on a tall screen one behind the other. The game asks for one at a time.
export function lay(maps, tall) {
  const front = Math.max(...maps.map((m) => m.span)) / 2,
    long = (m) => (tall ? m.span : m.wide * m.span),
    all = maps.reduce((s, m) => s + long(m) + GAP, -GAP)
  let from = -all / 2
  return maps.map((m) => {
    const mid = from + long(m) / 2
    from += long(m) + GAP
    return tall ? block(m, 0, -mid) : block(m, mid, front - m.span / 2)
  })
}
export function carve(maps, tall, facts = {}) {
  const blocks = lay(maps, tall)
  return {
    table: table(blocks),
    mountains: blocks.map((b, i) => {
      const sky = skies(blocks, b)
      return { surface: carved(blocks, b, sky), strokes: strokes(blocks, b, sky, maps[i], facts.leads), fields: b.fields }
    }),
  }
}
// `lights` asks for what lights the runs up that begin at a place. A map has nothing to light up.
async function answer({ id, tall, lights, text }) {
  const read = async () => {
    if (text) return JSON.parse(text) // the globe had it already
    const r = await fetch(`relief/${id}.json`)
    if (!r.ok) throw new Error(`relief/${id}.json ${r.status}`)
    return r.json()
  }
  // Without the facts the model only loses that.
  const facts = lights
      ? await fetch(`facts/${id}.json`)
          .then((r) => (r.ok ? r.json() : {}))
          .catch(() => ({}))
      : {},
    maps = [await read()],
    made = carve(maps, tall, facts),
    fields = made.mountains.map((m) => m.fields),
    parts = [...[made.table, ...made.mountains].flatMap((m) => [m.surface, m.strokes]), ...fields]
  postMessage(
    {
      maps: maps.map(({ runs, lifts, rails, trees, houses, heights, ...m }, i) => ({ ...m, fields: fields[i] })), // what the page needs to know where the ground is
      made,
      tall,
    },
    parts.flatMap((p) => Object.values(p).flatMap((v) => v?.buffer || [])),
  )
}
// The page hears nothing of a promise that fails in here, so it has to be told.
if (globalThis.WorkerGlobalScope) onmessage = ({ data }) => answer(data).catch((e) => postMessage({ failed: e.message }))
