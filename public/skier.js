// The painted skier: a set of joints, the parts drawn between them, and what happens in a fall.
import * as THREE from 'three'
import { PACE, pitch, ROCK } from './ski.js'
import { SHAPES } from './tricks.js'
import { figure, fromRows, scatter, shuffle } from './paint.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const UP = V(0, 1, 0)
const SIDES = [-1, 1],
  TAU = Math.PI * 2

// The colours of the jacket, the trousers, the helmet, the skis and the backpack.
export const OUTFITS = [
  ['ff5520', '35297c', 'fff0d8', 'ffc81f', '1f9a93'],
  ['1fa89f', '3b2a66', 'ffd257', 'f5efe2', 'f0742e'],
  ['f7bd22', '2c4687', 'e4572e', '8fe0da', '7a4fb8'],
  ['e2458f', '2b2358', 'fff0d8', 'ff8a3c', '2b9db0'],
  ['3f74ea', '4a2c5c', 'ff6a35', 'fff0d8', 'f2b72a'],
  ['8a50d8', '233c6b', '9fe0dc', 'ffd040', 'e8553a'],
  ['efe6d8', 'b0354a', '2f9c95', 'e2458f', '39539f'],
  ['74b832', '3a2d6b', 'fff0d8', 'f0522a', 'd98a2b'],
]
// Every other colour is the same for everyone.
const [JACKET, LEGS, HAT, SKI, PACK, TRIM, BLACK, METAL, LENS, GLINT, POLE] = Array(11).keys()
const TRIMS = ['332a78', '2a2740', 'd5cfe0', 'ffa414', 'fff6cf', 'cfc6d6']

/* ---------- the shapes ---------- */
// The parts of the body that move by themselves. Each has its own space, which begins at the joint that it hangs from,
// with y along the part and z to the front. The last eight are there twice, once for each side.
const [HIPS, TORSO, HEAD, THIGH, SHIN, BOOT, RUNNER, UPPER, FORE, HAND] = Array(10).keys()
const SIDED = 7
const bone = (part, side) => (part < THIGH ? part : part + side * SIDED)

// A skin over a grid of points. `at(u, v)` gives a point and, as an option, how much light reaches it, from 0 to 1. `us`
// are the places along it, and it closes up round v unless it is `open`. `from` is a point behind an open skin.
function skin(us, nv, at, { open, from } = {}) {
  const nu = us.length - 1,
    rows = us.map((u) => Array.from({ length: nv + 1 }, (_, j) => at(u, open ? j / nv : (j % nv) / nv))),
    mid = from || rows.flat().reduce((m, p) => m.map((c, i) => c + p[i] / rows.length / (nv + 1)), [0, 0, 0]),
    A = V(),
    B = V(),
    C = V(),
    tris = [],
    sums = new Map(),
    key = (p) => p.map((c, i) => (i < 3 ? Math.round(c * 1e4) : '')).join()
  let out = 0
  const face = (a, b, c) => {
    A.fromArray(a)
    B.fromArray(b).sub(A)
    C.fromArray(c).sub(A)
    const n = V().crossVectors(B, C)
    if (n.lengthSq() < 1e-14) return
    out += n.dot(A.sub(V(...mid)))
    tris.push([a, b, c])
    for (const p of [a, b, c]) {
      const k = key(p)
      sums.set(k, (sums.get(k) || V()).add(n))
    }
  }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
      face(a, b, c)
      face(a, c, d)
    }
  const way = Math.sign(out) || 1
  for (const n of sums.values()) n.normalize().multiplyScalar(way)
  return tris.flatMap((t) => (way > 0 ? t : [t[0], t[2], t[1]]).map((p) => ({ p, n: sums.get(key(p)), light: p[3] ?? 1 })))
}
const even = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)
// How full a quilted pad is, from 0 at the seam to 1 in the middle.
const pad = (f) => Math.sqrt(Math.abs(Math.sin(f * Math.PI)))
// A shape with a round section. `keys` are [y, half width, half depth, middle in z], and the seams of the quilting pull it in.
function loft(keys, { fine = 1, round = 14, seams = [], puff = 0, square = 2, more = () => 0, lie } = {}) {
  const ys = keys.map((k) => k[0])
  for (let i = 0; i < seams.length - 1; i++)
    for (const f of fine < 1 ? [0, 0.5] : [0, 0.1, 0.3, 0.5, 0.7, 0.9]) ys.push(mix(seams[i], seams[i + 1], f))
  ys.push(...seams.slice(-1))
  ys.sort((a, b) => a - b)
  const us = ys.filter((y, i) => !i || y - ys[i - 1] > 0.002)
  const at = (y, v) => {
    let i = 0
    while (i < keys.length - 2 && keys[i + 1][0] < y) i++
    const a = keys[i],
      b = keys[i + 1],
      f = clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1),
      k = [1, 2, 3].map((j) => mix(a[j] ?? 0, b[j] ?? 0, f)),
      s = seams.findIndex((q, j) => y >= q && y <= seams[j + 1]),
      full = s < 0 ? 0 : pad((y - seams[s]) / (seams[s + 1] - seams[s])),
      ang = v * TAU,
      x = Math.sin(ang),
      z = Math.cos(ang),
      r = (Math.abs(x) ** square + Math.abs(z) ** square) ** (-1 / square),
      extra = more(y, ang),
      swell = k[0] < 0.02 ? 0 : (seams.length ? (full - 0.6) * puff : 0) + extra,
      p = [x * r * (k[0] + swell), y, z * r * (k[1] + swell) + k[2]]
    return [...(lie ? [p[0], p[2], p[1]] : p), seams.length && s >= 0 ? 0.72 + 0.28 * full + Math.min(0, extra * 9) : 1]
  }
  return skin(us, Math.max(6, Math.round(round * (fine < 1 ? 0.5 : 1))), at)
}
// A soft box, which is squarer the higher `hard` is.
const blob = (x, y, z, w, h, d, { hard = 3, fine = 1, tilt = 0 } = {}) => {
  const n = fine < 1 ? 4 : 6,
    c = Math.cos(tilt),
    s = Math.sin(tilt)
  return skin(even(n), fine < 1 ? 8 : 14, (u, v) => {
    const e = (u - 0.5) * Math.PI,
      d3 = [Math.cos(e) * Math.sin(v * TAU), Math.sin(e), Math.cos(e) * Math.cos(v * TAU)],
      r = (Math.abs(d3[0]) ** hard + Math.abs(d3[1]) ** hard + Math.abs(d3[2]) ** hard) ** (-1 / hard),
      Y = d3[1] * r * h,
      Z = d3[2] * r * d
    return [x + d3[0] * r * w, y + Y * c - Z * s, z + Y * s + Z * c]
  })
}
// A flat band that follows a path. `away` is a point that its outer side faces away from.
const band = (path, wide, thick, away, fine) => {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => V(...p)))
  return skin(even(fine < 1 ? 7 : 16), 8, (u, v) => {
    const p = curve.getPoint(u),
      t = curve.getTangent(u),
      n = p.clone().sub(V(away[0], p.y * 0.8 + away[1] * 0.2, away[2]))
    n.addScaledVector(t, -n.dot(t)).normalize()
    const s = V().crossVectors(t, n),
      a = v * TAU + 0.4,
      q = (c) => Math.sign(c) * Math.abs(c) ** 0.6,
      end = u > 0.001 && u < 0.999 ? 1 : 0
    p.addScaledVector(s, q(Math.cos(a)) * wide * end).addScaledVector(n, q(Math.sin(a)) * thick * end)
    return [p.x, p.y, p.z]
  })
}
// The two ends of a limb are round, so that it meets the next part whichever way the joint is bent.
const cap = (y, r, way) => [
  [y - way * r, 0, 0],
  [y - way * r * 0.92, r * 0.4, r * 0.4],
  [y - way * r * 0.7, r * 0.71, r * 0.71],
  [y - way * r * 0.38, r * 0.92, r * 0.92],
]

