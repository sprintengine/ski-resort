// Getting on a chair: how it is timed, and the gate in front of it. People go through the gate when the chair before theirs has left, stand
// where the next one comes round to them with their backs to it, and sit down as it touches the back of their legs.
import * as THREE from 'three'
import { gateAt, SEAT, STANDS } from './queue.js'
import { poster, tint } from './paint.js'
import { beam, box, brushed, dye, blend, model, pillow, pipe, place } from './shapes.js'
const { atan2, cos, exp, hypot, max, min, sin } = Math
const STEEL = '4d4a8a',
  DARK = '3d3a72',
  ORANGE = 'e2552f',
  SNOW = 'fdf4e8',
  BLUE = 'b3b4ea',
  CREAM = 'fff0d8',
  GREEN = '4fd08a',
  RED = 'f0402c'
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

/* ---------- sitting down ---------- */
// Where the middle of somebody who sits is, from where the chair hangs on the rope. They look towards negative z.
export const SITS = { y: -3.15, z: -0.25 }
const DOWN = 0.55, // how many seconds it takes to sit down
  READY = 0.3 // and how much of it they do before the chair is there
// How far somebody sits who has been on a chair for `since` seconds, and how far they have come from where they stood to their place on it.
export function sitting(since) {
  const k = smooth(0, DOWN, since)
  return { sit: mix(READY, 1, k), k }
}
// How much of that there is to see of somebody whose chair is there in `left` seconds. They bend their knees and look for the seat.
export const bracing = (left) => READY * smooth(0.7, 0.1, left)
// Where they are on the chair, as [across, up, along]. `ground` is how high the snow is under them, measured from the rope, and `late`
// how far behind their place somebody stood who came just in time.
export function seatAt(seat, since, ground = -3.2, late = null) {
  const { sit, k } = sitting(since),
    [x, z] = late || [seat, -STANDS]
  return { sit, k, at: [mix(x, seat, k), mix(ground, SITS.y, k), mix(z, SITS.z, k)] }
}
// How far the bar over the knees is up, from 0 to 1, on a chair that is `d` metres round. The way up is `run` metres long, and each wheel takes
// it round over `bend` metres. It comes down once they all sit, and goes up before the top.
export function raised(d, run, bend) {
  const whole = 2 * (run + bend)
  if (d > run + bend + 9) return smooth(whole - bend - 7, whole - bend - 1, d)
  return max(1 - smooth(6, 13, d), smooth(run - 20, run - 8, d) * (1 - smooth(run + bend + 2, run + bend + 9, d)))
}
export const HINGE = [-2.12, 0.5] // how high the bar turns, and how far back
export const LIFTED = 1.45 // radians

/* ---------- the gate ---------- */
const FLAP = 0.56,
  HALF = 0.12, // from the middle of a post to where its flap turns
  OPEN = 1.42
// Whether somebody who is `s` metres back in a lane, with `left` chairs to go before theirs, needs the gate to be open.
export const passes = (lane, s, left, moves) => {
  const past = s - gateAt(lane)
  return past > -0.9 && past < 1.4 && (moves || (left > 2.2 && left < 3.1))
}
const turnTo = (x, z) => atan2(-z, x) // how far to turn something that reaches out to positive x
const wrap = (a) => atan2(sin(a), cos(a))
const snowy = (g) => dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, 0.5 - n)))

