// Draws what is in landmarks.js, and puts it in the way. Each kind of thing has a shape here, in metres, with its foot at 0 and its front
// towards negative z. The long walls are laid piece by piece as somebody comes near, and are one line of strokes from further away.
import * as THREE from 'three'
import { casement, masonry, pick, STONE } from './chalet.js'
import { ARM, armAt, camp, LANDMARKS, JUMP, keeps, NAME, pieces, partsOf, runIn, SPHINX, SPIRE, stiles, SUMMIT, turned, WALL, wallKeeps, wallParts } from './landmarks.js'
import { KEEPSAKES } from './keepsakes.js'
import { coatOnly, fromRows, inShade, poster, tint } from './paint.js'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, pipe, place, sheet, spin } from './shapes.js'
import { PLACES, SHRINE, SIGNPOSTS } from './text.js'
const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math
const SNOW = 'fdf4e8',
  BLUE = 'b3b4ea',
  DARK = '3d3a72',
  STEEL = '6c6a94',
  SILVER = 'c3c6da',
  TIMBER = '9c6238',
  RUST = 'a4542f',
  BRONZE = '7a5a3c',
  GOLD = 'e0a63a',
  ORANGE = 'f06a2c',
  SHADE = '3b2247'
const PRAYERS = ['3f73d8', 'fbf4ea', 'd9382f', '3f9a55', 'f4c430']
// Letters as lines from [across 0 to 2, up 0 to 4] to the same.
const LETTERS = {
  ...{ E: '0004 0424 0222 0020', V: '0410 1024', R: '0004 0424 2422 2202 0220', S: '2404 0402 0222 2220 2000', T: '0424 1410' },
  ...{ B: '0004 0414 1413 1302 0222 2220 2000', A: '0014 1420 0222', C: '2404 0400 0020', M: '0004 0412 1224 2420', P: '0004 0424 2422 2202' },
  ...{ 3: '0424 2420 2000 0222', 4: '0402 0222 2420', 5: '2404 0402 0222 2220 2000', 6: '2404 0400 0020 2022 2202' },
}
const snowy = (g, much = 0.5) => dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, much - n)))
const moved = (list, x, y, z) => list.map((g) => g.translate(x, y, z))
const turnedBy = (list, a) => list.map((g) => spin(g, a))
// Something round, from its outline as [how far out, how high] from the bottom to the top.
const lathe = (line, c, n = 20, bump = () => 0) =>
  sheet(
    n,
    line.length - 1,
    (u, v) => {
      const [r, y] = line[Math.round(v * (line.length - 1))],
        a = u * 2 * PI,
        out = r * (1 + bump(u === 1 ? 0 : a, y))
      return [cos(a) * out, y, sin(a) * out, [-sin(a), 0, cos(a)]]
    },
    c,
  )
const dome = (r, y, flat = 1, n = 6) => Array.from({ length: n + 1 }, (_, i) => [max(0.01, r * cos((i / n) * (PI / 2))), y + flat * r * sin((i / n) * (PI / 2))])
// A block of granite, of which no two are the same.
const block = (w, h, d, roll, hard = 0.35) => {
  const k = max(1, w / 1.1)
  return brushed(pillow(w, h, d, pick(STONE, roll), hard, [1, 0, 0], 8), 0.4 * k, 0.14 * k, 1.6)
}
// A square building of stone, as its four sides.
const walls = (w, y0, y1, each = () => {}) => {
  const all = []
  for (let k = 0; k < 4; k++) {
    const on = (g) => all.push(Object.assign(spin(g.translate(0, 0, -w / 2), (k * PI) / 2), { brush: g.brush }))
    masonry(w + 0.09, y0, y1, 0.02).forEach(on)
    each(k, on)
  }
  return all
}
const flat = (x0, x1, y0, y1, c, em = 0) => tint(new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateY(PI).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), c, em, [1, 0, 0])
const rail = (r, y, c, n = 24, posts = n / 2) => [
  ...[0.55, 1.05].map((h) => pipe(Array.from({ length: n + 1 }, (_, i) => [cos((i / n) * 2 * PI) * r, y + h, sin((i / n) * 2 * PI) * r]), 0.04, c, { sides: 4, steps: n })),
  ...Array.from({ length: posts }, (_, i) => ((a) => beam([cos(a) * r, y - 0.1, sin(a) * r], [cos(a) * r, y + 1.08, sin(a) * r], 0.07, 0.07, c))((i / posts) * 2 * PI)),
]

