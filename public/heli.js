// The helicopter that takes people up where there is no lift. It brings a skier to a place and flies off, or comes when it is called and
// takes them away. The flying itself is in flight.js.
import * as THREE from 'three'
import { BESIDE, DOOR, flight, pilot, settling } from './flight.js'
import { beam, box, brushed, model, pillow, pipe, place, sheet } from './shapes.js'
import { shadowOf, tint } from './paint.js'
const RED = 'e2502f',
  DEEP = 'a8323a',
  CREAM = 'fbeacf',
  DARK = '3d3a72',
  STEEL = '6f70a8',
  GLASS = '6fa3d6',
  SHINE = 'cfe6f4'
const HEARD = 650, // metres
  TOP = 3.3, // how high the rotor turns above the skids
  WIDE = 5.3, // and how far its blades reach
  TAIL = [0.3, 2.1, -6.15], // the middle of the small one
  BLOWS = 13 // metres above the snow from which it blows it about
const { abs, cos, max, min, PI, sin } = Math
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// The body without its rotors, on the snow with the middle of its skids at the origin. It looks along positive z.
function hull() {
  const last = (g, len = 0.25) => brushed(g, len, 0.05, 2.5, true),
    // The cabin runs into the tail in one skin. Each ring is how far along it is, how high its middle is, how wide and how tall.
    rings = [
      [2.75, 1.05, 0.05, 0.05],
      [2.55, 1.12, 0.62, 0.42],
      [2.05, 1.3, 0.92, 0.72],
      [1.2, 1.5, 1.06, 0.98],
      [0, 1.58, 1.08, 1.04],
      [-1, 1.66, 0.98, 0.94],
      [-1.9, 1.84, 0.56, 0.56],
      [-2.7, 1.96, 0.3, 0.32],
      [-4.4, 2.03, 0.2, 0.22],
      [-6.2, 2.1, 0.13, 0.15],
    ],
    skin = (from, to, c, more = 0, a0 = 0, a1 = 2 * PI, n = 20) =>
      sheet(max(1, Math.round((to - from) * 3)), n, (u, v) => {
        const k = from + u * (to - from),
          i = min(rings.length - 2, k | 0),
          f = smooth(0, 1, k - i) * 0.4 + (k - i) * 0.6,
          [z, y, w, h] = rings[i].map((p, j) => p + (rings[i + 1][j] - p) * f),
          a = a1 + (a0 - a1) * v,
          // Rather a box with round edges than an egg.
          r = (abs(cos(a)) ** 2.8 + abs(sin(a)) ** 2.8) ** (-1 / 2.8)
        return [(w + more) * r * cos(a), y + (h + more) * r * sin(a), z, [0, 0, 1]]
      }, c),
    parts = [
      skin(0, 1, RED),
      skin(1, 7, RED, 0, -0.42, PI + 0.42, 16),
      skin(7, 9, RED),
      // The belly is cream, with a dark line above it.
      brushed(skin(1, 7, CREAM, 0.05, PI + 0.42, 2 * PI - 0.42, 12), 0.4, 0.13, 3.5),
      ...[0.02, PI - 0.02].map((a) => last(skin(2, 8, DARK, 0.06, a - 0.07, a + 0.07, 1), 0.5)),
      // The nose is glass, with a frame down the middle and a gleam on it.
      brushed(skin(0.55, 2.7, GLASS, 0.03, 0.1, PI - 0.1, 14), 0.5, 0.1, 2.4),
      last(skin(0.55, 2.7, RED, 0.06, PI / 2 - 0.05, PI / 2 + 0.05, 1), 0.4),
      last(skin(1.1, 2.3, SHINE, 0.05, 0.85, 1.05, 1), 0.3),
      last(skin(1.3, 2.4, SHINE, 0.05, 2.15, 2.26, 1), 0.3),
      last(skin(2.62, 2.78, DEEP, 0.06, 0.05, PI - 0.05, 14), 0.3),
    ]
  for (const s of [-1, 1]) {
    // A door that has been slid back, dark inside, with the light from the other window in it.
    parts.push(
      brushed(tint(box(0.06, 1.16, 1.3, s * 1.07, 1.6, 0.35), DARK, 0, [0, 1, 0]), 0.35, 0.08, 2.4, true),
      last(tint(box(0.05, 0.4, 0.5, s * 1.1, 1.92, 0.5), '8f7fc0', 0.15, [0, 0, 1])),
      last(beam([s * 1.1, 2.22, 1.05], [s * 1.1, 2.22, -1.35], 0.07, 0.07, DEEP)),
      last(beam([s * 1.12, 1, 1.02], [s * 1.12, 1, -0.34], 0.09, 0.08, STEEL)),
      brushed(tint(box(0.05, 0.62, 0.72, s * 1.05, 1.88, -0.86), GLASS, 0, [0, 1, 0]), 0.3, 0.08, 2.4, true),
      // The skids, which are bent up in front, and what they hang on.
      last(pipe([[s * 1.12, 0.06, -1.9], [s * 1.12, 0.06, 0.4], [s * 1.12, 0.06, 1.7], [s * 1.12, 0.36, 2.35]], 0.065, DARK, { sides: 6, steps: 12 }), 0.5),
      last(pipe([[s * 0.55, 0.78, 1.15], [s * 0.95, 0.5, 1.15], [s * 1.12, 0.08, 1.15]], 0.055, DARK)),
      last(pipe([[s * 0.55, 0.78, -0.95], [s * 0.95, 0.5, -0.95], [s * 1.12, 0.08, -0.95]], 0.055, DARK)),
      // The small wings at the tail.
      brushed(beam([0, 2.05, -4.75], [s * 1.05, 2.05, -4.9], 0.5, 0.07, RED), 0.3, 0.08, 2),
    )
  }
  parts.push(
    // The engine on the roof, its pipe and the mast.
    brushed(pillow(1.15, 0.62, 2.5, DEEP, 0.5, [0, 0, 1]).translate(0, 2.72, -0.55), 0.4, 0.1, 2),
    last(pipe([[0, 2.75, -1.6], [0, 2.86, -2.05]], [0.2, 0.17], STEEL, { sides: 8 })),
    last(tint(box(0.5, 0.26, 0.08, 0, 2.74, 0.68), DARK, 0, [1, 0, 0])),
    last(pipe([[0, 2.9, 0], [0, TOP, 0]], 0.09, STEEL, { sides: 7 })),
    // The fin.
    brushed(beam([0, 1.45, -6.25], [0, 3.05, -6.6], 0.09, 0.62, RED), 0.3, 0.09, 2),
    last(beam([0, 2.55, -6.48], [0, 2.95, -6.57], 0.11, 0.6, CREAM)),
    last(tint(box(0.12, 0.12, 0.12, 0, 3.12, -6.6), 'ff8a2c', 1)),
    // The basket for skis is on the side of the pilot.
    last(beam([-1.42, 0.62, 1], [-1.42, 0.62, -1.4], 0.3, 0.06, STEEL)),
    ...[0, 1, 2].map((k) => last(beam([-1.5 + k * 0.08, 0.7, 1.05 - k * 0.1], [-1.5 + k * 0.08, 0.72, -0.8 - k * 0.1], 0.06, 0.05, ['ffd257', '6fa3d6', RED][k]))),
  )
  return model(parts, 0.55, 0.1, 2)
}
// The blades of a rotor that turns about the upright, `reach` metres long.
function blades(n, reach, wide, c) {
  const parts = [brushed(pipe([[0, -0.1, 0], [0, 0.12, 0]], reach * 0.05 + 0.03, STEEL, { sides: 8 }), 0.2, 0.05, 2)]
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * PI,
      to = (r) => [r * sin(a), 0.02 * r, r * cos(a)]
    parts.push(brushed(beam(to(0), to(reach * 0.9), wide, 0.045, c), 0.5, 0.06, 1.5), brushed(beam(to(reach * 0.9), to(reach), wide, 0.05, 'ffd257'), 0.2, 0.06, 1.5))
  }
  return model(parts, 0.5, 0.06, 1.5)
}
// What the eye sees of blades that turn too fast for it.
function blur(r) {
  const o = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.12, r, 40, 1).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x4a4585, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
  )
  o.renderOrder = 31
  return o
}

