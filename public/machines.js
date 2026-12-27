// The shapes of the lifts and the trains: the cabins, the houses they stop in, the mast, the bars that pull you, and the track.
import * as THREE from 'three'
import { boarding, casement, masonry, pick, PLANK, snowCap } from './chalet.js'
import { join, tint } from './paint.js'
import { BED } from './rails.js'
import { CAR } from './railway.js'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, pipe, sheet, spin } from './shapes.js'
import { timber } from './trim.js'
import { roller } from './village.js'
const { PI, abs, ceil, cos, floor, max, min, sin } = Math
const STEEL = '4d4a8a',
  DARK = '3d3a72',
  NIGHT = '2c2756',
  ORANGE = 'e2552f',
  SNOW = 'fdf4e8',
  BLUE = 'b3b4ea',
  CREAM = 'f6e7c8',
  BEAM = 'c0703f',
  WARM = 'ffd98c'
const snowy = (g, much = 0.5) => dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, much - n)))
// Warm light from the lamps stays in everything that stands under a roof.
const glowing = (pieces, em) => {
  for (const { attributes: a } of pieces) for (let i = 0; i < a.col.count; i++) a.col.setW(i, max(em, a.col.getW(i)))
  return pieces
}

// The outline of a cabin, seen from above: a box with round corners, from corner to corner, with a place for every upright.
function outline(w, l, r, every) {
  const all = []
  for (let q = 0; q < 4; q++) {
    const [sx, sz] = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ][q],
      long = (q % 2 ? l : w) - 2 * r,
      n = max(1, Math.round(long / every))
    for (let i = 0; i <= 4; i++) {
      const a = ((q + i / 4) * PI) / 2
      all.push({ x: sx * (w / 2 - r) + r * cos(a), z: sz * (l / 2 - r) + r * sin(a), nx: cos(a), nz: sin(a), post: i % 4 === 0 })
    }
    // Along the flat side that comes after this corner.
    for (let i = 1; i < n; i++) {
      const p = all.at(-1)
      const step = long / n
      all.push({ ...p, x: p.x - sin(((q + 1) * PI) / 2) * step, z: p.z + cos(((q + 1) * PI) / 2) * step, post: true, flat: true })
    }
  }
  return all
}
// The walls of a cabin, band by band from the floor up. A band is [y0, y1, out0, out1, colour, glow], and without a colour it is
// open. `skip` leaves some of the panels out, for a door.
function shell(nodes, bands, skip = () => false, brush = [0.8, 0.1, 2]) {
  const parts = []
  nodes.forEach((a, i) => {
    const b = nodes[(i + 1) % nodes.length]
    bands.forEach(([y0, y1, o0, o1, c, em = 0], k) => {
      const colour = c?.call ? c(i) : c
      if (!colour || skip(a, b, k)) return
      const g = sheet(
        1,
        1,
        (u, v) => {
          const p = u ? b : a,
            o = v ? o1 : o0
          return [p.x + p.nx * o, v ? y1 : y0, p.z + p.nz * o]
        },
        colour,
        [b.x - a.x, 0, b.z - a.z],
      )
      parts.push(brushed(em ? glowing([g], em)[0] : g, ...brush))
    })
  })
  return parts
}

