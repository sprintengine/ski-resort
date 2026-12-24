// The mountain: its heights, its runs and its trees.
import * as THREE from 'three'
export const S = 2048,
  HALF = S / 2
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
const P = new Float32Array(65536)
for (let i = 0; i < 65536; i++) P[i] = rnd()
const noise = (x, y) => {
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
  },
]
const cr = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
export function build() {
  const H = new Float32Array(S * S),
    M = new Float32Array(S * S)
  for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) H[i] = base(k - HALF, j - HALF)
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
  for (const run of RUNS) {
    const q = run.p,
      pts = []
    let last
    for (let i = 0; i < q.length - 1; i++)
      for (let t = 0; t < 1; t += 0.004) {
        const g = (n, a) => q[clamp(i + n, 0, q.length - 1)][a],
          x = cr(g(-1, 0), g(0, 0), g(1, 0), g(2, 0), t),
          z = cr(g(-1, 1), g(0, 1), g(1, 1), g(2, 1), t)
        if (!last || Math.hypot(x - last[0], z - last[1]) >= 1.5) pts.push((last = [x, z]))
      }
    const n = pts.length
    let y = pts.map(([x, z]) => base(x, z))
    for (let k = 0; k < 3; k++) {
      const o = y.slice()
      for (let i = 0; i < n; i++) {
        let s = 0,
          c = 0
        for (let d = -22; d <= 22; d++) {
          const e = o[clamp(i + d, 0, n - 1)]
          s += e
          c++
        }
        y[i] = s / c
      }
    }
    for (let i = 1; i < n; i++) if (pts[i][1] < 800) y[i] = Math.min(y[i], y[i - 1] - 0.13)
    const near = new Map()
    run.pts = pts
    run.len = n * 1.5
    const R = run.w + 26
    for (let i = 1; i < n - 1; i++) {
      const [x, z] = pts[i],
        tx = pts[i + 1][0] - pts[i - 1][0],
        tz = pts[i + 1][1] - pts[i - 1][1],
        l = Math.hypot(tx, tz)
      for (let c = Math.ceil(z - R); c <= z + R; c++)
        for (let a = Math.ceil(x - R); a <= x + R; a++) {
          const d = (a - x) ** 2 + (c - z) ** 2
          if (d > R * R) continue
          const id = (c + HALF) * S + a + HALF,
            o = near.get(id)
          if (o && o[0] <= d) continue
          const along = ((a - x) * tx + (c - z) * tz) / l
          near.set(id, [d, i + clamp(along / 1.5, -1, 1), ((a - x) * -tz + (c - z) * tx) / l])
        }
    }
    const curve = pts.map((_, i) => {
      const a = pts[clamp(i - 9, 0, n - 1)],
        b = pts[i],
        c = pts[clamp(i + 9, 0, n - 1)]
      const u = Math.atan2(b[0] - a[0], b[1] - a[1]),
        v = Math.atan2(c[0] - b[0], c[1] - b[1])
      return Math.atan2(Math.sin(v - u), Math.cos(v - u))
    })
    const feature = (s, lat) => {
      const m = s * 1.5,
        end = ss(60, 90, m) * (1 - ss(run.len - 260, run.len - 200, m))
      let f = 0
      if (run.name === 'red') {
        const c = (m - 90) % 270,
          k = m - 90 - c
        if (c > 10 && c < 100) f += 1.15 * (1 - Math.cos(((c - 10) / 18) * Math.PI * 2)) * 0.62 // rollers
        if (c > 135 && c < 190) {
          const e = c - 135
          f += e < 15 ? 3.1 * (e / 15) ** 2 : e < 17 ? 3.1 : e < 27 ? 3.1 - 0.7 * ss(17, 20, e) : 2.4 * (1 - ss(27, 50, e))
        } // a jump with a table and a landing
        f += clamp(curve[clamp(Math.round(s), 0, n - 1)] * -lat * 0.55, -3, 4) // banked corners
      } else if (run.name === 'black') {
        if (m > 420 && m < 1150)
          f +=
            0.75 *
            (Math.sin((m / 9) * 6.283 + Math.sin(lat * 0.4)) * Math.sin((lat / 9) * 6.283 + ((m / 9) | 0) * 0) + 0.4) *
            ss(420, 450, m) *
            (1 - ss(1110, 1150, m))
        const c = m % 390
        if (c > 340 && c < 375) f += c < 355 ? 2.2 * ((c - 340) / 15) ** 2 : 2.2 * (1 - ss(355, 361, c))
      } else {
        const c = m % 330
        if (c > 200 && c < 260) f += 0.55 * (1 - Math.cos(((c - 200) / 30) * Math.PI * 2))
      }
      return f * end * (1 - ss(run.w - 3, run.w + 6, Math.abs(lat)))
    }
    for (const [id, [d, s, lat]] of near) {
      const dist = Math.sqrt(d),
        w = 1 - ss(run.w, R, dist),
        i = clamp(Math.floor(s), 0, n - 2),
        yy = mix(y[i], y[i + 1], s - i)
      H[id] = mix(H[id], yy, w) + feature(s, lat)
      M[id] = Math.max(M[id], 1 - ss(run.w - 1, run.w + 2, dist))
    }
  }
  // Smooth the seams that the runs leave where they meet.
  for (let pass = 0; pass < 1; pass++) {
    const o = H.slice()
    for (let j = 1; j < S - 1; j++)
      for (let i = j * S + 1; i < j * S + S - 1; i++) H[i] = o[i] * 0.5 + (o[i - 1] + o[i + 1] + o[i - S] + o[i + S]) * 0.125
  }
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
  const trees = []
  for (let t = 0; t < 110000 && trees.length < 15000; t++) {
    const x = (rnd() * 2 - 1) * 940,
      z = -640 + rnd() * 1560,
      i = (Math.round(z) + HALF) * S + Math.round(x) + HALF
    const up = ss(-640, -250, z),
      dens = noise(x / 60 + 20, z / 60 + 11)
    if (dens < 0.6 - up * 0.24 || Math.abs(x - LIFT.x) < 13 || (z > 760 && Math.abs(x) < 170)) continue
    if (Math.hypot(NX[i], NZ[i]) > 0.62) continue
    let ok = M[i] === 0
    for (let a = 0; a < 8 && ok; a++) {
      const e = a * 0.785,
        n = (Math.round(z + Math.sin(e) * 5) + HALF) * S + Math.round(x + Math.cos(e) * 5) + HALF
      if (M[n] > 0) ok = false
    }
    if (!ok) continue
    trees.push([x, H[i] - 0.3, z, (5 + rnd() * 6.5) * (0.65 + 0.35 * up), rnd()])
  }
  // The mountain with its trees and buildings standing on it, which is what casts the shadows.
  const T = H.slice()
  const raise = (x, z, y) => {
    const c = Math.round(x) + HALF,
      r = Math.round(z) + HALF
    if (c > 0 && r > 0 && c < S && r < S) T[r * S + c] = Math.max(T[r * S + c], y)
  }
  for (const [x, y, z, h] of trees) {
    const r = h * 0.22
    for (let a = -Math.ceil(r); a <= r; a++)
      for (let b = -Math.ceil(r); b <= r; b++) raise(x + a, z + b, y + h * Math.max(0, 1 - Math.hypot(a, b) / r))
  }
  const B = new Uint8Array(S * S * 4)
  for (let i = 0; i < S * S; i++) {
    B[i * 4] = NX[i] * 127 + 128
    B[i * 4 + 1] = NZ[i] * 127 + 128
    B[i * 4 + 2] = 255
    B[i * 4 + 3] = M[i] * 255
  }
  const hash = new Map()
  for (const t of trees) {
    const k = (t[0] >> 3) + ',' + (t[2] >> 3)
    ;(hash.get(k) || hash.set(k, []).get(k)).push(t)
  }
  return {
    H,
    B,
    trees,
    runs: RUNS,
    height: (x, z) => at(H, x, z),
    piste: (x, z) => at(M, x, z),
    normal: (x, z) => {
      const a = at(NX, x, z),
        b = at(NZ, x, z)
      return [a, Math.sqrt(Math.max(0.01, 1 - a * a - b * b)), b]
    },
    T,
    raise,
    solids: [],
    // Whether there is no tree or building within `r` of a spot.
    clear(x, z, r) {
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const t of hash.get((x >> 3) + a + ',' + ((z >> 3) + b)) || [])
            if (Math.hypot(x - t[0], z - t[2]) < r) return false
      return !this.solids.some((b) => Math.hypot(x - b.x, z - b.z) < b.reach + r)
    },
    // Pushes a point out of any tree or building that it is inside, and returns the way out.
    wall(p, r = 0.3) {
      for (const b of this.solids) {
        const dx = p.x - b.x,
          dz = p.z - b.z
        if (dx * dx + dz * dz > b.reach * b.reach || p.y > b.top) continue
        const c = Math.cos(b.a),
          s = Math.sin(b.a),
          u = dx * c - dz * s,
          v = dx * s + dz * c,
          ou = b.w / 2 + r - Math.abs(u),
          ov = b.d / 2 + r - Math.abs(v)
        if (ou <= 0 || ov <= 0) continue
        const n = ou < ov ? [Math.sign(u) || 1, 0, ou] : [0, Math.sign(v) || 1, ov],
          nx = n[0] * c + n[1] * s,
          nz = -n[0] * s + n[1] * c
        p.x += nx * n[2]
        p.z += nz * n[2]
        return new THREE.Vector3(nx, 0, nz)
      }
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const t of hash.get((p.x >> 3) + a + ',' + ((p.z >> 3) + b)) || []) {
            const dx = p.x - t[0],
              dz = p.z - t[2],
              d = Math.hypot(dx, dz) || 0.01,
              R = 0.35 + r
            if (d > R || p.y > t[1] + t[3] * 0.8) continue
            p.x = t[0] + (dx / d) * R
            p.z = t[2] + (dz / d) * R
            return new THREE.Vector3(dx / d, 0, dz / d)
          }
      return null
    },
  }
}
export const LIFT = { x: -62, z0: 822, z1: -806 }
