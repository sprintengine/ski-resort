// What a lift is made of near the ground and on its rope: the station with its roof, the hut of whoever looks after it, the wheel, the chairs, and
// the cabins of the gondolas and the cable cars. Everything looks towards negative z, which is up the rope.
import * as THREE from 'three'
import { HINGE } from './boarding.js'
import { glass, poster, tint } from './paint.js'
import { FOUR } from './queue.js'
import { beam, blend, box, brushed, dye, mix, model, pillow, pipe, place, sheet } from './shapes.js'
const { PI, abs, cos, hypot, max, min, sin } = Math
const STEEL = '6f73a8',
  PALE = 'c3c7e2',
  DARK = '35335e',
  RUBBER = '2b2948',
  SHELL = 'ece6ee',
  ORANGE = 'e8552b',
  SNOW = 'fdf4e8',
  BLUE = 'b3b4ea',
  WOOD = 'c98350',
  LAMP = 'fff2c4',
  PANE = '35507c'
export const WHEEL = 2.9,
  LOW = 3.2 // how high the rope is in a station
const snowy = (g, much = 0.5) => dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, much - n)))
const FINE = [0.3, 0.035, 2], // strokes for whatever is seen from close by
  EVEN = [0.55, 0.075, 2]
const fine = (g, brush = FINE) => brushed(g, ...brush)
const tube = (r, long, x, y, z, c, [a, b] = [0, 0]) =>
  brushed(tint(new THREE.CylinderGeometry(r, r, long, 14).rotateX(a).rotateZ(b).translate(x, y, z), c, 0, a ? [1, 0, 0] : [0, 1, 0]), min(0.3, max(r * 1.2, long * 0.5)), min(0.035, r * 0.35), 1.6)

/* ---------- a body with round corners ---------- */
// The outline of a box with round corners, seen from above, as { x, z, nx, nz }. `at` are the places along its long sides that have a point,
// so that a door can begin there, and `across` those along the short ones. It goes round from the right side by way of the back.
function outline(w, l, r, at, across, round = 6) {
  const out = [],
    corner = (x, z, from) => {
      for (let i = 0; i <= round; i++) {
        const a = from + ((i / round) * PI) / 2
        out.push({ x: x + r * cos(a), z: z + r * sin(a), nx: cos(a), nz: sin(a) })
      }
    },
    [W, L] = [w / 2 - r, l / 2 - r]
  corner(W, L, 0)
  for (const x of [...across].reverse()) out.push({ x, z: l / 2, nx: 0, nz: 1 })
  corner(-W, L, PI / 2)
  for (const z of [...at].reverse()) out.push({ x: -w / 2, z, nx: -1, nz: 0 })
  corner(-W, -L, PI)
  for (const x of across) out.push({ x, z: -l / 2, nx: 0, nz: -1 })
  corner(W, -L, 1.5 * PI)
  for (const z of at) out.push({ x: w / 2, z, nx: 1, nz: 0 })
  return out.filter((p, i) => i === 0 || hypot(p.x - out[i - 1].x, p.z - out[i - 1].z) > 1e-3)
}
// One band of it from `y0` up to `y1`. `bulge(y)` says how far out it is there, and `skip(a, b)` leaves out what is between two points of the
// outline. With `inward` it is seen from the inside. The answer has pieces of a few points each, because strokes stay inside the edges of a small piece.
function band(nodes, y0, y1, bulge, colour, { skip = () => false, rows = 2, brush = EVEN, each = 3, em = 0, inward = false } = {}) {
  const parts = [],
    n = nodes.length
  let run = []
  const end = () => {
    if (run.length > 1) {
      const all = inward ? run.reverse() : run,
        c = colour.call ? colour(all[0]) : colour,
        g = sheet(
          all.length - 1,
          rows,
          (u, v) => {
            const p = all[Math.round(u * (all.length - 1))],
              y = mix(y0, y1, v),
              o = bulge(y)
            return [p.x + p.nx * o, y, p.z + p.nz * o, [-p.nz, 0, p.nx]]
          },
          c,
        )
      if (em) for (let i = 0; i < g.attributes.col.count; i++) g.attributes.col.setW(i, em)
      // Round a corner the strokes are short, or they would stick out.
      const [long, ...rest] = brush
      parts.push(brushed(g, hypot(all[0].nx - all.at(-1).nx, all[0].nz - all.at(-1).nz) > 0.1 ? long * 0.5 : long, ...rest))
    }
    run = []
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [nodes[i], nodes[(i + 1) % n]]
    if (skip(a, b)) {
      end()
      continue
    }
    if (!run.length) run.push(a)
    run.push(b)
    if (run.length > each) end()
  }
  end()
  return parts
}
// A curve through [y, out] pairs.
const profile = (all) => (y) => {
  let i = 1
  while (i < all.length - 1 && all[i][0] < y) i++
  const [[a, p], [b, q]] = [all[i - 1], all[i]],
    t = max(0, min(1, (y - a) / (b - a)))
  return mix(p, q, t * t * (3 - 2 * t))
}
// The flat or domed lid on top of an outline, up from `y0` to `y1`.
const lid = (nodes, y0, y1, out, c, brush) =>
  brushed(
    sheet(
      nodes.length,
      5,
      (u, v) => {
        const p = nodes[Math.round(u * nodes.length) % nodes.length],
          k = cos((v * PI) / 2)
        return [(p.x + p.nx * out) * k, mix(y0, y1, sin((v * PI) / 2)), (p.z + p.nz * out) * k, [0, 0, 1]]
      },
      c,
    ),
    ...brush,
  )