// A cabin that hangs from its rope, which is at the middle of the shape. `drop` is how far below the rope the floor is.
export const BIG = { w: 3.3, l: 6.2, h: 2.75, drop: 5.4, colour: 'd0432c' }
export const SMALL = { w: 1.95, l: 2.1, h: 2.1, drop: 2.95, colour: '2f7f93' }
const WIDE = 0.95 // half the width of the door of the big cabin
// The big one always has an opening for its door, and the small one has a shape with it for when it is in a station, on the outside.
export function cabin({ w, l, h, drop, colour }, open = false) {
  const large = l > 4,
    y = (v) => v - drop,
    nodes = outline(w, l, large ? 0.6 : 0.5, large ? 1.25 : 1.1),
    deep = blend(colour, '4a2050', 0.45),
    light = blend(colour, 'ffc08a', 0.25),
    glass = [y(h * 0.41), y(h * 0.8)],
    // The door is in the side towards negative x, which the outline goes along from the back to the front.
    gate = large ? (a, b) => a.x < -w / 2 + 0.01 && b.x < -w / 2 + 0.01 && abs(a.z + b.z) / 2 < WIDE : (a, b) => open && a.x > w / 2 - 0.01 && b.x > w / 2 - 0.01
  const parts = shell(
    nodes,
    [
      [y(-0.12), y(0.12), -0.22, 0.03, deep],
      [y(0.12), y(h * 0.34), 0.03, 0, (i) => (i % 3 ? colour : light)],
      [y(h * 0.34), glass[0], 0.02, 0.02, CREAM],
      [glass[1], y(h * 0.94), 0, -0.02, colour],
      [y(h * 0.94), y(h + 0.06), 0.07, -0.05, deep],
    ],
    (a, b, k) => (large ? k < 3 : k < 4) && gate(a, b),
    large ? [0.7, 0.1, 2.2] : [0.45, 0.07, 2.2],
  )
  // The uprights between the windows, and the rail that people hold.
  for (const p of nodes)
    if (p.post || abs(p.nx * p.nz) > 0.4)
      parts.push(beam([p.x, glass[0], p.z], [p.x, glass[1], p.z], 0.07, 0.07, p.post ? deep : CREAM))
  const floors = tint(box(w - 0.1, 0.1, l - 0.1, 0, y(0.02), 0), '6b4440', 0, [0, 0, 1]),
    roof = tint(box(w - 0.12, 0.1, l - 0.12, 0, y(h), 0), 'd9c3a6', 0.45, [0, 0, 1])
  parts.push(
    floors,
    roof,
    brushed(snowy(pillow(w * 1.0, 0.5, l * 0.99, SNOW, 0.42, [0, 0, 1], 16).translate(0, y(h + 0.12), 0)), 0.8, 0.16, 2),
  )
  for (const z of large ? [-l * 0.27, l * 0.27] : [0])
    parts.push(brushed(tint(box(w * 0.34, 0.07, 0.3, 0, y(h - 0.09), z), 'fff2c4', 1, [1, 0, 0]), 0.3, 0.08, 2))
  if (large)
    for (const s of [-1, 1])
      parts.push(beam([s * 0.5, y(1.05), -l / 2 + 0.5], [s * 0.5, y(1.05), l / 2 - 0.5], 0.05, 0.05, CREAM))
  // A few bright strokes where the glass catches the sky.
  for (const p of nodes)
    if (p.flat || p.post) {
      const t = [-p.nz, p.nx],
        at = (u, v) => [p.x + p.nx * 0.02 + t[0] * u, v, p.z + p.nz * 0.02 + t[1] * u],
        tall = glass[1] - glass[0]
      if (gate(p, p)) continue
      parts.push(
        brushed(
          beam(at(0.16, glass[0] + tall * 0.25), at(0.36, glass[1] - tall * 0.12), 0.012, 0.035, 'eef4ff', 0.5),
          0.7,
          0.035,
          1,
          true,
        ),
      )
    }
  // The arm that it hangs from.
  const top = y(h + 0.2)
  if (large) {
    for (const x of [-0.3, 0.3])
      for (const s of [-1, 1]) parts.push(beam([x, top, s * l * 0.3], [x * 0.8, -0.42, s * 0.42], 0.13, 0.17, STEEL))
    for (const f of [0.3, 0.65])
      parts.push(
        beam([0, mix(top, -0.4, f), -mix(l * 0.3, 0.42, f)], [0, mix(top, -0.4, f), mix(l * 0.3, 0.42, f)], 0.5, 0.09, STEEL),
      )
    parts.push(beam([-0.45, -0.42, 0], [0.45, -0.42, 0], 0.9, 0.18, DARK))
  } else {
    parts.push(
      pipe(
        [
          [0, 0, 0],
          [0, -0.35, 0],
          [0.12, -0.6, 0],
          [0, top, 0],
        ],
        0.075,
        DARK,
        { sides: 7 },
      ),
      beam([0, top - 0.05, -l * 0.3], [0, top - 0.05, l * 0.3], 0.16, 0.1, DARK),
      ...roller(0, 0.02, -0.2, 0.14),
      ...roller(0, 0.02, 0.2, 0.14),
    )
  }
  return model(parts, 0.5, 0.07, 1.8)
}
// The door slides along the outside, towards the back.
export function door({ w, l, h, drop, colour }) {
  const large = l > 4,
    DOOR = large ? WIDE : l / 2 - 0.5,
    y = (v) => v - drop,
    x = (large ? -1 : 1) * (w / 2 + 0.06),
    parts = [
      brushed(tint(box(0.05, h * 0.4, DOOR * 2, x, y(h * 0.21), 0), blend(colour, 'ffc08a', 0.12), 0, [0, 0, 1]), 0.7, 0.1, 2.2),
      beam([x, y(h * 0.82), -DOOR], [x, y(h * 0.82), DOOR], 0.08, 0.1, CREAM),
    ]
  for (const z of [-DOOR + 0.04, 0, DOOR - 0.04]) parts.push(beam([x, y(h * 0.4), z], [x, y(h * 0.82), z], 0.07, 0.09, CREAM))
  return model(parts, 0.5, 0.07, 1.8)
}
// The wheels that the big cabin rolls along its two ropes on.
export function carriage() {
  const parts = [beam([0, 0.16, -1.7], [0, 0.16, 1.7], 0.16, 0.26, DARK), beam([0, -0.4, 0], [0, 0.2, 0], 0.5, 0.5, STEEL)]
  for (const x of [-ROPES, ROPES])
    for (const z of [-1.5, -1, -0.5, 0.5, 1, 1.5])
      parts.push(...roller(x, 0.2, z, 0.19), beam([0, 0.2, z], [x, 0.2, z], 0.07, 0.07, STEEL))
  parts.push(snowy(pillow(0.5, 0.2, 3.3, SNOW, 0.5).translate(0, 0.36, 0)))
  return model(parts, 0.4, 0.06, 1.8)
}
export const ROPES = 0.3 // how far each of the two ropes is from the middle

