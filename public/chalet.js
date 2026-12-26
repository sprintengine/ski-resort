// The chalets: a stone ground floor, timber above it, and a deep roof under a thick cap of snow.
import * as THREE from 'three'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, sheet, spin } from './shapes.js'
import { placed, shell } from './solids.js'
import { tint } from './paint.js'
const { PI, abs, floor, hypot, max, min, round, sign, sin, sqrt } = Math
export const STONE = ['b9aeb4', 'a097aa', 'cbbdba', '9088a0', 'bcb1b0', 'aaa0ab'],
  PLANK = ['a85a38', 'b8673f', '9a4f31', 'c07045', 'a35535'],
  BEAM = 'c0703f',
  DEEP = '3b2247',
  SNOW = 'fdf4e8',
  BLUE = 'a9b1ee',
  DRIFT = 'eaecfb'
export const pick = (l, r) => l[floor(r() * l.length)]
// A flat piece on the front of something, from (u0, y0) to (u1, y1), and `out` in front of it.
export const tile = (u0, u1, y0, y1, out, c, em = 0, along = [1, 0, 0]) =>
  tint(new THREE.PlaneGeometry(u1 - u0, y1 - y0).rotateY(PI).translate((u0 + u1) / 2, (y0 + y1) / 2, -out - 0.025), c, em, along)
// Courses of stone on a wall that is `W` wide.
export function masonry(W, y0, y1, out, r, dark = () => 0) {
  const all = [],
    rows = max(1, round((y1 - y0) / 0.5)),
    H = (y1 - y0) / rows
  for (let j = 0; j < rows; j++)
    for (let u = -W / 2; u < W / 2 - 0.05;) {
      const wide = min(W / 2 - u, 0.55 + r() * 0.75),
        y = y0 + j * H,
        c = blend(pick(STONE, r), DEEP, dark(y))
      all.push(brushed(tile(u + 0.03, u + wide - 0.03, y + 0.03, y + H - 0.03, out, c), 0.6, 0.17, 1.6))
      u += wide
    }
  return all
}
// The snow on a roof over a house that is `w` wide and `d` deep. `lump` makes every roof a little different.
export function snowCap({ w, d, h, r }, lump) {
  const ease = (t) => sin(((t * 2 - 1) * PI) / 2),
    over = d / 2 + 1.2,
    pitch = r / (w / 2),
    ex = w / 2 + 0.95
  return brushed(
    dye(
      sheet(
        26,
        16,
        (u, v) => {
          const a = ease(u),
            b = ease(v),
            x = a * (ex + 0.18),
            soft = sqrt(x * x + 0.5) - 0.3,
            full = sqrt(max(0, 1 - abs(a) ** 9)) * sqrt(max(0, 1 - abs(b) ** 11)),
            wave = 0.13 * sin(x * 1.7 + lump) + 0.09 * sin(x * 3.9 + lump * 2),
            thick = 1.3 + 0.18 * sin(x * 0.9 + lump) * sin(b * 5 + lump),
            tall = h + r - soft * pitch + 0.14 + full * thick - (1 - full) * (0.08 + 0.1 * sin(b * 11 + lump + x))
          const l = hypot(1, pitch)
          return [x, tall, b * (over + 0.24 + wave * abs(b) ** 6), [sign(x || 1) / l, -pitch / l, 0]]
        },
        SNOW,
      ),
      (_, __, ___, n) => blend(SNOW, BLUE, max(0, 0.62 - n) * 1.1),
    ),
    1.5,
    0.3,
    2,
  )
}
export const smokeAt = ({ w, d, h, r }) => [w * 0.22, h + r * 0.85 + 1.75, d * 0.2]

