// Shapes for the things that people built and the animals, and the strokes that are laid over them piece by piece.
import * as THREE from 'three'
import { fromRows, join, thing, tint, U } from './paint.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
export const mix = (a, b, t) => a + (b - a) * t
// Numbers that look random, and never touch the sequence that the mountain is made from.
export const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
export const blend = (a, b, t) =>
  [0, 2, 4]
    .map((i) =>
      Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
// A straight length of timber or steel. Its strokes run from one end to the other.
export function beam(from, to, wide, tall, c, em = 0) {
  const a = V(...from),
    b = V(...to),
    z = b.clone().sub(a),
    long = z.length()
  z.normalize()
  const x = (Math.abs(z.y) > 0.99 ? V(0, 0, 1) : UP).clone().cross(z).normalize(),
    m = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(a.add(b).multiplyScalar(0.5))
  return tint(new THREE.BoxGeometry(wide, tall, long).applyMatrix4(m), c, em, z.toArray())
}
// A surface that is bent from a flat grid. `f` gives the place of each point, and may give the way that paint runs there.
export function sheet(nu, nv, f, c, along = [0, 1, 0]) {
  const p = [],
    way = [],
    ix = []
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const [x, y, z, w = along] = f(i / nu, j / nv),
        k = i * (nv + 1) + j
      p.push(x, y, z)
      way.push(w)
      if (i < nu && j < nv) ix.push(k, k + 1, k + nv + 2, k, k + nv + 2, k + nv + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const o = tint(g, c)
  ix.forEach((k, i) => o.attributes.along.setXYZ(i, ...way[k]))
  return o
}
// A bent tube through some points. `r` is how thick it is, or how thick it is at each point along it.
export function pipe(points, r, c, { sides = 6, steps = (points.length - 1) * 4, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p))),
    at = Array.from({ length: steps + 1 }, (_, i) => curve.getPoint(i / steps)),
    rings = at.map((p, i) => {
      const t = at[Math.min(steps, i + 1)]
          .clone()
          .sub(at[Math.max(0, i - 1)])
          .normalize(),
        x = (Math.abs(t.y) > 0.95 ? V(0, 0, 1) : UP).clone().cross(t).normalize()
      return { p, t, x, y: t.clone().cross(x) }
    }),
    thick = (u) => {
      if (!r.length) return r
      const k = Math.min(r.length - 2, Math.floor(u * (r.length - 1)))
      return mix(r[k], r[k + 1], u * (r.length - 1) - k)
    }
  // The first and the last ring are drawn in to close the ends.
  return sheet(
    steps + 2,
    sides,
    (u, v) => {
      const i = Math.round(u * (steps + 2)) - 1,
        k = Math.max(0, Math.min(steps, i)),
        o = rings[k],
        a = v * 2 * Math.PI,
        q = i === k ? thick(k / steps) : 0.001,
        p = o.p
          .clone()
          .addScaledVector(o.x, Math.cos(a) * q * flat)
          .addScaledVector(o.y, Math.sin(a) * q)
      return [p.x, p.y, p.z, o.t.toArray()]
    },
    c,
  )
}
// Something soft with round corners, such as a cushion or a lump of snow. `hard` is 1 for an egg, and less for a box.
export function pillow(w, h, d, c, hard = 0.45, along = [1, 0, 0], round = 12) {
  const g = new THREE.SphereGeometry(1, round, Math.round(round * 0.6)),
    p = g.attributes.position,
    soft = (v, s) => (Math.sign(v) * Math.abs(v) ** hard * s) / 2
  for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i), w), soft(p.getY(i), h), soft(p.getZ(i), d))
  g.computeVertexNormals()
  return tint(g, c, 0, along)
}
// Turns a painted piece about the upright, together with the way that its strokes run.
export function spin(g, a) {
  g.rotateY(a)
  g.attributes.along.applyMatrix4(new THREE.Matrix4().makeRotationY(a))
  return g
}
// Gives every corner of a piece its own colour, from where it is and which way it faces.
export function dye(g, f) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    k = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    k.setHex(parseInt(f(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)), 16), THREE.LinearSRGBColorSpace)
    g.attributes.col.setXYZ(i, k.r, k.g, k.b)
  }
  return g
}
// How long, how wide and how thick the paint is on one piece, when it is not the same as on the rest. A small piece can
// be painted last, so that it stays clear of the strokes around it.
export const brushed = (g, len, wid, cover, last = false) => Object.assign(g, { brush: [len, wid, cover, last] })

