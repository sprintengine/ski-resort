// The people of people.js as they stand on the snow, with what they have beside them, and the things of jobs.js: what you carry on your
// back, and what lies somewhere and has to be found. Each thing is drawn once and shared.
import * as THREE from 'three'
import { TORSO } from './body.js'
import { strays } from './dolls.js'
import { beam, brushed, model, pillow, pipe, place, sheet, spin } from './shapes.js'
import { skier } from './skier.js'

const WOOD = 'b0663c',
  PLANK = 'c98350',
  DARK = '3a3050',
  SNOW = 'fdf4e8',
  ORANGE = 'ff5a2e',
  CREAM = 'fff0da',
  BROWN = '9a6237'
const SEEN = 240, // metres
  FINE = 30, // from here on they have the plain shape that the crowd has
  GREETS = 24 // metres
const last = (g) => brushed(g, 0.14, 0.03, 2.5, true) // painted after what is behind it

/* ---------- what stands beside them ---------- */
// Everybody has a pole with a pennant, so that you know from the run that there is somebody. x is to their left and z in front of them.
const pennant = () => [
  beam([-1.25, -1.2, -0.7], [-1.25, 2.75, -0.7], 0.07, 0.07, WOOD),
  pillow(0.13, 0.1, 0.13, SNOW, 0.8).translate(-1.25, 2.79, -0.7),
  brushed(
    sheet(6, 3, (u, v) => [-1.21 + u * 0.95, 2.66 - 0.25 * u - v * 0.5 * (1 - u) - 0.02, -0.7 + 0.09 * Math.sin(u * 5.5) * (0.3 + u)], ORANGE, [1, 0, 0]),
    ...[0.4, 0.07, 3],
  ),
]
const PROPS = {
  seat: () => [
    ...[0.75, 1.95].flatMap((x) => [beam([x, -0.5, -0.32], [x, 0.44, -0.32], 0.1, 0.1, WOOD), beam([x, -0.5, -0.72], [x, 0.95, -0.8], 0.1, 0.1, WOOD)]),
    ...[-0.3, -0.5, -0.7].map((z) => beam([0.55, 0.47, z], [2.15, 0.47, z], 0.17, 0.06, PLANK)),
    ...[0.68, 0.88].map((y) => beam([0.55, y, -0.77], [2.15, y, -0.77], 0.06, 0.15, PLANK)),
    pillow(0.62, 0.13, 0.42, 'c8344a', 0.5).translate(1.7, 0.56, -0.5),
    pillow(1.5, 0.12, 0.12, SNOW, 0.6).translate(1.35, 0.99, -0.79),
  ],
  bench: () => [
    ...PROPS.seat(),
    // A pot of soup with its lid, and a cup.
    last(pipe([[0.92, 0.5, -0.48], [0.92, 0.74, -0.48]], [0.15, 0.155], '3f74ea', { sides: 12 })),
    last(pillow(0.32, 0.07, 0.32, CREAM, 0.8).translate(0.92, 0.75, -0.48)),
    last(pillow(0.07, 0.06, 0.07, 'c8344a', 1).translate(0.92, 0.8, -0.48)),
    last(pipe([[1.2, 0.5, -0.4], [1.2, 0.6, -0.4]], 0.05, ORANGE, { sides: 9 })),
  ],
  crate: () => [
    ...[[0.95, 0, 0.1], [1.65, 0, -0.1], [1.25, 0.42, 0]].flatMap(([x, y, a]) => [
      ...[-0.19, 0.19].flatMap((z) => [0.08, 0.2, 0.32].map((h) => spin(beam([-0.31, y + h, z], [0.31, y + h, z], 0.03, 0.09, PLANK), a).translate(x, 0, -0.45))),
      ...[-0.31, 0.31].flatMap((u) => [0.08, 0.2, 0.32].map((h) => spin(beam([u, y + h, -0.19], [u, y + h, 0.19], 0.03, 0.09, BROWN), a).translate(x, 0, -0.45))),
    ]),
    // Carrots, leeks and a cabbage.
    ...[-0.18, -0.09, 0, 0.09].map((u, i) => last(pipe([[1.25 + u, 0.72, -0.55 + 0.03 * i], [1.27 + u, 0.82, -0.36]], [0.035, 0.012], 'ff8a3c', { sides: 7 }))),
    ...[0.12, 0.18, 0.23].map((u) => last(pipe([[1.25 + u, 0.7, -0.5], [1.29 + u, 0.98, -0.42]], [0.022, 0.034], '74b832', { sides: 6 }))),
    last(pillow(0.26, 0.24, 0.26, '9ccf6a', 0.95).translate(1.65, 0.45, -0.45)),
    last(pillow(0.24, 0.2, 0.24, 'efe6d8', 0.95).translate(0.95, 0.42, -0.45)),
  ],
  cones: () =>
    [[1.1, 0.5, ORANGE], [1.7, 1.3, '2f6fe0'], [1.05, 2.1, ORANGE], [1.75, 2.9, '2f6fe0']].flatMap(([x, z, c]) => [
      brushed(pipe([[x, -0.2, z], [x, 0.03, z], [x, 0.22, z], [x, 0.4, z]], [0.19, 0.165, 0.1, 0.04], c, { sides: 12 }), 0.16, 0.04, 2.5),
      last(pipe([[x, 0.15, z], [x, 0.23, z]], [0.128, 0.1], CREAM, { sides: 12 })),
    ]),
  // The sledge that brings people down who cannot ski any more. It stands on its end in the snow.
  stretcher: () => [
    ...[-0.24, 0.24].map((u) => beam([1.35 + u, -0.4, -0.75], [1.35 + u, 1.95, -0.62], 0.06, 0.06, DARK)),
    brushed(beam([1.35, 0.1, -0.7], [1.35, 1.85, -0.6], 0.5, 0.09, 'd62b20'), 0.6, 0.1, 3),
    last(beam([1.35, 0.95, -0.595], [1.35, 1.45, -0.565], 0.13, 0.04, CREAM)),
    last(beam([1.1, 1.2, -0.58], [1.6, 1.2, -0.58], 0.04, 0.13, CREAM)),
    pillow(0.6, 0.16, 0.3, SNOW, 0.6).translate(1.35, 1.94, -0.62),
    pillow(1.1, 0.35, 0.7, SNOW, 0.9).translate(1.35, 0.02, -0.7),
  ],
  shovel: () => [pillow(1.1, 0.7, 0.9, SNOW, 0.95).translate(1.3, 0.12, 0.2), pillow(0.7, 0.4, 0.6, SNOW, 0.95).translate(1.75, 0.06, 0.55)],
  easel: () => {
    const legs = [[-0.36, 0], [0.36, 0], [0, 0.55]].map(([u, back]) => beam([u * 1.05, -0.35, back + 0.02], [u * 0.12, 1.82, back * 0.1], 0.05, 0.05, WOOD))
    // The picture is what she sees: a white mountain with a blue side, and the sky.
    const hill = (u) => 0.3 + 0.62 * Math.max(0, 1 - Math.abs(u - 0.55) * 2.4) + 0.16 * Math.max(0, 1 - Math.abs(u - 0.15) * 4),
      patch = (f, c, z) => last(sheet(10, 3, (u, v) => [0.43 - u * 0.86, 1.02 + 0.62 * f(u, v), -0.045 - z], c, [1, 0.3, 0]))
    return [
      ...legs,
      beam([-0.45, 0.98, -0.02], [0.45, 0.98, -0.02], 0.09, 0.05, WOOD),
      brushed(beam([-0.45, 1.33, 0], [0.45, 1.33, 0], 0.05, 0.66, CREAM), 0.3, 0.06, 2),
      patch((u, v) => mixed(hill(u), 1, v), 'f7a78c', 0),
      patch((u, v) => hill(u) * v, 'fdf4e8', 0.004),
      patch((u, v) => hill(u) * v * (u > 0.55 ? 1 : 0.0), '6a74cc', 0.008),
      patch((u, v) => 0.24 * v + 0.05 * v * Math.sin(u * 9), '3f58b8', 0.012),
    ].map((g) => Object.assign(spin(g, 0.55).translate(0.62, 0, 1.0), { brush: g.brush }))
  },
}
const mixed = (a, b, t) => a + (b - a) * t
// What somebody holds goes with them when they turn.
const HELD = {
  shovel: () => [
    beam([-0.27, 0.1, 0.33], [-0.27, 1.2, 0.27], 0.04, 0.04, WOOD),
    last(beam([-0.37, 1.21, 0.27], [-0.17, 1.21, 0.27], 0.04, 0.04, DARK)),
    brushed(beam([-0.27, -0.12, 0.35], [-0.27, 0.3, 0.32], 0.34, 0.03, '3f74ea'), 0.2, 0.05, 2),
  ],
  easel: () => [last(beam([0.2, 1.17, 0.42], [0.14, 1.35, 0.6], 0.018, 0.018, WOOD)), last(pillow(0.34, 0.03, 0.24, PLANK, 0.9).translate(-0.28, 1.08, 0.4))],
}

