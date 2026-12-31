// The parts of a signpost for a real valley, in the wood and the snow of signs.js: a frame for so many boards, and a board with an
// arrow. The words are written on it here too.
import * as THREE from 'three'
import { of } from './homes.js'
import { beam, brushed, pillow, pipe } from './shapes.js'
import { tint } from './paint.js'
import { gradeOf, OURS, paints } from './signage.js'
export const WIDE = 4.7,
  TALL = 0.98
const GAP = 0.12,
  SNOW = 'fdf4e8',
  E = TALL / 2,
  W = WIDE / 2
const smooth = (g) => brushed(g, 1, 1, 0) // steel and paint show no strokes
// The posts go well down into the snow, because the ground may fall away on one side. signage.js says how many there are and what they are made of.
export function frame(rows, fine, look = OURS) {
  const h = 1.9 + rows * (TALL + GAP),
    out = [],
    { posts, post, thick, round, snow, pad, cap } = look
  for (const u of posts === 1 ? [0] : [-1.8, 1.8]) {
    const [low, top] = [
      [u, -1.9, 0.24],
      [u, h - 0.3, 0.24],
    ]
    out.push(of('plain', round ? smooth(pipe([low, [u, h / 2 - 1, 0.24], top], thick / 2, post, { sides: fine ? 8 : 5, steps: 2 })) : beam(low, top, thick, thick, post)))
    // A soft mat round the foot of the post, as many have where people ski close by, and a cap in another colour.
    if (pad) out.push(of('plain', smooth(pipe([[u, -1.6, 0.24], [u, 0, 0.24], [u, 1.34, 0.24]], thick / 2 + 0.14, pad, { sides: fine ? 10 : 5, steps: 2 }))))
    if (cap) out.push(of('plain', smooth(pipe([[u, h - 0.5, 0.24], [u, h - 0.3, 0.24], [u, h - 0.08, 0.24]], thick / 2 + 0.03, cap, { sides: fine ? 8 : 5, steps: 2 }))))
    if (snow) out.push(of('snow', pillow(thick + 0.16, 0.3, thick + 0.16, SNOW, 0.75, [1, 0, 0], fine ? 10 : 6).translate(u, h - 0.24, 0.24)))
  }
  for (let i = 0; i < rows; i++)
    out.push(
      of(
        'plain',
        tint(new THREE.PlaneGeometry(WIDE, TALL).translate(0, 1.5 + (i + 0.5) * (TALL + GAP), 0.05), look.back, 0, [1, 0, 0]),
      ),
    )
  return fine ? out : out.map((g) => brushed(g, 1, 1, 0))
}
// `way` is -1 for an arrow to the left of someone who reads it, 0 for straight on and 1 for the right. Whoever reads it sees the
// side where left is right.
export function face(way, fine, look = OURS) {
  const out = [],
    s = -way,
    plank = (y0, y1, x0, x1, deep) =>
      out.push(of('plain', beam([x0, (y0 + y1) / 2, deep], [x1, (y0 + y1) / 2, deep], 0.07, y1 - y0, look.trim)))
  if (way && look.nose) {
    const nose = new THREE.Shape([new THREE.Vector2(s * W, -E), new THREE.Vector2(s * (W + 0.5), 0), new THREE.Vector2(s * W, E)])
    // Without a wooden frame the point is painted like the rest of the board.
    out.push(
      of(
        look.framed ? 'plain' : 'board',
        brushed(
          tint(
            new THREE.ExtrudeGeometry(nose, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045),
            look.framed ? look.trim : 'ffffff',
            0,
            [1, 0, 0],
          ),
          ...(look.framed ? [0.28, 0.08, 2] : [1, 1, 0]),
        ),
      ),
    )
  }
  out.push(of('board', brushed(tint(new THREE.BoxGeometry(WIDE, TALL, 0.09), 'ffffff', 0, [1, 0, 0]), 1, 1, 0))) // it is plain, so that nothing crosses the words
  if (look.framed) {
    plank(-E - 0.03, -E + 0.06, -W, W, -0.03)
    plank(E - 0.06, E + 0.03, -W, W, -0.03)
  }
  for (const e of [-1, 1]) if (look.framed && (e !== s || !look.nose)) plank(-E, E, Math.min(e * W, e * (W + 0.09)), Math.max(e * W, e * (W + 0.09)), 0)
  if (look.snow) out.push(of('snow', pillow(WIDE + 0.1, 0.14, 0.3, SNOW, 0.45, [1, 0, 0], fine ? 12 : 6).translate(0, E + 0.09, 0.09)))
  return fine ? out : out.map((g) => brushed(g, 1, 1, 0))
}
const FONT = 'Inter, system-ui, sans-serif'
// What stands in the round spot in place of a number: the front of a train, or something that hangs on a rope.
function sign(g, kind, x, under) {
  const bar = (x0, y0, x1, y1, r) => (g.beginPath(), g.roundRect(x + x0, 107 + y0, x1 - x0, y1 - y0, r), g.fill())
  const hole = (...a) => {
    const { fillStyle } = g
    g.fillStyle = under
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
// The mark of a difficulty: a circle, a square or a diamond in the colour that it has there. A white line keeps it apart from a dark board.
function mark(g, [colour, shape], x, y, r, line) {
  g.beginPath()
  if (shape === 'circle') g.arc(x, y, r, 0, Math.PI * 2)
  else if (shape === 'square') g.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76)
  else for (const [u, v] of [[0, -1.16], [1.16, 0], [0, 1.16], [-1.16, 0]]) g.lineTo(x + u * r, y + v * r)
  g.closePath()
  g.fillStyle = colour
  g.fill()
  if (!line) return
  g.strokeStyle = '#fff'
  g.lineWidth = 8
  g.lineJoin = 'miter'
  g.stroke()
}
const dark = (c) => [1, 3, 5].reduce((s, i, k) => s + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) < 140
// Writes the number of a run in a round spot or the mark of its difficulty, then its name, and an arrow on the side that it points to. A lift or a station has a
// picture in the spot, and says how many metres it is to it. The colour goes under the
// words right to the edge of the picture, so that nothing dark mixes into them when they are small. `look` is from signage.js.
export function letters(c, row, look = OURS) {
  const { number, colour, way, kind, long } = row,
    name = look.caps ? row.name?.toUpperCase() : row.name,
    g = c.getContext('2d'),
    { width: w, height: h } = c,
    k = h / 214,
    [under, ink] = paints(look, row),
    grade = gradeOf(look, colour),
    big = look.weight
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = under
  g.fillRect(0, 0, w, h)
  g.scale(k, k)
  const W = w / k,
    left = way <= 0,
    side = left ? 96 : W - 96
  if (look.bar && grade) {
    g.fillStyle = grade[0]
    g.fillRect(0, 195, W, 19)
  }
  if (look.edge) {
    g.strokeStyle = look.edge
    g.lineWidth = 7
    g.beginPath()
    const open = look.nose && way ? 60 : 0 // the line stays open where the board ends in a point
    g.roundRect(way < 0 ? 9 - open : 9, 9, W - 18 + open, 196, 14)
    g.stroke()
  }
  // The arrow may be in a box or in a round spot of its own, dark on white or white on the colour of the run.
  const boxed = look.arrow === 'box' ? ['#ffffff', '#17121f'] : look.arrow === 'disc' ? [grade ? grade[0] : ink, grade ? '#ffffff' : under] : null
  if (boxed) {
    g.fillStyle = boxed[0]
    g.beginPath()
    g.roundRect(side - 74, 33, 148, 148, look.arrow === 'disc' ? 74 : 12)
    g.fill()
  }
  g.save()
  g.translate(side, 107)
  g.rotate(way < 0 ? Math.PI : way ? 0 : -Math.PI / 2)
  g.strokeStyle = boxed ? boxed[1] : ink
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
  g.textBaseline = 'middle'
  let from = left ? 185 : 36
  let to = left ? W - 36 : W - 185
  const
    // On a board of one colour the spot has the colour of the run, and on one in the colour of the run it is white.
    own = grade && under !== grade[0],
    spot = own ? grade[0] : ink,
    inside = own ? '#ffffff' : under
  if (grade && look.mark === 'box') {
    // In a white box at the other end of the board.
    const x = left ? W - 96 : 96
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.roundRect(x - 74, 33, 148, 148, 12)
    g.fill()
    mark(g, grade, x, 107, 52)
    if (left) to = W - 190
    else from = 190
  } else if (grade && look.mark === 'shape') {
    mark(g, own ? grade : [ink, grade[1]], from + 80, 107, 64, own && dark(under))
    if (number) {
      g.font = `800 ${number.length > 2 ? 52 : 72}px ${FONT}`
      g.textAlign = 'center'
      g.fillStyle = inside
      g.fillText(number, from + 80, 111)
    }
    from += 180
  } else if (number || kind) {
    g.font = `800 124px ${FONT}`
    const wide = kind ? 170 : Math.max(170, g.measureText(number).width + 60)
    g.beginPath()
    g.roundRect(from, 22, wide, 170, 85)
    g.fillStyle = spot
    g.fill()
    if (own && dark(under)) {
      g.strokeStyle = '#fff'
      g.lineWidth = 8
      g.stroke()
    }
    g.fillStyle = g.strokeStyle = inside
    g.textAlign = 'center'
    if (kind) sign(g, kind, from + wide / 2, spot)
    else g.fillText(number, from + wide / 2, 114)
    from += wide + 30
  } else if (own) {
    // A run without a number on a board of one colour still says how hard it is.
    mark(g, grade, from + 62, 107, 50, dark(under))
    from += 145
  }
  g.fillStyle = ink
  if (!name) return
  // A long name gets smaller letters, and then two lines.
  g.textAlign = 'left'
  const fits = (text, size) => ((g.font = `${big} ${size}px ${FONT}`), g.measureText(text).width <= to - from)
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
  g.font = `${big} ${small}px ${FONT}`
  lines.forEach((l, i) => g.fillText(l, from, 112 + (i - (lines.length - 1) / 2) * small * 1.04, to - from))
}
// A canvas for the words on one board.
export function sheet() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = Math.round((1024 * TALL) / WIDE)
  return c
}
