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
  WALLS = ['#7a4630', '#5c3a35', '#c9b195', '#8d5a3a', '#a9705a', '#4f4a78'],
  LIGHT = '#ffd36b',
  SNOW = '#fff3de'
// A house with its foot in the middle at `x`, `y`: `w` wide and `h` high to the eaves. The brush is not quite steady.
function house(g, x, y, w, h, wall, roll, tower) {
  const s = () => (roll() - 0.5) * w * 0.07,
    shape = (colour, ...pts) => {
      g.fillStyle = colour
      g.beginPath()
      for (const [a, b] of pts) g.lineTo(x + a * w + s(), y - b * h + s())
      g.fill()
    },
    peak = tower ? 1.75 : 1 + (0.42 * w) / h
  shape(wall, [-0.5, -0.3], [-0.5, 1], [0, peak - 0.06], [0.5, 1], [0.5, -0.3])
  shape('#0c0a2c40', [0.12, -0.3], [0.12, 1], [0.5, 1], [0.5, -0.3]) // the side that the evening does not reach
  shape(SNOW, [-0.62, 0.9], [-0.6, 1.05], [0, peak + (tower ? 0.12 : 0.24)], [0.6, 1.05], [0.62, 0.9], [0, peak - 0.02])
  if (!tower) shape(wall, [0.2, 1.05], [0.2, peak + 0.1], [0.32, peak + 0.1], [0.32, 1.05])
}
function lamp(g, x, y, w, h) {
  const shine = g.createRadialGradient(x, y, 0, x, y, w * 4)
  shine.addColorStop(0, '#ffc85a8c')
  shine.addColorStop(1, '#ffc85a00')
  g.fillStyle = shine
  g.fillRect(x - w * 4, y - w * 4, w * 8, w * 8)
  g.fillStyle = LIGHT
  g.fillRect(x - w / 2, y - h / 2, w, h)
}
// What is painted on a canvas of `w` by `h` for one of them, as found.js has it: from when to when, and what draws it up to a part.
export function townPicture(g, w, h, { church }, roll = Math.random) {
  const list = [
      [0, 0.34, brush(g, w, h, { colour: DUSK, mid: 0.7, tall: 0.56, from: 0.01, to: 0.99, thin: 0.3 })],
      [0.08, 0.46, brush(g, w, h, { colour: NIGHT, mid: 0.64, tall: 0.54, from: 0.03, to: 0.975 })],
    ],
    once = (f) => {
      let done = false
      return () => done || ((done = true), f())
    },
    n = 11,
    lamps = []
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      tower = church && i === 6,
      x = (0.12 + 0.76 * u + (roll() - 0.5) * 0.02) * w,
      // They stand on the upper edge of the stroke, which swings as the arm does.
      y = (0.4 + 0.06 * (1 - u) ** 2 - 0.022 * sin(u * 3.1 + 0.4)) * h,
      wide = h * (tower ? 0.1 : 0.15 + 0.08 * roll()),
      high = h * (tower ? 0.22 : 0.09 + 0.07 * roll() + 0.03 * sin(u * PI)),
      wall = tower ? '#d9c8ae' : WALLS[(roll() * WALLS.length) | 0]
    list.push([0.34 + 0.4 * u, 0.36 + 0.4 * u, once(() => house(g, x, y, wide, high, wall, roll, tower))])
    for (const s of tower ? [0] : wide > h * 0.18 ? [-0.24, 0.05] : [-0.12]) lamps.push([x + s * wide, y - high * (tower ? 0.8 : 0.42), max(2, h * 0.026), max(3, h * 0.04)])
  }
  for (const l of lamps) {
    const at = 0.8 + 0.18 * roll()
    list.push([at, min(1, at + 0.02), once(() => lamp(g, ...l))])
  }
  return list
}