// `h` is how high the walls are and `r` how high the roof is above them. `ground(u, v)` is the height of the snow.
export function chalet({ w, d, h, r, ground }, seed) {
  const roll = dice(seed * 7919 + 13),
    wall = [],
    lit = [],
    base = h * 0.4,
    big = h > 6.8,
    // On a slope the stone goes on down to the lowest snow round the walls.
    low = min(0, ...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => ground((a * w) / 2, (b * d) / 2) - 0.4)))
  const bare = (g) => wall.push(brushed(g, 1, 1, 0)) // it shows only in the gaps, so it needs no strokes
  bare(tint(box(w, base - low, d, 0, (base + low) / 2, 0), '7d7590'))
  bare(tint(box(w, h - base, d, 0, (h + base) / 2, 0), '5e3230'))
  // The four sides. Each is made as if it were the front, and then turned into its place.
  const face = (k) => {
    const W = k % 2 ? d : w,
      D = (k % 2 ? w : d) / 2,
      snow = (u, out = 0) =>
        k % 2 ? ground(k === 1 ? -D - out : D + out, k === 1 ? -u : u) : ground(k ? -u : u, k ? D + out : -D - out)
    const put = (list) => (g) => (list.push(Object.assign(spin(g.translate(0, 0, -D), (k * PI) / 2), { brush: g.brush })), g)
    return { W, snow, on: put(wall), shine: put(lit) }
  }
  const window = ({ on, shine }, u, y, W, H) => {
    const a = u - W / 2,
      b = u + W / 2,
      lo = y - H / 2,
      hi = y + H / 2
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const c = blend(blend('ffa92e', 'ffd76a', roll()), 'fff0b0', j ? 0 : 0.35)
        shine(
          brushed(
            tile(mix(a, b, i / 2), mix(a, b, (i + 1) / 2), mix(lo, hi, j / 2), mix(lo, hi, (j + 1) / 2), 0.17, c, 1),
            0.5,
            0.16,
            4,
          ),
        )
      }
    const bar = (p, q, wide, deep, c) => shine(brushed(beam([...p, -deep], [...q, -deep], wide, wide, c), 0.6, 0.08, 1.8))
    bar([u, lo], [u, hi], 0.08, 0.22, 'd08848')
    bar([a, y], [b, y], 0.08, 0.22, 'd08848')
    for (const s of [a - 0.05, b + 0.05]) bar([s, lo - 0.1], [s, hi + 0.1], 0.2, 0.24, 'c9743f')
    bar([a - 0.2, hi + 0.08], [b + 0.2, hi + 0.08], 0.22, 0.26, 'c9743f')
    bar([a - 0.25, lo - 0.08], [b + 0.25, lo - 0.08], 0.2, 0.28, 'b0623a')
    on(pillow(W + 0.5, 0.16, 0.34, SNOW, 0.5).translate(u, lo + 0.08, -0.26))
  }
  for (let k = 0; k < 4; k++) {
    const f = face(k),
      { W, on } = f,
      gable = k % 2 === 0
    masonry(W, low, base, 0.05, roll, (y) => 0.3 * max(0, (y - base + 1.2) / 1.2)).forEach(on)
    for (let y = base; y < (gable ? h + r - 0.6 : h) - 0.1; y += 0.42) {
      const half = y < h ? W / 2 : (W / 2) * (1 - (y + 0.3 - h) / r),
        under = gable ? min(1, max(0, (y - h * 0.8) / (r * 1.2))) * 0.45 : 0.5 * max(0, (y - h + 1.9) / 1.9)
      for (let u = -half; u < half - 0.05;) {
        const long = half - u < 5 ? half - u : 2 + roll() * 3
        on(
          brushed(
            tile(u + 0.01, u + long - 0.02, y + 0.02, y + 0.39, 0.05, blend(pick(PLANK, roll), DEEP, under)),
            1.3,
            0.13,
            1.7,
          ),
        )
        u += long
      }
    }
    on(beam([-W / 2 - 0.25, base, -0.1], [W / 2 + 0.25, base, -0.1], 0.34, 0.36, BEAM))
    for (const s of [-1, 1]) on(beam([s * (W / 2 - 0.12), base, -0.08], [s * (W / 2 - 0.12), h, -0.08], 0.36, 0.36, BEAM))
    // Windows, and the door at the front.
    const n = W > 12 ? 3 : 2,
      place = (i) => ((i - (n - 1) / 2) * W * 0.62) / (n - 1)
    for (let i = 0; i < n; i++) {
      if (!gable || n > 2 || !big) window(f, place(i), h * 0.69, 1.5, 1.45)
      const y = max(base * 0.62, f.snow(place(i)) + 1.15)
      if (k === 0 && i === (n > 2 ? 1 : 0)) continue
      if (y < base + 0.2) window(f, place(i), min(y, base - 0.62), 1.05, 0.95)
    }
    if (gable && n === 2 && big) for (const s of [-1, 1]) window(f, s * 1.35, h * 0.71, 1.3, 1.5)
    if (gable && r > 4.4) window(f, 0, h + r * 0.2, 1.3, 1.2)
    // Snow has blown up against the walls. It follows the ground, and stays between the wall and where a skier stops.
    for (let u = -W / 2; u <= W / 2; u += 1.5 + roll() * 1.2) {
      if (k === 0 && abs(u - (n > 2 ? 0 : place(0))) < 2.1) continue
      const s = 1.7 + roll() * 1.8,
        end = W / 2 + 0.3
      const bank = pillow(s * 2, 0.26 + s * 0.1, 0.75 + roll() * 0.25, DRIFT, 1, [1, 0, 0], 14).translate(
          max(s - end, min(end - s, u)),
          0,
          0,
        ),
        p = bank.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f.snow(p.getX(i), -p.getZ(i)) + 0.02)
      on(dye(bank, (_, __, ___, n) => blend(DRIFT, BLUE, max(0, 0.5 - n) * 0.8)))
    }
    if (k === 0) {
      const u = n > 2 ? 0 : place(0),
        y = f.snow(u) + 0.42,
        top = max(y + 1.95, base - 0.25)
      for (let i = 0; i < 5; i++)
        f.shine(
          brushed(
            tile(u - 0.6 + i * 0.24, u - 0.37 + i * 0.24, y, top, 0.12, pick(['8c4526', '7d3c22', '964d2b'], roll), 0, [0, 1, 0]),
            0.9,
            0.09,
            1.8,
          ),
        )
      for (const s of [-0.7, 0.7])
        f.shine(brushed(beam([u + s, y, -0.16], [u + s, top + 0.1, -0.16], 0.2, 0.2, 'c9743f'), 0.8, 0.08, 1.8))
      f.shine(brushed(beam([u - 0.95, top + 0.1, -0.2], [u + 0.95, top + 0.1, -0.2], 0.26, 0.26, 'c9743f'), 0.8, 0.08, 1.8))
      f.shine(tint(box(0.1, 0.1, 0.1, u + 0.4, (y + top) / 2 - 0.1, -0.2), 'e0b060'))
      for (let i = 0; i < 3; i++) {
        const deep = 0.45 + i * 0.38,
          high = y - i * 0.17
        on(brushed(tint(box(1.8 + i * 0.4, 0.8, deep, u, high - 0.4, -deep / 2), pick(STONE, roll), 0, [1, 0, 0]), 0.5, 0.12, 2))
      }
    }
  }
  // The roof: its boards, the beams that carry it, and the snow.
  const over = d / 2 + 1.2,
    pitch = r / (w / 2),
    ex = w / 2 + 0.95,
    line = (x) => h + r - abs(x) * pitch
  wall.push(
    brushed(
      sheet(2, 1, (u, v) => [((u * 2 - 1) * w) / 2, u === 0.5 ? h + r : h, (v - 0.5) * d], '512a2c'),
      1,
      0.2,
      0.01,
    ),
  )
  for (const z of [-1, 1])
    wall.push(
      brushed(
        sheet(2, 1, (u, v) => [(u * 2 - 1) * (w / 2), v * (1 - abs(u * 2 - 1)) * r + h, (z * d) / 2], '512a2c'),
        1,
        0.2,
        0.01,
      ),
    )
  for (const s of [-1, 1]) {
    wall.push(brushed(beam([0, line(0) + 0.12, 0], [s * ex, line(ex) + 0.12, 0], d + 2.4, 0.2, '7a3d2a'), 1.4, 0.2, 1.5))
    for (const z of [-over, over]) wall.push(beam([0, line(0) - 0.02, z], [s * ex, line(ex) - 0.02, z], 0.2, 0.5, 'cf7c47'))
    for (let z = -d / 2 + 0.4; z < d / 2; z += 1.35)
      wall.push(beam([s * (w / 2 - 0.1), line(w / 2) - 0.12, z], [s * (ex - 0.05), line(ex) - 0.1, z], 0.18, 0.24, '8a4830'))
  }
  for (const x of [0, -w * 0.26, w * 0.26, -w / 2, w / 2])
    wall.push(beam([x, line(x) - 0.26, -over - 0.14], [x, line(x) - 0.26, over + 0.14], 0.34, 0.38, BEAM))
  for (const z of [-over + 0.2, over - 0.2]) {
    const tie = h + r * 0.42,
      x = (w / 2) * 0.55
    wall.push(
      beam([-x, tie, z], [x, tie, z], 0.24, 0.32, BEAM),
      beam([0, tie, z], [0, h + r - 0.3, z], 0.26, 0.26, BEAM),
      beam([-x * 0.5, tie, z], [-0.1, h + r * 0.78, z], 0.18, 0.2, 'cf7c47'),
      beam([x * 0.5, tie, z], [0.1, h + r * 0.78, z], 0.18, 0.2, 'cf7c47'),
    )
    // Struts carry the ends of the roof beams.
    for (const s of [-1, 1])
      wall.push(beam([s * (w / 2 - 0.1), h - 1.5, (sign(z) * d) / 2], [s * (w / 2 - 0.1), h - 0.3, z], 0.24, 0.24, BEAM))
  }
  wall.push(snowCap({ w, d, h, r }, roll() * 9))
  // The chimney.
  const [cx, cy, cz] = smokeAt({ w, d, h, r })
  bare(tint(box(1.1, 3.1, 1.1, cx, cy - 1.75, cz), '7d7590'))
  for (let k = 0; k < 4; k++)
    for (const g of masonry(1.14, -2.6, -0.2, 0.57, roll))
      wall.push(brushed(spin(g, (k * PI) / 2).translate(cx, cy, cz), 0.45, 0.14, 1.6))
  wall.push(
    tint(box(1.4, 0.24, 1.4, cx, cy - 0.22, cz), '8f88a0', 0, [1, 0, 0]),
    pillow(1.5, 0.62, 1.5, SNOW, 0.6).translate(cx, cy + 0.08, cz),
  )
  // The balcony looks up the hill.
  if (big) {
    const y = h * 0.46 + 0.1,
      z = -d / 2 - 1.6,
      half = w * 0.44,
      rail = y + 1.05
    for (let i = 0; i < 4; i++)
      wall.push(beam([-half, y, z + 0.2 + i * 0.4], [half, y, z + 0.2 + i * 0.4], 0.39, 0.16, i % 2 ? '8f4a2f' : '9c5434'))
    const run = (a, b) => {
      const n = round(hypot(b[0] - a[0], b[1] - a[1]) / 0.4),
        end = (p, up) => [p[0], up, p[1]]
      wall.push(
        beam(end(a, rail), end(b, rail), 0.24, 0.16, 'cf7c47'),
        beam(end(a, y - 0.02), end(b, y - 0.02), 0.2, 0.34, 'cf7c47'),
      )
      wall.push(beam(end(a, y + 0.3), end(b, y + 0.3), 0.12, 0.12, BEAM))
      wall.push(brushed(beam(end(a, rail + 0.13), end(b, rail + 0.13), 0.3, 0.13, SNOW), 0.7, 0.14, 2))
      for (let i = 0; i <= n; i++) {
        const x = mix(a[0], b[0], i / n),
          t = mix(a[1], b[1], i / n),
          post = i % n === 0
        wall.push(beam([x, y, t], [x, rail, t], post ? 0.22 : 0.15, post ? 0.22 : 0.1, post ? BEAM : pick(PLANK, roll)))
      }
    }
    run([-half, z], [half, z])
    run([-half, -d / 2], [-half, z])
    run([half, -d / 2], [half, z])
    for (let i = 0; i < 4; i++) {
      const x = mix(-half + 0.3, half - 0.3, i / 3)
      wall.push(
        beam([x, y - 0.22, -d / 2], [x, y - 0.22, z], 0.24, 0.26, BEAM),
        beam([x, y - 1.15, -d / 2], [x, y - 0.3, z + 0.35], 0.2, 0.22, BEAM),
      )
    }
  }
  // A little of the warm light from the windows stays in the wood and the stone.
  for (const { attributes } of [...wall, ...lit])
    for (let i = 0; i < attributes.col.count; i++)
      if (attributes.col.getZ(i) < 0.75) attributes.col.setW(i, max(0.22, attributes.col.getW(i)))
  return [model(wall, 0.95, 0.12, 1.3), model(lit, 0.6, 0.1, 1.8)]
}
// What is solid of it: walls, roof, and the balcony of a big one.
export const solidOf = ({ x, y, z, w, d, h, r, a }) =>
  placed(
    shell({
      w,
      d,
      h,
      r,
      side: 1.05,
      end: 1.4,
      snow: 1.2,
      rows: h > 6.8 ? [[h * 0.46 + 0.1, w * 0.44]] : [],
      deep: 1.75,
      rail: 1.2,
    }),
    {
      ...{ x, y, z, a, low: -1e9 },
    },
  )
