// What stands on the snow for the race from the top to the bottom: an arch over the start, which is there all day, and what is only put up for
// the race. That is an arch halfway and one for the last kilometre, flags along both sides, and boards with arrows on the outside of every
// bend. There are only as many of those as can be seen, and they go on ahead of whoever races.
import * as THREE from 'three'
import { KM } from './course.js'
import { spot } from './field.js'
import { board, fit, fresh, paper, words } from './gates.js'
import { beam, brushed, model, pillow, place } from './shapes.js'
import { fill, STAMPEDE } from './text.js'

const PALE = '#fff6e6',
  INK = '#17121f',
  APART = 26, // metres from one flag to the next on the same side
  FLAGS = 12, // on each side
  BEFORE = 30, // metres that a flag stays behind whoever passes it
  BENDS = 0.007, // one part of a circle of 140 m
  CHEVRONS = 9,
  STEP = 14, // metres between two boards in the same bend
  LAST = 1000, // metres before the finish
  SEEN = 700
// A leg that is blown up like a long balloon, in two colours.
const leg = (u) => [
  ...Array.from({ length: 6 }, (_, i) => pillow(1.15, 1.2, 1.15, i % 2 ? 'fdf4e8' : 'ff5a2e', 0.6).translate(u, i * 1.02 - 0.5, 0)),
]
// `span` is from one leg to the other. The board over it is as wide.
function arch(span) {
  const u = span / 2,
    out = [...leg(-u), ...leg(u), brushed(beam([-u - 0.5, 6.1, 0], [u + 0.5, 6.1, 0], 0.7, 1.5, 'ff5a2e'), 1, 0.16, 3)]
  return model(out, 0.6, 0.1, 2)
}
function write(face, big, small, span) {
  const { canvas } = face.userData,
    g = canvas.getContext('2d'),
    k = (span + 1) / 12 // the letters must not be as wide as the run
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = INK
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.fillStyle = PALE
  for (const s of [0, 1])
    for (let i = 0; i < 3; i++) for (let j = i % 2; j < 8; j += 2) g.fillRect(s ? canvas.width - ((i + 1) * 16) / k : (i * 16) / k, j * 16, 16 / k, 16)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.setTransform(1 / k, 0, 0, 1, canvas.width / 2, 0)
  const room = canvas.width * k - 130
  if (small) {
    g.fillStyle = '#ffd257'
    fit(g, small, 0, 34, room, 38)
    g.fillStyle = PALE
    fit(g, big, 0, 86, room, 70, 800)
  } else fit(g, big, 0, 66, room, 92, 800)
  g.setTransform(1, 0, 0, 1, 0, 0)
  fresh(face)
}

