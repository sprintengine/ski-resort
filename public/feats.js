// What is worth writing down besides the timed runs: the speed at the traps, the fastest second of the day, the longest jump and the
// best trick. The screen beside a trap shows how fast somebody was, for a moment.
import { measure, newTrap } from './course.js'
import { shutter } from './sound.js'
import { fill, RECORDS } from './text.js'

const SHOW = 6000, // milliseconds for a speed on the screen of a trap
  STAND = 1.5, // seconds on your feet after a jump, or it does not count
  AIR = 0.6, // seconds that make a jump
  FAR = 15, // metres that are worth a word
  FAST = 15 // metres a second that are
const kmh = (v) => `${Math.round(v * 3.6)} km/h`

// The best speed that was held for a whole second. Give it the speed again and again, and it answers with a new best once the skier has
// slowed down, or fallen, or after a while, so that one long run is not told a hundred times.
export function fastest(best = 0) {
  const last = [] // the slowest that they were in each of the last ten tenths of a second
  let slow = Infinity,
    tenth = 0,
    top = 0,
    late = 0
  return (dt, speed, off) => {
    slow = off ? 0 : Math.min(slow, speed)
    tenth += dt
    if (tenth < 0.1) return 0
    last.push(slow)
    if (last.length > 10) last.shift()
    if (last.length === 10) top = Math.max(top, Math.min(...last))
    if (top <= best) top = 0
    late = top ? late + tenth : 0
    slow = Infinity
    tenth = 0
    if (!top || !(off || speed < top - 3 || late > 8)) return 0
    best = top
    top = 0
    return best
  }
}

// `cheer(what, value, why)` puts something on the screen, and `records` writes it down.
export function feats(traps, stage, { records, cheer, onJump, onTrick }) {
  const beams = traps.map(newTrap),
    showing = new Map(), // until when a trap shows a speed
    speedest = fastest(records.today('speed')),
    shown = (id, v) => stage.trap(id, v, records.today(`trap:${id}`))
  for (const t of traps) shown(t.id, 0)
  let jumped = null
  onJump(({ distance, air, landed }) => {
    jumped = landed && air >= AIR && distance >= 3 ? { distance, left: STAND } : null
  })
  onTrick(({ points, landed, name, made }) => {
    // The server only knows what can be done in the air.
    if (landed && points && !made.rail) records.done('trick', points, { more: name, made })
  })
  return {
    // After every step on the snow or in the air: `off` is whether the skier has fallen.
    step(dt, from, to, { air, speed, off }) {
      for (const m of beams) {
        const v = off ? null : measure(m, dt, from, to, air)
        if (off) m.on = false
        if (!v) continue
        const { id, name } = m.trap,
          { best, was } = records.done(`trap:${id}`, v)
        shutter()
        flash()
        shown(id, v)
        showing.set(id, performance.now() + SHOW)
        cheer(fill(RECORDS.trap, { name }), kmh(v), best && was ? RECORDS.bestYet : was ? fill(RECORDS.yourBest, { speed: kmh(was) }) : '')
      }
      if (jumped) {
        if (off) jumped = null
        else if ((jumped.left -= dt) <= 0) {
          const { distance } = jumped,
            { best, was } = records.done('jump', distance)
          if (best && was && distance > FAR) cheer(RECORDS.longest, `${distance.toFixed(1)} m`, fill(RECORDS.before, { value: `${was.toFixed(1)} m` }))
          jumped = null
        }
      }
      const top = speedest(dt, speed, off || air)
      if (top) {
        const { best, was } = records.done('speed', top)
        if (best && was && top > FAST && top - was > 0.5) cheer(RECORDS.fastest, kmh(top), fill(RECORDS.before, { value: kmh(was) }))
      }
    },
    // The skier was taken somewhere else.
    drop() {
      jumped = null
      for (const m of beams) m.on = false
    },
    show(now) {
      for (const [id, at] of showing)
        if (now > at) {
          showing.delete(id)
          shown(id, 0)
        }
    },
  }
}
function flash() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  document.querySelector('#flash').animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' })
}

// The line at the top of the screen for something that was done. Your own come at once, one after another. Those of others wait until
// there has been nothing for a while, so that a busy mountain is not a stream of them.
export function crier(el) {
  const mine = [],
    theirs = []
  let until = 0,
    quiet = 0
  const [what, value, why] = el.children
  return {
    cheer: (...all) => mine.push(all),
    news: (...all) => theirs.length < 3 && theirs.push(all), // nobody wants to hear them minutes later
    // `later` holds them back while something else is on the screen.
    show(now, later) {
      if (later) until = 0
      if (now < until) return
      const next = !later && (mine.shift() || (now > quiet && theirs.shift()))
      if (!next) return void (el.className && (el.className = ''))
      for (const [o, text] of [what, value, why].map((o, i) => [o, next[i] || ''])) o.textContent = text
      el.className = 'on'
      until = now + (mine.length ? 2500 : 5000)
      quiet = now + 10e3
    },
  }
}