// Just the panes, without strokes, for the glass.
const panes = (nodes, y0, y1, bulge, skip) =>
  band(nodes, y0, y1, bulge, 'ffffff', { skip, each: 1e3, rows: 3 })

/* ---------- the station ---------- */
// The end of a lift: a long roof with a band of windows, on one strong pier. The wheel hangs from it at the middle, `s` is the way from there to the
// pier, and `low` how high the snow is there.
export function station({ y, low, s }) {
  const g = low - y,
    parts = [],
    nodes = outline(8.6, 13, 3.2, [-2.2, -1.1, 0, 1.1, 2.2], [], 9).map((p) => ({ ...p, z: p.z + s * 2.7 })),
    out = profile([
      [5.3, -0.75],
      [5.62, -0.04],
      [5.95, 0.06],
      [6.8, -0.1],
      [7.05, 0.02],
      [7.25, -0.12],
    ])
  // From below: a round lip, a broad band of colour, windows between thin posts, and a pale edge under the snow.
  parts.push(
    ...band(nodes, 5.3, 5.56, out, SHELL),
    ...band(nodes, 5.56, 6.02, out, ORANGE, { rows: 1 }),
    ...band(nodes, 6.02, 6.09, (v) => out(v) + 0.03, SHELL, { rows: 1 }),
    ...band(nodes, 6.09, 6.78, out, (p) => blend(PANE, '7fa6cf', 0.25 + 0.35 * max(0, p.nx * 0.6 - p.nz * 0.4)), { rows: 2, brush: [0.5, 0.09, 2] }),
    ...band(nodes, 6.78, 7.22, out, SHELL),
  )
  nodes.forEach((p, i) => {
    if (i % 3) return
    const at = (v) => [p.x + p.nx * (out(v) + 0.03), v, p.z + p.nz * (out(v) + 0.03)]
    parts.push(beam(at(6.08), at(6.8), 0.09, 0.09, SHELL))
  })
  parts.push(
    // The ceiling is made of boards, with two rows of lamps.
    fine(lid(nodes, 5.34, 5.36, -0.72, 'b87a4e', EVEN), [0.9, 0.12, 1.5]),
    brushed(snowy(lid(nodes, 7.16, 7.72, -0.02, SNOW, EVEN), 0.62), 1.3, 0.24, 2),
  )
  for (const z of [-2.6, -0.4, 1.8, 4, 6.2])
    for (const x of [-1.5, 1.5]) parts.push(fine(tint(box(0.2, 0.06, 1.2, x, 5.27, s * z), LAMP, 1, [0, 0, 1])))
  for (const z of [-2.2, 0.6, 3.4]) parts.push(beam([-3.7, 5.24, s * z], [3.7, 5.24, s * z], 0.16, 0.24, STEEL))
  // The pier leans towards the wheel as it goes up.
  const pier = outline(1, 1, 0.3, [], [], 4),
    side = (v) => {
      const t = max(0, (v - g) / (5.3 - g)),
        wide = mix(1.9, 1.35, t),
        long = mix(2.3, 3.6, t ** 1.6)
      return { wide, long, z: mix(7.6, 6.8, t ** 1.6) }
    },
    wall = (v0, v1, c, grow = 0) => {
      const step = 3
      for (let i = 0; i < pier.length; i += step) {
        const all = Array.from({ length: step + 1 }, (_, k) => pier[(i + k) % pier.length])
        parts.push(
          brushed(
            sheet(
              step,
              3,
              (u, v) => {
                const p = all[Math.round(u * step)],
                  h = mix(v0, v1, v),
                  q = side(h)
                return [p.x * (q.wide + grow), h, s * q.z + p.z * (q.long + grow), [0, 1, 0]]
              },
              c,
            ),
            ...[0.8, 0.1, 2],
          ),
        )
      }
    }
  wall(g - 1, g + 2.55, 'cfcadb')
  wall(g + 2.55, g + 2.95, ORANGE)
  wall(g + 2.95, 5.34, 'cfcadb')
  wall(g - 1, g + 0.55, '8f8aa6', 0.35)
  // What holds the wheel, and the long beam that carries it all.
  parts.push(
    fine(tint(new THREE.CylinderGeometry(0.34, 0.24, 1.2, 14).translate(0, 4.75, 0), STEEL)),
    beam([0, 5.02, -s * 3.1], [0, 5.02, s * 6.6], 0.62, 0.42, STEEL),
    beam([0, 4.78, -s * 2.4], [0, 4.78, s * 5.6], 0.36, 0.12, DARK),
  )
  // On each side a rail with small tyres pushes the chairs along.
  for (const x of [-WHEEL, WHEEL]) {
    parts.push(beam([x, LOW + 0.62, s * 0.2], [x, LOW + 0.62, -s * 3.7], 0.14, 0.2, PALE), beam([x, LOW + 0.2, s * 0.2], [x, LOW + 0.2, -s * 3.7], 0.05, 0.05, PALE))
    for (const z of [-0.2, 1.7, 3.5]) parts.push(beam([x, LOW + 0.6, -s * z], [x * 0.94, 5.35, -s * z], 0.1, 0.12, STEEL))
    for (let z = 0; z < 3.6; z += 0.42) parts.push(tube(0.17, 0.1, x, LOW + 0.38, -s * z, RUBBER, [0, PI / 2]), tube(0.08, 0.13, x, LOW + 0.38, -s * z, PALE, [0, PI / 2]))
  }
  parts.push(snowy(pillow(4.6, 1, 5, SNOW, 0.95, [1, 0, 0], 18).translate(0, g - 0.12, s * 7.6)))
  return model(parts, 0.6, 0.07, 1.9)
}
// The name of a lift on both sides of its roof, as pictures to put in the same place as the station.
export function named(text, s = 1) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    wide = min(6.2, text.length * 0.27 + 0.4)
  c.width = 1024
  c.height = Math.round((1024 * 0.42) / wide)
  g.fillStyle = '#fff6ec'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `800 ${Math.round(c.height * 0.8)}px Inter, system-ui, sans-serif`
  g.fillText(text, 512, c.height * 0.54, 1010)
  return [-1, 1].map((e) => {
    const o = poster(c, wide, 0.42, true)
    o.position.set(e * 4.41, 5.79, s * 2.7)
    o.rotation.y = (e * PI) / 2
    return o
  })
}
// The big wheel, about its middle.
export function bigWheel() {
  const turn = (r, y) => Array.from({ length: 33 }, (_, i) => [r * cos((i * PI) / 16), y, r * sin((i * PI) / 16)]),
    ring = (r, y, thick, c) => fine(pipe(turn(r, y), thick, c, { steps: 64, sides: 8 }), [0.4, 0.05, 2]),
    parts = [
      ring(WHEEL - 0.16, 0.13, 0.085, STEEL),
      ring(WHEEL - 0.16, -0.13, 0.085, STEEL),
      ring(WHEEL - 0.2, 0, 0.12, RUBBER),
      fine(tint(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 20), STEEL, 0, [1, 0, 0])),
      fine(tint(new THREE.CylinderGeometry(0.42, 0.42, 0.42, 18), ORANGE, 0, [1, 0, 0])),
      fine(tint(new THREE.CylinderGeometry(0.16, 0.16, 0.54, 12), PALE, 0, [1, 0, 0])),
    ]
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      at = (r, off, y) => [r * cos(a) - off * sin(a), y, r * sin(a) + off * cos(a)]
    parts.push(beam(at(0.5, 0.16, 0), at(WHEEL - 0.25, 0.05, 0), 0.09, 0.2, PALE), beam(at(0.5, -0.16, 0), at(WHEEL - 0.25, -0.05, 0), 0.09, 0.2, PALE))
  }
  return model(parts, 0.4, 0.06, 1.9)
}

