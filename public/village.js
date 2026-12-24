// Everything that people built on the mountain: the chalets, the lift and the markers down the runs.
import * as THREE from 'three'
import { LIFT } from './world.js'
import { coatGeo, coatOnly, fromRows, join, thing, tint } from './paint.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const SPANS = 16
export const CHAIRS = 46

export function plan(world) {
  const posts = [],
    parts = []
  // A solid is a box that stands on the ground, turned by `a`. It stops skiers and casts a shadow.
  const solid = (x, z, w, d, top, a = 0) => {
    world.solids.push({ x, z, w, d, top, a, reach: Math.hypot(w, d) / 2 + 1 })
    for (let u = -w / 2; u <= w / 2; u += 0.5)
      for (let v = -d / 2; v <= d / 2; v += 0.5)
        world.raise(x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a), top)
  }
  for (let i = 0; i <= SPANS; i++) {
    const z = mix(LIFT.z0, LIFT.z1, i / SPANS)
    posts.push([z, world.height(LIFT.x, z) + (i % SPANS ? 11 : 5.2)])
  }
  for (let k = 0; k < 40; k++)
    for (let i = 1; i < SPANS; i++) {
      const low = (posts[i - 1][1] + posts[i + 1][1]) / 2 - 5
      if (posts[i][1] < low) posts[i][1] += (low - posts[i][1]) * 0.5
    }
  // A chair hangs about four metres below the cable, so every span is lifted until it clears the snow.
  for (let k = 0; k < 60; k++)
    for (let i = 0; i < SPANS; i++)
      for (let f = 0.1; f < 0.95; f += 0.1) {
        const short =
          world.height(LIFT.x, mix(posts[i][0], posts[i + 1][0], f)) +
          6.5 -
          (mix(posts[i][1], posts[i + 1][1], f) - 10.4 * f * (1 - f))
        if (short <= 0) continue
        if (i > 0) posts[i][1] += short * (i + 1 === SPANS ? 1.05 : 0.55)
        if (i + 1 < SPANS) posts[i + 1][1] += short * (i === 0 ? 1.05 : 0.55)
      }
  posts.forEach(([z, y], i) => {
    const g = world.height(LIFT.x, z),
      h = y - g + 1
    parts.push(
      tint(new THREE.CylinderGeometry(0.24, 0.42, h, 8).translate(LIFT.x, g - 1 + h / 2, z), '4d4a8a'),
      tint(box(6.4, 0.3, 0.4, LIFT.x, y + 0.1, z), '4d4a8a'),
    )
    if (i % SPANS) solid(LIFT.x, z, 0.8, 0.8, y)
  })
  for (const [z, s] of [
    [LIFT.z0 + 5, 1],
    [LIFT.z1 - 5, -1],
  ]) {
    const y = world.height(LIFT.x, z)
    parts.push(
      tint(box(9, 1.4, 9, LIFT.x, y + 6.6, z), 'd8512f'),
      tint(box(9.6, 0.5, 9.6, LIFT.x, y + 7.5, z), 'fff3e2'),
      tint(box(3, 6.5, 3, LIFT.x, y + 3, z + s * 2.5), '6b4a5e'),
    )
    solid(LIFT.x, z + s * 2.5, 3, 3, y + 6)
  }
  const chalet = (x, z, w, d, h, a) => {
    const y = world.height(x, z) - 0.8,
      p = [],
      r = w * 0.42,
      wood = '8a4a38',
      slope = Math.hypot(w / 2, r) + 1.3,
      tilt = Math.atan2(r, w / 2)
    p.push(tint(box(w, h * 0.4, d, 0, h * 0.2, 0), 'b9a5a8'), tint(box(w, h * 0.62, d, 0, h * 0.7, 0), wood))
    const gable = new THREE.Shape(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [0, r],
      ].map((q) => new THREE.Vector2(...q)),
    )
    p.push(tint(new THREE.ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }).translate(0, h, -d / 2), wood))
    for (const q of [-1, 1])
      p.push(
        tint(
          box(slope, 0.75, d + 2.4)
            .rotateZ(-q * tilt)
            .translate(q * (w / 4 + 0.35), h + r / 2 + 0.15, 0),
          'fdf4e8',
        ),
      )
    for (const f of [-1, 1])
      for (let i = -1; i < 2; i++) {
        for (let j = 0; j < 2; j++)
          p.push(tint(box(1.2, 1.3, 0.16, i * w * 0.28, h * (0.25 + j * 0.45), (f * d) / 2), 'ffc765', 1))
        p.push(tint(box(0.16, 1.3, 1.2, (f * w) / 2, h * 0.7, i * d * 0.28), 'ffc765', 1))
      }
    p.push(
      tint(box(w + 0.4, 0.22, 1.8, 0, h * 0.46, -d / 2 - 0.8), '6b3a34'),
      tint(box(1, 2.4, 1, w * 0.22, h + r * 0.85, d * 0.2), 'a08a92'),
    )
    parts.push(join(p).rotateY(a).translate(x, y, z))
    solid(x, z, w, d, y + h + r * 0.6, a)
  }
  chalet(85, 850, 15, 12, 8, 0.25)
  chalet(118, 822, 11, 9, 6.5, -0.5)
  chalet(-105, 862, 13, 11, 7, -0.3)
  chalet(-135, 828, 11, 10, 7, 0.5)
  chalet(55, 900, 18, 13, 10, 0.05)
  chalet(-60, 905, 14, 11, 8, -0.1)
  chalet(150, 870, 12, 10, 7, 0.3)
  chalet(42, -838, 12, 9, 5.5, 0.4)
  return { posts, parts }
}

