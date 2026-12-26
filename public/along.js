// Which way the run goes at a place, and so which way the view looks. Nothing here draws, so it can be tested on its own.
const STEP = 4, // metres between the points that are kept of every run
  SIGHT = 12, // how far beside a run the view has let go of it, in metres
  BESIDE = 40 // how far beside a run it is still looked for, so that joining it goes smoothly
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// The way down the mountain as a whole, and not over the bump that you happen to be on, as [across, down]. It is short where the
// ground is flat. On a mountain that has a `lean`, all the runs go towards positive z, and it leans that way too.
function falls({ height, lean = 0 }, x, z, r = 45) {
  const across = (height(x - r, z) - height(x + r, z)) / (2 * r),
    down = (height(x, z - r) - height(x, z + r)) / (2 * r)
  return [across * (1 - 0.8 * lean), down + lean]
}
export const downhill = (world, x, z) => Math.atan2(...falls(world, x, z))

// Finds what lies near a place without looking at everything. `add` puts something at a place, and `near` answers with all that
// is within `size` metres, and with some that is further away.
function grid(size) {
  const squares = new Map(),
    key = (a, b) => a * 65536 + b
  return {
    add(x, z, thing) {
      const k = key(Math.floor(x / size), Math.floor(z / size))
      ;(squares.get(k) || squares.set(k, []).get(k)).push(thing)
    },
    near(x, z) {
      const found = [],
        [a, b] = [Math.floor(x / size), Math.floor(z / size)]
      for (let u = -1; u <= 1; u++)
        for (let v = -1; v <= 1; v++) for (const t of squares.get(key(a + u, b + v)) || []) found.push(t)
      return found
    },
  }
}
// The answers of `make` are kept for each list of runs.
const once = (make) => {
  const made = new WeakMap()
  return (runs) => made.get(runs) || made.set(runs, make(runs)).get(runs)
}
// A point of a run may say how wide the run is there, as half its width.
const wide = (run, p) => p[2] ?? run.w
const reach = (runs) => runs.reduce((most, r) => r.pts.reduce((m, p) => Math.max(m, wide(r, p)), most), 0) + BESIDE

// The pieces of the runs, each with the way that it goes and where it ends. Long ones are cut up, so that every part of a run
// has some near by.
export const pieces = once((runs) => {
  const all = grid(reach(runs))
  for (const run of runs)
    for (let i = 1; i < run.pts.length; i++) {
      const [a, b] = [run.pts[i - 1], run.pts[i]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP) || 1,
        [dx, dz] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]
      for (let k = n - 1; k >= 0; k--) {
        const [x, z] = [b[0] - dx * k, b[1] - dz * k]
        all.add(x, z, { x, z, dx, dz, w: wide(run, b) + ((wide(run, a) - wide(run, b)) * k) / n })
      }
    }
  return all
})

// Every value becomes the mean of itself and the `r` on each side, or of as many as there are.
function level(a, r) {
  const sums = [0]
  for (const v of a) sums.push(sums.at(-1) + v)
  return a.map((_, i) => {
    const from = Math.max(0, i - r),
      to = Math.min(a.length, i + r + 1)
    return (sums[to] - sums[from]) / (to - from)
  })
}
// All the runs as points that are `STEP` apart. Each one knows its run, how wide the run is there, and the middle course: the
// mean way that the run goes over the 160 m around it, which passes straight through bends that are close together.
const survey = once((runs) => {
  const all = { x: [], z: [], w: [], bear: [], first: [], last: [], grid: grid(reach(runs)) }
  for (const run of runs) {
    const { pts } = run,
      mine = []
    let next = 0
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        long = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (; next < long; next += STEP) {
        const t = next / long
        mine.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, wide(run, a) + (wide(run, b) - wide(run, a)) * t])
      }
      next -= long
    }
    if (mine.length < 2) continue
    // The angle is carried on past a half turn, so that the mean of two of them always lies between them.
    const bear = []
    mine.forEach((p, i) => {
      const [a, b] = i ? [mine[i - 1], p] : [p, mine[1]],
        now = Math.atan2(b[0] - a[0], b[1] - a[1])
      bear.push(i ? bear[i - 1] + wrap(now - bear[i - 1]) : now)
    })
    const first = all.x.length,
      middle = level(level(bear, 15), 5)
    mine.forEach(([x, z, w], i) => {
      all.grid.add(x, z, first + i)
      all.x.push(x)
      all.z.push(z)
      all.w.push(w)
      all.bear.push(middle[i])
      all.first.push(first)
      all.last.push(first + mine.length - 1)
    })
  }
  for (const k of ['x', 'z', 'w', 'bear']) all[k] = Float32Array.from(all[k])
  for (const k of ['first', 'last']) all[k] = Int32Array.from(all[k])
  return all
})