// A post of the gate, which looks towards negative z as people do who go through it. `lamp` is 1 or -1 for a post that has the light of a lane.
function post(lamp) {
  const parts = [
    tint(box(0.36, 0.5, 1, 0, -0.14, 0), '9a93a8', 0, [0, 0, 1]),
    brushed(tint(box(0.22, 0.98, 0.84, 0, 0.58, 0), STEEL, 0, [0, 1, 0]), 0.4, 0.07, 2),
    brushed(tint(box(0.24, 0.2, 0.86, 0, 0.9, 0), ORANGE, 0, [0, 0, 1]), 0.4, 0.06, 2),
    tint(box(0.28, 0.06, 0.92, 0, 1.09, 0), DARK, 0, [0, 0, 1]),
    snowy(pillow(0.32, 0.13, 0.96, SNOW, 0.6).translate(0, 1.16, 0)),
    // Where they hold their pass, on the side that they come from.
    brushed(tint(box(0.17, 0.24, 0.04, 0, 0.88, 0.44), DARK), 0.1, 0.03, 2, true),
    brushed(tint(box(0.1, 0.13, 0.02, 0, 0.9, 0.47), CREAM, 0.35), 0.06, 0.02, 2, true),
  ]
  for (const s of lamp ? [-lamp] : [-1, 1]) parts.push(tint(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8).translate(s * HALF, 0.7, 0), CREAM, 0, [0, 1, 0]))
  if (lamp)
    parts.push(
      tint(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 8).translate(0, 1.45, -0.2), DARK, 0, [0, 1, 0]),
      brushed(tint(box(0.2, 0.42, 0.14, 0, 1.95, -0.2), DARK, 0, [0, 1, 0]), 0.2, 0.04, 2),
      snowy(pillow(0.26, 0.1, 0.22, SNOW, 0.7).translate(0, 2.18, -0.2)),
    )
  return parts
}
// Half of what closes a lane: a padded wing that turns about its end.
const flap = () =>
  model(
    [
      pipe(
        [
          [0, 0.44, 0],
          [FLAP * 0.7, 0.44, 0],
          [FLAP, 0.52, 0],
          [FLAP, 0.9, 0],
          [FLAP * 0.7, 0.99, 0],
          [0, 0.99, 0],
        ],
        0.026,
        CREAM,
        { sides: 6 },
      ),
      brushed(pillow(FLAP * 0.86, 0.4, 0.07, ORANGE, 0.3).translate(FLAP * 0.48, 0.715, 0), 0.22, 0.05, 2),
    ],
    0.2,
    0.035,
    1.8,
  )
const lamp = (c, y) => model([brushed(tint(new THREE.SphereGeometry(0.065, 10, 8).translate(0, y, -0.12), c, 0.95), 0.05, 0.03, 2)], 0.05, 0.03, 2)
let shapes = null
// What a sign says, on its board.
const words = new Map()
function board(text, colour) {
  if (words.has(text)) return words.get(text)
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = 512
  c.height = 224
  g.fillStyle = colour
  g.fillRect(0, 0, 512, 224)
  // A pale edge.
  g.fillStyle = '#fff6e6'
  for (const [x, y, w, h] of [[10, 10, 492, 12], [10, 202, 492, 12], [10, 10, 12, 204], [490, 10, 12, 204]]) g.fillRect(x, y, w, h) // prettier-ignore
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '800 88px Inter, system-ui, sans-serif'
  g.fillText(text, 256, 118, 440)
  words.set(text, c)
  return c
}