// A whole skier, as a list of corners and a list of strokes. `fine` is 1 near by, and less for the ones further away.
function model(fine) {
  const corners = [],
    rows = []
  const near = fine === 1
  // `along` is the way that the strokes run, `size` is how long and wide they are, and `bare` says where there are none,
  // because something else lies close over it.
  const put = (
    part,
    colour,
    list,
    { size = [0.11, 0.032], along = [0, 1, 0], wild = 0.5, glow = 0, cover = 2.1, side, bare } = {},
  ) => {
    for (const s of part < THIGH ? [0] : side === undefined ? [0, 1] : [side]) {
      const own = list.map((c) => ({ ...c, col: [colour, c.light, glow, bone(part, s)] }))
      corners.push(...own)
      const g = geometry(bare ? own.filter((_, i) => !bare(own[i - (i % 3)].p)) : own, along)
      rows.push(
        ...scatter(
          g,
          near ? size[0] : Math.max(0.17, size[0]),
          near ? size[1] : Math.max(0.06, size[1]),
          near ? cover : 1.2,
          wild,
        ),
      )
    }
  }
  const small = { size: [0.06, 0.018] },
    tiny = { size: [0.035, 0.011] }

  // The trousers.
  put(
    HIPS,
    LEGS,
    loft(
      [
        [-0.15, 0, 0],
        [-0.14, 0.08, 0.06],
        [-0.1, 0.145, 0.115],
        [-0.03, 0.17, 0.142],
        [0.06, 0.18, 0.145],
        [0.14, 0.12, 0.1],
        [0.16, 0, 0],
      ],
      { fine, square: 2.3 },
    ),
  )
  const fold = (y, a) => 0.005 * Math.sin(y * 62 + 2 * Math.sin(a)) * (near ? 1 : 0)
  put(
    THIGH,
    LEGS,
    loft(
      [
        ...cap(0, 0.105, 1),
        [0, 0.104, 0.11],
        [0.12, 0.108, 0.114],
        [0.28, 0.1, 0.106],
        [0.4, 0.092, 0.1],
        [0.46, 0.09, 0.098],
        ...cap(0.46, 0.09, -1).reverse(),
      ],
      {
        fine,
        more: (y, a) => fold(y, a) + 0.018 * Math.exp(-(((y - 0.45) / 0.07) ** 2)) * Math.max(0, Math.cos(a)) ** 2,
      },
    ),
  )
  put(
    SHIN,
    LEGS,
    loft(
      [
        ...cap(0, 0.088, 1),
        [0, 0.09, 0.094],
        [0.08, 0.087, 0.09],
        [0.17, 0.092, 0.098],
        [0.24, 0.104, 0.112],
        [0.3, 0.112, 0.122],
        [0.345, 0.108, 0.118],
        [0.355, 0.09, 0.1],
        [0.34, 0.06, 0.06],
        [0.341, 0, 0],
      ].sort((a, b) => a[0] - b[0] || b[1] - a[1]),
      {
        fine,
        more: (y, a) => fold(y + 0.03, a) * 1.5 * smooth(0, 0.1, y),
        seams: near ? [0.09, 0.2, 0.3] : [],
        puff: 0.012,
      },
    ),
  )

  // The boots, which stand on the bindings and bend at the ankle.
  put(
    BOOT,
    TRIM,
    loft(
      [
        [-0.12, 0, 0, 0],
        [-0.115, 0.035, 0.05, -0.012],
        [-0.09, 0.052, 0.068, -0.004],
        [-0.01, 0.058, 0.074, 0.002],
        [0.05, 0.058, 0.066, -0.006],
        [0.11, 0.057, 0.05, -0.022],
        [0.165, 0.052, 0.039, -0.033],
        [0.195, 0.036, 0.028, -0.04],
        [0.205, 0, 0, -0.045],
      ],
      { fine, square: 2.6, lie: true },
    ),
    { ...small, along: [0, 0, 1] },
  )
  put(
    SHIN,
    TRIM,
    loft(
      [
        [0.3, 0, 0],
        [0.301, 0.066, 0.07],
        [0.4, 0.066, 0.074],
        [0.45, 0.066, 0.072],
        [0.49, 0.054, 0.058],
        [0.515, 0.03, 0.03],
        [0.52, 0, 0],
      ],
      { fine },
    ),
    { ...small, along: [1, 0, 0] },
  )
  if (near)
    for (const side of [0, 1]) {
      const x = SIDES[side] * 0.018
      for (const [part, y, z, tilt] of [
        [SHIN, 0.395, 0.074, 1.57],
        [BOOT, 0.048, 0.064, 0.32],
        [BOOT, 0.026, 0.112, 0.36],
      ]) {
        put(part, METAL, blob(x, y, z, 0.036, 0.009, 0.019, { hard: 5, tilt }), { ...tiny, along: [1, 0, 0], side })
        const up = part === BOOT ? [0.007, 0] : [0, 0.007]
        put(part, TRIM, blob(x, y + up[0], z + up[1], 0.02, 0.006, 0.008, { hard: 5, tilt }), { ...tiny, along: [1, 0, 0], side })
      }
    }

  // The skis are narrow in the middle, with a thin dark base and a tip that turns up.
  const half = [
      [-0.74, 0.044],
      [-0.7, 0.056],
      [-0.4, 0.052],
      [0, 0.046],
      [0.4, 0.052],
      [0.74, 0.061],
      [0.88, 0.056],
      [0.97, 0.04],
      [1.02, 0.02],
      [1.035, 0.004],
    ],
    rise = (z) => 0.135 * (Math.max(0, z - 0.68) / 0.355) ** 2 + 0.02 * (Math.max(0, -0.66 - z) / 0.08) ** 2,
    long = near
      ? [-0.74, -0.725, -0.7, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.74, 0.81, 0.88, 0.93, 0.97, 1, 1.02, 1.035]
      : [-0.74, -0.7, 0, 0.7, 0.88, 0.97, 1.035],
    wide = (z) => {
      const i = Math.max(
        1,
        half.findIndex((h) => h[0] >= z),
      )
      return mix(half[i - 1][1], half[i][1], (z - half[i - 1][0]) / (half[i][0] - half[i - 1][0]))
    },
    flat = { size: [0.15, 0.026], along: [0, 0, 1], wild: 0.08, cover: 2.2 },
    slab = (colour, low, high) => {
      for (const s of SIDES)
        put(
          RUNNER,
          colour,
          skin(long, 1, (z, v) => [s * wide(z), rise(z) + mix(low, high, v), z, 0.85], { open: true, from: [-9 * s, 0, 0] }),
          { ...flat, size: [0.09, 0.012] },
        )
      put(
        RUNNER,
        colour,
        skin([0, 1], 1, (u, v) => [(v * 2 - 1) * wide(-0.74), rise(-0.74) + mix(low, high, u), -0.74, 0.85], {
          open: true,
          from: [0, 0, 0],
        }),
        { ...flat, ...tiny },
      )
    }
  put(
    RUNNER,
    SKI,
    skin(long, 2, (z, v) => [(v * 2 - 1) * wide(z), rise(z) + 0.017, z], { open: true, from: [0, -9, 0] }),
    flat,
  )
  slab(SKI, -0.004, 0.017)
  slab(TRIM, -0.017, -0.004)
  put(
    RUNNER,
    TRIM,
    skin(long, 1, (z, v) => [(v * 2 - 1) * wide(z), rise(z) - 0.017, z, 0.8], { open: true, from: [0, 9, 0] }),
    { size: [0.2, 0.03], along: [0, 0, 1], wild: 0.08, cover: 1.5 },
  )
  put(RUNNER, BLACK, blob(0, 0.024, 0.03, 0.04, 0.009, 0.21, { hard: 6, fine }), { ...small, along: [0, 0, 1] })
  put(RUNNER, BLACK, blob(0, 0.04, 0.215, 0.044, 0.026, 0.036, { hard: 4, fine }), small)
  put(RUNNER, BLACK, blob(0, 0.056, -0.135, 0.044, 0.042, 0.036, { hard: 4, fine }), small)
  if (near) put(RUNNER, BLACK, blob(0, 0.098, -0.17, 0.02, 0.05, 0.011, { hard: 4, tilt: -0.35 }), small)

  // The jacket, with a seam down the front and at the sides.
  const seam = (a, at) => Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / 0.09) ** 2)),
    quilt = (y, a) =>
      y < 0.44 && near
        ? -0.011 * (seam(a, 0) + 0.7 * (seam(a, 0.87) + seam(a, -0.87) + seam(a, Math.PI / 2) + seam(a, -Math.PI / 2)))
        : 0,
    body = [
      [-0.1, 0, 0],
      [-0.099, 0.19, 0.16, 0.026],
      [-0.095, 0.212, 0.194, 0.026],
      [-0.06, 0.222, 0.206, 0.028],
      [0.05, 0.208, 0.18, 0.014],
      [0.2, 0.194, 0.156],
      [0.32, 0.2, 0.152],
      [0.42, 0.19, 0.142],
      [0.47, 0.16, 0.128],
      [0.51, 0.118, 0.108],
      [0.54, 0.09, 0.092],
      [0.56, 0, 0],
    ]
  const jacket = loft(body, {
    fine,
    round: 36,
    square: 2.4,
    seams: [-0.095, 0.0, 0.11, 0.22, 0.33, 0.44, 0.54],
    puff: 0.026,
    more: quilt,
  })
  // The hem is a little higher in front, where the legs come out.
  const hem = ([x, y, z]) => [x, y + 0.065 * smooth(0.12, -0.08, y) * smooth(0, 0.12, z), z]
  put(
    TORSO,
    JACKET,
    jacket.map((c) => ({ ...c, p: hem(c.p) })),
    { along: [1, 0, 0], size: [0.08, 0.032], cover: 2.5 },
  )
  put(
    TORSO,
    JACKET,
    skin(even(near ? 10 : 6), near ? 24 : 12, (u, v) => {
      const a = u * TAU,
        b = v * TAU,
        out = Math.cos(a) * (0.03 + (near ? 0.006 * pad(v * 6) : 0)),
        y = Math.sin(a) * 0.056
      return [
        Math.sin(b) * (0.115 + out + y * 0.16),
        0.555 + y - 0.012 * Math.cos(b),
        Math.cos(b) * (0.112 + out + y * 0.16) + 0.018,
        0.82 + 0.18 * Math.sin(a),
      ]
    }),
    { along: [1, 0, 0], size: [0.08, 0.024] },
  )
  put(
    TORSO,
    TRIM,
    loft(
      [
        [0.5, 0, 0, 0.02],
        [0.501, 0.085, 0.085, 0.02],
        [0.64, 0.08, 0.08, 0.03],
        [0.68, 0, 0, 0.03],
      ],
      { fine },
    ),
    { ...small, along: [1, 0, 0] },
  )
  // The sleeves get narrower down to the cuffs.
  put(
    UPPER,
    JACKET,
    loft(
      [
        ...cap(0, 0.098, 1),
        [0, 0.103, 0.103],
        [0.12, 0.1, 0.1],
        [0.24, 0.09, 0.09],
        [0.3, 0.086, 0.086],
        ...cap(0.3, 0.086, -1).reverse(),
      ],
      { fine, seams: [-0.05, 0.04, 0.125, 0.21, 0.3], puff: 0.017 },
    ),
    { along: [1, 0, 0], size: [0.07, 0.03] },
  )
  put(
    FORE,
    JACKET,
    loft(
      [
        ...cap(0, 0.086, 1),
        [0, 0.088, 0.088],
        [0.1, 0.085, 0.085],
        [0.19, 0.074, 0.074],
        [0.235, 0.07, 0.07],
        [0.245, 0.05, 0.05],
        [0.246, 0, 0],
      ],
      { fine, seams: [0, 0.09, 0.18, 0.24], puff: 0.017 },
    ),
    { along: [1, 0, 0], size: [0.07, 0.03] },
  )

  // The gloves are closed round the poles.
  put(
    FORE,
    TRIM,
    loft(
      [
        [0.2, 0, 0],
        [0.201, 0.05, 0.05],
        [0.24, 0.054, 0.054],
        [0.265, 0.052, 0.052],
        [0.3, 0.044, 0.044],
        [0.335, 0.02, 0.02],
        [0.34, 0, 0],
      ],
      { fine },
    ),
    small,
  )
  put(
    HAND,
    TRIM,
    loft(
      [
        [-0.062, 0, 0, 0],
        [-0.058, 0.032, 0.036, 0],
        [-0.045, 0.049, 0.058, 0],
        [0, 0.054, 0.064, 0],
        [0.04, 0.05, 0.058, 0],
        [0.056, 0.034, 0.038, 0],
        [0.06, 0, 0, 0],
      ],
      { fine, square: 2.6, seams: near ? [-0.056, -0.028, 0, 0.028, 0.055] : [], puff: 0.012 },
    ),
    { ...small, along: [1, 0, 0] },
  )
  if (near)
    for (const side of [0, 1])
      put(HAND, TRIM, blob(-SIDES[side] * 0.05, -0.03, 0.022, 0.017, 0.022, 0.042, { hard: 2.4, tilt: 0.4 }), { ...small, side })
  const stick = { size: [0.2, 0.014], wild: 0.04, cover: 2 }
  put(
    HAND,
    POLE,
    loft(
      [
        [0.05, 0, 0],
        [0.051, 0.012, 0.012],
        [1.04, 0.009, 0.009],
        [1.05, 0, 0],
      ],
      { fine, round: 8 },
    ),
    stick,
  )
  put(
    HAND,
    BLACK,
    loft(
      [
        [-0.105, 0, 0],
        [-0.1, 0.022, 0.024],
        [-0.085, 0.024, 0.027],
        [-0.078, 0.015, 0.016],
        [0.08, 0.015, 0.016],
        [0.1, 0.013, 0.013],
        [0.101, 0, 0],
      ],
      { fine, round: 10 },
    ),
    small,
  )
  put(
    HAND,
    TRIM,
    loft(
      [
        [1.0, 0, 0],
        [1.004, 0.044, 0.044],
        [1.014, 0.046, 0.046],
        [1.02, 0.02, 0.02],
        [1.05, 0.014, 0.014],
        [1.1, 0.004, 0.004],
        [1.101, 0, 0],
      ],
      { fine, round: 12 },
    ),
    small,
  )

  // The backpack, its pocket and its straps.
  const bag = { size: [0.07, 0.03] }
  put(TORSO, PACK, blob(0, 0.235, -0.225, 0.143, 0.205, 0.078, { hard: 4, fine }), bag)
  put(TORSO, PACK, blob(0, 0.165, -0.302, 0.1, 0.092, 0.034, { hard: 4.5, fine }), { ...bag, along: [1, 0, 0] })
  if (near) {
    put(TORSO, PACK, blob(0, 0.35, -0.288, 0.108, 0.05, 0.02, { hard: 3.5 }), { ...bag, along: [1, 0, 0] })
    for (const s of SIDES) put(TORSO, PACK, blob(s * 0.146, 0.13, -0.215, 0.016, 0.06, 0.045, { hard: 3 }), small)
  }
  for (const s of SIDES)
    put(
      TORSO,
      PACK,
      band(
        [
          [s * 0.09, 0.4, -0.17],
          [s * 0.108, 0.5, -0.115],
          [s * 0.115, 0.535, 0.0],
          [s * 0.118, 0.47, 0.122],
          [s * 0.125, 0.36, 0.162],
          [s * 0.145, 0.22, 0.152],
          [s * 0.19, 0.12, 0.08],
          [s * 0.203, 0.08, -0.03],
          [s * 0.13, 0.08, -0.17],
        ],
        0.024,
        0.011,
        [0, 0.25, 0],
        fine,
      ),
      { ...small, along: [0, 1, 0.2] },
    )

  // The head: a neck warmer over the chin, a helmet, and goggles with a band that goes all the way round.
  put(
    HEAD,
    TRIM,
    loft(
      [
        [-0.2, 0, 0, 0],
        [-0.19, 0.075, 0.08, 0],
        [-0.13, 0.095, 0.105, 0.018],
        [-0.075, 0.118, 0.128, 0.026],
        [0, 0.136, 0.142, 0.014],
        [0.08, 0.125, 0.128, 0.006],
        [0.12, 0, 0, 0],
      ],
      { fine },
    ),
    { ...small, along: [1, 0, 0], bare: (p) => p[1] > -0.045 && p[2] > 0.05 },
  )
  const brow = (a) => mix(1.24, 2.22, smooth(0.8, 1.15, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))))
  put(
    HEAD,
    HAT,
    skin(
      near ? [0, 0.08, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88, 0.95, 0.99, 1, 1.01] : [0, 0.2, 0.45, 0.7, 0.95, 1.01],
      near ? 32 : 14,
      (u, v) => {
        const a = v * TAU,
          e = brow(a) * Math.min(u, 1),
          r = u > 1 ? 0.88 : u > 0.995 ? 0.97 : 1
        return [
          Math.sin(e) * Math.sin(a) * 0.164 * r,
          Math.cos(e) * 0.172 + 0.006,
          Math.sin(e) * Math.cos(a) * 0.174 * r - 0.004,
          u > 1 ? 0.6 : 1,
        ]
      },
    ),
    { along: [1, 0, 0], size: [0.08, 0.034], bare: (p) => p[1] > -0.022 && p[1] < 0.042 },
  )
  put(
    HEAD,
    TRIM,
    skin(
      even(near ? 8 : 4),
      near ? 30 : 14,
      (u, v) => {
        const a = u * TAU,
          b = mix(0.68, TAU - 0.68, v), // the goggles themselves are at the front
          out = 0.166 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * 0.012
        return [
          Math.sin(b) * out,
          0.012 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * 0.031,
          Math.cos(b) * (out + 0.009) - 0.004,
        ]
      },
      { open: true },
    ),
    { along: [1, 0, 0], size: [0.07, 0.02], wild: 0.15 },
  )
  for (const s of SIDES) put(HEAD, TRIM, blob(s * 0.166, -0.022, -0.004, 0.022, 0.062, 0.05, { hard: 2.6, fine }), small)
  // A place on the front of the goggles, for x and y from -1 to 1.
  const pane = (x, y, out = 0) => {
      const a = x * 0.76,
        r = 0.176 + out
      return [
        Math.sin(a) * r,
        0.004 + y * 0.062 + (y < 0 ? 0.024 * Math.exp(-((x / 0.24) ** 2)) * -y : 0),
        Math.cos(a) * r + 0.012,
      ]
    },
    edge = (a, k = 1) => [
      Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * k,
      Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.55 * k,
    ]
  put(
    HEAD,
    TRIM,
    skin(even(near ? 36 : 12), near ? 6 : 4, (u, v) => {
      const a = v * TAU,
        [x, y] = edge(u * TAU, 1.02 + 0.12 * Math.cos(a))
      return pane(x, y * (1 + 0.06 * Math.cos(a)), 0.012 * Math.sin(a) - 0.002)
    }),
    { size: [0.04, 0.014], along: [1, 0, 0], wild: 0.2 },
  )
  put(
    HEAD,
    LENS,
    skin(
      even(near ? 5 : 2),
      near ? 32 : 14,
      (u, v) => {
        const [x, y] = edge(v * TAU, u)
        return [...pane(x, y, 0.004 * (1 - u * u)), 0.93 + 0.2 * y - 0.1 * x]
      },
      { from: [0, 0, 0] },
    ),
    {
      size: [0.05, 0.016],
      along: [1, 0, 0],
      wild: 0.25,
      glow: 0.45,
      bare: (p) => Math.abs(p[0]) > 0.102 || Math.abs(p[1]) > 0.05,
    },
  )
  for (const [x, w] of near
    ? [
        [-0.34, 0.12],
        [-0.08, 0.05],
      ]
    : [[-0.3, 0.13]])
    put(
      HEAD,
      GLINT,
      skin(even(3), 1, (u, v) => pane(x + (u - 0.5) * 0.42 + (v - 0.5) * 2 * w, (u - 0.5) * 1.25, 0.006), {
        open: true,
        from: [0, 0, 0],
      }),
      { size: [0.045, 0.01], along: [0.6, 1, 0], wild: 0.05, glow: 0.8, cover: 1.5 },
    )
  return { corners, rows: shuffle(rows) }
}
// The colour of each corner holds the number of the colour, the light that reaches it, its glow and the part it moves with.
function geometry(corners, along) {
  const g = new THREE.BufferGeometry(),
    fill = (k, n, of) =>
      g.setAttribute(
        k,
        new THREE.BufferAttribute(
          Float32Array.from({ length: corners.length * n }, (_, i) => of(corners[(i / n) | 0], i % n)),
          n,
        ),
      )
  fill('position', 3, (c, i) => c.p[i])
  fill('normal', 3, (c, i) => c.n.getComponent(i))
  fill('col', 4, (c, i) => c.col[i])
  if (along) fill('along', 3, (_, i) => along[i])
  return g
}
const once = (make) => {
  let got
  return () => (got ??= make())
}
const fineModel = once(() => {
    const { corners, rows } = model(1)
    return { g: geometry(corners), coat: fromRows(rows) }
  }),
  plainModel = once(() => {
    const { corners, rows } = model(0.5)
    return { corners, rows, g: geometry(corners) }
  })