// The house at each end of the cable car. The rope runs out of it towards negative z, and people walk in from behind. `side` is how far
// each cabin is from the middle, `floor` how high the floor is, and `low` how far down the snow goes round the walls.
export const HALL = { w: 15.4, front: -4.8, back: 12.4, h: 7.6, r: 4.4, door: 1.7 }
export function hall(side, floorY, low, seed) {
  const { w, front, back, h, r, door: D } = HALL,
    d = back - front,
    zc = (back + front) / 2,
    roll = dice(seed * 1931 + 7),
    wall = [],
    warm = [],
    lit = [],
    stone = 1.7,
    pitch = r / (w / 2),
    line = (x) => h + r - abs(x) * pitch
  // Everything is made round the middle of the house, and moved to its place at the end.
  const face = (k) => {
    const W = k % 2 ? d : w,
      E = (k % 2 ? w : d) / 2
    const put =
      (list, out, turn = 0) =>
      (g) => {
        const { brush } = g
        list.push(Object.assign(spin(g.translate(0, 0, out), ((k + turn) * PI) / 2), { brush }))
      }
    return { W, on: put(wall, -E), shine: put(lit, -E), inside: put(warm, E - 0.3, 2) }
  }
  let rooms = seed * 50
  const pane = (put, u, y, W, H) => casement(u, y, W, H, ++rooms).forEach(put)
  const slab = (w_, h_, d_, x, y, z, c = '5e3230') => wall.push(brushed(tint(box(w_, h_, d_, x, y, z), c), 1, 1, 0))
  for (const k of [1, 3]) {
    const f = face(k)
    masonry(f.W + 0.1, low, stone, 0.05, (y) => 0.3 * max(0, (y - stone + 1.2) / 1.2)).forEach(f.on)
    boarding(f.W + 0.1, stone, h, 0, 0.05).forEach(f.on)
    boarding(f.W, floorY - 1.4, h, 0, 0.05, { tone: 0.25 }).forEach(f.inside)
    for (const u of [-5.4, 0, 5.4]) pane(f.shine, u, 4.4, 2.5, 1.8)
    for (const u of [-f.W / 2 + 0.15, -2.7, 2.7, f.W / 2 - 0.15]) f.on(timber([u, stone, -0.1], [u, h, -0.1], 0.36, 0.36, BEAM))
    f.on(timber([-f.W / 2 - 0.2, stone, -0.12], [f.W / 2 + 0.2, stone, -0.12], 0.34, 0.36, BEAM))
    slab(0.3, h - low, d, (k === 1 ? -1 : 1) * (w / 2 - 0.16), (h + low) / 2, 0)
  }
  const top = floorY + 3.5,
    back_ = face(2),
    gap = { half: D, top }
  masonry(w, low, floorY, 0.05).forEach(back_.on)
  for (const s of [-1, 1])
    masonry(w / 2 - D, floorY, stone, 0.05).forEach((g) => {
      const { brush } = g
      back_.on(Object.assign(g.translate(s * (w / 4 + D / 2), 0, 0), { brush }))
    })
  boarding(w + 0.1, stone, h, r, 0.05, { gap }).forEach(back_.on)
  boarding(w, floorY, h, 0, 0.05, { tone: 0.25, gap }).forEach(back_.inside)
  for (const s of [-1, 1]) {
    slab(w / 2 - D, h - low, 0.28, s * (w / 4 + D / 2), (h + low) / 2, d / 2 - 0.16)
    pane(back_.shine, s * 4.8, 3.5, 2.3, 1.7)
    back_.on(timber([s * (D + 0.1), floorY, -0.16], [s * (D + 0.1), top + 0.1, -0.16], 0.34, 0.4, BEAM))
    back_.on(timber([s * (w / 2 - 0.15), stone, -0.1], [s * (w / 2 - 0.15), h, -0.1], 0.36, 0.36, BEAM))
  }
  slab(2 * D, h - top, 0.28, 0, (h + top) / 2, d / 2 - 0.16)
  back_.on(timber([-D - 0.4, top + 0.1, -0.2], [D + 0.4, top + 0.1, -0.2], 0.4, 0.4, BEAM))
  back_.shine(brushed(tint(box(0.9, 0.24, 0.24, 0, top + 0.6, -0.2), 'fff0bd', 1, [1, 0, 0]), 0.4, 0.09, 3))
  pane(back_.shine, 0, h + r * 0.28, 1.7, 1.5)
  // The front is open below the gable, and that is where the cabins come in.
  const open = 7,
    f = face(0)
  boarding(w + 0.1, open, h, r, 0.05).forEach(f.on)
  for (const s of [-1, 1]) pane(f.shine, s * 1.5, h + 1.15, 1.9, 1.5)
  f.on(timber([-w / 2 - 0.3, open, -0.1], [w / 2 + 0.3, open, -0.1], 0.5, 0.6, BEAM))
  for (const x of [-w / 2 + 0.25, 0, w / 2 - 0.25]) {
    f.on(timber([x, low, 0.1], [x, open, 0.1], 0.5, 0.5, x ? BEAM : 'b0663c'))
    for (const s of [-1, 1])
      if (abs(x + s * 1.4) < w / 2) f.on(timber([x, open - 1.5, 0], [x + s * 1.4, open - 0.1, 0], 0.24, 0.26, 'cf7c47'))
  }
  masonry(w, low, floorY - 1.3, 0.05).forEach(f.on)
  // The ceiling, with its lamps, and the beams under the roof.
  warm.push(timber([0, h - 0.3, -d / 2 + 0.2], [0, h - 0.3, d / 2 - 0.2], w - 0.5, 0.14, '9a5b3c'))
  for (let z = -d / 2 + 1.6; z < d / 2; z += 2.7)
    warm.push(timber([-w / 2 + 0.3, h - 0.5, z], [w / 2 - 0.3, h - 0.5, z], 0.26, 0.34, BEAM))
  for (const x of [-side, 0, side])
    for (const z of [-4.2, 1.2, 6.2])
      lit.push(brushed(tint(box(0.34, 0.16, 1.5, x, h - 0.78, z), 'fff0bd', 1, [0, 0, 1]), 0.5, 0.1, 3))
  // The floor: a long platform between the two cabins, and a wide one behind them.
  const mid = side - BIG.w / 2 - 0.12,
    pier = 4.6 - zc,
    far = d / 2 - 0.3
  for (let x = -mid + 0.18; x < mid; x += 0.36)
    warm.push(
      timber([x, floorY - 0.1, -d / 2 + 0.3], [x, floorY - 0.1, pier], 0.34, 0.2, pick(['8f5a44', '9c654c', 'a56f54'], roll)),
    )
  for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.36)
    warm.push(timber([x, floorY - 0.1, pier], [x, floorY - 0.1, far], 0.34, 0.2, pick(['8f5a44', '9c654c', 'a56f54'], roll)))
  slab(2 * mid - 0.1, floorY - 0.2 - low, pier + d / 2 - 0.3, 0, (floorY - 0.2 + low) / 2, (pier - d / 2 + 0.3) / 2, '453a66')
  slab(w - 0.6, floorY - 0.2 - low, far - pier, 0, (floorY - 0.2 + low) / 2, (far + pier) / 2, '453a66')
  slab(w - 0.4, 0.2, d - 0.3, 0, floorY - 1.35, 0, NIGHT)
  for (const s of [-1, 1]) {
    // The edge is painted, so that people can see it, and there is a rail beside the doors.
    warm.push(timber([s * mid, floorY + 0.01, -d / 2 + 0.3], [s * mid, floorY + 0.01, pier], 0.16, 0.05, 'f3c65a'))
    for (const [a, b] of [
      [-4.4, -1.5],
      [1.5, 4.4],
    ]) {
      const post = (z) =>
        warm.push(timber([s * (mid - 0.1), floorY, z - zc], [s * (mid - 0.1), floorY + 1.05, z - zc], 0.09, 0.09, ORANGE))
      for (let i = 0; i < 3; i++) post(mix(a, b, i / 2))
      for (const y of [0.55, 1.05])
        warm.push(timber([s * (mid - 0.1), floorY + y, a - zc], [s * (mid - 0.1), floorY + y, b - zc], 0.08, 0.08, ORANGE))
    }
    // The boards along the eaves, and the ends of the roof.
    const ex = w / 2 + 0.95,
      over = d / 2 + 1.2
    wall.push(timber([0, line(0) + 0.12, 0], [s * ex, line(ex) + 0.12, 0], d + 2.4, 0.2, '7a3d2a'))
    for (const z of [-over, over]) wall.push(timber([0, line(0) - 0.02, z], [s * ex, line(ex) - 0.02, z], 0.2, 0.55, 'cf7c47'))
    for (let z = -d / 2 + 0.4; z < d / 2; z += 1.5)
      wall.push(timber([s * (w / 2 - 0.1), line(w / 2) - 0.12, z], [s * (ex - 0.05), line(ex) - 0.1, z], 0.2, 0.26, '8a4830'))
  }
  for (const x of [0, -w * 0.26, w * 0.26, -w / 2, w / 2])
    wall.push(timber([x, line(x) - 0.26, -d / 2 - 1.34], [x, line(x) - 0.26, d / 2 + 1.34], 0.36, 0.4, BEAM))
  wall.push(snowCap({ w, d, h, r }, roll() * 9))
  // Snow has blown up against the walls.
  for (const s of [-1, 1])
    for (let z = -d / 2; z < d / 2; z += 2.2)
      wall.push(snowy(pillow(1.5, 0.9, 3.4, SNOW, 1, [0, 0, 1], 12).translate(s * (w / 2 + 0.3), 0.05, z + roll())))
  const all = [wall, warm, lit].map((list) => list.map((g) => (g.attributes.position && g.translate(0, 0, zc), g)))
  glowing(all[1], 0.42)
  return [model([...all[0], ...all[1]], 0.95, 0.12, 1.3), model(all[2], 0.6, 0.1, 1.8)]
}

