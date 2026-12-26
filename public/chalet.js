// The chalets: a stone ground floor, timber above it, and a deep roof under a thick cap of snow.
import * as THREE from 'three'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, sheet, spin } from './shapes.js'
import { placed, shell } from './solids.js'
import { mark } from './facade.js'
import { tint } from './paint.js'
import { icicles, LAMP, pile, PILE, stack, threshold, timber } from './trim.js'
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
// A wall of stone that is `W` wide. `dark` says how much shade lies at a height.
export const masonry = (W, y0, y1, out, dark = () => 0) => {
  const all = [y0, max(y0, y1 - 1.2), y1]
  return all.slice(1).flatMap((y, i) => (y - all[i] < 0.01 ? [] : [shaded(W, 0, all[i], y, out, 'd2c7cf', dark, 'stone')]))
}
const shaded = (W, u, y0, y1, out, c, dark, detail) =>
  mark(
    dye(tile(u - W / 2, u + W / 2, y0, y1, out, c), (_, y) => blend(c, DEEP, dark(y))),
    detail,
  )
// Boards on a wall that is `W` wide, from `y0` up to the eaves at `h`, and on up to a ridge that is `r` higher. It is darker under the
// roof. Where people go in there is a gap, `gap.half` to each side of the middle and as high as `gap.top`.
export function boarding(W, y0, h, r, out, { tone = 0, gap } = {}) {
  const c = 'b0603c',
    dark = (y) => min(1, tone + (r ? 0.12 * max(0, (y - h * 0.8) / (h * 0.2)) : 0.5 * max(0, (y - h + 1.9) / 1.9))),
    all = [],
    rows = [y0, ...(gap ? [gap.top] : []), h - 1.9, h].filter((y) => y >= y0 && y <= h).sort((a, b) => a - b)
  rows.slice(1).forEach((y, i) => {
    if (y - rows[i] < 0.01) return
    if (gap && y <= gap.top + 0.01)
      for (const s of [-1, 1])
        all.push(shaded(W / 2 - gap.half, (s * (W / 2 + gap.half)) / 2, rows[i], y, out, c, dark, 'planks'))
    else all.push(shaded(W, 0, rows[i], y, out, c, dark, 'planks'))
  })
  if (r)
    for (const s of [-1, 1]) {
      const to = (a) => 1 - a * 0.24, // from the edge under the roof to the middle
        g = sheet(
          1,
          2,
          (u, v) => {
            const far = v < 0.6 ? to(v / 0.6) : 0.76 * (1 - (v - 0.6) / 0.4)
            return u ? [0, h + r * far, -out - 0.025] : [(-s * W * far) / 2, h, -out - 0.025]
          },
          c,
          [1, 0, 0],
        )
      dye(g, (x, y) => blend(c, DEEP, tone + 0.45 * max(0, 1 - (1 - (y - h) / r - abs(x) / (W / 2)) / 0.24)))
      all.push(mark(g, 'planks'))
    }
  return all
}
// A window in its casing. `seed` tells its room from the others.
export function casement(u, y, W, H, seed) {
  const [a, b, lo, hi] = [u - W / 2, u + W / 2, y - H / 2, y + H / 2],
    bar = (p, q, wide, deep, c) =>
      timber([...p, -deep / 2], [...q, -deep / 2], p[0] === q[0] ? wide : deep, p[0] === q[0] ? deep : wide, c)
  return [
    mark(tile(a, b, lo, hi, 0.07, 'ffc65a', 1), 'window', [W, H], seed),
    ...[a - 0.05, b + 0.05].map((x) => bar([x, lo - 0.1], [x, hi + 0.1], 0.2, 0.24, 'c9743f')),
    bar([a - 0.2, hi + 0.08], [b + 0.2, hi + 0.08], 0.22, 0.28, 'c9743f'),
    bar([a - 0.25, lo - 0.08], [b + 0.25, lo - 0.08], 0.2, 0.32, 'b0623a'),
  ]
}
// The snow on a roof over a house that is `w` wide and `d` deep. `lump` makes every roof a little different.
export const snowCap = (size, lump) => mark(cap(size, lump), 'snow')
function cap({ w, d, h, r }, lump) {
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
    1,
    0.28,
    0.8,
  )
}
export const smokeAt = ({ w, d, h, r }) => [w * 0.22, h + r * 0.85 + 1.75, d * 0.2]