const dyes = (outfit) => [...OUTFITS[outfit % OUTFITS.length], ...TRIMS]

// Where every joint is, in the skier's own space. z is forward.
export function joints({
  crouch = 0,
  lean = 0,
  air = 0,
  sit = 0,
  turn = 0,
  roll = 0,
  spread = 0,
  skid = 0,
  pole = 0,
  stride = 0,
  over = 0,
  pace = 0,
  kick = 0,
  grab = 0,
  grip = 0,
}) {
  // What is held in the air is in tricks.js, and `grab` is how far the body has got into it.
  const held = grab ? SHAPES[grip] : null
  if (held) crouch = mix(crouch, held.crouch, grab)
  const swing = Math.cos(stride * Math.PI * 2) // 1 is arms forward, -1 is pushed right back
  crouch = Math.max(crouch, pole * (0.25 - 0.2 * swing))
  const hip = sit ? V(0, 0.5, -0.17) : V(-lean * 0.14, mix(0.94, 0.52, crouch), mix(-0.08, -0.3, crouch) + over * 0.16)
  // Stepping round on the spot, the ski on the inside opens first, and the other one closes up to it.
  const at = (stride - Math.floor(stride)) * 2,
    much = Math.abs(pace),
    part = at % 1,
    open = (at < 1 ? 1 : -1) * part * part * (3 - 2 * part) + (at < 1 ? 0 : 1),
    vee = (much * PACE * open) / 2,
    raised = much * Math.sin(part * Math.PI),
    mover = Math.sign(pace) * (at < 1 ? 1 : -1)
  hip.x -= mover * raised * 0.05
  // In a kick the weight rides on one ski while the other leg pushes off to the side.
  const shove = kick * pole * Math.sin(stride * Math.PI * 2)
  hip.x += shove * 0.12
  const tilt = sit ? 0.05 : mix(0.32, 1.15, crouch)
  // The body can face another way than the skis, and turns over the hips.
  const face = -turn * 0.3 - skid,
    round = (v, by = face) => v.applyAxisAngle(UP, by)
  const dir = round(V(0, Math.cos(tilt), Math.sin(tilt)))
    .add(V(lean * 0.4, 0, 0))
    .normalize()
  const chest = hip.clone().addScaledVector(dir, 0.52)
  const J = {
    hip,
    chest,
    dir,
    twist: face,
    hipSide: SIDES.map((s) => hip.clone().add(round(V(s * 0.1, 0, 0), face * 0.5))),
    shoulder: SIDES.map((s) => chest.clone().add(round(V(s * 0.21, -0.05, 0)))),
    head: chest
      .clone()
      .addScaledVector(dir, 0.17)
      .add(round(V(0, 0.05, 0.03))),
    foot: [],
    knee: [],
    elbow: [],
    hand: [],
    tip: [],
    skiDir: [],
    skiUp: [],
    skiAt: [],
  }
  const bend = (a, b, l1, l2, way) => {
    const d = b.clone().sub(a),
      l = Math.min(d.length(), l1 + l2 - 0.005),
      x = (l1 * l1 - l2 * l2 + l * l) / (2 * l),
      h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
    d.normalize()
    return a
      .clone()
      .addScaledVector(d, x)
      .addScaledVector(way.clone().addScaledVector(d, -way.dot(d)).normalize(), h)
  }
  for (const s of SIDES) {
    const step = pole * Math.sin(stride * Math.PI * 2 + (s > 0 ? Math.PI : 0))
    // Both skis stay on the snow when the body tips over, so the inside knee bends and the outside leg reaches.
    const lift = s === mover ? raised : 0
    const off = Math.max(0, -s * shove)
    const wide = s * (0.15 + spread * 0.1 + Math.abs(roll) * 0.05 + vee * 0.6 + off * 0.26),
      tip = clamp(roll + lean * 0.5, -1.1, 1.1),
      up = V(-Math.sin(tip - roll), Math.cos(tip - roll), 0),
      high = 0.04 + 0.05 * Math.abs(Math.sin(tip)) + Math.max(0, step) * 0.07 + lift * 0.09 + (sit ? 0.09 : 0)
    const ski = V(
      wide * Math.cos(roll) + high * Math.sin(roll),
      high * Math.cos(roll) - wide * Math.sin(roll),
      sit ? 0.28 : step * 0.13 - s * lean * 0.1 - off * 0.2,
    )
    const foot = ski.clone().addScaledVector(up, 0.09)
    J.skiAt.push(ski)
    J.foot.push(foot)
    J.knee.push(bend(J.hipSide[(s + 1) / 2], foot, 0.46, 0.46, V(s * 0.15 + lean * 0.4, 0.2, 1)))
    const out = -s * (spread * 0.28) + s * pole * 0.22 + s * off * 0.2 + s * vee
    // On the lift the tips hang a little high, which keeps them out of the snow where the chair sets off.
    J.skiDir.push(V(Math.sin(out), sit ? 0.2 : air * 0.12, Math.cos(out)).normalize())
    J.skiUp.push(up)
    const shoulder = J.shoulder[(s + 1) / 2]
    const rest = V(
      s * mix(0.49 + air * 0.16, 0.17, crouch),
      mix(-0.29 + air * 0.23 + s * lean * 0.12, -0.12, crouch),
      mix(0.32, 0.42, crouch),
    )
    // On the spot, the poles take turns: one plants while the other pushes.
    const arm = mix(swing, s * Math.sign(pace) * swing, much),
      arms = Math.max(pole, much * 0.55)
    const push = V(s * 0.3, -0.22 - 0.12 * (1 - arm) * 0.5, 0.05 + 0.42 * arm)
    const hand = sit ? V(s * 0.27, 0.96, 0.12) : chest.clone().add(round(rest.lerp(push, arms)))
    J.hand.push(hand)
    J.elbow.push(bend(shoulder, hand, 0.3, 0.3, round(V(s * 0.8, -0.9, -0.3))))
    const lie = V(s * 0.1, mix(-0.62, 0.02, crouch), mix(-0.85, -1.05, crouch)).lerp(
      V(s * 0.08, -1, -0.25 + 0.2 * arm - 0.4),
      arms,
    )
    J.tip.push(hand.clone().add(sit ? V(0, -0.95, 0.2) : round(lie.setLength(1.1))))
  }
  if (held) {
    held.skis.forEach(([x, y, z, out, up], i) => {
      const s = SIDES[i]
      J.skiAt[i].lerp(V(x, y, z), grab)
      J.skiDir[i].lerp(V(Math.sin(out) * Math.cos(up), Math.sin(up), Math.cos(out) * Math.cos(up)), grab).normalize()
      J.skiUp[i].addScaledVector(J.skiDir[i], -J.skiUp[i].dot(J.skiDir[i])).normalize()
      J.foot[i].copy(J.skiAt[i]).addScaledVector(J.skiUp[i], 0.09)
      J.knee[i].copy(bend(J.hipSide[i], J.foot[i], 0.46, 0.46, V(s * 0.15, 0.2, 1)))
    })
    // A hand that holds a ski goes wherever the ski is.
    held.hands.forEach((h, i) => {
      const to =
          h.along === undefined ? chest.clone().add(V(...h)) : J.skiAt[h.ski].clone().addScaledVector(J.skiDir[h.ski], h.along),
        s = SIDES[i],
        was = J.hand[i].clone()
      if (h.along !== undefined) to.add(V().crossVectors(J.skiUp[h.ski], J.skiDir[h.ski]).multiplyScalar(h.across))
      J.hand[i].lerp(to, grab)
      J.elbow[i].copy(bend(J.shoulder[i], J.hand[i], 0.3, 0.3, V(s * 0.8, h.along === undefined ? -0.5 : -0.1, -0.5)))
      J.tip[i].add(J.hand[i]).sub(was)
    })
  }
  return J
}

