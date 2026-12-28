// The helicopter that takes people up where there is no lift. It brings a skier to a place and flies off, or comes when it is called and
// takes them away. The flying itself is in flight.js.
import * as THREE from 'three'
import { DOOR, flight } from './flight.js'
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
  BLOWS = 13, // metres above the snow from which it blows it about
  BACK = 1.5 // seconds in which the camera goes back to behind the skier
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
    back = 0,
    near = 0,
    loose = 0
  const eye = V(), // of the camera in the air
    aim = V(),
    kept = { eye: V(), at: V() }, // where it was beside the skier when they got back to the snow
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
  // The place of the camera at `t`: behind it in the air, and behind the skier once it comes down.
  function watch(t, look) {
    const { pad, spot, there, call } = now,
      h = now.at(t),
      wide = max(0, now.stepped(t)),
      land = smooth(there - 4.4, there - 0.2, t) * (call ? 1 - smooth(now.out, now.end, t) : 1),
      [s, c] = [sin(h.yaw), cos(h.yaw)],
      [u, v] = [sin(spot.yaw || 0), cos(spot.yaw || 0)],
      from = V(-17 * s + 7.5 * pad.side * c, 5.6, -17 * c - 7.5 * pad.side * s),
      beside = V(spot.x - 12.5 * u + 3.6 * pad.side * v, pad.y + 4.1, spot.z - 12.5 * v - 3.6 * pad.side * u)
    if (look) from.applyAxisAngle(V(0, 1, 0), look.yaw)
    eye.set(h.x, h.y, h.z).add(from).lerp(beside, land)
    aim.set(h.x + 9 * s, h.y + 1.6, h.z + 9 * c)
    // On the ground the picture has both of them in it, and moves on to the skier as they get out.
    p.set((pad.x + spot.x) / 2, h.y + 1.7, (pad.z + spot.z) / 2).lerp(V(spot.x, pad.y + 1.3, spot.z), 0.6 * wide)
    aim.lerp(p.add(V(3 * u, 0, 3 * v)), land)
    eye.y = max(eye.y, world.height(eye.x, eye.z) + 1.7)
  }
  const start = (plan, done) => {
    made()
    now = { ...plan, t: 0, done }
    holds = true
    back = 0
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
    land: (spot, done) => start(flight(world, spot), done),
    // Fetches somebody from where they are, and calls `done()` once it is on its way. False when it cannot land there.
    fetch(spot, done) {
      const plan = flight(world, spot, { call: true })
      if (plan) start(plan, done)
      return !!plan
    },
    // Straight to the end of it.
    skip() {
      if (!holds || !now) return
      if (now.t < (now.call ? now.end : now.out)) now.t = now.call ? now.end : now.out
    },
    // Something else has taken the player away.
    drop() {
      now = null
      holds = false
      back = near = 0
      if (craft) craft.all.visible = false
    },
    step(dt, from) {
      if (!now) return
      now.t += dt
      const { all, top, tail } = craft,
        h = now.at(now.t),
        turn = now.t * 24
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
        if (!call) {
          holds = false
          back = BACK
        }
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
    // Has the camera while it has the player, and gives it back to `at` and `eye` afterwards. `body` is where the player is.
    view(to, at, body, dt, look) {
      if (holds && now) {
        watch(now.t, look)
        kept.eye.copy(eye).sub(body)
        kept.at.copy(aim).sub(body)
        to.copy(eye)
        at.copy(aim)
      } else if (back > 0) {
        back = max(0, back - dt)
        const k = smooth(0, BACK, back)
        to.lerp(eye.copy(kept.eye).add(body), k)
        at.lerp(aim.copy(kept.at).add(body), k)
        to.y = max(to.y, world.height(to.x, to.z) + 1.3)
      }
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