// `wood` is whether a stack of it stands at a side. `h` is how high the walls are and `r` how high the roof is above them. `ground(u, v)` is the height of the snow.
export function chalet({ w, d, h, r, ground, wood }, seed) {
  let porch = null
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
  let rooms = 0
  const window = ({ on, shine }, u, y, W, H) => {
    casement(u, y, W, H, ++rooms + seed * 40).forEach(shine)
    on(mark(brushed(pillow(W + 0.5, 0.18, 0.34, SNOW, 0.5).translate(u, y - H / 2 + 0.08, -0.26), 0.5, 0.12, 0.6), 'snow'))
  }
  for (let k = 0; k < 4; k++) {
    const f = face(k),
      { W, on } = f,
      gable = k % 2 === 0
    masonry(W + 0.1, low, base, 0.05, (y) => 0.3 * max(0, (y - base + 1.2) / 1.2)).forEach(on)
    boarding(W + 0.1, base, h, gable ? r : 0, 0.05).forEach(on)
    on(timber([-W / 2 - 0.25, base, -0.1], [W / 2 + 0.25, base, -0.1], 0.34, 0.36, BEAM))
    for (const s of [-1, 1]) on(timber([s * (W / 2 - 0.12), base, -0.08], [s * (W / 2 - 0.12), h, -0.08], 0.36, 0.36, BEAM))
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
    if (wood && k === 3) stack((_, g) => on(g.translate(0, f.snow(0) + 0.1, 0)), W * 0.8)
    if (k === 0) {
      const u = n > 2 ? 0 : place(0),
        y = f.snow(u) + 0.42,
        top = max(y + 1.95, base - 0.25)
      f.shine(mark(tile(u - 0.6, u + 0.6, y, top, 0.07, '8c4526'), 'door', [1.2, top - y]))
      for (const s of [-0.7, 0.7]) f.shine(timber([u + s, y, -0.16], [u + s, top + 0.1, -0.16], 0.2, 0.2, 'c9743f'))
      f.shine(timber([u - 0.95, top + 0.1, -0.2], [u + 0.95, top + 0.1, -0.2], 0.26, 0.26, 'c9743f'))
      f.shine(tint(box(0.1, 0.1, 0.1, u + 0.42, (y + top) / 2 - 0.2, -0.13), 'e0b060'))
      const up = (_, g) => f.on(g.translate(0, y - 0.1, -0.05))
      threshold(up, u, roll)
      porch = new THREE.Vector3(u + LAMP[0], y - 0.1 + LAMP[1], -d / 2 - 0.05 - LAMP[2])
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
    wall.push(timber([0, line(0) + 0.12, 0], [s * ex, line(ex) + 0.12, 0], d + 2.4, 0.2, '7a3d2a'))
    for (const z of [-over, over]) wall.push(timber([0, line(0) - 0.02, z], [s * ex, line(ex) - 0.02, z], 0.2, 0.5, 'cf7c47'))
    for (let z = -d / 2 + 0.4; z < d / 2; z += 1.35)
      wall.push(timber([s * (w / 2 - 0.1), line(w / 2) - 0.12, z], [s * (ex - 0.05), line(ex) - 0.1, z], 0.18, 0.24, '8a4830'))
  }
  for (const x of [0, -w * 0.26, w * 0.26, -w / 2, w / 2])
    wall.push(timber([x, line(x) - 0.26, -over - 0.14], [x, line(x) - 0.26, over + 0.14], 0.34, 0.38, BEAM))
  for (const z of [-over + 0.2, over - 0.2]) {
    const tie = h + r * 0.42,
      x = (w / 2) * 0.55
    wall.push(
      timber([-x, tie, z], [x, tie, z], 0.24, 0.32, BEAM),
      timber([0, tie, z], [0, h + r - 0.3, z], 0.26, 0.26, BEAM),
      timber([-x * 0.5, tie, z], [-0.1, h + r * 0.78, z], 0.18, 0.2, 'cf7c47'),
      timber([x * 0.5, tie, z], [0.1, h + r * 0.78, z], 0.18, 0.2, 'cf7c47'),
    )
    // Struts carry the ends of the roof beams.
    for (const s of [-1, 1])
      wall.push(timber([s * (w / 2 - 0.1), h - 1.5, (sign(z) * d) / 2], [s * (w / 2 - 0.1), h - 0.3, z], 0.24, 0.24, BEAM))
  }
  wall.push(snowCap({ w, d, h, r }, roll() * 9))
  for (const s of [-1, 1]) wall.push(icicles(s * (ex + 0.14), line(ex) + 0.1, -over + 0.3, over - 0.3, roll))
  // The chimney.
  const [cx, cy, cz] = smokeAt({ w, d, h, r })
  bare(tint(box(1.1, 3.1, 1.1, cx, cy - 1.75, cz), '7d7590'))
  for (let k = 0; k < 4; k++)
    for (const g of masonry(1.14, -2.6, -0.2, 0.57)) wall.push(spin(g, (k * PI) / 2).translate(cx, cy, cz))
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
      wall.push(timber([-half, y, z + 0.2 + i * 0.4], [half, y, z + 0.2 + i * 0.4], 0.39, 0.16, i % 2 ? '8f4a2f' : '9c5434'))
    const run = (a, b) => {
      const long = hypot(b[0] - a[0], b[1] - a[1]),
        end = (p, up) => [p[0], up, p[1]]
      wall.push(
        timber(end(a, rail), end(b, rail), 0.24, 0.16, 'cf7c47'),
        timber(end(a, y - 0.02), end(b, y - 0.02), 0.2, 0.34, 'cf7c47'),
      )
      wall.push(mark(brushed(beam(end(a, rail + 0.13), end(b, rail + 0.13), 0.3, 0.13, SNOW), 0.7, 0.14, 0.8), 'snow'))
      // The front is one flat piece with a pattern sawn out of it, and a second one behind it, for the thickness of the boards.
      for (const o of [-0.025, 0.015]) {
        const g = mark(tile(-long / 2, long / 2, y + 0.12, rail - 0.06, o, 'b0663f'), 'rail', [long, rail - y - 0.18])
        wall.push((a[0] === b[0] ? spin(g, PI / 2) : g).translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2))
      }
      for (const p of [a, b]) wall.push(timber(end(p, y), end(p, rail), 0.22, 0.22, BEAM))
    }
    run([-half, z], [half, z])
    run([-half, -d / 2], [-half, z])
    run([half, -d / 2], [half, z])
    for (let i = 0; i < 4; i++) {
      const x = mix(-half + 0.3, half - 0.3, i / 3)
      wall.push(
        timber([x, y - 0.22, -d / 2], [x, y - 0.22, z], 0.24, 0.26, BEAM),
        timber([x, y - 1.15, -d / 2], [x, y - 0.3, z + 0.35], 0.2, 0.22, BEAM),
      )
    }
  }
  // A little of the warm light from the windows stays in the wood and the stone.
  for (const { attributes } of [...wall, ...lit])
    for (let i = 0; i < attributes.col.count; i++)
      if (attributes.col.getZ(i) < 0.75) attributes.col.setW(i, max(0.22, attributes.col.getW(i)))
  const made = [model(wall, 0.95, 0.12, 1.3), model(lit, 0.6, 0.1, 1.8)]
  for (const m of made) m.g.userData.porch = porch
  return made
}
// What is solid of it: walls, roof, and the balcony of a big one.
export function solidOf({ x, y, z, w, d, h, r, a, ground, wood }) {
  const list = shell({
    ...{ w, d, h, r, side: 1.05, end: 1.4, snow: 1.2, deep: 1.75, rail: 1.2 },
    rows: h > 6.8 ? [[h * 0.46 + 0.1, w * 0.44]] : [],
  })
  if (wood) {
    const { u, long } = pile(d * 0.8)
    list.push({
      ...{ u: (w + PILE.deep) / 2, v: u, w: PILE.deep, d: long },
      ...{ low: -Infinity, top: ground(w / 2, 0) + PILE.high + 0.3 },
    })
  }
  return placed(list, { x, y, z, a, low: -1e9 })
}