// A shape is a list of pieces, and how long, how wide and how thick the paint on it is. `m` is the thing from landmarks.js, and `ground(x, z)`
// is the height of the snow there, for whatever goes from one place to another.
export const SHAPES = {
  ...KEEPSAKES,
  // The towers on the Mourne Wall: a small square room of granite, with a roof of stone that comes to a point.
  tower({ pillar }) {
    const roll = dice(311),
      w = 3.6,
      h = 3.4
    const all = walls(w, -4, h, (k, on) => {
      for (let u = -w / 2 + 0.3; u < w / 2; u += 0.62) on(block(0.6, 0.3, 0.42, roll).translate(u, h, 0.1))
      if (k) return
      on(brushed(flat(-0.42, 0.42, -0.4, 1.75, SHADE).translate(0, 0, -0.07), 0.5, 0.2, 2))
      on(block(1.4, 0.3, 0.5, roll).translate(0, 1.9, 0))
    })
    if (pillar)
      all.push(
        snowy(pillow(w, 0.4, w, SNOW, 0.3).translate(0, h + 0.1, 0)),
        lathe([[0.36, h], [0.24, h + 1.25], [0.01, h + 1.26]], 'e8e2dc', 4), // the pillar of the map makers
        snowy(pillow(0.5, 0.16, 0.5, SNOW, 0.6).translate(0, h + 1.3, 0)),
      )
    else
      for (let i = 0; i < 5; i++) {
        const s = w * (1 - i / 5.4)
        all.push(...walls(s, h + 0.1 + i * 0.32, h + 0.44 + i * 0.32))
        if (i) all.push(snowy(pillow(s + 0.3, 0.16, s + 0.3, SNOW, 0.25).translate(0, h + 0.13 + i * 0.32, 0)))
        else all.push(snowy(pillow(s + 0.5, 0.18, s + 0.5, SNOW, 0.25).translate(0, h + 0.14, 0)))
        if (i === 4) all.push(block(0.8, 0.6, 0.8, roll, 0.7).translate(0, h + 1.95, 0))
      }
    return [all, 0.5, 0.14, 1.6]
  },
  // A great heap of stones over a grave.
  cairn({ x, z, r, h }, ground) {
    const roll = dice(Math.round(r * 97)),
      line = [[1.04, -0.5], [0.94, 0.1], [0.74, 0.42], [0.47, 0.76], [0.2, 0.97], [0.01, 1]],
      // It lies on the slope as it is.
      foot = (u, v) => ground(x + u, z + v) - ground(x, z),
      high = (t) => {
        const i = max(1, line.findIndex(([a]) => a <= t)),
          [[a, p], [b, q]] = [line[i - 1], line[i]]
        return mix(q, p, (t - b) / (a - b)) * h
      },
      bump = (a, y) => 0.06 * sin(a * 5) + 0.05 * sin(a * 3 + y),
      heap = lathe(line.map(([a, b]) => [a * r, b * h]), SNOW, 26, bump),
      p = heap.attributes.position,
      all = [dye(heap, (a, y, b, n) => (sin(a * 1.9 + y * 2) + sin(b * 2.3 - a) > 0.5 - n * 0.7 ? blend(SNOW, BLUE, max(0, 0.6 - n)) : '9a93a6'))]
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + foot(p.getX(i), p.getZ(i)))
    heap.computeVertexNormals()
    for (let i = 0; i < r * 22; i++) {
      const a = roll() * 2 * PI,
        t = 0.98 * sqrt(roll()),
        s = 0.45 + 0.75 * roll(),
        out = t * r * (1 + bump(a, high(t))),
        [u, v] = [cos(a) * out, sin(a) * out],
        up = high(t) + foot(u, v) + 0.1 * s
      all.push(spin(block(s * 1.3, s * 0.8, s, roll, 0.6), roll() * 3).translate(u, up, v))
      if (roll() < 0.4) all.push(snowy(pillow(s * 1.1, 0.2, s * 0.8, SNOW, 0.7, [1, 0, 0], 8).translate(u, up + s * 0.38, v)))
    }
    return [all, 0.6, 0.18, 1.5]
  },
  // The ice house of Donard Lodge: a dome of rubble over a pit in the ground, and a low passage into it.
  icehouse() {
    const roll = dice(71),
      R = 3,
      H = 2.9,
      all = [brushed(lathe([[R + 0.1, -3], [R, 0], [R, 1.1], ...dome(R, 1.1, 0.6).slice(1)], '8f8796', 22), 0.5, 0.2, 1)]
    for (let y = 0.1; y < H - 0.3; y += 0.34) {
      const r = y < 1.1 ? R : R * sqrt(max(0, 1 - ((y - 1.1) / (0.6 * R)) ** 2)),
        n = floor((2 * PI * r) / 0.62)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.3 * roll()) / n) * 2 * PI
        all.push(spin(block(0.62, 0.36, 0.3, roll), PI / 2 - a).translate(cos(a) * r, y, sin(a) * r))
      }
    }
    all.push(snowy(lathe(dome(R * 0.86, 1.62, 0.6), SNOW, 22, (a) => 0.07 * sin(a * 4)), 0.6))
    // The way in, with an arch of stones over it.
    for (const s of [-1, 1]) all.push(...moved(turnedBy(masonry(2.4, -2, 1.7, 0), (s * -PI) / 2), s * 1.1, 0, -3.6))
    all.push(...moved(masonry(2.2, -2, 1.7, 0), 0, 0, -4.8))
    all.push(brushed(lathe([[1.1, -0.01], [1.1, 0.01]], SHADE, 4), 1, 1, 0))
    all.push(brushed(flat(-0.6, 0.6, -0.6, 1.25, '241536').translate(0, 0, -4.88), 0.6, 0.25, 2.2))
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * PI
      all.push(block(0.42, 0.36, 0.34, roll).translate(cos(a) * 0.78, 1.15 + sin(a) * 0.62, -4.9))
    }
    all.push(snowy(pillow(2.8, 0.8, 3.2, SNOW, 0.55, [0, 0, 1]).translate(0, 1.85, -3.5)))
    return [all, 0.5, 0.15, 1.4]
  },
  // A round floor of steel that stands out over the edge.
  deck({ r }) {
    const all = [brushed(lathe([[r * 0.96, 0.25], [r, 0.3], [r, 0.6], [0.01, 0.62]], STEEL, 28), 0.7, 0.16, 2), ...rail(r - 0.1, 0.6, SILVER, 28)]
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI
      all.push(beam([cos(a) * r * 0.8, -6, sin(a) * r * 0.8], [cos(a) * r * 0.8, 0.4, sin(a) * r * 0.8], 0.22, 0.22, DARK))
    }
    all.push(snowy(pillow(r * 1.5, 0.22, r * 1.5, SNOW, 0.8).translate(0, 0.66, 0)))
    return [all, 0.5, 0.1, 1.8]
  },
  // The Sphinx, on its rock above the Jungfraujoch: halls of glass and metal, a terrace all round, and the dome of the telescope.
  sphinx() {
    const { w, d } = SPHINX,
      roll = dice(17),
      all = [],
      side = (W, D, y0, y1, c, x = 0) => brushed(tint(box(W, y1 - y0, D, x, (y0 + y1) / 2, 0), c, 0, [1, 0, 0]), 1.2, 0.3, 2)
    for (let i = 0; i < 60; i++) {
      const [x, z] = [(roll() - 0.5) * (w + 3), (roll() - 0.5) * (d + 3)]
      all.push(block(4 + 3 * roll(), 5, 4 + 2 * roll(), roll, 0.7).translate(x, -3 + 2 * roll(), z))
    }
    all.push(side(w - 4, d - 2, -12, 4, 'a9a2b4'))
    all.push(side(w - 5, d - 2.4, 4, 9.4, SILVER, -0.5), side(w + 1, d + 1.6, 3.7, 4.1, STEEL))
    for (const s of [-1, 1]) {
      for (let x = -w / 2 + 4; x < w / 2 - 3; x += 2.1) {
        const g = flat(-0.85, 0.85, 5.2, 8.2, 'ffd27a', 0.75).translate(0, 0, -d / 2 + 1.12)
        all.push(brushed(spin(g, s > 0 ? 0 : PI).translate(x, 0, 0), 0.7, 0.2, 2.2))
      }
      for (const h of [4.7, 5.2]) all.push(beam([-w / 2 - 0.4, h, (s * (d + 1.4)) / 2], [w / 2 + 0.4, h, (s * (d + 1.4)) / 2], 0.08, 0.08, DARK), beam([(s * (w + 0.9)) / 2, h, -d / 2 - 0.7], [(s * (w + 0.9)) / 2, h, d / 2 + 0.7], 0.08, 0.08, DARK))
    }
    all.push(snowy(brushed(pillow(w - 4.4, 0.7, d - 1.8, SNOW, 0.25).translate(-0.5, 9.6, 0), 1.2, 0.3, 1.8)))
    // The telescope is under the round roof, and the weather is measured beside it.
    all.push(brushed(lathe([[2.7, 9.2], [2.7, 11.6], ...dome(2.8, 11.7, 0.95)], SILVER, 24).translate(-7.5, 0, 0), 0.9, 0.2, 2))
    all.push(brushed(flat(-0.4, 0.4, 11.8, 14.1, DARK).translate(-7.5, 0, -2.76), 0.5, 0.2, 2), side(5, 5, 9, 12, 'b7b6cb', 6))
    for (const [x, h] of [[5, 16.5], [7, 15], [8, 17.5]]) all.push(beam([x, 11.5, 0.5], [x, h, 0.5], 0.1, 0.1, DARK))
    return [all, 0.9, 0.2, 1.6]
  },
  // The platform of the Royal Walk, which is a crown.
  crown() {
    const all = [brushed(lathe([[2.2, -2], [2.2, 0.35], [2, 0.5], [0.01, 0.5]], STEEL, 20), 0.6, 0.14, 2)]
    for (const h of [0.5, 1.15]) all.push(pipe(Array.from({ length: 21 }, (_, i) => [cos((i / 20) * 2 * PI) * (2.1 + h * 0.16), 0.3 + h, sin((i / 20) * 2 * PI) * (2.1 + h * 0.16)]), 0.09, GOLD, { sides: 6, steps: 40 }))
    for (let i = 0; i < 10; i++) {
      const at = (r, y, k) => [cos((k / 10) * 2 * PI) * r, y, sin((k / 10) * 2 * PI) * r]
      all.push(beam(at(2.15, 0.4, i), at(2.5, 2.6, i + 0.5), 0.12, 0.12, GOLD), beam(at(2.15, 0.4, i + 1), at(2.5, 2.6, i + 0.5), 0.12, 0.12, GOLD))
      all.push(brushed(pillow(0.34, 0.34, 0.34, 'e2473a', 1).translate(...at(2.5, 2.74, i + 0.5)), 0.2, 0.08, 2))
    }
    all.push(snowy(pillow(3.6, 0.2, 3.6, SNOW, 0.8).translate(0, 0.55, 0)))
    return [all, 0.4, 0.08, 1.8]
  },
  // A boulder with plaques of bronze.
  memorial() {
    const roll = dice(9)
    return [
      [
        brushed(pillow(1.9, 2.6, 1, STONE[1], 0.62).translate(0, 0.75, 0), 0.5, 0.16, 2),
        brushed(flat(-0.5, 0.5, 0.85, 1.55, BRONZE).translate(0, 0, -0.53), 0.3, 0.07, 2.4),
        ...[1.4, 1.22, 1.04].map((y) => brushed(flat(-0.38, 0.38, y - 0.03, y + 0.03, GOLD).translate(0, 0, -0.55), 0.2, 0.05, 2)),
        block(0.8, 0.5, 0.7, roll).translate(1.1, 0.1, -0.2),
        block(0.6, 0.4, 0.6, roll).translate(-1.1, 0.1, 0.1),
        snowy(pillow(1.5, 0.35, 0.95, SNOW, 0.7).translate(0, 2.02, 0)),
      ],
      0.4, 0.1, 1.7,
    ]
  },
  // The white ball of a weather radar on its tower.
  dome({ r, h }) {
    const all = [
      brushed(lathe([[r * 0.72, -8], [r * 0.7, h * 0.86], [r * 1.02, h * 0.92], [r * 1.02, h]], 'b4aebd', 20), 0.9, 0.24, 1.8),
      ...rail(r, h, STEEL, 16),
      brushed(lathe([[r * 0.6, h], [r * 0.86, h + r * 0.28], ...dome(r * 0.96, h + r * 0.72, 1)], 'f4f1f6', 22), 0.8, 0.2, 2),
      brushed(flat(-0.5, 0.5, -0.2, 2, DARK).translate(0, 0, -r * 0.72), 0.5, 0.16, 2),
    ]
    for (let y = 3; y < h * 0.8; y += 3) all.push(brushed(flat(-0.45, 0.45, y, y + 1, 'ffd27a', 0.7).translate(0, 0, -r * 0.72), 0.4, 0.14, 2.2))
    return [all, 0.7, 0.18, 1.8]
  },
  // A skier in bronze, in the crouch that Hannes Schneider taught to the world.
  skier() {
    const c = BRONZE,
      all = [
        ...walls(1.6, -2, 0.85),
        snowy(pillow(1.8, 0.24, 1.8, SNOW, 0.35).translate(0, 0.92, 0)),
        pillow(0.62, 0.75, 0.48, c, 0.75).rotateX(0.5).translate(0, 2.12, 0.02),
        pillow(0.29, 0.34, 0.31, c, 0.95).translate(0, 2.62, -0.26),
        beam([0, 2.3, -0.1], [0, 2.56, -0.24], 0.17, 0.17, c),
        pillow(0.34, 0.12, 0.42, blend(c, SHADE, 0.3), 0.8).translate(0, 2.76, -0.28),
        pillow(0.52, 0.42, 0.5, c, 0.8).translate(0, 1.76, 0.2),
      ]
    for (const s of [-1, 1])
      all.push(
        pipe([[s * 0.15, 1.75, 0.18], [s * 0.18, 1.5, -0.22], [s * 0.17, 1.12, 0.06]], [0.15, 0.13, 0.09], c),
        pipe([[s * 0.3, 2.36, -0.1], [s * 0.48, 2.06, -0.2], [s * 0.42, 1.94, -0.52]], [0.11, 0.09, 0.07], c),
        beam([s * 0.17, 1.06, 0.85], [s * 0.17, 1.06, -0.95], 0.11, 0.05, c),
        beam([s * 0.17, 1.06, -0.93], [s * 0.17, 1.24, -1.18], 0.1, 0.05, c),
        beam([s * 0.42, 1.98, -0.56], [s * 0.56, 1.35, 0.95], 0.045, 0.045, c),
      )
    return [all, 0.26, 0.06, 2]
  },
  // The cross on a summit, as nearly every mountain of the Alps has one, with four ropes that hold it in the wind.
  cross() {
    const all = [beam([0, -1.5, 0], [0, 5, 0], 0.3, 0.26, TIMBER), beam([-1.35, 3.8, 0], [1.35, 3.8, 0], 0.24, 0.28, TIMBER)],
      roll = dice(5)
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) all.push(beam([0, 3.4, 0], [x * 1.9, -0.4, z * 1.9], 0.03, 0.03, STEEL))
    for (let i = 0; i < 9; i++) all.push(block(0.5 + 0.3 * roll(), 0.4, 0.5, roll).translate(cos(i * 0.7) * 0.5, 0.1 + 0.2 * roll(), sin(i * 0.7) * 0.5))
    all.push(snowy(pillow(2.5, 0.16, 0.34, SNOW, 0.5).translate(0, 4, 0)), snowy(pillow(0.42, 0.2, 0.4, SNOW, 0.6).translate(0, 5.02, 0)))
    return [all, 0.45, 0.09, 1.8]
  },
  // A figure of stacked stones with its arms out, which shows the way.
  inukshuk() {
    const roll = dice(23),
      all = []
    for (const [w, h, d, x, y] of [
      [0.62, 1.1, 0.7, -0.52, 0.35], [0.6, 1.1, 0.66, 0.52, 0.35], [1.9, 0.38, 0.8, 0, 1.06], [1.15, 0.42, 0.7, 0.04, 1.44],
      [2.7, 0.34, 0.66, 0, 1.8], [0.9, 0.3, 0.6, -0.02, 2.11], [0.56, 0.5, 0.5, 0.02, 2.48],
    ])
      all.push(brushed(block(w, h, d, roll), 0.4, 0.14, 2.2).translate(x, y, 0))
    all.push(snowy(pillow(0.5, 0.14, 0.44, SNOW, 0.6).translate(0.02, 2.75, 0)))
    for (const s of [-1, 1]) all.push(snowy(pillow(0.85, 0.14, 0.55, SNOW, 0.6).translate(s * 0.88, 2, 0)))
    return [all, 0.35, 0.1, 1.9]
  },
  // A bridge that hangs on ropes from one side to the other.
  bridge(m, ground) {
    const long = hypot(m.to[0] - m.x, m.to[1] - m.z),
      drop = ground(...m.to) - ground(m.x, m.z),
      all = [],
      n = 52,
      y = (t, high, sag) => high + drop * t - 4 * sag * t * (1 - t),
      line = (high, sag, x, wide, c) => {
        for (let i = 0; i < n; i++) all.push(beam([x, y(i / n, high, sag), (i / n) * long], [x, y((i + 1) / n, high, sag), ((i + 1) / n) * long], wide, wide, c))
      }
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n]
      all.push(beam([0, y(a, 1, 2.6), a * long], [0, y(b, 1, 2.6), b * long], 1.5, 0.12, STEEL))
      all.push(snowy(pillow(1.2, 0.16, long / n + 0.3, SNOW, 0.5, [0, 0, 1], 8).translate(0, y((a + b) / 2, 1.1, 2.6), ((a + b) / 2) * long)))
      for (const s of [-1, 1]) all.push(beam([s * 0.75, y(a, 1, 2.6), a * long], [s * 1, y(a, 4.7, 5.2), a * long], 0.04, 0.04, DARK))
    }
    for (const s of [-1, 1]) {
      line(4.7, 5.2, s, 0.11, 'd0432c')
      line(2.1, 2.6, s * 0.8, 0.06, STEEL)
      for (const e of [0, 1]) all.push(beam([s * 1.1, e * drop - 5, e * long], [s * 1.1, e * drop + 5, e * long], 0.4, 0.4, 'd0432c'))
    }
    for (const e of [0, 1]) all.push(beam([-1.2, e * drop + 4.8, e * long], [1.2, e * drop + 4.8, e * long], 0.3, 0.36, 'd0432c'))
    return [all, 0.8, 0.09, 1.5]
  },
  // A pine cone as tall as two people.
  pinecone() {
    const all = [brushed(lathe([[0.5, -0.4], [0.95, 0.5], [1.02, 1.2], [0.72, 2.3], [0.2, 3.3], [0.01, 3.5]], '6b3f26', 14), 0.4, 0.14, 1.4)]
    for (let i = 0; i < 118; i++) {
      const t = i / 118,
        a = i * 2.39996,
        y = 0.15 + 3.2 * t,
        r = 1.03 * sin(PI * min(1, 0.24 + t * 0.76)) ** 0.8 + 0.06,
        s = 0.58 - 0.3 * t
      all.push(spin(brushed(pillow(0.34, s * 0.34, s, blend('a0693c', '7a4a2a', (i * 0.37) % 1), 0.8, [0, 0, 1], 7).rotateX(0.55), 0.25, 0.09, 2), PI / 2 - a).translate(cos(a) * r, y, sin(a) * r))
      if (i % 3 === 0) all.push(spin(snowy(pillow(0.26, 0.1, s * 0.7, SNOW, 0.8, [0, 0, 1], 6)), PI / 2 - a).translate(cos(a) * (r + 0.08), y + 0.12, sin(a) * (r + 0.08)))
    }
    return [all, 0.3, 0.1, 1.6]
  },
  // Two garden chairs for giants.
  chairs() {
    const all = [],
      chair = (c) => {
        const l = []
        for (let i = -3; i <= 3; i++) l.push(beam([i * 0.29, 0.75, 0.5], [i * 0.36, 3.1 - 0.05 * i * i, 1.35], 0.24, 0.07, c))
        for (let i = 0; i < 6; i++) l.push(beam([-1.05, 1.1 - i * 0.06, -0.9 + i * 0.29], [1.05, 1.1 - i * 0.06, -0.9 + i * 0.29], 0.25, 0.07, c))
        for (const s of [-1, 1])
          l.push(beam([s * 1.15, -0.6, -0.9], [s * 1.15, 1.7, -0.9], 0.2, 0.1, c), beam([s * 1.15, 1.72, -1.1], [s * 1.15, 1.72, 1], 0.36, 0.09, c), beam([s * 1.1, 1.05, -0.9], [s * 1.1, -0.2, 1.5], 0.1, 0.24, c), beam([s * 1.1, 1.7, 0.85], [s * 1.1, 0.6, 0.75], 0.1, 0.16, c))
        l.push(snowy(pillow(1.9, 0.3, 1.5, SNOW, 0.6).translate(0, 1.12, -0.25)))
        return l
      }
    all.push(...moved(chair('d9482f'), -1.7, 0, 0), ...moved(chair('2f6fb8'), 1.7, 0, 0))
    return [all, 0.45, 0.09, 1.8]
  },
  // The bowl that the Olympic flame burned in, and the flame, which burns again here.
  flame() {
    const all = [
      ...walls(1.6, -2, 0.7),
      brushed(lathe([[0.34, 0.6], [0.24, 3], [0.22, 6.6], [0.5, 7], [1.15, 7.7], [1.25, 8], [1.1, 8], [0.01, 7.8]], SILVER, 18), 0.6, 0.12, 2),
      snowy(pillow(1.9, 0.22, 1.9, SNOW, 0.3).translate(0, 0.72, 0)),
    ]
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = i ? 0.55 : 0,
        h = i ? 1.2 + 0.5 * sin(i * 2) : 2.5
      all.push(brushed(lathe([[0.32, 7.7], [0.4, 7.7 + h * 0.3], [0.2, 7.7 + h * 0.7], [0.01, 7.7 + h]], i % 3 ? 'ff8a2a' : 'ffd25a', 7).translate(cos(a) * r, 0, sin(a) * r), 0.6, 0.12, 2.4))
    }
    for (const g of all.slice(-9)) for (let i = 0; i < g.attributes.col.count; i++) g.attributes.col.setW(i, 1)
    return [all, 0.5, 0.12, 1.8]
  },
  // The long way in of a ski jump, on its legs, with a house at the top of it and the edge where they take off.
  jump(m, ground) {
    const long = hypot(m.to[0] - m.x, m.to[1] - m.z),
      drop = ground(...m.to) - ground(m.x, m.z),
      y = (t) => runIn(m, drop, t),
      n = 24,
      way = turned(m),
      half = JUMP / 2,
      all = [
        brushed(snowy(sheet(1, n, (u, v) => [(0.5 - u) * JUMP, y(v), v * long, [0, 0, 1]], SNOW), 0.5), 1.4, 0.24, 2.2),
        brushed(sheet(1, n, (u, v) => [(u - 0.5) * JUMP, y(v) - 0.9, v * long, [0, 0, 1]], '8d86a6'), 1.6, 0.4, 1.4),
      ]
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n]
        all.push(brushed(beam([s * half, y(a) - 0.1, a * long], [s * half, y(b) - 0.1, b * long], 0.28, 1.9, i % 2 ? '3f6fc0' : '4a7ccc'), 1, 0.24, 2))
        all.push(beam([s * 0.35, y(a) + 0.03, a * long], [s * 0.35, y(b) + 0.03, b * long], 0.16, 0.05, '7fa6e6'))
      }
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          v = t * long,
          under = ground(m.x + v * sin(way) + s * 2.6 * cos(way), m.z + v * cos(way) - s * 2.6 * sin(way)) - ground(m.x, m.z)
        if (y(t) - 0.8 > under) all.push(beam([s * 2.6, under - 2, v], [s * 2.6, y(t) - 0.8, v], 0.55, 0.55, 'a9a2b4'))
      }
    }
    // Where they wait for their turn.
    const top = m.up
    all.push(brushed(tint(box(JUMP + 1, 3.6, 4.5, 0, top + 1.6, -2.4), 'd9cfd2', 0, [1, 0, 0]), 0.9, 0.22, 2))
    all.push(brushed(spin(flat(-2.4, 2.4, top + 0.9, top + 2.6, 'ffd27a', 0.8), PI).translate(0, 0, -0.12), 0.7, 0.18, 2.2))
    all.push(snowy(pillow(JUMP + 1.6, 0.8, 5.2, SNOW, 0.35).translate(0, top + 3.6, -2.4)))
    for (const x of [-3, 3]) for (const z of [-4, -1]) all.push(beam([x, -5, z], [x, top, z], 0.6, 0.6, 'a9a2b4'))
    return [all, 0.9, 0.2, 1.6]
  },
  // The sock that shows a pilot where the wind comes from.
  windsock() {
    const all = [beam([0, -1, 0], [0, 6, 0], 0.13, 0.13, SILVER)]
    for (let i = 0; i < 5; i++) {
      const at = (k) => [0, 5.7 - 0.05 * k * k, 0.2 + k * 0.62]
      all.push(brushed(pipe([at(i), at(i + 1)], [0.42 - i * 0.055, 0.42 - (i + 1) * 0.055], i % 2 ? 'fbf4ea' : ORANGE, { sides: 10, steps: 1 }), 0.3, 0.09, 2.2))
    }
    return [all, 0.4, 0.08, 1.8]
  },
  // The garnet chapel: a crystal with twelve faces, all of them the same, clad in steel that has rusted.
  garnet() {
    const all = [brushed(lathe([[3.1, -5], [3.1, 0.5], [0.01, 0.5]], 'b4aebd', 6), 0.7, 0.2, 1.8)],
      size = 4.55,
      up = new THREE.Vector3(1, 1, 1).normalize(),
      stand = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0)),
      corner = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(size).applyQuaternion(stand).add(new THREE.Vector3(0, 6.9, 0)),
      axes = [[1, 1, 0], [1, 0, 1], [0, 1, 1]]
    for (const [i, j, k] of axes)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          // One face, between two corners that are sharp and two that are blunt.
          const n = i ? (j ? [s, t, 0] : [s, 0, t]) : [0, s, t],
            free = i ? (j ? 2 : 1) : 0,
            sharp = (n[0] ? [[n[0] * 2, 0, 0]] : []).concat(n[1] ? [[0, n[1] * 2, 0]] : [], n[2] ? [[0, 0, n[2] * 2]] : []),
            blunt = [-1, 1].map((e) => n.map((v, q) => (q === free ? e : v))),
            [A, C] = sharp.map((p) => corner(...p)),
            [B, D] = blunt.map((p) => corner(...p)),
            face = corner(n[0], n[1], n[2]).sub(new THREE.Vector3(0, 6.9, 0)),
            right = B.clone().sub(A).cross(D.clone().sub(A)).dot(face) > 0,
            [P, Q] = right ? [B, D] : [D, B],
            along = P.clone().sub(A).normalize().toArray(),
            N = 6
          // Plates of steel, each with a rust of its own.
          for (let a = 0; a < N; a++) {
            const tone = blend(RUST, a % 2 ? '7c3a2a' : 'c26a3a', 0.12 + 0.3 * abs(sin(a * 7.3 + i * 3 + s + t * 2)))
            const at = (u, v) => A.clone().addScaledVector(P.clone().sub(A), u).addScaledVector(Q.clone().sub(A), v)
            all.push(brushed(sheet(1, 1, (u, v) => [...at((1 - v) * 1, (a + u) / N).toArray(), along], tone), 1.1, 0.24, 2))
          }
          if (face.y > 2) {
            const mid = A.clone().add(C).multiplyScalar(0.5)
            all.push(snowy(brushed(sheet(3, 3, (u, v) => {
              const p = A.clone().addScaledVector(P.clone().sub(A), 0.06 + 0.88 * (1 - v)).addScaledVector(Q.clone().sub(A), 0.06 + 0.88 * u)
              return [...p.addScaledVector(face.clone().normalize(), 0.12).toArray(), along]
            }, SNOW), 1, 0.3, mid.y > 9 ? 1.6 : 0.6)))
          }
        }
    all.push(brushed(flat(-0.9, 0.9, 0.3, 3, 'ffc65a', 0.9).translate(0, 0, -4.1), 0.6, 0.18, 2.2), beam([0, 0.3, -7], [0, 1.2, -4], 2, 0.3, 'b4aebd'))
    return [all, 0.9, 0.2, 1.7]
  },
  // The church of St. Johann in Davos. The weather has turned its spire round by an eighth.
  spire() {
    const { w, d, h, r, tower: T, high, tip } = SPIRE,
      all = [],
      WHITE = 'f0e6d8',
      ROOF = '7d6470',
      z0 = -d / 2 - T / 2 + 0.5,
      wall = (W, y0, y1, out, list) => {
        const c = tint(new THREE.PlaneGeometry(W, y1 - y0).rotateY(PI).translate(0, (y0 + y1) / 2, -out), WHITE, 0, [1, 0, 0])
        list.push(brushed(dye(c, (_, y) => blend(WHITE, 'b9a9bd', max(0, 0.35 - y / 30))), 1.1, 0.26, 2))
      },
      nave = []
    for (const s of [-1, 1]) {
      const side = []
      wall(d, -6, h, w / 2, side)
      for (let u = -d / 2 + 4; u < d / 2 - 2; u += 5.2) side.push(...casement(u, h * 0.55, 1.5, 5.4, 7 + u).map((g) => g.translate(0, 0, -w / 2)))
      nave.push(...turnedBy(side, (s * PI) / 2))
      // The roof, and the snow on it.
      const slope = (lift, c, grow, y1 = 1) => sheet(4, 8, (u, v) => [s * (w / 2 + grow) * (1 - u * y1), h - (grow * r) / (w / 2) + u * y1 * (r + (grow * r) / (w / 2)) + lift, (s > 0 ? v - 0.5 : 0.5 - v) * -(d + 1), [0, 0, 1]], c)
      nave.push(brushed(slope(0, ROOF, 0.6), 0.9, 0.26, 1.6), brushed(snowy(slope(0.35, SNOW, 0.5), 0.7), 1.1, 0.3, 2.4))
    }
    for (const e of [0, PI]) {
      const end = []
      wall(w, -6, h, d / 2, end)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([w / 2, h, -d / 2, -w / 2, h, -d / 2, 0, h + r, -d / 2], 3))
      g.computeVertexNormals()
      end.push(brushed(tint(g, WHITE, 0, [1, 0, 0]), 1, 0.26, 2))
      nave.push(...turnedBy(end, e))
    }
    all.push(...nave)
    for (let k = 0; k < 4; k++) {
      const side = []
      wall(T, -6, high, T / 2, side)
      for (const y of [high * 0.45, high * 0.82]) side.push(...casement(0, y, 1.5, 3, 31 + k).map((g) => g.translate(0, 0, -T / 2)))
      side.push(beam([-T / 2 - 0.2, high * 0.64, -T / 2 - 0.1], [T / 2 + 0.2, high * 0.64, -T / 2 - 0.1], 0.35, 0.4, 'cdb9b4'))
      side.push(brushed(lathe([[1.35, -0.06], [1.35, 0.06], [0.01, 0.1]], 'f7d774', 18).rotateX(-PI / 2).translate(0, high * 0.68, -T / 2 - 0.12), 0.4, 0.12, 2))
      const point = new THREE.BufferGeometry()
      point.setAttribute('position', new THREE.Float32BufferAttribute([T / 2, high, -T / 2, -T / 2, high, -T / 2, 0, high + 5.4, -T / 2 + 0.6], 3))
      point.computeVertexNormals()
      side.push(brushed(tint(point, WHITE, 0, [1, 0, 0]), 0.9, 0.24, 2))
      all.push(...moved(turnedBy(side, (k * PI) / 2), 0, 0, z0))
    }
    const twist = (PI / 4) * 1.05,
      y1 = high + 0.5
    all.push(
      brushed(
        dye(
          sheet(
            8,
            26,
            (u, v) => {
              const y = mix(y1, tip, v),
                a = u * 2 * PI + PI / 8 + twist * v,
                out = (T / 2) * 1.06 * (1 - v) ** 1.05 + 0.06
              return [cos(a) * out, y, sin(a) * out, [0.35 * -sin(a), 1, 0.35 * cos(a)]]
            },
            ROOF,
          ),
          (x, y, z) => blend(ROOF, (floor((atan2(z, x) - (twist * (y - y1)) / (tip - y1)) / (PI / 4) + 20) % 2 ? 'a88590' : '5b4560'), 0.45),
        ),
        1.4, 0.24, 2.6,
      ).translate(0, 0, z0),
      beam([0, tip - 0.5, z0], [0, tip + 2.6, z0], 0.12, 0.12, GOLD),
      beam([-0.7, tip + 1.7, z0], [0.7, tip + 1.7, z0], 0.12, 0.12, GOLD),
      brushed(pillow(0.8, 0.8, 0.8, GOLD, 1).translate(0, tip + 0.3, z0), 0.3, 0.12, 2),
    )
    return [all, 1, 0.24, 1.8]
  },
  // A brush that somebody has stuck into the snow, with the paint still wet on it.
  brush() {
    const all = [
      brushed(lathe([[0.55, -1.2], [0.95, 0.1], [0.9, 1.2], [0.62, 2.2]], '3f73d8', 16, (a) => 0.07 * sin(a * 7)), 0.9, 0.12, 2.6),
      brushed(lathe([[0.62, 2.1], [0.66, 2.3], [0.56, 3.7], [0.5, 3.8]], SILVER, 18), 0.4, 0.12, 2.2),
      brushed(lathe([[0.5, 3.7], [0.6, 5], [0.46, 7], [0.26, 10], [0.2, 10.6], [0.01, 10.8]], 'c83f33', 16), 0.9, 0.14, 2.2),
      brushed(lathe([[0.27, 9.4], [0.24, 10]], 'fbf4ea', 14), 0.4, 0.12, 2),
    ]
    for (const [r, y, c] of [[2.6, 0.02, '4f86ea'], [1.7, 0.1, '3f73d8']]) all.push(brushed(pillow(r * 2, 0.24, r * 1.7, c, 1, [1, 0, 0.3], 14).translate(0.3, y, -0.2), 0.8, 0.16, 2.2))
    for (const [x, z, s] of [[3, 0.8, 0.5], [-2.8, 1.3, 0.7], [2.1, -2.4, 0.4], [-2, -2.1, 0.35]]) all.push(brushed(pillow(s * 2, 0.16, s * 1.6, '4f86ea', 1).translate(x, 0.02, z), 0.4, 0.12, 2))
    for (const g of all.slice(0, 4)) {
      g.rotateX(0.16)
      g.attributes.along.applyMatrix4(new THREE.Matrix4().makeRotationX(0.16))
    }
    return [all, 0.6, 0.14, 2]
  },
  // A gold frame that stands in the snow, wide enough to ski through.
  frame() {
    const all = [],
      [w, h] = [4.6, 7]
    for (const [a, b] of [[[-w, -4, 0], [-w, h, 0]], [[w, -4, 0], [w, h, 0]], [[-w - 0.5, h, 0], [w + 0.5, h, 0]]]) {
      all.push(brushed(beam(a, b, 1, 0.5, GOLD), 0.7, 0.14, 2.2), brushed(beam(a, b, 0.62, 0.72, 'f4cf6e'), 0.7, 0.12, 2.2), brushed(beam(a, b, 0.26, 0.84, 'b87a28'), 0.6, 0.1, 2))
    }
    for (const s of [-1, 1]) {
      all.push(brushed(pillow(1.6, 1.6, 1, 'f4cf6e', 0.9).translate(s * w, h, 0), 0.4, 0.12, 2.2), brushed(pillow(0.7, 0.7, 1.2, 'b87a28', 0.9).translate(s * w, h, 0), 0.3, 0.1, 2))
      for (let y = 1; y < h - 1; y += 1.5) all.push(brushed(pillow(0.7, 0.5, 0.95, 'ffe08a', 0.9).translate(s * w, y, 0), 0.3, 0.1, 2))
    }
    for (let x = -3; x <= 3; x += 1.5) all.push(brushed(pillow(0.5, 0.7, 0.95, 'ffe08a', 0.9).translate(x, h, 0), 0.3, 0.1, 2))
    all.push(snowy(pillow(w * 2 + 0.8, 0.3, 0.9, SNOW, 0.4).translate(0, h + 0.55, 0)))
    return [all, 0.5, 0.12, 2]
  },
  // A tube of paint, rolled up from its end, with a worm of paint that has come out of it.
  tube() {
    const all = [
      // It is round at its shoulders and flat at the end.
      brushed(sheet(18, 8, (u, v) => {
        const a = -u * 2 * PI,
          [rx, ry] = [mix(0.85, 1.12, v), mix(0.82, 0.1, v ** 1.4)]
        return [cos(a) * rx, 0.75 * (1 - v * 0.75) + sin(a) * ry, -1.3 + v * 3.6, [0, 0, 1]]
      }, 'e9e7f2'), 0.7, 0.16, 2.2),
      brushed(sheet(18, 2, (u, v) => {
        const a = -u * 2 * PI
        return [cos(a) * mix(0.9, 0.98, v), 0.75 * (1 - v * 0.3) + sin(a) * mix(0.84, 0.62, v), -0.7 + v * 1.7, [0, 0, 1]]
      }, 'f0a437'), 0.6, 0.16, 2.2),
      brushed(pillow(2.2, 0.5, 0.55, SILVER, 0.8).translate(0, 0.3, 2.35), 0.5, 0.14, 2),
      brushed(lathe([[0.85, 0], [0.4, 0.4], [0.38, 0.8], [0.3, 0.8]], SILVER, 14).rotateX(-PI / 2).translate(0, 0.75, -1.3), 0.4, 0.12, 2),
      brushed(pipe([[0, 0.75, -2], [0.1, 0.55, -2.7], [-0.5, 0.25, -3.4], [0.5, 0.22, -4], [1.3, 0.2, -3.4], [1.9, 0.15, -4.2]], [0.27, 0.32, 0.34, 0.33, 0.3, 0.06], 'f0a437', { sides: 9 }), 0.7, 0.14, 2.4),
      brushed(lathe([[0.42, 0], [0.42, 0.55], [0.01, 0.6]], 'fbf4ea', 10).translate(-1.7, -0.05, -2.6), 0.3, 0.1, 2),
      snowy(pillow(1.3, 0.26, 1.7, SNOW, 0.8).translate(0, 1.42, 0.2)),
    ]
    return [all, 0.5, 0.13, 2]
  },
  // Steps of wood over the wall.
  stile() {
    const all = []
    for (const s of [-1, 1]) for (const e of [-1, 1]) all.push(beam([s * 0.38, -0.7, e * 1.05], [s * 0.38, 1.35, e * 0.22], 0.1, 0.12, TIMBER))
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) all.push(beam([-0.45, 0.1 + i * 0.36, e * (0.8 - i * 0.145)], [0.45, 0.1 + i * 0.36, e * (0.8 - i * 0.145)], 0.2, 0.06, 'b27a4a'))
    all.push(beam([-0.5, 1.36, 0], [0.5, 1.36, 0], 0.5, 0.08, 'b27a4a'), snowy(pillow(0.9, 0.12, 0.46, SNOW, 0.6).translate(0, 1.44, 0)))
    return [all, 0.3, 0.07, 1.9]
  },
  // Prayer flags on strings, from a pole down to the snow all round. The five colours always come in the same order.
  flags({ x, z, n, h = 2 }, ground) {
    const roll = dice(n * 41 + 7),
      all = [beam([0, -1, 0], [0, h + 0.1, 0], 0.09, 0.09, TIMBER)]
    for (let i = 0; i < 7; i++) all.push(block(0.5, 0.35, 0.45, roll).translate(cos(i * 0.9) * 0.36, 0.08 + 0.1 * roll(), sin(i * 0.9) * 0.36))
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5 * roll()) / n) * 2 * PI,
        long = h * (1.9 + 0.7 * roll()),
        [u, v] = [cos(a) * long, sin(a) * long],
        foot = ground(x + u, z + v) - ground(x, z),
        at = (t) => [u * t, mix(h, foot, t) - 0.9 * h * 0.35 * t * (1 - t), v * t],
        many = Math.round(long / 0.36)
      all.push(pipe([0, 0.25, 0.5, 0.75, 1].map(at), 0.018, 'efe6da', { sides: 3, steps: 8 }))
      for (let i = 1; i < many - 1; i++) {
        const [p, q, r] = at(i / many),
          g = tint(box(0.3, 0.3, 0.02, 0, -0.17, 0), PRAYERS[i % 5], 0, [1, 0, 0])
        all.push(brushed(spin(g.rotateX(0.5 * (roll() - 0.5)), -a).translate(p, q, r), 0.26, 0.09, 2.4))
      }
    }
    return [all, 0.25, 0.07, 1.8]
  },
  // The weather is measured here: a mast on three legs, with a cross arm for the wind, a box, and a panel that makes power from the sun.
  station() {
    const all = [beam([0, -0.5, 0], [0, 2.3, 0], 0.09, 0.09, SILVER), beam([-0.85, 2, 0], [0.85, 2, 0], 0.06, 0.06, SILVER)]
    for (let i = 0; i < 3; i++) all.push(beam([0, 1.3, 0], [cos(i * 2.09) * 0.9, -0.4, sin(i * 2.09) * 0.9], 0.07, 0.07, SILVER))
    for (const s of [-1, 1]) {
      all.push(beam([s * 0.8, 2, 0], [s * 0.8, 2.3, 0], 0.05, 0.05, DARK))
      for (let i = 0; i < 3; i++) all.push(pillow(0.13, 0.13, 0.13, DARK, 1).translate(s * 0.8 + cos(i * 2.09) * 0.14, 2.32, sin(i * 2.09) * 0.14))
    }
    all.push(brushed(tint(box(0.42, 0.5, 0.26, 0, 1, -0.16), 'f4f1f6', 0, [1, 0, 0]), 0.24, 0.08, 2))
    all.push(brushed(tint(box(0.7, 0.5, 0.05, 0, 0, 0), '34458c', 0, [1, 0, 0]).rotateX(0.5).translate(0, 1.55, 0.22), 0.3, 0.08, 2.2))
    all.push(snowy(pillow(1.5, 0.3, 1.5, SNOW, 0.8).translate(0, 0, 0)))
    return [all, 0.22, 0.06, 2]
  },
  // The sign at the very top. Its words hang on it, see `lettered`.
  summit() {
    const { w, h, y } = SUMMIT,
      all = [-1, 1].map((s) => beam([s * (w / 2 - 0.12), -0.8, 0.07], [s * (w / 2 - 0.12), y + h + 0.12, 0.07], 0.11, 0.11, TIMBER))
    all.push(brushed(beam([-w / 2, y + h / 2, 0], [w / 2, y + h / 2, 0], 0.07, h, INKS.way), 0.5, 0.1, 1.8))
    for (const e of [0, 1]) all.push(beam([-w / 2 - 0.04, y + e * h, -0.01], [w / 2 + 0.04, y + e * h, -0.01], 0.11, 0.07, GOLD))
    all.push(snowy(pillow(w + 0.1, 0.13, 0.26, SNOW, 0.6).translate(0, y + h + 0.09, 0)))
    // The white scarves that people tie to it, and what the wind has made of them.
    for (const [x, c, k] of [[-1.16, 'f7f4ff', 1], [-1.2, 'f4c430', 0.7], [1.12, 'f7f4ff', 0.8]]) all.push(brushed(pipe([[x, y + 0.72, -0.02], [x + 0.12, y + 0.5, -0.16], [x + 0.2, y + 0.24, -0.1], [x + 0.34 * k, y - 0.25 * k, -0.22]], [0.05, 0.075, 0.06, 0.03], c, { sides: 5, flat: 0.35 }), 0.2, 0.05, 2)) // prettier-ignore
    all.push(...[-1, 0.2, 0.9].map((x, i) => snowy(pillow(0.8, 0.3 + 0.08 * i, 0.7, SNOW, 0.85).translate(x, 0.02, 0.1))))
    return [all, 0.3, 0.07, 1.9]
  },
  // A board with the name of a place on it, on two long poles, because it may stand on a slope.
  name({ id }) {
    const { w, h, y } = NAME,
      all = [-1, 1].map((s) => beam([s * (w / 2 - 0.14), -4, 0.07], [s * (w / 2 - 0.14), y + h + 0.12, 0.07], 0.11, 0.11, TIMBER))
    all.push(brushed(beam([-w / 2, y + h / 2, 0], [w / 2, y + h / 2, 0], 0.07, h, INKS[placed(id)]), 0.5, 0.1, 1.8))
    all.push(snowy(pillow(w + 0.1, 0.13, 0.26, SNOW, 0.6).translate(0, y + h + 0.05, 0)))
    return [all, 0.3, 0.07, 1.9]
  },
  // A small shrine of stones, as people build them in the Himalaya: a square foot, a dome and a spire, and a plate that says whom it is for.
  shrine() {
    const roll = dice(1953),
      all = [tint(box(2.2, 1.4, 2.2, 0, -0.7, 0), '7f7890', 0, [1, 0, 0])]
    for (const [w, y, h] of [[2.3, 0, 0.5], [1.9, 0.5, 0.42], [1.5, 0.92, 0.34]]) {
      all.push(tint(box(w - 0.3, h, w - 0.3, 0, y + h / 2, 0), '7f7890', 0, [1, 0, 0]))
      const n = Math.round(w / 0.42)
      for (let side = 0; side < 4; side++)
        for (let i = 0; i < n; i++) all.push(spin(block(w / n + 0.05, h * (0.92 + 0.2 * roll()), 0.36, roll, 0.4).translate(((i + 0.5) / n - 0.5) * w, y + h / 2, w / 2 - 0.16), (side * PI) / 2))
    }
    all.push(brushed(lathe([[0.62, 1.2], [0.7, 1.45], [0.62, 1.78], [0.36, 2], [0.01, 2.06]], 'f3eee9', 18), 0.35, 0.1, 2))
    all.push(brushed(lathe([[0.2, 1.98], [0.17, 2.2], [0.1, 2.5], [0.02, 2.75]], GOLD, 12), 0.2, 0.06, 2))
    all.push(brushed(beam([-PLATE.w / 2 - 0.05, PLATE.y, -1.22], [PLATE.w / 2 + 0.05, PLATE.y, -1.22], 0.08, PLATE.h + 0.1, BRONZE), 0.3, 0.07, 2))
    all.push(snowy(pillow(3.4, 0.4, 3.4, SNOW, 0.85).translate(0, -0.02, 0)), snowy(pillow(1.2, 0.14, 0.5, SNOW, 0.7).translate(0, 1.32, 0.62)))
    return [all, 0.32, 0.09, 1.8]
  },
  guide(m) {
    const top = armAt(m.arms, 0) + 0.3,
      all = [beam([0, -1, 0], [0, top, 0], 0.13, 0.13, TIMBER), snowy(pillow(0.24, 0.12, 0.24, SNOW, 0.8).translate(0, top + 0.04, 0)), snowy(pillow(0.9, 0.34, 0.9, SNOW, 0.9))]
    m.arms.forEach((arm, i) => {
      const { long, high } = ARM,
        c = INKS[arm.tone || 'peak'],
        tip = new THREE.Shape([[0.04, -high / 2], [long, -high / 2], [long + 0.24, 0], [long, high / 2], [0.04, high / 2]].map(([x, y]) => new THREE.Vector2(x, y)))
      const board = brushed(tint(new THREE.ExtrudeGeometry(tip, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035), c, 0, [1, 0, 0]), 0.4, 0.08, 1.7),
        snow = brushed(snowy(pillow(long, 0.07, 0.12, SNOW, 0.6).translate(long / 2 + 0.05, high / 2 + 0.02, 0)), 0.3, 0.06, 1.8)
      for (const g of [board, snow]) all.push(Object.assign(spin(g, bearing(m, arm)).translate(0, armAt(m.arms, i), 0), { brush: g.brush }))
    })
    return [all, 0.3, 0.07, 1.9]
  },
  // A grand hotel that is only ever seen from across the valley: pale walls that go down into the slope, and steep blue-green roofs. They are darker than the real ones, because the haze takes most of it.
  hotel({ wings }) {
    const all = []
    for (const [x, z, u, v, wide, high] of wings) {
      const long = hypot(u - x, v - z),
        put = (g, c, y, brush) => all.push(brushed(spin(tint(g.translate(0, y, 0), c, 0, [0, 0, 1]), atan2(u - x, v - z)).translate((x + u) / 2, 0, (z + v) / 2), ...brush)),
        steep = min(16, wide * 0.42),
        roof = new THREE.BoxGeometry(wide + 2, steep, long + 2),
        p = roof.attributes.position
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.12, p.getY(i), p.getZ(i) - Math.sign(p.getZ(i)) * min(long, wide) * 0.36)
      roof.computeVertexNormals()
      put(new THREE.BoxGeometry(wide, high + 30, long), 'fff0c8', high / 2 - 15, [9, 3, 1.5])
      put(new THREE.BoxGeometry(wide + 0.8, 1.6, long + 0.8), '8d7f9c', high * 0.5, [9, 1.4, 1.5])
      put(roof, '0b3f52', high + steep / 2, [8, 2.6, 1.6])
    }
    return [all, 9, 3, 1.5]
  },
  // The tents of a camp, each on the snow where it stands.
  tents(m, ground) {
    const all = []
    camp(m).forEach(({ u, v, a, r, h }, i) => {
      const c = i < (m.mess || 0) ? ['f2b632', '3f73d8'][i % 2] : ['f08a24', 'f2b632', 'e2503a', 'f5a02c'][i % 4],
        y = ground(m.x + u, m.z + v) - ground(m.x, m.z),
        one = [brushed(dye(lathe([[r, -0.5], [r, 0.02], ...dome(r, 0.05, (h - 0.05) / r, 7)], c, 18), (p, q) => blend(c, SHADE, max(0, 0.3 - q * 0.4))), 0.5, 0.15, 2)]
      // Its poles, which cross at the top, and the way in.
      for (const s of [-1, 1]) {
        const pole = Array.from({ length: 9 }, (_, k) => [cos((k / 8) * PI) * r * 0.72, 0.06 + sin((k / 8) * PI) * (h - 0.03), s * cos((k / 8) * PI) * r * 0.72])
        one.push(pipe(pole, 0.035, blend(c, SHADE, 0.55), { sides: 4, steps: 14 }))
      }
      one.push(brushed(pillow(r * 0.8, h * 0.66, 0.16, SHADE, 0.8).rotateX(0.35).translate(0, h * 0.3, -r * 0.98), 0.3, 0.1, 2.4))
      one.push(snowy(brushed(lathe([[r * 1.3, -0.2], [r * 1.12, 0.12], [r * 0.98, 0.16]], SNOW, 16, (t) => 0.06 * sin(t * 3)), 0.5, 0.18, 1.4)))
      all.push(...moved(turnedBy(one, a), u, y, v))
    })
    return [all, 0.4, 0.12, 1.8]
  },
  // The boulder at Everest Base Camp, with its name on it in red paint.
  boulder() {
    const roll = dice(53),
      all = [brushed(pillow(5.4, 5, 3.1, STONE[1], 0.85, [1, 0, 0], 16).translate(0, 0.1, 0), 0.8, 0.24, 1.8), snowy(pillow(3.2, 0.6, 1.9, SNOW, 0.9).translate(0, 2.4, 0.15))]
    ;['EVEREST', 'BASE CAMP', '5364 M'].forEach((line, row) => {
      const s = row ? 0.36 : 0.44
      ;[...line].forEach((l, i) => {
        // Seen from in front, the first letter is on the side of positive x.
        const [x, y] = [((line.length - 1) / 2 - i) * s * 0.92, [1.4, 0.82, 0.3][row]]
        for (let k = 0, w = LETTERS[l] || ''; k + 3 < w.length; k += 5) {
          const [a, b, c, d] = [...w.slice(k, k + 4)].map(Number)
          all.push(brushed(beam([x - (a / 2 - 0.5) * s * 0.6, y + (b / 4) * s, -1.62], [x - (c / 2 - 0.5) * s * 0.6, y + (d / 4) * s, -1.62], 0.06, 0.06, 'd0342c'), 0.16, 0.06, 2.4))
        }
      })
    })
    for (const [x, z, w] of [[2.6, -0.8, 1.3], [-2.5, 0.3, 1.5], [1.4, 1.6, 1.2], [-1.7, -1.5, 0.8]]) all.push(block(w, w * 0.7, w, roll, 0.5).translate(x, 0.1, z))
    return [all, 0.4, 0.12, 1.8]
  },
  // The Gilkey Memorial: a cairn of loose stones, with plates of metal on it that friends have made.
  plates() {
    const roll = dice(1953),
      line = [[1.9, -0.6], [1.7, 0.1], [1.22, 0.7], [0.92, 1.4], [0.66, 2], [0.36, 2.4], [0.01, 2.6]],
      out = (y) => {
        const i = max(1, line.findIndex(([, h]) => h >= y)),
          [[a, p], [b, q]] = [line[i - 1], line[i]]
        return mix(a, b, (y - p) / (q - p))
      },
      all = [lathe(line, '7f7890', 18)]
    for (let y = 0; y < 2.4; y += 0.3) {
      const n = floor((2 * PI * out(y)) / 0.46)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5 * roll()) / n) * 2 * PI
        const r = out(y) * (0.9 + 0.2 * roll())
        all.push(spin(block(0.36 + 0.34 * roll(), 0.24 + 0.2 * roll(), 0.44, roll, 0.6).rotateZ(0.5 * (roll() - 0.5)), PI / 2 - a).translate(cos(a) * r, y + 0.16 * roll(), sin(a) * r))
      }
    }
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        y = 0.4 + 1.6 * ((i * 0.29) % 1),
        w = 0.34 + 0.2 * roll(),
        g = i % 3 ? tint(box(w, w * 0.7, 0.03, 0, 0, 0), ['f1eef4', SILVER, 'dfe3ee', BRONZE][i % 4], 0, [1, 0, 0]) : lathe([[w / 2, -0.015], [w / 2, 0.015], [0.01, 0.02]], 'd9d4de', 12).rotateX(-PI / 2),
        r = out(y) + 0.36
      all.push(brushed(spin(g.rotateX(0.3), -PI / 2 - a).translate(cos(a) * r, y, sin(a) * r), 0.18, 0.06, 2.2))
    }
    all.push(block(0.6, 0.45, 0.5, roll).translate(0, 2.5, 0), snowy(pillow(0.55, 0.16, 0.45, SNOW, 0.7, [1, 0, 0], 8).translate(0, 2.74, 0)))
    return [all, 0.35, 0.1, 1.7]
  },
  // The cross on the Matterhorn, of iron bars with gaps between them.
  iron() {
    const all = [],
      bars = (a, b, across) => {
        for (const s of [-1, 1]) all.push(beam([a[0] + s * across[0], a[1] + s * across[1], 0], [b[0] + s * across[0], b[1] + s * across[1], 0], 0.07, 0.07, DARK))
        for (let i = 0; i < 9; i++) {
          const at = (t, s) => [mix(a[0], b[0], t) + s * across[0], mix(a[1], b[1], t) + s * across[1], 0]
          all.push(beam(at(i / 9, i % 2 ? 1 : -1), at((i + 1) / 9, i % 2 ? -1 : 1), 0.04, 0.04, STEEL))
        }
      },
      roll = dice(1902)
    bars([0, -1, 0], [0, 3.1, 0], [0.14, 0])
    bars([-0.95, 2.25, 0], [0.95, 2.25, 0], [0, 0.13])
    for (let i = 0; i < 7; i++) all.push(block(0.4 + 0.3 * roll(), 0.35, 0.45, roll).translate(cos(i * 0.9) * 0.45, 0.05 + 0.15 * roll(), sin(i * 0.9) * 0.45))
    for (const s of [-1, 1]) all.push(beam([0, 2.2, 0], [s * 1.4, -0.5, 0.9 * s], 0.025, 0.025, STEEL))
    all.push(snowy(pillow(1.8, 0.12, 0.2, SNOW, 0.5).translate(0, 2.46, 0)))
    return [all, 0.3, 0.06, 1.9]
  },
  // A rope that broke, on a board with a small roof.
  rope() {
    const all = [-1, 1].map((s) => beam([s * 0.75, -0.8, 0.06], [s * 0.75, 2, 0.06], 0.12, 0.12, TIMBER))
    all.push(brushed(beam([-0.72, 1.3, 0.05], [0.72, 1.3, 0.05], 0.06, 0.95, '6a4128'), 0.4, 0.1, 1.8))
    for (const s of [-1, 1]) {
      const coil = Array.from({ length: 30 }, (_, i) => [s * 0.36 + cos(i * 0.7) * 0.2, 1.34 + sin(i * 0.7) * (0.24 - i * 0.002), -0.05 - i * 0.002])
      all.push(pipe([...coil, [s * 0.2, 1.08, -0.1], [s * 0.1, 0.98 + 0.03 * s, -0.1]], 0.028, 'e9d3a2', { sides: 4, steps: 90 }))
      // The end of it, where the strands have come apart.
      for (let k = -1; k < 2; k++) all.push(pipe([[s * 0.1, 0.98 + 0.03 * s, -0.1], [s * 0.05, 0.96 + 0.05 * k, -0.12 + 0.02 * k]], 0.012, 'f6e8c6', { sides: 3, steps: 3 }))
    }
    all.push(snowy(pillow(1.9, 0.2, 0.7, SNOW, 0.6).translate(0, 2.08, 0.02)), snowy(pillow(1.9, 0.3, 0.8, SNOW, 0.9)))
    return [all, 0.26, 0.06, 1.9]
  },
  // Footprints that nobody can explain, in a line over the snow, and an ice axe beside the first of them to show how large they are.
  prints({ x, z }, ground) {
    const all = [beam([0, -0.4, 0], [0.05, 0.95, 0], 0.045, 0.045, TIMBER), brushed(pipe([[-0.26, 0.9, 0], [0, 0.98, 0], [0.24, 0.93, 0]], 0.03, STEEL, { sides: 4, steps: 8 }), 0.14, 0.04, 2)],
      y0 = ground(x, z)
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1,
        u = 0.55 + s * 0.24 + 2.2 * sin(i / 7) ** 2,
        v = 0.4 - i * 1.15,
        a = PI + 0.27 * sin(i / 3.5) + s * 0.12,
        put = (g) => spin(g, a).translate(u, ground(x + u, z + v) - y0 + 0.03, v)
      all.push(put(pillow(0.24, 0.05, 0.42, '6f73b8', 0.95)))
      for (let t = 0; t < 5; t++) all.push(put(pillow(t ? 0.06 : 0.1, 0.05, t ? 0.09 : 0.13, '6f73b8', 1).translate(s * (0.1 - t * 0.052), 0, 0.27 - 0.018 * t)))
    }
    return [all, 0.12, 0.05, 1.8]
  },
  // Two old oxygen bottles, half in the snow.
  bottles() {
    const all = []
    for (const [x, z, a, b] of [[-0.2, 0, 0.5, 1.15], [0.24, 0.12, -0.4, 1.3]]) {
      const g = brushed(lathe([[0.01, -0.36], [0.09, -0.33], [0.1, -0.25], [0.1, 0.24], [0.07, 0.33], [0.035, 0.37], [0.035, 0.44], [0.01, 0.45]], '5f8fb8', 14), 0.2, 0.06, 2),
        ring = lathe([[0.104, 0.1], [0.104, 0.17]], 'f4c430', 14)
      for (const q of [g, ring]) all.push(Object.assign(spin(q.rotateX(b), a).translate(x, 0.2, z), { brush: q.brush }))
    }
    all.push(snowy(pillow(1, 0.26, 0.8, SNOW, 0.9).translate(0, 0.02, 0.1)))
    return [all, 0.18, 0.05, 1.9]
  },
  // Two tents of canvas from more than a hundred years ago, with a box between them.
  canvas() {
    const all = []
    for (const [x, z, a] of [[-1.7, 0, 0.12], [1.8, 0.5, -0.2]]) {
      const one = [-1, 1].map((s) => brushed(sheet(4, 6, (u, v) => [s * (1.05 * (1 - u) + 0.02), -0.3 + 1.85 * u, (s > 0 ? v - 0.5 : 0.5 - v) * -2.6 * (1 - 0.04 * sin(v * PI)), [0, 0, 1]], 'e4cf9f'), 0.6, 0.16, 1.9))
      for (const e of [0, PI]) {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute([1.05, -0.3, -1.25, -1.05, -0.3, -1.25, 0, 1.55, -1.25], 3))
        g.computeVertexNormals()
        const dark = new THREE.BufferGeometry()
        dark.setAttribute('position', new THREE.Float32BufferAttribute([0.28, -0.2, -1.27, -0.28, -0.2, -1.27, 0, 1.15, -1.27], 3))
        dark.computeVertexNormals()
        one.push(...turnedBy([brushed(tint(g, 'd6bd88', 0, [1, 0, 0]), 0.5, 0.14, 2), ...(e ? [] : [brushed(tint(dark, SHADE, 0, [1, 0, 0]), 0.3, 0.1, 2)])], e))
      }
      one.push(beam([0, -0.3, -1.3], [0, 1.75, -1.3], 0.07, 0.07, TIMBER), beam([0, -0.3, 1.3], [0, 1.75, 1.3], 0.07, 0.07, TIMBER))
      for (const s of [-1, 1]) one.push(beam([0, 1.62, s * 1.3], [0, -0.1, s * 2.7], 0.02, 0.02, 'efe6da'), snowy(pillow(0.5, 0.4, 2.8, SNOW, 0.9).translate(s * 1.1, -0.05, 0)))
      all.push(...moved(turnedBy(one, a), x, 0, z))
    }
    all.push(brushed(tint(box(0.8, 0.5, 0.5, 0.1, 0.2, -1), '8a5a34', 0, [1, 0, 0]), 0.4, 0.1, 1.9), snowy(pillow(0.86, 0.12, 0.56, SNOW, 0.7).translate(0.1, 0.48, -1)))
    return [all, 0.4, 0.1, 1.8]
  },
}
// How far an arm that lies along x has to turn to point to its place.
const bearing = (m, { to }) => atan2(-(to[1] - m.z), to[0] - m.x)
// On Everest the boards are yellow with black letters, or white with red ones, as on the trail to its base camp.
const INKS = { plate: '4a3524', way: 'b3261c', far: '2350a8', peak: '6a4128', trek: 'eeb01e', plank: 'f1ece0' },
  LETTERED = { trek: '#241a12', plank: '#b3261c' },
  placed = (id) => (id.startsWith('k2-') ? 'way' : 'trek'),
  FONT = 'Inter, system-ui, sans-serif'
