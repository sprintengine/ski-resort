// Pictures of the ground that are worked out before anything is drawn. A worker makes them, so nothing here may need three.js.
import { HALF, S, SMOOTH, rnd } from './world.js'
export const TILE = 96 // the picture of what the wind does to snow repeats every so many metres
const sm = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// A number as the graphics card keeps it in 16 bits. What does not fit is cut off, and not rounded.
const F = new Float32Array(1),
  I = new Int32Array(F.buffer)
export function half(v) {
  F[0] = Math.max(-65504, Math.min(65504, v))
  const sign = (I[0] >> 16) & 0x8000,
    e = ((I[0] >> 23) & 255) - 127,
    bits = I[0] & 0x7fffff
  if (e < -24) return sign
  if (e < -14) return sign | ((0x400 >> (-e - 14)) + (bits >> (-e - 1)))
  return sign | (((e + 15) << 10) + (bits >> 13))
}
// The height of the far mountains at a place. The map of the valley gives way to the coarser one of the land round it over its last
// 400 m. The painter does the same.
export function coarse([a, b]) {
  const on = ({ x: fx, z: fz, cell, w, h, H }, x, z) => {
    const u = Math.max(0, Math.min(w - 1.001, (x - fx) / cell)),
      v = Math.max(0, Math.min(h - 1.001, (z - fz) / cell)),
      i = (v | 0) * w + (u | 0),
      s = u % 1,
      t = v % 1
    return (H[i] * (1 - s) + H[i + 1] * s) * (1 - t) + (H[i + w] * (1 - s) + H[i + w + 1] * s) * t
  }
  return (x, z) => {
    const k = Math.min(x - a.x, z - a.z, a.x + (a.w - 1) * a.cell - x, a.z + (a.h - 1) * a.cell - z) / 400
    if (k >= 1) return on(a, x, z)
    return k <= 0 ? on(b, x, z) : on(b, x, z) * (1 - k) + on(a, x, z) * k
  }
}
// A square of smooth noise that meets itself at its edges, `n` cells wide. It has its own seed, because `rnd` is shared.
let grit = 11
const quilt = (n) => {
  const a = Float32Array.from({ length: n * n }, () => (grit = (grit * 16807) % 2147483647) / 2147483647)
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v),
      l = ((i % n) + n) % n,
      r = (l + 1) % n,
      p = (((j % n) + n) % n) * n,
      q = (p + n) % (n * n)
    return (a[p + l] * (1 - s) + a[p + r] * s) * (1 - t) + (a[q + l] * (1 - s) + a[q + r] * s) * t
  }
}
// What the wind does to snow: which way it slopes, and two kinds of blotches.
export function drifts() {
  const n = 512,
    h = new Float32Array(n * n),
    d = new Uint8Array(n * n * 4),
    [A, B, C, D, E] = [9, 20, 6, 12, 25].map(quilt)
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const u = x / n,
        v = y / n,
        a = A(u * 9, v * 9),
        b = B(u * 20, v * 20),
        e = E(u * 25, v * 25),
        w = Math.sin(6.2832 * (13 * u + 41 * v) + a * 15 + b * 5)
      h[i] = a * 0.9 + b * 0.28 + 0.055 * (w + 0.3 * w * w) * sm(0.4, 0.8, C(u * 6, v * 6))
      d[i * 4 + 2] = 255 * (D(u * 12, v * 12) * 0.6 + e * 0.4)
      d[i * 4 + 3] = 255 * (C(u * 6 + 2.5, v * 6 + 1.5) * 0.6 + B(u * 20 + 7, v * 20) * 0.4)
    }
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const k = (n / TILE) * 255 * 0.5
      d[i * 4] = 127.5 + k * (h[y * n + ((x + n - 1) % n)] - h[y * n + ((x + 1) % n)])
      d[i * 4 + 1] = 127.5 + k * (h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x])
    }
  return d
}
// Adds the hollows of the ground to its picture, and works out how far across its run each groomed spot is.
export function carve({ H, runs, combed = [], B: d }) {
  const lane = new Uint16Array(S * S),
    best = new Float32Array(S * S).fill(99),
    r = 4
  for (let j = r; j < S - r; j++)
    for (let i = j * S + r; i < j * S + S - r; i++)
      d[i * 4 + 2] = 127.5 + 90 * (H[i] - (H[i - r] + H[i + r] + H[i - r * S] + H[i + r * S]) / 4)
  for (const { pts, wide, far, moguls } of runs)
    for (let i = 1; i < pts.length - 1; i++) {
      const bumpy = moguls && far[i] > moguls[0] && far[i] < moguls[1] // nobody grooms the moguls
      const [x, z] = pts[i],
        R = wide[i] + 4,
        tx = pts[i + 1][0] - pts[i - 1][0],
        tz = pts[i + 1][1] - pts[i - 1][1],
        l = Math.hypot(tx, tz)
      for (let c = Math.ceil(z - R); c <= z + R; c++)
        for (let a = Math.ceil(x - R); a <= x + R; a++) {
          if (Math.abs((a - x) * tx + (c - z) * tz) > l * 1.1) continue
          const across = ((a - x) * tz - (c - z) * tx) / l,
            k = (c + HALF) * S + a + HALF
          if (Math.abs(across) >= best[k] || (bumpy && across > -SMOOTH)) continue
          best[k] = Math.abs(across)
          lane[k] = half(across)
        }
    }
  for (const { id, across } of combed) lane[id] = half(across)
  return lane
}
// The far mountains, seen all the way round from the middle of the resort. Each column of the picture walks outwards over
// a land of ridges, and keeps the slope and the distance of whatever shows above the land in front of it.
export function range() {
  const W = 2048,
    T = 384,
    N = 200,
    land = quilt(64),
    d = new Uint8Array(W * T * 4),
    h = new Float32Array((W + 1) * N),
    far = Array.from({ length: N }, (_, k) => 3.5 * (16 / 3.5) ** (k / (N - 1)))
  for (let i = 0; i <= W; i++) {
    const a = (i / W - 0.5) * 2 * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a)
    for (let k = 0; k < N; k++) {
      const r = far[k],
        x = s * r + 40,
        z = c * r + 40
      let v = 0,
        w = 0.68,
        f = 0.25,
        g = 1
      for (let o = 0; o < 4; o++) {
        const q = 1 - Math.abs(2 * land(x * f + o * 7, z * f + o * 3) - 1)
        v += q * w * g
        g = 0.3 + 0.7 * q
        w *= 0.4
        f *= 2.1
      }
      h[i * N + k] = v * (0.5 + 2.3 * sm(4.5, 10, r) - 0.4 * sm(12, 16, r))
    }
  }
  for (let i = 0; i < W; i++) {
    const a = (i / W - 0.5) * 2 * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a)
    let y = 0
    for (let k = 1; k < N && y < T; k++) {
      const r = far[k],
        o = i * N + k,
        e = (h[o] - 1.5) / r,
        top = Math.min(T, Math.ceil(((e / Math.hypot(1, e) + 0.4) / 0.75) * T))
      if (top <= y) continue
      const out = (h[o - 1] - h[o]) / (r - far[k - 1]),
        side = (h[o] - h[o + N]) / ((r * 2 * Math.PI) / W),
        l = 1 / Math.hypot(out, side, 1),
        nx = (out * s + side * c) * l,
        nz = (out * c - side * s) * l
      for (; y < top; y++) d.set([127.5 + 127 * nx, 127.5 + 127 * nz, (255 * (r - 3.5)) / 12.5, 255], (y * W + i) * 4)
    }
    for (const n = Math.max(0, y - 1); y < T; y++) for (let j = 0; j < 3; j++) d[(y * W + i) * 4 + j] = d[(n * W + i) * 4 + j]
  }
  return d
}
// The real mountains on the horizon, from horizon.bin, which tools/horizon.py has made for the highest summit. Each spot has the way that the land
// slopes there, how far away it is, and in the last number whether there is any, which is less where no snow lies.
export function horizon(buffer) {
  const view = new DataView(buffer),
    [w, h] = [view.getUint16(4, true), view.getUint16(6, true)],
    kept = new Uint8Array(buffer, 16),
    n = w * h,
    d = new Uint8Array(n * 4)
  for (let y = 0, i = 0; y < h; y++) {
    let a = 0,
      b = 0
    for (let x = 0; x < w; x++, i++) {
      a ^= kept[i]
      b ^= kept[n + i]
      // Above the last of the land its colour goes on, so that the edge has it too.
      if (b >> 6 || !y) d.set([(a & 7) * 36, ((a >> 3) & 7) * 36, (b & 31) * 8, b >> 7 ? 255 : (b >> 6) * 200], i * 4)
      else d.set([d[(i - w) * 4], d[(i - w) * 4 + 1], d[(i - w) * 4 + 2], 0], i * 4)
    }
  }
  return { w, h, d, low: view.getFloat32(8, true), top: view.getFloat32(12, true) }
}
// The bristles of the brush. Its light is how thick the paint is, and its last part is where there is any.
export function brush() {
  const w = 128,
    hh = 48,
    d = new Uint8Array(w * hh * 4),
    cl = (v) => Math.max(0, Math.min(1, v)),
    rows = Array.from({ length: hh }, () => [rnd(), rnd(), rnd()])
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (y / hh) * 2 - 1,
        L = rows[y],
        b = (L[0] + rows[Math.min(hh - 1, y + 1)][0]) / 2,
        s = 0.03 + L[1] * 0.1,
        e = 0.78 + L[2] * 0.2 - v * v * 0.12
      const a = cl((u - s) * 20) * cl((e - u) * 8) * cl((1 - Math.abs(v)) * 5) * (0.7 + 0.3 * b),
        i = (y * w + x) * 4
      d[i] = 255 * cl(0.5 + (b - 0.5) * 0.8 + (Math.abs(v) > 0.72 ? 0.16 : 0))
      // How high the paint stands: along the hairs, and most of all where the brush has pushed it aside and where it was lifted.
      d[i + 1] =
        255 *
        cl(0.34 + (b - 0.5) * 0.5 + 0.4 * cl((Math.abs(v) - 0.5) * 3) + 0.45 * cl((u - e + 0.22) * 5)) *
        cl((u - s) * 14) *
        cl((e - u) * 11) *
        cl((1 - Math.abs(v)) * 6)
      d[i + 3] = 255 * a
    }
  return d
}
