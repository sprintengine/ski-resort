// The shape of the model that you choose a mountain from: true copies of the mountains, as carved blocks on a table. This works out
// where every stroke of paint goes. It runs in a worker, so that the title never stands still, and relief.js does the painting.

const GAP = 0.13 // between two blocks, whose longer sides are 1 long
const FOOT = 0.05 // how much of a block is under its lowest ground
const ROUND = 0.09 // the radius of the corners of a block
const TABLE = 1.22,
  THICK = 0.06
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
// Turns the stored heights of a mountain into a block that stands at `x` on the table.
export function block({ id, per, cols, rows, wide: broad, tall, heights, top }, x) {
  const raw = Uint8Array.from(atob(heights), (c) => c.charCodeAt(0)),
    H = Float32Array.from(new Uint16Array(raw.buffer), (v) => FOOT + (v / 65535) * tall),
    n = cols,
    half = broad / 2,
    at = (G) => (px, pz) => {
      const u = clamp(((px - x + half) / broad) * (n - 1), 0, n - 1.001),
        v = clamp((pz + 0.5) * (rows - 1), 0, rows - 1.001),
        i = u | 0,
        j = v | 0,
        a = j * n + i
      return mix(mix(G[a], G[a + 1], u - i), mix(G[a + n], G[a + n + 1], u - i), v - j)
    }
  // The same ground without its detail, which is what tells a hollow from a ridge.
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
  const height = at(H),
    peak = H.reduce((a, b) => Math.max(a, b)),
    summit = H.indexOf(peak),
    spot = (u, v) => [x - half + u, height(x - half + u, v - 0.5), v - 0.5]
  return {
    id,
    x,
    half,
    peak,
    height,
    wide: at(wide),
    top: spot(top[0] / per, top[1] / per),
    label: spot(((summit % n) / n) * broad, summit / n / rows),
  }
}
// How far a spot is outside a block, or less than nothing when it is inside.
const outside = (b, x, z) => {
  const u = Math.abs(x - b.x) - b.half + ROUND,
    v = Math.abs(z) - 0.5 + ROUND
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - ROUND
}
// How far along a ray it is to the first ground of a block, or nothing if the ray goes past it.
export function hit(b, from, way) {
  let near = 0,
    far = 1e9
  const low = [b.x - b.half, 0, -0.5],
    high = [b.x + b.half, b.peak + 0.01, 0.5]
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
  RUNS = ['#2f62d6', '#e0352a', '#1d1730'].map(hex),
  TREES = ['#4f7480', '#3c5a78', '#2f4270', '#5f7f86'].map(hex),
  WOOD = ['#4d4296', '#463b8b', '#564aa2', '#40367f'].map(hex)
export const ROSE = 8 // the number of ways round in which the skyline is known
// How steeply you look up from a spot to the skyline, each way round. The sun is hidden when it is lower than that.
function skyline(blocks, x, y, z, out) {
  for (let k = 0; k < ROSE; k++) {
    const c = Math.cos((k / ROSE) * 2 * Math.PI),
      s = Math.sin((k / ROSE) * 2 * Math.PI)
    let most = 0
    for (let d = 0.012; d < 0.9; d *= 1.32) {
      const u = x + c * d,
        v = z + s * d
      for (const b of blocks) if (Math.abs(u - b.x) < b.half && Math.abs(v) < 0.5) most = Math.max(most, (b.height(u, v) - y) / d)
    }
    out.push(most)
  }
}
// The numbers that the light needs to know about each point, and how many there are of each. A point is the corner of a surface or
// the middle of a stroke. `dir` is half of the stroke, `size` is its length, its breadth, a number of its own and how much it covers,
// and `more` is the wider ground (x and z) and how much of a hollow it is. `paint` is a colour, and how much of it hides the snow.
export const LAYOUT = { at: 3, dir: 3, size: 4, n: 3, more: 4, horA: 4, horB: 4, paint: 4 }
function pot(blocks) {
  const data = Object.fromEntries(Object.keys(LAYOUT).map((k) => [k, []])),
    sky = []
  let count = 0
  return {
    add(p, { dir = [0, 0, 0], size = [0, 0, 0, 1], n = [0, 1, 0], more = [n[0], n[2], 0, 0], paint = [0, 0, 0, 0] }) {
      sky.length = 0
      skyline(blocks, ...p, sky)
      const point = { at: p, dir, size, n, more, paint, horA: sky.slice(0, 4), horB: sky.slice(4) }
      for (const k in data) data[k].push(...point[k])
      return count++
    },
    done: (index) => ({
      count,
      index: index && Uint32Array.from(index),
      ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, new Float32Array(v)])),
    }),
  }
}
// What the ground of a block is like at a spot: which way it faces, which way it falls, and how much of a hollow it is.
function ground(b, x, z, e = 0.008) {
  const slope = (h, e) => [(h(x - e, z) - h(x + e, z)) / 2 / e, (h(x, z - e) - h(x, z + e)) / 2 / e],
    [u, v] = slope(b.height, e),
    [p, q] = slope(b.wide, 0.03),
    l = Math.hypot(u, 1, v),
    m = Math.hypot(p, 1, q),
    y = b.height(x, z)
  return {
    p: [x, y, z],
    n: [u / l, 1 / l, v / l],
    fall: [u, -(u * u + v * v), v],
    steep: Math.hypot(u, v),
    more: [p / m, q / m, clamp((y - b.wide(x, z)) * 28, -1, 1), 0],
  }
}
const along = (d, l) => {
  const k = l / 2 / (Math.hypot(...d) || 1)
  return d.map((v) => v * k)
}
// The outline of a block from above, as a point and the way out of the block for each part of the way round.
const outline = (b, f) => {
  let k = 0,
    d = (((f % 1) + 1) % 1) * (4 * b.half + 2 - 8 * ROUND + 2 * Math.PI * ROUND)
  const bend = (Math.PI / 2) * ROUND,
    sides = [2 * b.half, 1].map((l) => l - 2 * ROUND)
  while (k < 3 && d > sides[k % 2] + bend) d -= sides[k++ % 2] + bend
  const side = sides[k % 2],
    a = clamp((d - side) / ROUND, 0, Math.PI / 2),
    u = Math.min(d, side) - side / 2 + Math.sin(a) * ROUND,
    v = (k % 2 ? b.half : 0.5) - ROUND + Math.cos(a) * ROUND,
    turn = (x, z) =>
      [
        [x, z],
        [z, -x],
        [-x, -z],
        [-z, x],
      ][k],
    [x, z] = turn(u, v),
    [nx, nz] = turn(Math.sin(a), Math.cos(a))
  return { x: b.x + x, z, nx, nz }
}