export function village(scene, world, { posts, parts }, sitter) {
  const all = join(parts)
  scene.add(thing(all, coatGeo(all, 1.25, 0.3, 2.2)))
  const cable = (t) => {
    t = clamp(t, 0, 1) * SPANS
    const i = Math.min(SPANS - 1, t | 0),
      f = t - i
    return [mix(posts[i][0], posts[i + 1][0], f), mix(posts[i][1], posts[i + 1][1], f) - 10.4 * f * (1 - f)]
  }
  const marks = []
  for (const r of world.runs) {
    const c = r.c
      .map((v) =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
    for (let i = 30; i < r.pts.length - 60; i += 22) {
      const [x, z] = r.pts[i],
        [a, b] = r.pts[i + 1],
        l = Math.hypot(a - x, b - z)
      for (const s of [-1, 1]) {
        const X = x - (s * r.w * (b - z)) / l,
          Z = z + (s * r.w * (a - x)) / l
        if (world.runs.some((o) => o !== r && o.pts.some((p, k) => k % 6 === 0 && Math.hypot(p[0] - X, p[1] - Z) < o.w))) continue
        const y = world.height(X, Z)
        marks.push(
          tint(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 5).translate(X, y + 0.8, Z), c),
          tint(new THREE.SphereGeometry(0.13, 8, 6).translate(X, y + 1.8, Z), 'ff7a3c'),
        )
      }
    }
  }
  const poles = join(marks)
  scene.add(thing(poles, coatGeo(poles, 0.4, 0.1, 1.6)))
  const rope = []
  for (const x of [-2.9, 2.9])
    for (let i = 0; i < 900; i++) {
      const a = cable(i / 900),
        b = cable((i + 1) / 900),
        d = V(0, b[1] - a[1], b[0] - a[0]),
        l = d.length()
      d.normalize()
      rope.push([
        LIFT.x + x,
        (a[1] + b[1]) / 2,
        (a[0] + b[0]) / 2,
        2 + (i % 10) / 10,
        1,
        0,
        0,
        d.x,
        d.y,
        d.z,
        0.2,
        0.17,
        0.4,
        0.6,
        l * 1.3,
        0.07,
      ])
    }
  scene.add(coatOnly(fromRows(rope)))
  const seat = join([
    tint(box(0.09, 2.6, 0.09, 0, -1.3, 0), '3d3a72'),
    tint(box(2.2, 0.12, 0.6, 0, -2.75, 0), '3d3a72'),
    tint(box(2.2, 0.75, 0.12, 0, -2.35, 0.34), 'e2603a'),
    tint(box(2.2, 0.07, 0.07, 0, -2.2, -0.35), 'fff0d8'),
  ])
  const paint = coatGeo(seat, 0.34, 0.09, 2.2)
  const chairs = Array.from({ length: CHAIRS }, (_, i) => {
    const o = thing(seat, paint)
    scene.add(o)
    if (i % 3 === 0) {
      const s = sitter(i)
      o.rider = thing(s.g, s.coat)
      o.rider.position.set(i % 2 ? 0.55 : -0.55, -3.15, -0.25)
      o.rider.rotation.y = Math.PI
      o.add(o.rider)
    }
    return { o, t: 0 }
  })
  const update = (ran, now, taken) =>
    chairs.forEach((c, i) => {
      c.t = (i / CHAIRS + ran * 0.0055) % 1
      const up = c.t < 0.5,
        [z, y] = cable(up ? c.t * 2 : 2 - c.t * 2)
      c.o.position.set(LIFT.x + (up ? 2.9 : -2.9), y, z)
      c.o.rotation.set(0, up ? 0 : Math.PI, 0.03 * Math.sin(now / 900 + i))
      if (c.o.rider) c.o.rider.visible = up && !taken.has(i)
    })
  return { chairs, update }
}
