// Watches where a player says they are, and so knows what they can have done. A record is only written down when it fits with that.
// It stops anybody who types in a time. It does not stop a program that skis a believable way, and for a board among friends that is
// enough. It only needs the reports that every player sends anyway.
import { AIR, ELSEWHERE, FALLEN, QUEUE, RIDING, TRICK } from './public/flags.js'
import { COURSES, TRAPS, VERSION } from './public/courses.js'
import { beam, through } from './public/course.js'
import { MOST, SHAPES_OF, worth } from './public/tricks.js'

const FAST = 60, // metres a second, which nobody reaches
  HOP = 8, // metres more than that between two reports, because they do not come at an even pace
  QUIET = 3, // seconds without a report, after which nobody has seen the rest
  AGE = 12 // seconds for which it remembers a jump, a trap or a fast second
const SLIDE = 8 // the most points for a metre along a rail, see `worth` in tricks.js
const CARRIED = RIDING | ELSEWHERE | QUEUE

// The most that somebody can make of a jump of so many seconds: as many turns as there is time for, all on a slant, with grabs.
export function dearest(air) {
  const turns = (air + 0.3) / 0.55,
    round = Math.max(120 * turns, 40 * turns * (1 + turns)),
    grabs = Math.min(MOST, 1 + air / 0.25)
  return (round * 1.3 + grabs * 60 + 30 * (air + 0.3)) * MOST
}

