// The small things of finds.js, as monuments.js draws them: each one a list of pieces, in metres, with its foot at 0 and its front towards
// negative z, and then how long, how wide and how thick the paint on it is. What is solid of them is in SMALL in landmarks.js.
import * as THREE from 'three'
import { pick } from './chalet.js'
import { tint } from './paint.js'
import { beam, blend, box, brushed, dice, dye, pillow, pipe, sheet, spin } from './shapes.js'
const { PI, cos, max, sin } = Math
const SNOW = 'fdf4e8',
  BLUE = 'b3b4ea',
  SHADE = '3b2247',
  IRON = '4a4668',
  OAK = '8a5230',
  GLOW = 'ffc65a'
const snowy = (g, much = 0.5) => dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, much - n)))
const flat = (x0, x1, y0, y1, c, em = 0) => tint(new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateY(PI).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), c, em, [0, 1, 0])
// Something round, from its outline as [how far out, how high] from the bottom to the top.
const lathe = (line, c, n = 16) =>
  sheet(
    n,
    line.length - 1,
    (u, v) => {
      const [r, y] = line[Math.round(v * (line.length - 1))],
        a = u * 2 * PI
      return [cos(a) * r, y, sin(a) * r, [-sin(a), 0, cos(a)]]
    },
    c,
  )
