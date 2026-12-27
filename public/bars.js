// Draws the pubs of pubs.js in front of their houses: a painted sign, a string of lights, two tables, and guests with a mug in their hand.
import * as THREE from 'three'
import { bone, HAND } from './body.js'
import { strays } from './dolls.js'
import { poster, RICH } from './paint.js'
import { GUESTS, POSTS, spot, TABLES } from './pubs.js'
import { beam, brushed, model, pillow, pipe, place } from './shapes.js'
import { skier } from './skier.js'

const WOOD = 'b0663c',
  PLANK = 'c98350',
  DARK = '4a2c3c',
  SNOW = 'fdf4e8',
  BEER = 'f0a030',
  LIGHTS = ['ffd257', 'ff8a4c', 'ffe9a8']
const SEEN = 260, // metres
  READ = 200, // from here on the name is there
  FINE = 30,
  WIDE = 4.2,
  TALL = 0.95,
  UP = 3.05, // where the middle of the sign is
  BACK = -1.9
const last = (g) => brushed(g, 0.1, 0.025, 2.5, true) // painted after what is behind it
const mug = (x, y, z) => [
  last(pipe([[x, y - 0.075, z], [x, y + 0.055, z]], [0.05, 0.052], BEER, { sides: 9 })),
  last(pillow(0.115, 0.06, 0.115, SNOW, 0.8).translate(x, y + 0.075, z)),
]
// The string of lights hangs from the sign to a pole on each side, and sags a little on the way.
const string = (s) => {
  const from = [s * 2.2, 3.3, BACK],
    to = [s * 3.3, 2.7, 1.9],
    at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.9 * t * (1 - t), from[2] + (to[2] - from[2]) * t]
  return [
    beam([s * 3.3, -1.2, 1.9], [s * 3.3, 2.75, 1.9], 0.09, 0.09, WOOD),
    pillow(0.16, 0.12, 0.16, SNOW, 0.8).translate(s * 3.3, 2.8, 1.9),
    last(pipe([0, 0.25, 0.5, 0.75, 1].map(at), 0.012, DARK, { sides: 4 })),
    ...Array.from({ length: 7 }, (_, i) => {
      const [x, y, z] = at((i + 0.5) / 7)
      return last(beam([x, y - 0.17, z], [x, y - 0.03, z], 0.1, 0.1, LIGHTS[i % 3], 1))
    }),
  ]
}
const front = () => [
  ...[-2.2, 2.2].flatMap((x) => [
    beam([x, -1.2, BACK], [x, 3.7, BACK], 0.17, 0.17, WOOD),
    pillow(0.3, 0.2, 0.3, SNOW, 0.75).translate(x, 3.75, BACK),
  ]),
  brushed(beam([-WIDE / 2, UP, BACK], [WIDE / 2, UP, BACK], 0.08, TALL, DARK), 1, 1, 0),
  ...[-1, 1].map((s) => beam([-2.2, UP + s * (TALL / 2 + 0.04), BACK + 0.02], [2.2, UP + s * (TALL / 2 + 0.04), BACK + 0.02], 0.13, 0.09, PLANK)),
  pillow(WIDE + 0.4, 0.17, 0.34, SNOW, 0.5).translate(0, UP + TALL / 2 + 0.15, BACK),
  ...string(-1),
  ...string(1),
  // Each table is a barrel with a round top.
  ...TABLES.flatMap(([x, z], n) => [
    pipe([[x, -0.6, z], [x, 0.25, z], [x, 0.55, z], [x, 1, z]], [0.3, 0.34, 0.35, 0.29], PLANK, { sides: 12 }),
    ...[0.2, 0.8].map((y) => last(pipe([[x, y, z], [x, y + 0.07, z]], [0.355, 0.355], DARK, { sides: 12 }))),
    pipe([[x, 1, z], [x, 1.06, z]], [0.52, 0.52], WOOD, { sides: 14 }),
    pillow(1.04, 0.05, 1.04, PLANK, 0.8).translate(x, 1.07, z),
    ...mug(x - 0.2, 1.18, z + 0.16),
    ...mug(x + 0.24, 1.18, z - 0.08 + 0.1 * n),
  ]),
]
const dressed = (colours, skin, hat) => ({ kind: 0, goofy: false, bag: false, colours, skin, hat })
const LOOKS = [
  dressed([0, 8, 4, 16, 1, 2, 20, 21], 0, true),
  dressed([4, 21, 14, 3, 1, 2, 25, 13], 2, true),
  dressed([3, 9, 13, 28, 1, 2, 21, 31], 1, true),
  dressed([7, 20, 0, 16, 1, 2, 25, 25], 3, true),
  dressed([14, 12, 11, 20, 1, 2, 20, 11], 0, true),
]
// The name between two mugs. A long one gets smaller letters.
function painted(name) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = 1024
  c.height = Math.round((1024 * TALL) / WIDE)
  const h = c.height
  g.fillStyle = '#1f5a48'
  g.fillRect(0, 0, c.width, h)
  g.strokeStyle = '#ffd257'
  g.lineWidth = 7
  g.strokeRect(14, 14, c.width - 28, h - 28)
  for (const [x, s] of [[84, -1], [c.width - 84, 1]]) {
    g.lineWidth = 11
    g.beginPath()
    g.arc(x + s * 28, h / 2 + 10, 22, 0, 7)
    g.stroke()
    g.fillStyle = '#f0a030'
    g.fillRect(x - 28, h / 2 - 36, 56, 88)
    g.fillStyle = '#fff6e4'
    g.beginPath()
    for (const u of [-20, 0, 20]) g.arc(x + u, h / 2 - 38, 19, 0, 7)
    g.fill()
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let size = 112
  const font = () => (g.font = `800 ${size}px Inter, system-ui, sans-serif`)
  for (font(); g.measureText(name).width > c.width - 310; font()) size -= 4
  g.fillText(name, c.width / 2, h / 2 + 6)
  return c
}
const ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  round = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ALONG = new THREE.Vector3(0, 0, 1),
  UPRIGHT = new THREE.Vector3(0, 1, 0)

