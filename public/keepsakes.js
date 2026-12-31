// The small things of finds.js, as monuments.js draws them: each one a list of pieces, in metres, with its foot at 0 and its front towards
// negative z, and then how long, how wide and how thick the paint on it is. What is solid of them is in SMALL in landmarks.js.
import * as THREE from 'three'
import { pick } from './chalet.js'
import { tint } from './paint.js'
import { beam, blend, box, brushed, dice, dye, pillow, pipe, sheet, spin } from './shapes.js'
const { PI, cos, hypot, max, min, sin } = Math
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
  stbernard: { legs: 0.42, long: 0.95, thick: 0.42, head: [0.34, 0.34, 0.36], neck: 0.26, ears: 'hang', tail: 'down', colour: 'b5703a', keg: true },
  fox: { legs: 0.28, long: 0.62, thick: 0.22, head: [0.22, 0.2, 0.26], neck: 0.18, ears: 'up', tail: 'brush', colour: 'd9682e' },
  wolf: { legs: 0.45, long: 0.85, thick: 0.3, head: [0.26, 0.25, 0.34], neck: 0.26, ears: 'up', tail: 'brush', colour: '7f7a92' },
  tiger: { legs: 0.38, long: 1, thick: 0.38, head: [0.34, 0.32, 0.3], neck: 0.18, ears: 'up', tail: 'up', colour: 'e0853a', stripes: true },
  horse: { legs: 0.62, long: 0.85, thick: 0.36, head: [0.2, 0.26, 0.44], neck: 0.46, ears: 'up', tail: 'down', colour: '8a5230' },
  reindeer: { legs: 0.55, long: 0.75, thick: 0.32, head: [0.2, 0.22, 0.36], neck: 0.4, ears: 'up', horns: 'antlers', colour: '9a7450' },
  chamois: { legs: 0.5, long: 0.65, thick: 0.29, head: [0.18, 0.2, 0.3], neck: 0.38, ears: 'up', horns: 'hooks', colour: '8d6a4c' },
  goat: { legs: 0.46, long: 0.68, thick: 0.32, head: [0.19, 0.22, 0.32], neck: 0.32, ears: 'hang', horns: 'back', colour: 'd8cdb8' },
  // Its legs are shorter on one side, because it always walks round the mountain the same way.
  dahu: { legs: 0.5, long: 0.65, thick: 0.29, head: [0.18, 0.2, 0.3], neck: 0.38, ears: 'up', horns: 'hooks', colour: 'a8733c', lean: 0.26 },
  llama: { legs: 0.5, long: 0.62, thick: 0.36, head: [0.18, 0.2, 0.32], neck: 0.66, ears: 'up', tail: 'up', colour: 'e6d6b8' },
  bison: { legs: 0.4, long: 1, thick: 0.52, head: [0.36, 0.4, 0.36], neck: 0.02, ears: 'hang', horns: 'short', tail: 'down', colour: '5f4334' },
  beaver: { legs: 0.14, long: 0.66, thick: 0.36, head: [0.28, 0.26, 0.3], neck: 0.12, ears: 'up', tail: 'flat', colour: '7a4a30' },
  marmot: { legs: 0.14, long: 0.5, thick: 0.32, head: [0.24, 0.22, 0.26], neck: 0.22, ears: 'up', tail: 'down', colour: 'a07850' },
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
// A monkey that sits with its hands on its knees, in its thick winter fur.
function monkey() {
  const fur = 'a8988c',
    skin = 'e08a7a',
    all = [
      brushed(pillow(0.62, 0.78, 0.55, fur, 0.9).translate(0, 0.36, 0.05), 0.22, 0.07, 2),
      brushed(pillow(0.52, 0.46, 0.44, fur, 0.95).translate(0, 0.86, -0.04), 0.18, 0.06, 2),
      brushed(pillow(0.3, 0.32, 0.12, skin, 0.9).translate(0, 0.84, -0.25), 0.1, 0.04, 2),
      brushed(pillow(0.17, 0.12, 0.1, 'c9705f', 0.9).translate(0, 0.76, -0.31), 0.08, 0.04, 2),
    ]
  for (const s of [-1, 1])
    all.push(
      brushed(pillow(0.05, 0.06, 0.04, SHADE, 1).translate(s * 0.07, 0.9, -0.32), 0.05, 0.03, 2),
      brushed(pillow(0.26, 0.42, 0.5, fur, 0.9).translate(s * 0.26, 0.2, -0.18), 0.16, 0.06, 2),
      pipe(
        [
          [s * 0.27, 0.62, 0],
          [s * 0.38, 0.42, -0.2],
          [s * 0.26, 0.36, -0.42],
        ],
        [0.11, 0.09, 0.05],
        fur,
      ),
      brushed(pillow(0.14, 0.08, 0.2, skin, 0.8).translate(s * 0.24, 0.05, -0.46), 0.08, 0.04, 2),
    )
  return all
}
function beast({ legs, long, thick, head: [w, h, d], neck, ears, tail, colour, horns, keg, stripes, lean = 0 }) {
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
  if (keg)
    all.push(
      brushed(
        sideways(
          lathe(
            [
              [0.01, -0.14],
              [0.09, -0.14],
              [0.11, 0],
              [0.09, 0.14],
              [0.01, 0.14],
            ],
            '6d3f28',
          ),
        ).translate(0, y + 0.02, f - 0.24),
        0.12,
        0.04,
        2,
      ),
    )
  if (stripes)
    for (let i = 0; i < 6; i++)
      all.push(
        brushed(
          pipe(
            Array.from({ length: 7 }, (_, k) => [cos((k / 6) * PI) * thick * 0.47, y + sin((k / 6) * PI) * thick * 0.52, f + 0.15 + i * 0.14]),
            0.025,
            SHADE,
          ),
          0.14,
          0.03,
          2,
        ),
      )
  for (const s of horns ? [-1, 1] : []) {
    const [x, u, z] = [s * w * 0.28, top[1] + h * 0.42, top[2] + 0.04],
      by = (list, r) =>
        all.push(
          brushed(
            pipe(
              list.map(([a, b, c]) => [x + s * a, u + b, z + c]),
              r,
              horns === 'antlers' ? 'e2cfa4' : SHADE,
            ),
            0.12,
            0.04,
            2,
          ),
        )
    if (horns === 'hooks')
      by(
        [
          [0, -0.05, 0],
          [0.03, 0.22, 0],
          [0.05, 0.28, 0.1],
        ],
        [0.035, 0.03, 0.015],
      )
    if (horns === 'short')
      by(
        [
          [0.05, -0.05, 0],
          [0.2, 0.04, 0],
          [0.22, 0.22, 0],
        ],
        [0.055, 0.045, 0.015],
      )
    if (horns === 'back')
      by(
        [
          [0, -0.05, 0],
          [0.05, 0.22, 0.1],
          [0.1, 0.24, 0.32],
          [0.12, 0.1, 0.42],
        ],
        [0.05, 0.045, 0.035, 0.015],
      )
    if (horns === 'antlers')
      (by(
        [
          [0, -0.05, 0],
          [0.18, 0.2, 0.1],
          [0.28, 0.5, 0.04],
          [0.22, 0.72, -0.08],
        ],
        [0.04, 0.035, 0.03, 0.015],
      ),
        by(
          [
            [0.16, 0.18, 0.09],
            [0.12, 0.36, -0.12],
          ],
          [0.028, 0.014],
        ),
        by(
          [
            [0.27, 0.44, 0.05],
            [0.38, 0.62, 0.16],
          ],
          [0.028, 0.014],
        ))
  }
  if (tail === 'brush')
    all.push(
      brushed(
        pipe(
          [
            [0, y + 0.02, -f - 0.05],
            [0, y - 0.02, -f + 0.22],
            [0, y - 0.12, -f + 0.45],
          ],
          [0.05, 0.12, 0.03],
          colour,
        ),
        0.16,
        0.05,
        2,
      ),
      ball(0.05, 0, y - 0.12, -f + 0.45, CREAM),
    )
  else if (tail === 'flat') all.push(brushed(pillow(0.26, 0.06, 0.46, SHADE, 0.8).translate(0, 0.08, -f + 0.22), 0.16, 0.05, 2))
  else if (tail)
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

// A plain block, a ball, an upright round thing, and a ring that stands (`flat` lies).
const slab = (w, h, d, x, y, z, c, em = 0) => brushed(tint(box(w, h, d, x, y, z), c, em), 0.26, 0.06, 2)
const ball = (r, x, y, z, c, em = 0) =>
  brushed(em ? tint(pillow(r * 2, r * 2, r * 2, c, 1), c, em).translate(x, y, z) : pillow(r * 2, r * 2, r * 2, c, 1).translate(x, y, z), min(0.3, r * 0.9), 0.05, 2)
const drum = (r, h, x, y, z, c, top = r) =>
  brushed(
    lathe(
      [
        [0.01, 0],
        [r, 0],
        [top, h],
        [0.01, h],
      ],
      c,
    ).translate(x, y, z),
    0.26,
    0.06,
    2,
  )
const ring = (r, t, x, y, z, c, flat = false) =>
  brushed(
    pipe(
      Array.from({ length: 25 }, (_, i) => [x + cos((i / 12) * PI) * r, y + (flat ? 0 : sin((i / 12) * PI) * r), z + (flat ? sin((i / 12) * PI) * r : 0)]),
      t,
      c,
      { steps: 36 },
    ),
    0.22,
    0.05,
    2,
  )
// A flat piece cut out along some points, as [x, y], and `thick` metres deep. `round` makes a smooth line of them.
function cut(points, thick, c, { round = false, em = 0 } = {}) {
  const v = points.map(([x, y]) => new THREE.Vector2(x, y)),
    line = round ? new THREE.SplineCurve([...v, v[0]]).getPoints(points.length * 5) : v
  return brushed(
    tint(new THREE.ExtrudeGeometry(new THREE.Shape(line), { depth: thick, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -thick / 2), c, em, [0, 1, 0]),
    0.24,
    0.06,
    2,
  )
}
const drift = (w, d, x = 0, z = 0) => snowy(pillow(w, 0.26, d, SNOW, 0.8).translate(x, -0.03, z))
// The outline of the same thing on both sides of the middle, from the points of its right side.
const twice = (half) => [...half, ...half.toReversed().map(([x, y]) => [-x, y])]
const flame = (x, y, z, s = 1) => [
  brushed(
    tint(
      lathe(
        [
          [0.01, 0],
          [0.13, 0.1],
          [0.12, 0.26],
          [0.05, 0.42],
          [0.01, 0.55],
        ],
        'ff8a3a',
        9,
      ),
      'ff8a3a',
      0.9,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.14,
    0.05,
    2,
  ),
  brushed(
    tint(
      lathe(
        [
          [0.01, 0.02],
          [0.08, 0.1],
          [0.06, 0.24],
          [0.01, 0.36],
        ],
        'ffe08a',
        8,
      ),
      'ffe08a',
      0.95,
    )
      .scale(s, s, s)
      .translate(x, y, z - 0.07 * s),
    0.1,
    0.05,
    2,
  ),
]
const GOLD = 'e0a63a',
  STEEL = 'aab0cc',
  RED = 'd8452e',
  CREAM = 'fbecd0',
  GREEN = '3f7a55',
  BRONZE = 'a8733c'
const FINE = [0.25, 0.06, 2]

const final = (g) => brushed(g, 0.14, 0.03, 2.5, true) // painted after what is behind it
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
    // It stands across the way of whoever comes, so its whole side can be seen.
    const all = as === 'monkey' ? monkey() : beast(BEASTS[as] || BEASTS.dog)
    return [[plinth(1.25, 0.6, 1.25), ...all.map((g) => brushed(spin(g, as === 'monkey' ? 0.3 : 0.95).translate(0, 0.72, 0), g.brush?.[0] || 0.2, 0.06, 2))], 0.25, 0.06, 2]
  },
  anvil() {
    return [
      [
        drum(0.42, 0.4, 0, 0, 0, OAK),
        ring(0.43, 0.03, 0, 0.3, 0, IRON, true),
        slab(0.42, 0.14, 0.34, 0, 0.47, 0, IRON),
        slab(0.24, 0.2, 0.22, 0, 0.62, 0, IRON),
        slab(0.72, 0.2, 0.32, 0.03, 0.8, 0, '5f5b82'),
        brushed(
          pipe(
            [
              [-0.3, 0.82, 0],
              [-0.5, 0.84, 0],
              [-0.72, 0.88, 0],
            ],
            [0.14, 0.1, 0.02],
            '5f5b82',
          ),
          0.2,
          0.06,
          2,
        ),
        beam([0.15, 0.96, 0.1], [0.55, 1.06, -0.25], 0.05, 0.05, OAK),
        slab(0.14, 0.14, 0.3, 0.12, 0.98, 0.1, STEEL),
        drift(1.5, 1.4),
      ],
      ...FINE,
    ]
  },
  apple() {
    const all = [plinth(1, 0.5, 1)]
    for (const s of [-1, 1]) all.push(brushed(pillow(0.62, 0.8, 0.75, RED, 0.95).translate(s * 0.16, 0.92, 0), 0.3, 0.07, 2))
    all.push(
      pipe(
        [
          [0, 1.2, 0],
          [0.02, 1.36, 0],
          [0.09, 1.48, 0],
        ],
        0.03,
        OAK,
      ),
      cut(
        [
          [0.05, 1.33],
          [0.2, 1.48],
          [0.42, 1.46],
          [0.25, 1.34],
        ],
        0.04,
        GREEN,
        { round: true },
      ),
    )
    return [all, ...FINE]
  },
  atom() {
    const all = [plinth(1, 0.6, 1), beam([0, 0.5, 0], [0, 1.6, 0], 0.08, 0.08, IRON)]
    for (const [x, y, z, c] of [
      [0, 1.7, 0, RED],
      [0.14, 1.8, 0.04, CREAM],
      [-0.13, 1.8, -0.04, CREAM],
      [0.02, 1.86, -0.12, RED],
      [0.02, 1.88, 0.12, CREAM],
      [0, 1.95, 0, RED],
    ])
      all.push(ball(0.12, x, y, z, c))
    for (let k = 0; k < 3; k++) {
      const a = (k * PI) / 3,
        at = (t) => [cos(t) * 0.72 * cos(a) - sin(t) * 0.24 * sin(a), 1.82 + cos(t) * 0.72 * sin(a) + sin(t) * 0.24 * cos(a), sin(t) * 0.15]
      all.push(
        brushed(
          pipe(
            Array.from({ length: 25 }, (_, i) => at((i / 12) * PI)),
            0.022,
            STEEL,
            { steps: 40 },
          ),
          0.2,
          0.04,
          2,
        ),
        ball(0.08, ...at(0.9 + k * 1.9), GOLD, 0.6),
      )
    }
    return [all, ...FINE]
  },
  barrel() {
    const all = [
      brushed(
        lathe(
          [
            [0.01, 0],
            [0.38, 0],
            [0.48, 0.3],
            [0.5, 0.55],
            [0.48, 0.8],
            [0.38, 1.1],
            [0.01, 1.08],
          ],
          '9c6238',
        ),
        0.4,
        0.09,
        2,
      ),
    ]
    for (const [y, r] of [
      [0.12, 0.43],
      [0.36, 0.5],
      [0.74, 0.5],
      [0.98, 0.43],
    ])
      all.push(ring(r, 0.035, 0, y, 0, IRON, true))
    all.push(
      beam([0, 0.3, -0.46], [0, 0.3, -0.66], 0.07, 0.07, GOLD),
      beam([0, 0.24, -0.62], [0, 0.42, -0.62], 0.05, 0.05, GOLD),
      snowy(pillow(0.85, 0.22, 0.85, SNOW, 0.8).translate(0, 1.12, 0)),
      drift(1.5, 1.4),
    )
    return [all, ...FINE]
  },
  bat() {
    const wing = twice([
      [0, 1.72],
      [0.1, 1.6],
      [0.5, 1.95],
      [0.85, 1.85],
      [0.72, 1.62],
      [0.66, 1.45],
      [0.48, 1.55],
      [0.36, 1.32],
      [0.2, 1.42],
      [0, 1.15],
    ])
    return [
      [
        plinth(0.8, 0.5, 0.8),
        beam([0, 0.4, 0.05], [0, 1.4, 0.05], 0.08, 0.08, OAK),
        cut(wing, 0.06, '3a3350'),
        brushed(pillow(0.26, 0.5, 0.2, '4d4468', 0.9).translate(0, 1.45, -0.05), 0.15, 0.05, 2),
        ball(0.13, 0, 1.76, -0.08, '4d4468'),
        cut(
          [
            [0.04, 1.84],
            [0.13, 1.84],
            [0.12, 2],
          ],
          0.04,
          '4d4468',
        ),
        cut(
          [
            [-0.04, 1.84],
            [-0.13, 1.84],
            [-0.12, 2],
          ],
          0.04,
          '4d4468',
        ),
        ball(0.03, 0.05, 1.78, -0.2, GOLD, 0.9),
        ball(0.03, -0.05, 1.78, -0.2, GOLD, 0.9),
      ],
      ...FINE,
    ]
  },
  // The head of an old man of the mountains, whose beard goes down into the snow.
  beard() {
    const all = [rock(1.05, 1.3, 0.95, dice(3)).translate(0, 1.7, 0.1)]
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.13
      all.push(
        brushed(
          pipe(
            [
              [x * 0.8, 1.6, -0.36],
              [x * 1.1, 1, -0.5],
              [x * 1.4 + 0.05 * sin(i * 2), 0.4, -0.45],
              [x * 1.6, -0.1, -0.55],
            ],
            [0.1, 0.12, 0.1, 0.03],
            i % 2 ? SNOW : 'cfd3ee',
          ),
          0.4,
          0.06,
          2,
        ),
      )
    }
    for (const s of [-1, 1])
      all.push(
        ball(0.07, s * 0.2, 1.92, -0.38, 'dfe9ff', 0.7),
        brushed(
          pipe(
            [
              [s * 0.06, 2.06, -0.42],
              [s * 0.24, 2.1, -0.42],
              [s * 0.42, 1.98, -0.34],
            ],
            0.07,
            SNOW,
          ),
          0.2,
          0.05,
          2,
        ),
        brushed(
          pipe(
            [
              [s * 0.04, 1.62, -0.52],
              [s * 0.25, 1.58, -0.5],
              [s * 0.45, 1.68, -0.35],
            ],
            [0.08, 0.07, 0.02],
            SNOW,
          ),
          0.2,
          0.05,
          2,
        ),
      )
    all.push(rock(0.2, 0.36, 0.24, dice(4)).translate(0, 1.8, -0.45), snowy(pillow(1.1, 0.4, 1, SNOW, 0.8).translate(0, 2.3, 0.1)), drift(1.9, 1.7))
    return [all, ...FINE]
  },
  bell() {
    const all = []
    for (const s of [-1, 1]) all.push(slab(0.16, 2.3, 0.16, s * 0.75, 0.95, 0, OAK), beam([s * 0.75, 1.6, 0], [s * 0.4, 2.02, 0], 0.1, 0.1, OAK))
    all.push(slab(1.8, 0.17, 0.2, 0, 2.1, 0, OAK), beam([0, 2.1, 0], [0, 1.8, 0], 0.1, 0.1, IRON))
    all.push(
      brushed(
        lathe(
          [
            [0.48, 0.92],
            [0.5, 1],
            [0.38, 1.12],
            [0.32, 1.4],
            [0.27, 1.68],
            [0.14, 1.82],
            [0.01, 1.84],
          ],
          'c08a3c',
        ),
        0.35,
        0.08,
        2,
      ),
      ball(0.1, 0, 0.88, 0, IRON),
      snowy(pillow(1.9, 0.18, 0.36, SNOW, 0.7).translate(0, 2.23, 0)),
      drift(2, 1),
    )
    return [all, ...FINE]
  },
  // The top of a church tower that looks out of the snow.
  belltower() {
    const all = [slab(1.25, 3, 1.25, 0, 0.8, 0, 'cfc4c8')]
    for (const [x, z] of [
      [0, -0.64],
      [0.64, 0],
      [-0.64, 0],
    ])
      all.push(slab(z ? 0.4 : 0.06, 0.7, z ? 0.06 : 0.4, x, 1.65, z, SHADE), slab(z ? 0.52 : 0.1, 0.1, z ? 0.1 : 0.52, x, 1.26, z, 'a79fb4'))
    all.push(
      brushed(
        lathe(
          [
            [0.95, 2.28],
            [0.5, 2.75],
            [0.01, 3.45],
          ],
          '8c4a3c',
          4,
        ).rotateY(PI / 4),
        0.3,
        0.1,
        2,
      ),
      beam([0, 3.35, 0], [0, 3.95, 0], 0.05, 0.05, GOLD),
      beam([-0.17, 3.75, 0], [0.17, 3.75, 0], 0.05, 0.05, GOLD),
    )
    all.push(
      brushed(
        lathe(
          [
            [0.17, 1.45],
            [0.11, 1.6],
            [0.08, 1.78],
            [0.01, 1.8],
          ],
          GOLD,
        ).translate(0, 0, -0.62),
        0.15,
        0.05,
        2,
      ),
      snowy(pillow(2.2, 0.5, 2.1, SNOW, 0.8)),
    )
    return [all, 0.35, 0.09, 2]
  },
  bike() {
    const all = [drift(0.9, 2.2)],
      tube = (a, b, c = RED) => all.push(brushed(pipe([a, a.map((v, i) => (v + b[i]) / 2), b], 0.035, c, { steps: 6 }), 0.2, 0.05, 2))
    for (const z of [-0.62, 0.62]) {
      all.push(
        brushed(
          pipe(
            Array.from({ length: 25 }, (_, i) => [0, 0.42 + 0.4 * sin((i / 12) * PI), z + 0.4 * cos((i / 12) * PI)]),
            0.04,
            SHADE,
            { steps: 36 },
          ),
          0.2,
          0.05,
          2,
        ),
      )
      for (let i = 0; i < 4; i++)
        all.push(beam([0, 0.42 - 0.38 * sin((i * PI) / 4), z - 0.38 * cos((i * PI) / 4)], [0, 0.42 + 0.38 * sin((i * PI) / 4), z + 0.38 * cos((i * PI) / 4)], 0.012, 0.012, STEEL))
    }
    ;(tube([0, 0.42, 0.62], [0, 0.4, 0.05]),
      tube([0, 0.4, 0.05], [0, 0.95, 0.2]),
      tube([0, 0.95, 0.2], [0, 0.42, 0.62]),
      tube([0, 0.9, 0.18], [0, 0.95, -0.42]),
      tube([0, 0.4, 0.05], [0, 0.85, -0.44]),
      tube([0, 0.42, -0.62], [0, 1.08, -0.4]))
    tube([-0.26, 1.1, -0.36], [0.26, 1.1, -0.36], IRON)
    all.push(brushed(pillow(0.16, 0.08, 0.3, SHADE, 0.7).translate(0, 1, 0.22), 0.15, 0.05, 2), beam([0.1, 0.4, 0.05], [0.4, -0.1, 0.15], 0.03, 0.03, STEEL))
    return [all, 0.2, 0.05, 2]
  },
  bird({ tone = '3a3350' }) {
    const wing = (s) =>
      cut(
        [
          [0, 0],
          [0.3, 0.42],
          [0.95, 0.62],
          [0.9, 0.36],
          [0.72, 0.26],
          [0.68, 0.05],
          [0.46, 0.04],
          [0.36, -0.14],
          [0, -0.22],
        ].map(([x, y]) => [s * x, 1.85 + y]),
        0.06,
        blend(tone, 'ffffff', 0.08),
      )
    return [
      [
        plinth(1, 0.7, 0.9),
        beam([0, 0.6, 0.1], [0, 1.45, 0.1], 0.09, 0.09, OAK),
        wing(1),
        wing(-1),
        brushed(pillow(0.34, 0.66, 0.36, tone, 0.9).translate(0, 1.75, -0.08), 0.22, 0.06, 2),
        cut(
          [
            [-0.14, 1.45],
            [0.14, 1.45],
            [0.2, 1.1],
            [0, 1.16],
            [-0.2, 1.1],
          ],
          0.05,
          tone,
        ),
        ball(0.15, 0, 2.18, -0.14, blend(tone, 'ffffff', 0.25)),
        brushed(
          pipe(
            [
              [0, 2.18, -0.26],
              [0, 2.17, -0.38],
              [0, 2.09, -0.43],
            ],
            [0.06, 0.05, 0.01],
            GOLD,
          ),
          0.1,
          0.04,
          2,
        ),
        ball(0.025, 0.08, 2.22, -0.25, GOLD, 0.8),
        ball(0.025, -0.08, 2.22, -0.25, GOLD, 0.8),
      ],
      ...FINE,
    ]
  },
  bolt() {
    return [
      [
        plinth(0.9, 0.5, 0.9),
        cut(
          [
            [0.1, 2.6],
            [-0.42, 1.45],
            [-0.05, 1.5],
            [-0.2, 0.42],
            [0.42, 1.72],
            [0.06, 1.68],
            [0.45, 2.6],
          ],
          0.16,
          'ffd257',
          { em: 0.75 },
        ),
      ],
      ...FINE,
    ]
  },
  bulb() {
    const all = [
      plinth(0.8, 0.5, 0.8),
      drum(0.17, 0.4, 0, 0.5, 0, STEEL),
      brushed(
        tint(
          lathe(
            [
              [0.15, 0.88],
              [0.2, 1.05],
              [0.42, 1.4],
              [0.44, 1.65],
              [0.33, 1.9],
              [0.15, 2.02],
              [0.01, 2.04],
            ],
            'ffe9a8',
          ),
          'ffe9a8',
          0.85,
        ),
        0.3,
        0.08,
        2,
      ),
    ]
    for (const y of [0.6, 0.72, 0.84]) all.push(ring(0.18, 0.025, 0, y, 0, IRON, true))
    return [all, ...FINE]
  },
  // A small hut of logs with a light in its window.
  cabin() {
    const all = []
    for (let i = 0; i < 6; i++) {
      const y = 0.1 + i * 0.22,
        c = i % 2 ? '9c6238' : '7d4a2e'
      for (const s of [-1, 1])
        all.push(
          brushed(beam([-1.15, y, s * 0.85], [1.15, y, s * 0.85], 0.2, 0.21, c), 0.5, 0.07, 2),
          brushed(beam([s * 0.98, y, -1], [s * 0.98, y, 1], 0.2, 0.21, c), 0.5, 0.07, 2),
        )
    }
    for (const z of [-0.87, 0.87])
      all.push(
        cut(
          [
            [-1.05, 1.28],
            [1.05, 1.28],
            [0, 2.1],
          ],
          0.14,
          '8a5230',
        ).translate(0, 0, z),
      )
    for (const s of [-1, 1])
      all.push(brushed(beam([0, 2.22, 0], [s * 1.35, 1.17, 0], 2.3, 0.1, '6d3f28'), 0.5, 0.1, 2), snowy(beam([0, 2.36, 0], [s * 1.37, 1.29, 0], 2.36, 0.2, SNOW)))
    all.push(
      slab(0.6, 1.1, 0.08, -0.35, 0.5, -0.98, '4a2b22'),
      slab(0.42, 0.4, 0.06, 0.45, 0.8, -0.98, GLOW, 0.95),
      slab(0.04, 0.44, 0.08, 0.45, 0.8, -0.99, OAK),
      slab(0.46, 0.04, 0.08, 0.45, 0.8, -0.99, OAK),
      slab(0.3, 0.7, 0.3, 0.6, 2.1, 0.4, '8d86ad'),
      snowy(pillow(0.36, 0.14, 0.36, SNOW, 0.6).translate(0.6, 2.48, 0.4)),
      drift(3, 2.7),
    )
    return [all, 0.35, 0.08, 2]
  },
  candle() {
    const all = [plinth(1, 0.5, 1)]
    for (const [x, z, h, r] of [
      [0, 0.05, 0.62, 0.14],
      [0.3, -0.1, 0.36, 0.12],
      [-0.28, -0.12, 0.24, 0.13],
    ])
      all.push(drum(r, h, x, 0.5, z, 'f3e3c4', r * 0.94), ...flame(x, 0.52 + h, z, 0.55))
    return [all, 0.2, 0.05, 2]
  },
  cart() {
    const all = [
      cut(
        [
          [-0.5, 0.42],
          [0.5, 0.42],
          [0.68, 1.12],
          [-0.68, 1.12],
        ],
        1.4,
        '6b5a52',
      ),
    ]
    for (let i = 0; i < 4; i++) all.push(slab(0.05, 0.05, 1.46, (i - 1.5) * 0.3, 1.13, 0, IRON))
    const roll = dice(11)
    for (let i = 0; i < 14; i++)
      all.push(brushed(pillow(0.4, 0.34, 0.42, i % 4 ? pick(CRAG, roll) : GOLD, 0.7).translate((roll() - 0.5) * 0.85, 1.12 + roll() * 0.18, (roll() - 0.5) * 1.05), 0.2, 0.07, 2))
    for (const s of [-1, 1]) {
      for (const z of [-0.42, 0.42])
        all.push(
          brushed(
            sideways(
              lathe(
                [
                  [0.01, -0.05],
                  [0.23, -0.05],
                  [0.23, 0.05],
                  [0.01, 0.05],
                ],
                IRON,
              ),
            ).translate(s * 0.5, 0.24, z),
            0.15,
            0.05,
            2,
          ),
        )
      all.push(slab(0.08, 0.09, 2.4, s * 0.5, 0, 0, STEEL))
    }
    for (let i = 0; i < 5; i++) all.push(slab(1.4, 0.08, 0.16, 0, -0.07, (i - 2) * 0.5, OAK))
    return [all, 0.28, 0.07, 2]
  },
  chain() {
    const all = [plinth(1.4, 0.4, 1.1)]
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.3,
        y = 0.6 + 0.42 * sin(((i + 0.5) / 6) * PI)
      all.push(
        brushed(
          ring(0.2, 0.055, 0, 0, 0, IRON)
            .rotateX(i % 2 ? PI / 2 : 0)
            .rotateZ(0.6 * cos(((i + 0.5) / 6) * PI))
            .translate(x, y, 0),
          0.2,
          0.05,
          2,
        ),
      )
    }
    all.push(ball(0.34, 0.85, 0.32, -0.35, IRON))
    return [all, 0.2, 0.05, 2]
  },
  // A seat of one of the first chairlifts.
  chairlift() {
    const all = [slab(0.9, 0.08, 0.5, 0, 0.72, 0, '9c6238')]
    for (let i = 0; i < 3; i++) all.push(slab(0.9, 0.1, 0.05, 0, 0.92 + i * 0.16, 0.25, i % 2 ? '7d4a2e' : '9c6238'))
    all.push(
      brushed(
        pipe(
          [
            [0.45, 0.72, -0.2],
            [0.5, 0.75, 0.25],
            [0.5, 1.5, 0.25],
            [0.5, 2.3, 0.05],
            [0.1, 2.5, 0],
          ],
          0.045,
          IRON,
        ),
        0.3,
        0.05,
        2,
      ),
      brushed(
        pipe(
          [
            [-0.45, 0.72, -0.2],
            [-0.47, 0.98, -0.18],
            [-0.47, 1, 0.25],
          ],
          0.035,
          IRON,
        ),
        0.2,
        0.05,
        2,
      ),
    )
    for (const s of [-1, 1]) all.push(slab(0.13, 2.8, 0.13, s * 0.85, 1.2, 0.05, OAK))
    all.push(
      slab(1.9, 0.14, 0.15, 0, 2.6, 0.05, OAK),
      snowy(pillow(0.86, 0.16, 0.46, SNOW, 0.6).translate(0, 0.82, 0)),
      snowy(pillow(1.95, 0.16, 0.3, SNOW, 0.6).translate(0, 2.7, 0.05)),
      drift(2, 1.1),
    )
    return [all, ...FINE]
  },
  chest() {
    const all = [slab(1.2, 0.55, 0.75, 0, 0.27, 0, '8a5230'), slab(1.06, 0.06, 0.6, 0, 0.55, 0, GOLD, 0.35)]
    all.push(
      brushed(
        sideways(
          lathe(
            [
              [0.01, -0.6],
              [0.38, -0.6],
              [0.38, 0.6],
              [0.01, 0.6],
            ],
            '7d4a2e',
            14,
          ),
        )
          .scale(1, 0.62, 1)
          .rotateX(0.95)
          .translate(0, 0.85, 0.46),
        0.35,
        0.07,
        2,
      ),
    )
    for (const s of [-1, 0, 1]) all.push(slab(0.09, 0.58, 0.8, s * 0.5, 0.27, 0, IRON))
    const roll = dice(5)
    for (let i = 0; i < 16; i++)
      all.push(ball(0.075, (roll() - 0.5) * 0.95, 0.6 + roll() * 0.1, (roll() - 0.5) * 0.5, i % 5 ? 'f2c14e' : pick([RED, '3f74e0', '3f9a77'], roll), 0.3))
    all.push(slab(0.18, 0.22, 0.05, 0, 0.42, -0.4, GOLD), drift(1.9, 1.5))
    return [all, 0.22, 0.06, 2]
  },
  // A crown on a cushion.
  circlet() {
    const all = [
      plinth(1, 0.8, 1),
      brushed(pillow(0.9, 0.24, 0.9, '8c2f4c', 0.7).translate(0, 0.9, 0), 0.3, 0.07, 2),
      brushed(
        lathe(
          [
            [0.32, 1.02],
            [0.34, 1.02],
            [0.37, 1.26],
            [0.34, 1.26],
            [0.32, 1.04],
          ],
          GOLD,
        ),
        0.16,
        0.05,
        2,
      ),
    ]
    for (let i = 0; i < 8; i++) {
      const [x, z] = [cos((i * PI) / 4) * 0.37, sin((i * PI) / 4) * 0.37]
      all.push(
        brushed(
          pipe(
            [
              [x * 0.97, 1.2, z * 0.97],
              [x * 1.04, 1.4, z * 1.04],
              [x * 1.1, 1.58, z * 1.1],
            ],
            [0.075, 0.05, 0.015],
            GOLD,
          ),
          0.12,
          0.05,
          2,
        ),
        ball(0.05, x * 1.12, 1.6, z * 1.12, i % 2 ? RED : '3f74e0', 0.3),
      )
    }
    return [all, 0.2, 0.05, 2]
  },
  compass() {
    const up = (g) => Object.assign(g.rotateX(-0.45).translate(0, 0.88, 0), { brush: g.brush })
    const needle = (s, c) =>
      up(
        cut(
          [
            [0, 0],
            [0.09, 0],
            [0, 0.42],
            [-0.09, 0],
          ],
          0.03,
          c,
        )
          .rotateX(-PI / 2)
          .rotateY(0.5 + (s < 0 ? PI : 0))
          .translate(0, 0.17, 0),
      )
    const all = [
      plinth(1.3, 0.7, 1.3),
      up(drum(0.6, 0.12, 0, 0, 0, GOLD)),
      up(drum(0.52, 0.03, 0, 0.12, 0, CREAM)),
      needle(1, RED),
      needle(-1, '3a3350'),
      up(ball(0.05, 0, 0.19, 0, GOLD)),
    ]
    for (let i = 0; i < 8; i++) all.push(up(slab(0.03, 0.02, i % 2 ? 0.06 : 0.13, 0, 0.16, 0.43, SHADE).rotateY((i * PI) / 4)))
    return [all, 0.2, 0.05, 2]
  },
  cradle() {
    const all = [
      cut(
        [
          [-0.32, 0.2],
          [0.32, 0.2],
          [0.45, 0.62],
          [-0.45, 0.62],
        ],
        1.1,
        '9c6238',
      ),
    ]
    for (const z of [-0.56, 0.56])
      all.push(
        cut(
          [
            [-0.38, 0.2],
            [0.38, 0.2],
            [0.5, 0.66],
            [0.3, z > 0 ? 1.05 : 0.78],
            [-0.3, z > 0 ? 1.05 : 0.78],
            [-0.5, 0.66],
          ],
          0.07,
          '7d4a2e',
        ).translate(0, 0, z),
        brushed(
          pipe(
            [
              [-0.6, 0.2, z],
              [0, 0.05, z],
              [0.6, 0.2, z],
            ],
            0.06,
            OAK,
          ),
          0.3,
          0.05,
          2,
        ),
      )
    all.push(
      brushed(pillow(0.78, 0.3, 1, 'e8dcf0', 0.7).translate(0, 0.64, 0), 0.25, 0.07, 2),
      brushed(pillow(0.8, 0.26, 0.6, '7f8fd0', 0.7).translate(0, 0.72, -0.18), 0.25, 0.07, 2),
      drift(1.4, 1.8),
    )
    return [all, ...FINE]
  },
  doll() {
    const all = [
      plinth(0.8, 0.5, 0.8),
      brushed(
        lathe(
          [
            [0.01, 0.5],
            [0.3, 0.5],
            [0.42, 0.75],
            [0.4, 1.1],
            [0.27, 1.35],
            [0.31, 1.55],
            [0.27, 1.8],
            [0.01, 1.92],
          ],
          RED,
        ),
        0.28,
        0.07,
        2,
      ),
    ]
    all.push(
      brushed(pillow(0.38, 0.38, 0.14, 'f6d8bd', 0.95).translate(0, 1.6, -0.24), 0.15, 0.05, 2),
      brushed(pillow(0.5, 0.55, 0.16, CREAM, 0.9).translate(0, 0.93, -0.33), 0.2, 0.05, 2),
    )
    for (const s of [-1, 1]) all.push(ball(0.03, s * 0.08, 1.64, -0.32, SHADE), ball(0.035, s * 0.12, 1.55, -0.3, 'ef8f86'))
    for (let i = 0; i < 5; i++) all.push(ball(0.065, cos(i * 1.26) * 0.11, 0.95 + sin(i * 1.26) * 0.11, -0.42, i % 2 ? '3f74e0' : 'e5487f'))
    all.push(ball(0.05, 0, 0.95, -0.43, GOLD))
    return [all, 0.2, 0.05, 2]
  },
  // A fence with wire on it, and flowers that somebody has laid there.
  fence() {
    const all = [drift(3.6, 0.9)]
    for (const x of [-1.5, 0, 1.5]) all.push(slab(0.13, 1.7, 0.13, x, 0.5, 0, '6b5a52'), snowy(pillow(0.2, 0.12, 0.2, SNOW, 0.7).translate(x, 1.38, 0)))
    for (const y of [0.45, 0.8, 1.15]) {
      all.push(
        brushed(
          pipe(
            [
              [-1.55, y, -0.08],
              [-0.75, y - 0.05, -0.08],
              [0, y, -0.08],
              [0.75, y - 0.04, -0.08],
              [1.55, y, -0.08],
            ],
            0.018,
            IRON,
          ),
          0.3,
          0.03,
          2,
        ),
      )
      for (let i = 0; i < 9; i++) all.push(beam([-1.35 + i * 0.34, y - 0.08, -0.12], [-1.28 + i * 0.34, y + 0.04, -0.04], 0.015, 0.015, IRON))
    }
    for (let i = 0; i < 5; i++)
      all.push(ball(0.09, 0.15 + (i % 3) * 0.14, 0.2 + (i > 2) * 0.1, -0.35, i % 2 ? RED : 'fff4dc'), beam([0.3, 0.2, -0.35], [0.55, 0.12, -0.55 + i * 0.05], 0.02, 0.02, GREEN))
    return [all, 0.2, 0.05, 2]
  },
  flag({ tone = RED }) {
    const cloth = sheet(12, 4, (u, v) => [0.05 + u * 1.3, 2.7 - v * 0.8 - 0.08 * u, 0.13 * sin(u * 6) * u, [1, 0, 0]], tone)
    return [
      [
        brushed(
          pipe(
            [
              [0, -0.6, 0],
              [0, 1.2, 0],
              [0, 2.8, 0],
            ],
            0.045,
            OAK,
          ),
          0.4,
          0.05,
          2,
        ),
        ball(0.07, 0, 2.84, 0, GOLD),
        brushed(cloth, 0.3, 0.07, 2),
        rock(0.6, 0.5, 0.6, dice(2)).translate(0.1, 0.1, 0.05),
        drift(1.3, 1.2),
      ],
      ...FINE,
    ]
  },
  // The shell of an ammonite in a slab of rock.
  fossil() {
    const turns = Array.from({ length: 50 }, (_, i) => {
      const a = i * 0.33,
        r = 0.06 + i * 0.0125
      return [cos(a) * r, 1.05 + sin(a) * r, -0.32 + i * 0.001]
    })
    const all = [
      rock(1.75, 1.95, 0.6, dice(8)).translate(0, 0.95, 0.1),
      brushed(
        pipe(
          turns,
          turns.map((_, i) => 0.03 + i * 0.0024),
          'd8b98c',
          { steps: 100 },
        ),
        0.14,
        0.05,
        2,
      ),
    ]
    for (let i = 14; i < 50; i += 2) {
      const [x, y] = turns[i],
        [u, v] = [x / hypot(x, y - 1.05), (y - 1.05) / hypot(x, y - 1.05)],
        t = 0.012 + i * 0.0016
      all.push(beam([x - u * t, y - v * t, -0.36 - t * 0.7], [x + u * t, y + v * t, -0.36 - t * 0.7], 0.02, 0.02, '9a7450'))
    }
    all.push(snowy(pillow(1.4, 0.2, 0.6, SNOW, 0.8).translate(0, 1.92, 0.12)), drift(2.2, 1.4))
    return [all, 0.2, 0.05, 2]
  },
  gem({ tone = 'eaf6ff' }) {
    const all = [plinth(1.2, 0.6, 1.2)]
    for (const [x, z, h, r, a, b] of [
      [0, 0, 1, 0.24, 0, 0.05],
      [0.32, 0.05, 0.7, 0.17, 0, -0.42],
      [-0.3, 0, 0.65, 0.17, 0, 0.45],
      [0.08, -0.28, 0.5, 0.14, -0.5, 0],
      [-0.1, 0.3, 0.6, 0.15, 0.4, 0.1],
    ]) {
      const g = lathe(
        [
          [0.01, 0],
          [r, 0.02],
          [r * 0.92, h * 0.72],
          [0.01, h],
        ],
        tone,
        6,
      ).toNonIndexed()
      g.computeVertexNormals()
      const o = tint(g, tone, 0.28)
      dye(o, (_, y, __, n) => blend(tone, n > 0.3 ? 'ffffff' : '3a3f8a', n > 0.3 ? 0.5 : max(0, 0.45 - y * 0.4)))
      all.push(brushed(o.rotateX(a).rotateZ(b).translate(x, 0.5, z), 0.24, 0.06, 2))
    }
    return [all, ...FINE]
  },
  // A hand of ice that reaches out of the snow.
  hand() {
    const c = 'cfdcf6',
      all = [
        brushed(
          pipe(
            [
              [0, -0.4, 0],
              [0, 0.6, 0],
              [0, 1.05, 0],
            ],
            [0.34, 0.26, 0.3],
            c,
          ),
          0.35,
          0.09,
          2,
        ),
        brushed(pillow(0.86, 0.85, 0.36, c, 0.75).translate(0, 1.3, 0), 0.3, 0.09, 2),
      ]
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.22,
        h = [0.62, 0.8, 0.76, 0.55][i]
      all.push(
        brushed(
          pipe(
            [
              [x, 1.6, 0],
              [x * 1.25, 1.6 + h * 0.55, -0.04],
              [x * 1.35, 1.6 + h, -0.18],
            ],
            [0.115, 0.105, 0.06],
            c,
          ),
          0.22,
          0.07,
          2,
        ),
      )
    }
    all.push(
      brushed(
        pipe(
          [
            [0.36, 1.15, 0],
            [0.64, 1.4, -0.06],
            [0.72, 1.72, -0.14],
          ],
          [0.14, 0.12, 0.06],
          c,
        ),
        0.22,
        0.07,
        2,
      ),
      snowy(pillow(1.7, 0.45, 1.3, SNOW, 0.8)),
    )
    return [all, 0.3, 0.08, 2]
  },
  heart() {
    return [
      [
        plinth(1.1, 0.5, 0.9),
        cut(
          [
            [0, 0.55],
            [0.36, 0.92],
            [0.6, 1.28],
            [0.52, 1.58],
            [0.24, 1.66],
            [0, 1.45],
            [-0.24, 1.66],
            [-0.52, 1.58],
            [-0.6, 1.28],
            [-0.36, 0.92],
          ],
          0.3,
          RED,
          { round: true, em: 0.2 },
        ),
        snowy(pillow(0.4, 0.12, 0.34, SNOW, 0.7).translate(-0.3, 1.68, 0)),
        snowy(pillow(0.4, 0.12, 0.34, SNOW, 0.7).translate(0.3, 1.68, 0)),
      ],
      ...FINE,
    ]
  },
  // A soldier's helmet on a wooden cross-piece, with snow on it.
  helmet() {
    return [
      [
        slab(0.12, 1.4, 0.12, 0, 0.3, 0, OAK),
        slab(0.7, 0.11, 0.1, 0, 0.72, -0.02, OAK),
        brushed(
          lathe(
            [
              [0.44, 0.96],
              [0.42, 1],
              [0.32, 1.06],
              [0.29, 1.2],
              [0.18, 1.33],
              [0.01, 1.37],
            ],
            '66705a',
          ).scale(1, 1, 1.12),
          0.22,
          0.06,
          2,
        ),
        brushed(
          pipe(
            [
              [-0.28, 1, -0.05],
              [-0.12, 0.72, -0.12],
              [0.1, 0.68, -0.12],
              [0.28, 1, -0.05],
            ],
            0.022,
            '5a3a2a',
          ),
          0.15,
          0.03,
          2,
        ),
        snowy(pillow(0.5, 0.14, 0.55, SNOW, 0.8).translate(0, 1.37, 0.03)),
        drift(1.3, 1.2),
      ],
      ...FINE,
    ]
  },
  // A long alphorn, whose mouth lies on the snow.
  horn() {
    return [
      [
        brushed(
          pipe(
            [
              [0, 1.35, 1.45],
              [0, 0.85, 0.5],
              [0, 0.35, -0.6],
              [0, 0.12, -1.1],
              [0, 0.22, -1.42],
              [0, 0.42, -1.56],
            ],
            [0.035, 0.05, 0.075, 0.11, 0.17, 0.27],
            'b5763c',
            { steps: 30, sides: 10 },
          ),
          0.4,
          0.07,
          2,
        ),
        brushed(
          lathe(
            [
              [0.01, 0],
              [0.24, 0.02],
            ],
            SHADE,
          )
            .rotateX(-0.6)
            .translate(0, 0.43, -1.57),
          0.15,
          0.05,
          2,
        ),
        ring(0.075, 0.025, 0, 0.62, 0.02, CREAM),
        beam([-0.35, -0.3, 0.9], [0.04, 1.05, 0.9], 0.07, 0.07, OAK),
        beam([0.35, -0.3, 0.9], [-0.04, 1.05, 0.9], 0.07, 0.07, OAK),
        drift(1.1, 1.2, 0, -1.2),
      ],
      ...FINE,
    ]
  },
  hourglass() {
    const all = [
      plinth(0.9, 0.4, 0.9),
      drum(0.42, 0.09, 0, 0.42, 0, OAK),
      drum(0.42, 0.09, 0, 1.85, 0, OAK),
      brushed(
        lathe(
          [
            [0.3, 0.52],
            [0.33, 0.7],
            [0.25, 0.98],
            [0.05, 1.17],
            [0.25, 1.38],
            [0.33, 1.65],
            [0.3, 1.85],
          ],
          'cfe0f0',
        ),
        0.25,
        0.06,
        1.3,
      ),
      brushed(
        lathe(
          [
            [0.345, 0.52],
            [0.345, 0.66],
            [0.2, 0.86],
            [0.01, 0.95],
          ],
          GOLD,
        ),
        0.2,
        0.06,
        2,
      ),
    ]
    for (let i = 0; i < 3; i++)
      all.push(beam([cos(i * 2.09 + 0.5) * 0.38, 0.45, sin(i * 2.09 + 0.5) * 0.38], [cos(i * 2.09 + 0.5) * 0.38, 1.9, sin(i * 2.09 + 0.5) * 0.38], 0.06, 0.06, OAK))
    return [all, ...FINE]
  },
  lamppost() {
    return [
      [
        brushed(
          pipe(
            [
              [0, -0.6, 0],
              [0, 1.3, 0],
              [0, 2.75, 0],
            ],
            [0.07, 0.05, 0.045],
            '2f4a44',
          ),
          0.35,
          0.05,
          2,
        ),
        drum(0.16, 0.5, 0, -0.1, 0, '2f4a44', 0.09),
        beam([-0.28, 2.45, 0], [0.28, 2.45, 0], 0.04, 0.04, '2f4a44'),
        brushed(
          tint(
            lathe(
              [
                [0.13, 2.75],
                [0.22, 3.15],
              ],
              GLOW,
              6,
            ),
            GLOW,
            0.95,
          ),
          0.2,
          0.07,
          2.2,
        ),
        brushed(
          lathe(
            [
              [0.28, 3.15],
              [0.1, 3.36],
              [0.01, 3.46],
            ],
            '2f4a44',
            6,
          ),
          0.18,
          0.06,
          2,
        ),
        snowy(pillow(0.42, 0.16, 0.42, SNOW, 0.8).translate(0, 3.38, 0)),
        drift(1.3, 1.3),
      ],
      ...FINE,
    ]
  },
  lantern() {
    return [
      [
        slab(0.12, 2.1, 0.12, 0.3, 0.55, 0.1, OAK),
        beam([0.32, 1.52, 0.1], [-0.18, 1.52, -0.1], 0.08, 0.08, OAK),
        beam([0.3, 1.2, 0.1], [0, 1.5, -0.03], 0.06, 0.06, OAK),
        ...lamp(-0.14, 1.5, -0.1, 1.5),
        snowy(pillow(0.24, 0.14, 0.24, SNOW, 0.7).translate(0.3, 1.63, 0.1)),
        drift(1.3, 1.2),
      ],
      ...FINE,
    ]
  },
  // A carved mask with horns, as people wear them in the nights of winter.
  mask() {
    const all = [
      slab(0.13, 1.5, 0.13, 0, 0.3, 0.12, OAK),
      brushed(pillow(0.72, 0.95, 0.44, '8c4a30', 0.8).translate(0, 1.3, 0), 0.3, 0.08, 2),
      brushed(pillow(0.16, 0.34, 0.3, '7a3c28', 0.8).translate(0, 1.28, -0.24), 0.15, 0.05, 2),
      brushed(pillow(0.46, 0.16, 0.1, SHADE, 0.8).translate(0, 0.98, -0.2), 0.15, 0.05, 2),
    ]
    for (const s of [-1, 1]) {
      all.push(
        brushed(
          pipe(
            [
              [s * 0.24, 1.62, 0],
              [s * 0.5, 1.85, 0.02],
              [s * 0.52, 2.15, -0.06],
              [s * 0.36, 2.32, -0.1],
            ],
            [0.11, 0.09, 0.06, 0.015],
            'e2cfa4',
          ),
          0.18,
          0.05,
          2,
        ),
        brushed(pillow(0.2, 0.13, 0.08, 'ffd257', 0.9).translate(s * 0.18, 1.44, -0.2), 0.1, 0.04, 2),
        ball(0.035, s * 0.18, 1.44, -0.26, SHADE),
        beam([s * 0.05, 1.5, -0.24], [s * 0.32, 1.6, -0.18], 0.07, 0.07, SHADE),
        cut(
          [
            [s * 0.1, 1.02],
            [s * 0.18, 1.02],
            [s * 0.14, 0.86],
          ],
          0.05,
          CREAM,
        ).translate(0, 0, -0.26),
      )
      for (let i = 0; i < 4; i++)
        all.push(
          brushed(
            pipe(
              [
                [s * (0.3 + i * 0.02), 1.5 - i * 0.18, 0.05],
                [s * 0.52, 1.35 - i * 0.2, 0.08],
                [s * 0.56, 1.05 - i * 0.2, 0.05],
              ],
              [0.07, 0.07, 0.02],
              '5a3a2a',
            ),
            0.2,
            0.05,
            2,
          ),
        )
    }
    return [[...all, drift(1.3, 1.1)], ...FINE]
  },
  mic() {
    const all = [
      drum(0.3, 0.1, 0, 0.05, 0, IRON),
      brushed(
        pipe(
          [
            [0, 0.1, 0],
            [0, 0.8, 0],
            [0, 1.4, 0],
          ],
          0.03,
          STEEL,
        ),
        0.3,
        0.04,
        2,
      ),
      brushed(pillow(0.36, 0.52, 0.32, STEEL, 0.75).translate(0, 1.62, 0), 0.2, 0.06, 2),
    ]
    for (let i = 0; i < 4; i++) all.push(slab(0.34, 0.035, 0.05, 0, 1.47 + i * 0.1, -0.16, IRON))
    return [[...all, slab(0.05, 0.5, 0.05, 0, 1.62, -0.17, GOLD), drift(1, 1)], 0.2, 0.05, 2]
  },
  // The mouth of a mine: three beams, darkness, and rails that come out of it.
  mine() {
    const roll = dice(21),
      all = []
    for (const [w, h, d, x, y, z] of [
      [1, 2.2, 1.3, -1.25, 0.2, 0.35],
      [1, 2.4, 1.3, 1.25, 0.2, 0.35],
      [2.6, 1.1, 1.3, 0, 1.7, 0.45],
      [2.2, 2.2, 0.8, 0, 0.7, 0.95],
    ])
      all.push(brushed(crag(w, h, d, roll).translate(x, y + h * 0.3, z), 0.6, 0.14, 2))
    for (const s of [-1, 1]) all.push(slab(0.2, 1.8, 0.2, s * 0.66, 0.75, -0.3, OAK), slab(0.06, 0.07, 1.6, s * 0.28, 0.06, -0.85, STEEL))
    for (let i = 0; i < 4; i++) all.push(slab(0.85, 0.07, 0.14, 0, 0, -0.35 - i * 0.38, '6d3f28'))
    all.push(
      slab(1.75, 0.22, 0.24, 0, 1.72, -0.3, OAK),
      slab(1.2, 1.7, 0.05, 0, 0.75, 0.02, '1f1838'),
      ...lamp(0.42, 1.58, -0.42, 1),
      snowy(pillow(2.7, 0.34, 1.3, SNOW, 0.8).translate(0, 2.55, 0.4)),
      snowy(pillow(1.7, 0.14, 0.3, SNOW, 0.7).translate(0, 1.88, -0.32)),
    )
    return [all, 0.35, 0.08, 2]
  },
  moth() {
    const c = 'c9b48f',
      wing = (s) => [
        cut(
          [
            [0, 1.05],
            [0.3, 1.42],
            [0.72, 1.5],
            [0.66, 1.18],
            [0.4, 0.98],
            [0, 0.95],
          ].map(([x, y]) => [s * x, y]),
          0.04,
          c,
          { round: true },
        ),
        cut(
          [
            [0, 0.98],
            [0.42, 0.98],
            [0.52, 0.72],
            [0.3, 0.6],
            [0, 0.8],
          ].map(([x, y]) => [s * x, y]),
          0.04,
          blend(c, OAK, 0.3),
          { round: true },
        ),
        ball(0.08, s * 0.48, 1.3, -0.05, 'e08a4a'),
        ball(0.035, s * 0.48, 1.3, -0.12, SHADE),
        brushed(
          pipe(
            [
              [s * 0.03, 1.32, -0.04],
              [s * 0.12, 1.5, -0.08],
              [s * 0.24, 1.58, -0.08],
            ],
            0.015,
            SHADE,
          ),
          0.1,
          0.03,
          2,
        ),
      ]
    return [
      [
        plinth(0.8, 0.5, 0.8),
        beam([0, 0.4, 0.06], [0, 1, 0.06], 0.07, 0.07, OAK),
        ...wing(1),
        ...wing(-1),
        brushed(pillow(0.15, 0.62, 0.16, '7d5a40', 0.9).translate(0, 1.04, -0.04), 0.12, 0.05, 2),
      ],
      0.2,
      0.05,
      2,
    ]
  },
  // A painting on the snow in a golden frame.
  painting() {
    const all = [slab(1.2, 0.9, 0.05, 0, 1.25, 0, '7fa6d8')]
    all.push(
      cut(
        [
          [-0.6, 0.8],
          [0.6, 0.8],
          [0.6, 1.05],
          [0.3, 1.2],
          [0.1, 1.42],
          [-0.12, 1.2],
          [-0.3, 1.33],
          [-0.6, 1.02],
        ],
        0.03,
        '55487a',
      ).translate(0, 0, -0.035),
      cut(
        [
          [0.1, 1.42],
          [0.19, 1.32],
          [0.1, 1.28],
          [0.02, 1.33],
        ],
        0.03,
        SNOW,
      ).translate(0, 0, -0.055),
      cut(
        [
          [-0.6, 0.8],
          [0.6, 0.8],
          [0.6, 0.92],
          [0, 1],
          [-0.6, 0.9],
        ],
        0.03,
        'f3dcc0',
      ).translate(0, 0, -0.06),
      ball(0.08, -0.36, 1.53, -0.02, 'ffd257', 0.6),
    )
    for (const s of [-1, 1])
      all.push(
        slab(0.12, 1.12, 0.12, s * 0.63, 1.25, 0, GOLD),
        slab(1.38, 0.12, 0.12, 0, 1.25 + s * 0.5, 0, GOLD),
        beam([s * 0.6, -0.3, -0.1], [s * 0.35, 1.7, 0.1], 0.07, 0.07, OAK),
      )
    all.push(beam([0, -0.3, 0.7], [0, 1.6, 0.1], 0.07, 0.07, OAK), snowy(pillow(1.35, 0.14, 0.22, SNOW, 0.7).translate(0, 1.84, 0)), drift(1.6, 1.1))
    for (const g of all.slice(1, 4)) brushed(g, 0.08, 0.03, 1)
    return [all, 0.18, 0.05, 2]
  },
  // A parachute that has come down on the snow, with what hung from it.
  parachute() {
    const dome = sheet(
      20,
      6,
      (u, v) => {
        const a = u * 2 * PI,
          r = sin(v * PI * 0.5) * 1.35
        return [0.15 + cos(a) * r, 0.95 * cos(v * PI * 0.5) + 0.12 + 0.07 * sin(a * 8) * v, 0.45 + sin(a) * r * 0.85, [cos(a), 0, sin(a)]]
      },
      'e9dcc4',
    )
    const all = [brushed(dome, 0.4, 0.1, 2), slab(0.55, 0.45, 0.45, -0.35, 0.2, -1, GREEN), slab(0.6, 0.06, 0.1, -0.35, 0.32, -1.2, CREAM)]
    for (let i = 0; i < 6; i++)
      all.push(
        brushed(
          pipe(
            [
              [-0.35, 0.45, -0.95],
              [-0.5 + i * 0.25, 0.28, -0.8],
              [-0.8 + i * 0.4, 0.2, -0.55 - 0.1 * sin(i)],
            ],
            0.014,
            OAK,
          ),
          0.2,
          0.03,
          2,
        ),
      )
    return [[...all, drift(2.6, 2.4, 0, 0.3)], ...FINE]
  },
  pinetree({ tone = '6b4a3a' }) {
    const roll = dice(31),
      all = [
        brushed(
          pipe(
            [
              [0, -0.5, 0],
              [0.12, 0.6, 0],
              [-0.05, 1.5, 0.05],
              [0.18, 2.5, 0],
            ],
            [0.26, 0.2, 0.13, 0.04],
            tone,
          ),
          0.45,
          0.08,
          2,
        ),
      ]
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        y = 0.95 + i * 0.17,
        r = 0.75 - i * 0.045,
        [x, z] = [cos(a) * r, sin(a) * r]
      all.push(
        brushed(
          pipe(
            [
              [0.05, y, 0],
              [x * 0.5, y + 0.14, z * 0.5],
              [x, y + 0.16 + 0.1 * roll(), z],
            ],
            [0.06, 0.045, 0.015],
            tone,
          ),
          0.25,
          0.05,
          2,
        ),
      )
      if (i % 3)
        all.push(
          brushed(pillow(0.62, 0.26, 0.6, GREEN, 0.8).translate(x * 0.9, y + 0.25, z * 0.9), 0.25, 0.08, 2),
          snowy(pillow(0.5, 0.14, 0.48, SNOW, 0.8).translate(x * 0.9, y + 0.37, z * 0.9)),
        )
    }
    return [
      [
        ...all,
        brushed(pillow(0.7, 0.34, 0.7, GREEN, 0.8).translate(0.18, 2.6, 0), 0.25, 0.08, 2),
        snowy(pillow(0.55, 0.16, 0.55, SNOW, 0.8).translate(0.18, 2.77, 0)),
        drift(1.6, 1.6),
      ],
      0.3,
      0.07,
      2,
    ]
  },
  // A pot over a fire.
  pot() {
    const all = []
    for (let i = 0; i < 3; i++) all.push(beam([cos(i * 2.09 + 0.5) * 0.7, -0.2, sin(i * 2.09 + 0.5) * 0.7], [0, 1.75, 0], 0.06, 0.06, OAK))
    all.push(
      beam([0, 1.7, 0], [0, 1.05, 0], 0.02, 0.02, IRON),
      brushed(
        lathe(
          [
            [0.01, 0.48],
            [0.26, 0.52],
            [0.37, 0.72],
            [0.33, 0.92],
            [0.36, 0.97],
          ],
          IRON,
        ),
        0.25,
        0.07,
        2,
      ),
      brushed(
        lathe(
          [
            [0.01, 0.9],
            [0.32, 0.9],
          ],
          'ffd98a',
        ),
        0.15,
        0.06,
        2,
      ),
      brushed(
        pipe(
          [
            [-0.33, 0.93, 0],
            [0, 1.2, 0],
            [0.33, 0.93, 0],
          ],
          0.02,
          IRON,
        ),
        0.2,
        0.03,
        2,
      ),
    )
    for (let i = 0; i < 4; i++) all.push(beam([cos(i * 1.6) * 0.42, 0.04, sin(i * 1.6) * 0.42], [cos(i * 1.6) * -0.1, 0.14, sin(i * 1.6) * -0.1], 0.1, 0.1, '5a3a2a'))
    return [[...all, ...flame(0, 0.08, -0.05, 0.75), ...flame(0.16, 0.06, 0.08, 0.55)], ...FINE]
  },
  // The propeller and the nose of an aircraft in the snow.
  propeller() {
    const all = [
        brushed(
          turned(
            lathe(
              [
                [0.5, -0.5],
                [0.52, 0],
                [0.42, 0.25],
                [0.01, 0.3],
              ],
              '7f8a7c',
            ),
            0.35,
          ).translate(0.1, 0.62, 0.25),
          0.4,
          0.1,
          2,
        ),
      ],
      tip = [0.1, 0.72, -0.06]
    for (let i = 0; i < 3; i++) {
      const a = 0.4 + i * 2.09,
        [u, v] = [cos(a), sin(a)]
      all.push(
        brushed(
          pipe(
            [tip, [tip[0] + u * 0.5, tip[1] + v * 0.5, -0.12], [tip[0] + u * 1.08, tip[1] + v * 1.02, i === 1 ? -0.45 : -0.1]],
            [0.06, 0.15, 0.06],
            i === 1 ? '8d6a4c' : 'b8bed6',
            { flat: 1, steps: 12 },
          ),
          0.3,
          0.06,
          2,
        ),
      )
    }
    return [
      [
        ...all,
        ball(0.17, ...tip, RED),
        rock(0.6, 0.4, 0.5, dice(6)).translate(-0.8, 0.1, 0.2),
        snowy(pillow(1.1, 0.3, 0.9, SNOW, 0.8).translate(0.1, 1.1, 0.4)),
        drift(2.4, 1.4, 0, 0.3),
      ],
      ...FINE,
    ]
  },
  radio() {
    const all = [
      slab(0.85, 0.34, 0.6, 0, 0.17, 0, OAK),
      slab(0.78, 0.52, 0.42, 0, 0.62, 0, '66705a'),
      slab(0.32, 0.32, 0.04, -0.17, 0.66, -0.22, '2f2a55'),
      slab(0.2, 0.12, 0.05, 0.2, 0.75, -0.22, 'ffe08a', 0.7),
      brushed(
        pipe(
          [
            [0.3, 0.85, 0.1],
            [0.33, 1.5, 0.12],
            [0.42, 2.1, 0.14],
          ],
          [0.02, 0.015, 0.008],
          STEEL,
        ),
        0.3,
        0.03,
        2,
      ),
    ]
    for (const x of [0.12, 0.28]) all.push(ball(0.05, x, 0.52, -0.24, CREAM))
    for (let i = 0; i < 4; i++) all.push(slab(0.3, 0.02, 0.05, -0.17, 0.55 + i * 0.075, -0.24, STEEL))
    all.push(
      brushed(
        pipe(
          [
            [-0.2, 0.9, 0],
            [-0.24, 1.1, 0],
            [0.02, 1.18, 0],
            [0.24, 1.06, 0],
            [0.2, 0.9, 0],
          ],
          0.03,
          SHADE,
        ),
        0.2,
        0.04,
        2,
      ),
      ball(0.09, -0.22, 0.92, 0, SHADE),
      ball(0.09, 0.22, 0.92, 0, SHADE),
      drift(1.6, 1.3),
    )
    return [all, 0.2, 0.05, 2]
  },
  // The five rings, cut out of steel.
  ring() {
    const all = [plinth(1.9, 0.6, 0.6)]
    for (const [i, c] of ['3f74e0', '2f2a45', RED, 'f2c14e', GREEN].entries())
      all.push(ring(0.27, 0.045, [-0.62, 0, 0.62, -0.31, 0.31][i], i < 3 ? 1.35 : 1.05, i < 3 ? 0 : -0.05, c))
    for (const x of [-0.31, 0.31]) all.push(beam([x, 0.4, 0], [x, 0.8, -0.03], 0.05, 0.05, IRON))
    return [all, 0.2, 0.05, 2]
  },
  roses() {
    const roll = dice(41),
      all = [brushed(pillow(1, 0.5, 0.8, GREEN, 0.8).translate(0, 0.3, 0), 0.25, 0.08, 2)]
    for (let i = 0; i < 11; i++) {
      const [x, z] = [(roll() - 0.5) * 0.95, (roll() - 0.5) * 0.7],
        y = 0.62 + roll() * 0.45
      all.push(
        beam([x * 0.6, 0.3, z * 0.6], [x, y, z], 0.03, 0.03, GREEN),
        ball(0.13, x, y, z, i % 3 ? 'd8456a' : 'f08aa6'),
        ball(0.07, x, y + 0.08, z - 0.05, i % 3 ? 'f08aa6' : 'fbd0dc'),
      )
    }
    return [[...all, drift(1.6, 1.4)], 0.16, 0.05, 2]
  },
  sack() {
    const all = [
      brushed(
        lathe(
          [
            [0.01, 0],
            [0.4, 0.04],
            [0.47, 0.3],
            [0.38, 0.62],
            [0.16, 0.8],
            [0.13, 0.85],
            [0.24, 1.02],
            [0.01, 0.95],
          ],
          'b08d5a',
        ),
        0.3,
        0.08,
        2,
      ),
      ring(0.15, 0.035, 0, 0.83, 0, RED, true),
    ]
    const roll = dice(51)
    for (let i = 0; i < 9; i++) all.push(ball(0.075, 0.4 + roll() * 0.45, 0.08 + (i > 6) * 0.1, -0.45 + roll() * 0.4, 'f2c14e', 0.25))
    return [[...all, drift(1.6, 1.3)], ...FINE]
  },
  // A telescope on three legs.
  scope() {
    const all = [],
      up = (g) => turned(g, 0.5).translate(0, 1.4, 0)
    for (const a of [0.5, 2.6, 4.7]) all.push(beam([cos(a) * 0.62, -0.3, sin(a) * 0.62], [cos(a) * 0.06, 1.3, sin(a) * 0.06], 0.07, 0.07, OAK))
    all.push(
      brushed(
        up(
          lathe(
            [
              [0.01, -0.75],
              [0.07, -0.74],
              [0.07, -0.45],
              [0.1, -0.44],
              [0.1, 0],
              [0.14, 0.02],
              [0.14, 0.7],
              [0.18, 0.72],
              [0.18, 0.82],
              [0.13, 0.8],
              [0.01, 0.76],
            ],
            GOLD,
          ),
        ),
        0.3,
        0.06,
        2,
      ),
      ball(0.12, 0, 1.33, 0, IRON),
      drift(1.5, 1.5),
    )
    return [all, ...FINE]
  },
  // A serpent whose back comes out of the snow three times.
  serpent() {
    const line = [
      [0.1, -0.5, 2.1],
      [0.05, 0.3, 1.8],
      [0, -0.5, 1.3],
      [0, -0.3, 1.05],
      [0, 0.65, 0.55],
      [0, -0.45, 0],
      [0, -0.3, -0.3],
      [0, 0.75, -0.75],
      [0, 1.25, -1.15],
      [0, 1.45, -1.5],
      [0, 1.32, -1.95],
    ]
    const all = [brushed(pipe(line, [0.03, 0.1, 0.16, 0.2, 0.25, 0.27, 0.27, 0.26, 0.2, 0.2, 0.09], '3f8a7a', { steps: 60, sides: 10 }), 0.25, 0.08, 2)]
    for (const [y, z] of [
      [1, 0.55],
      [1.08, -0.72],
      [1.5, -1.06],
      [1.72, -1.4],
    ])
      all.push(
        cut(
          [
            [-0.16, 0],
            [0.16, 0],
            [0.05, 0.28],
          ],
          0.05,
          'e08a4a',
        )
          .rotateY(PI / 2)
          .translate(0, y - 0.12, z),
      )
    for (const s of [-1, 1])
      all.push(
        ball(0.055, s * 0.13, 1.5, -1.66, 'ffd257', 0.85),
        brushed(
          pipe(
            [
              [s * 0.1, 1.6, -1.45],
              [s * 0.18, 1.8, -1.3],
              [s * 0.17, 1.95, -1.12],
            ],
            [0.05, 0.035, 0.01],
            CREAM,
          ),
          0.12,
          0.04,
          2,
        ),
      )
    for (const z of [1.8, 0.55, -0.6]) all.push(snowy(pillow(0.95, 0.22, 1.35, SNOW, 0.85).translate(0, -0.05, z)))
    return [all.map((g) => brushed(spin(g, 0.8), ...(g.brush || FINE))), ...FINE]
  },
  shoes({ tone = RED }) {
    const all = [plinth(1, 0.5, 1.1)]
    for (const s of [-1, 1])
      all.push(
        ...[
          pillow(0.24, 0.16, 0.66, tone, 0.75, [0, 0, 1]).translate(0, 0.62, 0),
          pillow(0.25, 0.26, 0.26, tone, 0.75).translate(0, 0.69, 0.2),
          tint(box(0.22, 0.05, 0.68, 0, 0.53, 0), SHADE),
          beam([-0.12, 0.74, -0.02], [0.12, 0.74, -0.02], 0.05, 0.03, GOLD),
        ].map((g) => brushed(spin(g, s * 0.12).translate(s * 0.22, 0, s * 0.05), 0.16, 0.05, 2)),
      )
    return [all, 0.18, 0.05, 2]
  },
  // A wooden sledge.
  sledge() {
    const all = []
    for (const s of [-1, 1])
      all.push(
        brushed(
          pipe(
            [
              [s * 0.32, 0.05, 0.85],
              [s * 0.32, 0.05, -0.5],
              [s * 0.32, 0.18, -0.85],
              [s * 0.32, 0.5, -0.95],
              [s * 0.3, 0.55, -0.75],
            ],
            0.05,
            'b5763c',
          ),
          0.4,
          0.06,
          2,
        ),
        ...[-0.4, 0.15, 0.65].map((z) => slab(0.06, 0.36, 0.07, s * 0.32, 0.22, z, OAK)),
      )
    for (let i = -2; i < 3; i++) all.push(slab(0.12, 0.05, 1.45, i * 0.155, 0.43, 0.08, i % 2 ? '9c6238' : 'c08a52'))
    return [
      [
        ...all,
        brushed(
          pipe(
            [
              [-0.3, 0.5, -0.92],
              [0, 0.2, -1.25],
              [0.3, 0.5, -0.92],
            ],
            0.022,
            RED,
          ),
          0.2,
          0.04,
          2,
        ),
        brushed(pillow(0.6, 0.16, 0.6, '8c2f4c', 0.7).translate(0, 0.54, 0.35), 0.25, 0.07, 2),
        drift(1.5, 2.2),
      ],
      ...FINE,
    ]
  },
  snowflake() {
    const all = [plinth(0.8, 0.5, 0.7), beam([0, 0.4, 0], [0, 0.9, 0], 0.06, 0.06, STEEL)]
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + PI / 6,
        at = (r, o = 0) => [cos(a) * r - sin(a) * o, 1.6 + sin(a) * r + cos(a) * o, 0]
      all.push(beam(at(0), at(0.78), 0.07, 0.06, 'e6f0ff', 0.45))
      for (const [r, l] of [
        [0.3, 0.17],
        [0.52, 0.2],
      ])
        for (const s of [-1, 1]) all.push(beam(at(r), at(r + l * 0.8, s * l), 0.05, 0.05, 'bcd4ff', 0.4))
    }
    return [all, 0.18, 0.05, 2]
  },
  snowman() {
    const all = [snowy(ball(0.62, 0, 0.45, 0, SNOW)), snowy(ball(0.45, 0, 1.22, 0, SNOW)), snowy(ball(0.32, 0, 1.8, 0, SNOW))]
    for (const s of [-1, 1])
      all.push(
        ball(0.045, s * 0.11, 1.88, -0.28, SHADE),
        brushed(
          pipe(
            [
              [s * 0.38, 1.3, 0],
              [s * 0.7, 1.5, -0.05],
              [s * 0.85, 1.72, -0.05],
            ],
            [0.035, 0.03, 0.015],
            OAK,
          ),
          0.2,
          0.04,
          2,
        ),
      )
    for (const y of [1.05, 1.22, 1.39]) all.push(ball(0.045, 0, y, -0.44, SHADE))
    return [
      [
        ...all,
        brushed(
          pipe(
            [
              [0, 1.8, -0.28],
              [0, 1.79, -0.42],
              [0, 1.77, -0.6],
            ],
            [0.06, 0.045, 0.01],
            'f08a3a',
          ),
          0.12,
          0.04,
          2,
        ),
        drum(0.36, 0.05, 0, 2.05, 0, '3a3350'),
        drum(0.23, 0.34, 0, 2.08, 0, '3a3350'),
        ring(0.24, 0.035, 0, 2.15, 0, RED, true),
        brushed(ring(0.33, 0.07, 0, 1.55, 0, RED, true), 0.2, 0.06, 2),
        drift(2, 1.8),
      ],
      ...FINE,
    ]
  },
  // Somebody of bronze who looks out over the valley.
  statue() {
    const c = BRONZE,
      all = [
        plinth(0.95, 0.7, 0.95),
        brushed(
          lathe(
            [
              [0.36, 0.7],
              [0.3, 1.1],
              [0.24, 1.55],
              [0.27, 1.8],
              [0.1, 1.95],
              [0.01, 1.96],
            ],
            c,
          ),
          0.35,
          0.08,
          2,
        ),
        ball(0.17, 0, 2.14, 0, c),
        brushed(
          pipe(
            [
              [-0.25, 1.78, 0],
              [-0.4, 1.5, -0.1],
              [-0.3, 1.25, -0.22],
            ],
            [0.09, 0.08, 0.06],
            c,
          ),
          0.2,
          0.06,
          2,
        ),
        brushed(
          pipe(
            [
              [0.24, 1.8, 0],
              [0.48, 1.9, -0.12],
              [0.36, 2.18, -0.24],
              [0.17, 2.24, -0.25],
            ],
            [0.09, 0.075, 0.065, 0.05],
            c,
          ),
          0.2,
          0.06,
          2,
        ),
      ]
    return [[...all, snowy(pillow(0.36, 0.14, 0.36, SNOW, 0.8).translate(0, 2.31, 0)), snowy(pillow(0.55, 0.12, 0.34, SNOW, 0.8).translate(0, 1.92, 0.08))], ...FINE]
  },
  // A hot spring: a pool in a ring of stones, with steam over it.
  steam({ tone }) {
    const roll = dice(61),
      water = tone ? 'd8875a' : '58b8c4',
      all = [brushed(tint(pillow(1.7, 0.1, 1.7, water, 0.9), water, 0.2).translate(0, 0.16, 0), 0.35, 0.09, 2)]
    for (let i = 0; i < 12; i++)
      all.push(
        brushed(
          pillow(0.42 + 0.15 * roll(), 0.36 + 0.2 * roll(), 0.42, tone ? blend(tone, SHADE, 0.35 * roll()) : pick(CRAG, roll), 0.6).translate(
            cos((i * PI) / 6) * 0.95,
            0.14,
            sin((i * PI) / 6) * 0.95,
          ),
          0.25,
          0.08,
          2,
        ),
      )
    // Red stones lie round a cold spring, which bubbles and does not steam.
    if (tone) for (let i = 0; i < 9; i++) all.push(ball(0.05 + 0.05 * roll(), (roll() - 0.5) * 0.9, 0.22 + 0.12 * roll(), (roll() - 0.5) * 0.9, 'ffe9d8', 0.3))
    else
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.34
        all.push(
          brushed(
            pipe(
              [
                [x, 0.25, 0.1 * sin(i)],
                [x + 0.16, 0.75, 0.05],
                [x - 0.12, 1.25, 0],
                [x + 0.1, 1.8 + 0.2 * (i % 2), 0],
              ],
              [0.05, 0.09, 0.08, 0.01],
              'eef2ff',
              { steps: 20 },
            ),
            0.3,
            0.07,
            1.2,
          ),
        )
      }
    return [all, ...FINE]
  },
  // A stone with letters cut into it.
  stone() {
    const all = [
      cut(
        [
          [-0.48, -0.4],
          [0.5, -0.4],
          [0.46, 1.05],
          [0.28, 1.34],
          [-0.22, 1.38],
          [-0.45, 1.1],
        ],
        0.32,
        '8d86ad',
      ),
    ]
    for (let i = 0; i < 4; i++) all.push(slab([0.4, 0.58, 0.5, 0.3][i], 0.05, 0.03, 0, 1.05 - i * 0.18, -0.17, '4f4a70'))
    return [[...all, snowy(pillow(0.85, 0.16, 0.42, SNOW, 0.7).translate(0, 1.4, 0)), drift(1.5, 1)], ...FINE]
  },
  // Stones that somebody has put on top of each other.
  stones() {
    const roll = dice(71),
      all = []
    let y = 0.1
    for (let i = 0; i < 7; i++) {
      const w = 1.25 - i * 0.15,
        h = 0.34 - i * 0.02
      all.push(rock(w, h * 1.2, w * 0.85, roll).translate((roll() - 0.5) * 0.12, y, (roll() - 0.5) * 0.1))
      y += h * 0.92
    }
    return [[...all, snowy(pillow(0.42, 0.14, 0.38, SNOW, 0.8).translate(0, y - 0.1, 0)), drift(1.8, 1.6)], 0.25, 0.08, 2]
  },
  sunglasses() {
    const all = [plinth(1.6, 0.6, 0.6)]
    for (const s of [-1, 1])
      all.push(
        cut(
          [
            [0.08, 1.1],
            [0.72, 1.15],
            [0.68, 0.8],
            [0.45, 0.64],
            [0.18, 0.72],
          ].map(([x, y]) => [s * x, y]),
          0.06,
          '2f2a55',
          { round: true },
        ),
        cut(
          [
            [0.2, 1.02],
            [0.36, 1.04],
            [0.28, 0.82],
          ].map(([x, y]) => [s * x, y]),
          0.03,
          'e5487f',
        ).translate(0, 0, -0.04),
        beam([s * 0.74, 1.08, 0], [s * 0.7, 1, 0.6], 0.05, 0.05, RED),
      )
    return [[...all, slab(0.3, 0.07, 0.07, 0, 1.05, 0, RED), slab(1.52, 0.06, 0.08, 0, 1.15, 0, RED)], 0.2, 0.05, 2]
  },
  // A sword in a stone.
  sword() {
    return [
      [
        rock(0.95, 1, 0.8, dice(81)).translate(0, 0.25, 0),
        cut(
          [
            [-0.06, 0.5],
            [0.06, 0.5],
            [0.07, 1.3],
            [-0.07, 1.3],
          ],
          0.04,
          'd4d9ee',
          { em: 0.15 },
        ),
        slab(0.46, 0.08, 0.09, 0, 1.32, 0, GOLD),
        slab(0.07, 0.26, 0.07, 0, 1.48, 0, '8c2f4c'),
        ball(0.065, 0, 1.65, 0, GOLD),
        snowy(pillow(0.7, 0.2, 0.6, SNOW, 0.8).translate(-0.05, 0.72, 0.1)),
        drift(1.5, 1.4),
      ],
      ...FINE,
    ]
  },
  tent() {
    const c = 'e08a3a',
      all = []
    for (const s of [-1, 1])
      all.push(brushed(beam([0, 1.45, 0], [s * 0.98, -0.02, 0], 2.2, 0.05, s > 0 ? c : 'f2a24e'), 0.4, 0.1, 2), beam([s * 0.6, 0.6, -1.1], [s * 1.2, 0, -1.4], 0.015, 0.015, CREAM))
    all.push(
      cut(
        [
          [-0.95, 0],
          [0.95, 0],
          [0, 1.42],
        ],
        0.04,
        'c8702e',
      ).translate(0, 0, 1.05),
      cut(
        [
          [-0.95, 0],
          [-0.25, 0],
          [0, 1.42],
        ],
        0.04,
        'c8702e',
      ).translate(0, 0, -1.05),
      cut(
        [
          [0.95, 0],
          [0.4, 0],
          [0, 1.42],
        ],
        0.04,
        'c8702e',
      ).translate(0, 0, -1.05),
      cut(
        [
          [-0.9, 0],
          [0.9, 0],
          [0, 1.35],
        ],
        0.03,
        GLOW,
        { em: 0.75 },
      ).translate(0, 0, -0.7),
      beam([0, -0.1, -1.08], [0, 1.6, -1.08], 0.05, 0.05, OAK),
      snowy(pillow(0.5, 0.16, 2.2, SNOW, 0.8).translate(0, 1.46, 0)),
      drift(2.6, 2.7),
    )
    return [all, ...FINE]
  },
  thermometer() {
    const all = [
      slab(0.62, 2.7, 0.12, 0, 1.2, 0, CREAM),
      slab(0.12, 1.7, 0.05, 0, 1.5, -0.08, 'cfd6ea'),
      slab(0.07, 0.35, 0.07, 0, 0.75, -0.1, '3f74e0', 0.3),
      ball(0.13, 0, 0.55, -0.08, '3f74e0', 0.3),
    ]
    for (let i = 0; i < 9; i++) all.push(slab(i % 2 ? 0.08 : 0.14, 0.025, 0.03, 0.16, 0.75 + i * 0.19, -0.07, SHADE))
    return [[...all, snowy(pillow(0.7, 0.18, 0.3, SNOW, 0.7).translate(0, 2.58, 0)), drift(1.3, 1)], 0.2, 0.05, 2]
  },
  // An outhouse with a heart in its door.
  toilet() {
    const all = [
      slab(1.1, 2.1, 1.1, 0, 0.9, 0, '9c6238'),
      slab(0.72, 1.6, 0.06, 0, 0.85, -0.57, '7d4a2e'),
      cut(
        [
          [0, 1.18],
          [0.13, 1.32],
          [0.1, 1.42],
          [0, 1.36],
          [-0.1, 1.42],
          [-0.13, 1.32],
        ],
        0.03,
        GLOW,
        { em: 0.8 },
      ).translate(0, 0, -0.62),
      ball(0.04, 0.27, 0.85, -0.62, GOLD),
    ]
    for (let i = 0; i < 5; i++) all.push(slab(0.03, 2, 0.03, -0.5 + i * 0.25, 0.95, -0.555, '6d3f28'))
    return [
      [...all, brushed(beam([0, 1.98, -0.78], [0, 2.3, 0.78], 1.4, 0.08, '6d3f28'), 0.35, 0.08, 2), snowy(beam([0, 2.12, -0.8], [0, 2.44, 0.8], 1.45, 0.2, SNOW)), drift(1.9, 1.8)],
      ...FINE,
    ]
  },
  torch() {
    return [
      [
        brushed(
          pipe(
            [
              [0, -0.4, 0],
              [0, 0.7, 0],
              [0, 1.45, 0],
            ],
            [0.05, 0.05, 0.08],
            OAK,
          ),
          0.35,
          0.05,
          2,
        ),
        brushed(
          lathe(
            [
              [0.07, 1.35],
              [0.17, 1.5],
              [0.2, 1.68],
              [0.12, 1.66],
              [0.01, 1.62],
            ],
            GOLD,
          ),
          0.18,
          0.05,
          2,
        ),
        ...flame(0, 1.6, 0, 1.25),
        ring(0.09, 0.025, 0, 1.3, 0, GOLD, true),
        rock(0.55, 0.4, 0.5, dice(91)).translate(0.1, 0.08, 0.1),
        drift(1.2, 1.2),
      ],
      ...FINE,
    ]
  },
  // Something that has landed here, or fallen.
  ufo() {
    const tip = (g) => Object.assign(g.rotateZ(0.2).rotateX(-0.12).translate(0, 0.85, 0), { brush: g.brush })
    const all = [
      tip(
        brushed(
          lathe(
            [
              [0.01, -0.32],
              [0.9, -0.25],
              [1.95, 0.05],
              [1.95, 0.12],
              [1, 0.36],
              [0.7, 0.42],
            ],
            'b8bed6',
            28,
          ),
          0.45,
          0.1,
          2,
        ),
      ),
      tip(
        brushed(
          tint(
            lathe(
              [
                [0.72, 0.4],
                [0.66, 0.75],
                [0.4, 1.02],
                [0.01, 1.12],
              ],
              '8fe0d0',
              18,
            ),
            '8fe0d0',
            0.5,
          ),
          0.3,
          0.08,
          2,
        ),
      ),
    ]
    for (let i = 0; i < 10; i++) all.push(tip(ball(0.11, cos(i * 0.628) * 1.55, 0.24, sin(i * 0.628) * 1.55, i % 2 ? 'ffd257' : 'ff7a4a', 0.95)))
    return [[...all, drift(3.6, 3.2, -0.6, 0)], ...FINE]
  },
  // A wave of ice that is about to break.
  wave() {
    const side = [
        [-1.3, -0.1],
        [-0.9, 0.35],
        [-0.45, 1],
        [0.05, 1.5],
        [0.6, 1.62],
        [1.02, 1.36],
        [1.1, 0.98],
        [0.9, 1.16],
        [0.62, 1.2],
        [0.4, 0.95],
        [0.42, 0.55],
        [0.75, 0.22],
        [1.2, 0.05],
        [1.25, -0.1],
      ],
      all = [
        cut(side, 0.8, '4f9fd0', { round: true }),
        cut(
          side.map(([x, y]) => [x * 0.86 - 0.08, y * 0.84]),
          0.9,
          '3f7fc0',
          { round: true },
        ),
      ]
    for (const [x, y, r] of [
      [0.1, 1.55, 0.17],
      [0.4, 1.66, 0.2],
      [0.7, 1.6, 0.2],
      [0.95, 1.42, 0.19],
      [1.08, 1.18, 0.16],
      [1.08, 0.94, 0.11],
      [0.98, 0.7, 0.07],
    ])
      for (const z of [-0.28, 0, 0.28]) all.push(snowy(ball(r * (1 + 0.15 * sin(z * 20 + x * 9)), x, y, z, SNOW)))
    return [[...all, drift(3, 1.7)], ...FINE]
  },
  // A board with a roof, on which somebody has painted the village that it stands in. No two of them are the same.
  mural({ id = '' }) {
    const roll = dice([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)),
      [sky, far, hill] = pick(
        [
          ['7fa6d8', '8f8fc4', 'fbecd0'],
          ['f2b27a', '8a5a86', 'f3dcc0'],
          ['4a4f9a', '6d6bb0', 'cfd6f2'],
          ['f0c98e', '6f86b8', 'fbecd0'],
        ],
        roll,
      ),
      fine = (g, z) => brushed(g.translate(0, 0, z), 0.09, 0.035, 2),
      all = [slab(2.5, 1.5, 0.06, 0, 1.55, 0.04, sky)]
    // The mountains behind it, the snow that it lies on, and its houses.
    const ridge = Array.from({ length: 8 }, (_, i) => [-1.23 + i * 0.351, i % 7 ? 1.55 + 0.52 * roll() : 1.45])
    all.push(fine(cut([[-1.23, 0.82], [1.23, 0.82], ...ridge.toReversed()], 0.03, far), -0.02))
    all.push(
      fine(
        cut(
          [
            [-1.23, 0.82],
            [1.23, 0.82],
            [1.23, 1.2 + 0.2 * roll()],
            [0.4, 1.12],
            [-0.4, 1.22],
            [-1.23, 1.1 + 0.25 * roll()],
          ],
          0.03,
          hill,
        ),
        -0.04,
      ),
    )
    const church = (roll() * 6) | 0
    for (let i = 0; i < 6; i++) {
      const x = -0.98 + i * 0.39 + (roll() - 0.5) * 0.08,
        y = 0.94 + 0.12 * roll(),
        w = i === church ? 0.1 : 0.15 + 0.03 * roll(),
        h = i === church ? 0.46 : 0.18 + 0.08 * roll(),
        top = i === church ? 0.3 : 0.15
      all.push(
        fine(
          cut(
            [
              [x - w, y],
              [x + w, y],
              [x + w, y + h],
              [x - w, y + h],
            ],
            0.03,
            i === church ? 'e8dcc6' : pick(['8a5230', '6d3f28', 'b5703a', 'c9a27a'], roll),
          ),
          -0.06,
        ),
      )
      all.push(
        fine(
          cut(
            [
              [x - w - 0.05, y + h - 0.02],
              [x + w + 0.05, y + h - 0.02],
              [x, y + h + top],
            ],
            0.03,
            i === church ? '8c4a3c' : SNOW,
          ),
          -0.075,
        ),
      )
      all.push(slab(0.07, 0.08, 0.02, x, y + h * 0.5, -0.1, 'ffd257', 0.85))
    }
    for (const s of [-1, 1]) {
      all.push(slab(0.15, 3, 0.15, s * 1.33, 1, 0.02, OAK), slab(2.7, 0.11, 0.13, 0, 1.55 + s * 0.79, -0.02, '7d4a2e'))
      all.push(brushed(beam([0, 2.62, s * 0.02], [0, 2.4, s * 0.42], 3, 0.07, '6d3f28'), 0.35, 0.07, 2), snowy(beam([0, 2.72, s * 0.02], [0, 2.5, s * 0.45], 3.05, 0.14, SNOW)))
    }
    return [[...all, drift(3.2, 1.2)], ...FINE]
  },
  // A finish over the last road of a map: two posts, a chequered cloth between them, and flags. `wide` metres lie between the posts.
  finish({ wide = 8, x = 0, z = 0, yaw = 0 }, ground) {
    const half = wide / 2,
      at = (u, v) => ground(x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)) - ground(x, z),
      all = [],
      n = Math.round(wide / 0.36),
      step = wide / n
    for (const s of [-1, 1]) {
      const y = at(s * half, 0)
      all.push(
        brushed(
          pipe(
            [
              [s * half, y - 1, 0],
              [s * half, 2, 0],
              [s * half, 4.9, 0],
            ],
            0.1,
            RED,
          ),
          0.4,
          0.07,
          2,
        ),
        ball(0.17, s * half, 5, 0, GOLD),
        drift(1.3, 1.2, s * half, 0).translate(0, y, 0),
      )
      all.push(
        brushed(
          sheet(8, 3, (u, v) => [s * (half + 0.05 + u * 1.1), 4.8 - v * 0.6 - 0.1 * u, 0.12 * sin(u * 6) * u, [1, 0, 0]], s > 0 ? '3f74e0' : 'f2c14e'),
          0.25,
          0.06,
          2,
        ),
      )
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const u = -half + (i + 0.5) * step
        // The cloth hangs down a little in the middle.
        all.push(slab(step, 0.36, 0.05, u, 4.45 - k * 0.36 - 0.25 * cos((u / wide) * PI), 0, (i + k) % 2 ? CREAM : '2f2a45'))
        // And the line lies on the snow.
        if (k < 2) all.push(slab(step, 0.06, 0.36, u, at(u, (k - 0.5) * 0.36) + 0.02, (k - 0.5) * 0.36, (i + k) % 2 ? CREAM : '2f2a45'))
      }
    return [all, 0.16, 0.05, 2]
  },
  // The smallest ski area of a mountain, see tiny.js: a painted hut, and a rope on two wheels that goes up the slope behind it, along +v.
  tiny({ x = 0, z = 0, yaw = 0 }, ground) {
    const at = (u, v) => ground(x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)) - ground(x, z),
      TOP = 32,
      ROPE = [2.4, 3.6], // where the rope goes up, and where it comes down again
      all = [],
      paints = [RED, 'f2c14e', '3f74e0', '4fa58a', CREAM],
      post = (u, v, high, r = 0.09, c = OAK) =>
        brushed(
          pipe(
            [
              [u, at(u, v) - 1, v],
              [u, at(u, v) + high / 2, v],
              [u, at(u, v) + high, v],
            ],
            r,
            c,
          ),
          0.4,
          0.07,
          2,
        ),
      line = (a, b, sag, r, c) => {
        const n = 10
        return pipe(
          Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n - (k === 1 ? sag * sin((PI * i) / n) : 0))),
          r,
          c,
        )
      }
    // The hut, half red and half cream, with a pair of old skis crossed over its door.
    const [hu, w, d, h] = [-2.8, 1.5, 1.3, 2.1]
    for (let i = 0; i < 8; i++) {
      const y = 0.12 + i * 0.27
      for (const s of [-1, 1]) all.push(slab(w * 2, 0.26, 0.14, hu, y, s * d, i % 2 ? 'c8453a' : 'b63a34'), slab(0.14, 0.26, d * 2, hu + s * w, y, 0, i % 2 ? 'b63a34' : 'a5332f'))
    }
    for (const s of [-1, 1])
      all.push(
        cut(
          [
            [-w - 0.05, h],
            [w + 0.05, h],
            [0, h + 1.15],
          ],
          0.14,
          CREAM,
        ).translate(hu, 0, s * d),
      )
    for (const s of [-1, 1])
      all.push(
        brushed(beam([hu, h + 1.25, 0], [hu + s * (w + 0.4), h - 0.12, 0], d * 2 + 0.8, 0.1, '6d3f28'), 0.5, 0.1, 2),
        snowy(beam([hu, h + 1.45, 0], [hu + s * (w + 0.45), h + 0.05, 0], d * 2 + 0.9, 0.26, SNOW)),
        brushed(beam([hu - s * 0.62, h + 0.12, -d - 0.14], [hu + s * 0.5, h + 0.95, -d - 0.16 - 0.03 * s], 0.05, 0.13, s > 0 ? 'f2c14e' : '3f74e0'), 0.3, 0.05, 2),
      )
    all.push(
      slab(0.8, 1.5, 0.1, hu - 0.55, 0.78, -d - 0.08, '3b6fb5'),
      slab(0.7, 0.62, 0.08, hu + 0.72, 1.15, -d - 0.08, GLOW, 0.95),
      slab(0.05, 0.66, 0.1, hu + 0.72, 1.15, -d - 0.1, CREAM),
      slab(0.74, 0.05, 0.1, hu + 0.72, 1.15, -d - 0.1, CREAM),
      slab(0.86, 0.1, 0.26, hu + 0.72, 0.76, -d - 0.2, OAK),
      slab(0.34, 0.9, 0.34, hu + 0.85, h + 1.05, 0.5, '8d86ad'),
      snowy(pillow(0.42, 0.16, 0.42, SNOW, 0.6).translate(hu + 0.85, h + 1.54, 0.5)),
      drift(4.2, 3.7, hu, 0),
    )
    // The wheels at both ends, and posts with rollers between them.
    const wheel = (v, high) => {
      const mid = (ROPE[0] + ROPE[1]) / 2
      all.push(
        post(mid, v, high, 0.13, '4a4a72'),
        ring(0.6, 0.07, mid, at(mid, v) + high, v, 'f2c14e', true),
        drum(0.14, 0.18, mid, at(mid, v) + high, v, '4a4a72'),
        drift(1.5, 1.4, mid, v).translate(0, at(mid, v), 0),
      )
    }
    wheel(0.5, 1.25)
    wheel(TOP, 1.35)
    const stops = [0.5, 11, 21.5, TOP]
    for (const u of ROPE)
      for (let i = 1; i < stops.length; i++) all.push(final(line([u, at(u, stops[i - 1]) + 1.27, stops[i - 1]], [u, at(u, stops[i]) + 1.27, stops[i]], 0.12, 0.025, '3b3560')))
    for (const v of [11, 21.5]) for (const u of ROPE) all.push(post(u + (u > 3 ? 0.18 : -0.18), v, 1.35, 0.06), drum(0.09, 0.1, u, at(u, v) + 1.24, v, RED))
    // Handles to hold on to.
    for (const v of [4, 8, 14, 18, 25, 29])
      all.push(slab(0.3, 0.06, 0.06, ROPE[0] + 0.1, at(ROPE[0], v) + 1.12, v, RED), slab(0.04, 0.16, 0.04, ROPE[0], at(ROPE[0], v) + 1.2, v, '3b3560'))
    // Little flags on a string, from the hut to a pole in front of the lift.
    const [a, b] = [
      [hu + w, h + 0.5, -d - 0.1],
      [5.2, at(5.2, -1.6) + 3, -1.6],
    ]
    all.push(post(5.2, -1.6, 3.1, 0.08), ball(0.13, 5.2, at(5.2, -1.6) + 3.15, -1.6, GOLD), final(line(a, b, 0.5, 0.02, '3b3560')))
    for (let i = 1; i < 12; i++) {
      const t = i / 12,
        p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? 0.5 * sin(PI * t) : 0))
      all.push(
        final(
          cut(
            [
              [-0.17, 0],
              [0.17, 0],
              [0, -0.36],
            ],
            0.03,
            paints[i % 5],
          ),
        ).translate(...p),
      )
    }
    // The run has four gates.
    for (const [i, v] of [27, 21, 15, 9].entries()) {
      const u = 6.6 + (i % 2 ? 1.1 : -1.1)
      for (const s of [-0.55, 0.55]) all.push(post(u + s, v, 1.35, 0.035, i % 2 ? '3f74e0' : RED))
      all.push(slab(1.05, 0.36, 0.04, u, at(u, v) + 1.08, v, i % 2 ? '3f74e0' : RED))
    }
    return [all, 0.3, 0.07, 2]
  },
}
