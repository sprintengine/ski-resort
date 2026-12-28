// Signposts, where there is a choice of ways. They face people who are coming down the hill.
import * as THREE from 'three'
import { face, letters, sheet, TALL, WIDE } from './boards.js'
import { MADE } from './homes.js'
import { poster, tint } from './paint.js'
import { beam, pillow, spin } from './shapes.js'
import { HINTS } from './text.js'
const GAP = 0.12,
  SNOW = 'fdf4e8'
// `way` is -1 for an arrow to the left of someone looking down the hill, and 1 for the right.
export function plan(world) {
  const [blue, red, black, shelf] = world.runs,
    run = (r, way) => ({ name: r.title, colour: r === shelf ? 'red' : r.name, c: r.c, way }),
    lift = { name: HINTS.toLift, colour: 'lift', c: [0.17, 0.18, 0.42], way: 1 }
  return [
    { x: 21, z: -781, a: -0.35, rows: [run(blue, -1), run(red, 1), run(black, 1)] },
    { x: -36, z: -781, a: 0.3, rows: [run(blue, -1), run(red, -1), run(black, 1)] },
    { x: 49, z: -66, a: 0, rows: [run(shelf, -1), run(red, 1)] },
    { x: -46, z: 806, a: 0.35, rows: [lift] },
  ].map((s) => {
    const y = world.height(s.x, s.z),
      top = y + 1.55 + s.rows.length * (TALL + GAP)
    world.solids.push({ x: s.x, z: s.z, w: WIDE - 0.4, d: 0.2, top, low: y - 1, a: s.a, reach: WIDE })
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
      put(behind, tint(new THREE.PlaneGeometry(WIDE, TALL).translate(0, height(rows, i), 0.05), 'a05a35', 0, [1, 0, 0]))
      for (const g of face(r.way, true)) {
        // In the valley the painter gives every board its colour. Here it is a part of the shape.
        const { col } = g.attributes
        for (let k = 0; k < col.count; k++) {
          if (col.getW(k) === MADE.board) col.setXYZ(k, ...r.c)
          col.setW(k, 0)
        }
        put(front, Object.assign(g.translate(0, height(rows, i), 0), { brush: g.brush }))
      }
    })
  }
  return [behind, front]
}
const height = (rows, i) => 1.5 + (rows.length - i - 0.5) * (TALL + GAP)

export function letter(scene, signs) {
  for (const { x, y, z, a, rows } of signs)
    rows.forEach((r, i) => {
      const c = sheet()
      letters(c, r)
      const o = poster(c, WIDE, TALL, true)
      o.position
        .set(0, height(rows, i), -0.07)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), a)
        .add(new THREE.Vector3(x, y, z))
      o.rotation.y = a + Math.PI
      scene.add(o)
    })
}