/* ---------- the hut beside the place where people get on ---------- */
// It looks at the chairs, so across the rope it is as wide as it is deep. `at` is where it stands, in the frame that looks up the rope. The view
// of whoever rides off goes along between the two.
export const HUT = { w: 2.3, d: 2, h: 2.75, at: [11.2, 5.3] }
export function hut() {
  const { w, d, h } = HUT,
    nodes = outline(w, d, 0.35, [-0.33, 0.33], [-0.45, 0.45], 4),
    flat = () => 0,
    parts = [
      ...band(nodes, -0.8, 0.22, () => 0.06, '8f8aa6'),
      ...band(nodes, 0.22, 0.98, flat, SHELL),
      ...band(nodes, 0.98, 1.1, () => 0.03, ORANGE, { rows: 1 }),
      ...band(nodes, 1.1, 2.2, flat, (p) => blend(PANE, '9cc3e6', 0.3 + 0.3 * max(0, -p.nz)), { em: 0.12 }),
      ...band(nodes, 2.2, 2.62, () => 0.16, ORANGE),
      snowy(lid(nodes, 2.6, h + 0.15, 0.2, SNOW, EVEN)),
      fine(lid(nodes, 2.2, 2.19, 0.14, WOOD, EVEN)),
      // A step, a door handle and a lamp over the window.
      fine(tint(box(0.8, 0.3, 0.5, 0, 0, d / 2 + 0.3), '8f8aa6')),
      fine(tint(box(0.05, 0.26, 0.08, 0.3, 1.02, d / 2 + 0.05), DARK)),
      fine(tint(box(0.5, 0.08, 0.14, 0, 2.36, -d / 2 - 0.2), LAMP, 1)),
      snowy(pillow(w + 1.2, 0.5, d + 1.2, SNOW, 0.9).translate(0, -0.04, 0)),
    ]
  nodes.forEach((p, i) => i % 2 === 0 && parts.push(beam([p.x * 1.01, 1.08, p.z * 1.01], [p.x * 1.01, 2.22, p.z * 1.01], 0.08, 0.08, SHELL)))
  return model(parts, 0.4, 0.055, 1.9)
}

