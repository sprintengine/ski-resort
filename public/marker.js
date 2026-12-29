// The little flags that somebody puts in the snow, to come back to one and try that bit again. Only they can see them. And the page of the
// menu that asks which one.
import { drawn } from './glyphs.js'
import { beam, brushed, model, pillow, place, sheet } from './shapes.js'
import { fill, MARKERS } from './text.js'
const HIGH = 2.1, // metres
  LONG = 0.95,
  RED = 'ff5a2e'
const { sin } = Math
function flag() {
  return model(
    [
      brushed(beam([0, -0.6, 0], [0, HIGH, 0], 0.06, 0.06, '3a2f6b'), 0.4, 0.05, 2),
      // It hangs a little, and waves.
      brushed(sheet(8, 4, (u, v) => [0.03 + LONG * u, HIGH - 0.04 - 0.62 * v * (1 - 0.35 * u) - 0.16 * u, 0.09 * sin(u * 5)], RED, [1, -0.2, 0]), 0.3, 0.07, 3),
      brushed(sheet(8, 4, (u, v) => [0.03 + LONG * u, HIGH - 0.04 - 0.62 * (1 - v) * (1 - 0.35 * u) - 0.16 * u, 0.09 * sin(u * 5) - 0.01], RED, [1, -0.2, 0]), 0.3, 0.07, 3),
      pillow(0.5, 0.14, 0.5, 'fdf4e8', 0.6).translate(0, 0.02, 0),
    ],
    0.3,
    0.06,
    2,
  )
}
// How many somebody can have. One more takes the place of the oldest.
export const MOST = 8
const BESIDE = 3 // metres. Whoever stands this near to one is there already, and one that is dropped here is the same one, moved.
const { hypot, round } = Math
export function marker(scene, world) {
  const all = [] // the last one that was dropped comes first
  let count = 0
  return {
    // Each is { n, x, y, z, yaw }, where `n` is its number, which it keeps.
    all,
    // Those that are worth going back to from a place.
    from: ({ x, z }) => all.filter((m) => hypot(m.x - x, m.z - z) > BESIDE),
    // It goes beside them, or it would be in the way when they come back. Answers with the marker.
    drop({ x, y, z, yaw }) {
      const i = all.findIndex((m) => hypot(m.x - x, m.z - z) <= BESIDE),
        [old] = i >= 0 ? all.splice(i, 1) : all.length === MOST ? all.splice(-1) : [],
        m = { n: i >= 0 ? old.n : ++count, x, y, z, yaw, o: old?.o || place(flag(), 60) }
      if (!old) scene.add(m.o)
      m.o.rotation.y = yaw + Math.PI
      all.unshift(m)
      return m
    },
    // The ground gets finer as somebody comes near, and the flags stay on it.
    show() {
      for (const { x, z, yaw, o } of all) {
        const [a, b] = [x - 1.3 * Math.cos(yaw), z + 1.3 * Math.sin(yaw)]
        o.position.set(a, world.height(a, b), b)
      }
    },
  }
}

/* ---------- which one to go back to ---------- */
// How far one is from `from`, and how much higher or lower.
export function away(m, from) {
  const far = hypot(m.x - from.x, m.z - from.z),
    up = round((m.y - from.y) / 10) * 10,
    long = far < 1000 ? `${far < 100 ? round(far) : round(far / 10) * 10} m` : `${(far / 1000).toFixed(1)} km`
  return fill(up > 0 ? MARKERS.higher : up < 0 ? MARKERS.lower : MARKERS.level, { far: long, up: Math.abs(up) })
}
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
// What menu.page() shows. `list()` has the markers, `from()` is where the skier is and `where(m)` what is near one. `go(m)` goes there, and
// `stay()` is for whoever did not mean it.
export const markers =
  ({ list, from, where, go, stay }) =>
  () => [
    make(
      'div',
      { className: 'marks' },
      ...list().map((m) =>
        make(
          'button',
          { type: 'button', onclick: () => go(m) },
          drawn('back'),
          make('span', {}, make('b', { textContent: fill(MARKERS.name, { n: m.n }) }), make('small', { textContent: `${where(m)} · ${away(m, from())}` })),
        ),
      ),
      make('button', { type: 'button', className: 'stay', onclick: stay }, drawn('close'), MARKERS.stay),
    ),
  ]