const PLATE = { w: 1.5, h: 0.62, y: 0.72 }
// Words on a board of `w` by `h` metres: what it is called, and something smaller beside or below it.
function words(w, h, tone, draw) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    k = 300
  c.width = w * k
  c.height = h * k
  g.fillStyle = `#${INKS[tone]}`
  g.fillRect(0, 0, c.width, c.height)
  g.scale(k, k)
  g.fillStyle = LETTERED[tone] || '#fff8ea'
  g.textBaseline = 'middle'
  // As large as it is asked for, or as fits.
  draw((text, x, y, size, wide, align = 'left', weight = 800) => {
    g.textAlign = align
    g.font = `${weight} ${size}px ${FONT}`
    const much = min(1, wide / g.measureText(text).width)
    g.font = `${weight} ${size * much}px ${FONT}`
    g.fillText(text, x, y)
  }, g)
  return c
}
// What is written on a sign, on both of its sides, or nothing for whatever else stands about.
export function lettered(m) {
  const o = new THREE.Group(),
    both = (canvas, w, h, deep, set) => {
      for (const s of [0, 1]) {
        const p = poster(canvas, w, h, true)
        p.rotation.y = s * PI
        p.position.z = (s ? -1 : 1) * deep
        const at = new THREE.Group()
        at.add(p)
        set(at, p, s)
        o.add(at)
      }
    }
  if (m.kind === 'summit') {
    const { w, h, y } = SUMMIT,
      [over, name, high] = SIGNPOSTS[m.says || 'top']
    const canvas = words(w - 0.06, h - 0.08, 'way', (say, g) => {
      const mid = (w - 0.06) / 2
      say(over, mid, 0.17, 0.15, w - 0.5, 'center', 700)
      say(name, mid, 0.45, 0.32, w - 0.3, 'center')
      say(high, mid, 0.77, 0.23, w - 0.5, 'center', 700)
      g.fillRect(0.2, 0.62, w - 0.46, 0.012)
    })
    both(canvas, w - 0.06, h - 0.08, 0.055, (at) => (at.position.y = y + h / 2))
  }
  if (m.kind === 'name') {
    const { w, h, y } = NAME,
      [name, high, note] = PLACES[m.id],
      canvas = words(w - 0.06, h - 0.08, placed(m.id), (say, g) => {
        const mid = (w - 0.06) / 2
        say(name, mid, 0.27, 0.36, w - 0.3, 'center')
        g.fillRect(0.2, 0.5, w - 0.46, 0.012)
        say(high, mid, 0.68, 0.24, w - 0.4, 'center', 700)
        say(note, mid, 0.92, 0.13, w - 0.3, 'center', 600)
      })
    both(canvas, w - 0.06, h - 0.08, 0.055, (at) => (at.position.y = y + h / 2))
  }
  if (m.kind === 'shrine') {
    const { w, h, y } = PLATE,
      canvas = words(w, h, 'plate', (say) => SHRINE.forEach((l, i) => say(l, w / 2, 0.14 + i * 0.17, i === 1 ? 0.15 : 0.115, w - 0.16, 'center', i === 1 ? 800 : 600))),
      p = poster(canvas, w, h, true)
    p.rotation.y = PI
    p.position.set(0, y, -1.27)
    o.add(p)
  }
  if (m.kind === 'guide')
    m.arms.forEach((arm, i) => {
      const [name, note] = SIGNPOSTS[arm.says],
        [w, h] = [ARM.long - 0.16, ARM.high - 0.05]
      const canvas = words(w, h, arm.tone || 'peak', (say) => {
        say(name, 0.06, note ? h * 0.36 : h / 2, note ? 0.17 : 0.2, w - 0.12)
        if (note) say(note, 0.06, h * 0.79, 0.105, w - 0.12, 'left', 600)
      })
      both(canvas, w, h, 0.05, (at, p) => {
        p.position.x = ARM.long / 2 + 0.05
        at.position.y = armAt(m.arms, i)
        at.rotation.y = bearing(m, arm)
      })
    })
  return o.children.length ? o : null
}
export const shapeOf = (m, ground) => {
  const [parts, ...paint] = SHAPES[m.kind](m, ground)
  return model(parts, ...paint)
}