/* ---------- what you carry ---------- */
// In the space of the back, with y along it and the back at -z.
// It is seen from close by, so the brush is a small one.
const fine = (g) => brushed(g, 0.06, 0.013, 2.5, true)
const string = (path) => fine(pipe(path, 0.009, CREAM, { sides: 5 }))
const CARGO = {
  bread: () => [
    // A checked cloth with a knot, and two loaves that look out of it.
    pillow(0.44, 0.34, 0.26, 'd8475a', 0.75).translate(0, 0.2, -0.12),
    ...[-0.13, 0, 0.13].map((x) => fine(pipe([[x, 0.04, -0.2], [x * 1.05, 0.2, -0.253], [x, 0.35, -0.19]], 0.013, CREAM, { sides: 5, flat: 0.4 }))),
    ...[0.12, 0.23].map((y) => fine(pipe([[-0.2, y, -0.17], [0, y, -0.256], [0.2, y, -0.17]], 0.013, CREAM, { sides: 5 }))),
    ...[-1, 1].map((s) => pillow(0.17, 0.42, 0.17, 'd98a3c', 0.95, [0, 1, 0]).rotateZ(-s * 0.25).translate(s * 0.1, 0.4, -0.1)),
    ...[-1, 1].flatMap((s) => [0.42, 0.5].map((y) => fine(pillow(0.12, 0.025, 0.03, 'f7d9a0', 0.9).rotateZ(-s * 0.25 + 0.5).translate(s * (0.1 + (y - 0.4) * 0.25), y, -0.185)))),
    ...[-1, 1].map((s) => fine(pillow(0.16, 0.08, 0.06, 'b93346', 0.9).rotateZ(s * 0.5).translate(s * 0.09, 0.33, -0.22))),
  ],
  parcel: () => [
    beam([-0.33, 0.2, -0.05], [0.33, 0.2, -0.05], 0.06, 0.5, 'c99a63'),
    string([[0, -0.06, -0.083], [0, 0.2, -0.087], [0, 0.46, -0.083]]),
    string([[-0.34, 0.2, -0.083], [0, 0.2, -0.087], [0.34, 0.2, -0.083]]),
    ...[-1, 1].map((s) => string([[0, 0.2, -0.09], [s * 0.07, 0.26, -0.1], [s * 0.11, 0.21, -0.1], [0, 0.2, -0.09]])),
    // The paint has come through at a corner.
    fine(pillow(0.13, 0.09, 0.012, '5f74d8', 0.9).translate(0.22, 0.36, -0.084)),
    fine(pillow(0.08, 0.06, 0.012, 'ff8a6a', 0.9).translate(0.16, 0.3, -0.086)),
  ],
  letters: () => [
    pillow(0.44, 0.34, 0.17, 'a0622f', 0.4).translate(0, 0.18, -0.09),
    brushed(pillow(0.46, 0.2, 0.05, '7d4622', 0.4).translate(0, 0.27, -0.165), 0.08, 0.02, 2.5, true),
    fine(pillow(0.06, 0.05, 0.03, 'ffd257', 0.6).translate(0, 0.17, -0.19)),
    ...[[-0.12, 0.1, SNOW], [0.02, -0.12, 'cfe4f8'], [0.13, 0.18, 'ffe2b8']].map(([x, a, c]) => fine(beam([-0.1, 0.43, 0], [0.1, 0.43, 0], 0.016, 0.17, c).rotateZ(a).translate(x, 0, -0.09))),
  ],
}