// The houses on the summits. The chalet is one of the usual kind, only bigger. The other one is eight-sided: a tall base of stone, a room
// with windows all round it, and a small lantern with a flagpole on top of its roof.
export const LODGE = { chalet: { w: 18, d: 12, h: 7.4, r: 5.4 }, lookout: { w: 18, d: 18, h: 9, r: 10 } }
export function lookout() {
  const roll = dice(4211),
    { r } = LODGE.lookout,
    turn = PI / 8,
    // The outline, with so many panels to a side.
    ring = (size, each) =>
      Array.from({ length: 8 * each }, (_, i) => {
        const at = (k) => [cos((k * PI) / 4 + turn), sin((k * PI) / 4 + turn)],
          [k, t] = [floor(i / each), (i % each) / each],
          [a, b] = [at(k), at(k + 1)],
          [nx, nz] = [mix(a[0], b[0], t), mix(a[1], b[1], t)]
        return { x: nx * size, z: nz * size, nx, nz, post: !t }
      }),
    walls = ring(r, 4),
    top = ring(2.3, 2),
    plank = () => blend(pick(PLANK, roll), NIGHT, roll() * 0.12),
    glass = () => blend('ffb340', 'ffe08a', roll()),
    stone = () => blend(pick(['b9aeb4', 'a097aa', 'cbbdba', '9088a0'], roll), NIGHT, 0.08),
    wall = [
      ...shell(
        walls,
        [-7, -5.4, -3.8, -2.2, -0.6, 1, 2.6].map((y, i) => [y, y + 1.6, 1.3 - i * 0.18, 1.12 - i * 0.18, stone]),
      ),
      ...shell(walls, [
        [4.2, 4.5, 0.35, 0.35, BEAM],
        [6.7, 7.1, 0.3, 0.3, BEAM],
        [7.1, 7.9, 0.1, 0.9, plank],
      ]),
      ...shell(top, [
        [11, 11.7, 0.1, 0.1, plank],
        [12.9, 13.2, 0.1, 0.4, BEAM],
      ]),
      beam([0, 14.4, 0], [0, 18.6, 0], 0.16, 0.16, BEAM),
      sheet(1, 1, (u, v) => [0.1 + u * 2, 17 + v * 1.3 - u * 0.15, u * 0.25], 'd0432c'),
      sheet(1, 1, (u, v) => [0.1 + (1 - u) * 2, 17 + v * 1.3 - (1 - u) * 0.15, (1 - u) * 0.25], 'd0432c'),
    ],
    lit = [
      ...shell(walls, [[4.5, 6.7, 0.05, 0.05, glass, 1]], undefined, [0.6, 0.18, 3]),
      ...shell(top, [[11.7, 12.9, 0, 0, glass, 1]], undefined, [0.4, 0.14, 3]),
    ]
  for (const p of walls) lit.push(beam([p.x, 4.5, p.z], [p.x, 6.7, p.z], p.post ? 0.42 : 0.2, p.post ? 0.42 : 0.2, 'c9743f'))
  // A roof of snow, from its outer edge at `y0` up to `y1`.
  const roof = (from, to, y0, y1) =>
    wall.push(
      brushed(
        snowy(
          sheet(
            48,
            8,
            (u, v) => {
              const a = -u * 2 * PI,
                side = cos(PI / 8) / cos(((((a - turn) % (PI / 4)) + PI / 4) % (PI / 4)) - PI / 8),
                [out, y] = v ? [mix(from, to, (v - 0.125) / 0.875), mix(y0 + 0.7, y1, (v - 0.125) / 0.875)] : [from - 0.15, y0]
              return [cos(a) * out * side, y + 0.12 * sin(a * 9 + v * 4) * (1 - v), sin(a) * out * side, [-cos(a), 0.4, -sin(a)]]
            },
            SNOW,
          ),
          0.7,
        ),
        1.4,
        0.28,
        2,
      ),
    )
  roof(r + 1.7, 2.1, 7.7, 11.3)
  roof(3.2, 0.05, 13.1, 15)
  return [model(wall, 0.9, 0.14, 1.7), model(lit, 0.6, 0.1, 1.8)]
}

