// The first mountain: its heights, its runs and its trees. A worker makes it, and workers cannot find three.js, so nothing
// here may need that.
import { area } from './areas.js'
import { press, trail } from './apron.js'
import { frozenBy } from './frost.js'
import { glaze } from './glaze.js'
import { apart } from './houses.js'
import { solidity } from './solids.js'
export const S = area().size, // how many heights lie along each side of the ground that is kept ready
  HALF = S / 2,
  CELL = area().cell // metres from one of them to the next
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  ss = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1)
    return v * v * (3 - 2 * v)
  },
  mix = (a, b, t) => a + (b - a) * t
let seed = 7
export const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
// Where the sequence has got to, for a worker that hands it on to the page.
export const drawn = () => seed
export const drawOn = (from) => (seed = from)
const P = new Float32Array(65536)
for (let i = 0; i < 65536; i++) P[i] = rnd()
export const noise = (x, y) => {
  const xi = Math.floor(x),
    yi = Math.floor(y)
  let u = x - xi,
    v = y - yi
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const a = (yi & 255) << 8,
    b = ((yi + 1) & 255) << 8,
    c = xi & 255,
    d = (xi + 1) & 255
  return (P[a | c] * (1 - u) + P[a | d] * u) * (1 - v) + (P[b | c] * (1 - u) + P[b | d] * u) * v
}
const TOP = 560
// Across the hill, down the hill, half the width, and how far you fall.
const CLIFFS = [
  [-520, -170, 130, 38],
  [590, -290, 130, 40],
  [560, 240, 120, 34],
  [-470, 330, 120, 36],
  [150, -110, 48, 9],
]
function base(x, z) {
  const t = clamp((z + 820) / 1640, 0, 1)
  let h = TOP * (1 - (0.8 * t + 0.2 * ss(0, 1, t)))
  const side = Math.abs(x + 40 * Math.sin(z / 260)),
    mid = ss(0.02, 0.2, t) * (1 - ss(0.86, 1, t))
  h += (noise(x / 210 + 9, z / 210) - 0.5) * 85 * mid + (noise(x / 80, z / 80 + 40) - 0.5) * 26 * mid
  const r = 1 - Math.abs(noise(x / 130 + 70, z / 170 + 3) * 2 - 1)
  h += r * r * 34 * mid * ss(120, 500, side)
  h += ss(430, 1000, side) * (190 + 130 * noise(x / 120 + 5, z / 120)) * (0.35 + 0.65 * (1 - t))
  h += (noise(x / 17, z / 17) - 0.5) * 1.5
  for (const [cx, cz, half, drop] of CLIFFS) {
    // The ground eases off towards the lip, and then it is gone.
    const lip = cz + 9 * Math.sin(x / 23) + 5 * Math.sin(x / 9),
      side = 1 - ss(half * 0.6, half, Math.abs(x - cx))
    if (side > 0) h += drop * side * ss(lip - drop * 5, lip - 4, z) * (1 - ss(lip, lip + 5, z))
  }
  if (z < -850) h -= (-850 - z) * 0.9 * ss(-850, -960, z)
  return h
}
// Metres are counted along a run from its top, and across it to the right of someone who skis down. A run that has `pitches`
// is dug again between `from` and `to`: each pitch is [from, to, degrees], and the ground between them gets what is left of the
// drop. A patch of ice is [metres down, metres across, half its length, half its width].
const RUNS = [
  {
    name: 'blue',
    title: 'Watercolour',
    w: 19,
    c: [0.16, 0.36, 0.8],
    p: [
      [20, -815],
      [150, -700],
      [330, -560],
      [360, -380],
      [230, -230],
      [250, -60],
      [380, 90],
      [350, 260],
      [200, 390],
      [180, 540],
      [90, 680],
      [30, 800],
      [20, 880],
    ],
  },
  {
    name: 'red',
    title: 'Vermilion',
    w: 16,
    c: [0.86, 0.16, 0.12],
    p: [
      [0, -815],
      [-20, -700],
      [-90, -560],
      [-40, -410],
      [70, -280],
      [60, -120],
      [-40, 10],
      [-60, 160],
      [50, 300],
      [70, 450],
      [0, 590],
      [-10, 720],
      [0, 800],
      [0, 880],
    ],
    // The turns below the second pitch.
    bends: [
      [0, -815],
      [-20, -700],
      [-90, -560],
      [-40, -410],
      [70, -280],
      [60, -120],
      [-40, 10],
      [-60, 160],
      [45, 285],
      [86, 352],
      [24, 426],
      [88, 500],
      [28, 574],
      [-8, 645],
      [-10, 720],
      [0, 800],
      [0, 880],
    ],
    from: 650,
    to: 1760,
    reach: 24,
    tight: [1200, 1660],
    pitches: [
      [690, 840, 26],
      [1020, 1160, 27.5],
      [1240, 1600, 18],
    ],
    ice: [
      [800, 6, 15, 6],
      [1105, -5, 17, 6],
    ],
  },
  {
    name: 'black',
    title: 'India Ink',
    w: 17,
    c: [0.09, 0.07, 0.12],
    p: [
      [-20, -815],
      [-150, -720],
      [-270, -590],
      [-300, -400],
      [-280, -200],
      [-310, 0],
      [-290, 200],
      [-220, 380],
      [-190, 540],
      [-90, 690],
      [-30, 800],
      [-20, 880],
    ],
    from: 330,
    to: 1590,
    reach: 80,
    pitches: [
      [405, 575, 33],
      [685, 845, 30.5],
      [960, 1115, 34],
      [1255, 1415, 32],
    ],
    moguls: [690, 845],
    ice: [
      [515, 7, 17, 7],
      [1005, -7, 16, 7],
      [1080, 8, 17, 6],
      [1325, 6, 20, 7],
      [1390, -9, 14, 6],
    ],
  },
]
// A short cut beside the red run, along a shelf with a bank on the right and nothing on the left.
const SHELF = {
  name: 'shelf',
  title: 'Palette Knife',
  w: 8,
  c: RUNS[1].c,
  p: [
    [66, -150],
    [62, -100],
    [72, -40],
    [84, 30],
    [86, 100],
    [76, 180],
    [56, 250],
    [54, 310],
  ],
  from: 0,
  to: 1e9,
  reach: 80,
  poles: 6,
  narrow: [150, 250],
  pitches: [[135, 265, 15]],
}
const cr = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
// A line through some places, as points at least a metre and a half apart.
const trace = (q) => {
  const pts = []
  let last
  for (let i = 0; i < q.length - 1; i++)
    for (let t = 0; t < 1; t += 0.004) {
      const g = (n, a) => q[clamp(i + n, 0, q.length - 1)][a],
        x = cr(g(-1, 0), g(0, 0), g(1, 0), g(2, 0), t),
        z = cr(g(-1, 1), g(0, 1), g(1, 1), g(2, 1), t)
      if (!last || Math.hypot(x - last[0], z - last[1]) >= 1.5) pts.push((last = [x, z]))
    }
  return pts
}
// How far each point is from the first one, along the line.
const metres = (pts) => {
  let d = 0
  return pts.map((p, i) => (d += i && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])))
}
// Every value becomes the mean of itself and the `r` on each side.
const level = (y, r) =>
  y.map((_, i) => {
    let s = 0
    for (let d = -r; d <= r; d++) s += y[clamp(i + d, 0, y.length - 1)]
    return s / (2 * r + 1)
  })