/* ---------- the chair ---------- */
// A bent plate that is seen from behind or from below, through some places given as [y, z].
const plate = (x, wide, at, c) =>
  sheet(
    6,
    (at.length - 1) * 2,
    (u, v) => {
      const k = v * (at.length - 1),
        i = min(at.length - 2, Math.floor(k)),
        // Its edges go round towards the front.
        e = max(0, abs(u - 0.5) * 2 - 0.66) * 0.24
      return [x + (0.5 - u) * wide, mix(at[i][0], at[i + 1][0], k - i), mix(at[i][1], at[i + 1][1], k - i) - e, [1, 0, 0]]
    },
    c,
  )
// Four seats with their own cushions in a slim frame. The rope is at the middle of the shape, and people sit facing the other way from the backrest.
// Without `barred` its bar is left out, because it moves: `bar` has it.
export function chair(barred = true) {
  const parts = [
    // What holds on to the rope, with the little wheels that it runs on in a station.
    fine(tint(box(0.16, 0.15, 0.5, 0, 0.02, 0), PALE, 0, [0, 0, 1])),
    fine(tint(box(0.2, 0.1, 0.24, 0, 0.12, 0), ORANGE, 0, [0, 0, 1])),
    ...[-0.19, 0.19].flatMap((z) => [tube(0.075, 0.09, 0.12, 0.05, z, RUBBER, [0, PI / 2]), tube(0.03, 0.12, 0.12, 0.05, z, PALE, [0, PI / 2])]),
    fine(pipe([[0, 0, 0], [0, -0.45, 0.01], [0, -0.85, 0.12], [0, -1.18, 0.42], [0, -1.48, 0.57], [0, -1.62, 0.58]], 0.05, STEEL, { sides: 10, steps: 30 })), // prettier-ignore
    fine(tint(box(0.24, 0.16, 0.16, 0, -1.55, 0.58), DARK)),
    // The yoke behind the backs, which goes down on both sides and forward under the seats.
    fine(pipe([[-0.99, -2.9, -0.2], [-0.99, -2.95, 0.2], [-0.99, -2.8, 0.49], [-0.99, -2.2, 0.6], [-0.95, -1.74, 0.61], [-0.7, -1.57, 0.6], [0, -1.55, 0.6], [0.7, -1.57, 0.6], [0.95, -1.74, 0.61], [0.99, -2.2, 0.6], [0.99, -2.8, 0.49], [0.99, -2.95, 0.2], [0.99, -2.9, -0.2]], 0.045, STEEL, { sides: 9, steps: 72 })), // prettier-ignore
    beam([-1.32, -2.88, 0.16], [1.32, -2.88, 0.16], 0.06, 0.05, DARK),
    beam([-1.32, -2.88, -0.14], [1.32, -2.88, -0.14], 0.06, 0.05, DARK),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      // An arm rest at each end, from the back round to under the seat.
      fine(pipe([[s * 1.39, -2.02, 0.5], [s * 1.42, -2.3, 0.42], [s * 1.42, -2.36, 0.1], [s * 1.42, -2.42, -0.16], [s * 1.4, -2.66, -0.24], [s * 1.34, -2.86, -0.16], [s * 1.32, -2.88, 0.16]], 0.034, STEEL, { sides: 8, steps: 36 })), // prettier-ignore
      fine(pillow(0.1, 0.07, 0.42, DARK, 0.6).translate(s * 1.42, -2.33, 0.12)),
    )
  }
  for (const side of FOUR.sides) {
    const x = side * FOUR.seat
    // A shell with cushions in it. Each cushion is made of three rolls.
    parts.push(
      brushed(plate(x, 0.64, [[-2.8, 0.42], [-2.72, 0.5], [-2.3, 0.54], [-1.9, 0.57], [-1.74, 0.55], [-1.7, 0.5]], 'c8421f'), 0.3, 0.05, 4, true), // prettier-ignore
      brushed(plate(x, 0.64, [[-2.76, -0.32], [-2.83, -0.24], [-2.86, 0.05], [-2.84, 0.36], [-2.8, 0.42]], '9c3420'), 0.3, 0.05, 4, true), // prettier-ignore
      ...[0, 1, 2].map((i) => fine(facing(pillow(0.59, 0.27, 0.13, blend(ORANGE, 'ff8a4c', i * 0.14), 0.5), [0, 0, 1]).rotateX(0.12).translate(x, -2.56 + i * 0.255, 0.35 + i * 0.031))),
      ...[0, 1, 2].map((i) => fine(facing(pillow(0.59, 0.12, 0.215, blend(ORANGE, 'ff8a4c', 0.2 - i * 0.05), 0.5), [0, -1, 0]).translate(x, -2.725 + (i === 2 ? 0.01 : 0), 0.24 - i * 0.2))),
      fine(facing(pillow(0.3, 0.17, 0.1, PALE, 0.5), [0, 0, 1]).rotateX(0.12).translate(x, -1.8, 0.46)),
      // A pale stripe on the outside of the back.
      brushed(tint(box(0.42, 0.07, 0.02, x, -2, 0.585), SHELL, 0, [1, 0, 0]), ...FINE, true),
    )
  }
  if (barred) parts.push(...safety())
  return model(parts, 0.26, 0.032, 1.9)
}
// Only the side of a cushion that people see, or its strokes would show through what is behind it. `way` points away from that.
function facing(g, way) {
  const n = g.attributes.normal,
    keep = Array.from({ length: n.count / 3 }, (_, i) => i).filter((i) => [0, 1, 2].some((k) => n.getX(3 * i + k) * way[0] + n.getY(3 * i + k) * way[1] + n.getZ(3 * i + k) * way[2] < 0.15))
  for (const [name, a] of Object.entries(g.attributes)) {
    const many = 3 * a.itemSize
    g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(keep.flatMap((i) => [...a.array.slice(i * many, (i + 1) * many)])), a.itemSize))
  }
  return g
}
// The bar over their knees, with a rest for the skis that hangs from its middle.
const safety = () => [
  fine(pipe([[-1.46, -2.12, 0.5], [-1.46, -2.14, 0.1], [-1.44, -2.17, -0.2], [-1.27, -2.2, -0.37], [0, -2.2, -0.4], [1.27, -2.2, -0.37], [1.44, -2.17, -0.2], [1.46, -2.14, 0.1], [1.46, -2.12, 0.5]], 0.032, PALE, { sides: 9, steps: 64 })), // prettier-ignore
  ...FOUR.sides.map((s) => s * FOUR.seat).map((x) => fine(pipe([[x - 0.2, -2.2, -0.39], [x + 0.2, -2.2, -0.39]], 0.05, DARK, { sides: 9 }))),
  // A rest for the skis of each two.
  ...[-0.66, 0.66].flatMap((x) => [
    fine(pipe([[x, -2.2, -0.4], [x, -2.6, -0.46], [x, -3.12, -0.56]], 0.026, PALE, { sides: 8 })), // prettier-ignore
    fine(pipe([[x - 0.42, -3.13, -0.56], [x, -3.14, -0.56], [x + 0.42, -3.13, -0.56]], 0.03, DARK, { sides: 8 })),
  ]),
]
// The bar by itself, about the place where it turns.
export const bar = () => model(safety().map((g) => Object.assign(g.translate(0, -HINGE[0], -HINGE[1]), { brush: g.brush })), 0.26, 0.032, 1.9)

