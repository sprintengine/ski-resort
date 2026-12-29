// A timed run: which gate comes next, what the clock says and what ends it. Nothing here draws, so it can be tested by itself, and the
// server uses the same rule for what counts as going through a gate.
import { COURSES } from './courses.js'

export const WIDER = 3 // metres beside a gate that still count as through it
const OUTSIDE = 60, // further away than this it was not that gate at all
  LOST = 80, // metres from the way between two gates
  LONG = 5, // seconds that somebody may be so far away
  STILL = 60, // seconds without moving, after which nobody is racing any more
  STIR = 3 // metres that count as moving

export const find = (area, id) => COURSES[area]?.find((c) => c.id === id)
// Where on the way from (ax, az) to (bx, bz) a gate is gone through: from 0 to 1, false when it is passed on the outside, and null when
// it is not reached.
export function through([x, z, yaw, w], ax, az, bx, bz, wider = WIDER) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    a = (ax - x) * s + (az - z) * c,
    b = (bx - x) * s + (bz - z) * c
  if (!(a < 0 && b >= 0)) return null
  const f = a / (a - b),
    off = Math.abs((ax + (bx - ax) * f - x) * c - (az + (bz - az) * f - z) * s)
  return off <= w + wider ? f : off < OUTSIDE ? false : null
}
// How far a place is from the straight way between two gates.
const aside = ([x, z], [X, Z], px, pz) => {
  const l = (X - x) ** 2 + (Z - z) ** 2,
    t = Math.max(0, Math.min(1, ((px - x) * (X - x) + (pz - z) * (Z - z)) / l))
  return Math.hypot(px - x - (X - x) * t, pz - z - (Z - z) * t)
}

// `next` is the gate that comes next, and `t` the seconds since the first one, which starts the clock.
export const newRun = (course) => ({ course, next: 0, t: 0, splits: [], lost: 0, still: 0, at: null, most: Math.max(120, course.floor * 4) })
// Follows somebody for `dt` seconds from one place to the next, each [x, z]. It answers with what happened, if anything did:
//   { start }                 through the first gate, `t` is the time that was left over
//   { gate, split }           through another one, and `split` counts from 0 where a time is shown
//   { finish }                the time in seconds
//   { over: 'gate' | 'lost' | 'still' | 'slow' }
export function track(run, dt, from, to) {
  const { course, next } = run,
    { gates } = course
  if (next >= gates.length) return null
  const f = through(gates[next], ...from, ...to)
  if (!next) {
    if (typeof f !== 'number') return null
    Object.assign(run, { next: 1, t: dt * (1 - f), at: to })
    return { start: true }
  }
  if (typeof f === 'number') {
    const t = run.t + dt * f
    run.t += dt
    run.lost = 0
    run.next++
    if (run.next === gates.length) {
      run.t = t
      return { finish: t }
    }
    const split = course.splits.indexOf(next)
    if (split >= 0) run.splits.push(t)
    return { gate: next, split: split < 0 ? null : split }
  }
  run.t += dt
  if (f === false) return { over: 'gate' }
  run.lost = aside(gates[next - 1], gates[next], ...to) > LOST ? run.lost + dt : 0
  if (run.lost > LONG) return { over: 'lost' }
  if (Math.hypot(to[0] - run.at[0], to[1] - run.at[1]) > STIR) Object.assign(run, { at: to, still: 0 })
  else if ((run.still += dt) > STILL) return { over: 'still' }
  return run.t > run.most ? { over: 'slow' } : null
}

// How a trap measures: the seconds between its two beams, which are BEAMS metres apart. `air` is how much of it was flown.
export const BEAMS = 30
export const beam = (t, which) => [...t[which], t.yaw, t.w]
export const newTrap = (trap) => ({ trap, a: beam(trap, 'a'), b: beam(trap, 'b'), t: 0, on: false, air: 0 })
// Answers with the speed in metres a second once somebody has gone through both beams, on their skis for half of it at least.
export function measure(m, dt, from, to, air) {
  const { trap } = m
  if (!m.on) {
    const f = through(m.a, ...from, ...to)
    if (typeof f === 'number') Object.assign(m, { on: true, t: dt * (1 - f), air: 0 })
    return null
  }
  const f = through(m.b, ...from, ...to)
  if (air) m.air += dt
  if (typeof f !== 'number') {
    m.t += dt
    if (f === false || m.t > 12) m.on = false
    return null
  }
  m.on = false
  m.t += dt * f
  return m.air > m.t / 2 ? null : Math.hypot(trap.b[0] - trap.a[0], trap.b[1] - trap.a[1]) / m.t
}

// 151.234 is 2:31.23. Nothing is ever rounded to a better time than it was.
export function clockOf(t, digits = 2) {
  const k = 10 ** digits,
    n = Math.floor(t * k + 1e-6),
    s = Math.floor(n / k),
    rest = digits ? `.${String(n % k).padStart(digits, '0')}` : ''
  return s < 60 ? `${s}${rest}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${rest}`
}
export const KM = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`)
export const gap = (d) => `${d < 0 ? '−' : '+'}${clockOf(Math.abs(d))}`
