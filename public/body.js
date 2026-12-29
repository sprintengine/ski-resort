// The shape of a rider: what a body is made of, and the skis, the board or the sledge under it. Only geometry comes from here.
// How it is lit is in cloth.js, and where its parts are is in riders.js.
import * as THREE from 'three'
import { DYES } from './loadout.js'
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const bell = (v, wide) => Math.exp(-((v / wide) ** 2))
const TAU = Math.PI * 2,
  SIDES = [-1, 1]
const [JACKET, LEGS, HAT, SKI, PACK, TRIM, BLACK, METAL, LENS, , POLE, BOOTS, GLOVES, STRAP, SKIN, WOOL] = DYES.keys()

// The parts of the body that move by themselves. Each has its own space, which begins at the joint that it hangs from,
// with y along the part and z to the front. The last seven are there twice, once for each side.
export const [HIPS, TORSO, HEAD, THIGH, SHIN, BOOT, RUNNER, UPPER, FORE, HAND] = Array(10).keys()
const SIDED = 7
export const bone = (part, side) => (part < THIGH ? part : part + side * SIDED)
export const BONES = bone(HAND, 1) + 1

/* ---------- the shapes ---------- */
// Everything is a skin over a grid of points, kept as { p, n, light, ix }: places, normals, how much light reaches each of them, and
// triangles. `at(u, v)` gives a point and, as an option, that light from 0 to 1. `us` are the places along the skin, and it closes up
// round v unless it is `open`. `from` is a point behind an open skin.
function skin(us, nv, at, { open, from } = {}) {
  const across = open ? nv + 1 : nv,
    count = us.length * across,
    p = new Float32Array(count * 3),
    n = new Float32Array(count * 3),
    light = new Float32Array(count),
    ix = [],
    mid = [0, 0, 0]
  us.forEach((u, i) => {
    for (let j = 0; j < across; j++) {
      const k = i * across + j,
        q = at(u, j / nv)
      p.set(q.slice(0, 3), k * 3)
      light[k] = q[3] ?? 1
      for (let c = 0; c < 3; c++) mid[c] += q[c] / count
    }
  })
  const eye = from || mid
  let out = 0
  const face = (a, b, c) => {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [a, b, c].flatMap((k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]),
      x = (by - ay) * (cz - az) - (bz - az) * (cy - ay),
      y = (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
      z = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (x * x + y * y + z * z < 1e-15) return
    out += x * (ax - eye[0]) + y * (ay - eye[1]) + z * (az - eye[2])
    ix.push(a, b, c)
    for (const k of [a, b, c]) {
      n[k * 3] += x
      n[k * 3 + 1] += y
      n[k * 3 + 2] += z
    }
  }
  for (let i = 0; i < us.length - 1; i++)
    for (let j = 0; j < nv; j++) {
      const j2 = (j + 1) % across,
        [a, b, c, d] = [i * across + j, (i + 1) * across + j, (i + 1) * across + j2, i * across + j2]
      face(a, b, c)
      face(a, c, d)
    }
  // Where a whole row is one point, such as the end of a limb, the point has one normal.
  for (let i = 0; i < us.length; i++) {
    const a = i * across * 3
    let wide = 0
    for (let j = 1; j < across; j++) for (let c = 0; c < 3; c++) wide = Math.max(wide, Math.abs(p[a + j * 3 + c] - p[a + c]))
    if (wide > 1e-5) continue
    for (let c = 0; c < 3; c++) {
      let sum = 0
      for (let j = 0; j < across; j++) sum += n[a + j * 3 + c]
      for (let j = 0; j < across; j++) n[a + j * 3 + c] = sum
    }
  }
  const way = Math.sign(out) || 1
  for (let k = 0; k < count; k++) {
    const l = (Math.hypot(n[k * 3], n[k * 3 + 1], n[k * 3 + 2]) || 1) * way
    for (let c = 0; c < 3; c++) n[k * 3 + c] /= l
  }
  if (way < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]
  return { p, n, light, ix }
}
const even = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)
// A smooth way through some points of any size, as `n` + 1 points that are evenly far apart.
function flowing(keys, n) {
  const size = keys[0].length,
    far = (a, b) => Math.hypot(...a.map((v, i) => (v - b[i]) * (i ? 0.8 : 1))),
    t = [0]
  for (let i = 1; i < keys.length; i++) t.push(t[i - 1] + Math.max(1e-4, far(keys[i], keys[i - 1])))
  // The slope at each point is the least of its two sides, so that the line never swings out past a point.
  const slope = (i, c) => {
    if (!i || i === keys.length - 1) return 0
    const a = (keys[i][c] - keys[i - 1][c]) / (t[i] - t[i - 1]),
      b = (keys[i + 1][c] - keys[i][c]) / (t[i + 1] - t[i])
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return even(n).map((f) => {
    const s = f * t.at(-1)
    let i = 0
    while (i < keys.length - 2 && t[i + 1] < s) i++
    const h = t[i + 1] - t[i],
      u = clamp((s - t[i]) / h, 0, 1),
      [u2, u3] = [u * u, u * u * u]
    return Array.from(
      { length: size },
      (_, c) =>
        (2 * u3 - 3 * u2 + 1) * keys[i][c] +
        (u3 - 2 * u2 + u) * h * slope(i, c) +
        (3 * u2 - 2 * u3) * keys[i + 1][c] +
        (u3 - u2) * h * slope(i + 1, c),
    )
  })
}
// A shape with a round section. `keys` are [y, half width, half depth, middle in z]. `lie` lays it down along z.
function loft(keys, { rows = 16, round = 20, square = 2, more, lie } = {}) {
  const line = flowing(
    keys.map((k) => [k[0], k[1], k[2], k[3] || 0]),
    rows,
  )
  return skin(line, round, ([y, w, d, z], v) => {
    const a = v * TAU,
      x = Math.sin(a),
      c = Math.cos(a),
      r = (Math.abs(x) ** square + Math.abs(c) ** square) ** (-1 / square),
      [extra, light] = w > 0.015 && more ? more(y, a) : [0, 1],
      p = [x * r * (w + extra), y, c * r * (d + extra) + z]
    return lie ? [p[0], p[2], p[1], light] : [...p, light]
  })
}
// A soft box, which is squarer the higher `hard` is.
const blob = (x, y, z, w, h, d, { hard = 3, tilt = 0, turn = 0, rows = 8, round = 16 } = {}) => {
  const [c, s, ct, st] = [Math.cos(tilt), Math.sin(tilt), Math.cos(turn), Math.sin(turn)]
  return skin(even(rows), round, (u, v) => {
    const e = (u - 0.5) * Math.PI,
      q = [Math.cos(e) * Math.sin(v * TAU), Math.sin(e), Math.cos(e) * Math.cos(v * TAU)],
      r = (Math.abs(q[0]) ** hard + Math.abs(q[1]) ** hard + Math.abs(q[2]) ** hard) ** (-1 / hard),
      [X, Y, Z] = [q[0] * r * w, q[1] * r * h, q[2] * r * d],
      Z2 = Y * s + Z * c
    return [x + X * ct + Z2 * st, y + Y * c - Z * s, z - X * st + Z2 * ct]
  })
}
// A round tube through places, each [x, y, z, radius], with round ends. `flat` squeezes it along the way that `out(p)` points, which
// makes a strap of it.
function tube(path, { rows = 14, round = 8, flat = 1, out } = {}) {
  const line = flowing(path, 60),
    [t, a, b] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    us = [0, 0.012, 0.05, ...even(rows).slice(1, -1), 0.95, 0.988, 1]
  a.set(0.3, 1, 0.2)
  const rings = us.map((u) => {
    const i = Math.min(59, Math.floor(u * 60)),
      p = line[i].map((v, c) => mix(v, line[i + 1][c], u * 60 - i)),
      [from, to] = [line[Math.max(0, i - 1)], line[Math.min(60, i + 2)]]
    t.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize()
    if (out) a.set(...out(p))
    a.addScaledVector(t, -a.dot(t)).normalize()
    b.crossVectors(t, a)
    const e = Math.min(u, 1 - u)
    return { p, a: a.toArray(), b: b.toArray(), r: p[3] * (e < 0.001 ? 0 : e < 0.02 ? 0.6 : e < 0.06 ? 0.92 : 1) }
  })
  return skin([...rings.keys()], round, (i, v) => {
    const { p, a, b, r } = rings[i],
      c = Math.cos(v * TAU),
      s = Math.sin(v * TAU),
      q = (k) => (flat < 1 ? Math.sign(k) * Math.abs(k) ** 0.65 : k)
    return [0, 1, 2].map((k) => p[k] + (a[k] * q(c) * flat + b[k] * q(s)) * r)
  })
}
// The round end of a limb, so that it meets the next part whichever way the joint is bent. `way` is 1 where the limb begins.
const cap = (y, r, way) =>
  [0, 0.35, 0.7, 1.1].map((a) => [y - way * r * Math.cos(a), r * Math.sin(a), r * Math.sin(a)]).sort((a, b) => (a[0] - b[0]) * way)

/* ---------- the body ---------- */
// The jacket: how wide and how deep it is at each height above the hips. The bag and its straps lie on it.
const COAT = [
  [-0.105, 0.14, 0.112, 0],
  [-0.13, 0.168, 0.134, 0.003],
  [-0.137, 0.178, 0.145, 0.004],
  [-0.128, 0.185, 0.152, 0.004],
  [-0.07, 0.184, 0.15, 0.004],
  [0.05, 0.173, 0.139, 0.004],
  [0.18, 0.182, 0.14, 0.003],
  [0.3, 0.202, 0.146, 0.001],
  [0.4, 0.212, 0.14, -0.004],
  [0.46, 0.194, 0.124, -0.008],
  [0.505, 0.134, 0.1, -0.008],
  [0.54, 0.09, 0.084, -0.004],
  [0.55, 0.05, 0.05, 0],
]
const COATED = 2.35,
  coatLine = flowing(COAT, 200)
// A place on the jacket, `a` round from the front, and `out` metres off it.
function onCoat(y, a, out = 0) {
  const [, w, d, z] = coatLine.reduce((best, k) => (k[0] < -0.12 || Math.abs(k[0] - y) > Math.abs(best[0] - y) ? best : k)),
    x = Math.sin(a),
    c = Math.cos(a),
    r = (Math.abs(x) ** COATED + Math.abs(c) ** COATED) ** (-1 / COATED)
  return [x * r * (w + out), y, c * r * (d + out) + z]
}
// The front of the hem is higher, where the legs come out.
const hem = (y, z) => y + 0.05 * smooth(0.1, -0.13, y) * smooth(-0.02, 0.13, z)
// Below the waist the jacket goes with the hips, and above it with the chest.
const waist = ([, y]) => smooth(-0.07, 0.15, y)
// Cloth hangs in folds that can be seen against the snow behind it: waves round the limb, which run up to one side and are deeper the more of it there
// is. `rings` are [where they begin, where they end, how far they lie apart, how deep they are], all in metres.
const folded = (rings, seed) => (y, a) => {
  let out = 0
  for (const [from, to, apart, deep] of rings) {
    const much = smooth(from, from + 0.05, y) * smooth(to, to - 0.05, y)
    if (much) out += much * deep * (Math.sin((y / apart) * TAU + 1.3 * Math.sin(a + seed) + seed) * (0.65 + 0.35 * Math.sin(2 * a + seed * 2)) - 0.1)
  }
  return [out, 1 + 9 * Math.min(0, out)]
}
// A sleeve or a leg is one tube over two parts. It belongs to the lower one, and this is how much it goes with the upper one.
const bent = ([, y]) => 1 - smooth(-0.1, 0.1, y)

// How far the front of the face stands out, from the chin to the bridge of the nose.
function face(y, a) {
  const [, w, d] = [
      [-0.14, 0.03, 0.05],
      [-0.128, 0.052, 0.084],
      [-0.108, 0.07, 0.105],
      [-0.08, 0.082, 0.112],
      [-0.045, 0.09, 0.115],
      [0, 0.094, 0.114],
      [0.05, 0.095, 0.112],
    ].reduce((best, k, i, all) => {
      const next = all[i + 1]
      return next && y >= k[0] ? k.map((v, c) => mix(v, next[c], clamp((y - k[0]) / (next[0] - k[0]), 0, 1))) : best
    }),
    x = Math.sin(a) * w,
    nose = bell(x, 0.0145) * (0.031 * bell(y + 0.044, 0.017) + 0.022 * smooth(-0.04, -0.01, y)) + 0.007 * bell(Math.abs(x) - 0.014, 0.008) * bell(y + 0.05, 0.01),
    lips = bell(x, 0.024) * (0.0075 * bell(y + 0.077, 0.0065) + 0.0085 * bell(y + 0.091, 0.007) - 0.003 * bell(y + 0.084, 0.0025)),
    chin = 0.009 * bell(x, 0.025) * bell(y + 0.119, 0.012),
    cheek = 0.006 * bell(Math.abs(x) - 0.052, 0.022) * bell(y + 0.05, 0.022)
  return [x, y, Math.cos(a) * d + nose + lips + chin + cheek]
}
// The shell of the helmet, `e` down from its top and `a` round from the front.
const SHELL = [0.139, 0.15, 0.163]
const shell = (e, a, out = 0) => {
  const [x, y, z] = [Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a)],
    r = (Math.abs(x) ** 2.25 + Math.abs(y) ** 2.25 + Math.abs(z) ** 2.25) ** (-1 / 2.25),
    ridge = 0.004 * bell(x, 0.12) * smooth(-0.2, 0.5, y)
  return [x * r * (SHELL[0] + out), y * r * (SHELL[1] + out + ridge) + 0.012, z * r * (SHELL[2] + out) - 0.008]
}
// How far down it reaches: over the goggles in front, and to the ears and the neck behind them.
const brow = (a) => {
  const b = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
  return mix(1.2, mix(1.7, 1.98, smooth(1.5, 2.3, b)), smooth(0.72, 1.12, b))
}
// A place on the front of the goggles, for x and y from -1 to 1. There is a notch in it for the nose.
const pane = (x, y, out = 0) => {
  const a = x * 0.79,
    r = 0.157 + out
  return [Math.sin(a) * r * 0.97, 0.017 + y * 0.052 + (y < 0 ? -y * 0.019 * bell(x, 0.25) : 0), Math.cos(a) * r + 0.004 - 0.012 * y * y]
}
const edge = (a, k = 1) => [Math.cos(a), Math.sin(a)].map((v) => Math.sign(v) * Math.abs(v) ** 0.6 * k)

