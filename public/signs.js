// Signposts, where there is a choice of ways. They face people who are coming down the hill.
import * as THREE from 'three'
import { poster, tint } from './paint.js'
const WIDE = 3.6,
  TALL = 0.66,
  GAP = 0.12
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
  const [blue, red, black] = world.runs,
    run = (r, way) => ({ text: r.title, colour: css(r.c), way }),
    lift = { text: 'To the lift', colour: '#4d4a8a', way: 1 }
  return [
    { x: 21, z: -781, a: -0.35, rows: [run(blue, -1), run(red, 1), run(black, 1)] },
    { x: -36, z: -781, a: 0.3, rows: [run(blue, -1), run(red, -1), run(black, 1)] },
    { x: -46, z: 806, a: 0.35, rows: [lift] },
  ].map((s) => {
    const y = world.height(s.x, s.z),
      top = y + 1.55 + s.rows.length * (TALL + GAP)
    world.solids.push({ x: s.x, z: s.z, w: WIDE - 0.4, d: 0.2, top, a: s.a, reach: WIDE })
    for (let u = -1.6; u <= 1.6; u += 0.5) world.raise(s.x + u * Math.cos(s.a), s.z - u * Math.sin(s.a), top)
    return { ...s, y }
  })
}
// The posts and the planks, to be painted with everything else that is made of wood.
export const wood = (signs) =>
  signs.flatMap(({ x, y, z, a, rows }) => {
    const h = 1.9 + rows.length * (TALL + GAP),
      put = (g, c) => tint(g.rotateY(a).translate(x, y, z), c)
    return [
      ...[-1.3, 1.3].map((u) => put(new THREE.CylinderGeometry(0.08, 0.1, h, 7).translate(u, h / 2 - 0.4, 0.1), '6b3a34')),
      ...rows.map((r, i) => put(new THREE.BoxGeometry(WIDE, TALL, 0.09).translate(0, height(rows, i), 0), r.colour.slice(1))),
    ]
  })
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
      g.font = '700 108px Inter, system-ui, sans-serif'
      g.textBaseline = 'middle'
      g.textAlign = r.way < 0 ? 'left' : 'right'
      g.fillText(r.text, r.way < 0 ? 205 : W - 205, H / 2 + 6, W - 260)
      const o = poster(c, WIDE, TALL)
      o.position
        .set(0, height(rows, i), -0.07)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), a)
        .add(new THREE.Vector3(x, y, z))
      o.rotation.y = a + Math.PI
      scene.add(o)
    })
}