export async function bars(scene, world, pubs, breathe = async () => {}) {
  if (!pubs.length) return { near: () => [], step() {}, list: [] }
  const shape = model(front(), 0.35, 0.06, 2.2),
    held = model(mug(0, 0, 0), 0.1, 0.025, 2.5)
  await breathe()
  const list = pubs.map((p) => {
    const o = new THREE.Group()
    o.add(place(shape, 18))
    o.position.set(p.x, p.y, p.z)
    o.rotation.y = p.yaw
    o.visible = false
    scene.add(o)
    return { ...p, o, sign: null, far: Infinity }
  })
  // The height of the ground is not known yet for a place that is far away, so it stands in the list.
  world.build(
    pubs.flatMap((p) => {
      const solid = (u, v, w, tall) => {
        const [x, z] = spot(p, u, v)
        return { x, z, w, d: w, a: p.yaw, low: p.y - 1.5, top: p.y + tall, reach: w * 0.71 }
      }
      return [
        ...TABLES.map(([u, v]) => solid(u, v, 0.8, 1.1)),
        ...GUESTS.map(([u, v]) => solid(u, v, 0.6, 1.8)),
        ...POSTS.map(([u, v]) => solid(u, v, 0.25, v < 0 ? 3.7 : 2.7)),
      ]
    }),
  )
  // Only the nearest pubs have guests: two of them, or one on a machine that has enough to do.
  const crews = []
  for (let k = 0; k < (RICH.houses ? 2 : 1); k++) {
    const crew = { at: null, guests: [] }
    for (const [i, [u, v, turn, time]] of GUESTS.entries()) {
      const body = skier(LOOKS[(i + 2 * k) % LOOKS.length], true),
        cup = place(held, 10)
      cup.matrixAutoUpdate = false
      body.add(cup)
      body.visible = false
      scene.add(body)
      crew.guests.push({ body, cup, u, v, turn, time: time * 2, yaw: 0, cheers: 0, shaken: 0 })
      await breathe()
    }
    crews.push(crew)
  }
  const palm = new THREE.Matrix4(),
    tips = new THREE.Quaternion()
  let since = 1
  const around = []
  return {
    list,
    // The guests who are close to a place, for the snowballs.
    near(x, z) {
      around.length = 0
      for (const c of crews) if (c.at) for (const g of c.guests) if (g.x !== undefined && Math.hypot(g.x - x, g.z - z) < 60) around.push(g)
      return around
    },
    // `you` is the skier, and `eye` is where the picture is seen from. `falls` draws whoever lies in the snow, as `draws` in dolls.js does.
    step(you, eye, dt, falls = null) {
      since += dt
      const settle = since > 0.5 // the ground gets finer as you come near
      if (settle) {
        since = 0
        for (const p of list) {
          p.far = Math.hypot(p.x - eye.x, p.z - eye.z)
          p.o.visible = p.far < SEEN && (world.sure?.(p.x, p.z) ?? true)
          if (p.o.visible) p.o.position.y = world.height(p.x, p.z)
          if (p.far < READ && !p.sign) {
            p.sign = poster(painted(p.name), WIDE, TALL, true)
            scene.add(p.sign)
          }
          if (p.sign) p.sign.visible = p.o.visible && p.far < READ
        }
        const near = list.filter((p) => p.o.visible).sort((a, b) => a.far - b.far).slice(0, crews.length)
        for (const c of crews) if (!near.includes(c.at)) c.at = null
        for (const p of near) {
          if (crews.some((c) => c.at === p)) continue
          const c = crews.find((c) => !c.at)
          c.at = p
          for (const g of c.guests) g.yaw = p.yaw + g.turn
        }
      }
      for (const { sign, o, yaw } of list) {
        if (!sign?.visible) continue
        // The paint of the board is drawn a little nearer than it is, and the name lies on top of it.
        sign.position.set(0, UP, BACK + 0.06).applyAxisAngle(UPRIGHT, yaw).add(o.position)
        sign.rotation.y = yaw
        sign.position.lerp(eye, Math.min(0.5, 0.12 / sign.position.distanceTo(eye) + 0.006))
      }
      for (const { at: p, guests } of crews)
        for (const g of guests) {
          const { body, cup } = g
          body.visible = !!p
          if (!p) continue
          const at = { yaw: g.yaw }
          ;[at.x, at.z] = spot(p, g.u, g.v)
          strays(g, at)
          const { x, z } = at,
            near = Math.hypot(x - you.x, z - you.z),
            to = Math.atan2(you.x - x, you.z - z),
            home = p.yaw + g.turn
          // They look round at whoever comes, and raise their mugs.
          const want = near < 16 ? home + Math.max(-1.2, Math.min(1.2, round(to - home))) : home
          g.yaw += round(want - g.yaw) * ease(2.5, dt)
          g.cheers += ((near < 16 && near > 3 ? 1 : 0) - g.cheers) * ease(4, dt)
          g.time += dt
          body.position.set(x, world.height(x, z), z)
          body.quaternion.setFromAxisAngle(UPRIGHT, at.yaw)
          Object.assign(g, { x, y: body.position.y, z })
          if (g.fall) {
            g.n = world.normal(x, z)
            g.posed = false
            cup.visible = false // it lies somewhere in the snow
            body.fine(p.far < FINE)
            if (falls?.(g, body, at.yaw)) continue
          } else cup.visible = true
          if (g.shaken > 0) {
            g.shaken = Math.max(0, g.shaken - dt / 0.9)
            body.quaternion.multiply(tips.setFromAxisAngle(ALONG, 0.22 * g.shaken * Math.sin(g.shaken * 14)))
          }
          body.fine(p.far < FINE)
          if (p.far > 90 && g.posed) continue
          body.pose({ stance: 'drinking', time: g.time, wave: 0.8 * g.cheers, gaze: Math.max(-0.7, Math.min(0.7, round(to - g.yaw))) * g.cheers })
          cup.matrix.copy(body.bones[bone(HAND, 1)]).multiply(palm.makeTranslation(0, 0.03, -0.06))
          cup.matrixWorldNeedsUpdate = true
          g.posed = p.far > 90
        }
    },
  }
}