function carved(blocks, b) {
  const paint = pot(blocks),
    index = [],
    N = 170
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      // The corners of the square are pulled in to the round corners of the block.
      let x = (i / N - 0.5) * 2 * b.half,
        z = j / N - 0.5
      const u = Math.abs(x) - b.half + ROUND,
        v = Math.abs(z) - 0.5 + ROUND,
        l = Math.hypot(u, v)
      if (u > 0 && v > 0 && l > ROUND) {
        x = Math.sign(x) * (b.half - ROUND + (u / l) * ROUND)
        z = Math.sign(z) * (0.5 - ROUND + (v / l) * ROUND)
      }
      const g = ground(b, b.x + x, z)
      paint.add(g.p, g)
      const k = j * (N + 1) + i
      if (i < N && j < N) index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2)
    }
  const M = 360
  for (let i = 0; i <= M; i++) {
    const { x, z, nx, nz } = outline(b, i / M),
      h = b.height(x, z)
    let k
    for (const y of [h, h - 0.02, 0]) k = paint.add([x, y, z], { n: [nx, 0, nz], paint: [...ROCKS[y ? 1 : 2], 1] })
    if (i < M) index.push(k - 2, k - 1, k + 1, k - 1, k + 2, k + 1, k - 1, k, k + 2, k, k + 3, k + 2)
  }
  return paint.done(index)
}

