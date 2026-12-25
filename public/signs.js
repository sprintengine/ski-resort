// Signposts, where there is a choice of ways. They face people who are coming down the hill.
import * as THREE from 'three'
import { poster, tint } from './paint.js'
import { beam, brushed, pillow, spin } from './shapes.js'
const WIDE = 4.7,
  TALL = 0.98,
  GAP = 0.12,
  SNOW = 'fdf4e8'
const css = (c) =>
  '#' +
  c
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

// `way` is -1 for an arrow to the left of someone looking down the hill, and 1 for the right.
export function plan(world) {
  const [blue, red, black, shelf] = world.runs,
    run = (r, way) => ({ text: r.title, colour: css(r.c), way }),
    lift = { text: 'To the lift', colour: '#4d4a8a', way: 1 }
  return [
    { x: 21, z: -781, a: -0.35, rows: [run(blue, -1), run(red, 1), run(black, 1)] },
    { x: -36, z: -781, a: 0.3, rows: [run(blue, -1), run(red, -1), run(black, 1)] },
    { x: 49, z: -66, a: 0, rows: [run(shelf, -1), run(red, 1)] },
    { x: -46, z: 806, a: 0.35, rows: [lift] },
  ].map((s) => {
    const y = world.height(s.x, s.z),
      top = y + 1.55 + s.rows.length * (TALL + GAP)
    world.solids.push({ x: s.x, z: s.z, w: WIDE - 0.4, d: 0.2, top, a: s.a, reach: WIDE })
    for (let u = -2.2; u <= 2.2; u += 0.5) world.raise(s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a), top)
    const feet = [-1.8, 1.8].map((u) => world.height(s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a)) - y)
    return { ...s, y, feet }
  })
}
// The posts, the painted boards in their wooden frames, and the snow on top of them.
// The boards come after the posts, so that no stroke of a post ever crosses a name.
export const wood = (signs) => {
  const behind = [],
    front = []
  for (const { x, y, z, a, rows, feet } of signs) {
    const h = 1.9 + rows.length * (TALL + GAP),
      W = WIDE / 2,
      put = (list, g) => {
        const { brush } = g
        list.push(Object.assign(spin(g, a).translate(x, y, z), { brush }))
      }
    for (const [i, u] of [-1.8, 1.8].entries()) {
      put(behind, beam([u, feet[i] - 0.5, 0.24], [u, h - 0.3, 0.24], 0.26, 0.26, 'b0663c'))
      put(behind, pillow(0.42, 0.3, 0.42, SNOW, 0.75).translate(u, h - 0.24, 0.24))
      put(behind, pillow(1.5, 0.36, 1.2, SNOW, 1).translate(u, feet[i], 0.24))
    }
    rows.forEach((r, i) => {
      const at = height(rows, i),
        e = TALL / 2,
        s = -r.way, // people look at the board from the side where left is right
        plank = (y0, y1, x0, x1, deep) =>
          put(front, beam([s * x0, at + (y0 + y1) / 2, deep], [s * x1, at + (y0 + y1) / 2, deep], 0.07, y1 - y0, 'b86e40')),
        nose = new THREE.Shape([new THREE.Vector2(s * W, -e), new THREE.Vector2(s * (W + 0.5), 0), new THREE.Vector2(s * W, e)])
      put(behind, tint(new THREE.PlaneGeometry(WIDE, TALL).translate(0, at, 0.05), 'a05a35', 0, [1, 0, 0]))
      put(
        front,
        brushed(
          tint(
            new THREE.ExtrudeGeometry(nose, { depth: 0.09, bevelEnabled: false }).translate(0, at, -0.045),
            'b86e40',
            0,
            [1, 0, 0],
          ),
          0.28,
          0.08,
          2,
        ),
      )
      put(
        front,
        brushed(tint(new THREE.BoxGeometry(WIDE, TALL, 0.09).translate(0, at, 0), r.colour.slice(1), 0, [1, 0, 0]), 1.1, 0.13, 3),
      )
      plank(-e - 0.03, -e + 0.06, -W, W, -0.03)
      plank(e - 0.06, e + 0.03, -W, W, -0.03)
      plank(-e, e, -W - 0.09, -W, 0)
      put(front, pillow(WIDE + 0.1, 0.2, 0.36, SNOW, 0.45).translate(0, at + e + 0.08, 0.03))
    })
  }
  return [behind, front]
}
const height = (rows, i) => 1.5 + (rows.length - i - 0.5) * (TALL + GAP)

export function letter(scene, signs) {
  const W = 1024,
    H = Math.round((W * TALL) / WIDE)
  for (const { x, y, z, a, rows } of signs)
    rows.forEach((r, i) => {
      const c = document.createElement('canvas'),
        g = c.getContext('2d'),
        side = r.way < 0 ? 105 : W - 105
      c.width = W
      c.height = H
      g.strokeStyle = g.fillStyle = '#fff6e6'
      g.lineWidth = 17
      g.lineCap = g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(side - 48 * r.way, H / 2)
      g.lineTo(side + 48 * r.way, H / 2)
      g.moveTo(side + 12 * r.way, H / 2 - 36)
      g.lineTo(side + 48 * r.way, H / 2)
      g.lineTo(side + 12 * r.way, H / 2 + 36)
      g.stroke()
      g.font = '700 142px Inter, system-ui, sans-serif'
      g.textBaseline = 'middle'
      g.textAlign = r.way < 0 ? 'left' : 'right'
      g.fillText(r.text, r.way < 0 ? 205 : W - 205, H / 2 + 8, W - 250)
      const o = poster(c, WIDE, TALL)
      o.position
        .set(0, height(rows, i), -0.07)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), a)
        .add(new THREE.Vector3(x, y, z))
      o.rotation.y = a + Math.PI
      scene.add(o)
    })
}
