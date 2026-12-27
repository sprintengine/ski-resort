// The track up the snow under a drag lift: a narrow run that is combed and level from side to side, and in it the grooves of everybody's
// skis. It draws nothing: `grooves` in paint.js does.
import { LOAD } from './queue.js'
const { abs, ceil, floor, hypot, max, min } = Math
export const STEP = 2 // metres between two points of a track
const COMBED = 2.6, // metres from the middle of the track to where the combed snow begins to end
  HALF = 1.3, // to where it stops being level
  SOFT = 2.9 // and to where the slope beside it is as it was. The pylons stand there, and must not lose the snow under their feet.
const REACH = COMBED + 1.4,
  STEEP = 0.6, // metres up for each metre along, which is as steep as a track may be
  CLEAR = 2.4, // metres from the snow to the rope at least, which leaves room for whoever is pulled
  SIDE = 2.2, // metres to the side for each metre that a ramp is above or below the slope beside it
  WIDEST = 14 // metres from the middle that a ramp reaches at most
const mix = (a, b, t) => a + (b - a) * t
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

// The parts of a track that would be as steep as a cliff, or so high that the rope lies in the snow, made into ramps. `height` has to be the
// fine ground, so tools/ways.js asks for this and keeps it in ways.json. Each ramp is a list: the number of its first point, and then how high
// the snow is there and at the points after it.
export function ramps(way, height) {
  const pts = track(way),
    n = pts.length / 2,
    was = Array.from({ length: n }, (_, i) => height(pts[i * 2], pts[i * 2 + 1])),
    long = (way.whole - 2 - (LOAD - 1)) / (n - 1),
    y = was.map((h, i) => min(h, way.height(LOAD - 1 + i * long) - CLEAR))
  for (let i = n - 2; i >= 0; i--) y[i] = max(y[i], y[i + 1] - STEEP * long)
  for (let i = 1; i < n; i++) y[i] = max(y[i], y[i - 1] - STEEP * long)
  // No edge at the foot or the top of it.
  for (let k = 0; k < 3; k++) {
    const o = y.slice()
    for (let i = 1; i < n - 1; i++) y[i] = (o[i - 1] + 2 * o[i] + o[i + 1]) / 4
  }
  const made = y.map((h, i) => abs(h - was[i]) > 0.25),
    out = []
  for (let i = 0; i < n; i++) {
    if (![-2, -1, 0, 1, 2].some((k) => made[i + k])) continue
    if (!i || out.at(-1)?.end !== i) out.push(Object.assign([i], { end: i }))
    out.at(-1).push(+y[i].toFixed(1))
    out.at(-1).end = i + 1
  }
  return out.map((r) => [...r])
}

// Makes the ground of `tows` level from side to side, in a square of `W` heights whose first one is at (x0, z0). Each of them has the points
// of its track and its ramps. The answer is how firm the snow is at each height that lies on a track, from 0 to 1, and how far across it is.
export function tread(tows, H, W, cell, x0, z0) {
  const long = (W - 1) * cell,
    near = new Map() // for each height: how far from the middle, how far across, and what is known of the middle next to it
  for (const { pts: p, ramps = [] } of tows) {
    const made = new Map(ramps.flatMap(([from, ...ys]) => ys.map((y, k) => [from + k, y])))
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i - 2] - x0, p[i - 1] - z0, p[i] - x0, p[i + 1] - z0],
        ya = made.get(i / 2 - 1),
        yb = made.get(i / 2),
        ramp = ya !== undefined && yb !== undefined,
        R = ramp ? WIDEST : REACH
      if (max(ax, bx) < -R || max(az, bz) < -R || min(ax, bx) > long + R || min(az, bz) > long + R) continue
      const [dx, dz] = [bx - ax, bz - az],
        l = hypot(dx, dz) || 1
      for (let r = max(0, ceil((min(az, bz) - R) / cell)); r <= min(W - 1, (max(az, bz) + R) / cell); r++)
        for (let c = max(0, ceil((min(ax, bx) - R) / cell)); c <= min(W - 1, (max(ax, bx) + R) / cell); c++) {
          const [u, v] = [c * cell - ax, r * cell - az],
            t = max(0, min(1, (u * dx + v * dz) / (l * l))),
            [x, z] = [ax + dx * t, az + dz * t],
            off = hypot(c * cell - x, r * cell - z),
            id = r * W + c
          if (off < R && !(near.get(id)?.off <= off)) near.set(id, { off, across: (u * dz - v * dx) / l, x, z, y: ramp ? mix(ya, yb, t) : undefined })
        }
    }
  }
  if (!near.size) return []
  const at = (x, z) => {
      const [u, v] = [max(0, min(W - 1.001, x / cell)), max(0, min(W - 1.001, z / cell))],
        i = floor(v) * W + floor(u),
        [s, t] = [u % 1, v % 1]
      return mix(mix(H[i], H[i + 1], s), mix(H[i + W], H[i + W + 1], s), t)
    },
    all = [...near].map(([id, { off, across, x, z, y: made }]) => {
      const y = made ?? at(x, z),
        more = made === undefined ? 0 : SIDE * max(0, abs(y - H[id]) - 0.5)
      return {
        ...{ id, across, y, firm: 1 - smooth(COMBED - 1, REACH, off) },
        k: 1 - smooth(HALF, min(WIDEST, SOFT + more), off),
      }
    })
  for (const { id, y, k } of all) H[id] = mix(H[id], y, k)
  return all.filter((a) => a.firm > 0)
}
