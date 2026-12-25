// The lines that people take through the trees, and the tracks that they leave there.
import { HALF, S, rnd } from './world.js'
const STEP = 1.5,
  REACH = 2.6 // how far from a track its picture knows about it, in metres
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Skis down from a point, turning from side to side, and steering round trees and away from cliffs.
function wander(world, x, z, a) {
  const pts = [],
    long = 17 + rnd() * 16,
    swing = 0.45 + rnd() * 0.4,
    ph = rnd() * 6.3
  const good = (h, reach, room) => {
    const u = x + Math.sin(h) * reach,
      v = z + Math.cos(h) * reach
    return (
      Math.abs(u) < 920 &&
      v < 800 &&
      world.normal(u, v)[1] > 0.8 &&
      Math.abs(world.height(x, z) - world.height(u, v)) < reach * 0.9 &&
      world.clear(u, v, room)
    )
  }
  let way = a,
    up = 0
  for (let i = 0; i < 1100; i++) {
    pts.push([x, z])
    if (i > 25 && world.piste(x, z) > 0.5) return { pts, joins: true }
    const n = world.normal(x, z)
    way += wrap(Math.atan2(n[0], n[2]) - way) * Math.min(0.05, Math.hypot(n[0], n[2]) * 0.2)
    const want = clamp(wrap(way + Math.sin((i * STEP * 6.283) / long + ph) * swing - a), -0.24, 0.24)
    const turn = [want, want / 2, 0, -0.12, 0.12, -0.24, 0.24, -0.4, 0.4].find(
      (t) => good(a + t, 2, 1.3) && good(a + t, 5, 1.2) && good(a + t, 9, 0.8),
    )
    if (turn === undefined) break
    a += turn
    const y = world.height(x, z)
    x += Math.sin(a) * STEP
    z += Math.cos(a) * STEP
    up = world.height(x, z) > y ? up + 1 : 0
    if (up > 8) break
  }
  return { pts, joins: false }
}
// Every line has the hour at which it is first skied. Those that leave a run and meet one again also have a whole
// way down the mountain, for the people who ski them.
export function offPiste(world, most = 400) {
  const out = []
  for (let tries = 0; tries < 6000 && out.length < most; tries++) {
    const run = world.runs[Math.floor(rnd() * 3)],
      q = run.pts,
      from = 30 + Math.floor(rnd() * q.length * 0.6),
      side = rnd() < 0.5 ? -1 : 1,
      [ax, az] = q[from],
      go = Math.atan2(q[from + 1][0] - ax, q[from + 1][1] - az),
      a = go + side * (0.5 + rnd() * 0.5),
      x = ax + Math.cos(go) * side * (run.w + 5),
      z = az - Math.sin(go) * side * (run.w + 5)
    if (world.piste(x, z) > 0 || !world.clear(x, z, 2)) continue
    const l = wander(world, x, z, a)
    if (l.pts.length < 90) continue
    l.born = 8 + 7.6 * rnd()
    if (l.joins) l.path = whole(world, run.line, from, l.pts)
    out.push(l)
  }
  return out
}
// There is no way for a line that ends on the shelf, because the computer skiers keep off it.
function whole(world, q, from, pts) {
  const [x, z] = pts.at(-1)
  let best = 1e9,
    next = null,
    at = 0
  for (const r of world.runs.slice(0, 3))
    r.line.forEach((p, i) => {
      const d = (p[0] - x) ** 2 + (p[1] - z) ** 2
      if (d < best) [best, next, at] = [d, r.line, i]
    })
  if (best > 25 ** 2) return null
  const bridge = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP))
    return Array.from({ length: n - 1 }, (_, i) => [mix(a[0], b[0], (i + 1) / n), mix(a[1], b[1], (i + 1) / n)])
  }
  const off = Math.max(1, from - 24),
    on = Math.min(next.length - 1, at + 24),
    path = [...q.slice(0, off), ...bridge(q[off - 1], pts[0]), ...pts, ...bridge([x, z], next[on]), ...next.slice(on)]
  // People swing from side to side on a run, but off it they keep to their line.
  const end = path.length - (next.length - on)
  return { pts: path, off, end }
}
export const free = ({ off, end }, i) => (off === undefined ? 1 : clamp(Math.max(off - i, i - end) / 20, 0, 1))
// One picture of every track: how far to its left or right each spot is, how near, and when it was made. Its last part has
// nothing to do with tracks, and says where the ice is.
export function tracks(lines, { patches, ice }) {
  const T = new Uint8Array(S * S * 4),
    near = new Float32Array(S * S).fill(REACH)
  for (let i = 0; i < T.length; i += 4) T[i] = 128
  for (const { pts, born } of lines)
    for (let i = 0; i < pts.length - 1; i++) {
      const [x, z] = pts[i],
        ux = (pts[i + 1][0] - x) / STEP,
        uz = (pts[i + 1][1] - z) / STEP
      for (let c = Math.ceil(z - REACH - 1); c <= z + REACH + 1; c++)
        for (let a = Math.ceil(x - REACH - 1); a <= x + REACH + 1; a++) {
          const t = clamp((a - x) * ux + (c - z) * uz, 0, STEP),
            d = Math.hypot(a - x - ux * t, c - z - uz * t),
            k = (c + HALF) * S + a + HALF
          if (d >= near[k]) continue
          near[k] = d
          const side = Math.sign((a - x) * uz - (c - z) * ux) || 1
          T[k * 4] = 128 + (side * d * 127) / REACH
          T[k * 4 + 1] = 255 * (1 - d / REACH)
          T[k * 4 + 2] = ((born - 8) / 9) * 255
        }
    }
  for (const { x, z, long } of patches)
    for (let c = Math.ceil(z - long * 1.5); c <= z + long * 1.5; c++)
      for (let a = Math.ceil(x - long * 1.5); a <= x + long * 1.5; a++) {
        const k = ((c + HALF) * S + a + HALF) * 4 + 3
        T[k] = Math.max(T[k], ice(a, c) * 255)
      }
  return T
}
export { REACH }