// Where each part of the body is, for a set of joints.
function place(J, bones) {
  const X = V(),
    Z = V(),
    Y = V()
  const set = (part, side, at, y, z) => {
    Y.copy(y).normalize()
    X.crossVectors(Y, z)
    if (X.lengthSq() < 1e-6) X.crossVectors(Y, V(0.1, 1, 0.3))
    X.normalize()
    bones[bone(part, side)].makeBasis(X, Y, Z.crossVectors(X, Y)).setPosition(at)
  }
  const twist = J.twist || 0,
    front = J.face || V(Math.sin(twist), 0, Math.cos(twist)),
    spine = J.chest.clone().sub(J.hip).normalize()
  set(TORSO, 0, J.hip, spine, front)
  if (J.face) set(HEAD, 0, J.head, spine, front)
  else set(HEAD, 0, J.head, front.clone().multiplyScalar(0.1).add(UP), front)
  const legs = J.knee[0].clone().add(J.knee[1]).multiplyScalar(-0.5).add(J.hip).normalize()
  set(HIPS, 0, J.hip, spine.clone().add(legs), front)
  SIDES.forEach((_, i) => {
    const hip = J.hipSide[i],
      knee = J.knee[i],
      foot = J.foot[i],
      shoulder = J.shoulder[i],
      elbow = J.elbow[i],
      hand = J.hand[i]
    // A knee points the way that it bends.
    const ahead = knee.clone().multiplyScalar(2).sub(hip).sub(foot).addScaledVector(front, 0.1),
      shin = foot.clone().sub(knee),
      reach = hand.clone().sub(elbow)
    set(THIGH, i, hip, knee.clone().sub(hip), ahead)
    set(SHIN, i, knee, shin, ahead)
    set(UPPER, i, shoulder, elbow.clone().sub(shoulder), front)
    set(FORE, i, elbow, reach, front)
    set(HAND, i, hand, J.tip[i].clone().sub(hand), reach)
    set(RUNNER, i, J.skiAt[i], V().crossVectors(J.skiDir[i], V().crossVectors(J.skiUp[i], J.skiDir[i])), J.skiDir[i])
    // The boots stay on the feet when the skis come off.
    if (J.face) set(BOOT, i, foot, shin.negate(), ahead)
    else bones[bone(BOOT, i)].copy(bones[bone(RUNNER, i)]).setPosition(foot)
  })
}
const newBones = () => Array.from({ length: bone(HAND, 1) + 1 }, () => new THREE.Matrix4())

