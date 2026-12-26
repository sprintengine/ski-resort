// Puts up the masts of night.js beside the runs that are lit in the evening: painted poles with two lamps, which look down at the snow. The
// light on the snow is in every shader, see `flooded` in paint.js, so all that is drawn here are the poles and the lamps.
import { glow } from './night.js'
import { copies, floodlit, halos, join, RICH, tint } from './paint.js'
import { beam, box, brushed, model, pillow, place } from './shapes.js'

const TALL = 9, // metres, up to the lamps
  LAMPS = [-0.75, 0.75], // how far each lamp is from the middle
  OUT = 0.5, // and how far it is in front of the pole
  FINE = 70, // metres. The poles nearer than this have strokes
  SEEN = 3200,
  RED = 'c8412f',
  DARK = '3d3560',
  GLASS = 'ffeec4',
  SNOW = 'fdf4e8'
const pieces = () => [
  beam([0, -3, 0], [0, 1.5, 0], 0.42, 0.42, DARK),
  beam([0, 1.5, 0], [0, TALL + 0.2, 0], 0.27, 0.27, RED),
  beam([-1.25, TALL, 0.06], [1.25, TALL, 0.06], 0.2, 0.2, RED),
  pillow(0.42, 0.2, 0.42, SNOW, 0.75).translate(0, TALL + 0.28, 0),
  ...LAMPS.flatMap((x) => {
    // Each one is tipped forwards, so that it looks at the run.
    const tip = (g, last) => brushed(g.rotateX(0.7).translate(x, TALL, OUT - 0.1), 0.3, 0.07, 2, last)
    return [
      tip(tint(box(1, 0.62, 0.4), DARK, 0, [1, 0, 0])),
      tip(tint(box(0.84, 0.46, 0.06, 0, 0, 0.24), GLASS, 0.25, [1, 0, 0]), true),
      pillow(1.05, 0.16, 0.5, SNOW, 0.6).translate(x, TALL + 0.34, 0.2),
    ]
  }),
]

export function floodlights(scene, world, beams, masts) {
  if (!masts.length) return { step() {}, list: [] }
  floodlit(glow(beams, masts))
  const list = masts.map((m) => ({ ...m, y: world.height(m.x, m.z), far: 1e9 })),
    parts = pieces(),
    plain = copies(scene, join(parts), masts.length),
    shape = model(parts, 0.5, 0.09, 2),
    near = Array.from({ length: RICH.houses ? 5 : 2 }, () => {
      const o = place(shape, 20)
      o.visible = false
      scene.add(o)
      return o
    }),
    spots = new Float32Array(masts.length * LAMPS.length * 3),
    show = halos(scene, spots)
  // The height of the ground is not known yet for a place that is far away, so the box goes well below it.
  world.build(list.map(({ x, y, z, yaw }) => ({ x, z, w: 0.4, d: 0.4, a: yaw, low: y - 8, top: y + TALL, reach: 0.3 })))
  let since = 1
  return {
    list,
    step(eye, dt) {
      show()
      if ((since += dt) < 0.25) return
      since = 0
      for (const [i, m] of list.entries()) {
        m.y = world.height(m.x, m.z) // it gets finer as you come near
        m.far = Math.hypot(m.x - eye.x, m.z - eye.z)
        LAMPS.forEach((u, k) => {
          const [c, s] = [Math.cos(m.yaw), Math.sin(m.yaw)]
          spots.set([m.x + u * c + OUT * s, m.y + TALL - 0.1, m.z - u * s + OUT * c], (i * LAMPS.length + k) * 3)
        })
      }
      const close = list.filter((m) => m.far < FINE).sort((a, b) => a.far - b.far).slice(0, near.length)
      near.forEach((o, i) => {
        const m = close[i]
        o.visible = !!m
        if (!m) return
        o.position.set(m.x, m.y, m.z)
        o.rotation.y = m.yaw
      })
      plain.begin()
      for (const m of list) if (m.far < SEEN && !close.includes(m)) plain.put(m.x, m.y, m.z, m.yaw)
      plain.end()
    },
  }
}
