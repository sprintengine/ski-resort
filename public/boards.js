// The parts of a signpost for a real valley, in the wood and the snow of signs.js: a frame for so many boards, and a board with an
// arrow. The words are written on it here too.
import * as THREE from 'three'
import { of } from './homes.js'
import { beam, brushed, pillow } from './shapes.js'
import { tint } from './paint.js'
export const WIDE = 4.7,
  TALL = 0.98
const GAP = 0.12,
  SNOW = 'fdf4e8',
  E = TALL / 2,
  W = WIDE / 2
// Two posts that go well down into the snow, because the ground may fall away on one side.
export function frame(rows, fine) {
  const h = 1.9 + rows * (TALL + GAP),
    out = []
  for (const u of [-1.8, 1.8]) {
    out.push(of('plain', beam([u, -1.9, 0.24], [u, h - 0.3, 0.24], 0.26, 0.26, 'b0663c')))
    out.push(of('snow', pillow(0.42, 0.3, 0.42, SNOW, 0.75, [1, 0, 0], fine ? 10 : 6).translate(u, h - 0.24, 0.24)))
  }
  for (let i = 0; i < rows; i++)
    out.push(
      of(
        'plain',
        tint(new THREE.PlaneGeometry(WIDE, TALL).translate(0, 1.5 + (i + 0.5) * (TALL + GAP), 0.05), 'a05a35', 0, [1, 0, 0]),
      ),
    )
  return fine ? out : out.map((g) => brushed(g, 1, 1, 0))
}
// `way` is -1 for an arrow to the left of someone who reads it, 0 for straight on and 1 for the right. Whoever reads it sees the
// side where left is right.
export function face(way, fine) {
  const out = [],
    s = -way,
    plank = (y0, y1, x0, x1, deep) =>
      out.push(of('plain', beam([x0, (y0 + y1) / 2, deep], [x1, (y0 + y1) / 2, deep], 0.07, y1 - y0, 'b86e40')))
  if (way) {
    const nose = new THREE.Shape([new THREE.Vector2(s * W, -E), new THREE.Vector2(s * (W + 0.5), 0), new THREE.Vector2(s * W, E)])
    out.push(
      of(
        'plain',
        brushed(
          tint(
            new THREE.ExtrudeGeometry(nose, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045),
            'b86e40',
            0,
            [1, 0, 0],
          ),
          0.28,
          0.08,
          2,
        ),
      ),
    )
  }
  out.push(of('board', brushed(tint(new THREE.BoxGeometry(WIDE, TALL, 0.09), 'ffffff', 0, [1, 0, 0]), 1, 1, 0))) // it is plain, so that nothing crosses the words
  plank(-E - 0.03, -E + 0.06, -W, W, -0.03)
  plank(E - 0.06, E + 0.03, -W, W, -0.03)
  for (const e of [-1, 1]) if (e !== s) plank(-E, E, Math.min(e * W, e * (W + 0.09)), Math.max(e * W, e * (W + 0.09)), 0)
  out.push(of('snow', pillow(WIDE + 0.1, 0.14, 0.3, SNOW, 0.45, [1, 0, 0], fine ? 12 : 6).translate(0, E + 0.09, 0.09)))
  return fine ? out : out.map((g) => brushed(g, 1, 1, 0))
}
// The colours of the boards. They are strong and flat, and the words on them are white, so that they can be read from far away.
const INK = { blue: '#1f4fc4', red: '#cf2318', black: '#17121f', lift: '#2b2f6b', marked: '#c2410c' } // the last one is for the ways with orange flags
const FONT = 'Inter, system-ui, sans-serif'
// What stands in the round spot in place of a number: the front of a train, or something that hangs on a rope.
function sign(g, kind, x) {
  const bar = (x0, y0, x1, y1, r) => (g.beginPath(), g.roundRect(x + x0, 107 + y0, x1 - x0, y1 - y0, r), g.fill())
  const hole = (...a) => {
    const { fillStyle } = g
    g.fillStyle = '#fff'
    bar(...a)
    g.fillStyle = fillStyle
  }
  g.lineWidth = 9
  if (kind === 'rail') {
    bar(-42, -58, 42, 40, 20)
    hole(-29, -36, -4, -4, 5)
    hole(4, -36, 29, -4, 5)
    hole(-30, 12, -14, 27, 8)
    hole(14, 12, 30, 27, 8)
    g.beginPath()
    for (const s of [-1, 1]) (g.moveTo(x + s * 24, 148), g.lineTo(x + s * 40, 168))
    g.stroke()
    return
  }
  g.beginPath()
  g.moveTo(x - 62, 107 - 40)
  g.lineTo(x + 62, 107 - 66)
  g.moveTo(x, 107 - 53)
  g.lineTo(x, 107 - 12)
  g.stroke()
  if (kind === 'drag') {
    g.beginPath()
    g.moveTo(x, 90)
    g.lineTo(x, 150)
    g.moveTo(x - 28, 152)
    g.lineTo(x + 28, 152)
    g.stroke()
  } else if (kind === 'chair') {
    bar(-40, -12, -28, 46, 6)
    bar(-40, 28, 40, 42, 6)
    bar(-40, -12, 40, 12, 8)
  } else {
    bar(-44, -16, 44, 56, 16)
    hole(-31, -3, -4, 24, 5)
    hole(4, -3, 31, 24, 5)
  }
}
// Writes the number of a run in a round spot, then its name, and an arrow on the side that it points to. A lift or a station has a
// picture in the spot, and says how many metres it is to it. The colour goes under the
// words right to the edge of the picture, so that nothing dark mixes into them when they are small.
export function letters(c, { number, name, colour, way, kind, long }) {
  const g = c.getContext('2d'),
    { width: w, height: h } = c,
    k = h / 214,
    ink = INK[colour] || INK.lift
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = ink
  g.fillRect(0, 0, w, h)
  g.scale(k, k)
  const W = w / k,
    left = way <= 0,
    side = left ? 96 : W - 96
  g.save()
  g.translate(side, 107)
  g.rotate(way < 0 ? Math.PI : way ? 0 : -Math.PI / 2)
  g.strokeStyle = '#fff'
  g.lineWidth = 24
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(-50, 0)
  g.lineTo(50, 0)
  g.moveTo(10, -40)
  g.lineTo(50, 0)
  g.lineTo(10, 40)
  g.stroke()
  g.restore()
  g.fillStyle = '#fff'
  g.textBaseline = 'middle'
  let from = left ? 185 : 36
  const to = left ? W - 36 : W - 185
  if (number || kind) {
    g.font = `800 124px ${FONT}`
    const wide = kind ? 170 : Math.max(170, g.measureText(number).width + 60)
    g.beginPath()
    g.roundRect(from, 22, wide, 170, 85)
    g.fill()
    g.fillStyle = ink
    g.textAlign = 'center'
    g.strokeStyle = ink
    if (kind) sign(g, kind, from + wide / 2)
    else g.fillText(number, from + wide / 2, 114)
    g.fillStyle = '#fff'
    from += wide + 30
  }
  if (!name) return
  // A long name gets smaller letters, and then two lines.
  g.textAlign = 'left'
  const fits = (text, size) => ((g.font = `800 ${size}px ${FONT}`), g.measureText(text).width <= to - from)
  if (long) {
    const size = [118, 106, 94, 84, 74, 64].find((s) => fits(name, s)) || 56
    fits(name, size)
    g.fillText(name, from, 76, to - from)
    g.font = `700 72px ${FONT}`
    return g.fillText(long < 1000 ? `${long} m` : `${(long / 1000).toFixed(1)} km`, from, 166)
  }
  const size = [158, 140, 124, 108, 92].find((s) => fits(name, s))
  if (size) return g.fillText(name, from, 114)
  const cut = name.includes(' - ') ? name.indexOf(' - ') + 2 : name.indexOf(' ', name.length / 2 - 3)
  const lines = cut > 1 ? [name.slice(0, cut), name.slice(cut).trim()] : [name]
  const small = [100, 92, 84, 76, 68, 60, 52].find((s) => lines.every((l) => fits(l, s))) || 46
  g.font = `800 ${small}px ${FONT}`
  lines.forEach((l, i) => g.fillText(l, from, 112 + (i - (lines.length - 1) / 2) * small * 1.04, to - from))
}
// A canvas for the words on one board.
export function sheet() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = Math.round((1024 * TALL) / WIDE)
  return c
}
