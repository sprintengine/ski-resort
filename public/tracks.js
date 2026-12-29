// What people leave in the snow, worked out for any kind of rider. It draws nothing: `tracks` in paint.js does.
import { hypot } from './sums.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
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

// Whoever skates pushes off from one ski and then from the other. This is one of them, `side` -1 or 1 of the middle, `stride` pairs of pushes
// on: it comes down close to the middle, glides outwards until it is pushed off, and is brought back over the snow. `aside` is how far from
// the middle it is, in metres, `down` whether it is on the snow, `high` how far it is lifted, from 0 to 1, and `far` how much of its glide is over.
const GLIDE = 0.7, // how much of the time a ski is on the snow, so for a moment both of them are
  NEAR = 0.07,
  WIDE = 0.6,
  // Up a steep hill the skis do not glide. Each one is set down in front, stands there on its edge, and is left behind: a herringbone.
  STEPS = [0.17, 0.34],
  LONG = [0.09, 0.34]
// How somebody pushes off from their skis, by how fast they go in metres a second and how steep it is ahead of them, which is less than 0 down a hill.
//   kick   how much of the pushing comes from the skis, and not from the poles alone
//   climb  from 0, where the skis glide, to 1, where they only step
//   fan    how far the tips point outwards, in radians. Where a ski glides that is the way that it goes over the snow
export function strides(speed, rise = 0, sprint = 0) {
  const climb = smooth(0.08, 0.32, rise),
    seconds = GLIDE * mix(1.15, 0.62, Math.max(sprint, smooth(3.5, 7, speed))),
    on = Math.max(0.3, speed * seconds - 2 * mix(...LONG, climb))
  return {
    kick: Math.max(Math.min(1, Math.max(0, (speed - 2) / 2)), smooth(0.03, 0.1, rise), sprint),
    climb,
    fan: mix(Math.min(0.42, Math.max(0.13, Math.atan((WIDE - NEAR) / on))), 0.5, climb),
  }
}
// `ahead` is how far in front of the middle it is.
export function skating(stride, side, climb = 0) {
  const t = stride + (side > 0 ? 0 : 0.5),
    at = t - Math.floor(t),
    down = at < GLIDE,
    far = down ? at / GLIDE : 1,
    back = down ? 0 : (at - GLIDE) / (1 - GLIDE),
    home = back * back * (3 - 2 * back),
    [near, wide] = [mix(NEAR, STEPS[0], climb), mix(WIDE, STEPS[1], climb)],
    long = mix(...LONG, climb)
  return {
    ...{ down, far, high: Math.sin(Math.PI * back) },
    aside: down ? mix(near, wide, far ** 1.4) : mix(wide, near, home),
    ahead: down ? mix(long, -long, far) : mix(-long, long, home),
  }
}
// The feet that push a board or a sledge along: how far beside the middle and in front of it each one comes down, and when in the stride.
const FEET = {
  foot: [
    { aside: 0.095, ahead: 0.3, at: 0 },
    { aside: -0.095, ahead: 0.3, at: 0.5 },
  ],
  board: [{ aside: -0.27, ahead: 0.3, at: 0 }],
  sledge: [
    { aside: 0.12, ahead: -0.75, at: 0 },
    { aside: -0.12, ahead: -0.75, at: 0.5 },
  ],
}
// What pushing off leaves, for one person. On skis it is a line for each push, which leads outwards, now left and now right. The answer is
// true for as long as those are there in place of the two straight lines. Beside a board and behind a sledge it is footprints.
//   way      which way they move, as [x, z] of any length
//   pole     how much they push at all, and `kick` how much of that comes from their skis, both from 0 to 1
//   climb    how much they step up a hill, and `fan` how far the tips point outwards, as `strides` gives them
//   sprint   how much somebody with a sledge runs behind it
//   snow     what `mark` wants to know about the snow, which says how deep all of it is
// `kept` hears of each whole piece of a line.
export const newPushes = () => ({ on: false, skis: [newTrail(), newTrail()], was: null })
export function pushes(steps, kind, { x, z, way: [dx, dz], stride, pole, kick = 0, climb = 0, fan = 0, sprint = 0, slide = 0, goofy = false, snow }, piece, put, born, life, kept) {
  const l = hypot(dx, dz) || 1
  dx /= l
  dz /= l
  const much = pole * kick,
    dent = mark(kind, x, z, dx, dz, { ...snow })[6]
  steps.on = kind === 'ski' && Math.abs(slide) < 0.5 && much > (steps.on ? 0.35 : 0.6)
  steps.skis.forEach((trail, i) => {
    const side = i ? 1 : -1,
      { down, far, aside, ahead } = skating(stride, side, climb)
    if (!steps.on || !down) return lift(trail)
    // A ski that hardly glides still leaves all of its length behind, from the tail to the tip.
    const along = climb * mix(-0.7, 0.85, Math.min(1, far * 2.5)),
      out = side * (mix(0.15, aside, much) + along * Math.sin(fan)),
      on = ahead * much + along * Math.cos(fan),
      { last } = trail,
      depth = dent * (1 + far),
      thick = 0.055 * (1 - 0.8 * Math.max(0, far * 5 - 4)) // it ends on the edge
    leave(trail, [x + dz * out + dx * on, z - dx * out + dz * on, 0, thick, dz, -dx, depth, side * 0.8], piece, put, born, life, true)
    if (last && trail.last !== last) kept?.(last, trail.last)
  })
  const { was } = steps
  steps.was = stride
  const treads = kind === 'foot' ? pole > 0.3 : kind === 'board' ? pole > 0.5 : kind === 'sledge' && pole * sprint > 0.5
  if (treads && was !== null && stride > was && stride - was < 0.5)
    for (const { aside, ahead, at } of FEET[kind]) {
      if (Math.floor(stride - at) === Math.floor(was - at)) continue
      const out = goofy ? -aside : aside,
        long = 0.28 + 0.03 * l, // the faster they go, the more it drags
        spot = (d, thick) => [x + dz * out + dx * (ahead + d), z - dx * out + dz * (ahead + d), 0, thick, dz, -dx, dent * 2, 0]
      put(spot(0, 0.045), spot(long, 0.06), born, life, 0, long, -1)
    }
  return steps.on
}
export function noPushes(steps) {
  steps.on = false
  steps.was = null
  steps.skis.forEach(lift)
}
