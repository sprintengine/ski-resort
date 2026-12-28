// Everything that people built on the mountain: the chalets, the lift and the markers down the runs.
import * as THREE from 'three'
import { LIFT } from './world.js'
import * as signs from './signs.js'
import { bar, bigWheel, chair, HUT, hut, LOW, named, station, WHEEL } from './carriers.js'
import { corral, gateway, HINGE, LIFTED, raised, rope } from './boarding.js'
import { CHAIRS, lane, LOAD, PACE } from './queue.js'
import { coatOnly, fromRows, tint } from './paint.js'
import { chalet, smokeAt, solidOf } from './chalet.js'
import { beam, brushed, dye, blend, mix, model, pillow, place } from './shapes.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const SPANS = 16
const STEEL = '4d4a8a',
  DARK = '3d3a72',
  SNOW = 'fdf4e8',
  BLUE = 'b3b4ea'
// A small grey wheel that the cable runs over.
export const roller = (x, y, z, r = 0.24) =>
  [
    tint(new THREE.CylinderGeometry(r, r, 0.16, 12).rotateZ(Math.PI / 2).translate(x, y, z), 'a9a7c4', 0, [0, 0, 1]),
    tint(new THREE.CylinderGeometry(r * 0.4, r * 0.4, 0.22, 8).rotateZ(Math.PI / 2).translate(x, y, z), '5f5c86', 0, [0, 0, 1]),
  ].map((g) => brushed(g, r * 0.6, r * 0.25, 2.5, true))

// A pylon that carries the cable at a height of `y`, and stands on snow at a height of `g`.
export function pylon(x0, y, z, g) {
  const h = y - g + 1.4,
    parts = [
      brushed(tint(new THREE.CylinderGeometry(0.26, 0.5, h, 8).translate(x0, g - 1 + h / 2, z), STEEL), 1.3, 0.16, 2),
      tint(new THREE.CylinderGeometry(0.62, 0.75, 1.3, 8).translate(x0, g - 0.2, z), '9a93a8', 0, [1, 0, 0]),
      dye(pillow(2.6, 0.7, 2.4, SNOW, 0.9).translate(x0, g, z), (_, __, ___, n) => blend(SNOW, BLUE, Math.max(0, 0.5 - n))),
      pillow(6, 0.16, 0.8, SNOW, 0.4).translate(x0, y + 0.98, z),
    ]
  const bar = (a, b, wide, tall, c = STEEL) =>
    parts.push(beam([x0 + a[0], y + a[1], z + a[2]], [x0 + b[0], y + b[1], z + b[2]], wide, tall, c))
  for (const t of [-0.32, 0.32]) bar([-3.5, 0.78, t], [3.5, 0.78, t], 0.16, 0.34)
  for (const x of [-3.5, -1.8, 1.8, 3.5]) bar([x, 0.78, -0.45], [x, 0.78, 0.45], 0.14, 0.26)
  for (const s of [-1, 1]) {
    bar([s * 0.2, -0.9, 0], [s * 1.8, 0.65, 0], 0.18, 0.2)
    bar([s * WHEEL, 0.7, 0], [s * WHEEL, 0.4, 0], 0.2, 0.3)
    bar([s * WHEEL, 0.42, -1], [s * WHEEL, 0.42, 1], 0.1, 0.18, DARK)
    for (const t of [-0.9, -0.3, 0.3, 0.9]) parts.push(...roller(x0 + s * WHEEL, y + 0.29, z + t))
  }
  return parts
}