// The mast of the cable car: four legs that lean together, with braces between them. The ropes lie at the middle of the shape, and the snow
// is `tall` below it.
export function mast(side, tall) {
  const parts = [],
    foot = -tall - 3,
    top = -0.6,
    half = (y) => mix(1, 1.4 + tall * 0.085, (top - y) / (top - foot)),
    rows = ceil(tall / 5)
  const corner = (i, y) => {
    const s = [1, -1, -1, 1][i % 4],
      t = [1, 1, -1, -1][i % 4]
    return [s * half(y), y, t * half(y)]
  }
  for (let i = 0; i < 4; i++) {
    parts.push(brushed(beam(corner(i, foot), corner(i, top), 0.44, 0.44, 'c65a3a'), 1.6, 0.16, 2))
    const [x, , z] = corner(i, -tall)
    parts.push(tint(new THREE.CylinderGeometry(1, 1.25, 2.6, 8).translate(x, -tall - 0.8, z), '9a93a8', 0, [1, 0, 0]))
    parts.push(snowy(pillow(3.4, 0.9, 3.4, SNOW, 0.9).translate(x, -tall, z)))
  }
  for (let j = 0; j < rows; j++) {
    const a = mix(-tall + 1, top, j / rows),
      b = mix(-tall + 1, top, (j + 1) / rows)
    for (let i = 0; i < 4; i++)
      parts.push(
        beam(corner(i, a), corner(i + 1, b), 0.16, 0.2, 'b55a48'),
        beam(corner(i + 1, a), corner(i, b), 0.16, 0.2, 'b55a48'),
        beam(corner(i, b), corner(i + 1, b), 0.2, 0.22, 'c65a3a'),
      )
  }
  const out = side + 1.1
  for (const z of [-1, 1]) {
    parts.push(beam([-out, -0.75, z], [out, -0.75, z], 0.36, 0.5, 'c65a3a'))
    for (const s of [-1, 1]) parts.push(beam([s * 0.9, -4.6, z * 0.95], [s * (side - 0.4), -1, z], 0.24, 0.28, 'b55a48'))
  }
  parts.push(snowy(pillow(out * 2, 0.4, 2.7, SNOW, 0.35).translate(0, -0.38, 0)))
  // The ropes lie in a bent shoe on each side.
  for (const s of [-1, 1])
    for (const x of [-ROPES, ROPES])
      parts.push(
        pipe(
          [-3.4, -1.7, 0, 1.7, 3.4].map((z) => [s * side + x, -0.16 - z * z * 0.03, z]),
          0.14,
          DARK,
          { sides: 7 },
        ),
      )
  for (const s of [-1, 1]) parts.push(beam([s * side, -0.5, -3], [s * side, -0.5, 3], 0.5, 0.2, STEEL))
  return model(parts, 0.9, 0.12, 1.6)
}

