// The small things that make a house look lived in, which every house of the mountain shares: beams that show their grain, wood for the
// stove, a lantern, skis by the door, and icicles.
import * as THREE from 'three'
import { mark } from './facade.js'
import { tint } from './paint.js'
import { beam, blend, box, brushed, dye, mix, pillow, sheet } from './shapes.js'
const { PI, abs, floor, max, min, sin } = Math
const BEAM = 'c68558',
  SNOW = 'fdf4e8',
  FOOT = 2 // metres that a stack or a step goes down into the snow
const tile = (u0, u1, y0, y1, out, c) =>
  tint(
    new THREE.PlaneGeometry(u1 - u0, y1 - y0).rotateY(PI).translate((u0 + u1) / 2, (y0 + y1) / 2, -out - 0.025),
    c,
    0,
    [1, 0, 0],
  )
// A beam that shows its grain, or is laid with boards. It needs no strokes.
export const timber = (a, b, wide, high, c, detail = 'timber') =>
  brushed(mark(beam(a, b, wide, high, c), detail, null, abs(a[0] * 3 + a[1])), 1, 1, 0)
// Split wood for the stove, under the windows of a side. The ground is not flat, so it stands on a foot that goes down as far as the house.
// `pile` says how long it is and how far from the middle of the wall, so that it is solid where it is drawn.
export const PILE = { high: 0.86, deep: 0.5 }
export function pile(W) {
  const long = min(W * 0.55, 3.4)
  return { long, u: long / 2 + 0.35 - W / 2 }
}
export function stack(on, W, fine = true) {
  const { long, u } = pile(W),
    { high: y, deep } = PILE,
    [a, b] = [u - long / 2, u + long / 2],
    log = (g) => on('wood', brushed(mark(g, 'timber', null, 3), 1, 1, 0), 1)
  on(
    'base',
    mark(tint(box(long + 0.3, FOOT + 0.16, deep + 0.1, u, (0.16 - FOOT) / 2, -deep / 2), 'cfc6cc', 0, [1, 0, 0]), 'stone'),
    1,
  )
  on('wood', mark(tile(a, b, 0.16, y, deep, 'c79a70'), 'logs', [long, y - 0.16]), 1)
  for (const x of fine ? [a, b] : []) {
    log(tint(box(0.03, y - 0.16, deep, x, (y + 0.16) / 2, -deep / 2), '9c6a48', 0, [0, 0, 1]))
    log(beam([x, 0.1, -deep - 0.04], [x, y + 0.24, -deep - 0.04], 0.09, 0.09, BEAM))
  }
  on(
    'snow',
    mark(
      brushed(
        pillow(long + 0.16, 0.34, deep + 0.22, SNOW, 0.45, [1, 0, 0], fine ? 10 : 7).translate(u, y + 0.08, -deep / 2 - 0.03),
        0.6,
        0.15,
        fine ? 0.5 : 0,
      ),
      'snow',
    ),
    1,
  )
}
// A lantern on a bracket, and nearer by also two steps and the skis of whoever is at home. Those need `roll`.
export const LAMP = [1.12, 2.05, 0.3] // where the lantern hangs, from the middle of the door, in metres to its side, up, and out of the wall
export function threshold(on, u, roll) {
  const [x, y, z] = [u + LAMP[0], LAMP[1], -LAMP[2]],
    iron = (a, b, t = 0.035) => on('plain', brushed(beam(a, b, t, t, '3a3048'), 1, 1, 0), 1)
  on('plain', mark(tint(new THREE.CylinderGeometry(0.085, 0.065, 0.24, 6, 1).translate(x, y, z), 'ffd890'), 'lantern'), 1)
  on('plain', brushed(tint(new THREE.ConeGeometry(0.15, 0.12, 6).translate(x, y + 0.17, z), '3a3048'), 1, 1, 0), 1)
  if (!roll) return
  on('plain', brushed(tint(new THREE.CylinderGeometry(0.09, 0.07, 0.03, 6).translate(x, y - 0.13, z), '3a3048'), 1, 1, 0), 1)
  iron([x, y + 0.3, 0], [x, y + 0.3, z - 0.04])
  iron([x, y + 0.02, 0], [x, y + 0.3, z * 0.8])
  iron([x, y + 0.3, z], [x, y + 0.16, z], 0.02)
  for (const [deep, y] of [
    [0.95, 0.0],
    [0.5, 0.16],
  ])
    on(
      'base',
      mark(tint(box(1.7 + deep * 0.4, FOOT + y, deep, u, (y - FOOT) / 2, -deep / 2), 'd6cdd2', 0, [1, 0, 0]), 'stone'),
      1,
    )
  const paint = ['d0432c', '2f7f93', 'f0b429', '3f4aa0'],
    first = floor(roll() * 4)
  for (let i = 0; i < 4; i++) {
    const c = paint[(i + first) % 4],
      s = u - 1.0 - i * 0.24 - roll() * 0.05
    for (const o of [0, 0.09]) {
      const lean = roll() * 0.1
      on('plain', brushed(beam([s - o, 0.05, -0.42], [s - o + lean, 1.62 + roll() * 0.12, -0.1], 0.075, 0.025, c), 1, 1, 0), 1)
    }
  }
  on('wood', timber([u - 0.92, 1.18, -0.1], [u - 2, 1.18, -0.1], 0.1, 0.1, BEAM), 1)
}
// Icicles along the edge of a roof, in groups, as they grow where the snow melts over a warm room.
export function icicles(x, y, z0, z1, roll) {
  const p = []
  for (let z = z0; z < z1; z += 0.1 + roll() * 0.16) {
    const long = 0.1 + 0.85 * max(0, sin(z * 1.3 + x) * 0.5 + sin(z * 3.1) * 0.35 + 0.15) * (0.4 + 0.6 * roll()),
      wide = 0.018 + long * 0.045,
      ring = [0, 1, 2].map((i) => [x + wide * Math.cos(i * 2.094 + z), y + 0.04, z + wide * sin(i * 2.094 + z)])
    for (let i = 0; i < 3; i++) p.push(...ring[(i + 1) % 3], ...ring[i], x, y - long, z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return brushed(mark(tint(g, 'dfe8ff'), 'ice'), 1, 1, 0)
}
// The boards under the two slopes of a roof, on a wall that is `W` wide: from the eaves at `h` up to a ridge that is `r` higher. They are
// `dark` where the roof hangs over them, by as much as `shade` says.
export const gable = (W, h, r, out, c, dark, shade = 0) =>
  [-1, 1].map((s) => {
    const inner = 0.76, // how far from the middle the shade of the roof ends
      g = sheet(
        1,
        2,
        (u, v) => {
          const far = v < 0.6 ? mix(1, inner, v / 0.6) : inner * (1 - (v - 0.6) / 0.4)
          return u ? [0, h + r * far, -out - 0.025] : [(s * W * far) / 2, h, -out - 0.025]
        },
        c,
        [1, 0, 0],
      )
    // Both halves face the way that the wall does.
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, -1)
    return dye(g, (x, y) => blend(c, dark, shade + 0.45 * max(0, 1 - (1 - (y - h) / r - abs(x) / (W / 2)) / (1 - inner))))
  })
