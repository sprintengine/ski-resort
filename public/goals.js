// What there is to aim for on a run beside its sign: three goals for the timed run, and the points of a trick run. Nothing here draws.
import { clockOf } from './course.js'
import { VERSION } from './courses.js'
import { load, save } from './progress.js'
import { fill, GOALS } from './text.js'
import { pointsOf } from './tricks.js'

// The two times to beat, in seconds. The first is what somebody needs who skis well and brakes for the bends, and the second is for
// whoever hardly brakes at all. The mean speed counts on a steep run, and on a flat one the least time that it can take.
const PACES = [
  [11.5, 1.5],
  [15, 1.25],
]
export const timesFor = ({ long, floor }) =>
  PACES.map(([speed, more]) => {
    const t = Math.max(long / speed, floor * more),
      step = t < 60 ? 1 : 5
    return Math.ceil(t / step) * step
  })
const short = (t) => clockOf(t, 0)
// The goals of a run, as [{ id, text, done }]. `best` is the best time there has been, and `clean` whether it was ever skied without a fall.
export function goalsOf(course, { best = Infinity, clean = false } = {}) {
  const [good, fast] = timesFor(course)
  return [
    { id: 'good', text: fill(GOALS.time, { time: short(good) }), done: best < good },
    { id: 'clean', text: GOALS.clean, done: clean },
    { id: 'fast', text: fill(GOALS.time, { time: short(fast) }), done: best < fast },
  ]
}
export const stars = (goals) => goals.map((g) => (g.done ? '★' : '☆')).join('')
// The time to beat that is shown on the way, or nothing once they are all too far gone. What has been done before is not asked for again,
// until everything has been.
export function target(course, best = Infinity, t = 0) {
  const all = timesFor(course),
    left = all.filter((s) => !(best < s))
  return (left.length ? left : all.slice(-1)).find((s) => t < s)
}

/* ---------- the runs that were skied without a fall ---------- */
const name = (course) => `${course.id}@${VERSION}`
export const isClean = (area, course) => !!load('goals')[area]?.[name(course)]
export function keepClean(area, course) {
  const all = load('goals')
  save('goals', { ...all, [area]: { ...all[area], [name(course)]: 1 } })
}
export const forgetClean = (area) => save('goals', { ...load('goals'), [area]: {} })

/* ---------- a trick run ---------- */
// Points are only safe once a gate is behind you, and a fall takes the ones that are not. The same trick again is worth half as much every
// time, so that a run is worth most to whoever knows many of them. What was lost in a fall counts as never done.
export function tricksOf() {
  const kept = []
  let open = []
  const sum = (list) => list.reduce((n, o) => n + o.points, 0)
  const often = (name) => [...kept, ...open].filter((o) => o.name === name).length
  return {
    kept,
    often, // how many times a trick has been landed already
    get safe() {
      return sum(kept)
    },
    get open() {
      return sum(open)
    },
    land(made, name) {
      const points = Math.round(pointsOf(made) / 2 ** often(name) / 5) * 5
      if (points) open.push({ name, points })
      return points
    },
    // Both of these answer with how many points it was about.
    fall() {
      const lost = sum(open)
      open = []
      return lost
    },
    bank() {
      const got = sum(open)
      kept.push(...open)
      open = []
      return got
    },
    // The best few, for the card at the end.
    best: (n) => [...kept].sort((a, b) => b.points - a.points).slice(0, n),
  }
}