/* ---------- water that falls ---------- */
// Threads of it that leave the edge and spread out on the way down. In winter there is not much, and ice hangs beside it.
function falls({ top, foot, out }) {
  const roll = dice(41),
    rows = [],
    high = top - foot
  for (let i = 0; i < 1500; i++) {
    const t = roll() ** 0.8,
      wide = 1.5 + 11 * t ** 1.4,
      side = (roll() + roll() - 1) * wide,
      x = 1.5 + out * sqrt(t) + (roll() - 0.5) * 3 * t,
      k = 0.75 + 0.25 * roll()
    rows.push([x, -high * t, side, roll(), 1, 0, 0.25 * (roll() - 0.5), out / high / 2 / max(0.15, sqrt(t)), -1, 0, 0.93 * k + 0.05, 0.95 * k + 0.05, k, 0.12, mix(9, 16, roll()), mix(0.8, 1.9, t)])
  }
  // Mist where it comes down.
  for (let i = 0; i < 240; i++) rows.push([out + 14 * (roll() - 0.4), -high + 16 * roll() ** 2, 26 * (roll() - 0.5), roll(), 0.8, 0.6, 0, 0, 0.3, 1, 0.9, 0.93, 1, 0.1, 7, 3])
  const coat = fromRows(rows)
  coat.boundingSphere = new THREE.Sphere(new THREE.Vector3(out / 2, -high / 2, 0), high * 0.6)
  return coat
}