export function skier(outfit) {
  const { g, coat } = fineModel(),
    bones = newBones(),
    root = figure(g, coat, plainModel().g, bones, dyes(outfit))
  root.show = (J) => place(J, bones)
  root.pose = (o) => root.show((root.J = joints(o)))
  return root
}
// One solid copy of a skier in a fixed pose, for the ones too far away to see moving. The outfits share its shape.
const still = new Map()
export function statue(outfit, pose) {
  const key = JSON.stringify(pose)
  if (!still.has(key)) still.set(key, freeze(pose))
  const { g, coat } = still.get(key),
    dye = dyes(outfit).map((c) => new THREE.Color().setStyle('#' + c, THREE.LinearSRGBColorSpace))
  const wear = (geo, name) => {
    const from = geo.attributes[name],
      a = new Float32Array(from.array.length),
      to = geo.clone()
    for (let i = 0; i < a.length; i += 4) {
      const [c, light, glow] = from.array.subarray(i)
      dye[c].toArray(a, i)
      for (let j = 0; j < 3; j++) a[i + j] *= light
      a[i + 3] = glow
    }
    for (const k in geo.attributes) to.setAttribute(k, geo.attributes[k])
    return to.setAttribute(name, new from.constructor(a, 4))
  }
  const body = wear(g, 'col')
  body.userData.onSnow = true
  return { g: body, coat: wear(coat, 'iCol') }
}
function freeze(pose) {
  const bones = newBones(),
    v = V(),
    { corners, rows } = plainModel()
  place(joints(pose), bones)
  const spot = (p, m) => v.fromArray(p).applyMatrix4(m).toArray(),
    turn = (p, m) => v.fromArray(p).transformDirection(m).toArray()
  return {
    g: geometry(
      corners.map((c) => ({ p: spot(c.p, bones[c.col[3]]), n: V(...turn(c.n.toArray(), bones[c.col[3]])), col: c.col })),
    ),
    coat: fromRows(
      rows.map((r) => [
        ...spot(r, bones[r[13]]),
        r[3],
        ...turn(r.slice(4, 7), bones[r[13]]),
        ...turn(r.slice(7, 10), bones[r[13]]),
        ...r.slice(10),
      ]),
    ),
  }
}
const MIDDLE = 0.75 // how high above the skis the middle of a gathered body is, which a flip goes round
// Stands a skier on the snow, facing `yaw` and tipped over by `roll`. In the air, `flip` is how many radians they are into a back
// flip, and `spin` how far round to the left if `yaw` does not say so already. A flip of someone who is tipped over goes round on a
// slant, which is what makes a cork.
export function stand(o, p, n, yaw, roll = 0, { flip = 0, spin = 0 } = {}) {
  yaw += spin
  const f = V(Math.sin(yaw), 0, Math.cos(yaw))
  f.addScaledVector(n, -f.dot(n)).normalize()
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, f), n, f))
  o.rotateZ(roll)
  o.position.copy(p)
  if (!flip) return
  o.position.add(V(0, MIDDLE, 0).applyQuaternion(o.quaternion))
  o.rotateX(-flip)
  o.position.add(V(0, -MIDDLE, 0).applyQuaternion(o.quaternion))
}

