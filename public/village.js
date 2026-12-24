// Everything that people built on the mountain: the chalets, the lift and the markers down the runs.
import * as THREE from 'three'
import { LIFT } from './world.js'
import * as signs from './signs.js'
import { CHAIRS, GATES, LOAD, MOUTH, PACE, SEAT } from './queue.js'
import { coatGeo, coatOnly, fromRows, join, thing, tint } from './paint.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const SPANS = 16
const WHEEL = 2.9 // how far the cable is from the middle, on each side
const LOW = 3.2 // how high a chair hangs where people get on and off

export function plan(world) {
  const posts = [],
    parts = [],
    thin = []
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
  // The ropes of the queue, and the posts of its gates.
  const from = GATES[1] + 1,
    long = MOUTH.z - from
  for (const x of [-1.5, 0, 1.5]) {
    const X = GATES[0] + x
    let was = null
    for (let i = 0; i <= 6; i++) {
      const z = from + (long * i) / 6,
        y = world.height(X, z)
      thin.push(tint(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6).translate(X, y + 0.45, z), '4d4a8a'))
      if (was) {
        const l = Math.hypot(z - was[0], y - was[1])
        thin.push(
          tint(
            box(0.06, 0.06, l)
              .rotateX(-Math.atan2(y - was[1], z - was[0]))
              .translate(X, (y + was[1]) / 2 + 0.95, (z + was[0]) / 2),
            'e2603a',
          ),
        )
      }
      was = [z, y]
    }
    thin.push(tint(box(0.24, 1.5, 0.5, X, world.height(X, GATES[1]) + 0.6, GATES[1]), 'd8512f'))
    world.solids.push({
      x: X,
      z: (GATES[1] + MOUTH.z) / 2,
      w: 0.1,
      d: long + 1.5,
      top: world.height(X, from) + 1.2,
      a: 0,
      reach: long,
    })
  }
  chalet(85, 850, 15, 12, 8, 0.25)
  chalet(118, 822, 11, 9, 6.5, -0.5)
  chalet(-105, 862, 13, 11, 7, -0.3)
  chalet(-135, 828, 11, 10, 7, 0.5)
  chalet(55, 900, 18, 13, 10, 0.05)
  chalet(-60, 905, 14, 11, 8, -0.1)
  chalet(150, 870, 12, 10, 7, 0.3)
  chalet(42, -838, 12, 9, 5.5, 0.4)
  return { posts, parts, thin, signs: signs.plan(world) }
}