// Puts up the gate of a lift that has the two `lanes`, with a post for the passes at each side of the mouth. A chair also has a line on the snow where they
// wait and one where they get on. `chair` says whether it is one. The answer moves the gate.
export function gateway(scene, height, lanes, chair) {
  shapes ??= { flap: flap(), red: lamp(RED, 2.05), green: lamp(GREEN, 1.86) }
  const [a, b] = lanes,
    mid = (i) => [(a.pts[i][0] + b.pts[i][0]) / 2, (a.pts[i][1] + b.pts[i][1]) / 2],
    way = (i) => {
      const [p, q] = [mid(i), mid(i - 1)],
        l = hypot(q[0] - p[0], q[1] - p[1])
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
    },
    // Three places across the lanes at one of their points, with how high the snow is.
    across = (i, [fx, fz], wide) =>
      [-1, 0, 1].map((k) => {
        const [x, z] = mid(i),
          [u, v] = [x - fz * wide * k, z + fx * wide * k]
        return [u, height(u, v), v]
      }),
    into = way(3),
    yaw = atan2(-into[0], -into[1]),
    turned = (g, [x, y, z], by) => {
      const { brush } = g
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(by).setPosition(x, y, z))
      g.attributes.along.applyMatrix4(new THREE.Matrix4().makeRotationY(by))
      return Object.assign(g, brush && { brush })
    },
    still = [],
    posts = across(2, into, 1.5)
  posts.forEach((p, i) => still.push(...post(i - 1).map((g) => turned(g, p, yaw))))
  // The posts at the mouth, where every pass is read once.
  const m = a.mouth ?? 3,
    out = way(m)
  for (const p of across(m, out, 1.5)) still.push(...post(0).map((g) => turned(g, p, atan2(-out[0], -out[1]))))

  const near = [],
    put = (shape, [x, y, z], by, order = 30) => {
      const o = place(shape, 14, order)
      o.position.set(x, y, z)
      o.rotation.y = by
      scene.add(o)
      return o
    }
  if (chair) {
    const [fx, fz] = a.ahead,
      line = (i, ahead, wide, colour) => {
        const [x, z] = mid(i),
          pts = Array.from({ length: 7 }, (_, k) => {
            const w = mix(-wide, wide, k / 6),
              [u, v] = [x + fx * ahead - fz * w, z + fz * ahead + fx * w]
            return [u, height(u, v) + 0.03, v]
          })
        pts.forEach((p, k) => k && still.push(brushed(beam(pts[k - 1], p, 0.2, 0.05, colour), 0.3, 0.07, 2)))
      },
      sign = (i, beside, ahead, text, colour, [dx, dz]) => {
        const [x, z] = mid(i),
          [u, v] = [x + fx * ahead - fz * beside, z + fz * ahead + fx * beside],
          y = height(u, v),
          by = atan2(-dx, -dz)
        still.push(
          tint(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8).translate(u, y + 0.8, v), DARK, 0, [0, 1, 0]),
          snowy(pillow(0.7, 0.26, 0.7, SNOW, 0.9).translate(u, y, v)),
          turned(brushed(tint(box(0.98, 0.46, 0.05, 0, 0, 0), DARK, 0, [1, 0, 0]), 0.3, 0.05, 2), [u, y + 1.72, v], by),
          turned(snowy(pillow(1.04, 0.12, 0.16, SNOW, 0.6)), [u, y + 1.98, v], by),
        )
        const o = poster(board(text, colour), 0.92, 0.4, true)
        o.position.set(u - dx * 0.05, y + 1.72, v - dz * 0.05)
        o.rotation.y = by
        scene.add(o)
        near.push(o)
      }
    line(1, 0.5, SEAT + 0.65, RED)
    line(0, 0.5, SEAT + 0.6, GREEN)
    sign(1, 2, 0.3, 'Wait here', '#c8371f', way(2))
    sign(0, -2, 1, 'Get on here', '#23845a', way(1))
  }
  const fixed = place(model(still, 0.3, 0.05, 1.7), 25)
  scene.add(fixed)
  const sides = [0, 1].map((i) => {
    const s = i ? 1 : -1,
      ends = [posts[1], posts[i ? 2 : 0]]
    return {
      open: 0,
      red: put(shapes.red, ends[1], yaw),
      green: put(shapes.green, ends[1], yaw),
      flaps: ends.map(([x, y, z], k) => {
        const out = k ? -s : s, // which way it reaches, across the lane
          [dx, dz] = [-into[1] * out, into[0] * out],
          shut = turnTo(dx, dz)
        return { shut, by: Math.sign(wrap(turnTo(...into) - shut)) * OPEN, o: put(shapes.flap, [x + dx * HALF, y, z + dz * HALF], shut) }
      }),
    }
  })
  return {
    // `open` says for the left lane and the right one whether somebody goes through.
    step(open, eye, dt) {
      sides.forEach((q, i) => {
        q.open += ((open[i] ? 1 : 0) - q.open) * (1 - exp(-(open[i] ? 11 : 5) * dt))
        for (const f of q.flaps) f.o.rotation.y = f.shut + f.by * q.open
        q.green.visible = q.open > 0.4
        q.red.visible = !q.green.visible
      })
      const [x, z] = mid(1),
        seen = hypot(x - eye.x, z - eye.z) < 90
      for (const o of near) o.visible = seen
    },
  }
}
