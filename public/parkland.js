// What stands in the snow parks of parks.js: boxes, rails, the sign at the top, and the poles and blue lines that show where a jump begins and where
// its table ends. The jumps and the halfpipes themselves are part of the ground, which chunks.js makes.
import * as THREE from 'three'
import { board, fit, fresh, paper, words } from './gates.js'
import { JIBS, JUMPS, pipeOf } from './parks.js'
import { beam, brushed, model, pillow, pipe, place } from './shapes.js'
import { fill, PARKS } from './text.js'

const SEEN = 700, // metres
  LOOK = 400, // milliseconds between two looks at what is near
  WIDE = 3.5,
  TALL = 1.5
const SNOW = 'fdf4e8',
  STEEL = '5b5578',
  DYE = '3f78d8',
  PALE = '#fff6e6',
  PAINTS = ['e2452f', '2f7fe0', 'f2a52a', '2aa58c', '8a4fc4'],
  HARD = { green: '#2a8f55', blue: '#295ccc', red: '#db291f', black: '#17121f' }
const { cos, hypot, sin } = Math

// A rail or a box, from its first point and along z. `pts` are along its top, as [metres along, metres up], and the legs go down into the snow.
function jib(kind, w, pts, colour) {
  const out = [],
    long = pts.at(-1)[0],
    parts = pts.slice(1).map((b, i) => [pts[i], b])
  if (w < 0.2) {
    out.push(brushed(pipe(pts.map(([s, y]) => [0, y - 0.05, s]), 0.075, colour, { steps: (pts.length - 1) * 3 }), 0.5, 0.05, 3))
    // Both ends bend down, so that nobody is caught by them.
    for (const [[s, y], k] of [[pts[0], -1], [pts.at(-1), 1]]) out.push(beam([0, y - 0.05, s], [0, y - 0.55, s + k * 0.22], 0.13, 0.13, colour))
    for (let s = 0.7; s < long; s += (long - 1.4) / 3 - 1e-6) {
      const [a, b] = parts.find(([, b]) => s <= b[0]) || parts.at(-1),
        y = a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0])
      out.push(beam([0, y - 1.7, s], [0, y - 0.1, s], 0.1, 0.1, STEEL), beam([-0.32, y - 0.62, s], [0.32, y - 0.62, s], 0.08, 0.08, STEEL))
    }
    return model(out, 0.4, 0.06, 2)
  }
  parts.forEach(([a, b], i) => {
    const paint = kind === 'rainbow' ? PAINTS[i % PAINTS.length] : colour,
      put = (x, y, wide, tall, c, ...how) => out.push(brushed(beam([x, a[1] + y, a[0]], [x, b[1] + y, b[0]], wide, tall, c), ...how))
    put(0, -0.05, w, 0.1, SNOW, 0.7, 0.09, 4, true) // what the skis slide on
    for (const k of [-1, 1]) {
      put(k * (w / 2), -0.045, 0.07, 0.13, STEEL, 0.6, 0.05, 2, true)
      put(k * (w / 2 - 0.05), -0.8, 0.08, 1.3, paint, 0.8, 0.11, 3)
    }
  })
  for (const [[s, y], k] of [[pts[0], 0.03], [pts.at(-1), -0.03]]) out.push(beam([0, y - 1.4, s + k], [0, y - 0.1, s + k], w - 0.06, 0.08, colour))
  return model(out, 0.5, 0.08, 2)
}
// A sign with the name of the park, and what there is in it.
function write(face, park) {
  const c = face.userData.canvas,
    g = c.getContext('2d'),
    put = park.lines.flatMap((l) => l.put),
    many = (n, [one, more]) => n && fill(n === 1 ? one : more, { n }),
    all = [
      many(put.filter((o) => JUMPS[o.kind]).length, PARKS.jumps),
      many(put.filter((o) => JIBS[o.kind]).length, PARKS.jibs),
      many(park.lines.filter((l) => l.pipe).length, PARKS.pipes),
    ].filter(Boolean)
  g.clearRect(0, 0, c.width, c.height)
  g.fillStyle = PALE
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  fit(g, park.name, 384, 110, 690, 110)
  fit(g, all.join(' · '), 384, 210, 690, 50, 600)
  // How hard each of its lines is.
  const hard = park.lines.map((l) => HARD[l.hard] || HARD.blue)
  hard.forEach((colour, i) => {
    g.beginPath()
    g.arc(384 + (i - (hard.length - 1) / 2) * 60, 278, 20, 0, 7)
    g.fillStyle = colour
    g.fill()
    g.lineWidth = 6
    g.strokeStyle = PALE
    g.stroke()
  })
  fresh(face)
}