// How sharply a line turns at each point.
const bends = (pts) =>
  pts.map((b, i) => {
    const a = pts[Math.max(i - 9, 0)],
      c = pts[Math.min(i + 9, pts.length - 1)],
      u = Math.atan2(b[0] - a[0], b[1] - a[1]),
      v = Math.atan2(c[0] - b[0], c[1] - b[1])
    return Math.atan2(Math.sin(v - u), Math.cos(v - u))
  })
// The heights of a run that is dug: its pitches, with the rest of the drop shared out evenly between them.
const pitch = (run, height) => {
  const { pts, far, from, to, pitches } = run,
    a = far.findIndex((d) => d >= from),
    b = far.findLastIndex((d) => d <= to),
    on = (d) => pitches.find((p) => d >= p[0] && d < p[1])
  let y = pts.map(([x, z], i) => (i > a && i < b ? 0 : height(x, z))),
    left = y[a] - y[b],
    long = 0
  for (let i = a + 1; i <= b; i++) {
    const p = on(far[i]),
      d = far[i] - far[i - 1]
    p ? (left -= d * Math.tan(p[2] / 57.3)) : (long += d)
  }
  for (let i = a + 1; i < b; i++) {
    const p = on(far[i])
    y[i] = y[i - 1] - (far[i] - far[i - 1]) * (p ? Math.tan(p[2] / 57.3) : left / long)
  }
  return level(level(y, 5), 5)
}
// How far the shelf has closed in at a distance down it, from 0 to 1. The drop beside it ends more slowly than the bank does.
const narrow = ({ narrow: n }, d, out = 30) => (n ? ss(n[0] - 30, n[0], d) * (1 - ss(n[1], n[1] + out, d)) : 0)
const BANK = 8,
  DROP = 24