// A whole rider as a list of parts. `fine` is 1 near by, and less for the ones further away. With a `hat` there is a woolly one instead of
// the helmet, and a `bare` face has no goggles.
export function model(fine, kind = 'ski', { hat = false, bare = false, under } = {}) {
  const near = fine === 1,
    parts = [],
    n = (rows, least = 3) => Math.max(least, Math.round(rows * (near ? 0.86 : fine))),
    grid = (rows, round, o) => ({ rows: n(rows), round: n(round, 6), ...o })
  // `bind` says how much each corner goes with the part above it, from 0 to 1.
  // What is `thin` would fall in on itself in the plainer shapes, which leave it as it is.
  // Seen from afar the clothes are a little tighter, which saves a whole row of corners.
  const snug = (keys) => (near ? keys : keys.map(([y, w, d, z]) => [y, w * 0.92, d * 0.9, z]))
  const put = (part, dye, shape, { side, bind, thin } = {}) => {
    for (const s of part < THIGH ? [0] : side === undefined ? [0, 1] : [side]) parts.push({ ...shape, dye, bone: bone(part, s), bind, thin })
  }
  const both = (make) => SIDES.forEach((s, side) => make(s, side))
  const only = (make) => near && make()

  // The trousers: a seat under the jacket, and a tube for each leg, which is wide over the boot.
  put(
    HIPS,
    LEGS,
    loft(
      [
        [-0.165, 0, 0],
        [-0.155, 0.075, 0.06],
        [-0.11, 0.145, 0.115],
        [-0.05, 0.148, 0.112],
        [0.0, 0.11, 0.075],
        [0.01, 0, 0],
      ],
      grid(10, 22, { square: 2.3 }),
    ),
  )
  put(
    SHIN,
    LEGS,
    loft(
      snug([
        ...cap(-0.46, 0.09, 1),
        [-0.46, 0.09, 0.095],
        [-0.36, 0.094, 0.102, 0.002],
        [-0.2, 0.094, 0.103, 0.003],
        [-0.06, 0.086, 0.097, 0.005],
        [0, 0.083, 0.095, 0.005],
        [0.08, 0.081, 0.092, -0.002],
        [0.18, 0.087, 0.1, -0.007],
        [0.28, 0.096, 0.111, -0.006],
        [0.36, 0.1, 0.119, -0.002],
        [0.385, 0.098, 0.117, 0],
        [0.385, 0.086, 0.1, 0],
        [0.35, 0.068, 0.076, -0.002],
      ]),
      grid(near ? 40 : 34, near ? 22 : 26, { square: 2.15, more: near ? folded([[0.1, 0.37, 0.085, 0.0075], [-0.16, 0.1, 0.075, 0.0045], [-0.26, -0.12, 0.13, 0.004]], 0.6) : undefined }),
    ),
    { bind: bent },
  )

  // The boots: a shell with a thick sole that stands on the bindings, and a cuff that bends over it at the ankle.
  put(
    BOOT,
    BOOTS,
    loft(
      [
        [-0.122, 0, 0, -0.02],
        [-0.118, 0.032, 0.032, -0.026],
        [-0.095, 0.047, 0.044, -0.018],
        [-0.04, 0.053, 0.056, -0.006],
        [0.03, 0.054, 0.066, 0.002],
        [0.1, 0.054, 0.05, -0.016],
        [0.15, 0.052, 0.04, -0.026],
        [0.185, 0.044, 0.033, -0.031],
        [0.203, 0.028, 0.022, -0.036],
        [0.208, 0, 0, -0.038],
      ],
      grid(18, 20, { square: 2.7, lie: true }),
    ),
  )
  put(BOOT, BLACK, blob(0, -0.066, 0.042, 0.05, 0.012, 0.168, { hard: 5, rows: n(6), round: n(20, 8) }))
  put(
    SHIN,
    BOOTS,
    loft(
      [
        [0.29, 0.03, 0.03],
        [0.295, 0.055, 0.062, -0.002],
        [0.32, 0.061, 0.071, -0.002],
        [0.39, 0.062, 0.077, -0.003],
        [0.44, 0.0615, 0.081, -0.006],
        [0.475, 0.058, 0.078, -0.007],
        [0.497, 0.046, 0.062, -0.006],
        [0.5, 0, 0],
      ],
      grid(14, 20, { square: 2.3 }),
    ),
  )
  only(() =>
    both((s, side) => {
      // Four buckles, which close on the outside of the boot.
      for (const [part, y, z, tilt, w] of [
        [SHIN, 0.37, 0.071, 1.57, 0.03],
        [SHIN, 0.425, 0.074, 1.57, 0.03],
        [BOOT, 0.052, 0.068, 0.42, 0.028],
        [BOOT, 0.026, 0.115, 0.34, 0.026],
      ]) {
        const x = s * 0.02,
          [up, out] = part === BOOT ? [0.006, 0.002] : [0, 0.007]
        put(part, METAL, blob(x, y, z, w, 0.006, 0.009, { hard: 5, tilt, turn: s * 0.25, rows: 5, round: 12 }), { side })
        put(part, BLACK, blob(x + s * 0.02, y + up, z + out - 0.004, 0.012, 0.007, 0.012, { hard: 5, tilt, turn: s * 0.35, rows: 5, round: 10 }), { side })
      }
      put(SHIN, BLACK, tube(Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.064, 0.327, Math.cos((i / 12) * TAU) * 0.073 - 0.002, 0.016]), { rows: 20, round: 6, flat: 0.25, out: ([x, , z]) => [x, 0, z] }), { side })
    }),
  )
  UNDER[kind]({ put, near, n, grid, only, under })

  // It hangs in folds over the hips and under the arms.
  const hangs = folded([[-0.12, 0.13, 0.095, 0.0065], [0.08, 0.36, 0.15, 0.0045]], 1.3)
  // The jacket, with its hem, its collar, and a hood that lies rolled up behind the neck.
  put(
    HIPS,
    JACKET,
    skin(flowing(COAT, n(40)), n(48), ([y, w, d, z], v) => {
      const a = v * TAU,
        x = Math.sin(a),
        c = Math.cos(a),
        r = (Math.abs(x) ** COATED + Math.abs(c) ** COATED) ** (-1 / COATED),
        // It is pulled in a little by a cord above the hem, and is flatter over the back.
        full = 0.004 * bell(y - 0.0, 0.05) - 0.007 * bell(y + 0.098, 0.012) + (near ? hangs(y, a)[0] : 0),
        q = [x * r * (w + full), y, c * r * (d + full) + z]
      return [q[0], hem(y, q[2]), q[2], y < -0.1 && w < 0.17 ? 0.6 : 1] // the lining is dark
    }),
    { bind: waist },
  )
  put(
    TORSO,
    JACKET,
    skin(even(n(14, 5)), n(32, 12), (u, v) => {
      // Up the outside of the collar, over its edge, and down into the neck.
      const b = v * TAU,
        up = u < 0.55 ? u / 0.55 : 1 - (u - 0.55) / 0.45,
        inner = smooth(0.5, 0.68, u),
        out = 0.094 + 0.006 * Math.sin(up * Math.PI) - 0.017 * inner,
        y = 0.505 + up * (0.105 - 0.016 * Math.cos(b)) - 0.02 * Math.cos(b)
      return [Math.sin(b) * out * 1.02, y, Math.cos(b) * (out + 0.004) + 0.008 + 0.02 * up, 1 - 0.5 * smooth(0.6, 1, u)]
    }),
  )
  put(
    TORSO,
    JACKET,
    tube(
      Array.from({ length: 9 }, (_, i) => {
        const b = Math.PI * (0.42 + (1.16 * i) / 8),
          full = Math.sin((i / 8) * Math.PI)
        return [Math.sin(b) * (0.116 + 0.012 * full), 0.512 + 0.028 * full, Math.cos(b) * (0.108 + 0.02 * full) - 0.002, 0.018 + 0.022 * full]
      }),
      grid(14, 14),
    ),
  )
  put(
    TORSO,
    TRIM,
    loft(
      [
        [0.52, 0.07, 0.07, 0.006],
        [0.56, 0.078, 0.08, 0.012],
        [0.62, 0.076, 0.08, 0.022],
        [0.65, 0.05, 0.05, 0.026],
      ],
      grid(8, 20),
    ),
  )
  // The sleeves get narrower down to the cuffs.
  put(
    FORE,
    JACKET,
    loft(
      snug([
        ...cap(-0.3, 0.085, 1),
        [-0.3, 0.084, 0.088],
        [-0.22, 0.079, 0.084],
        [-0.1, 0.071, 0.075, -0.002],
        [0, 0.068, 0.073, -0.005],
        [0.08, 0.066, 0.069, -0.002],
        [0.16, 0.06, 0.062],
        [0.2, 0.052, 0.053],
        [0.21, 0.04, 0.04],
      ]),
      grid(near ? 29 : 28, near ? 22 : 24, { more: near ? folded([[-0.12, 0.2, 0.062, 0.0055], [-0.28, -0.06, 0.1, 0.0035]], 2.1) : undefined }),
    ),
    { bind: bent },
  )

  // The gloves: a cuff over the sleeve, a palm behind the grip, and four fingers and a thumb that close round it.
  put(
    FORE,
    GLOVES,
    loft(
      [
        [0.172, 0.05, 0.05],
        [0.17, 0.062, 0.062],
        [0.178, 0.0645, 0.0645],
        [0.21, 0.061, 0.061],
        [0.235, 0.052, 0.053],
        [0.255, 0.043, 0.046],
        [0.28, 0.038, 0.042],
        [0.31, 0.03, 0.032],
        [0.32, 0, 0],
      ],
      grid(16, 20),
    ),
  )
  only(() => put(FORE, BLACK, tube(Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.045, 0.252, Math.cos((i / 12) * TAU) * 0.048, 0.011]), { rows: 18, round: 6, flat: 0.3, out: ([x, , z]) => [x, 0, z] })))
  put(HAND, GLOVES, blob(0, 0.002, -0.031, 0.037, 0.052, 0.029, { hard: 2.5, rows: n(9, 5), round: n(18, 8) }))
  both((s, side) => {
    for (let k = 0; k < 4; k++) {
      const y = -0.039 + k * 0.026,
        r = [0.035, 0.038, 0.037, 0.033][k]
      if (near)
        put(
          HAND,
          GLOVES,
          tube(
            Array.from({ length: 8 }, (_, i) => {
              const a = -0.35 - i * 0.6
              return [-s * Math.cos(a) * r, y + 0.0015 * i, -Math.sin(a) * r - 0.01, 0.0158 - i * 0.0006]
            }),
            { rows: 9, round: 8 },
          ),
          { side },
        )
    }
    if (!near) put(HAND, GLOVES, blob(0, 0, 0.012, 0.045, 0.053, 0.034, { hard: 2.5, rows: 4, round: 8 }), { side })
    const thumb = [
      [s * 0.03, 0.0, -0.045, 0.02],
      [s * 0.039, -0.03, -0.022, 0.0185],
      [s * 0.031, -0.05, 0.006, 0.017],
      [s * 0.012, -0.056, 0.027, 0.0145],
    ]
    put(HAND, GLOVES, tube(thumb, near ? { rows: 7, round: 8 } : { rows: 2, round: 5 }), { side })
  })

  // The bag: a body with a lid, a pocket and two straps round it, and what it hangs from.
  const bag = (x, y, z, w, h, d, hard, rows, round) => put(TORSO, PACK, blob(x, y, z, w, h, d, { hard, rows: n(rows, 4), round: n(round, 8), tilt: -0.05 }))
  bag(0, 0.225, -0.212, 0.132, 0.19, 0.074, 3.1, 14, 26)
  bag(0, 0.386, -0.206, 0.124, 0.05, 0.082, 2.8, 9, 22)
  bag(0, 0.142, -0.277, 0.1, 0.092, 0.03, 3.2, 9, 20)
  both((s) => {
    only(() => {
      put(TORSO, PACK, blob(s * 0.13, 0.12, -0.205, 0.02, 0.062, 0.046, { hard: 2.6 }))
      put(TORSO, BLACK, tube([[s * 0.06, 0.425, -0.262, 0.011], [s * 0.061, 0.385, -0.289, 0.011], [s * 0.062, 0.32, -0.289, 0.011], [s * 0.062, 0.235, -0.292, 0.011]], { rows: 9, round: 6, flat: 0.25, out: () => [0, 0.3, -1] }))
      put(TORSO, METAL, blob(s * 0.062, 0.318, -0.293, 0.014, 0.009, 0.005, { hard: 4, rows: 4, round: 10 }))
    })
    const strap = [
      [0.445, 2.45, 0.004],
      [0.5, 2.15, 0.014],
      [0.527, 1.65, 0.014],
      [0.5, 0.92, 0.012],
      [0.44, 0.74, 0.01],
      [0.34, 0.68, 0.01],
      [0.24, 0.76, 0.013],
      [0.18, 1.0, 0.016],
      [0.14, 1.5, 0.016],
      [0.12, 2.0, 0.015],
    ].map(([y, a, out], i) => [...onCoat(y, s * a, out), i > 0 && i < 6 ? 0.027 : i === 6 ? 0.022 : 0.012])
    strap.push([s * 0.128, 0.115, -0.165, 0.012], [s * 0.1, 0.115, -0.2, 0.012]) // and back to the bag
    put(HIPS, PACK, tube(strap, { ...grid(30, 8), flat: 0.34, out: ([x, y, z]) => [x, Math.max(0, y - 0.42) * 2.4, z] }), { bind: waist })
  })
  only(() => {
    // One more strap across the chest, with a clip.
    const [y, wide] = [0.35, 0.66]
    put(TORSO, BLACK, tube([-1, -0.5, 0, 0.5, 1].map((f) => [...onCoat(y, f * wide, 0.014), 0.0085]), { rows: 12, round: 6, flat: 0.3, out: ([x, , z]) => [x, 0, z] }))
    const [x, , z] = onCoat(y, 0.0, 0.017)
    put(TORSO, METAL, blob(x, y, z, 0.017, 0.011, 0.005, { hard: 4, rows: 5, round: 12 }))
  })

  // The head: a face, a helmet with soft pads over the ears, and goggles with a band that goes all the way round.
  const across = (from, to, all, thick = 1) => even(all).map((f) => mix(from, to, f < 0.5 ? 0.5 - 0.5 * (1 - 2 * f) ** thick : 0.5 + 0.5 * (2 * f - 1) ** thick))
  const az = across(-1.75, 1.75, n(40, 10), 1.7)
  put(
    HEAD,
    SKIN,
    skin(even(n(34, 8)), az.length - 1, (u, v) => face(mix(-0.14, 0.05, u), az[Math.round(v * (az.length - 1))]), { open: true, from: [0, -0.04, 0] }),
  )
  if (hat) woolly({ put, near, n, only, both }, bare)
  else put(
    HEAD,
    HAT,
    skin(near ? [...even(16).map((u) => u * 0.96), 0.985, 1, 1.001, 1.002] : [0, 0.25, 0.5, 0.75, 1, 1.001], n(44, 14), (u, v) => {
      // The edge is thick, and turns in over the forehead.
      const a = v * TAU,
        e = brow(a) * Math.min(1, u),
        roll = near ? -0.004 * smooth(0.96, 1, u) : 0,
        p = shell(e, a, u > 1.0015 ? -0.03 : u > 1.0005 ? -0.014 : roll)
      return u > 1 ? [p[0], p[1] + 0.004, p[2], 0.45] : p
    }),
  )
  // What is warm round the neck goes up under the helmet at the back.
  put(
    HEAD,
    TRIM,
    loft(
      [
        [-0.2, 0.05, 0.05, -0.02],
        [-0.17, 0.074, 0.078, -0.014],
        [-0.1, 0.084, 0.09, -0.02],
        [-0.03, 0.1, 0.112, -0.028],
        [0.02, 0.1, 0.112, -0.028],
      ],
      grid(9, 22),
    ),
  )
  if (!hat)
    both((s) => {
      put(HEAD, BLACK, blob(s * 0.117, -0.042, -0.006, 0.026, 0.056, 0.047, { hard: 2.4, rows: n(9, 4), round: n(16, 8) }))
      only(() =>
        put(HEAD, BLACK, tube([[s * 0.118, -0.075, 0.012, 0.0075], [s * 0.098, -0.112, 0.04, 0.0075], [s * 0.055, -0.139, 0.075, 0.0075], [0, -0.146, 0.092, 0.0075]], { rows: 10, round: 6, flat: 0.35, out: ([x, y, z]) => [x, y + 0.06, z * 0.4] })),
      )
    })
  if (bare) return parts
  // The band goes under a hat, and over a helmet.
  if (!hat) put(
    HEAD,
    STRAP,
    skin(
      even(n(9, 4)),
      n(40, 14),
      (u, v) => {
        const a = u * TAU,
          b = mix(0.74, TAU - 0.74, v), // the goggles themselves are at the front
          up = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * 0.021,
          out = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * 0.005,
          e = Math.acos(clamp((up + 0.006) / 0.15, -1, 1)),
          p = shell(e, b, 0.003 + out)
        return p
      },
      { open: true, from: [0, 0.02, 0] },
    ),
  )
  if (!hat) only(() => put(HEAD, BLACK, blob(0, 0.017, -0.179, 0.022, 0.026, 0.006, { hard: 4, rows: 6, round: 14 })))
  // The frame, with a soft edge behind it that lies on the face.
  put(
    HEAD,
    STRAP,
    skin(even(n(40, 14)), n(9, 4), (u, v) => {
      const a = v * TAU,
        [x, y] = edge(u * TAU, 1.02 + 0.1 * Math.cos(a))
      return pane(x, y * (1 + 0.05 * Math.cos(a)), 0.0085 * Math.sin(a) - 0.001)
    }),
  )
  put(
    HEAD,
    BLACK,
    skin(
      even(n(3, 1)),
      n(40, 14),
      (u, v) => {
        const [x, y] = edge(v * TAU, 1.05 - 0.05 * u)
        return [...pane(x, y, -0.052 * u), 1 - 0.5 * u]
      },
      { from: [0, 0.017, 0.12] },
    ),
  )
  put(
    HEAD,
    LENS,
    skin(
      even(n(6, 2)),
      n(36, 14),
      (u, v) => {
        const [x, y] = edge(v * TAU, u)
        return pane(x, y, 0.005 * (1 - u * u))
      },
      { from: [0, 0, 0] },
    ),
  )
  return parts
}