/* ---------- what lies about ---------- */
// Bigger than it is, or nobody would ever see it, with a ring of paint round it on the snow.
const ring = () =>
  brushed(
    sheet(28, 1, (u, v) => {
      const a = u * 5.7,
        r = 0.72 + 0.16 * v * (0.6 + 0.4 * Math.sin(u * 3.1))
      return [Math.sin(a) * r, 0.05, Math.cos(a) * r, [Math.cos(a), 0, -Math.sin(a)]]
    }, ORANGE),
    ...[0.22, 0.05, 3],
  )
const THINGS = {
  glove: () => [
    ring(),
    pillow(0.24, 0.26, 0.13, 'e8213a', 0.8).translate(0, 0.27, 0),
    ...[-0.085, -0.03, 0.028, 0.085].map((x, i) => pipe([[x, 0.36, 0], [x * 1.25, 0.47 + [0, 0.035, 0.03, -0.02][i], 0]], [0.034, 0.027], 'e8213a', { sides: 8 })),
    pipe([[-0.1, 0.24, 0], [-0.19, 0.33, 0], [-0.21, 0.39, 0]], [0.042, 0.037, 0.027], 'e8213a', { sides: 8 }),
    pillow(0.26, 0.11, 0.16, 'fdf4e8', 0.6).translate(0, 0.12, 0),
    last(pillow(0.07, 0.07, 0.02, 'fdf4e8', 0.9).translate(0, 0.28, -0.066)),
  ],
  ski: () => [
    ring(),
    brushed(pipe([[0, -0.3, 0], [0.05, 0.6, 0.03], [0.1, 1.3, 0.06], [0.12, 1.55, 0.13], [0.12, 1.68, 0.24]], [0.09, 0.075, 0.085, 0.08, 0.02], '1fa89f', { sides: 8, flat: 0.25 }), 0.5, 0.06, 2.5),
    last(pillow(0.09, 0.2, 0.1, DARK, 0.5).translate(0.05, 0.55, 0.07)),
    last(pillow(0.08, 0.1, 0.08, DARK, 0.5).translate(0.07, 0.86, 0.09)),
    pillow(0.5, 0.18, 0.5, SNOW, 0.95).translate(0, 0.04, 0),
  ],
}
const GLINT = () => [
  ...[0, Math.PI / 2].map((a) => beam([0, -0.16, 0], [0, 0.16, 0], 0.03, 0.03, 'fff6cf', 1).rotateZ(a)),
  ...[Math.PI / 4, -Math.PI / 4].map((a) => beam([0, -0.08, 0], [0, 0.08, 0], 0.025, 0.025, 'fff6cf', 1).rotateZ(a)),
]