// The bar of a drag lift. The rope is at the middle, and the bar itself is one metre down, so it is stretched to reach the skier.
export function pull() {
  return model(
    [
      ...roller(0, 0.02, 0, 0.13),
      beam([0, 0, 0], [0, -0.22, 0], 0.16, 0.16, ORANGE),
      beam([0, -0.2, 0], [0, -1, 0], 0.045, 0.045, DARK),
      brushed(beam([-0.6, -1, 0], [0.6, -1, 0], 0.09, 0.02, ORANGE), 0.3, 0.05, 2),
    ],
    0.3,
    0.045,
    1.8,
  )
}
// The end of a drag lift: a post that holds the big wheel.
export function post() {
  return model(
    [
      brushed(tint(new THREE.CylinderGeometry(0.3, 0.46, 5.6, 10).translate(0, 0.6, 0), STEEL), 1, 0.13, 2),
      tint(new THREE.CylinderGeometry(0.8, 0.95, 1.4, 8).translate(0, -0.3, 0), '9a93a8', 0, [1, 0, 0]),
      brushed(tint(box(1.3, 0.8, 1.7, 0, 3.8, 0), ORANGE, 0, [0, 0, 1]), 0.6, 0.1, 2),
      snowy(pillow(1.6, 0.5, 2, SNOW, 0.6).translate(0, 4.3, 0)),
      snowy(pillow(3.4, 0.9, 3.4, SNOW, 0.9).translate(0, 0, 0)),
    ],
    0.6,
    0.1,
    1.8,
  )
}
// Ropes and posts on both sides of a lane. `rows` holds the places of the posts in each row, as [x, y, z] on the snow. With `thick` the first
// one of each row is a thick one.
export function gates(rows, thick = true) {
  const parts = []
  for (const row of rows)
    row.forEach(([x, y, z], i) => {
      parts.push(
        tint(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 7).translate(x, y + 0.45, z), STEEL),
        pillow(0.2, 0.12, 0.2, SNOW, 0.8).translate(x, y + 1.13, z),
      )
      if (!i && !thick) return
      if (!i)
        return parts.push(
          brushed(tint(box(0.34, 1.5, 0.34, x, y + 0.6, z), ORANGE), 0.5, 0.09, 2),
          pillow(0.46, 0.2, 0.46, SNOW, 0.6).translate(x, y + 1.38, z),
        )
      const p = row[i - 1]
      for (const [up, wide] of [
        [0.95, 0.07],
        [0.5, 0.05],
      ])
        parts.push(beam([p[0], p[1] + up, p[2]], [x, y + up, z], wide, wide, ORANGE))
    })
  return model(parts, 0.3, 0.05, 1.6)
}