// A hat that somebody has knitted: ribs that run up to a bobble, and an edge that is turned up. Without goggles there is a face under it.
function woolly({ put, near, n, only, both }, bare) {
  const RIBS = 22,
    rib = (a) => (near ? 0.5 + 0.5 * Math.cos(a * RIBS) : 0.5),
    // Over goggles it sits as a helmet does. Without them it is close to the head, and comes down to the brows and the ears.
    behind = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
    rim = (a) => (bare ? mix(1.31, mix(1.72, 1.98, smooth(1.6, 2.6, behind(a))), smooth(0.35, 1.5, behind(a))) : brow(a) + 0.02),
    slack = bare ? -0.021 : 0,
    round = near ? RIBS * 4 : n(44, 14),
    knit = (from, to, out, rows) =>
      skin(even(n(rows, 4)), round, (u, v) => {
        const a = v * TAU,
          e = mix(from, to(a), u),
          r = rib(a) * smooth(0.12, 0.5, e)
        return [...shell(e, a, slack + out(u) + 0.005 * r), 0.72 + 0.28 * r]
      })
  put(HEAD, WOOL, knit(0, rim, () => 0.004, 10))
  // The edge is folded over, so it is thick and round.
  put(
    HEAD,
    WOOL,
    skin(even(n(9, 5)), round, (u, v) => {
      const a = v * TAU,
        b = u * TAU,
        wide = 0.17 + 0.05 * smooth(0.8, 2, behind(a))
      return [...shell(rim(a) - wide * (0.5 - 0.5 * Math.cos(b)), a, slack + 0.009 + 0.011 * Math.sin(b) + 0.005 * rib(a)), 0.7 + 0.3 * rib(a)]
    }),
  )
  const [y, z, r] = [0.2 + slack, -0.014, 0.05]
  put(
    HEAD,
    GLOVES,
    skin(even(n(16, 6)), n(26, 8), (u, v) => {
      const e = u * Math.PI,
        a = v * TAU,
        tuft = near ? Math.sin(a * 9 + e * 7) * Math.sin(e * 11 - a * 4) * Math.sin(e) : 0,
        d = r * (1 + 0.09 * tuft)
      return [Math.sin(e) * Math.sin(a) * d, y + Math.cos(e) * d * 0.94, z + Math.sin(e) * Math.cos(a) * d, 0.85 + 0.15 * tuft]
    }),
  )
  if (!bare) return
  both((s) => {
    const [ex, ey] = [0.033, -0.003],
      ez = face(ey, Math.asin(ex / 0.094))[2]
    put(HEAD, BLACK, blob(s * ex, ey, ez - 0.001, 0.0085, 0.0115, 0.005, { hard: 2, rows: n(8, 4), round: n(14, 8), turn: s * 0.3 }))
    only(() => put(HEAD, METAL, blob(s * ex + 0.003, ey + 0.004, ez + 0.0035, 0.0022, 0.0026, 0.0014, { hard: 2, rows: 4, round: 8 })))
    only(() => put(HEAD, BLACK, tube([[s * 0.017, 0.026, 0.1165, 0.0022], [s * 0.034, 0.031, 0.1105, 0.0038], [s * 0.052, 0.025, 0.099, 0.002]], { rows: 8, round: 6 })))
  })
  only(() => put(HEAD, BOOTS, tube([[-0.02, -0.0815, 0.1125, 0.0009], [0, -0.0845, 0.1235, 0.0017], [0.02, -0.0815, 0.1125, 0.0009]], { rows: 9, round: 5 })))
}