/* ---------- the walls ---------- */
const hex = (c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
  GRANITE = ['8f8b9c', '7f7a90', 'a39fae', '716c84', 'b3adb8', '938a94'].map(hex),
  [WHITE, PALE] = [hex(SNOW), hex('d9d8f3')]
// One piece of dry stone, with every stone a stroke of its own, and snow along the top of it. It stands round `piece.x`, `piece.z`.
function dry(piece, height) {
  const { pts, x: X, z: Z } = piece,
    roll = dice((abs(Math.round(X * 31 + Z * 17)) % 99991) + 3),
    low = height(X, Z),
    rows = [],
    half = WALL.wide / 2,
    // Points every 1.5 m or so, on the snow.
    line = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.5))
    for (let j = i ? 1 : 0; j <= n; j++) {
      const [x, z, h] = [0, 1, 2].map((k) => mix(a[k], b[k], j / n))
      line.push({ x: x - X, z: z - Z, y: height(x, z) - low, h })
    }
  }
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      b = line[min(line.length - 1, i + 1)],
      l = hypot(b.x - a.x, b.z - a.z) || 1
    p.sx = (b.z - a.z) / l
    p.sz = -(b.x - a.x) / l
  })
  // Across the wall it goes up one side, over the top and down the other. The snow lies a little higher on one side of it.
  const profile = [[1.15, -0.6, 0], [1, 0.9, 0], [0.9, 1, 1], [0, 1.1, 1], [-0.9, 1, 1], [-1, 0.9, 0], [-1.15, -0.6, 0]],
    g = sheet(
      line.length - 1,
      profile.length - 1,
      (u, v) => {
        const p = line[Math.round(u * (line.length - 1))],
          [o, k] = profile[Math.round(v * (profile.length - 1))]
        return [p.x + p.sx * o * half, p.y + (k < 0 ? k : k * p.h) - (p.h < 0.05 ? 0.3 : 0), p.z + p.sz * o * half, [-p.sz, 0, p.sx]]
      },
      '6d6880',
    )
  dye(g, (_, __, ___, n) => (n > 0.7 ? SNOW : '6d6880'))
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      long = hypot(b.x - a.x, b.y - a.y, b.z - a.z),
      [tx, ty, tz] = [(b.x - a.x) / long, (b.y - a.y) / long, (b.z - a.z) / long],
      at = (t, o, k) => [mix(a.x, b.x, t) + a.sx * o, mix(a.y, b.y, t) + k, mix(a.z, b.z, t) + a.sz * o],
      add = (p, n, c, len, wid) => rows.push([...p, roll(), ...n, tx, ty, tz, ...c, 0, len, wid])
    for (const s of [-1, 1])
      for (let y = 0.08; y < mix(a.h, b.h, 0.5) - 0.06; y += 0.19)
        for (let d = roll() * 0.4; d < long; d += 0.36 + 0.4 * roll())
          add(at(d / long, s * half * 1.07, y + 0.03 * roll()), [a.sx * s, 0.1, a.sz * s], GRANITE[floor(roll() * 6)].map((v) => v * (0.92 + 0.16 * roll())), 0.42 + 0.26 * roll(), 0.2)
    const h = mix(a.h, b.h, 0.5)
    if (h > 0.12)
      for (let d = 0; d < long; d += 0.17) add(at(d / long, (roll() - 0.5) * WALL.wide, h * 1.06), [0, 1, 0], roll() < 0.75 ? WHITE : PALE, 0.8, 0.2)
  }
  for (let i = rows.length - 1; i > 0; i--) {
    const j = floor(roll() * (i + 1))
    ;[rows[i], rows[j]] = [rows[j], rows[i]]
  }
  g.computeBoundingSphere()
  const coat = fromRows(rows)
  coat.boundingSphere = g.boundingSphere.clone()
  coat.all = rows.length
  const o = inShade(place({ g, coat }, 26, 25))
  o.position.set(X, low, Z)
  return o
}
const LAID = 330, // metres from the eye that the pieces of the wall are there
  LAY = 290, // and that they are made
  AGAIN = 40, // metres that the eye goes before the line far away is drawn again
  FAR = 4200