const made = new Map(),
  once = (name, pieces, ...brush) => made.get(name) || (made.set(name, model(pieces(), ...brush)), made.get(name))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  round = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  UP = new THREE.Vector3(0, 1, 0),
  ALONG = new THREE.Vector3(0, 0, 1),
  tips = new THREE.Quaternion()

// `benches` are more places with a bench: { x, z, yaw }.
export async function folk(scene, world, people, { benches = [], breathe = async () => {} } = {}) {
  const still = (parts, x, z, yaw) => {
    const o = new THREE.Group()
    o.position.set(x, 0, z)
    o.rotation.y = yaw
    o.add(...parts)
    o.visible = false
    scene.add(o)
    return o
  }
  const solid = (x, z, w, d, tall, a = 0) =>
    world.solids.push({ x, z, w, d, a, top: world.height(x, z) + tall, low: world.height(x, z) - 1, reach: Math.hypot(w, d) / 2 })
  const all = []
  for (const who of people) {
    const { x, z, yaw, prop } = who,
      body = skier(who.look, true),
      o = {
        ...{ who, body, yaw, wave: 0, waves: 0, shaken: 0, gaze: 0, met: false, time: x * 0.37 },
        beside: still([place(once(prop, () => [...pennant(), ...PROPS[prop]()], 0.35, 0.06, 2.2), 18)], x, z, yaw),
      }
    if (HELD[prop]) body.add((o.held = place(once(`${prop} in the hand`, HELD[prop], 0.25, 0.04, 2), 10)))
    body.visible = false
    scene.add(body)
    solid(x, z, 0.7, 0.7, 1.8)
    if (prop !== 'cones' && prop !== 'shovel') {
      const [u, v] = prop === 'easel' ? [0.62, 1] : [1.35, -0.55]
      solid(x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), prop === 'easel' ? 0.7 : 1.5, 0.6, 1, yaw)
    }
    all.push(o)
    await breathe()
  }
  const stands = [...all.map((o) => o.beside)]
  for (const { x, z, yaw } of benches) {
    // The bench is a little to the left of whoever it belongs to, and here it is in the middle.
    const [u, v] = [-1.35, 0.5]
    stands.push(still([place(once('seat', () => [...pennant(), ...PROPS.seat()], 0.35, 0.06, 2.2), 18)], x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), yaw))
    solid(x, z, 1.5, 0.6, 1, yaw)
    await breathe()
  }
  const cargo = {},
    things = {},
    glint = place(once('glint', GLINT, 0.12, 0.02, 2), 1e9, 31)
  let carried = null,
    lies = null,
    bumped = 0
  const here = new THREE.Matrix4()
  const api = {
    // `eye` is where the picture is seen from, `you` the skier, and `talks` the one who has something to say now.
    // `falls` draws whoever lies in the snow, as `draws` in dolls.js does.
    step(you, eye, dt, talks, falls = null) {
      bumped += dt
      const settle = bumped > 0.5 // the ground gets finer as you come near
      if (settle) bumped = 0
      for (const o of stands) {
        if (settle || !o.visible) {
          o.visible = Math.hypot(o.position.x - eye.x, o.position.z - eye.z) < SEEN && (world.sure?.(o.position.x, o.position.z) ?? true)
          if (o.visible) o.position.y = world.height(o.position.x, o.position.z)
        }
      }
      for (const o of all) {
        const { who, body } = o,
          far = Math.hypot(who.x - eye.x, who.z - eye.z)
        body.visible = o.beside.visible && far < SEEN
        if (!body.visible) {
          o.met = false
          continue
        }
        const near = Math.hypot(who.x - you.x, who.z - you.z),
          to = Math.atan2(you.x - who.x, you.z - who.z),
          busy = who.stance === 'painting' && near > 5 && talks !== who.id
        // They turn to whoever comes, but not all the way round, unless they look at the mountains all day.
        const turn = who.stance === 'painting' ? 3 : 1.7
        const want = near < 12 && !busy ? who.yaw + Math.max(-turn, Math.min(turn, round(to - who.yaw))) : who.yaw
        o.yaw += round(want - o.yaw) * ease(3, dt)
        const sees = near < GREETS && Math.abs(round(to - o.yaw)) < 1.3 ? Math.max(-0.9, Math.min(0.9, round(to - o.yaw))) : 0
        o.gaze += ((busy ? 0.35 : sees) - o.gaze) * ease(5, dt)
        o.time += dt
        if (near < GREETS && !o.met) {
          o.met = true
          o.waves = 2
        } else if (near > 60) o.met = false
        o.waves = Math.max(0, o.waves - dt)
        o.wave += ((o.waves > 0 && talks !== who.id ? 1 : 0) - o.wave) * ease(7, dt)
        body.position.set(who.x, world.height(who.x, who.z), who.z)
        body.quaternion.setFromAxisAngle(UP, o.yaw)
        // `as` is how the snowballs know them.
        const { as } = o
        if (as) {
          const at = { x: who.x, z: who.z, yaw: o.yaw }
          strays(as, at)
          Object.assign(as, { x: at.x, z: at.z, y: world.height(at.x, at.z), yaw: at.yaw, n: world.normal(at.x, at.z), body })
          if (o.held) o.held.visible = !as.fall
          if (as.fall) {
            body.fine(far < FINE)
            o.posed = false
            if (falls?.(as, body, at.yaw)) continue
            body.position.set(at.x, as.y, at.z)
            body.quaternion.setFromAxisAngle(UP, at.yaw)
          }
        }
        // Whoever is run into rocks on their feet for a moment, and that is all.
        if (o.shaken > 0) {
          o.shaken = Math.max(0, o.shaken - dt / 0.9)
          body.quaternion.multiply(tips.setFromAxisAngle(ALONG, 0.22 * o.shaken * Math.sin(o.shaken * 14)))
        }
        body.fine(far < FINE)
        // Whoever has only a few dots of the picture does not have to breathe.
        if (far < 90 || !o.posed) body.pose({ stance: who.stance, time: o.time, wave: o.wave, gaze: o.gaze })
        o.posed = far >= 90
      }
      if (lies) {
        const at = things[lies.what].position
        if (settle) at.y = world.height(at.x, at.z)
        const t = (lies.time += dt),
          k = Math.max(0, Math.sin(t * 2.1)) ** 6
        glint.position.set(at.x + 0.18, at.y + (lies.what === 'ski' ? 1.6 : 0.85), at.z)
        glint.quaternion.setFromAxisAngle(UP, Math.atan2(eye.x - at.x, eye.z - at.z))
        glint.scale.setScalar(0.01 + 1.5 * k)
        glint.visible = things[lies.what].visible = Math.hypot(at.x - eye.x, at.z - eye.z) < SEEN
      }
    },
    // Ties something to the back of a skier, or takes it off again. It has to be called for every picture, because skiers change.
    carry(what, hero, bag) {
      if (carried && (carried !== cargo[what] || carried.parent !== hero)) {
        carried.removeFromParent()
        carried = null
      }
      if (!what) return
      const o = (cargo[what] ??= place(once(what, CARGO[what], 0.09, 0.02, 2.4), 12))
      if (!carried) {
        o.matrixAutoUpdate = false
        hero.add((carried = o))
      }
      o.matrix.copy(hero.bones[TORSO]).multiply(here.makeTranslation(0, 0.06, bag ? -0.27 : -0.15))
      o.matrixWorldNeedsUpdate = true
    },
    // Lets something lie at a place, or nothing.
    lay(what, x, z) {
      if (lies) things[lies.what].visible = false
      if (!what) {
        lies = null
        glint.visible = false
        return
      }
      if (!things[what]) scene.add((things[what] = place(once(`${what} on the snow`, THINGS[what], 0.1, 0.024, 2.4), 14)), glint)
      things[what].scale.setScalar(what === 'glove' ? 1.6 : 1.1)
      things[what].position.set(x, world.height(x, z), z)
      things[what].rotation.y = x
      lies = { what, time: 0 }
    },
    // For the camera in your hand.
    list: () => all.filter((o) => o.body.visible).map(({ who }) => ({ kind: 'person', id: who.id, name: who.name, p: [who.x, world.height(who.x, who.z) + 0.95, who.z], tall: 1.8 })),
    all,
  }
  return api
}