const NONE = []
// The roads, as points that know which others are on the same one. A road goes both ways, and has no name, no colour and no crowd.
const streets = once((ways) => {
  const all = { x: [], z: [], w: [], first: [], last: [], grid: grid(24) }
  for (const pts of ways) {
    const first = all.x.length
    pts.forEach(([x, z, w], i) => {
      all.grid.add(x, z, first + i)
      all.x.push(x)
      all.z.push(z)
      all.w.push(w)
      all.first.push(first)
      all.last.push(first + pts.length - 1)
    })
  }
  return all
})
// The road that somebody is on, if there is one: how much they are on it, and the way to look, which is to a place on the road ahead of
// them. `seen` is the way that they look now, for somebody who stands.
const NOWHERE = { on: 0, view: 0 }
function street(ways, x, z, moved, pace, seen) {
  if (!ways?.length) return NOWHERE
  const all = streets(ways),
    [u, v] = pace > 1 ? [moved[0] / pace, moved[1] / pace] : [Math.sin(seen), Math.cos(seen)]
  let best = null
  for (const i of all.grid.near(x, z)) {
    const d = Math.hypot(all.x[i] - x, all.z[i] - z)
    if (d > all.w[i] + 5) continue
    for (const s of [-1, 1]) {
      const k = i + s
      if (k < all.first[i] || k > all.last[i]) continue
      // Whichever road leads on the way that they are going, and that is not about to end.
      const [a, b] = [all.x[k] - all.x[i], all.z[k] - all.z[i]],
        cost = d / 6 - (1.5 * (a * u + b * v)) / (Math.hypot(a, b) || 1)
      if (!best || cost < best.cost) best = { i, s, d, cost }
    }
  }
  if (!best || best.cost > 0) return NOWHERE
  const { s, d } = best,
    far = 9 + 1.1 * Math.min(pace, 20)
  let i = best.i
  while (i + s >= all.first[best.i] && i + s <= all.last[best.i] && Math.hypot(all.x[i] - x, all.z[i] - z) < far) i += s
  const ahead = [all.x[i] - x, all.z[i] - z],
    long = Math.hypot(...ahead)
  // Close to its end there is nothing left to look at, so the next road or the way that they go takes over.
  return { on: (1 - smooth(all.w[best.i], all.w[best.i] + 5, d)) * smooth(3, 7, long), view: Math.atan2(...ahead) }
}

