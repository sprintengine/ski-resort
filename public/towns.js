// The villages and hamlets that really lie on a mountain, as its area.json has them. Whoever skis into one comes to know it, and that is told
// in a picture of its own: found.js paints a row of small houses over the name, and their windows light up. explorer.js keeps which they were.
import { brush } from './found.js'

const { abs, hypot, max, min, round, sin, PI } = Math
const REACH = { village: 280, hamlet: 130 }, // metres from the middle of one in which somebody is there
  OVER = 90, // and the most that they may be higher or lower than it, because a cliff may hang over it
  CHURCH = 700, // metres in which a church belongs to it
  AGAIN = 1.5 // times as far away somebody has to have been before, or it is only where they set off

export const idOf = ({ name, x, z }) => `${name}@${round(x)},${round(z)}`
// Those of a mountain, each once, with whether it has a church.
export function towns({ places = [] } = {}) {
  const list = [],
    churches = places.filter((p) => p.kind === 'church')
  for (const p of places) {
    if (!REACH[p.kind] || !p.name || list.some((o) => o.name === p.name && hypot(o.x - p.x, o.z - p.z) < 600)) continue
    list.push({ id: idOf(p), name: p.name, kind: p.kind, x: p.x, z: p.z, church: churches.some((c) => hypot(c.x - p.x, c.z - p.z) < CHURCH) })
  }
  return list
}
// Follows somebody through them. `step` answers with the one that they have just come to. `has(id)` says whether they knew it before.
export function visits(list, height, has) {
  const from = new Set() // those that they have been far from since they set off
  return ({ x, z, riding, snow }) => {
    for (const t of list) {
      const far = hypot(t.x - x, t.z - z),
        reach = REACH[t.kind]
      if (far > reach * AGAIN) from.add(t.id)
      else if (far < reach && !riding && snow && !has(t.id) && from.has(t.id) && abs(height(t.x, t.z) - height(x, z)) < OVER) return t
    }
    return null
  }
}

/* ---------- the picture ---------- */
const NIGHT = [38, 32, 96],
  DUSK = [255, 150, 74],
  SKY = [104, 92, 178],
  GLOW = [246, 160, 122],
  BANK = [238, 232, 250],
  WALLS = ['#7a4630', '#5c3a35', '#c9b195', '#8d5a3a', '#a9705a', '#4f4a78'],
  FAR = ['#5a5296', '#665a9c', '#4c4688'], // houses further off have the colour of the evening
  LIGHT = '#ffd36b',
  SNOW = '#fff3de',
  PINE = ['#23305c', '#2b3d66', '#1e2850']