// The bumps, jumps and banks of a run, at a point along it and so many metres across it.
function feature(run, s, lat) {
  const m = s * 1.5,
    { name, far, curve, len, w } = run
  let f = 0
  if (name === 'blue') {
    const c = m % 330
    if (c > 200 && c < 260) f += 0.55 * (1 - Math.cos(((c - 200) / 30) * Math.PI * 2))
  } else if (name === 'red') {
    const c = (m - 90) % 270
    if (c > 10 && c < 100) f += 1.15 * (1 - Math.cos(((c - 10) / 18) * Math.PI * 2)) * 0.62 // rollers
    if (c > 135 && c < 190) {
      const e = c - 135
      f += e < 15 ? 3.1 * (e / 15) ** 2 : e < 17 ? 3.1 : e < 27 ? 3.1 - 0.7 * ss(17, 20, e) : 2.4 * (1 - ss(27, 50, e))
    } // a jump with a table and a landing
    if (far) for (const [a, b] of run.pitches) f *= 1 - ss(a - 15, a, far[s | 0]) * (1 - ss(b, b + 15, far[s | 0]))
    f += clamp(curve[clamp(Math.round(s), 0, curve.length - 1)] * -lat * 0.55, -3, 4) // banked corners
  } else if (far) {
    const i = s | 0,
      d = mix(far[i], far[i + 1] ?? far[i], s - i)
    if (name === 'shelf') {
      const half = run.w - 3.5 * narrow(run, d)
      return BANK * narrow(run, d) * ss(half + 0.5, half + 9, lat) - DROP * narrow(run, d, 130) * ss(half + 1, half + 5, -lat)
    }
    return mogul(run, d, lat)
  }
  return f * ss(60, 90, m) * (1 - ss(len - 260, len - 200, m)) * (1 - ss(w - 3, w + 6, Math.abs(lat)))
}
// The bumps stand in rows, each one behind the gap between two others, so that the way through winds from side to side. A
// strip along the right of the run is left smooth.
export const SMOOTH = 7 // metres across the run at which the bumps end
const mogul = ({ moguls: [a, b], w }, d, lat) =>
  1.2 *
  Math.sin(((d - a) / 12) * 2 * Math.PI) *
  Math.sin((lat / 9) * 2 * Math.PI) *
  ss(a, a + 12, d) *
  (1 - ss(b - 12, b, d)) *
  ss(-w - 3, -w + 2, lat) *
  (1 - ss(SMOOTH - 2, SMOOTH + 2, lat))
// Where the ice lies: `on` is 1 in the middle of a patch, and less than 0.5 outside its ragged edge.
const patches = () =>
  RUNS.flatMap(({ pts, far, ice = [] }) =>
    ice.map(([d, lat, long, wide]) => {
      const i = far.findIndex((m) => m >= d),
        [x, z] = pts[i],
        a = Math.atan2(pts[i + 1][0] - x, pts[i + 1][1] - z)
      return { x: x - Math.cos(a) * lat, z: z + Math.sin(a) * lat, s: Math.sin(a), c: Math.cos(a), long, wide }
    }),
  )