/* ---------- the train ---------- */
export { CAR }
const TEAL = '2f6f7c'
// One carriage. Its front, where the driver sits, is towards negative z, and the top of the rails is at the bottom of the shape.
export function carriageOfTrain() {
  const { l, w, h } = CAR,
    roll = dice(77),
    nodes = outline(w, l, 0.55, 1.35),
    front = (i) => nodes[i].nz < -0.5 || nodes[(i + 1) % nodes.length].nz < -0.5,
    parts = shell(
      nodes,
      [
        [0.6, 0.85, -0.12, 0.02, '24485c'],
        [0.85, 1.72, 0.02, 0, (i) => blend(TEAL, '45909a', roll() * 0.5)],
        [1.72, 1.86, 0.03, 0.03, CREAM],
        [2.72, 3.1, 0, -0.03, CREAM],
        [3.1, h, 0.04, -0.3, '6a86a0'],
      ],
      undefined,
      [0.9, 0.11, 2.2],
    ),
    glass = shell(
      nodes,
      [[1.86, 2.72, -0.03, -0.03, (i) => (front(i) ? 'a9c4e4' : blend('ffb84a', WARM, roll())), 0]],
      undefined,
      [0.6, 0.14, 3],
    )
  // It is warm inside, which shows most when it is dark.
  glass.forEach((g, i) => glowing([g], front(i) ? 0.25 : 0.72))
  parts.push(...glass)
  for (const p of nodes) if (p.post) parts.push(beam([p.x, 1.84, p.z], [p.x, 2.74, p.z], 0.1, 0.1, blend(TEAL, CREAM, 0.75)))
  parts.push(
    tint(box(w - 0.5, 0.12, l - 0.6, 0, h - 0.04, 0), '6a86a0', 0, [0, 0, 1]),
    brushed(snowy(pillow(w * 0.96, 0.42, l * 0.97, SNOW, 0.36, [0, 0, 1], 18).translate(0, h + 0.06, 0)), 1.1, 0.2, 2),
    brushed(tint(box(w - 0.6, 0.5, l - 1.2, 0, 0.62, 0), NIGHT, 0, [0, 0, 1]), 0.8, 0.12, 1.5),
  )
  // Doors, a little darker than the rest.
  for (const s of [-1, 1])
    for (const z of [-l * 0.2, l * 0.2]) {
      parts.push(
        brushed(tint(box(0.05, 1.0, 1.1, s * (w / 2 + 0.02), 1.3, z), blend(TEAL, NIGHT, 0.35), 0, [0, 1, 0]), 0.5, 0.09, 2),
      )
      parts.push(beam([s * (w / 2 + 0.05), 1.1, z + 0.45], [s * (w / 2 + 0.05), 1.7, z + 0.45], 0.05, 0.05, CREAM))
      parts.push(tint(box(0.3, 0.08, 1.1, s * (w / 2 + 0.05), 0.72, z), DARK, 0, [0, 0, 1]))
    }
  for (const z of [-l * 0.33, l * 0.33]) {
    parts.push(tint(box(w - 0.5, 0.32, 2.7, 0, 0.42, z), DARK, 0, [0, 0, 1]))
    for (const s of [-1, 1])
      for (const t of [-0.85, 0.85])
        parts.push(
          brushed(
            tint(
              new THREE.CylinderGeometry(0.38, 0.38, 0.12, 14).rotateZ(PI / 2).translate(s * 0.72, 0.38, z + t),
              '5f5c86',
              0,
              [0, 0, 1],
            ),
            0.25,
            0.07,
            2,
          ),
        )
  }
  // Two lamps low down and one above the window, and a plough for the snow.
  for (const [x, y] of [
    [-0.85, 1.15],
    [0.85, 1.15],
    [0, 2.95],
  ])
    parts.push(brushed(tint(box(0.3, 0.2, 0.12, x, y, -l / 2 - 0.02), 'fff6d8', 1, [1, 0, 0]), 0.2, 0.08, 3, true))
  for (const s of [-1, 1]) parts.push(beam([0, 0.42, -l / 2 - 0.35], [s * 1.2, 0.42, -l / 2 + 0.25], 0.1, 0.55, ORANGE))
  parts.push(tint(box(1.5, 1.9, 0.6, 0, 1.85, l / 2 + 0.2), NIGHT, 0, [0, 1, 0])) // the way through to the next carriage
  return model(parts, 0.7, 0.09, 1.8)
}
// A piece of the track. `at(i)` gives a place on it and the way to the right of it, for each of `n` + 1 places, how `low` the snow is there,
// how much of a `road` there is and whether it is `open`, so that people may cross it.
export function track(n, at) {
  const parts = [],
    roll = dice(n * 31 + 5),
    P = Array.from({ length: n + 1 }, (_, i) => at(i)),
    on = (i, across, up) => {
      const a = P[min(n, floor(i))],
        b = P[min(n, floor(i) + 1)],
        f = i - floor(i)
      return [0, 1, 2].map((k) =>
        k === 1 ? mix(a.p[1], b.p[1], f) + up : mix(a.p[k], b.p[k], f) + across * mix(a.r[k / 2], b.r[k / 2], f),
      )
    },
    way = [P[n].p[0] - P[0].p[0], P[n].p[1] - P[0].p[1], P[n].p[2] - P[0].p[2]],
    // `sunk` is how far it goes down where a road crosses, so that nothing is in the way there.
    strip = (across, c, brush, sunk = 0) =>
      parts.push(
        brushed(
          sheet(
            n,
            across.length - 1,
            (u, v) => {
              const [x, up] = across[Math.round(v * (across.length - 1))],
                i = Math.round(u * n)
              return [...on(i, x, up - sunk * max(...[i - 1, i, i + 1].map((k) => P[k]?.road || +!!P[k]?.open))), way]
            },
            c,
          ),
          ...brush,
        ),
      )
  // The bed is swept clear, and the snow stands up a little on both sides.
  strip(
    [
      [-1.5, 0.02],
      [0, 0.06],
      [1.5, 0.02],
    ],
    '8d86a6',
    [0.8, 0.14, 1.8],
  )
  for (const s of [1, -1]) {
    const bank = [
      [s * 1.45, -0.05],
      [s * 1.75, 0.34],
      [s * 2.3, 0.4],
      [s * 3.6, -0.5],
    ]
    strip(s > 0 ? bank : bank.reverse(), SNOW, [1.4, 0.26, 1.8], 0.8)
  }
  for (let i = 0.15; i < n; i += 0.27)
    parts.push(
      brushed(beam(on(i, -1.05, 0.1), on(i, 1.05, 0.1), 0.24, 0.1, pick(['6b4a56', '5d4152', '7a5560'], roll)), 0.7, 0.09, 1.6),
    )
  for (let i = 0; i < n; i++) {
    for (const x of [-0.72, 0.72])
      parts.push(brushed(beam(on(i, x, 0.22), on(i + 1, x, 0.22), 0.09, 0.14, '7d7aa8'), 1.6, 0.07, 2))
    parts.push(brushed(beam(on(i, 0, 0.2), on(i + 1, 0, 0.2), 0.12, 0.1, '4d4a78'), 0.5, 0.06, 2))
  }
  // Where people cross, boards lie between the rails and beside them, and a pole with a cross stands at each corner.
  const high = P.map(({ p, low = p[1] }) => p[1] - low),
    crossed = (i) => P[i]?.open && high[i] < 1
  for (let i = 0; i < n; i++) {
    if (!crossed(i) || !crossed(i + 1)) continue
    for (const x of [-1.3, -1.0, -0.42, 0.42, 1.0, 1.3])
      parts.push(brushed(beam(on(i, x, 0.25), on(i + 1, x, 0.25), abs(x) < 0.5 ? 0.5 : 0.28, 0.1, pick(['b98a5e', 'a87a54', 'c4976a'], roll)), 1.4, 0.1, 1.9))
    const end = !crossed(i - 1) && i ? i : !crossed(i + 2) && i + 1 < n ? i + 1 : -1
    if (end < 0) continue
    for (const s of [-1, 1]) {
      const [x, y, z] = on(end, s * 2.9, 0),
        long = Math.hypot(way[0], way[2]) || 1,
        [dx, dz] = [way[0] / long, way[2] / long]
      parts.push(beam([x, y - 1, z], [x, y + 2.7, z], 0.12, 0.12, DARK))
      for (const k of [-1, 1])
        parts.push(brushed(beam([x - dz * 0.62, y + 2.4 - k * 0.32, z + dx * 0.62], [x + dz * 0.62, y + 2.4 + k * 0.32, z - dx * 0.62], 0.05, 0.2, k > 0 ? 'fdf4e8' : ORANGE), 0.5, 0.08, 2))
    }
  }
  // A bridge where people go through below the rails, on two timber beams, with a stone pier at each end. Anywhere else that the snow is
  // well below them the track lies on a wall.
  for (let i = 0; i < n; i++) {
    if (max(high[i], high[i + 1]) < 1) continue
    parts.push(brushed(beam(on(i, 0, -0.32), on(i + 1, 0, -0.32), 5.4, 0.3, 'd9cfe6'), 1.2, 0.2, 1.6))
    for (const x of [-1.9, 1.9]) if (P[i].open && P[i + 1].open) parts.push(brushed(beam(on(i, x, -0.9), on(i + 1, x, -0.9), 0.45, 0.9, BEAM), 1.2, 0.16, 1.7))
    for (const [k, other] of [
      [i, i - 1],
      [i + 1, i + 2],
    ])
      if (high[k] >= 1 && P[k].open && !P[other]?.open && other >= 0 && other <= n) {
        const [x, y, z] = on(k, 0, -0.45)
        parts.push(brushed(beam([x, y, z], [x, y - high[k] - 1.2, z], 4.6, 1.8, '9a92b4', 0), 1.1, 0.3, 1.8))
      }
    if (P[i].open && P[i + 1].open) continue
    const big = min(3, max(1, max(high[i], high[i + 1]) / 5)) // a high wall has larger stones
    for (const s of [-1, 1])
      parts.push(
        brushed(
          sheet(
            1,
            1,
            (u, v) => {
              const p = on(i + u, s * BED, -0.4)
              if (v !== (s > 0 ? 0 : 1)) p[1] = min(p[1], P[i + u].low - 1.2)
              return [...p, way]
            },
            pick(['9a92b4', '8f87aa', 'a59dbd'], roll),
          ),
          ...[1.3 * big, 0.34 * big, 1.6],
        ),
      )
  }
  return model(parts, 0.7, 0.1, 1.6)
}
// The platform, beside a track that runs along z on its left. `half` is half its length.
export function platform(half, low) {
  const parts = [],
    from = CAR.w / 2 + 0.25,
    to = from + 3.2,
    y = CAR.floor - 0.25,
    roll = dice(41)
  for (let z = -half; z < half - 0.1; z += 1.2) {
    parts.push(
      brushed(
        tint(
          box(0.3, y - low, 1.16, from + 0.15, (y + low) / 2, z + 0.6),
          pick(['9a93a8', '8d86a0', 'aaa2b4'], roll),
          0,
          [0, 0, 1],
        ),
        0.6,
        0.15,
        1.8,
      ),
    )
    parts.push(brushed(tint(box(0.42, 0.1, 1.17, from + 0.21, y + 0.02, z + 0.6), 'f0d9a4', 0, [0, 0, 1]), 0.5, 0.1, 2))
  }
  parts.push(
    brushed(
      tint(box(to - from - 0.3, y - low, half * 2, (from + to) / 2 + 0.15, (y + low) / 2 - 0.02, 0), '9a93a8', 0, [0, 0, 1]),
      1,
      0.2,
      1.4,
    ),
    brushed(
      snowy(pillow(to - from - 0.3, 0.26, half * 2, SNOW, 0.3, [0, 0, 1], 18).translate((from + to) / 2 + 0.35, y + 0.04, 0)),
      1.2,
      0.22,
      2,
    ),
  )
  for (const z of [-half * 0.72, 0.6, half * 0.72]) {
    const x = to - 0.5
    parts.push(
      beam([x, y, z], [x, y + 3.5, z], 0.12, 0.12, DARK),
      beam([x + 0.1, y + 3.5, z], [x - 0.9, y + 3.6, z], 0.09, 0.1, DARK),
      brushed(tint(box(0.42, 0.34, 0.36, x - 0.8, y + 3.36, z), 'ffeeb4', 1), 0.3, 0.1, 3, true),
      pillow(0.6, 0.18, 0.55, SNOW, 0.6).translate(x - 0.8, y + 3.6, z),
    )
  }
  return model(parts, 0.8, 0.12, 1.6)
}
export const PLATFORM = { half: 14.5, from: CAR.w / 2 + 0.25, to: CAR.w / 2 + 3.45, y: CAR.floor - 0.25 }