function wall(scene, world, list) {
  const laid = new Map(),
    sure = (x, z) => !world.sure || world.sure(x, z),
    // The line far away: two strokes, one for each side, between every two points.
    strokes = list.flatMap((p, i) => p.pts.slice(1).map((b, k) => ({ i, a: p.pts[k], b })).filter(({ a, b }) => min(a[2], b[2]) > 0.1)),
    line = fromRows(strokes.flatMap(() => [new Array(16).fill(0), new Array(16).fill(0)])),
    group = new THREE.Group()
  line.instanceCount = 0
  for (const k of ['iPos', 'iNor', 'iTan', 'iCol', 'iSize']) line.attributes[k].setUsage(THREE.DynamicDrawUsage)
  group.add(coatOnly(line))
  scene.add(inShade(group))
  let last = null,
    due = false
  function redraw(eye) {
    last = [eye.x, eye.z]
    due = false
    const { iPos, iNor, iTan, iCol, iSize } = line.attributes
    let n = 0
    for (const { i, a, b } of strokes) {
      if (laid.has(i)) continue
      const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      if (hypot(x - eye.x, z - eye.z) > FAR) continue
      const [p, q] = [world.height(a[0], a[1]), world.height(b[0], b[1])],
        long = hypot(b[0] - a[0], q - p, b[1] - a[1]) || 1,
        t = [(b[0] - a[0]) / long, (q - p) / long, (b[1] - a[1]) / long],
        c = GRANITE[(i * 7 + n) % 6]
      for (const s of [-1, 1]) {
        const [u, v] = [(t[2] * s * WALL.wide) / 2, (-t[0] * s * WALL.wide) / 2]
        iPos.setXYZW(n, x + u, (p + q) / 2 + a[2] * 0.55, z + v, (n * 0.37) % 1)
        iNor.setXYZ(n, t[2] * s, 0.15, -t[0] * s)
        iTan.setXYZ(n, ...t)
        iCol.setXYZW(n, ...c, 0)
        iSize.setXY(n, long * 1.15, a[2] * 1.05)
        n++
      }
    }
    line.instanceCount = n
    for (const o of [iPos, iNor, iTan, iCol, iSize]) o.needsUpdate = true
  }
  return (eye) => {
    let made = false
    list.forEach((p, i) => {
      const away = hypot(p.x - eye.x, p.z - eye.z),
        had = laid.get(i)
      if (had && away > LAID) {
        scene.remove(had)
        for (const c of had.children) c.geometry.dispose()
        laid.delete(i)
        due = true
      }
      if (had || made || away > LAY || !p.pts.every(([x, z]) => sure(x, z))) return
      made = true
      if (!p.solid) {
        world.fence(wallParts(p, world.height))
        p.solid = true
      }
      const o = dry(p, world.height)
      scene.add(o)
      laid.set(i, o)
      due = true
    })
    if (!last || hypot(eye.x - last[0], eye.z - last[1]) > AGAIN || (due && !made)) redraw(eye)
  }
}