const frozen = (all, x, z) => {
  let on = 0
  for (const p of all) {
    const u = x - p.x,
      v = z - p.z
    if (Math.abs(u) > p.long * 1.5 || Math.abs(v) > p.long * 1.5) continue
    const r = Math.hypot((u * p.s + v * p.c) / p.long, (u * p.c - v * p.s) / p.wide)
    on = Math.max(on, 1 - ss(0.75, 1.25, r + (noise(x / 5, z / 5) - 0.5) * 0.4))
  }
  return on
}
// Lifts a spot of the ground that casts the shadows.
const raise = (T, x, z, y) => {
  const c = Math.round(x) + HALF,
    r = Math.round(z) + HALF
  if (c > 0 && r > 0 && c < S && r < S) T[r * S + c] = Math.max(T[r * S + c], y)
}
const at = (A, x, z) => {
  x = clamp(x + HALF, 0, S - 1.001)
  z = clamp(z + HALF, 0, S - 1.001)
  const xi = x | 0,
    zi = z | 0,
    u = x - xi,
    v = z - zi,
    i = zi * S + xi
  return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + S] * (1 - u) + A[i + S + 1] * u) * v
}
// Works everything out, and answers with plain numbers that can be handed from a worker to the page.
// Where the discoveries of this mountain are, see apron.js, as public/finds/home.json has them.
const APRONS = [
    [-223, 294.6, 8, 140.57, 0.003, -0.09, 1.44],
    [57.3, -16.9, 8, 292.24, -0.03, -0.008, -0.87],
    [207.8, 553, 8, 86.52, 0.086, -0.026, 0.84],
  ].map(([x, z, r, y, gx, gz, yaw]) => ({ x, z, r, y, gx, gz, yaw, combed: true })),
  TRAILS = [
    [-241.2, 292.3, -229.6, 293.8],
    [69.4, -27.1, 62.2, -21],
    [195.8, 542.2, 202.9, 548.6],
  ]