/* ---------- the same things from far away ---------- */
const plain = (...pieces) => join(pieces)
export const farChair = () =>
  plain(
    beam([0, 0, 0], [0, -1.5, 0.4], 0.16, 0.16, DARK),
    tint(box(2.5, 0.22, 0.6, 0, -2.75, 0), ORANGE),
    tint(box(2.5, 0.8, 0.16, 0, -2.3, 0.4), 'ea6236'),
    tint(box(2.6, 0.12, 0.12, 0, -1.5, 0.5), DARK),
    tint(box(0.1, 1.3, 0.12, -1.24, -2.1, 0.48), DARK),
    tint(box(0.1, 1.3, 0.12, 1.24, -2.1, 0.48), DARK),
  )
export function farCabin({ w, l, h, drop, colour }) {
  return plain(
    tint(box(w, h * 0.4, l, 0, h * 0.2 - drop, 0), colour),
    tint(box(w * 0.94, h * 0.42, l * 0.94, 0, h * 0.6 - drop, 0), '8fa6cc'),
    tint(box(w, h * 0.2, l, 0, h * 0.9 - drop, 0), colour),
    tint(box(w * 0.96, 0.3, l * 0.96, 0, h + 0.12 - drop, 0), SNOW),
    beam([0, 0, 0], [0, h - drop, 0], 0.18, 0.18, DARK),
  )
}
export const farPull = () => plain(beam([0, 0, 0], [0, -1, 0], 0.08, 0.08, DARK))
// The mast is one metre high, and is stretched to the height of the pylon.
export const farPylon = () =>
  plain(
    tint(new THREE.CylinderGeometry(0.3, 0.48, 1, 6, 1, true).translate(0, -0.5, 0), STEEL),
    tint(box(7, 0.36, 0.8, 0, 0.78, 0), STEEL),
    tint(box(0.3, 0.7, 2, -2.9, 0.42, 0), DARK),
    tint(box(0.3, 0.7, 2, 2.9, 0.42, 0), DARK),
    tint(box(6, 0.16, 0.8, 0, 1.02, 0), SNOW),
  )
// Strokes for a rope that goes through some places, given as [x, y, z].
export function rope(points, thick, colour = [0.2, 0.17, 0.4]) {
  const rows = []
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      d = b.map((v, k) => v - a[k]),
      long = Math.hypot(...d)
    if (long < 0.01) continue
    const mid = a.map((v, k) => v + d[k] / 2)
    rows.push([...mid, 2 + (rows.length % 10) / 10, 1, 0, 0, ...d.map((v) => v / long), ...colour, 0.6, long * 1.3, thick])
  }
  return rows
}