export function village(scene, world, { posts, parts, thin, signs: boards }, sitters) {
  const all = join(parts)
  scene.add(thing(all, coatGeo(all, 1.25, 0.3, 2.2)))
  const planks = join(signs.wood(boards))
  scene.add(thing(planks, coatGeo(planks, 0.42, 0.1, 2)))
  signs.letter(scene, boards)
  const ropes = join(thin)
  scene.add(thing(ropes, coatGeo(ropes, 0.09, 0.05, 1.4)))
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
  // The loop that the chairs go round: up, about the top wheel, down, and about the bottom one.
  const run = LIFT.z0 - LIFT.z1,
    bend = Math.PI * WHEEL,
    whole = 2 * (run + bend)
  const hang = (x, z) => {
    const end = Math.min(LIFT.z0 - z, z - LIFT.z1),
      low = world.height(x, z) + LOW,
      k = clamp((end - 4) / 18, 0, 1)
    return k < 1 ? mix(low, Math.max(low, cable((LIFT.z0 - z) / run)[1]), k * k * (3 - 2 * k)) : cable((LIFT.z0 - z) / run)[1]
  }
  const along = (d) => {
    d = ((d % whole) + whole) % whole
    const up = d < run,
      top = !up && d < run + bend,
      down = !up && !top && d < 2 * run + bend
    const a = up ? 0 : top ? (d - run) / WHEEL : down ? Math.PI : Math.PI + (d - 2 * run - bend) / WHEEL,
      x = LIFT.x + WHEEL * Math.cos(a),
      z = up ? LIFT.z0 - d : top ? LIFT.z1 - WHEEL * Math.sin(a) : down ? LIFT.z1 + d - run - bend : LIFT.z0 - WHEEL * Math.sin(a)
    return { x, y: hang(x, z), z, a }
  }
  const rope = []
  for (let d = 0; d < whole;) {
    const near =
        Math.abs((d % (run + bend)) - run - bend / 2) > run / 2 - 20 && Math.abs((d % (run + bend)) - run / 2) > run / 2 - 25,
      l = near ? 0.9 : 1.8,
      a = along(d),
      b = along(d + l),
      way = V(b.x - a.x, b.y - a.y, b.z - a.z),
      long = way.length()
    way.normalize()
    rope.push([
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      2 + (rope.length % 10) / 10,
      1,
      0,
      0,
      way.x,
      way.y,
      way.z,
      0.2,
      0.17,
      0.4,
      0.6,
      long * 1.3,
      0.07,
    ])
    d += l
  }
  scene.add(coatOnly(fromRows(rope)))
  // Chairs come off the fast cable at each end and creep through the station. This says how far round a chair is
  // after each part of its loop, so that a chair still takes the same time as ever.
  const loop = CHAIRS / PACE,
    STEPS = 3000,
    slow = (d) => {
      const e = d % (run + bend),
        out = Math.min(Math.max(0, e - 5), Math.max(0, run - 4 - e)) // metres outside the nearest station
      return clamp(out / 35, 0, 1)
    }
  const took = (fast) => {
    const t = [0]
    for (let i = 0; i < STEPS; i++) t.push(t[i] + whole / STEPS / mix(2, fast, slow(((i + 0.5) * whole) / STEPS)))
    return t
  }
  let lo = 5,
    hi = 80
  for (let i = 0; i < 30; i++) took((lo + hi) / 2)[STEPS] > loop ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
  const times = took(hi).map((t, _, all) => t / all[STEPS])
  const reach = (u) => {
    let a = 0,
      b = STEPS
    while (b - a > 1) times[(a + b) >> 1] <= u ? (a = (a + b) >> 1) : (b = (a + b) >> 1)
    return ((a + (u - times[a]) / (times[b] - times[a])) * whole) / STEPS
  }
  const at = (LOAD * STEPS) / whole,
    loadAt = mix(times[at | 0], times[(at | 0) + 1], at % 1)
  const seat = join([
    tint(box(0.09, 2.6, 0.09, 0, -1.3, 0), '3d3a72'),
    tint(box(2.2, 0.12, 0.6, 0, -2.75, 0), '3d3a72'),
    tint(box(2.2, 0.75, 0.12, 0, -2.35, 0.34), 'e2603a'),
    tint(box(2.2, 0.07, 0.07, 0, -2.2, -0.35), 'fff0d8'),
  ])
  const paint = coatGeo(seat, 0.34, 0.09, 2.2)
  const chairs = Array.from({ length: CHAIRS }, () => {
    const o = thing(seat, paint)
    scene.add(o)
    const riders = [-1, 1].map((side) => {
      const r = thing(sitters[0].g, sitters[0].coat)
      r.position.set(SEAT * side, -3.15, -0.25)
      r.rotation.y = Math.PI
      r.visible = false
      o.add(r)
      return r
    })
    return { o, riders, t: 0, ticket: 0 }
  })
  // One arm across each lane, which swings away when somebody goes through.
  const arms = [-1, 1].map((side) => {
    const g = tint(box(1.15, 0.09, 0.09, 0.6 * side, 0, 0), 'fff0d8'),
      o = thing(g, coatGeo(g, 0.3, 0.06, 2))
    o.position.set(GATES[0], world.height(...GATES) + 1, GATES[1])
    scene.add(o)
    return o
  })
  const gate = (side, open) => {
    const o = arms[side > 0 ? 1 : 0]
    o.rotation.y += (side * (open ? 1.45 : 0) - o.rotation.y) * 0.15
  }
  // The number of the chair that is at the loading line. It is a whole number just as the chair gets there.
  const count = (ran) => ran * PACE - loadAt * CHAIRS
  const update = (ran, now) =>
    chairs.forEach((c, i) => {
      const u = (i / CHAIRS + ran * (PACE / CHAIRS)) % 1,
        d = reach(u),
        p = along(d)
      c.t = d < run ? (d / run) * 0.5 : 0.5 + ((d - run) / (whole - run)) * 0.5
      c.up = d >= LOAD - 0.01 && d < run - 2
      c.off = d >= run - 2
      c.ticket = Math.round(count(ran) - (u - loadAt) * CHAIRS)
      c.o.position.set(p.x, p.y, p.z)
      c.o.rotation.set(0, p.a, d > 30 && d < run - 30 ? 0.03 * Math.sin(now / 900 + i) : 0)
    })
  // The chair that takes a ticket.
  const chairFor = (ticket) => ((-ticket % CHAIRS) + CHAIRS) % CHAIRS
  return { chairs, update, count, chairFor, gate, sitters }
}