export function make() {
  const H = new Float32Array(S * S),
    M = new Float32Array(S * S)
  for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) H[i] = base(k - HALF, j - HALF)
  // Calls `each` for every spot within `reach(i)` metres of point i of a line, with its place in the maps, how far off the line
  // it is, the point that it is next to, and how far across it is.
  const near = new Float32Array(S * S),
    along = new Float32Array(S * S),
    across = new Float32Array(S * S)
  const beside = (pts, reach, spacing, each) => {
    const all = []
    near.fill(1e9)
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, z] = pts[i],
        R = reach(i),
        tx = pts[i + 1][0] - pts[i - 1][0],
        tz = pts[i + 1][1] - pts[i - 1][1],
        l = Math.hypot(tx, tz)
      for (let c = Math.ceil(z - R); c <= z + R; c++)
        for (let a = Math.ceil(x - R); a <= x + R; a++) {
          const d = (a - x) ** 2 + (c - z) ** 2,
            id = (c + HALF) * S + a + HALF
          if (d > R * R || near[id] <= d) continue
          if (near[id] === 1e9) all.push(id)
          near[id] = d
          along[id] = i + clamp(((a - x) * tx + (c - z) * tz) / l / (spacing || l / 2), -1, 1)
          across[id] = ((a - x) * -tz + (c - z) * tx) / l
        }
    }
    for (const id of all) each(id, Math.sqrt(near[id]), along[id], across[id])
  }
  const groom = (M, id, half, off) => (M[id] = Math.max(M[id], 1 - ss(half - 1, half + 2, off)))
  // First the mountain is made with gentle runs, and the forest grows round those.
  const grown = new Float32Array(S * S)
  for (const run of RUNS) {
    const pts = trace(run.p),
      n = pts.length
    let y = pts.map(([x, z]) => base(x, z))
    for (let k = 0; k < 3; k++) y = level(y, 22)
    for (let i = 1; i < n; i++) if (pts[i][1] < 800) y[i] = Math.min(y[i], y[i - 1] - 0.13)
    Object.assign(run, { pts, len: n * 1.5, curve: bends(pts), wide: pts.map(() => run.w) })
    const R = run.w + 26
    beside(
      pts,
      () => R,
      1.5,
      (id, off, s, lat) => {
        const i = clamp(Math.floor(s), 0, n - 2)
        H[id] = mix(H[id], mix(y[i], y[i + 1], s - i), 1 - ss(run.w, R, off)) + feature(run, s, lat)
        groom(grown, id, run.w, off)
        if (run.name === 'blue') groom(M, id, run.w, off)
      },
    )
  }
  // Smooth the seams that the runs leave where they meet.
  for (let pass = 0; pass < 1; pass++) {
    const o = H.slice()
    for (let j = 1; j < S - 1; j++)
      for (let i = j * S + 1; i < j * S + S - 1; i++) H[i] = o[i] * 0.5 + (o[i - 1] + o[i + 1] + o[i - S] + o[i + S]) * 0.125
  }
  // Whether a tree can stand at a spot: not on or beside a run, and not where it is too steep.
  const stands = (M, x, z) => {
    const i = (Math.round(z) + HALF) * S + Math.round(x) + HALF,
      u = (H[i - 1] - H[i + 1]) / 2,
      v = (H[i - S] - H[i + S]) / 2
    if (Math.hypot(u, v) / Math.hypot(u, 1, v) > 0.62 || M[i] > 0) return false
    for (let a = 0; a < 8; a++) {
      const e = a * 0.785
      if (M[(Math.round(z + Math.sin(e) * 5) + HALF) * S + Math.round(x + Math.cos(e) * 5) + HALF] > 0) return false
    }
    return true
  }
  let trees = []
  for (let t = 0; t < 110000 && trees.length < 15000; t++) {
    const x = (rnd() * 2 - 1) * 940,
      z = -640 + rnd() * 1560
    const up = ss(-640, -250, z),
      dens = noise(x / 60 + 20, z / 60 + 11)
    if (dens < 0.6 - up * 0.24 || Math.abs(x - LIFT.x) < 13 || (z > 760 && Math.abs(x) < 170)) continue
    if (stands(grown, x, z)) trees.push([x, 0, z, (5 + rnd() * 6.5) * (0.65 + 0.35 * up), rnd()])
  }
  // Then the hard runs are dug out of it, which moves no tree that is not in the way.
  const [blue, red, black] = RUNS
  blue.far = metres(blue.pts)
  for (const run of [red, black, SHELF]) {
    const pts = trace(run.bends || run.p),
      far = metres(pts)
    Object.assign(run, { pts, len: pts.length * 1.5, curve: bends(pts), far, wide: far.map((d) => run.w - 3.5 * narrow(run, d)) })
    // The shelf leaves the red run and comes back to it, so it has the red run's height at both ends.
    const start = (x, z) => {
      if (run !== SHELF) return at(H, x, z)
      const d = red.pts.map((p) => Math.hypot(p[0] - x, p[1] - z))
      return red.y[d.indexOf(Math.min(...d))]
    }
    run.y = pitch(run, start)
  }
  // Between two turns that wind close together the snow is as high as the turns around it are, or it would end in a wall half way
  // from one to the other.
  const tight = ({ tight: t }, d) => (t ? ss(t[0], t[0] + 20, d) * (1 - ss(t[1] - 20, t[1], d)) : 0)
  const between = ({ pts, y, far, tight: t }, id, i) => {
    if (!t || far[i] < t[0] || far[i] > t[1]) return 0
    const x = (id % S) - HALF,
      z = ((id / S) | 0) - HALF
    let sum = 0,
      all = 0
    for (let k = Math.max(0, i - 75); k < Math.min(pts.length, i + 75); k += 3) {
      const near = 1 / (1 + (pts[k][0] - x) ** 2 + (pts[k][1] - z) ** 2) ** 2
      sum += near * y[k]
      all += near
    }
    return sum / all
  }
  for (const run of [SHELF, red, black]) {
    const { pts, far, y, wide, w, reach } = run,
      from = Math.max(run.from, 0),
      to = Math.min(run.to, far.at(-1)),
      ends = Math.min(40, reach / 2),
      dug = far.map((d) => ss(from, from + ends, d) * (1 - ss(to - ends, to, d)))
    beside(
      pts,
      (i) => w + (dug[i] ? reach : 3),
      0,
      (id, off, s, lat) => {
        const i = clamp(Math.floor(s), 0, pts.length - 2),
          f = s - i,
          half = mix(wide[i], wide[i + 1], f)
        if (dug[i])
          H[id] = mix(
            H[id],
            mix(mix(y[i], y[i + 1], f), between(run, id, i), tight(run, far[i]) * ss(8, w + 4, off)) + feature(run, s, lat),
            dug[i] * (1 - ss(run === SHELF ? 18 : w, w + reach, off)),
          )
        groom(M, id, half, off)
      },
    )
  }
  // The level snow round the discoveries, and the way to each of them.
  const combed = [...trail(TRAILS, S, -HALF, -HALF), ...press(APRONS, H, S, 1, -HALF, -HALF)].filter(({ id, firm }) => firm > M[id])
  for (const { id, firm } of combed) M[id] = firm
  const NX = new Float32Array(S * S),
    NZ = new Float32Array(S * S)
  for (let j = 1; j < S - 1; j++)
    for (let i = j * S + 1; i < j * S + S - 1; i++) {
      const x = (H[i - 1] - H[i + 1]) / 2,
        z = (H[i - S] - H[i + S]) / 2,
        l = 1 / Math.hypot(x, 1, z)
      NX[i] = x * l
      NZ[i] = z * l
    }
  // The line that the other skiers swing about, and how much room they have for it: they go round the bumps, and take tight
  // turns without cutting the corners.
  for (const run of RUNS)
    run.line = run.pts.map((p, i) => {
      const [a, b] = run.moguls || [1e9, 1e9],
        d = run.far?.[i] ?? 0,
        aside = ss(a - 50, a - 5, d) * (1 - ss(b + 5, b + 50, d)),
        [u, v] = [run.pts[Math.max(i - 1, 0)], run.pts[Math.min(i + 1, run.pts.length - 1)]],
        k = (aside * (SMOOTH + run.w)) / 2 / Math.hypot(v[0] - u[0], v[1] - u[1])
      return [p[0] - (v[1] - u[1]) * k, p[1] + (v[0] - u[0]) * k, 1 - 0.75 * aside - 0.5 * tight(run, d)]
    })
  trees = trees.filter((t) => stands(M, t[0], t[2]))
  for (const t of trees) t[1] = H[(Math.round(t[2]) + HALF) * S + Math.round(t[0]) + HALF] - 0.3
  const ice = patches()
  // On cold days more of it freezes than those patches: where a run is steep, and where all of them end beside the lift.
  const I = new Uint8Array(S * S)
  // Nobody who has just begun has to learn about it on the way down.
  const calm = blue.pts.filter((_, i) => i % 4 === 0),
    easy = (x, z) => calm.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 36 ** 2)
  const R = 12 // metres each way, so that the back of a bump does not count as steep
  for (let j = R; j < S - R; j++)
    for (let i = j * S + R; i < j * S + S - R; i++) {
      if (M[i] < 0.05) continue
      const slope = Math.hypot(H[i - R] - H[i + R], H[i - R * S] - H[i + R * S]) / (2 * R),
        x = (i % S) - HALF,
        z = j - HALF
      I[i] = 255 * Math.max(easy(x, z) ? 0 : Math.min(0.4, glaze(x, z, slope, M[i], 0)), glaze(x, z, slope, 0, 0.85 * M[i] * ss(785, 810, z)))
    }
  // The mountain with its trees and buildings standing on it, which is what casts the shadows.
  const T = H.slice()
  for (const [x, y, z, h] of trees) {
    const r = h * 0.22
    for (let a = -Math.ceil(r); a <= r; a++)
      for (let b = -Math.ceil(r); b <= r; b++) raise(T, x + a, z + b, y + h * Math.max(0, 1 - Math.hypot(a, b) / r))
  }
  const B = new Uint8Array(S * S * 4)
  for (let i = 0; i < S * S; i++) {
    B[i * 4] = NX[i] * 127 + 128
    B[i * 4 + 1] = NZ[i] * 127 + 128
    B[i * 4 + 2] = 255
    B[i * 4 + 3] = M[i] * 255
  }
  return { H, M, I, NX, NZ, T, B, trees, runs: [...RUNS, SHELF], patches: ice, combed }
}
export const build = () => open(make())