/* ---------- what is under the feet ---------- */
const USUAL = 82 // the width of the skis that nearly everybody has, in millimetres
// The way along a runner and across it, as a flat top, two sides and a base.
function plank(put, { zs, wide, rise, low, high, dyes: [top, side, base], across, crown = 0, only }) {
  const at = { ...only, thin: true }
  const slab = (dye, a, b) => {
    for (const s of SIDES)
      put(RUNNER, dye, skin(zs, 1, (z, v) => [s * wide(z), rise(z) + mix(a, b, v), z, 0.9], { open: true, from: [-9 * s, 0, 0] }), at)
    for (const [z, back] of [
      [zs[0], 9],
      [zs.at(-1), -9],
    ])
      put(RUNNER, dye, skin([0, 1], 1, (u, v) => [(v * 2 - 1) * wide(z), rise(z) + mix(a, b, u), z, 0.9], { open: true, from: [0, 0, back] }), at)
  }
  put(RUNNER, top, skin(zs, across, (z, v) => [(v * 2 - 1) * wide(z), rise(z) + high + crown * (1 - (v * 2 - 1) ** 2), z], { open: true, from: [0, -9, 0] }), at)
  slab(side, mix(low, high, 0.3), high)
  slab(METAL, low, mix(low, high, 0.3))
  put(RUNNER, base, skin(zs, 1, (z, v) => [(v * 2 - 1) * wide(z), rise(z) + low, z, 0.8], { open: true, from: [0, 9, 0] }), at)
}
// How wide something is at a place, from a list of [place, width].
const widths = (list) => {
  const keys = list.map((k) => k[0])
  return (z) => {
    const i = Math.max(1, keys.findIndex((k) => k >= z) + (z > keys.at(-1) ? keys.length + 1 : 0))
    const [a, b] = [list[Math.min(i, list.length - 1) - 1], list[Math.min(i, list.length - 1)]]
    return mix(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]), 0, 1))
  }
}
const UNDER = {
  // Somebody who has come out of a door, and not down a mountain.
  foot() {},
  // Skis are narrow in the middle, and turn up at the tip.
  ski({ put, near, n, grid, only, under }) {
    plank(put, {
      zs: near
        ? [-0.76, -0.745, -0.72, -0.68, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.72, 0.8, 0.87, 0.92, 0.96, 0.99, 1.015, 1.03, 1.037]
        : [-0.76, -0.72, 0, 0.72, 0.88, 0.97, 1.037],
      wide: widths([
        [-0.76, 0.03],
        [-0.745, 0.045],
        [-0.72, 0.053],
        [-0.4, 0.049],
        [0, 0.043],
        [0.4, 0.049],
        [0.76, 0.06],
        [0.88, 0.056],
        [0.96, 0.042],
        [1.015, 0.022],
        [1.037, 0.006],
      ].map(([z, w]) => [z, (w * (under || USUAL)) / USUAL])),
      rise: (z) => 0.125 * (Math.max(0, z - 0.7) / 0.337) ** 2 + 0.022 * (Math.max(0, -0.67 - z) / 0.09) ** 2,
      low: -0.014,
      high: 0.013,
      dyes: [SKI, SKI, BLACK],
      across: near ? 4 : 2,
      crown: 0.004,
    })
    // The bindings: a plate, a toe with two arms, and a heel with its lever.
    put(RUNNER, BLACK, blob(0, 0.021, 0.04, 0.035, 0.007, 0.215, { hard: 6, rows: n(6), round: n(18, 8) }))
    put(RUNNER, BLACK, blob(0, 0.036, 0.245, 0.034, 0.02, 0.038, { hard: 3.2, rows: n(7, 4), round: n(14, 8) }))
    put(RUNNER, BLACK, blob(0, 0.046, -0.13, 0.036, 0.034, 0.042, { hard: 3.2, rows: n(7, 4), round: n(14, 8) }))
    only(() => {
      for (const s of SIDES) put(RUNNER, METAL, blob(s * 0.034, 0.046, 0.21, 0.007, 0.012, 0.024, { hard: 3, turn: -s * 0.3, rows: 5, round: 10 }))
      put(RUNNER, METAL, blob(0, 0.056, 0.248, 0.018, 0.003, 0.02, { hard: 4, rows: 4, round: 12 }))
      put(RUNNER, BLACK, blob(0, 0.098, -0.163, 0.017, 0.045, 0.009, { hard: 3.4, tilt: -0.4, rows: 6, round: 12 }))
      put(RUNNER, METAL, blob(0, 0.076, -0.115, 0.022, 0.004, 0.02, { hard: 4, tilt: 0.25, rows: 4, round: 12 }))
    })
    // The poles, with a grip that has a knob at its top, a strap and a small basket.
    put(HAND, POLE, loft([[0.05, 0.0098, 0.0098], [0.6, 0.0088, 0.0088], [1.06, 0.0062, 0.0062]], { rows: n(3, 1), round: n(9, 5) }), { thin: true })
    put(HAND, BLACK, loft([[-0.112, 0, 0], [-0.108, 0.017, 0.02, 0.003], [-0.09, 0.0215, 0.026, 0.004], [-0.076, 0.016, 0.018, 0.001], [-0.03, 0.0145, 0.016], [0.06, 0.0155, 0.0165], [0.085, 0.014, 0.014], [0.095, 0.0098, 0.0098]], grid(16, 12)))
    put(HAND, BLACK, loft([[1.0, 0.006, 0.006], [1.006, 0.03, 0.03], [1.012, 0.042, 0.042], [1.019, 0.041, 0.041], [1.024, 0.016, 0.016], [1.05, 0.0085, 0.0085]], grid(9, 18)))
    put(HAND, METAL, loft([[1.05, 0.007, 0.007], [1.095, 0.004, 0.004], [1.1, 0, 0]], grid(3, 8)))
    only(() =>
      SIDES.forEach((s, side) =>
        put(HAND, BLACK, tube([[0, -0.088, -0.012, 0.0085], [s * 0.012, -0.072, -0.05, 0.0085], [s * 0.012, -0.03, -0.082, 0.0085], [s * 0.004, 0.02, -0.078, 0.0085], [0, 0.05, -0.055, 0.0085]], { rows: 12, round: 6, flat: 0.25, out: ([x, y, z]) => [x, y, z] }), { side }),
      ),
    )
  },
  board({ put, near, n }) {
    const at = { side: 0 }
    plank(put, {
      zs: near ? Array.from({ length: 27 }, (_, i) => -0.78 * Math.cos((i / 26) * Math.PI)) : [-0.78, -0.73, -0.62, -0.3, 0.3, 0.62, 0.73, 0.78],
      wide: (z) => {
        const t = clamp((Math.abs(z) - 0.56) / 0.22, 0, 1)
        return (0.122 + 0.024 * (z / 0.6) ** 2) * Math.sqrt(Math.max(0.004, 1 - t * t))
      },
      rise: (z) => 0.085 * (Math.max(0, Math.abs(z) - 0.55) / 0.23) ** 2,
      low: -0.006,
      high: 0.008,
      dyes: [SKI, TRIM, TRIM],
      across: near ? 6 : 2,
      only: at,
    })
    // A binding for each foot, with a back to lean against and two straps over the boot. The toes point to -x.
    for (const s of SIDES) {
      put(RUNNER, BLACK, blob(0, 0.018, s * 0.26, 0.135, 0.012, 0.058, { hard: 5, rows: n(6), round: n(18, 8) }), at)
      put(RUNNER, BLACK, blob(0.112, 0.13, s * 0.26, 0.012, 0.115, 0.05, { hard: 3, tilt: 0, rows: n(9, 4), round: n(16, 8) }), at)
      if (near)
        for (const [x, y] of [
          [-0.075, 0.07],
          [0.03, 0.125],
        ])
          put(RUNNER, BLACK, tube([[x, 0.02, s * 0.26 - 0.062, 0.015], [x, y * 0.75, s * 0.26 - 0.055, 0.017], [x, y, s * 0.26, 0.019], [x, y * 0.75, s * 0.26 + 0.055, 0.017], [x, 0.02, s * 0.26 + 0.062, 0.015]], { rows: 10, round: 6, flat: 0.3, out: ([, y, z]) => [0, y, z - s * 0.26] }), at)
    }
  },
  // A sledge of bent wood on iron shoes. Its rope is the runner of the left side, so that it can hang any way: both ends of it are tied to the front.
  sledge({ put, near, n }) {
    const at = { side: 0, thin: true },
      bar = (path, r, dye = SKI, flat = 1) =>
        put(RUNNER, dye, tube(path.map((p) => [...p, r]), { rows: n(18, 6), round: n(10, 5), flat, out: () => [0, 1, 0] }), at)
    for (const s of SIDES) {
      const under = (d) => [[s * 0.182, 0.22 + d, 0.7], [s * 0.19, 0.08 + d, 0.665], [s * 0.19, 0.024 + d, 0.47], [s * 0.19, 0.022 + d, 0.1], [s * 0.19, 0.022 + d, -0.54]]
      bar([[s * 0.17, 0.3, 0.6], ...under(0)], 0.019)
      if (near) bar(under(-0.019).slice(1), 0.013, METAL, 0.4)
      bar([[s * 0.17, 0.3, 0.6], [s * 0.165, 0.272, 0.4], [s * 0.165, 0.262, 0], [s * 0.165, 0.262, -0.54]], 0.018)
      for (const z of [-0.36, 0.26]) put(RUNNER, SKI, blob(s * 0.178, 0.135, z, 0.013, 0.13, 0.022, { hard: 5, rows: n(5), round: n(10, 6) }), at)
    }
    for (let k = 0; k < 5; k++) put(RUNNER, SKI, blob(-0.132 + k * 0.066, 0.287, -0.08, 0.029, 0.01, 0.47, { hard: 7, rows: n(6), round: n(14, 8) }), at)
    for (const z of [-0.36, 0.26]) put(RUNNER, SKI, blob(0, 0.263, z, 0.17, 0.014, 0.022, { hard: 5, rows: n(5), round: n(10, 6) }), at)
    put(RUNNER, SKI, blob(0, 0.3, 0.6, 0.18, 0.017, 0.017, { hard: 3, rows: n(5), round: n(12, 6) }), at)
    put(RUNNER, STRAP, tube([[-0.15, 0, 0, 0.0075], [-0.07, 0, 0.42, 0.0075], [0, 0, 0.74, 0.0085], [0.07, 0, 0.42, 0.0075], [0.15, 0, 0, 0.0075]], near ? { rows: 14, round: 6 } : { rows: 2, round: 3 }), { side: 1, thin: true })
  },
}