export function banners(scene, world, lane, name) {
  const half = (s) => spot(lane, s, 0).room,
    faces = [],
    arches = [
      { s: lane.start, big: STAMPEDE.start, small: name.toUpperCase(), stays: true },
      { s: (lane.start + lane.finish) / 2, big: STAMPEDE.half },
      { s: lane.finish - LAST, big: fill(STAMPEDE.left, { far: KM(LAST) }).toUpperCase().replace('KM', 'km') },
    ]
      .filter(({ s }) => s >= lane.start)
      .map(({ s, big, small, stays }) => {
        const p = spot(lane, s, 0),
          span = 2 * Math.min(15, half(s) + 1.2),
          canvas = paper(1024, 128),
          face = words(canvas, span + 0.9, 1.36, 6.1),
          o = new THREE.Group()
        face.position.z = -0.42
        face.userData.canvas = canvas
        write(face, big, small, span)
        faces.push(face)
        o.add(place(arch(span), 60), face)
        const back = face.clone() // whoever comes up to the start reads it as well
        back.position.z = 0.42
        back.rotation.y = 0
        if (stays) o.add(back)
        o.rotation.y = Math.atan2(p.ux, p.uz)
        // The lower leg stands on the snow, and the other one in it.
        const foot = (k) => world.height(p.x + k * (span / 2) * p.uz, p.z - k * (span / 2) * p.ux)
        o.position.set(p.x, 0, p.z)
        o.visible = false
        scene.add(o)
        if (stays)
          for (const k of [-1, 1]) {
            const [x, z] = [p.x + (k * span * p.uz) / 2, p.z - (k * span * p.ux) / 2]
            world.solids.push({ x, z, w: 1, d: 1, top: world.height(x, z) + 6, a: o.rotation.y, reach: 1 })
          }
        return { o, stays, foot }
      }),
    // A tall flag like the feather of a bird, that leans a little.
    feather = (colour) =>
      model(
        [
          beam([0, -1.5, 0], [0, 3.7, 0], 0.06, 0.06, '3a3050'),
          brushed(beam([0.36, 1, 0], [0.36, 3.2, 0], 0.66, 0.05, colour, 0.12), 0.6, 0.12, 3),
          brushed(beam([0.24, 3.2, 0], [0.1, 3.75, 0], 0.4, 0.05, colour, 0.12), 0.4, 0.1, 3),
        ],
        ...[0.4, 0.07, 1.8],
      ),
    kits = ['ff5a2e', 'ffc53d'].map(feather),
    add = (o) => (scene.add(o), (o.visible = false), o),
    flags = Array.from({ length: FLAGS * 2 }, (_, i) => ({ o: add(place(kits[(i >> 1) % 2], 40)), at: null })),
    sheets = [1, -1].map((side) => {
      const canvas = paper(256, 192),
        g = canvas.getContext('2d')
      g.fillStyle = '#ffc53d'
      g.fillRect(0, 0, 256, 192)
      g.fillStyle = INK
      // Seen from in front, `side` 1 points to the left.
      for (const x of [58, 128, 198]) {
        const a = -side * 34
        g.beginPath()
        g.moveTo(x + a * 0.2, 22)
        g.lineTo(x + a, 96)
        g.lineTo(x + a * 0.2, 170)
        g.lineTo(x - a * 0.7, 170)
        g.lineTo(x + a * 0.1, 96)
        g.lineTo(x - a * 0.7, 22)
        g.fill()
      }
      return canvas
    }),
    wood = board(2.2, 1.5, INK.slice(1)),
    boards = Array.from({ length: CHEVRONS }, () => {
      const o = add(new THREE.Group()),
        two = sheets.map((c) => words(c, 2.1, 1.42, 2.25))
      o.add(place(wood, 40), ...two)
      return { o, two, at: null }
    }),
    // Where the boards stand along the whole way: in every bend that is sharp enough, on its outside.
    bends = []
  for (let i = 6, last = -99; i < lane.n - 6; i++) {
    const s = i * lane.D
    if (lane.bend[i] < BENDS || s < lane.start + 30 || s > lane.finish - 10 || s - last < STEP) continue
    last = s
    const side = Math.sign(lane.ux[i - 5] * lane.uz[i + 5] - lane.uz[i - 5] * lane.ux[i + 5]) // 1 where it bends to the right
    bends.push({ s, side })
  }
  // Puts something beside the way, with its back to where it goes.
  function stand(o, s, w, turn = 0) {
    const p = spot(lane, s, 0),
      out = Math.sign(w) * (p.room + Math.abs(w))
    spot(lane, s, out, p)
    o.position.set(p.x, world.height(p.x, p.z), p.z)
    o.rotation.y = Math.atan2(p.ux, p.uz) + turn
  }
  let on = false,
    due = 0
  return {
    // `s` is how far down whoever watches is, or null when there is no race.
    show(s, eye, now) {
      if (now < due && on === (s !== null)) return
      due = now + 250
      on = s !== null
      for (const { o, stays, foot } of arches) {
        o.visible = (on || stays) && Math.hypot(o.position.x - eye.x, o.position.z - eye.z) < SEEN
        if (o.visible) o.position.y = Math.min(foot(-1), foot(1))
      }
      const first = on ? Math.max(1, Math.ceil((s - BEFORE - lane.start) / APART)) : 0
      for (const [i, f] of flags.entries()) {
        // Each keeps its place until it is far enough behind to go to the front.
        const k = i >> 1,
          at = lane.start + (first + ((((k - first) % FLAGS) + FLAGS) % FLAGS)) * APART
        f.o.visible = on && at < lane.finish - 5
        if (!f.o.visible || f.at === at) continue
        f.at = at
        stand(f.o, at, i % 2 ? 0.9 : -0.9)
      }
      const from = bends.findIndex((b) => b.s > s - 10)
      for (const [i, b] of boards.entries()) {
        const n = from < 0 ? -1 : from + ((((i - from) % CHEVRONS) + CHEVRONS) % CHEVRONS),
          at = on && n >= 0 ? bends[n] : null
        b.o.visible = !!at && at.s < s + 420
        if (!b.o.visible || b.at === at) continue
        b.at = at
        // It faces those who come, who look straight on and not yet round the bend.
        stand(b.o, at.s, at.side * 2.2, at.side * 0.25)
        b.two[0].visible = at.side < 0
        b.two[1].visible = at.side > 0
      }
    },
    // The words are lost with the graphics card.
    again() {
      for (const o of [...faces, ...boards.flatMap((b) => b.two)]) fresh(o)
    },
  }
}