export function plan(world) {
  const posts = [],
    pylons = [],
    ends = [],
    homes = [],
    thin = []
  // A solid is a box that stands on the ground, turned by `a`. It stops skiers and casts a shadow.
  const solid = (x, z, w, d, top, a = 0, parts = null) => {
    world.solids.push({ x, z, w, d, top, a, reach: Math.hypot(w, d) / 2 + 1, parts })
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
    if (i % SPANS === 0) return
    pylons.push(pylon(LIFT.x, y, z, world.height(LIFT.x, z)))
    solid(LIFT.x, z, 0.8, 0.8, y)
  })
  for (const [z, s] of [
    [LIFT.z0, 1],
    [LIFT.z1, -1],
  ]) {
    ends.push({ y: world.height(LIFT.x, z), low: world.height(LIFT.x, z + s * 7.5), z, s })
    solid(LIFT.x, z + s * 7.5, 3, 3, world.height(LIFT.x, z + s * 5) + 6)
    // The roof of the station shades the snow under it.
    for (let u = -4.5; u <= 4.5; u++)
      for (let v = -4; v <= 9.5; v += 0.5) world.raise(LIFT.x + u, z + s * v, world.height(LIFT.x, z) + 6.5)
  }
  const home = (x, z, w, d, h, a) => {
    const y = world.height(x, z) - 0.8,
      r = w * 0.42,
      turn = z < 0 ? a + Math.PI : a, // the front looks at the people who are skiing down to it
      c = Math.cos(turn),
      s = Math.sin(turn)
    const all = {
      x,
      y,
      z,
      w,
      d,
      h,
      r,
      a: turn,
      wood: true,
      ground: (u, v) => world.height(x + u * c + v * s, z - u * s + v * c) - y,
    }
    homes.push(all)
    solid(x, z, w, d, y + h + r * 0.6, a, solidOf(all))
  }
  solid(LIFT.x + HUT.at[0], LIFT.z0 - HUT.at[1], HUT.d, HUT.w, world.height(LIFT.x + HUT.at[0], LIFT.z0 - HUT.at[1]) + HUT.h)
  // The ropes of the queue. The gate itself is in boarding.js.
  const { rows, ahead } = corral([lane(-1), lane(1)])
  for (const row of [...rows, ...ahead]) thin.push(...rope(row, world.height))
  for (const row of rows)
    row.forEach(([x, z], i) => {
      if (!i) return
      const [a, b] = row[i - 1],
        d = Math.hypot(x - a, z - b),
        y = world.height(x, z)
      // Skis go under them.
      world.solids.push({ x: (x + a) / 2, z: (z + b) / 2, w: 0.1, d: d + 0.1, low: y + 0.4, top: y + 1.2, a: Math.atan2(x - a, z - b), reach: d })
    })
  home(85, 850, 15, 12, 8, 0.25)
  home(118, 822, 11, 9, 6.5, -0.5)
  home(-105, 862, 13, 11, 7, -0.3)
  home(-135, 828, 11, 10, 7, 0.5)
  home(55, 900, 18, 13, 10, 0.05)
  home(-60, 905, 14, 11, 8, -0.1)
  home(150, 870, 12, 10, 7, 0.3)
  home(42, -838, 12, 9, 5.5, 0.4)
  return { posts, pylons, ends, homes, thin, signs: signs.plan(world) }
}

// Smoke from the chimneys: a few soft strokes that rise, drift and thin out.
function smoke(scene, homes) {
  const PUFFS = 16,
    rows = homes.flatMap((h, k) => {
      const [u, y, v] = smokeAt(h),
        c = Math.cos(h.a),
        s = Math.sin(h.a),
        pale = k % 2 ? [0.93, 0.89, 0.95] : [0.97, 0.92, 0.92]
      h.top = [h.x + u * c + v * s, h.y + y, h.z - u * s + v * c]
      return Array.from({ length: PUFFS }, () => [...h.top, 2.5, 0, 0.8, 0.6, 0, 1, 0, ...pale, 0.12, 0, 0])
    }),
    g = fromRows(rows),
    { iPos, iTan, iSize } = g.attributes
  for (const a of [iPos, iTan, iSize]) a.setUsage(THREE.DynamicDrawUsage)
  scene.add(coatOnly(g))
  return (now) => {
    homes.forEach((h, k) => {
      for (let i = 0; i < PUFFS; i++) {
        const j = k * PUFFS + i,
          t = (i / PUFFS + now / 15000 + k * 0.37) % 1,
          bend = (e) => Math.sin(e * 9 - now / 2600 + k * 2) * e * 0.9 + e * e * 2.6,
          size = Math.max(0, Math.sin(Math.PI * Math.min(1, t + 0.08))) ** 0.7
        iPos.setXYZ(j, h.top[0] + bend(t), size > 0.25 ? h.top[1] + t * 7 : -999, h.top[2] + 0.4 * bend(t + 0.3))
        iTan.setXYZ(j, (bend(t + 0.06) - bend(t)) / 0.06 / 7, 1, 0)
        iSize.setXY(j, 1.5 * size, 0.75 * size * (0.7 + t))
      }
    })
    for (const a of [iPos, iTan, iSize]) a.needsUpdate = true
  }
}