/* ---------- for the graphics card ---------- */
// One geometry of all parts. The `col` of a corner holds the number of its colour, the light that reaches it, how much it goes with the
// part above its own, and the number of its own part.
function geometry(parts) {
  const count = parts.reduce((sum, o) => sum + o.light.length, 0),
    p = new Float32Array(count * 3),
    nor = new Float32Array(count * 3),
    col = new Float32Array(count * 4),
    ix = []
  let at = 0
  for (const o of parts) {
    p.set(o.p, at * 3)
    nor.set(o.n, at * 3)
    for (let i = 0; i < o.light.length; i++)
      col.set([o.dye, o.light[i], o.bind ? o.bind(o.p.subarray(i * 3, i * 3 + 3)) : 0, o.bone], (at + i) * 4)
    for (const i of o.ix) ix.push(at + i)
    at += o.light.length
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('col', new THREE.BufferAttribute(col, 4))
  g.setIndex(ix)
  return g
}
// The plainest bodies, for people who are only a few dots high: all corners of a part that share a cell of a coarse grid become one.
// In the last one the cells of the jacket, the sleeves and the legs are long, as those are. If they were wide, a leg would be gone.
// And nobody sees the bindings, the edges of a ski and the rope of a sledge from there.
const CELLED = 0.115
function clustered(parts, long) {
  if (long > CELLED) parts = parts.filter((o) => o.dye !== METAL && !(o.dye === STRAP && o.bone > HEAD) && (o.thin || (o.bone - THIGH) % SIDED !== RUNNER - THIGH))
  const cells = new Map(),
    tris = new Map(),
    kept = parts.filter((o) => o.thin)
  for (const o of parts) {
    if (kept.includes(o)) continue
    const part = o.bone < THIGH ? o.bone : THIGH + ((o.bone - THIGH) % SIDED),
      wide = part === RUNNER ? CELLED / 2 : CELLED, // the bindings are small
      high = part === HEAD || part === BOOT || part === RUNNER ? wide : long
    const cellOf = Array.from(o.light, (light, i) => {
      const q = o.p.subarray(i * 3, i * 3 + 3),
        key = [o.dye, o.bone, ...Array.from(q, (v, k) => Math.round(v / (k === 1 ? high : wide)))].join()
      if (!cells.has(key)) cells.set(key, { i: cells.size, p: [0, 0, 0], n: [0, 0, 0], light: 0, w: 0, many: 0, o, all: [] })
      const c = cells.get(key)
      for (let k = 0; k < 3; k++) {
        c.p[k] += q[k]
        c.n[k] += o.n[i * 3 + k]
      }
      c.light += light
      c.w += o.bind ? o.bind(q) : 0
      c.many++
      c.all.push(q)
      return c.i
    })
    for (let i = 0; i < o.ix.length; i += 3) {
      const t = [0, 1, 2].map((k) => cellOf[o.ix[i + k]])
      if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) tris.set([...t].sort((a, b) => a - b).join(), t)
    }
  }
  // The middle of some corners is further in than they are, so it is moved out again, or everybody would grow thinner on their way.
  for (const c of cells.values()) {
    const l = Math.hypot(...c.n) || 1,
      n = c.n.map((v) => v / l),
      p = c.p.map((v) => v / c.many),
      out = Math.max(...c.all.map((q) => n.reduce((sum, v, k) => sum + v * (q[k] - p[k]), 0)))
    Object.assign(c, { n, p: p.map((v, k) => v + n[k] * out * 0.8) })
  }
  // As parts again, one for each colour of each part of the body, so that both kinds go into one geometry.
  const out = new Map()
  for (const c of cells.values()) {
    const key = `${c.o.dye} ${c.o.bone}`
    if (!out.has(key)) out.set(key, { dye: c.o.dye, bone: c.o.bone, all: [], ix: [] })
    const to = out.get(key)
    c.at = to.all.length
    c.to = to
    to.all.push(c)
  }
  const list = [...cells.values()]
  for (const t of tris.values()) list[t[0]].to.ix.push(...t.map((i) => list[i].at))
  const merged = [...out.values()].map(({ dye, bone, all, ix }) => {
    const p = new Float32Array(all.flatMap((c) => c.p)),
      weights = all.map((c) => c.w / c.many)
    let next = 0
    return {
      ...{ dye, bone, ix, p },
      n: new Float32Array(all.flatMap((c) => c.n)),
      light: new Float32Array(all.map((c) => c.light / c.many)),
      bind: () => weights[next++],
    }
  })
  return [...merged, ...kept]
}
const made = new Map()
// A kind of rider in one of four levels: 0 for close by, 1 for the slope around you, 2 for people far away, and 3 for dots of people on
// the other side of the valley. Each is made once. `head` is what `model` knows about hats and faces, and `under` how
// wide the skis are in the middle, in millimetres.
export function shape(kind = 'ski', level = 0, head = {}) {
  const key = `${kind}${level}${head.hat ? 'hat' : ''}${head.bare ? 'bare' : ''}${kind === 'ski' && head.under ? head.under : ''}`
  if (!made.has(key)) made.set(key, geometry(level < 2 ? model([1, 0.38][level], kind, head) : clustered(model(0.38, kind, head), [CELLED, 0.3][level - 2])))
  return made.get(key)
}
