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
  out.push(of('board', brushed(tint(new THREE.BoxGeometry(WIDE, TALL, 0.09), 'ffffff', 0, [1, 0, 0]), 1.1, 0.13, 3)))
  plank(-E - 0.03, -E + 0.06, -W, W, -0.03)
  plank(E - 0.06, E + 0.03, -W, W, -0.03)
  for (const e of [-1, 1]) if (e !== s) plank(-E, E, Math.min(e * W, e * (W + 0.09)), Math.max(e * W, e * (W + 0.09)), 0)
  out.push(of('snow', pillow(WIDE + 0.1, 0.2, 0.36, SNOW, 0.45, [1, 0, 0], fine ? 12 : 6).translate(0, E + 0.08, 0.03)))
  return fine ? out : out.map((g) => brushed(g, 1, 1, 0))
}
// Writes the number of a run in a round spot, then its name, and an arrow on the side that it points to.
export function letters(c, { number, name, colour, way }) {
  const g = c.getContext('2d'),
    { width: w, height: h } = c,
    k = h / 214,
    pale = '#fff6e6',
    font = 'Inter, system-ui, sans-serif'
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, w, h)
  g.scale(k, k)
  const W = w / k,
    left = way <= 0,
    side = left ? 105 : W - 105
  g.save()
  g.translate(side, 107)
  g.rotate(way < 0 ? Math.PI : way ? 0 : -Math.PI / 2)
  g.strokeStyle = g.fillStyle = pale
  g.lineWidth = 17
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(-48, 0)
  g.lineTo(48, 0)
  g.moveTo(12, -36)
  g.lineTo(48, 0)
  g.lineTo(12, 36)
  g.stroke()
  g.restore()
  g.fillStyle = pale
  g.textBaseline = 'middle'
  let from = left ? 205 : 50
  const to = left ? W - 50 : W - 205
  if (number) {
    g.font = `700 104px ${font}`
    const wide = Math.max(148, g.measureText(number).width + 60)
    g.beginPath()
    g.roundRect(from, 33, wide, 148, 74)
    g.fill()
    g.fillStyle = { blue: '#295ccc', red: '#db291f', black: '#17121f' }[colour]
    g.textAlign = 'center'
    g.fillText(number, from + wide / 2, 113)
    g.fillStyle = pale
    from += wide + 34
  }
  if (!name) return
  // A long name gets smaller letters, and then two lines.
  g.textAlign = 'left'
  const fits = (text, size) => ((g.font = `700 ${size}px ${font}`), g.measureText(text).width <= to - from)
  const size = [128, 112, 96, 84].find((s) => fits(name, s))
  if (size) return g.fillText(name, from, 113)
  const cut = name.includes(' - ') ? name.indexOf(' - ') + 2 : name.indexOf(' ', name.length / 2 - 3)
  const lines = cut > 1 ? [name.slice(0, cut), name.slice(cut).trim()] : [name]
  const small = [84, 76, 68, 60, 52].find((s) => lines.every((l) => fits(l, s))) || 46
  g.font = `700 ${small}px ${font}`
  lines.forEach((l, i) => g.fillText(l, from, 111 + (i - (lines.length - 1) / 2) * small * 1.08, to - from))
}