const CRAG = ['6f6a92', '5d587f', '837a9c', '4f4a70'] // the dark limestone of a north face
// A block of it with edges: an upright prism that gets narrower and is broken off aslant, and every side has a shade of its own.
function crag(w, h, d, roll) {
  const n = 6,
    turn = Array.from({ length: n }, (_, i) => ((i + 0.5 * (roll() - 0.5)) / n) * 2 * PI),
    rings = [
      [-0.55, 0.62],
      [0.05, 0.56],
      [0.42, 0.42],
    ].map(([y, r], k) =>
      turn.map((a) => [cos(a) * r * (0.88 + 0.24 * roll()) * w, (y + (k ? 0.16 * (roll() - 0.5) : 0) + (k === 2 ? 0.1 * cos(a) : 0)) * h, sin(a) * r * (0.88 + 0.24 * roll()) * d]),
    ),
    top = [0.08 * w * (roll() - 0.5), 0.6 * h, 0.08 * d * (roll() - 0.5)],
    out = [],
    colours = [],
    side = (...corners) => {
      const c = new THREE.Color().setHex(parseInt(pick(CRAG, roll), 16), THREE.LinearSRGBColorSpace)
      for (const p of corners) (out.push(...p), colours.push(c))
    }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    for (let k = 0; k < 2; k++) side(rings[k][i], rings[k + 1][i], rings[k][j], rings[k][j], rings[k + 1][i], rings[k + 1][j])
    side(rings[2][i], top, rings[2][j])
  }
  let g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((out.length / 3) * 2), 2))
  g.computeVertexNormals()
  g = tint(g, CRAG[0])
  const paint = g.getAttribute('col')
  colours.forEach((c, i) => paint.setXYZ(i, c.r, c.g, c.b))
  return g
}
// A lantern that burns, hanging from its ring at the top.
const lamp = (x, y, z, s = 1) => [
  brushed(
    lathe(
      [
        [0.01, -0.5],
        [0.17, -0.48],
        [0.17, -0.42],
        [0.12, -0.4],
      ],
      IRON,
      10,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.05,
    2,
  ),
  brushed(
    tint(
      lathe(
        [
          [0.12, -0.4],
          [0.14, -0.27],
          [0.12, -0.14],
        ],
        GLOW,
        10,
      ),
      GLOW,
      0.95,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.06,
    2.4,
  ),
  brushed(
    lathe(
      [
        [0.18, -0.14],
        [0.05, -0.02],
        [0.01, 0],
      ],
      IRON,
      10,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.05,
    2,
  ),
]

const rock = (w, h, d, roll) => brushed(pillow(w, h, d, pick(CRAG, roll), 0.6, [0, 1, 0]), 0.35, 0.11, 2)
// A low stone with snow round its foot that something stands on.
const plinth = (w, h, d) => brushed(pillow(w, h * 2, d, '8d86ad', 0.3), 0.4, 0.12, 1.9).translate(0, 0, 0)
const along = (g, m) => (g.attributes.along?.applyMatrix4(m), g.applyMatrix4(m))
// Lays something that stands on its foot down, so that its top points to the front, and `up` by that much; or on to its side.
const turned = (g, up = 0) => along(g, new THREE.Matrix4().makeRotationX(-PI / 2 + up))
const sideways = (g) => along(g, new THREE.Matrix4().makeRotationZ(PI / 2))
// What lies on the book's stone leans towards whoever reads in it.
const tilted = (g, c) => (c ? tint(g, c) : g).rotateX(-0.3).translate(0, 0.82, 0)
// The animals: how high the legs are, how long and how thick the body is, how the head is carried, and what is on it.
const BEASTS = {
  dog: {
    legs: 0.36,
    long: 0.72,
    thick: 0.27,
    head: [0.24, 0.24, 0.3],
    neck: 0.28,
    ears: 'hang',
    tail: 'up',
    colour: 'a8733c',
  },
}
function beast({ legs, long, thick, head: [w, h, d], neck, ears, tail, colour }) {
  const y = legs + thick / 2,
    f = -long / 2,
    top = [0, y + neck, f - 0.12],
    all = [pillow(thick * 0.9, thick, long, colour, 0.75, [0, 0, 1]).translate(0, y, 0), pipe([[0, y, f + 0.08], top], [thick * 0.38, w * 0.42], colour)]
  for (const s of [-1, 1])
    for (const z of [f + 0.1, -f - 0.1])
      all.push(
        pipe(
          [
            [s * thick * 0.3, y, z],
            [s * thick * 0.32, legs * 0.5, z + 0.02],
            [s * thick * 0.32, 0, z - 0.03],
          ],
          [thick * 0.24, thick * 0.14, thick * 0.15],
          colour,
        ),
      )
  all.push(
    pillow(w, h, d, colour, 0.9).translate(...top),
    pillow(w * 0.55, h * 0.5, d * 0.9, colour, 0.8).translate(0, top[1] - h * 0.12, top[2] - d * 0.55),
    brushed(pillow(0.07, 0.06, 0.05, SHADE, 1).translate(0, top[1] - h * 0.02, top[2] - d), 0.06, 0.03, 2),
  )
  for (const s of [-1, 1])
    all.push(
      ears === 'hang'
        ? pillow(0.06, h * 0.9, d * 0.45, blend(colour, SHADE, 0.4), 0.8).translate(s * w * 0.52, top[1] - h * 0.12, top[2] + 0.03)
        : beam([s * w * 0.3, top[1] + h * 0.3, top[2]], [s * w * 0.45, top[1] + h * 0.85, top[2] + 0.02], 0.07, 0.05, colour),
    )
  if (tail)
    all.push(
      pipe(
        [
          [0, y + thick * 0.2, -f - 0.05],
          [0, y + (tail === 'up' ? 0.22 : -0.05), -f + 0.16],
          [0, y + (tail === 'up' ? 0.4 : -0.25), -f + 0.14],
        ],
        [0.05, 0.04, 0.02],
        colour,
      ),
    )
  return all
}

export const KEEPSAKES = {
  // An old door of planks in a heap of rock, open by a hand. It is dark outside, and somebody has left a light on behind it.
  door() {
    const roll = dice(1936),
      all = []
    // As [wide, high, deep, x, y, z, turned, leaning]: a steep spur, as if a corner of the mountain itself came out of the snow here.
    for (const [w, h, d, x, y, z, a, lean] of [
      ...[
        [1.9, 5.2, 2, -1.75, -1.1, 0.5, 0.2, 0.1],
        [1.8, 5.8, 2.1, 1.75, -1, 0.6, -0.25, -0.08],
        [2.9, 1.9, 2.1, -0.3, 2.9, 0.6, 0.12, 0.07],
        [2, 2.6, 2, 0.75, 3.9, 0.9, 0.4, -0.12],
      ],
      ...[
        [1.6, 1.9, 1.7, -1.1, 3.6, 0.9, -0.3, 0.16],
        [3.6, 4.6, 1.6, 0.1, 1.2, 1.9, 0, 0],
        [1.4, 3.2, 1.6, -2.8, -1.7, 0.6, 0.5, 0.1],
        [1.5, 3, 1.5, 2.8, -1.4, 0.5, -0.5, -0.1],
      ],
      ...[
        [1.1, 2, 1, -2.1, -1.3, -0.75, 0.6, 0],
        [0.8, 1.6, 0.7, 2.05, -1.1, -0.85, 0.2, 0],
      ],
    ])
      all.push(brushed(spin(crag(w, h, d, roll).rotateZ(lean), a).translate(x, y + h * 0.32, z), 0.9, 0.15, 2))
    // The tunnel behind it is lit, and the light falls through the gap.
    all.push(brushed(flat(-0.62, 0.62, -0.3, 1.95, GLOW, 0.95).translate(0, 0, -0.42), 0.5, 0.2, 2.4))
    for (const s of [-1, 1]) all.push(brushed(beam([s * 0.7, -0.6, -0.5], [s * 0.7, 2.05, -0.5], 0.17, 0.2, blend(OAK, SHADE, 0.35)), 0.5, 0.07, 2))
    all.push(brushed(beam([-0.88, 2.1, -0.5], [0.88, 2.1, -0.5], 0.22, 0.24, blend(OAK, SHADE, 0.35)), 0.5, 0.07, 2))
    // The door itself, which hangs on the left.
    const leaf = []
    for (let i = 0; i < 5; i++) leaf.push(brushed(tint(box(0.235, 2.15, 0.07, 0.125 + i * 0.245, 0.88, 0), blend(OAK, i % 2 ? 'b27440' : '6d3f28', 0.35)), 0.6, 0.07, 2.2))
    for (const y of [0.35, 1.5]) leaf.push(brushed(tint(box(1.15, 0.13, 0.05, 0.62, y, -0.06), IRON), 0.3, 0.05, 2))
    leaf.push(
      pipe(
        [
          [1.08, 0.86, -0.06],
          [1.1, 0.9, -0.16],
          [1.08, 0.98, -0.18],
          [1.06, 1.02, -0.08],
        ],
        0.025,
        'e0a63a',
      ),
    )
    for (const g of leaf)
      all.push(
        Object.assign(spin(g, 0.95).translate(-0.6, 0, -0.55), {
          brush: g.brush,
        }),
      )
    // The lantern hangs on a hook beside it.
    all.push(
      pipe(
        [
          [0.98, 2, -0.35],
          [0.98, 2.08, -0.75],
          [0.98, 1.95, -0.85],
        ],
        0.03,
        IRON,
      ),
      ...lamp(0.98, 1.95, -0.85, 1.25),
    )
    // Snow lies on the ledges, and in a drift against its foot, where the light falls on it.
    for (const [w, h, d, x, y, z, a] of [
      [1.5, 0.34, 1.3, 0.75, 6.2, 0.95, -0.12],
      [1.5, 0.3, 1.2, -1.15, 5.25, 0.85, 0.12],
      [1.3, 0.3, 1.2, -2, 3.55, 0.35, 0.2],
      [1.3, 0.3, 1.2, 1.95, 4.25, 0.35, -0.1],
      [2.1, 0.26, 0.5, -0.2, 3.35, -0.5, 0],
      [1, 0.3, 1.1, -2.8, 1.1, 0.55, 0.1],
      [1, 0.3, 1, 2.8, 1.2, 0.45, -0.1],
      [0.8, 0.22, 0.7, -2.1, 0.42, -0.75, 0],
    ])
      all.push(snowy(pillow(w, h, d, SNOW, 0.7, [1, 0, 0], 8).rotateZ(a).translate(x, y, z)))
    all.push(snowy(pillow(1.7, 0.45, 1.1, SNOW, 0.8).translate(1.5, -0.05, -0.75)))
    all.push(brushed(tint(pillow(1.15, 0.12, 1.5, SNOW, 0.8), 'ffdf9e', 0.45).translate(0.35, -0.03, -1.15), 0.4, 0.12, 2))
    return [all, 0.4, 0.1, 1.7]
  },
  // A great old book that lies open on a stone.
  book() {
    const all = [plinth(1.5, 0.7, 1.1)]
    for (const s of [-1, 1]) {
      const page = (up, c) => sheet(8, 2, (u, v) => [s * u * 0.72, up + 0.11 * sin(u * PI * 0.85) - 0.04 * u, (v - 0.5) * 0.95, [1, 0, 0]], c)
      all.push(brushed(tilted(box(0.76, 0.05, 1.03, s * 0.38, 0, 0), '8c3a2c'), 0.4, 0.07, 2), brushed(tilted(page(0.07, 'fbecd0')), 0.3, 0.05, 2.2))
      for (let i = 0; i < 5; i++) all.push(tilted(beam([s * 0.12, 0.165, 0.32 - i * 0.15], [s * (i === 4 ? 0.35 : 0.6), 0.165, 0.32 - i * 0.15], 0.025, 0.012, '5c4a78')))
    }
    all.push(tilted(beam([0.02, 0.17, 0.45], [0.05, 0.1, -0.62], 0.07, 0.02, 'd8452e')))
    return [all, 0.3, 0.07, 2]
  },
  // A pair of old wooden skis with a pole, crossed in the snow.
  skis() {
    const all = []
    for (const s of [-1, 1]) {
      const line = [
        [-s * 0.42, -0.5, s * 0.05],
        [0, 0.9, s * 0.05],
        [s * 0.36, 2.05, s * 0.05],
        [s * 0.45, 2.28, s * 0.05 - 0.13],
      ]
      all.push(
        brushed(
          pipe(line, [0.02, 0.022, 0.022, 0.012], 'b5763c', {
            sides: 4,
            steps: 20,
            flat: 4,
          }),
          0.5,
          0.06,
          2,
        ),
      )
      all.push(brushed(beam([-s * 0.09, 0.72, s * 0.05 - 0.05], [s * 0.05, 1.12, s * 0.05 - 0.05], 0.13, 0.05, '4a2b22'), 0.2, 0.05, 2))
    }
    all.push(beam([0.7, -0.4, 0.2], [0.55, 1.7, 0.2], 0.04, 0.04, OAK), snowy(pillow(1.5, 0.35, 0.9, SNOW, 0.8)))
    return [all, 0.3, 0.06, 2]
  },
  // Somebody huge who has turned to stone, sitting in the snow with a milk jug at his feet.
  giant() {
    const roll = dice(7),
      stone = (w, h, d, x, y, z) => rock(w, h, d, roll).translate(x, y, z),
      all = [stone(1.25, 1.25, 1, 0, 0.85, 0.15), stone(0.72, 0.74, 0.7, 0, 1.75, 0), stone(1, 0.32, 0.7, 0, 1.42, 0.05)]
    for (const s of [-1, 1]) {
      all.push(stone(0.42, 0.95, 0.45, s * 0.66, 0.95, -0.05), stone(0.5, 0.42, 1, s * 0.36, 0.42, -0.45), stone(0.4, 0.7, 0.42, s * 0.38, 0.1, -0.85))
      all.push(brushed(tint(pillow(0.12, 0.07, 0.06, SHADE, 0.8), SHADE).translate(s * 0.15, 1.82, -0.34), 0.08, 0.04, 2))
    }
    // A heavy brow, a nose and a beard of ice.
    all.push(stone(0.6, 0.14, 0.2, 0, 1.93, -0.28), stone(0.16, 0.26, 0.2, 0, 1.74, -0.37), snowy(pillow(0.5, 0.5, 0.2, SNOW, 0.8).translate(0, 1.45, -0.32), 0.7))
    all.push(snowy(pillow(0.76, 0.22, 0.74, SNOW, 0.8).translate(0, 2.12, 0.03)), snowy(pillow(1.35, 0.16, 0.7, SNOW, 0.8).translate(0, 1.54, 0.2)))
    all.push(
      brushed(
        lathe(
          [
            [0.1, 0],
            [0.19, 0.1],
            [0.17, 0.28],
            [0.1, 0.36],
            [0.13, 0.44],
          ],
          'e9dfcf',
        ).translate(0.85, 0.05, -1),
        0.15,
        0.05,
        2,
      ),
    )
    return [all, 0.4, 0.12, 1.9]
  },
  // A small bronze cannon on two wheels, with its shots beside it.
  cannon() {
    const all = [],
      up = (g) => brushed(turned(g, 0.3).translate(0, 0.78, 0), 0.4, 0.07, 2)
    all.push(
      up(
        lathe(
          [
            [0.02, -0.75],
            [0.09, -0.72],
            [0.2, -0.6],
            [0.21, -0.1],
            [0.17, 0],
            [0.13, 0.95],
            [0.18, 1],
            [0.18, 1.08],
            [0.1, 1.08],
          ],
          'b8843a',
        ),
      ),
      up(
        lathe(
          [
            [0.1, 1.07],
            [0.095, 0.95],
            [0.01, 0.94],
          ],
          SHADE,
        ),
      ),
    )
    for (const s of [-1, 1]) {
      const rim = Array.from({ length: 17 }, (_, i) => [s * 0.45, 0.5 + 0.48 * sin((i / 8) * PI), 0.48 * cos((i / 8) * PI)])
      all.push(brushed(pipe(rim, 0.055, OAK, { steps: 32 }), 0.25, 0.05, 2))
      for (let i = 0; i < 4; i++)
        all.push(beam([s * 0.45, 0.5 - 0.45 * sin((i * PI) / 4), -0.45 * cos((i * PI) / 4)], [s * 0.45, 0.5 + 0.45 * sin((i * PI) / 4), 0.45 * cos((i * PI) / 4)], 0.05, 0.06, OAK))
      all.push(beam([s * 0.2, 0.62, -0.2], [s * 0.12, 0, 1.2], 0.1, 0.16, '6d3f28'))
    }
    all.push(beam([-0.55, 0.5, 0], [0.55, 0.5, 0], 0.09, 0.09, IRON))
    for (const [x, y, z] of [
      [0.75, 0.08, -0.3],
      [0.97, 0.08, -0.35],
      [0.85, 0.08, -0.12],
      [0.86, 0.25, -0.26],
    ])
      all.push(brushed(pillow(0.22, 0.22, 0.22, IRON, 1).translate(x, y, z), 0.12, 0.05, 2))
    return [all, 0.3, 0.06, 2]
  },
  // A climber's boot from a long time ago, with iron points under it.
  boot() {
    const all = [plinth(0.95, 0.5, 1.5)],
      y = 0.62,
      add = (g, long = 0.25) => all.push(brushed(g.translate(0, y, 0), long, 0.06, 2))
    add(pillow(0.4, 0.34, 1.02, '7a4a30', 0.6, [0, 0, 1]).translate(0, 0.2, -0.08))
    add(
      pipe(
        [
          [0, 0.2, 0.27],
          [0, 0.5, 0.26],
          [0, 0.88, 0.3],
        ],
        [0.21, 0.19, 0.22],
        '7a4a30',
        { sides: 10 },
      ),
    )
    add(tint(box(0.4, 0.08, 1.06, 0, 0.05, -0.08), SHADE))
    add(
      pipe(
        Array.from({ length: 13 }, (_, i) => [cos((i / 6) * PI) * 0.2, 0.88, 0.3 + sin((i / 6) * PI) * 0.2]),
        0.05,
        'cdbb9c',
      ),
    )
    for (let i = 0; i < 5; i++)
      add(beam([-0.13, 0.36 + i * 0.1, -0.16 + i * 0.045 + (i ? 0.1 : 0)], [0.13, 0.4 + i * 0.1, -0.16 + i * 0.045 + (i ? 0.1 : 0)], 0.03, 0.03, 'd8452e'), 0.12)
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(beam([s * 0.17, 0.03, -0.48 + i * 0.27], [s * 0.2, -0.13, -0.5 + i * 0.27], 0.045, 0.045, 'aab0cc'), 0.1)
    return [all, 0.25, 0.06, 2]
  },
  // A drum of steel cable in a frame, and a harness that hangs from the end of it.
  winch() {
    const all = []
    for (const s of [-1, 1]) {
      all.push(beam([s * 0.55, -0.3, -0.4], [s * 0.55, 0.95, 0], 0.1, 0.1, 'd8452e'), beam([s * 0.55, -0.3, 0.4], [s * 0.55, 0.95, 0], 0.1, 0.1, 'd8452e'))
      all.push(
        brushed(
          sideways(
            lathe(
              [
                [0.02, -0.03],
                [0.4, -0.03],
                [0.4, 0.03],
                [0.02, 0.03],
              ],
              IRON,
            ),
          ).translate(s * 0.42, 0.8, 0),
          0.2,
          0.06,
          2,
        ),
      )
    }
    const wound = Array.from({ length: 73 }, (_, i) => [-0.36 + i * 0.01, 0.8 + 0.27 * sin((i / 4) * PI), 0.27 * cos((i / 4) * PI)])
    all.push(pipe(wound, 0.05, 'b9bfd6', { sides: 4, steps: 144 }), beam([-0.7, 0.8, 0], [0.7, 0.8, 0], 0.07, 0.07, IRON))
    all.push(beam([0.72, 0.8, 0], [0.72, 1.12, 0.12], 0.06, 0.06, IRON), beam([0.7, 1.12, 0.12], [0.95, 1.12, 0.12], 0.07, 0.07, OAK))
    all.push(
      pipe(
        [
          [0, 0.55, -0.2],
          [0.05, 0.3, -0.6],
          [0.2, 0.09, -0.85],
          [0.05, 0.08, -1.05],
        ],
        0.025,
        'b9bfd6',
      ),
      pipe(
        [
          [0.05, 0.08, -1.05],
          [-0.25, 0.1, -1.2],
          [-0.1, 0.1, -1.5],
          [0.25, 0.1, -1.4],
          [0.05, 0.08, -1.05],
        ],
        0.045,
        'e0a63a',
      ),
    )
    all.push(snowy(pillow(1.8, 0.3, 1.3, SNOW, 0.8)))
    return [all, 0.25, 0.06, 2]
  },
  // An old film camera on three legs, with its two reels on top.
  camera() {
    const all = []
    for (const a of [0.5, 2.6, 4.7]) all.push(beam([cos(a) * 0.6, -0.3, sin(a) * 0.6], [cos(a) * 0.08, 1.2, sin(a) * 0.08], 0.07, 0.07, OAK))
    all.push(brushed(tint(box(0.32, 0.42, 0.62, 0, 1.42, 0), IRON), 0.25, 0.06, 2))
    all.push(
      brushed(
        turned(
          lathe(
            [
              [0.01, 0],
              [0.09, 0],
              [0.09, 0.14],
              [0.15, 0.26],
              [0.13, 0.25],
              [0.01, 0.2],
            ],
            '2f2a55',
          ),
        ).translate(0, 1.42, -0.3),
        0.12,
        0.05,
        2,
      ),
    )
    for (const z of [-0.19, 0.2])
      all.push(
        brushed(
          sideways(
            lathe(
              [
                [0.01, -0.07],
                [0.21, -0.07],
                [0.21, 0.07],
                [0.01, 0.07],
              ],
              '6f6a92',
            ),
          ).translate(0, 1.82, z),
          0.15,
          0.05,
          2,
        ),
        brushed(
          sideways(
            lathe(
              [
                [0.01, -0.085],
                [0.07, -0.085],
                [0.07, 0.085],
                [0.01, 0.085],
              ],
              'e0a63a',
            ),
          ).translate(0, 1.82, z),
          0.08,
          0.04,
          2,
        ),
      )
    all.push(
      beam([0.18, 1.35, 0.1], [0.3, 1.35, 0.1], 0.04, 0.04, 'aab0cc'),
      beam([0.3, 1.35, 0.1], [0.3, 1.22, 0.02], 0.04, 0.04, 'd8452e'),
      snowy(pillow(1.3, 0.25, 1.3, SNOW, 0.9)),
    )
    return [all, 0.25, 0.06, 2]
  },
  // An animal of bronze on a stone, see BEASTS.
  animal({ as }) {
    return [[plinth(0.8, 0.6, 1.5), ...beast(BEASTS[as] || BEASTS.dog).map((g) => brushed(g.translate(0, 0.72, 0), g.brush?.[0] || 0.2, 0.06, 2))], 0.25, 0.06, 2]
  },
}
