// The track up the snow under a drag lift: a narrow run that is combed and level from side to side, and in it the grooves of everybody's
// skis. It draws nothing: `grooves` in paint.js does.
import { LOAD } from './queue.js'
const { ceil, floor, hypot, max, min } = Math
export const STEP = 2 // metres between two points of a track
const COMBED = 2.6, // metres from the middle of the track to where the combed snow begins to end
  HALF = 1.3, // to where it stops being level
  SOFT = 2.9 // and to where the slope beside it is as it was. The pylons stand there, and must not lose the snow under their feet.
const REACH = COMBED + 1.4
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// The middle of the track, below the rope that goes up, from where people take the bar to where they let go of it. It is a list of numbers,
// two for each point, because it goes to the worker that makes the ground.
export function track(way) {
  const [from, to] = [LOAD - 1, way.whole - 2],
    n = ceil((to - from) / STEP),
    out = []
  for (let i = 0; i <= n; i++) {
    const { x, z } = way.at(from + ((to - from) * i) / n, 1)
    out.push(x, z)
  }
  return out
}

// Makes the ground of `tracks` level from side to side, in a square of `W` heights whose first one is at (x0, z0). It answers with how firm
// the snow is at each of them, from 0 to 1, and how far across its track it is, or with nothing where there is no track.
export function tread(tracks, H, W, cell, x0, z0) {
  const long = (W - 1) * cell,
    near = new Map() // for each height: how far from the middle, how far across, and the place in the middle next to it
  for (const p of tracks)
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i - 2] - x0, p[i - 1] - z0, p[i] - x0, p[i + 1] - z0]
      if (max(ax, bx) < -REACH || max(az, bz) < -REACH || min(ax, bx) > long + REACH || min(az, bz) > long + REACH) continue
      const [dx, dz] = [bx - ax, bz - az],
        l = hypot(dx, dz) || 1
      for (let r = max(0, ceil((min(az, bz) - REACH) / cell)); r <= min(W - 1, (max(az, bz) + REACH) / cell); r++)
        for (let c = max(0, ceil((min(ax, bx) - REACH) / cell)); c <= min(W - 1, (max(ax, bx) + REACH) / cell); c++) {
          const [u, v] = [c * cell - ax, r * cell - az],
            t = max(0, min(1, (u * dx + v * dz) / (l * l))),
            [x, z] = [ax + dx * t, az + dz * t],
            off = hypot(c * cell - x, r * cell - z),
            id = r * W + c
          if (off < REACH && !(near.get(id)?.off <= off)) near.set(id, { off, across: (u * dz - v * dx) / l, x, z })
        }
    }
  if (!near.size) return null
  const at = (x, z) => {
      const [u, v] = [max(0, min(W - 1.001, x / cell)), max(0, min(W - 1.001, z / cell))],
        i = floor(v) * W + floor(u),
        [s, t] = [u % 1, v % 1]
      return (H[i] * (1 - s) + H[i + 1] * s) * (1 - t) + (H[i + W] * (1 - s) + H[i + W + 1] * s) * t
    },
    all = [...near].map(([id, { off, across, x, z }]) => ({ id, across, y: at(x, z), k: 1 - smooth(HALF, SOFT, off), firm: 1 - smooth(COMBED - 1, REACH, off) }))
  for (const { id, y, k } of all) H[id] += (y - H[id]) * k
  return all
}
