// The snow that the wind builds out over the edge of a sharp ridge. It curls out over the wall like a wave and carries nobody. tools/ridge.js finds the
// places, as `cornices` of area.json: each is a line of points along the edge, as x, z and how many metres it hangs out there.
import { inShade } from './paint.js'
import { blend, brushed, dye, model, place, sheet } from './shapes.js'

const SNOW = 'fdf4e8',
  WARM = 'ffe9cf',
  BLUE = '9ba6ea',
  DEEP = '6f78cf'
const { ceil, hypot, max, min, sin, PI } = Math
// Across it, from the snow behind the edge over the top to the tip, and back below it to the wall: how far out, as a part of how far it hangs, how
// high, in the same parts, and a little that every one of them has, in metres.
const CURL = [[0, 0, -2.6, -0.25], [0, 0.03, -1.3, 0.02], [0.12, 0.1, -0.3, 0.2], [0.42, 0.12, 0, 0.26], [0.74, 0.05, 0, 0.2], [0.94, -0.09, 0, 0.05], [1, -0.24, 0, -0.12], [0.96, -0.36, 0, -0.2], [0.8, -0.36, 0, -0.25], [0.55, -0.42, 0, -0.35], [0.28, -0.7, 0, -0.6], [0.02, -1.25, -0.25, -1.2]] // prettier-ignore

// One of them round `x`, `z`.
function hanging(piece, height) {
  // Points every metre and a half, with ends that run out.
  const line = []
  for (let i = 0; i < piece.length - 1; i++) {
    const [a, b] = [piece[i], piece[i + 1]],
      n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.5))
    for (let j = i ? 1 : 0; j <= n; j++) line.push([0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * j) / n))
  }
  const [X, , Z] = [line[line.length >> 1][0], 0, line[line.length >> 1][1]],
    low = height(X, Z),
    n = line.length - 1,
    at = line.map(([x, z, out], i) => {
      const [a, b] = [line[max(0, i - 2)], line[min(n, i + 2)]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        [sx, sz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        end = min(1, min(i, n - i) / 2.5)
      // The edge of one that has broken is ragged, and its lumps are as long as somebody is tall.
      const rough = 1 + 0.16 * sin(i * 0.9 + X) + 0.1 * sin(i * 2.3 + Z)
      return { x: x - X, z: z - Z, sx, sz, tx: sz, tz: -sx, y: height(x - sx * 0.8, z - sz * 0.8) - low, out: out * rough * (0.35 + 0.65 * end), end }
    }),
    m = CURL.length - 1
  // Two skins of the same line: what the sun sees, and the hollow below it.
  const skin = (from, to) =>
    sheet(
      n,
      to - from,
      (u, v) => {
        const p = at[Math.round(u * n)],
          [o, h, back, up] = CURL[Math.round(from + v * (to - from))],
          out = o * p.out + back,
          y = p.y + (h * p.out + up) * (up > 0 ? p.end : 1)
        return [p.x + p.sx * out, y, p.z + p.sz * out, v > 0.05 && v < 0.95 ? [p.sx, h - 0.2, p.sz] : [p.tx, 0, p.tz]]
      },
      SNOW,
    )
  const top = dye(skin(0, 6), (x, y, z, up) => blend(blend(SNOW, WARM, 0.5 + 0.5 * sin(x + z)), BLUE, max(0, min(1, 0.75 - up * 1.1)))),
    under = dye(skin(6, m), (x, y, z) => blend(BLUE, DEEP, 0.35 + 0.3 * sin(x * 0.7 + z * 0.9 + y * PI)))
  const o = inShade(place(model([brushed(top, 1.3, 0.34, 1.9), brushed(under, 1.1, 0.3, 1.9)], 1.2, 0.3, 1.8), 220, 26))
  o.position.set(X, low, Z)
  return o
}
// The answer is called on every frame. Each of them is made when the real ground has come under all of it.
export function cornices(scene, world, list = []) {
  const all = list.map((piece) => ({ piece, o: null }))
  let wait = 0
  return () => {
    if (!all.length || wait-- > 0) return
    wait = 1
    const next = all.find(({ o, piece }) => !o && piece.every(([x, z]) => world.sure?.(x, z) ?? true))
    if (!next) return void (wait = 40)
    scene.add((next.o = hanging(next.piece, world.height)))
  }
}
