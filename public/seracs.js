// The seracs of an icefall: towers of blue ice that stand where a glacier has been torn apart. tools/icefall.js says where they are, as `seracs` of area.json:
// each is x, z, how wide, how tall, how it is turned and how far it leans, in metres. Those of one square of ground are one thing to draw, which is
// made when somebody comes near.
import { inShade } from './paint.js'
import { place, blend, brushed, dice, dye, model, pillow, sheet, spin } from './shapes.js'
const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math
const SNOW = 'fdf4e8',
  PALE = 'cfe2fa',
  ICE = '8fb8f0',
  DEEP = '4f78cc',
  SQUARE = 48, // metres
  SEEN = 1100, // metres from which they are made
  GONE = 1400, // and from which they are taken away again
  SUNK = 2.5 // metres below the snow

// One tower, with its foot at 0. It has six uneven sides with edges between them, and layers that every winter has left in it.
function tower(wide, tall, turn, lean, roll) {
  const N = 6,
    out = Array.from({ length: N }, () => 0.62 + 0.62 * roll()),
    turnOf = Array.from({ length: N }, (_, i) => ((i + 0.5 * (roll() - 0.5)) / N) * 2 * PI),
    steps = [-SUNK, 0, 0.3, 0.62, 0.9, 1],
    waist = steps.map((_, i) => (i > 4 ? 0.62 : 1.12 - 0.08 * i + 0.34 * (roll() - 0.5))),
    layer = 0.7 + 0.8 * roll(),
    corner = (k, i) => {
      const y = i ? steps[i] * tall : -SUNK,
        r = (wide / 2) * out[k % N] * waist[i],
        a = turnOf[k % N] + 0.05 * i * (k % 2 ? 1 : -1)
      return [cos(a) * r, y - (i > 3 ? 0.3 * tall * abs(sin((k % N) * 0.55 + turn)) : 0.05 * tall * sin((k % N) * 2.3 + i)), sin(a) * r + lean * max(0, y / tall) ** 1.4]
    },
    all = []
  for (let k = 0; k < N; k++)
    for (let i = 0; i < steps.length - 1; i++) {
      const [a, b, c, d] = [corner(k, i), corner(k + 1, i), corner(k, i + 1), corner(k + 1, i + 1)],
        along = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = hypot(...along) || 1
      const side = sheet(1, 1, (u, v) => [0, 1, 2].map((q) => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (c[q] * (1 - u) + d[q] * u) * v), ICE, i % 2 ? [0, -1, 0] : along.map((q) => q / l)),
        shade = roll()
      // Blue where it is thick and dark, white where the sun and the wind have been at it.
      dye(side, (x, y) => blend(blend(PALE, ICE, 0.2 + 0.8 * shade), DEEP, max(0, min(0.9, 0.62 - (y / tall) * 0.7 + 0.3 * sin(y / layer + k * 0.8)))))
      all.push(brushed(side, 0.75 + wide * 0.2, 0.26 + wide * 0.06, 1.35))
    }
  // The snow on top of it lies on the slant that it broke off at, and the drift is round its foot.
  const tops = Array.from({ length: N }, (_, k) => corner(k, 5)),
    mid = [0, 1, 2].map((q) => tops.reduce((v, p) => v + p[q], 0) / N),
    lid = sheet(N, 2, (u, v) => {
      const p = tops[Math.round(u * N) % N],
        edge = v === 0 ? 1.12 : v === 1 ? 0 : 0.8
      return [mid[0] + (p[0] - mid[0]) * edge, mid[1] + (p[1] - mid[1]) * edge + (v === 0 ? -0.05 * wide : v === 1 ? 0.16 * wide : 0.1 * wide), mid[2] + (p[2] - mid[2]) * edge]
    }, SNOW)
  all.push(brushed(dye(lid, (_, __, ___, n) => blend(SNOW, 'b3b4ea', max(0, 0.7 - abs(n)))), 0.5 + wide * 0.16, 0.2 + wide * 0.05, 1.5))
  const drift = pillow(wide * 1.25, wide * 0.8, wide * 1.25, SNOW, 0.95, [1, 0, 0], 9).translate(0, -wide * 0.22, 0)
  all.push(brushed(dye(drift, (_, __, ___, n) => blend(SNOW, 'b3b4ea', max(0, 0.7 - n))), 0.6 + wide * 0.2, 0.2 + wide * 0.06, 1.2))
  // What has broken off it already leans against it.
  if (wide > 4.5)
    for (let i = 0; i < 2; i++) {
      const a = turn + 2.4 * i + roll(),
        w = wide * (0.32 + 0.2 * roll())
      all.push(...tower(w, w * (0.8 + 1.1 * roll()), a, w * 0.25, roll).map((g) => Object.assign(spin(g, a).translate(cos(a) * wide * 0.52, 0, sin(a) * wide * 0.52), { brush: g.brush })))
    }
  return all
}
// The way that a serac leans is down the hill.
const downhill = (height, x, z) => atan2(height(x - 6, z) - height(x + 6, z), height(x, z - 6) - height(x, z + 6))
// What is solid of it, as world.js wants it.
export const block = ([x, z, wide, tall, turn], height) => ({ x, z, w: wide * 0.86, d: wide * 0.86, a: turn, low: height(x, z) - 20, top: height(x, z) + tall })
// How far round it nothing else is put, which can be asked before the ground is there.
export const clear = ([x, z, wide]) => ({ x, z, reach: wide * 0.8, parts: [] })

// The answer is called on every frame with the place of the eye.
export function seracs(scene, world, list = []) {
  const squares = new Map()
  for (const s of list) {
    const key = `${floor(s[0] / SQUARE)} ${floor(s[1] / SQUARE)}`
    if (!squares.has(key)) squares.set(key, { all: [], o: null })
    squares.get(key).all.push(s)
  }
  for (const q of squares.values()) for (const i of [0, 1]) q[i ? 'z' : 'x'] = q.all.reduce((a, s) => a + s[i], 0) / q.all.length
  if (list.length) world.build(list.map(clear))
  let wait = 0
  return (eye) => {
    if (!squares.size || wait-- > 0) return
    wait = 1
    let next = null
    for (const q of squares.values()) {
      const d = hypot(q.x - eye.x, q.z - eye.z)
      if (q.o && d > GONE) {
        scene.remove(q.o)
        for (const c of q.o.children) c.geometry.dispose()
        q.o = null
      }
      if (!q.o && d < SEEN && (!next || d < next.d) && q.all.every(([x, z]) => world.sure?.(x, z) ?? true)) next = { q, d }
    }
    if (!next) return void (wait = 30)
    const { q } = next,
      low = world.height(q.x, q.z),
      parts = q.all.flatMap((s) => {
        const [x, z, wide, tall, turn, lean] = s,
          y = world.height(x, z)
        return tower(wide, tall, turn, lean, dice((abs(Math.round(x * 37 + z * 11)) % 99991) + 5)).map((g) => {
          const { brush } = g
          return Object.assign(spin(g, downhill(world.height, x, z)).translate(x - q.x, y - low, z - q.z), { brush })
        })
      })
    q.o = inShade(place(model(parts, 1, 0.3, 1.5), 260))
    q.o.position.set(q.x, low, q.z)
    scene.add(q.o)
    if (!q.solid) world.fence(q.all.map((s) => block(s, world.height)))
    q.solid = true
  }
}