// It is a lot of work, so `breathe` is awaited now and then, for the page to draw and listen.
export async function village(scene, world, { posts, pylons, ends, homes, thin, signs: boards }, breathe) {
  // Windows are painted after the walls, so that no stroke of the wall ever crosses the light.
  for (const [i, h] of homes.entries()) {
    chalet(h, i + 1).forEach((m, k) => {
      const o = place(m, k ? 1e9 : 45, 26 + k)
      o.position.set(h.x, h.y, h.z)
      o.rotation.y = h.a
      scene.add(o)
    })
    await breathe()
  }
  const puff = smoke(scene, homes)
  for (let i = 0; i < pylons.length; i += 3) {
    scene.add(place(model(pylons.slice(i, i + 3).flat(), 0.7, 0.1, 1.6), 60))
    await breathe()
  }
  const spokes = bigWheel(),
    wheels = []
  const [hx, hz] = [LIFT.x + HUT.at[0], LIFT.z0 - HUT.at[1]],
    house = place(hut(), 45, 26)
  house.position.set(hx, world.height(hx, hz), hz)
  house.rotation.y = Math.PI / 2
  scene.add(house)
  await breathe()
  for (const e of ends) {
    const o = place(station(e), 45, 26).add(...named('Fresh Paint', e.s)),
      w = place(spokes, 45, 26)
    o.position.set(LIFT.x, e.y, e.z)
    w.position.set(LIFT.x, e.y + LOW, e.z)
    scene.add(o, w)
    wheels.push(w)
    await breathe()
  }
  signs.wood(boards).forEach((pieces, k) => scene.add(place(model(pieces, 0.6, 0.1, 1.8), 1e9, 26 + k)))
  await breathe()
  signs.letter(scene, boards)
  await breathe()
  scene.add(place(model(thin, 0.3, 0.05, 1.6), 25))
  await breathe()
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
    for (let i = 30; i < r.pts.length - 60; i += r.poles || 22) {
      const [x, z] = r.pts[i],
        [a, b] = r.pts[i + 1],
        l = Math.hypot(a - x, b - z)
      for (const s of [-1, 1]) {
        const X = x - (s * r.wide[i] * (b - z)) / l,
          Z = z + (s * r.wide[i] * (a - x)) / l
        if (world.runs.some((o) => o !== r && o.pts.some((p, k) => k % 6 === 0 && Math.hypot(p[0] - X, p[1] - Z) < o.w))) continue
        const y = world.height(X, Z)
        marks.push(
          tint(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 7).translate(X, y + 0.8, Z), c),
          tint(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 8).translate(X, y + 1.72, Z), 'ff7a3c', 0, [1, 0, 0]),
        )
      }
    }
    await breathe()
  }
  scene.add(place(model(marks, 0.5, 0.1, 1.3)))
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
    loadAt = mix(times[at | 0], times[(at | 0) + 1], at % 1),
    offAt = times[Math.round(((run - 2) * STEPS) / whole)]
  const seat = chair(),
    bare = chair(false),
    over = bar()
  const chairs = Array.from({ length: CHAIRS }, () => {
    const o = new THREE.Group(),
      whole = place(seat, 9)
    o.add(whole)
    scene.add(o)
    return { o, whole, t: 0, ticket: 0 }
  })
  // Near the stations the bar moves, so there a chair is made of two pieces.
  const lift = (c, up) => {
    if (up > 0 && !c.parts) {
      c.parts = [place(bare, 9), place(over, 9)]
      c.parts[1].position.set(0, ...HINGE)
      c.o.add(...c.parts)
    }
    c.whole.visible = !(up > 0)
    if (!c.parts) return
    for (const p of c.parts) p.visible = up > 0
    c.parts[1].rotation.x = LIFTED * up
  }
  const gate = gateway(scene, world.height, [lane(-1), lane(1)], true).step
  // The number of the chair that is at the loading line. It is a whole number just as the chair gets there.
  const count = (ran) => ran * PACE - loadAt * CHAIRS
  const update = (ran, now) => {
    puff(now)
    for (const w of wheels) w.rotation.y = ((ran * 2) / WHEEL) % (2 * Math.PI)
    chairs.forEach((c, i) => {
      const u = (i / CHAIRS + ran * (PACE / CHAIRS)) % 1,
        d = reach(u),
        p = along(d)
      c.t = d < run ? (d / run) * 0.5 : 0.5 + ((d - run) / (whole - run)) * 0.5
      c.up = d >= LOAD - 0.01 && d < run - 2
      c.off = d >= run - 2
      c.gone = ((u - offAt + 1) % 1) * loop // seconds since they got off
      c.since = ((u - loadAt + 1) % 1) * loop // and since they got on
      c.ticket = Math.round(count(ran) - (u - loadAt) * CHAIRS)
      lift(c, raised(d, run, bend))
      c.o.position.set(p.x, p.y, p.z)
      c.o.rotation.set(0, p.a, d > 30 && d < run - 30 ? 0.03 * Math.sin(now / 900 + i) : 0)
    })
  }
  // The chair that takes a ticket.
  const chairFor = (ticket) => ((-ticket % CHAIRS) + CHAIRS) % CHAIRS
  return { chairs, update, count, chairFor, gate, rides: (offAt - loadAt) * loop }
}