// `puff` is the one of main.js that throws snow into the air.
export function helicopter(scene, world, { puff }) {
  let craft = null, // made when somebody first needs it
    now = null, // the flight, with `t`, how long it has gone on, and what to do when somebody has been brought or taken
    holds = false,
    near = 0,
    loose = 0,
    hands = null, // the helicopter while the player flies it themselves
    wish = {}, // what they ask it for
    gaze = 0, // the way that the view looks then, which follows slowly
    aside = 0, // and how far it is beside the machine
    wheel = 0 // how far the rotor has turned
  const eye = V(), // of the camera in the air
    aim = V(),
    way = V(), // that the view looks in
    p = V(),
    side = V()
  function made() {
    if (craft) return craft
    const all = new THREE.Group(),
      body = hull(),
      wings = blades(3, WIDE, 0.24, DARK),
      top = place(wings),
      tail = place(blades(2, 0.95, 0.13, DARK)),
      mast = new THREE.Group(),
      stern = new THREE.Group(),
      hazes = [blur(WIDE), blur(0.95)]
    all.rotation.order = 'YXZ'
    mast.position.set(0, TOP, 0)
    stern.position.set(...TAIL)
    stern.rotation.z = PI / 2
    top.add(shadowOf(wings.g))
    mast.add(top, hazes[0])
    stern.add(tail, hazes[1])
    all.add(place(body), shadowOf(body.g), mast, stern)
    all.visible = false
    scene.add(all)
    return (craft = { all, top, tail })
  }
  const stands = (o, { x, y, z, yaw, pitch, bank }) => {
    o.position.set(x, y, z)
    o.rotation.set(pitch, yaw, bank)
    o.updateMatrixWorld()
  }
  // The place of the camera at `t`. `to` and `at` are where it would be behind the skier on the snow. In the air it goes along behind the
  // helicopter and looks the same way as there, because a view that swings round makes people feel sick. So all that it does is to come nearer.
  function watch(t, to, at) {
    const { there, call } = now,
      h = now.at(t),
      land = hands ? 0 : call ? 1 - smooth(now.out, now.end, t) : smooth(there - (now.near ?? 5), now.out, t)
    way.copy(at).sub(to).setY(0).normalize()
    // It is as far to the side of it as the skier is going to stand.
    eye.set(h.x - 17 * way.x + aside * way.z, h.y + 5.6, h.z - 17 * way.z - aside * way.x)
    aim.copy(eye).addScaledVector(way, 26).y -= 4
    // Whoever waits for it steps back a little, to have it in the picture.
    const more = call ? 7 * smooth(0, 2, t) : 0
    eye.lerp(p.copy(to).addScaledVector(way, -more).setY(to.y + 0.2 * more), land)
    aim.lerp(p.copy(at).setY(at.y + 0.1 * more), land)
    eye.y = max(eye.y, world.height(eye.x, eye.z) + 1.3)
  }
  const start = (plan, done) => {
    made()
    now = { ...plan, t: 0, done }
    holds = true
    hands = null
  }
  const api = {
    // Whether it has the player: they fly, or stand and wait for it.
    get on() {
      return holds
    },
    // How loud it is, from 0 to 1.
    get near() {
      return near
    },
    // Brings somebody to a place on which they stand already. `done()` is called when they are on the snow.
    land(spot, done) {
      start(flight(world, spot), done)
      aside = BESIDE * now.pad.side
    },
    // Fetches somebody from where they are, and calls `done()` once it is on its way. False when it cannot land there.
    fetch(spot, done) {
      const plan = flight(world, spot, { call: true })
      if (plan) {
        start(plan, done)
        aside = BESIDE * plan.pad.side
      }
      return !!plan
    },
    // Hands it to the player, in the air at `begin`, or from where it has just taken them up. `steer()` says what they ask for, see `pilot`.
    fly(steer, begin) {
      made()
      const side = now?.pad.side || 1,
        from = begin || now.at(now.t)
      hands = pilot(world, from)
      if (begin) aside = 0
      gaze = from.yaw
      wish = steer
      now = { call: false, t: 0, pad: { side }, spot: { ...from }, there: Infinity, out: Infinity, end: Infinity, gone: Infinity, at: () => hands.now, stepped: () => 0 }
      holds = true
    },
    // Whether the player flies it now, and how: { now, speed, above() }.
    get hands() {
      return hands
    },
    // The way that the view should look, from when they have it until they stand on the snow.
    get gaze() {
      return hands || (holds && now?.near) ? gaze : undefined
    },
    // Down to `spot` with them, who then get out.
    settle(spot, done) {
      start(settling(world, { ...hands.now }, spot), done)
    },
    // Straight to the end of it.
    skip() {
      if (!holds || !now || hands) return
      if (now.t < (now.call ? now.end : now.out)) now.t = now.call ? now.end : now.out
    },
    // Something else has taken the player away.
    drop() {
      now = hands = null
      holds = false
      near = 0
      if (craft) craft.all.visible = false
    },
    step(dt, from) {
      if (!now) return
      now.t += dt
      if (hands) hands.step(dt, wish())
      if (hands) aside *= Math.exp(-0.9 * dt)
      gaze += Math.atan2(sin(now.at(now.t).yaw - gaze), cos(now.at(now.t).yaw - gaze)) * (1 - Math.exp(-2.6 * dt))
      const { all, top, tail } = craft,
        h = now.at(now.t),
        turn = (wheel += dt * 24)
      stands(all, h)
      all.visible = true
      top.rotation.y = turn
      tail.rotation.y = turn * 1.7
      near = max(0, 1 - p.set(h.x, h.y, h.z).distanceTo(from) / HEARD)
      // It blows the loose snow outwards, more of it the lower it is.
      const above = h.y - world.height(h.x, h.z)
      loose += above < BLOWS ? dt * 85 * (1 - above / BLOWS) : 0
      for (; loose > 1; loose--) {
        const a = Math.random() * 2 * PI,
          r = 1.6 + 4.6 * Math.random(),
          [x, z] = [h.x + r * sin(a), h.z + r * cos(a)]
        puff(V(x, world.height(x, z), z), V(7.5 * sin(a), 0.9, 7.5 * cos(a)), 1, 2.4, 2.1, 1.5)
      }
      if (holds && now.t >= (now.call ? now.end : now.out)) {
        const { done, call } = now
        now.done = null
        if (!call) holds = false
        done?.()
      }
      if (now && now.t > now.gone) {
        if (now.call && holds) return // the picture is dark by now, and whoever made it so brings them somewhere
        now = null
        near = 0
        all.visible = false
      }
    },
    // Puts the player in the door, or on their way to the snow. False when they stand on their own feet.
    pose(hero) {
      if (!holds || !now) return false
      const { t, spot, pad } = now,
        k = now.stepped(t),
        yaw = spot.yaw || 0
      if (k === 1) return false
      side.set(pad.side * DOOR.out, DOOR.up, DOOR.on).applyMatrix4(craft.all.matrixWorld)
      const h = now.at(t),
        out = h.yaw + (pad.side * PI) / 2,
        ground = world.height(spot.x, spot.z)
      hero.position.set(side.x + (spot.x - side.x) * k, side.y + (ground - side.y) * k + 0.5 * sin(PI * k), side.z + (spot.z - side.z) * k)
      hero.rotation.set(0, out + Math.atan2(sin(yaw - out), cos(yaw - out)) * k, 0)
      hero.pose({ sit: 1 - smooth(0.1, 0.5, k), crouch: 0.25 + 0.5 * sin(PI * k) })
      return true
    },
    // Has the camera while it has the player. `to` and `at` are where the one behind them is, which it ends at.
    view(to, at) {
      if (!holds || !now) return
      watch(now.t, to, at)
      to.copy(eye)
      at.copy(aim)
    },
    // Where it is, for a photo, or null when it is not there.
    get where() {
      return craft?.all.visible ? craft.all.position : null
    },
    // For the tests.
    get now() {
      return now
    },
  }
  return api
}
