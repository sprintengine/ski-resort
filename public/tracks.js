// What people leave in the snow, worked out for any kind of rider. It draws nothing: `tracks` in paint.js does.
import { hypot } from './sums.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
export const LASTS = { piste: 26, powder: 60 }, // seconds that the tracks of others stay
  MINE = { piste: 90, powder: 240 } // and your own
const GAP = 5 // metres. Two spots that are further apart than this have nothing to do with each other.

// Each spot of a track is two mirrored bands beside the middle of the way, which is enough for all of them: two lines for skis, a wide wedge
// for a snowplough, one sweep for a skid, whose bands meet in the middle, one line for a board and two thin ones for a sledge.
// It is [x, z, where the bands begin, where they end, the way across (x, z), how deep, how much more snow goes to one side].
//   dx, dz   which way they move, of any length
//   slide    how far the skis point to the left of that, in radians
//   plough   how much of a snowplough it is, from 0 to 1
//   edge     how much they lean into a turn, from -1 to 1, and positive to the left
//   deep     0 on a groomed run and 1 in powder
//   firm     how deep a groomed run gives way today, in metres, see `gives` in conditions.js
export function mark(kind, x, z, dx, dz, { slide = 0, plough = 0, edge = 0, deep = 0, firm = 0.01 }) {
  const l = hypot(dx, dz)
  if (!l) [dx, dz] = [0, 1]
  else [dx, dz] = [dx / l, dz / l]
  const k = Math.abs(Math.sin(slide))
  let inner, outer
  if (kind === 'sledge') [inner, outer] = [0.17, 0.21 + 0.1 * Math.max(plough, k)]
  else if (kind === 'board') {
    const on = Math.min(1, Math.abs(edge) * 1.6)
    outer = Math.max(mix(0.125, 0.04, on), 0.09 + 0.76 * k * (k > 0.1 ? 1 : 0))
    inner = 0
    x += dz * 0.1 * on * Math.sign(edge)
    z -= dx * 0.1 * on * Math.sign(edge)
  } else {
    outer = Math.max(0.215 + 0.62 * plough, 0.12 + 0.85 * k)
    inner = Math.max(0, 0.125 - 0.05 * plough - 0.8 * k)
    // In deep snow the wall between the two skis falls in, and what is left is one wide trough.
    outer += 0.11 * deep
    inner *= 1 - deep
  }
  // The snow goes to the outside of the turn, and to the side that they slide to.
  const lop = -clamp(Math.sin(slide) * 3 || edge, -1, 1) * 0.8,
    depth = mix(firm, 0.2, deep) * (1 + 0.5 * Math.min(1, k * 2 + plough * 0.5))
  return [x, z, inner, outer, dz, -dx, depth, plough ? lop * 0.3 : lop]
}
// The track of one person, which is kept with them. `piece` is how many metres lie between two spots. `put` gets each piece, with the number
// of an earlier one if it takes that one's place, and answers with its number. A `live` track reaches right up to the skis: its last
// piece grows until it is long enough.
export const newTrail = () => ({ last: null, run: 0, slot: -1, when: 0 })
export function leave(trail, to, piece, put, born, life, live = false) {
  const { last } = trail
  if (!last) {
    // It begins at a point, and not with a straight edge.
    trail.last = to.slice()
    trail.last[2] = trail.last[3] = (to[2] + to[3]) / 2
    trail.slot = -1
    return
  }
  const d = hypot(to[0] - last[0], to[1] - last[1]),
    whole = d >= piece
  if (!whole && (!live || d < 0.03)) return
  if (born - trail.when > 2) trail.slot = -1 // by now somebody else may have it
  if (d < GAP) trail.slot = put(last, to, born, life, trail.run, d, trail.slot)
  trail.when = born
  if (!whole) return
  trail.run = (trail.run + d) % 1000
  trail.last = to
  trail.slot = -1
}
// Whoever leaves the ground leaves no track there.
export const lift = (trail) => (trail.last = null)