// The run that someone is on, and which way it goes. `moved` is how they have been moving, in metres a second and over the last
// few seconds, and `was` is the last answer. In the new answer `at` is the place along the runs, or -1, and `on` says how
// much a run or a road leads them. `view` is the way to
// look, which is further ahead the faster they go, because the camera comes round slowly. `sure` is how clear it is which run
// they are taking, from 0 to 1. Until it is, they look the way that they are moving, and no run holds on to them. `clear` says
// how much better one run fits than the others and how well they go along it, also from 0 to 1.
export function along(world, x, z, moved = [0, 0], was = { at: -1, view: 0, sure: 1 }) {
  const runs = survey(world.runs || NONE),
    pace = Math.hypot(...moved),
    // How far they are moving the way that a run goes, from -1 to 1. Someone who hardly moves is going neither way.
    agrees = (i) => (moved[0] * Math.sin(runs.bear[i]) + moved[1] * Math.cos(runs.bear[i])) / Math.max(pace, 3)
  let best = null,
    first = Infinity, // how well the best run fits, and the next one, without the hold that the last one has
    next = Infinity
  for (const i of runs.grid.near(x, z)) {
    // Only the nearest point of each stretch counts. A run that comes back past itself has more than one.
    const far = (k) => (k < runs.first[i] || k > runs.last[i] ? Infinity : Math.hypot(runs.x[k] - x, runs.z[k] - z)),
      d = far(i)
    if (d > runs.w[i] + BESIDE || far(i - 1) <= d || far(i + 1) < d) continue
    // The run that they are on keeps them until another one is clearly nearer or goes their way better. A run that is about to
    // end lets go early, so that the view turns with the way on.
    const same = was.at >= runs.first[i] && was.at <= runs.last[i] && Math.abs(was.at - i) < 12,
      ends = 1 - smooth(0, 50, (runs.last[i] - i) * STEP),
      fit = d / 25 - 0.8 * agrees(i) + 0.5 * ends,
      cost = fit - (same ? 0.2 + 0.4 * was.sure : 0)
    ;[first, next] = fit < first ? [fit, first] : [first, Math.min(next, fit)]
    if (!best || cost < best.cost) best = { i, d, cost }
  }
  let at = -1,
    on = 0
  if (best) {
    const { i, d } = best,
      [a, b] = [Math.max(i - 1, runs.first[i]), Math.min(i + 1, runs.last[i])],
      [p, q] = [runs.x[b] - runs.x[a], runs.z[b] - runs.z[a]],
      past = ((x - runs.x[i]) * p + (z - runs.z[i]) * q) / (Math.hypot(p, q) * STEP || 1)
    at = clamp(i + clamp(past, -0.5, 0.5), runs.first[i], runs.last[i])
    // Someone who goes the wrong way along a run looks where they are going.
    on = (1 - smooth(runs.w[i], runs.w[i] + SIGHT, d)) * smooth(-0.7, -0.2, agrees(i))
  }
  // Off the runs and the roads nothing says which way to go but the skier, so the view follows the way that they are moving. While they
  // are too slow to be going anywhere, it stays as it was.
  const [a, b] = moved,
    lane = street(world.ways, x, z, moved, pace, was.view),
    // A run leads the view where there is one. On a road beside it the road does.
    road = best && best.d < runs.w[best.i] ? 0 : lane.on
  on *= 1 - road
  const free = pace && ((1 - on - road) * smooth(1.5, 4, pace)) / pace,
    keep = 1 - on - road - free * pace
  let run = 0
  if (best) {
    const k = Math.min(at + (10 + 1.6 * Math.min(pace, 25)) / STEP, runs.last[best.i]),
      i = Math.floor(k),
      [from, to] = [runs.bear[i], runs.bear[Math.min(i + 1, runs.last[i])]]
    run = from + (to - from) * (k - i)
  }
  const sure = smooth(0, 1, was.sure),
    go = pace ? (1 - sure) / pace : 0,
    view = Math.atan2(
      (Math.sin(run) * on + Math.sin(lane.view) * road + a * free + Math.sin(was.view) * keep) * sure + moved[0] * go,
      (Math.cos(run) * on + Math.cos(lane.view) * road + b * free + Math.cos(was.view) * keep) * sure + moved[1] * go,
    )
  return { at, on: on + road, view, clear: best ? smooth(0.1, 0.3, next - first) * smooth(0.75, 0.95, agrees(best.i)) : 1 }
}

// What is remembered of where someone has been going. It is told where they are in every frame, and never which way their
// skis point. After a jump to another place, such as the end of a lift, it begins again as if they had been moving along `yaw`.
// They go along a run for 30 m or so before it has the view to itself, and further where several runs start together and all
// fit, or where they cut across.
export const newCourse = () => ({ x: NaN, z: NaN, moved: [0, 0], at: -1, on: 0, view: 0, sure: 0, clear: 0 })
export function follow(course, world, x, z, dt, yaw = 0) {
  const gone = Math.hypot(x - course.x, z - course.z)
  if (!(gone < 12)) Object.assign(course, { moved: [4 * Math.sin(yaw), 4 * Math.cos(yaw)], at: -1, view: yaw, sure: 0 })
  else if (dt > 0) {
    const [u, v] = course.moved,
      k = ease(0.3, dt)
    course.moved = [u + ((x - course.x) / dt - u) * k, v + ((z - course.z) / dt - v) * k]
    course.sure = Math.min(1, course.sure + gone * (1 / 150 + course.clear / 40))
  }
  return Object.assign(course, along(world, x, z, course.moved, course), { x, z })
}