export function parkland(scene, world) {
  const { parks, rails } = world.parks || { parks: [], rails: [] }
  if (!parks.length) return { show() {}, again() {} }
  const faces = [],
    all = [], // { x, z, make, o }, and what is on the snow has `sits`
    models = new Map(),
    once = (key, make) => models.get(key) || models.set(key, make()).get(key),
    wand = (colour) =>
      once(`wand ${colour}`, () =>
        model([beam([0, -0.6, 0], [0, 1.5, 0], 0.05, 0.05, colour), brushed(beam([0, 1.34, 0], [0.46, 1.34, 0], 0.03, 0.3, colour), 0.3, 0.08, 3)], 0.3, 0.05, 2),
      )
  rails.forEach((r, i) => {
    const y = r.pts[0][1],
      pts = r.at.map((s, k) => [s, r.pts[k][1] - y])
    all.push({ x: r.x, z: r.z, y, yaw: r.yaw, make: () => place(jib(r.kind, r.w, pts, PAINTS[i % PAINTS.length]), 25) })
  })
  // A line of blue dye over the snow from one side to the other, which bends with it.
  const dye = (l, s, lat, half) => () => {
    const at = (o) => [l.x + sin(l.yaw) * s + cos(l.yaw) * o, l.z + cos(l.yaw) * s - sin(l.yaw) * o],
      [x0, z0] = at(lat),
      y0 = world.height(x0, z0),
      bits = Array.from({ length: Math.ceil(half * 2) + 1 }, (_, i) => {
        const [x, z] = at(lat - half + (i * half * 2) / Math.ceil(half * 2))
        return [x - x0, world.height(x, z) - y0, z - z0]
      })
    return place(model(bits.slice(1).map((b, i) => brushed(beam(bits[i], b, 0.3, 0.05, DYE), 0.5, 0.12, 2)), 0.5, 0.12, 2), 25)
  }
  for (const park of parks) {
    const [x, z, yaw] = park.sign
    all.push({
      ...{ x, z, yaw, sits: true },
      make() {
        const canvas = paper(768, 320),
          face = words(canvas, WIDE - 0.1, TALL - 0.05, 1.5 + TALL / 2),
          o = new THREE.Group()
        face.userData.canvas = canvas
        write(face, park)
        faces.push(face)
        o.add(place(once('board', () => board(WIDE, TALL, '6b57a6')), 30), face)
        return o
      },
    })
    world.solids?.push({ x, z, w: WIDE, d: 0.3, top: world.height(x, z) + TALL + 4, a: yaw, reach: WIDE })
    for (const l of park.lines) {
      const to = (s, lat) => ({ x: l.x + sin(l.yaw) * s + cos(l.yaw) * lat, z: l.z + cos(l.yaw) * s - sin(l.yaw) * lat, yaw: l.yaw, sits: true })
      for (const o of l.put) {
        const j = JUMPS[o.kind]
        if (!j) continue
        for (const k of [-1, 1]) {
          all.push({ ...to(o.s, o.lat + k * (j.half + 0.5)), make: () => place(wand('e2452f'), 30) })
          all.push({ ...to(o.s + j.table, o.lat + k * (j.half + 1.9)), make: () => place(wand('2f7fe0'), 30) })
        }
        for (const s of [-0.5, j.table]) all.push({ ...to(o.s + s, o.lat), yaw: 0, make: dye(l, o.s + s, o.lat, j.half - 0.2 + (s > 0 ? 1.2 : 0)) })
      }
      if (l.pipe) {
        const { edge } = pipeOf(l.pipe)
        for (let s = 12; s <= l.long - 10; s += 20) for (const k of [-1, 1]) all.push({ ...to(s, k * (edge + 1.2)), make: () => place(wand('f2a52a'), 30) })
      }
    }
  }
  let due = 0
  return {
    // Called for every picture. What is far away is hidden, and everything is only made once somebody comes near, a few things at a time.
    show(eye, now) {
      if (now < due) return
      due = now + LOOK
      const began = performance.now()
      for (const a of all) {
        const d = hypot(a.x - eye.x, a.z - eye.z),
          seen = d < SEEN && (!world.sure || world.sure(a.x, a.z))
        if (seen && !a.o) {
          if (performance.now() - began > 4) {
            due = now
            continue
          }
          a.o = a.make()
          a.o.rotation.y = a.yaw
          scene.add(a.o)
        }
        if (!a.o) continue
        a.o.visible = seen
        if (seen) a.o.position.set(a.x, a.sits ? world.height(a.x, a.z) : a.y, a.z)
      }
    },
    // The words are lost with the graphics card.
    again() {
      for (const o of faces) fresh(o)
    },
  }
}