function strokes(blocks, b, { per, runs, lifts, rails, trees, houses }) {
  const paint = pot(blocks),
    to = (x, z) => [b.x - b.half + x / per, z / per - 0.5],
    list = (l) => Array.from({ length: l.length / 2 }, (_, i) => to(l[i * 2], l[i * 2 + 1]))
  // How thick the forest is, so that the snow under it is dark.
  const W = 50,
    wood = new Float32Array(W * W),
    forest = (x, z) => wood[clamp(((z + 0.5) * W) | 0, 0, W - 1) * W + clamp(((x - b.x + 0.5) * W) | 0, 0, W - 1)]
  for (const [x, z] of list(trees))
    wood[clamp(((z + 0.5) * W) | 0, 0, W - 1) * W + clamp(((x - b.x + 0.5) * W) | 0, 0, W - 1)] += 0.3
  // The ground: a few broad strokes, and then finer ones over them. They follow the way that the slope falls.
  for (const [many, long, broad, alpha] of [
    [2600, 0.075, 0.021, 0.95],
    [9000, 0.036, 0.0088, 0.92],
    [4600, 0.023, 0.0046, 0.85],
  ]) {
    const n = Math.ceil(Math.sqrt(many))
    for (let k = 0, all = n * n; k < all; k++) {
      const c = (k * 7919) % all,
        x = b.x - b.half + (((c % n) + rnd()) / n) * 2 * b.half,
        z = -0.5 + (Math.floor(c / n) + rnd()) / n
      if (outside(b, x, z) > -0.004) continue
      const g = ground(b, x, z),
        a = (noise(x * 9 + 7, z * 9) - 0.5) * 1.6 * ss(0.5, 0.1, g.steep) + (rnd() - 0.5) * 0.5,
        [u, , v] = Math.hypot(g.fall[0], g.fall[2]) > 0.01 ? g.fall : [1, 0, 0.3],
        d = [u * Math.cos(a) - v * Math.sin(a), 0, u * Math.sin(a) + v * Math.cos(a)],
        l = Math.hypot(d[0], d[2]),
        step = 0.008 / l
      d[1] = (b.height(x + d[0] * step, z + d[2] * step) - b.height(x - d[0] * step, z - d[2] * step)) / 2 / step
      const steep = ss(0.8, 1.5, g.steep),
        size = long * mix(1, 0.62, steep) * (0.6 + 0.7 * rnd()),
        reach = size / 2 / Math.hypot(...d)
      if (Math.max(outside(b, x + d[0] * reach, z + d[2] * reach), outside(b, x - d[0] * reach, z - d[2] * reach)) > 0.004)
        continue
      paint.add(g.p, {
        ...g,
        dir: along(d, size),
        size: [size, broad * (0.7 + 0.6 * rnd()), rnd(), alpha],
        paint: [...TREES[2], 0.5 * Math.min(1, forest(x, z)) * ss(1.1, 0.8, g.steep)],
      })
    }
  }
  // The sides, where the block was cut: bands of rock, with the snow lying over the edge of them.
  for (let k = 0; k < 2600; k++) {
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
  for (let k = 0; k < 900; k++) {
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
  const line = (l, each) => l.slice(1).forEach((p, i) => each(l[i], p))
  // The runs are drawn with a loaded brush, the railways with a thin one, and the lifts are drawn straight from post to post.
  for (const [c, ...l] of [...runs].sort((p, q) => (p[0] === 0 ? 0 : p[0]) - q[0]))
    line(list(l), (p, q) => {
      const x = (p[0] + q[0]) / 2,
        z = (p[1] + q[1]) / 2,
        g = ground(b, x, z),
        [s, e] = [above(p), above(q)],
        d = e.map((v, k) => v - s[k]),
        size = Math.hypot(...d) * 2.3,
        broad = runs.length < 20 ? 0.0115 : 0.0052
      paint.add([x, g.p[1] + 0.002, z], {
        ...g,
        dir: along(d, size),
        size: [size, broad * (0.8 + 0.4 * rnd()), rnd(), 0.96],
        paint: [...RUNS[c], 0.93],
      })
    })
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
  for (const l of rails) thread(list(l), 0.003, 0.0026, hex('#7a3b52'))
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
    const tall = (trees.length > 8000 ? 0.008 : 0.012) + 0.006 * rnd()
    upright(p, tall * 0.42, tall, tall * 0.55, [...TREES[(rnd() * 4) | 0], 0.94])
  }
  for (const l of lifts) {
    const posts = list(l)
    thread(posts, 0.014, 0.0017, hex('#2a2152'))
    if (runs.length < 20) posts.forEach((p, i) => i % 3 === 0 && upright(p, 0.007, 0.016, 0.0022, [...hex('#2a2152'), 2], -1))
  }
  // The houses, each with a roof of snow and a light in its window.
  const cosy = houses.length < 40 ? 1.2 : 0.8
  for (const p of list(houses)) {
    upright(p, 0.004 * cosy, 0.009 * cosy, 0.01 * cosy, [...hex('#5a3350'), 0.9], 0.98)
    upright(p, 0.0085 * cosy, 0.0035 * cosy, 0.011 * cosy, [...SNOW, 0.5], 0.98)
    upright(p, 0.004, 0.036, 0.036, [...hex('#ff8f3d'), 2], 0.035)
    upright(p, 0.0045 * cosy, 0.0062 * cosy, 0.0062 * cosy, [...hex('#ffd873'), 2], 0.99)
  }
  // A little cloud hangs about the mountain, and drifts while the table turns.
  for (const [u, v, y] of [
    [0.24, 0.3, 0.72],
    [0.7, 0.2, 0.8],
    [0.8, 0.62, 0.66],
  ])
    for (let k = 0; k < 34; k++) {
      const a = rnd() * 2 * Math.PI,
        f = Math.sqrt(rnd()),
        up = rnd() * (1 - f * f),
        size = 0.05 + 0.035 * rnd()
      paint.add(
        [b.x + (u * 2 - 1) * b.half + Math.cos(a) * f * 0.12, b.peak * y + 0.06 + up * 0.035, v - 0.5 + Math.sin(a) * f * 0.045],
        {
          n: [Math.cos(a) * f, 0.25 + up, Math.sin(a) * f],
          dir: along([1, 0.1 * (rnd() - 0.5), 0.2 * (rnd() - 0.5)], size),
          size: [size, 0.017 + 0.012 * rnd(), rnd(), 0.34],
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
  for (let k = 0; k < 3400; k++) {
    const r = TABLE * Math.sqrt(rnd()) * 0.985,
      a = rnd() * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)],
      size = 0.1 + 0.1 * rnd()
    if (blocks.some((b) => outside(b, c * r, s * r) < -0.02)) continue
    over.add([c * r, 0, s * r], {
      dir: along([-s, 0, c], Math.min(size, r)),
      size: [size, 0.012 + 0.014 * rnd(), rnd(), 0.8],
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
      paint: [...(lip ? hex('#8f7cc8') : WOOD[(rnd() * 4) | 0].map((v) => v * 0.9)), 1],
    })
  }
  return { surface: under.done(index), strokes: over.done() }
}

// Stands the mountains side by side.
export function lay(maps) {
  const all = maps.reduce((s, m) => s + m.wide + GAP, -GAP)
  return maps.map((m, i) =>
    block(
      m,
      maps.slice(0, i).reduce((s, m) => s + m.wide + GAP, m.wide / 2 - all / 2),
    ),
  )
}
export function carve(maps) {
  const blocks = lay(maps)
  return {
    table: table(blocks),
    mountains: blocks.map((b, i) => ({ surface: carved(blocks, b), strokes: strokes(blocks, b, maps[i]) })),
  }
}
async function answer() {
  const r = await fetch('relief.json')
  if (!r.ok) throw new Error(`relief.json ${r.status}`)
  const maps = await r.json(),
    made = carve(maps),
    parts = [made.table, ...made.mountains].flatMap((m) => [m.surface, m.strokes])
  postMessage(
    {
      maps: maps.map(({ id, per, cols, rows, wide, tall, heights, top }) => ({ id, per, cols, rows, wide, tall, heights, top })),
      made,
    },
    parts.flatMap((p) => Object.values(p).flatMap((v) => v?.buffer || [])),
  )
}
// The page hears nothing of a promise that fails in here, so it has to be told.
if (globalThis.WorkerGlobalScope) onmessage = () => answer().catch((e) => postMessage({ failed: e.message }))