/* ---------- the cabins ---------- */
// They hang from their rope, which is at the middle of the shape. `drop` is how far below it the floor is. `half` is half as wide as the door, and
// `gate` the side that it is on. The heights are where the colours change: the skirt, the belt, the glass and the roof.
export const BIG = { w: 3.3, l: 6.2, h: 2.75, drop: 5.4, colour: 'e2432c', r: 0.95, half: 0.95, gate: -1, at: [-2.15, -1.55, -0.95, -0.32, 0.32, 0.95, 1.55, 2.15], across: [-0.7, 0, 0.7], bands: [0.24, 0.92, 1.02, 2.28] },
  SMALL = { w: 2, l: 2.2, h: 2.15, drop: 2.95, colour: '1f8296', r: 0.5, half: 0.6, gate: 1, at: [-0.6, -0.2, 0.2, 0.6], across: [-0.5, 0, 0.5], bands: [0.2, 0.74, 0.82, 1.78] }
const shapeOf = ({ w, l, h, drop, r, at, across, bands: [skirt, belt, sill, top] }) => {
  const big = l > 4
  return {
    y: (v) => v - drop,
    nodes: outline(w, l, r, at, across, 6),
    // They are widest at the belt and get narrower up to the roof.
    out: profile([
      [-0.16 - drop, big ? -0.42 : -0.3],
      [skirt - drop, -0.09],
      [belt - drop, 0.03],
      [sill - drop, 0.03],
      [top - drop, big ? -0.08 : -0.1],
      [h - drop + 0.02, big ? -0.34 : -0.3],
    ]),
  }
}
const inDoor = ({ w, half, gate }) => (a, b) => a.x * gate > w / 2 - 0.01 && b.x * gate > w / 2 - 0.01 && abs(a.z + b.z) / 2 < half
export function cabin(kind, open = false) {
  const { w, l, h, colour, bands: [skirt, belt, sill, top], drop } = kind,
    { y, nodes, out } = shapeOf(kind),
    big = l > 4,
    // The big one always has an opening for its door, and the small one has a shape with it for when it is in a station.
    skip = big || open ? inDoor(kind) : undefined,
    deep = blend(colour, '35205a', 0.5),
    brush = big ? [0.6, 0.075, 2] : [0.32, 0.042, 2],
    walls = (a, b, c, o = {}) => band(nodes, y(a), y(b), o.out || out, c, { brush, skip, ...o }),
    proud = (much) => (v) => out(v) + much,
    parts = [
      ...walls(-0.16, skirt, DARK, { rows: 2 }),
      ...walls(skirt, belt, colour),
      ...walls(belt, sill, SHELL, { rows: 1, out: proud(0.015) }),
      ...walls(top, top + 0.09, SHELL, { rows: 1, out: proud(0.015), skip: undefined }),
      ...walls(top + 0.09, h + 0.02, colour, { skip: undefined }),
      // The inside, which can be seen through the glass.
      ...walls(0.1, sill, 'b9b4c9', { out: proud(-0.06), rows: 1, inward: true }),
      fine(lid(nodes, y(-0.12), y(-0.16), -0.34, DARK, brush), brush),
      fine(lid(nodes, y(0.06), y(0.08), -0.12, '5b5573', brush), brush),
      fine(lid(nodes, y(h - 0.1), y(h - 0.06), -0.34, 'd9d3e0', brush), brush),
      brushed(lid(nodes, y(h), y(h + 0.13), big ? -0.33 : -0.29, deep, brush), ...brush),
      brushed(snowy(pillow(w * 0.66, 0.2, l * 0.74, SNOW, 0.6, [0, 0, 1], 18).translate(0, y(h + 0.13), 0), 0.62), 0.5, 0.09, 2),
    ]
  // Thin posts between the panes, and thicker ones at the door.
  nodes.forEach((p, i) => {
    const next = nodes[(i + 1) % nodes.length],
      last = nodes[(i + nodes.length - 1) % nodes.length],
      edge = !!skip && inDoor(kind)(p, next) !== inDoor(kind)(last, p),
      round = abs(p.nx * p.nz) > 0.01
    if (skip && inDoor(kind)(p, next) && inDoor(kind)(last, p)) return
    if (!edge && (round ? abs(abs(p.nx) - abs(p.nz)) > 0.01 : big ? i % 2 : abs(p.x) < 0.1 || abs(p.z) < 0.3)) return
    const at = (v) => [p.x + p.nx * out(v), v, p.z + p.nz * out(v)],
      thick = edge ? 0.09 : big ? 0.065 : 0.05
    for (const [a, b] of [[sill, (sill + top) / 2], [(sill + top) / 2, top]]) parts.push(beam(at(y(a - 0.02)), at(y(b + 0.02)), thick, thick, DARK)) // prettier-ignore
  })
  if (big) {
    // Rails to hold on to, lamps under the roof, and lights at both ends.
    for (const s of [-1, 1]) {
      parts.push(beam([s * 0.55, y(2.05), -l / 2 + 0.6], [s * 0.55, y(2.05), l / 2 - 0.6], 0.045, 0.045, PALE), fine(tint(box(0.16, 0.05, l * 0.6, s * 0.95, y(h - 0.13), 0), LAMP, 1, [0, 0, 1])))
      for (const z of [-1.9, 1.9]) parts.push(tube(0.025, h - 0.2, s * 0.55, y(h / 2), z, PALE))
      for (const x of [-1.05, 1.05]) parts.push(fine(pillow(0.26, 0.15, 0.08, LAMP, 0.6).translate(x, y(0.6), s * (l / 2 + 0.005))), fine(pillow(0.34, 0.22, 0.05, DARK, 0.5).translate(x, y(0.6), s * (l / 2 - 0.01))))
      // A pale mountain on each end.
      const peak = (x, wide, tall) => sheet(1, 1, (u, v) => [x + (u - 0.5) * wide * (1 - v), y(0.42 + tall * v), s * (l / 2 + 0.035)], SHELL)
      parts.push(fine(peak(-0.12, 0.7, 0.4)), fine(peak(0.24, 0.5, 0.26)))
      // The frame that it hangs from.
      for (const x of [-0.34, 0.34]) parts.push(fine(pipe([[x, y(h + 0.1), s * 1.75], [x * 0.95, y(h + 1), s * 1.1], [x * 0.8, -0.55, s * 0.32]], 0.075, STEEL, { sides: 9, steps: 14 }), [0.4, 0.05, 2])) // prettier-ignore
      parts.push(beam([-0.6, y(h + 0.16), s * 1.75], [0.6, y(h + 0.16), s * 1.75], 0.2, 0.16, DARK), beam([-0.31, y(h + 1.02), s * 1.08], [0.31, y(h + 1.02), s * 1.08], 0.08, 0.08, STEEL))
    }
    parts.push(fine(tint(box(0.72, 0.26, 0.95, 0, -0.46, 0), DARK)), fine(tint(box(0.76, 0.07, 0.99, 0, -0.42, 0), ORANGE)))
  } else {
    // A rail at the height of the hips, and one bent arm.
    const rail = nodes.map((p) => [p.x * 0.88, y(1.02), p.z * 0.88]).filter((p) => p[0] * kind.gate < w * 0.4)
    parts.push(fine(pipe(rail, 0.02, PALE, { steps: rail.length * 2 })))
    parts.push(
      fine(pipe([[0, 0, 0], [0, -0.3, 0], [-0.13, -0.5, 0], [-0.13, y(h + 0.32), 0], [0, y(h + 0.1), 0]], 0.055, STEEL, { sides: 10, steps: 28 })), // prettier-ignore
      fine(tint(box(0.36, 0.1, 1.2, 0, y(h + 0.14), 0), STEEL, 0, [0, 0, 1])),
      fine(tint(box(0.16, 0.16, 0.56, 0, 0.02, 0), PALE, 0, [0, 0, 1])),
      fine(tint(box(0.2, 0.1, 0.26, 0, 0.13, 0), ORANGE, 0, [0, 0, 1])),
      ...[-0.2, 0.2].flatMap((z) => [tube(0.08, 0.09, 0.12, 0.05, z, RUBBER, [0, PI / 2]), tube(0.03, 0.12, 0.12, 0.05, z, PALE, [0, PI / 2])]),
      ...[-1, 1].map((s) => fine(tint(box(0.5, 0.05, 0.05, 0, y(h - 0.12), s * 0.5), LAMP, 1, [1, 0, 0]))),
    )
  }
  return Object.assign(model(parts, ...brush), { glass: panes(nodes, y(sill), y(top), (v) => out(v) - 0.02, skip), drop })
}
// The door, which slides along the outside. It is a piece of the same wall.
export function door(kind) {
  const { w, l, half, gate, colour, bands: [skirt, belt, sill, top] } = kind,
    { y, nodes, out } = shapeOf(kind),
    big = l > 4,
    is = inDoor(kind),
    skip = (a, b) => !is(a, b),
    brush = big ? [0.6, 0.075, 2] : [0.32, 0.042, 2],
    o = (v) => out(v) + 0.055,
    wall = (a, b, c, rows = 2) => band(nodes, y(a), y(b), o, c, { brush, skip, rows }),
    parts = [
      ...wall(0.02, skirt, DARK),
      ...wall(skirt, belt, blend(colour, 'ffffff', 0.12)),
      ...wall(belt, sill, SHELL, 1),
      ...wall(top, top + 0.09, SHELL, 1),
    ]
  for (const z of [-half + 0.03, -0.03, 0.03, half - 0.03]) {
    const at = (v) => [gate * (w / 2 + o(v)), v, z]
    for (const [a, b] of [[0.04, sill], [sill, (sill + top) / 2], [(sill + top) / 2, top + 0.06]]) parts.push(beam(at(y(a)), at(y(b)), 0.05, 0.05, DARK)) // prettier-ignore
  }
  return Object.assign(model(parts, ...brush), { glass: panes(nodes, y(sill), y(top), (v) => o(v) - 0.01, skip) })
}
// Puts a cabin or its door in the world, with its glass.
export function glazed(shape, near, order) {
  const o = place(shape, near, order)
  for (const g of shape.glass || []) o.add(glass(g))
  return o
}