// A house with its foot in the middle at `x`, `y`: `w` wide and `h` high to the eaves. The brush is not quite steady.
function house(g, x, y, w, h, wall, roll, tower, snow = SNOW) {
  const s = () => (roll() - 0.5) * w * 0.05,
    shape = (colour, ...pts) => {
      g.fillStyle = colour
      g.beginPath()
      for (const [a, b] of pts) g.lineTo(x + a * w + s(), y - b * h + s())
      g.fill()
    },
    base = tower ? 0 : -0.2,
    peak = tower ? 1.9 : 1 + (0.4 * w) / h
  if (!tower) shape(wall, [0.18, 1], [0.18, peak + 0.12], [0.3, peak + 0.12], [0.3, 1])
  shape(wall, [-0.44, base], [-0.44, 1], [0, peak - 0.06], [0.44, 1], [0.44, base])
  // Strokes of the brush in the wall, a little lighter and darker.
  for (let i = 0; i < 7; i++) {
    const b = 0.05 + 0.86 * roll(),
      a = -0.42 + 0.5 * roll()
    shape(i % 2 ? '#ffb07a26' : '#0c0a2c26', [a, b], [a + 0.32, b + 0.02], [a + 0.32, b + 0.09], [a, b + 0.08])
  }
  shape('#0c0a2c4d', [0.14, base], [0.14, tower ? 1.4 : 1 + (peak - 1) * 0.6], [0.44, 1], [0.44, base]) // the side that the evening does not reach
  // Snow lies on the roof, thicker where it hangs over the eaves, and blue in the shade.
  shape(snow, [-0.6, 0.86], [-0.6, 1.02], [-0.02, peak + 0.2], [0.05, peak + 0.2], [0, peak - 0.04])
  shape('#b9b4e6', [0, peak - 0.04], [0, peak + 0.2], [0.05, peak + 0.2], [0.6, 1.02], [0.6, 0.86])
}
function lamp(g, x, y, w, h) {
  const far = w * 4.5,
    shine = g.createRadialGradient(x, y, 0, x, y, far)
  shine.addColorStop(0, '#ffc85a80')
  shine.addColorStop(0.4, '#ffb04a2e')
  shine.addColorStop(1, '#ffb04a00')
  g.fillStyle = shine
  g.fillRect(x - far, y - far, far * 2, far * 2)
  g.fillStyle = LIGHT
  g.fillRect(x - w / 2, y - h / 2, w, h)
  g.fillStyle = '#7a463099'
  g.fillRect(x - w * 0.06, y - h / 2, w * 0.12, h)
}
// A fir with snow on its left side.
function fir(g, x, y, h, colour, roll) {
  for (let i = 0; i < 4; i++) {
    const at = y - h * (0.12 + i * 0.21),
      w = h * (0.27 - i * 0.055),
      up = h * 0.36,
      s = () => (roll() - 0.5) * h * 0.05
    for (const [c, pts] of [
      [
        colour,
        [
          [-w, 0],
          [0, up],
          [w, 0],
          [0, h * 0.05],
        ],
      ],
      [
        SNOW,
        [
          [-w * 0.95, h * 0.01],
          [-w * 0.1, up * 0.92],
          [-w * 0.32, up * 0.3],
        ],
      ],
    ]) {
      g.fillStyle = c
      g.beginPath()
      for (const [a, b] of pts) g.lineTo(x + a + s(), at - b + s())
      g.fill()
    }
  }
}
// The peaks behind a village: light on their left sides, and shade on the right ones.
function peaks(g, w, h, foot, roll) {
  const n = 5
  for (const i of [0, 4, 1, 3, 2]) {
    const u = 0.2 + (0.6 * (i + 0.2 + 0.6 * roll())) / n,
      x = u * w,
      high = h * (0.2 + 0.1 * roll() + 0.1 * sin(u * PI)),
      y = foot(u) + h * 0.03,
      half = high * (1.05 + 0.4 * roll()),
      ridge = Array.from({ length: 6 }, (_, k) => [x + (k % 2 ? 0.1 : -0.03) * half * (k / 5), y - high * (1 - k / 5)]),
      side = (s, colour) => {
        g.fillStyle = colour
        g.beginPath()
        g.moveTo(x, y - high)
        for (let k = 1; k < 6; k++) g.lineTo(x + s * half * (k / 5 + (roll() - 0.5) * 0.09), y - high * (1 - k / 5))
        for (const p of ridge.toReversed()) g.lineTo(...p)
        g.fill()
      }
    side(1, '#5d55a6')
    side(-1, '#f3d3cf')
    for (let k = 0; k < 14; k++) {
      const v = 0.12 + 0.8 * roll(),
        s = roll() < 0.5 ? -1 : 1,
        a = x + s * half * v * (0.2 + 0.6 * roll())
      g.strokeStyle = s < 0 ? (roll() < 0.6 ? '#fff3dec0' : '#b08fc4a0') : roll() < 0.6 ? '#7a72c2b0' : '#453d8ca0'
      g.lineWidth = h * (0.006 + 0.008 * roll())
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(a, y - high * (1 - v))
      g.lineTo(a + s * half * 0.09, y - high * (0.88 - v))
      g.stroke()
    }
  }
}
// What is painted on a canvas of `w` by `h` for one of them, as found.js has it: from when to when, and what draws it up to a part.
export function townPicture(g, w, h, { church }, roll = Math.random) {
  const once = (f) => {
      let done = false
      return () => done || ((done = true), f())
    },
    // The edge of the snow that the houses stand on, which swings as the arm does.
    foot = (u) => (0.45 + 0.06 * (1 - u) ** 2 - 0.022 * sin(u * 3.1 + 0.4)) * h,
    list = [
      [0, 0.26, brush(g, w, h, { colour: SKY, mid: 0.24, tall: 0.42, from: 0.1, to: 0.93, thin: 0.1 })],
      [0.06, 0.3, brush(g, w, h, { colour: GLOW, mid: 0.36, tall: 0.2, from: 0.07, to: 0.95, thin: 0.35 })],
      [0.1, 0.4, brush(g, w, h, { colour: DUSK, mid: 0.72, tall: 0.5, from: 0.01, to: 0.99, thin: 0.3 })],
      [0.16, 0.5, brush(g, w, h, { colour: NIGHT, mid: 0.67, tall: 0.48, from: 0.03, to: 0.975 })],
    ],
    n = 9,
    lamps = []
  for (let i = 0; i < 16; i++) {
    const [x, y, r] = [w * (0.16 + 0.68 * roll()), h * (0.07 + 0.15 * roll()), h * (0.004 + 0.005 * roll())]
    list.push([0.25, 0.27, once(() => ((g.fillStyle = '#fff3dec8'), g.beginPath(), g.arc(x, y, r, 0, 7), g.fill()))])
  }
  list.push([0.28, 0.3, once(() => peaks(g, w, h, foot, roll))])
  // First the houses further off, then the snow, then those in front with firs between them.
  for (let i = 0; i < 12; i++) {
    const u = 0.16 + (0.68 * (i + 0.2 + 0.6 * roll())) / 12,
      [x, y] = [u * w, foot(u) - h * 0.012],
      wide = h * (0.075 + 0.035 * roll())
    if (roll() < 0.3) list.push([0.3 + 0.3 * u, 0.32 + 0.3 * u, once(() => fir(g, x, y, h * 0.13, PINE[1], roll))])
    else {
      list.push([0.3 + 0.3 * u, 0.32 + 0.3 * u, once(() => house(g, x, y, wide, wide * 0.7, FAR[i % 3], roll, false, '#d9d0f0'))])
      list.push([0.33 + 0.3 * u, 0.35 + 0.3 * u, once(() => lamp(g, x - wide * 0.14, y - wide * 0.32, h * 0.012, h * 0.016))]) // before somebody builds in front of it
    }
  }
  list.push([0.42, 0.64, brush(g, w, h, { colour: BANK, mid: 0.455, tall: 0.065, from: 0.07, to: 0.94, thin: 0.25 })])
  const middle = 3 + ((roll() * 3) | 0)
  for (let i = 0; i < n; i++) {
    const u = 0.13 + (0.74 * (i + 0.28 + 0.44 * roll())) / n,
      tower = church && i === middle,
      [x, y] = [u * w, foot(u) + h * (0.018 + 0.016 * roll())],
      at = 0.5 + 0.3 * u
    if (!tower && roll() < 0.22) {
      list.push([at, at + 0.02, once(() => (fir(g, x - h * 0.05, y, h * 0.2, PINE[0], roll), fir(g, x + h * 0.04, y + h * 0.01, h * 0.25, PINE[2], roll)))])
      continue
    }
    const wide = h * (tower ? 0.1 : 0.15 + 0.06 * roll()),
      high = h * (tower ? 0.2 : 0.085 + 0.045 * roll()),
      wall = tower ? '#d9c8ae' : WALLS[(roll() * WALLS.length) | 0]
    list.push([at, at + 0.02, once(() => house(g, x, y, wide, high, wall, roll, tower))])
    for (const s of tower ? [-0.05] : [-0.24, 0.02]) lamps.push([x + s * wide, y - high * (tower ? 0.85 : 0.5), max(2, h * 0.02), max(3, h * (tower ? 0.04 : 0.03))])
    // Smoke goes up from some of them.
    if (!tower && roll() < 0.6)
      list.push([
        at + 0.05,
        1,
        once(() => {
          for (let k = 0; k < 7; k++) {
            g.fillStyle = `rgba(236, 226, 246, ${0.42 - k * 0.055})`
            g.beginPath()
            g.ellipse(x + wide * 0.24 + sin(k * 0.9 + x) * h * 0.008 + k * h * 0.006, y - high - wide * 0.52 - k * h * 0.021, h * (0.008 + k * 0.0028), h * 0.014, 0.3, 0, 7)
            g.fill()
          }
        }),
      ])
  }
  // The snow lies up against the walls of those in front.
  list.push([0.72, 0.86, brush(g, w, h, { colour: BANK, mid: 0.487, tall: 0.04, from: 0.06, to: 0.95, thin: 0.3 })])
  for (const l of lamps) {
    const at = 0.84 + 0.14 * roll()
    list.push([at, min(1, at + 0.02), once(() => lamp(g, ...l))])
  }
  return list
}