// Lays strokes over some pieces. A stroke keeps inside the edges of its own piece, so that a plank has clean sides.
function strokes(pieces, usual) {
  const roll = dice(97),
    first = [],
    final = [],
    [A, B, C, n, t, s, q, e] = Array.from({ length: 8 }, () => V())
  for (const g of pieces) {
    const [len, wid, cover, last] = g.brush || usual,
      rows = last ? final : first,
      p = g.attributes.position.array,
      N = g.attributes.normal.array,
      c = g.attributes.col.array,
      w = g.attributes.along.array,
      edges = p.length < 200
    for (let i = 0; i < p.length; i += 9) {
      A.fromArray(p, i)
      B.fromArray(p, i + 3).sub(A)
      C.fromArray(p, i + 6).sub(A)
      n.crossVectors(B, C)
      const area = n.length() / 2
      if (area < 1e-7) continue
      n.normalize()
      t.fromArray(w, i)
      if (Math.abs(t.dot(n)) > 0.9) t.set(t.y, t.z, t.x)
      t.addScaledVector(n, -t.dot(n)).normalize()
      s.crossVectors(n, t)
      let t0 = -1e9,
        t1 = 1e9,
        s0 = -1e9,
        s1 = 1e9
      if (edges) {
        t0 = s0 = 1e9
        t1 = s1 = -1e9
        for (let j = 0; j < p.length; j += 3) {
          const a = p[j] * t.x + p[j + 1] * t.y + p[j + 2] * t.z,
            b = p[j] * s.x + p[j + 1] * s.y + p[j + 2] * s.z
          if (a < t0) t0 = a
          if (a > t1) t1 = a
          if (b < s0) s0 = b
          if (b > s1) s1 = b
        }
      }
      const many = (area * cover) / (len * wid),
        W = Math.min(wid, s1 - s0),
        turn = Math.min(0.3, ((s1 - s0) / len) * 0.2)
      for (let k = Math.floor(many + roll()); k > 0; k--) {
        let u = roll(),
          v = roll()
        if (u + v > 1) {
          u = 1 - u
          v = 1 - v
        }
        q.copy(A).addScaledVector(B, u).addScaledVector(C, v)
        const z = 0.7 + 0.6 * roll(),
          L = Math.min(len * z, (t1 - t0) * 1.04),
          a = q.dot(t),
          b = q.dot(s),
          keep = (x, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, x)))
        q.addScaledVector(t, keep(a, t0 + L * 0.48, t1 - L * 0.48) - a)
        q.addScaledVector(s, keep(b, s0 + W * 0.4, s1 - W * 0.4) - b)
        e.copy(t).addScaledVector(s, (roll() - 0.5) * 2 * turn)
        const o = 1 - u - v,
          at = (l, m, x) => l[i * m + x] * o + l[(i + 3) * m + x] * u + l[(i + 6) * m + x] * v,
          K = (i / 3) * 4,
          col = (x) => c[K + x] * o + c[K + 4 + x] * u + c[K + 8 + x] * v
        rows.push([q.x, q.y, q.z, roll(), at(N, 1, 0), at(N, 1, 1), at(N, 1, 2), e.x, e.y, e.z])
        rows.at(-1).push(col(0), col(1), col(2), col(3), L, W * z)
      }
    }
  }
  for (const rows of [first, final])
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1))
      ;[rows[i], rows[j]] = [rows[j], rows[i]]
    }
  return fromRows([...first, ...final])
}
// The shape and the paint of one object, made from its pieces. They can be shared by many copies of it.
export function model(pieces, len, wid, cover) {
  const g = join(pieces),
    coat = strokes(pieces, [len, wid, cover])
  g.computeBoundingSphere()
  coat.boundingSphere = g.boundingSphere.clone()
  coat.boundingSphere.radius += 0.5
  coat.all = coat.instanceCount
  return { g, coat }
}
// Puts a model in the world. It is skipped when it is out of the picture, and when nobody could make it out: a mountain with many lifts has
// a thousand of these, and most of them are far away. The paint gets thinner beyond `near` metres, where the same few strokes already
// cover it.
const LEAST = 1.6, // points of the page. What is smaller than this is left out.
  HAZE = 4200 // metres. The haze hides whatever is further away, unless it is as big as a grand hotel, which says itself how far it is seen: `reach`.
export function place({ g, coat }, near = 1e9, order = 30, reach = HAZE) {
  const o = new THREE.LOD().add(...thing(g, coat).children),
    [shape, paint] = o.children,
    mid = V()
  shape.frustumCulled = paint.frustumCulled = true
  // three calls this for each picture, before it looks at what is in it.
  o.update = (cam) => {
    if (!shape.frustumCulled) return // everything is drawn once before the game begins
    const { center, radius } = g.boundingSphere,
      far = mid.copy(center).applyMatrix4(o.matrixWorld).distanceTo(cam.position) - radius
    shape.visible = paint.visible = far < reach && 2 * radius * U.foc.value > LEAST * far
  }
  shape.matrixAutoUpdate = paint.matrixAutoUpdate = false // only the whole of it is ever moved
  paint.renderOrder = order
  paint.onBeforeRender = (_, __, cam) => {
    mid.copy(coat.boundingSphere.center).applyMatrix4(paint.matrixWorld)
    const far = Math.max(1, mid.distanceTo(cam.position) - coat.boundingSphere.radius)
    coat.instanceCount = Math.ceil(coat.all * Math.min(1, near / far))
  }
  return o
}
