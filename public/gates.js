// What stands on the snow for the timed runs and the speed traps: signs, flags, the banner over the finish, and the beams.
import * as THREE from 'three'
import { KM } from './course.js'
import { poster } from './paint.js'
import { beam, brushed, model, pillow, place } from './shapes.js'
import { fill, RACE } from './text.js'

const WOOD = 'b0663c',
  PLANK = 'b86e40',
  SNOW = 'fdf4e8',
  PALE = '#fff6e6',
  FONT = 'Inter, system-ui, sans-serif'
export const COLOUR = { blue: '#295ccc', red: '#db291f', black: '#17121f' }
const SEEN = 600 // metres
const FLAG = 1.4, // how much bigger than a real one a flag is
  GROWS = 32 // metres. The next gate may be 400 m off, so from here on its flags grow, and look as big as they do at this distance
// A board on two posts, `wide` and `tall`, whose lower edge is 1.5 m up. The posts go deep, because the ground may fall away.
export function board(wide, tall, colour, frame = PLANK) {
  const up = 1.5,
    W = wide / 2,
    out = []
  for (const u of [-W + 0.25, W - 0.25]) {
    out.push(beam([u, -2.4, 0.2], [u, up + tall + 0.35, 0.2], 0.22, 0.22, WOOD))
    out.push(pillow(0.38, 0.26, 0.38, SNOW, 0.75).translate(u, up + tall + 0.42, 0.2))
  }
  const plank = (a, b) => out.push(brushed(beam(a, b, 0.08, 0.1, frame), 0.5, 0.07, 2))
  out.push(brushed(beam([-W, up + tall / 2, 0], [W, up + tall / 2, 0], 0.1, tall, colour), 1, 0.13, 3))
  plank([-W, up, -0.04], [W, up, -0.04])
  plank([-W, up + tall, -0.04], [W, up + tall, -0.04])
  for (const s of [-W, W]) plank([s, up, -0.04], [s, up + tall, -0.04])
  out.push(pillow(wide + 0.1, 0.2, 0.34, SNOW, 0.45).translate(0, up + tall + 0.1, 0.02))
  return model(out, 0.4, 0.08, 2)
}
export const paper = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
// Letters as big as they can be in the room that they have.
export function fit(g, text, x, y, room, size, weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`
  const wide = g.measureText(text).width
  if (wide > room) g.font = `${weight} ${Math.floor((size * room) / wide)}px ${FONT}`
  g.fillText(text, x, y)
}
// One thing that stands still. It is only there while somebody is near, and it follows the ground, which gets finer as they come.
function stand(world, parts, x, z, a) {
  const o = new THREE.Group()
  o.position.set(x, world.height(x, z), z)
  o.rotation.y = a
  o.add(...parts)
  o.visible = false
  return o
}
// The words face those who come down the hill, who look the way that `a` points.
export function words(canvas, w, h, up) {
  const o = poster(canvas, w, h)
  o.position.set(0, up, -0.09)
  o.rotation.y = Math.PI
  return o
}
export const fresh = (o) => (o.material.uniforms.map.value.needsUpdate = true)

const WIDE = 3.5,
  TALL = 1.75
// The sign at the start of a timed run. `best` is a time in words, or nothing, and `stars` are for the goals.
function writeStart(o, course, best, stars) {
  const c = o.userData.canvas,
    g = c.getContext('2d')
  g.clearRect(0, 0, c.width, c.height)
  g.fillStyle = PALE
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  // Two small flags and what this is.
  fit(g, RACE.sign, 384, 58, 420, 44)
  for (const s of [-1, 1]) {
    g.fillStyle = s < 0 ? '#ff6b3d' : '#7db4ff'
    g.beginPath()
    g.moveTo(384 + s * 180, 34)
    g.lineTo(384 + s * 250, 56)
    g.lineTo(384 + s * 180, 78)
    g.fill()
  }
  g.fillStyle = PALE
  const cut = course.name.indexOf(' to ')
  if (cut > 0) {
    fit(g, course.name.slice(0, cut + 3), 384, 140, 690, 82)
    fit(g, course.name.slice(cut + 4), 384, 224, 690, 82)
  } else fit(g, course.name, 384, 182, 690, 128)
  fit(g, fill(RACE.signLong, { long: KM(course.long), drop: course.drop }), 384, best ? 296 : 316, 690, 48, 600)
  if (best) {
    g.fillStyle = '#ffd257'
    fit(g, `${fill(RACE.signBest, { time: best })}  ${stars}`, 384, 350, 690, 48, 700)
  }
  fresh(o)
}
function writeFinish(o, name, span) {
  const c = o.userData.canvas,
    g = c.getContext('2d'),
    k = span / 12 // the cloth is stretched to the width of the run, and the letters must not be
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#c92a20'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = PALE
  for (let i = 0; i < 2; i++)
    for (const s of [0, 1])
      for (let j = i % 2; j < 8; j += 2) g.fillRect((s ? c.width - 32 : 0) + (i * 16), j * 16, 16 / k, 16)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.setTransform(1 / k, 0, 0, 1, c.width / 2, 0)
  fit(g, fill(RACE.finish, { run: name }), 0, 66, (c.width - 120) * k, 84)
  g.setTransform(1, 0, 0, 1, 0, 0)
  fresh(o)
}
// What a trap shows: a speed in metres a second, or what it is for as long as nobody has come through.
function writeTrap(o, speed, best) {
  const c = o.userData.canvas,
    g = c.getContext('2d'),
    kmh = (v) => Math.round(v * 3.6)
  g.fillStyle = '#17121f'
  g.fillRect(0, 0, c.width, c.height)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = PALE
  fit(g, RACE.trap, 256, 44, 460, 46)
  g.fillStyle = '#ffb52e'
  fit(g, speed ? `${kmh(speed)}` : '- - -', 256, 158, 460, 190)
  g.fillStyle = PALE
  fit(g, best ? fill(RACE.trapBest, { speed: kmh(best) }) : RACE.trapUnit, 256, 276, 470, 40, 600)
  fresh(o)
}

export async function gates(scene, world, { courses, traps }, bestOf, breathe, starsOf = () => '') {
  const all = [],
    put = (o) => {
      all.push(o)
      scene.add(o)
      return o
    }
  const solid = (o, wide, tall) => {
    const { x, y, z } = o.position
    world.solids.push({ x, z, w: wide, d: 0.3, top: y + tall + 2, a: o.rotation.y, reach: wide })
  }
  /* ---------- the signs ---------- */
  const frames = {}
  for (const colour of new Set(courses.map((c) => c.colour))) {
    frames[colour] = board(WIDE, TALL, COLOUR[colour].slice(1))
    await breathe()
  }
  const starts = new Map()
  for (const course of courses) {
    const [x, z, a] = course.sign,
      canvas = paper(768, 384),
      face = words(canvas, WIDE - 0.1, TALL - 0.05, 1.5 + TALL / 2),
      o = put(stand(world, [place(frames[course.colour], 30), face], x, z, a))
    face.userData.canvas = canvas
    writeStart(face, course, bestOf(course), starsOf(course))
    starts.set(course.id, face)
    solid(o, WIDE, 4)
    await breathe()
  }
  /* ---------- the traps ---------- */
  const screens = new Map()
  if (traps.length) {
    const post = model(
        [beam([0, -1.5, 0], [0, 2.1, 0], 0.16, 0.16, 'fdf4e8'), ...[0.35, 1.05].map((y) => beam([0, y, 0], [0, y + 0.35, 0], 0.18, 0.18, 'db291f'))],
        ...[0.3, 0.07, 2],
      ),
      // The eye keeps its red at night.
      eye = model([beam([0, 1.7, 0], [0, 2, 0], 0.34, 0.34, 'ff3b24', 0.9)], 0.2, 0.06, 2),
      frame = board(2.6, 1.6, '17121f', '6b57a6')
    for (const t of traps) {
      for (const [x, z] of [t.a, t.b])
        for (const s of [-1, 1])
          put(stand(world, [place(post, 30), place(eye, 30)], x + s * Math.cos(t.yaw) * t.w, z - s * Math.sin(t.yaw) * t.w, t.yaw))
      const canvas = paper(512, 320),
        face = words(canvas, 2.5, 1.52, 1.5 + 0.8),
        o = put(stand(world, [place(frame, 30), face], t.board[0], t.board[1], t.board[2]))
      face.userData.canvas = canvas
      writeTrap(face, 0, 0)
      screens.set(t.id, face)
      solid(o, 2.6, 3.6)
      if (t.warn) {
        const c = paper(512, 320),
          early = words(c, 2.5, 1.52, 1.5 + 0.8),
          g = c.getContext('2d')
        g.fillStyle = PALE
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        fit(g, RACE.trapAhead, 256, 105, 440, 90)
        g.fillStyle = '#ffb52e'
        fit(g, RACE.trapNote, 256, 215, 440, 60)
        solid(put(stand(world, [place(frame, 30), early], ...t.warn)), 2.6, 3.6)
      }
    }
    await breathe()
  }
  /* ---------- the flags of a run ---------- */
  // Two poles with a piece of cloth between them, as at a giant slalom. The next pair shines a little.
  const flag = (colour, em) => {
    const out = [-0.42, 0.42].map((u) => beam([u, -1.6, 0], [u, 1.75, 0], 0.05, 0.05, '3a3050'))
    out.push(brushed(beam([-0.42, 1.18, 0], [0.42, 1.18, 0], 0.04, 0.8, colour, em), 0.45, 0.1, 3))
    return model(out, 0.4, 0.06, 1.5)
  }
  const kits = [flag('db291f', 0), flag('2f6fe0', 0), flag('ff4a2e', 0.55), flag('4d92ff', 0.55)],
    AHEAD = 3,
    pairs = Array.from({ length: AHEAD + 1 }, () => kits.map((k) => [0, 1].map(() => scene.add(Object.assign(place(k, 60), { visible: false })) && scene.children.at(-1))))
  const banner = (() => {
    const canvas = paper(1024, 128),
      cloth = words(canvas, 1, 1.5, 0),
      poles = model([beam([0, -2, 0], [0, 6.2, 0], 0.16, 0.16, '4a3870'), pillow(0.34, 0.34, 0.34, 'ffd257', 0.9).translate(0, 6.3, 0)], 0.5, 0.08, 2),
      [a, b] = [place(poles, 60), place(poles, 60)],
      o = new THREE.Group()
    cloth.userData.canvas = canvas
    o.add(a, b, cloth)
    o.visible = false
    scene.add(o)
    return { o, a, b, cloth }
  })()
  let shown = null, // the course whose flags are out
    from = -1,
    slot = []
  const side = ([x, z, yaw, w], s) => [x + s * Math.cos(yaw) * w, z - s * Math.sin(yaw) * w]
  // Puts the flags at the next few gates of a run, from the one with number `next` on.
  function flags(course, next) {
    if (course === shown && next === from) return
    from = next
    slot = []
    for (const p of pairs) for (const two of p) for (const o of two) o.visible = false
    if (!course) {
      banner.o.visible = false
      return void (shown = null)
    }
    for (let i = next; i < Math.min(next + AHEAD, course.gates.length); i++) {
      const two = pairs[i % pairs.length][(i % 2) + (i === next ? 2 : 0)]
      two.forEach((o, k) => {
        const g = course.gates[i],
          // The start is as wide as the run, but its flags stand where they can be seen.
          [x, z] = side(i ? g : [g[0], g[1], g[2], Math.min(g[3], 4)], k ? 1 : -1)
        o.position.set(x, world.height(x, z), z)
        o.rotation.y = g[2]
        o.scale.setScalar(FLAG)
        o.visible = true
        slot.push(o)
      })
    }
    if (course === shown) return
    shown = course
    const [x, z, yaw, w] = course.gates.at(-1),
      span = Math.min(w, 9) * 2
    writeFinish(banner.cloth, course.name, span)
    banner.o.position.set(x, 0, z)
    banner.o.rotation.y = yaw
    banner.a.position.x = -span / 2
    banner.b.position.x = span / 2
    banner.cloth.scale.x = span
    banner.o.visible = true
  }
  let due = 0
  // Called for every frame. What stands far away is hidden, and the rest is put on the ground again now and then.
  function show(eye, now) {
    for (let i = 0; i < 2 && i < slot.length; i++) {
      const { x, z } = slot[i].position
      slot[i].scale.setScalar(FLAG * Math.max(1, Math.min(6, Math.hypot(x - eye.x, z - eye.z) / GROWS)))
    }
    if (now < due) return
    due = now + 400
    for (const o of all) {
      const d = Math.hypot(o.position.x - eye.x, o.position.z - eye.z)
      o.visible = d < SEEN
      if (o.visible) o.position.y = world.height(o.position.x, o.position.z)
    }
    for (const o of slot) o.position.y = world.height(o.position.x, o.position.z)
    if (!shown) return
    const [x, z, yaw] = shown.gates.at(-1),
      y = [banner.a, banner.b].map((p) => {
        const u = p.position.x
        return (p.position.y = world.height(x + u * Math.cos(yaw), z - u * Math.sin(yaw)))
      })
    banner.cloth.position.y = (y[0] + y[1]) / 2 + 5.3
    banner.cloth.rotation.z = -Math.atan2(y[1] - y[0], banner.b.position.x * 2)
  }
  return {
    show,
    flags,
    sign: (course) => writeStart(starts.get(course.id), course, bestOf(course), starsOf(course)),
    trap: (id, speed, best) => writeTrap(screens.get(id), speed, best),
    // The words are lost with the graphics card.
    again() {
      for (const o of [...starts.values(), ...screens.values(), banner.cloth]) fresh(o)
    },
  }
}
