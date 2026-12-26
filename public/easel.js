// The easel that stands at every spot that no map shows, with a small picture of a mountain on it. Until somebody comes by, the canvas is
// blank.
import * as THREE from 'three'
import { beam, box, brushed, dice, model, pillow, place } from './shapes.js'
import { poster, tint } from './paint.js'

const SEEN = 420, // metres
  WOOD = '9c6238',
  LINEN = 'f4ead6',
  { sin, PI, hypot } = Math
const W = 1.25, // the canvas
  H = 0.95,
  UP = 1.05,
  LEAN = -0.16
function frame() {
  const out = [],
    top = [0, 2.35, 0.02]
  // Two legs in front and one behind, all of them deep in the snow.
  for (const s of [-1, 1]) out.push(brushed(beam([s * 0.62, -0.7, -0.16], [s * 0.05, top[1], top[2]], 0.075, 0.075, WOOD), 0.4, 0.05, 2))
  out.push(brushed(beam([0, -0.7, 1.05], [0, top[1] - 0.1, 0.08], 0.07, 0.07, WOOD), 0.4, 0.05, 2))
  out.push(brushed(beam([-0.72, UP - 0.05, -0.2], [0.72, UP - 0.05, -0.2], 0.08, 0.13, WOOD), 0.4, 0.05, 2))
  out.push(brushed(tint(box(W + 0.05, H + 0.05, 0.05).rotateX(-LEAN).translate(0, UP + H / 2, -0.1), LINEN), 0.5, 0.07, 2))
  out.push(pillow(0.34, 0.12, 0.2, 'fdf4e8', 0.7).translate(0, top[1] + 0.02, 0.02))
  out.push(pillow(W, 0.08, 0.16, 'fdf4e8', 0.5).translate(0, UP + H + 0.02, -0.03))
  return model(out, 0.35, 0.06, 2)
}
// A mountain at some time of the day, in a few broad strokes. Every spot has a picture of its own.
function picture(c, seed, blank) {
  const g = c.getContext('2d'),
    rnd = dice(seed * 7919 + 17),
    { width: w, height: h } = c,
    skies = [
      ['#5b8fd8', '#9cc4ee', '#f6e3cf'],
      ['#3f3384', '#c0587f', '#ffb27a'],
      ['#2b2f6b', '#6a63b5', '#d9b7dd'],
      ['#6f9fd6', '#f3cfae', '#ffe9c9'],
    ][seed % 4]
  g.fillStyle = '#f6eddb'
  g.fillRect(0, 0, w, h)
  if (blank) {
    g.strokeStyle = '#6b5a7840'
    g.lineWidth = 2.5
    g.beginPath()
    for (let i = 0; i <= 12; i++) g.lineTo(w * (0.1 + (0.8 * i) / 12), h * (0.62 - 0.3 * Math.exp(-(((i - 7) / 2.6) ** 2)) + 0.05 * rnd()))
    g.stroke()
    return c
  }
  const dab = (x, y, l, b, a, colour) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = colour
    g.globalAlpha = 0.75 + 0.25 * rnd()
    g.beginPath()
    g.ellipse(0, 0, l / 2, b / 2, 0, 0, 7)
    g.fill()
    g.restore()
  }
  const at = 0.35 + 0.3 * rnd(),
    peak = 0.2 + 0.1 * rnd(),
    ridge = (u) => 0.72 - (0.72 - peak) * Math.exp(-(((u - at) / 0.24) ** 2)) - 0.12 * Math.exp(-(((u - at - 0.38) / 0.16) ** 2)) + 0.03 * sin(u * 31)
  for (let i = 0; i < 260; i++) {
    const v = rnd()
    dab(rnd() * w, v * h * 0.8, 70, 13, 0.1 * (rnd() - 0.5), skies[Math.min(2, Math.floor(v * 3.6))])
  }
  for (let i = 0; i < 700; i++) {
    const u = rnd(),
      y = ridge(u) + rnd() ** 1.3 * (0.9 - ridge(u)),
      sun = u < at + (y - peak) * 0.25 + 0.05 * (rnd() - 0.5)
    dab(u * w, y * h, 34, 9, (u < at ? -1 : 1) * 0.9 + 0.5 * (rnd() - 0.5), rnd() < 0.2 ? '#7a5d8c' : sun ? '#fff3e2' : '#9a92d6')
  }
  for (let i = 0; i < 240; i++) dab(rnd() * w, h * (0.86 + 0.14 * rnd()), 60, 12, 0.12 * (rnd() - 0.5), rnd() < 0.5 ? '#fdf2e4' : '#c9c3ee')
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w,
      s = 14 + 20 * rnd()
    if (Math.abs(x - w / 2) > w * 0.16) for (let k = 0; k < 5; k++) dab(x, h * 0.92 - k * s * 0.5, s * (1 - k * 0.17), s * 0.5, 0, k % 2 ? '#2f4a5e' : '#3d6570')
  }
  return c
}
// Stands one at each of the `spots`. `found(id)` says whether it has its picture already.
export function easels(scene, world, spots, found) {
  if (!spots.length) return { show() {}, again() {} }
  const shape = frame(),
    all = spots.map((s, i) => {
      // It looks up the hill, to whoever comes down.
      const [nx, , nz] = world.normal(s.x, s.z),
        c = Object.assign(document.createElement('canvas'), { width: 256, height: 194 }),
        o = new THREE.Group(),
        paper = poster(picture(c, i, !found(s.id)), W, H)
      paper.position.set(0, UP + H / 2, -0.14)
      paper.rotation.set(LEAN, PI, 0)
      o.add(place(shape, 60), paper)
      o.rotation.y = hypot(nx, nz) > 0.03 ? Math.atan2(nx, nz) : 0
      o.visible = false
      scene.add(o)
      return { ...s, i, o, c, paper }
    })
  return {
    // Called now and then. The ground gets finer as somebody comes near, and the easel stays on it.
    show(eye) {
      for (const e of all) {
        e.o.visible = hypot(e.x - eye.x, e.z - eye.z) < SEEN
        if (e.o.visible) e.o.position.set(e.x, world.height(e.x, e.z), e.z)
      }
    },
    // Somebody has found one, or begun again.
    again(id) {
      for (const e of all)
        if (!id || e.id === id) {
          picture(e.c, e.i, !found(e.id))
          e.paper.material.uniforms.map.value.needsUpdate = true
        }
    },
  }
}