/* ---------- all of it ---------- */
const READ = 260 // metres from which words are more than a few dots
const LIES = new Set(['bridge', 'jump', 'cairn', 'flags', 'tents', 'prints'])
// Makes everything before play begins. `starts` are the places where somebody sets off, `lines` is what is in walls.json, if the place has
// any, and `breathe` lets the page draw between two pieces of work. The answer is called on every frame with the place of the eye.
export async function monuments(scene, world, { id, starts = [] }, lines, breathe = () => {}) {
  const list = lines ? pieces(lines, starts) : [],
    marks = [...(LANDMARKS[id] || []), ...(lines ? stiles(lines, list) : [])],
    sure = (x, z) => !world.sure || world.sure(x, z),
    all = []
  // Trees do not stand in them, and the helicopter does not land on them, also where the fine ground has yet to come.
  world.build([...marks.flatMap(keeps), ...list.flatMap(wallKeeps)])
  let steps = null
  for (const m of marks) {
    await breathe()
    if (m.kind === 'falls') {
      const o = new THREE.Group()
      o.add(coatOnly(falls(m)))
      o.children[0].frustumCulled = true
      o.position.set(m.x, m.top, m.z)
      scene.add(o)
      continue
    }
    const make = () => (m.kind === 'stile' ? (steps ||= shapeOf(m)) : shapeOf(m, world.height)),
      o = place(make(), m.kind === 'stile' ? 12 : m.reach || 60, 30, m.reach)
    o.rotation.y = turned(m)
    o.position.set(m.x, world.height(m.x, m.z), m.z)
    scene.add(o)
    const says = lettered(m)
    if (says) {
      says.rotation.y = o.rotation.y
      says.position.copy(o.position)
      scene.add(says)
    }
    all.push({ m, o, make, says, solid: false })
  }
  const draw = list.length && wall(scene, world, list)
  let wait = 0
  return (eye) => {
    if (wait-- <= 0) {
      wait = 12
      for (const e of all) {
        const { m, o } = e
        // The ground gets finer as somebody comes near, and what stands on it stays on it.
        o.position.y = world.height(m.x, m.z)
        if (e.says) {
          e.says.position.y = o.position.y
          e.says.visible = hypot(m.x - eye.x, m.z - eye.z) < READ
        }
        if (e.solid || !sure(m.x, m.z) || (m.to && !sure(...m.to))) continue
        e.solid = true
        world.fence(partsOf(m, world.height))
        if (!LIES.has(m.kind)) continue
        wait = 1
        // What follows the ground is made again now that it is the real one.
        const fresh = place(e.make(), 60)
        fresh.rotation.copy(o.rotation)
        fresh.position.copy(o.position)
        for (const c of o.children) c.geometry.dispose()
        scene.remove(o)
        scene.add(fresh)
        e.o = fresh
        break // one at a time, so that the picture never waits for them
      }
    }
    if (draw) draw(eye)
  }
}