const BESIDE = 4 // metres from a wall that nobody asks about
// Everything that you can run into. Trees are [x, y, z, height, a number of its own]. A building has a place, a size, a turn, a `top`
// and a `reach`, which is how far it goes from its middle. It may also have `parts`, which say more closely what is solid: see solids.js.
export function obstacles() {
  const solids = [],
    built = solidity(),
    hash = new Map(),
    square = (a, b) => a * 8192 + b, // the number of a square. It is asked for so often that putting a text together would take too long
    key = (t) => square(t[0] >> 3, t[2] >> 3),
    blocks = new Map() // the same as solids, by squares of 16 m
  const lay = (s) => {
    for (let a = (s.x - s.reach) >> 4; a <= (s.x + s.reach) >> 4; a++)
      for (let b = (s.z - s.reach) >> 4; b <= (s.z + s.reach) >> 4; b++) {
        const k = square(a, b)
        blocks.has(k) ? blocks.get(k).push(s) : blocks.set(k, [s])
      }
  }
  // Whether `hit` says yes to any building near a spot.
  const hits = (x, z, r, hit) => {
    for (let a = (x - r) >> 4; a <= (x + r) >> 4; a++)
      for (let b = (z - r) >> 4; b <= (z + r) >> 4; b++) for (const s of blocks.get(square(a, b)) || []) if (hit(s)) return s
  }
  // Whatever has been put into `solids` since the last time.
  let known = 0
  const walls = () => {
    for (; known < solids.length; known++) {
      built.add(solids[known].parts || [solids[known]])
      lay(solids[known])
    }
    return built
  }
  return {
    solids,
    sight: (a, b) => walls().sight(a, b),
    roof: (x, z) => walls().roof(x, z),
    facing: built.facing,
    parts: (x, z, r) => walls().near(x, z, r), // of all buildings near a place
    // Pushes a point out of the buildings only, see solids.js.
    push: (p, r, tall) => walls().push(p, r, tall),
    // Adds buildings to a place that has thousands of them. They are like those in `solids`, but only the near ones are looked at.
    build(list) {
      built.add(list.flatMap((s) => s.parts || [s]))
      list.forEach(lay)
    },
    // Puts parts in the way that are no building, so nobody has to keep clear of them who asks `clear`.
    fence: (parts) => built.add(parts),
    plant(trees) {
      for (const t of trees) (hash.get(key(t)) || hash.set(key(t), []).get(key(t))).push(t)
    },
    // Only for trees that share no corner of 8 m with any others.
    fell(trees) {
      for (const t of trees) hash.delete(key(t))
    },
    // Whether there is no tree or building within `r` of a spot.
    clear(x, z, r) {
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const t of hash.get(square((x >> 3) + a, (z >> 3) + b)) || [])
            if (Math.hypot(x - t[0], z - t[2]) < r) return false
      walls()
      // The circle around a block of flats 190 m long would take the whole village with it, so nothing further than BESIDE from the walls counts.
      // A landmark only says how far it reaches.
      return !hits(x, z, r, (b) => Math.hypot(x - b.x, z - b.z) < b.reach + r && (b.w === undefined || apart(b, x, z) < BESIDE + r))
    },
    // Whether a point in the air is inside a building or within `r` of one, or in the crown of a tree if the `trees` count.
    within(x, y, z, r = 1, trees = true) {
      if (walls().within(x, y, z, r)) return true
      if (!trees) return false
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const t of hash.get(square((x >> 3) + a, (z >> 3) + b)) || [])
            if (y < t[1] + t[3] && Math.hypot(x - t[0], z - t[2]) < 0.27 * (t[3] - Math.max(0, y - t[1])) + r) return true
      return false
    },
    // Pushes somebody who is `tall` out of any tree or building that they are inside, and returns the way out.
    wall(p, r = 0.3, tall = 1.75) {
      const out = walls().push(p, r, tall)
      if (out) return out
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const t of hash.get(square((p.x >> 3) + a, (p.z >> 3) + b)) || []) {
            const dx = p.x - t[0],
              dz = p.z - t[2],
              d = Math.hypot(dx, dz) || 0.01,
              R = 0.35 + r
            if (d > R || p.y > t[1] + t[3] * 0.8) continue
            p.x = t[0] + (dx / d) * R
            p.z = t[2] + (dz / d) * R
            return { x: dx / d, y: 0, z: dz / d }
          }
      return null
    },
  }
}
// The numbers of a mountain, with the questions that the game asks about them.
export function open({ H, M, I, NX, NZ, T, B, trees, runs, patches, combed }) {
  const things = obstacles()
  things.plant(trees)
  const world = {
    H,
    B,
    T,
    trees,
    runs,
    patches,
    combed,
    ...things,
    lean: 0.25, // every run here goes towards positive z, and so does the view beside them
    edge: [-1000, 1000, -850, 990],
    icing: (x, z) => Math.max(frozen(patches, x, z), at(I, x, z) / 255),
    freeze: 0.5, // how much of that it takes to be ice now, see conditions.js
    ice: (x, z) => frozenBy(world.icing(x, z), world.freeze),
    thaw: 1.35, // and to be slush
    slush: (x, z) => frozenBy(world.icing(x, z), world.thaw),
    height: (x, z) => at(H, x, z),
    piste: (x, z) => at(M, x, z),
    normal: (x, z) => {
      const a = at(NX, x, z),
        b = at(NZ, x, z)
      return [a, Math.sqrt(Math.max(0.01, 1 - a * a - b * b)), b]
    },
    raise: (x, z, y) => raise(world.T, x, z, y),
  }
  return world
}
export const LIFT = { x: -62, z0: 822, z1: -806 }