/* ---------- the drag lift ---------- */
// Its bar. The rope is at the middle, and the bar itself is one metre down, so it is stretched to reach the skier.
export const pull = () =>
  model(
    [
      fine(tint(box(0.15, 0.13, 0.34, 0, 0.02, 0), PALE, 0, [0, 0, 1])),
      fine(pipe([[0, -0.03, 0], [0, -0.06, 0], [0, -0.13, 0], [0, -0.16, 0]], [0.05, 0.13, 0.13, 0.05], ORANGE, { sides: 12 })), // prettier-ignore
      beam([0, -0.15, 0], [0, -1, 0], 0.035, 0.035, DARK),
      fine(pipe([[-0.62, -1, 0], [-0.4, -1.004, 0], [0, -0.995, 0], [0.4, -1.004, 0], [0.62, -1, 0]], 0.042, ORANGE, { sides: 9 })), // prettier-ignore
    ],
    0.26,
    0.032,
    1.9,
  )
// The end of it: a slim pier that holds the wheel, with the drive on top.
export function post() {
  const nodes = outline(1.7, 2.6, 0.5, [-0.5, 0.5], [0], 5),
    parts = [
      fine(tint(new THREE.CylinderGeometry(0.24, 0.4, 5.2, 16).translate(0, 0.9, 0), 'cfcadb', 0, [0, 1, 0]), [0.7, 0.08, 2]),
      fine(tint(new THREE.CylinderGeometry(0.345, 0.36, 0.35, 16).translate(0, 1.5, 0), ORANGE, 0, [1, 0, 0])),
      fine(tint(new THREE.CylinderGeometry(0.8, 0.95, 1.4, 14).translate(0, -0.35, 0), '8f8aa6', 0, [1, 0, 0])),
      ...band(nodes, 3.42, 3.6, () => -0.06, SHELL, { rows: 1 }),
      ...band(nodes, 3.6, 4.05, () => 0, ORANGE),
      ...band(nodes, 4.05, 4.2, () => -0.03, SHELL, { rows: 1 }),
      fine(lid(nodes, 3.44, 3.42, -0.06, STEEL, EVEN)),
      snowy(lid(nodes, 4.18, 4.5, -0.02, SNOW, EVEN)),
      snowy(pillow(3.2, 0.8, 3.2, SNOW, 0.95).translate(0, 0.02, 0)),
    ]
  return model(parts, 0.5, 0.07, 1.9)
}