export class Witness {
  constructor(area) {
    this.courses = COURSES[area] || []
    this.traps = TRAPS[area] || []
    this.forget()
  }
  forget() {
    this.last = null
    this.path = [] // the last few places, as [time, metres skied]
    this.gone = 0
    // The courses that they are on, by name: { course, next, from }. There can be more than one, because a long one goes past the start
    // of another, and nobody here knows which of them the player means.
    this.runs = new Map()
    this.done = new Map() // and the time of each that they came to the end of
    this.most = new Map() // the most points that their jumps on it can have been worth: { points, end }
    this.air = null
    this.jumps = []
    this.fast = [] // the best second in each second
    this.through = new Map() // when they went through a trap
    this.beams = new Map()
  }
  // `t` is the time on the server in seconds, and `s` a report.
  hear(t, s) {
    const [x, , z] = s,
      flags = s[9],
      was = this.last
    this.last = { t, x, z }
    if (!was) return
    const dt = t - was.t,
      d = Math.hypot(x - was.x, z - was.z)
    if (flags & CARRIED || dt > QUIET || d > HOP + FAST * Math.max(0.066, dt)) {
      const { done, most } = this // whoever has finished may take a lift before the answer comes
      this.forget()
      Object.assign(this, { done, most })
      this.last = { t, x, z }
      return
    }
    this.flight(t, was, flags)
    this.course(t, dt, was)
    if (flags & (AIR | FALLEN)) this.path = []
    else this.pace(t, d)
    for (const trap of this.traps) {
      const on = this.beams.get(trap.id)
      if (typeof through(beam(trap, 'a'), was.x, was.z, x, z) === 'number') this.beams.set(trap.id, t)
      else if (on && typeof through(beam(trap, 'b'), was.x, was.z, x, z) === 'number') {
        this.beams.delete(trap.id)
        if (t - on < 12) this.through.set(trap.id, t)
      }
    }
  }
  course(t, dt, was) {
    const { x, z } = this.last,
      cross = (g) => through(g, was.x, was.z, x, z)
    for (const [id, run] of this.runs) {
      const f = cross(run.course.gates[run.next])
      if (f === false) this.runs.delete(id)
      else if (f !== null && ++run.next === run.course.gates.length) {
        this.done.set(id, was.t + dt * f - run.from)
        this.most.set(id, { points: run.points, end: t })
        this.runs.delete(id)
      }
    }
    for (const course of this.courses) {
      const f = cross(course.gates[0])
      if (typeof f === 'number') this.runs.set(course.id, { course, next: 1, from: was.t + dt * f, points: 0 })
    }
  }
  flight(t, was, flags) {
    if (flags & AIR && !(flags & FALLEN)) {
      this.air ??= { t: was.t, x: was.x, z: was.z, trick: false }
      if (flags & TRICK) this.air.trick = true
    } else if (this.air) {
      const { x, z } = this.last,
        a = this.air
      this.air = null
      this.jumps.push({ t, long: Math.hypot(x - a.x, z - a.z), air: t - a.t, trick: a.trick, fell: !!(flags & FALLEN) })
      if (!(flags & FALLEN)) {
        // Whoever slides along a rail is in the air for the server, which knows no rails, so every metre may have been one.
        const points = (a.trick ? dearest(t - a.t) : 0) + SLIDE * Math.hypot(x - a.x, z - a.z)
        for (const run of this.runs.values()) run.points += points
        // A trick that was begun before the finish counts as well.
        for (const o of this.most.values()) if (t - o.end < 5) o.points += points
      }
    } else if (flags & FALLEN) for (const j of this.jumps) if (t - j.t < 1.5) j.fell = true
    this.jumps = this.jumps.filter((j) => t - j.t < AGE)
  }
  pace(t, d) {
    const { path } = this
    path.push([t, path.length ? (this.gone += d) : (this.gone = 0)])
    while (path.length > 2 && t - path[1][0] >= 1) path.shift()
    const [a, b] = [path[0], path.at(-1)]
    if (b[0] - a[0] < 0.9) return
    this.fast = this.fast.filter((o) => t - o.t < AGE)
    this.fast.push({ t, v: (b[1] - a[1]) / (b[0] - a[0]) })
  }
  // Whether what somebody claims fits with what was seen: an empty answer when it does, and otherwise the reason. `t` is the time now.
  doubt(t, c, v, ver, more) {
    if (!(v > 0) || !Number.isFinite(v)) return 'number'
    const [kind, id] = c.split(':'),
      quick = () => v < FAST && this.fast.some((o) => t - o.t < AGE && v <= o.v * 1.15 + 2)
    if (kind === 'run') {
      const course = this.courses.find((o) => o.id === id)
      if (!course) return 'what'
      if (ver !== VERSION) return 'version'
      const seen = this.done.get(id)
      if (!seen) return 'unseen'
      if (Math.abs(v - seen) > Math.max(1.5, seen * 0.01) || v < course.floor * 0.6) return 'time'
      this.done.delete(id) // one run is one time
      return ''
    }
    if (kind === 'tricks') {
      if (!this.courses.some((o) => o.id === id)) return 'what'
      if (ver !== VERSION) return 'version'
      if (!this.done.has(id)) return 'unseen'
      if (v > this.most.get(id).points) return 'points'
      this.done.delete(id)
      return ''
    }
    if (kind === 'trap') {
      if (!this.traps.some((o) => o.id === id)) return 'what'
      if (!(t - this.through.get(id) < AGE)) return 'unseen'
      if (!quick()) return 'speed'
      this.through.delete(id)
      return ''
    }
    if (c === 'speed') return quick() ? '' : 'speed'
    if (c === 'jump')
      return this.jumps.some((j) => !j.fell && t - j.t < AGE && v < 150 && Math.abs(v - j.long) <= 6) ? '' : 'unseen'
    if (c === 'trick') {
      const made = tidy(more)
      if (!made) return 'what'
      const turns = Math.abs(made.flips) + Math.abs(made.halves) / 2,
        half = made.landing === 'sketchy' ? 2 : 1
      // A sketchy landing is worth half, and nobody may have more than the trick is worth.
      if (v > worth(made) / half + 3) return 'points' // they are rounded to fives
      return this.jumps.some((j) => !j.fell && t - j.t < AGE && j.trick && turns * 0.55 <= j.air + 0.3) ? '' : 'unseen'
    }
    return 'what'
  }
}
// A trick as somebody describes it, with nothing in it but what a trick can have.
export function tidy(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.held) || m.held.length > 6) return null
  const flips = Math.trunc(+m.flips) || 0,
    halves = Math.trunc(+m.halves) || 0
  if (Math.abs(flips) > 5 || Math.abs(halves) > 14) return null
  // Every kind of rider has shapes of their own, and whoever does not say so is on skis.
  const kind = m.kind === 'board' || m.kind === 'sledge' ? m.kind : 'ski'
  const held = m.held.map((h) => ({ shape: h?.shape, time: Math.min(5, Math.max(0, +h?.time || 0)) }))
  if (held.some((h) => !Number.isInteger(h.shape) || !SHAPES_OF[kind][h.shape])) return null
  return { ...(kind !== 'ski' && { kind }), flips, halves, off: !!m.off, held, landing: m.landing === 'clean' ? 'clean' : 'sketchy' }
}