// A fall: loose points joined by sticks. The skis come off and slide away by themselves.
export function ragdoll(o, vel, world, falling = false, tumble = 0) {
  o.updateMatrix()
  const J = o.J || joints({}),
    at = (v) => v.clone().applyMatrix4(o.matrix)
  const pts = [],
    add = (v, r = 0.09) => {
      const p = at(v)
      p.y = Math.max(p.y, world.height(p.x, p.z) + r) // or the snow would shoot out whatever is under it
      pts.push({ p, o: p.clone(), was: p.clone(), at: p.clone(), r })
      return pts.length - 1
    }
  const hip = add(J.hip, 0.16),
    chest = add(J.chest, 0.16),
    head = add(J.head, 0.13)
  const limb = SIDES.map((s, i) => ({
    sh: add(J.shoulder[i]),
    hs: add(J.hipSide[i]),
    knee: add(J.knee[i]),
    foot: add(J.foot[i]),
    elbow: add(J.elbow[i], 0.06),
    hand: add(J.hand[i], 0.06),
    tip: add(J.tip[i], 0.02),
  }))
  const skis = SIDES.map((s, i) => [
    add(V(J.foot[i].x, 0.06, J.foot[i].z - 0.7), 0.03),
    add(V(J.foot[i].x, 0.06, J.foot[i].z + 1), 0.03),
  ])
  const sticks = [],
    stick = (a, b, min) => sticks.push([a, b, pts[a].p.distanceTo(pts[b].p), min])
  stick(hip, chest)
  stick(chest, head)
  stick(hip, head)
  for (const l of limb) {
    stick(l.sh, chest)
    stick(l.sh, hip)
    stick(l.sh, head)
    stick(l.hs, hip)
    stick(l.hs, chest)
    stick(l.hs, l.knee)
    stick(l.knee, l.foot)
    stick(l.sh, l.elbow)
    stick(l.elbow, l.hand)
    stick(l.hand, l.tip)
    sticks.push([l.hs, l.foot, 0.42, true], [chest, l.knee, 0.35, true], [l.sh, l.hand, 0.2, true])
  }
  stick(limb[0].sh, limb[1].sh)
  stick(limb[0].hs, limb[1].hs)
  stick(limb[0].sh, limb[1].hs)
  stick(limb[1].sh, limb[0].hs)
  sticks.push([limb[0].knee, limb[1].knee, 0.17, true], [limb[0].foot, limb[1].foot, 0.17, true])
  for (const [a, b] of skis) stick(a, b)
  // Whatever stopped the skis did not stop the head, so the top is thrown forward.
  const base = o.position.y,
    spin = V(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(3)
  spin.addScaledVector(V(1, 0, 0).applyQuaternion(o.quaternion), -tumble * 0.6)
  pts.forEach((q, i) => {
    const ski = i >= pts.length - 4,
      u = vel.clone().multiplyScalar(ski ? 0.75 : 0.55 + 0.4 * Math.max(0, q.p.y - base))
    if (falling) u.copy(vel)
    else u.y += ski ? 1.5 + Math.random() : 2
    if (!ski) u.add(V().crossVectors(spin, q.p.clone().sub(o.position)))
    q.o.addScaledVector(u, -1 / 120)
  })
  const d = V()
  const doll = {
    hip: pts[hip].p,
    seen: pts[hip].at, // where it was drawn last
    age: 0,
    speed: 9,
    flail: falling, // whether the arms and legs beat the air, until the ground comes
    since: 0, // seconds since the first knock
    still: 0, // seconds that they have been lying still
    step(dt) {
      doll.age += dt
      if (doll.flail) {
        // The hands go round and the feet run, each in its own time, and what they push against is the body.
        const t = doll.age * 13,
          up = d.subVectors(pts[chest].p, pts[hip].p).normalize().clone(),
          side = pts[limb[1].sh].p.clone().sub(pts[limb[0].sh].p).normalize(),
          front = V().crossVectors(side, up),
          push = V()
        limb.forEach((l, i) => {
          for (const [k, turn, much] of [
            [l.hand, t + i * 2.4, 150],
            [l.foot, t * 0.8 + i * Math.PI, 110],
          ]) {
            push.copy(front).multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn))
            if (k === l.hand) push.addScaledVector(side, i ? 0.5 : -0.5).addScaledVector(up, 0.4)
            push.multiplyScalar(much * dt * dt)
            pts[k].p.add(push)
            pts[chest].p.addScaledVector(push, -0.5)
            pts[hip].p.addScaledVector(push, -0.5)
          }
        })
      } else doll.since += dt
      const steep = pitch(world.height, pts[hip].p.x, pts[hip].p.z) > ROCK * 0.85
      for (const q of pts) {
        const vx = q.p.x - q.o.x,
          vy = q.p.y - q.o.y,
          vz = q.p.z - q.o.z
        q.o.copy(q.p)
        q.was.copy(q.p)
        q.p.x += vx * 0.9992
        q.p.y += vy * 0.9992 - 9.81 * dt * dt
        q.p.z += vz * 0.9992
      }
      for (let k = 0; k < 6; k++)
        for (const [a, b, l, min] of sticks) {
          const A = pts[a].p,
            B = pts[b].p
          d.subVectors(B, A)
          const m = d.length() || 1e-4
          if (min && m > l) continue
          d.multiplyScalar((0.5 * (m - l)) / m)
          A.add(d)
          B.sub(d)
        }
      for (const q of pts) {
        world.wall(q.p, 0.12)
        const y = world.height(q.p.x, q.p.z) + q.r
        if (q.p.y < y) {
          q.p.y = y
          doll.flail = false
          const grip = q.r < 0.04 || steep ? 0.994 : 0.972 // there is nothing to hold on to on rock
          q.o.x = q.p.x - (q.p.x - q.o.x) * grip
          q.o.z = q.p.z - (q.p.z - q.o.z) * grip
          q.o.y = q.p.y - (q.p.y - q.o.y) * 0.4
        }
      }
      doll.speed = pts[hip].p.distanceTo(pts[hip].o) / dt
      doll.still = doll.speed < 0.6 ? doll.still + dt : 0
    },
    // It falls in fixed steps, and is drawn as far between the last two of them as `part` says, or a fast screen would show the steps.
    draw(part = 1) {
      for (const q of pts) q.at.lerpVectors(q.was, q.p, part)
      o.position.set(0, 0, 0)
      o.quaternion.identity()
      const P = (i) => pts[i].at,
        across = P(limb[1].sh).clone().sub(P(limb[0].sh)),
        spine = P(chest).clone().sub(P(hip))
      const face = across.cross(spine).normalize()
      o.show({
        hip: P(hip),
        chest: P(chest),
        head: P(head),
        face,
        knee: limb.map((l) => P(l.knee)),
        foot: limb.map((l) => P(l.foot)),
        elbow: limb.map((l) => P(l.elbow)),
        hand: limb.map((l) => P(l.hand)),
        tip: limb.map((l) => P(l.tip)),
        shoulder: limb.map((l) => P(l.sh)),
        hipSide: limb.map((l) => P(l.hs)),
        skiAt: skis.map(([a, b]) => P(a).clone().lerp(P(b), 0.41)),
        skiDir: skis.map(([a, b]) => P(b).clone().sub(P(a)).normalize()),
        skiUp: SIDES.map(() => UP),
      })
    },
  }
  return doll
}
// How far the body is turned from the skis so that it keeps facing along `hill`, for skis that point along `yaw`.
export function facing(yaw, hill) {
  const a = Math.atan2(Math.sin(yaw - hill), Math.cos(yaw - hill)),
    uphill = clamp((Math.abs(a) - 1.9) / 0.6, 0, 1) // someone who is climbing looks where they are going
  return clamp(a * 0.8, -1.2, 1.2) * (1 - uphill)
}
