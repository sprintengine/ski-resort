// The first lessons: what they are, when each one can be seen and when it has been done. Nothing here draws, so it can be tested on
// its own. teacher.js draws them.
import { LESSONS as TEXT } from './text.js'

const LONG = 20 // how many seconds a lesson that nobody does stays
const CALM = 0.8 // how long everything else has to be quiet before a lesson comes
const LOOK = 0.7 // how long a lesson can be seen before a move counts, so that nobody is praised for one they had already begun
export const CHEER = 1.45 // how long it is shown that a lesson has been done

// `done(so, me, dt)` answers whether the skier has made the move. `so` is empty when the lesson comes, and holds what it has seen.
const held = (so, on, dt) => (so.held = on ? (so.held || 0) + dt : 0)
const speed = ({ v }) => Math.hypot(v.x, v.y, v.z)
// A board, a sledge and a thumb on the glass (`touch`) have the same ones, except where it says something else for them, and null is for a
// move that they do not have.
export const LESSONS = [
  {
    id: 'push',
    words: TEXT.push,
    done: (so, me, dt) => held(so, me.poling > 0.5 || me.drive > 0.5, dt) > 0.6,
  },
  {
    id: 'sprint',
    words: TEXT.sprint,
    touch: null, // it comes by itself
    done: (so, me, dt) => held(so, me.sprint > 0.5, dt) > 0.8,
  },
  {
    id: 'carve',
    words: TEXT.carve,
    // Slow skis are swung round, because nothing holds them up on their edges yet.
    done(so, me) {
      const side = Math.abs(me.edge) > 0.3 ? me.edge : speed(me) < 7.5 && Math.abs(me.spin) > 0.5 ? me.spin : 0
      if (side) so[side > 0 ? 'left' : 'right'] = true
      return !!(so.left && so.right)
    },
  },
  {
    id: 'skid',
    words: TEXT.turn,
    score: 'turn',
    board: { words: TEXT.skid, score: 'skid' },
    sledge: {
      words: TEXT.skidSledge,
      score: 'skid',
      done: (so, me, dt) => held(so, me.slide > 0.25 && speed(me) > 1.5, dt) > 0.4,
    },
    // A short tap also lets go of slow skis for a moment, so they have to slide for longer.
    // Skis that turn as in TURNS in ski.js do not slide at more than a walk, so there it is how long the turn is held.
    done: (so, me, dt) => held(so, (me.mode === 'slide' || (me.feel && me.kind !== 'board' && me.since.side > 0.4)) && speed(me) > 1.5, dt) > (speed(me) > 7.5 ? 0.3 : 0.6),
  },
  {
    id: 'flick',
    words: TEXT.flick,
    sledge: null,
    touch: null,
    done: (so, me) => me.flick > 0 && !me.halt,
  },
  {
    id: 'sharp',
    words: TEXT.sharp,
    sledge: null,
    done: (so, me) => me.sharp > 0,
  },
  {
    id: 'jump',
    words: TEXT.jump,
    // Letting go on the far side of a bump drives you on and does not lift you, and that counts too.
    done(so, me, dt) {
      const low = so.held > 0.2
      held(so, me.tuck, dt)
      return low && !me.tuck && (me.air || me.time - me.released < 0.3)
    },
  },
  {
    id: 'stop',
    words: TEXT.stop,
    touch: { done: (so, me, dt) => held(so, me.plough > 0.5 || me.mode === 'stop', dt) > 0.6, score: 'wedge' },
    done: (so, me, dt) => held(so, me.mode === 'stop', dt) > 0.35,
    board: {
      words: TEXT.stopBoard,
      done: (so, me, dt) => held(so, me.mode === 'stop', dt) > 0.6,
      score: 'slip',
    },
    sledge: {
      words: TEXT.stopSledge,
      done: (so, me, dt) => held(so, me.plough > 0.5, dt) > 0.6,
      score: 'drag',
    },
  },
  {
    id: 'tight',
    words: TEXT.tight,
    sledge: null, // it steers and brakes at once anyway
    touch: null, // pulling the stick down is a stop
    // Letting go of the brake again belongs to it.
    done(so, me, dt) {
      const long = so.held > 0.12
      held(so, me.tight > 0, dt)
      return long && !me.tight && me.mode !== 'stop'
    },
  },
]
// The lesson with a number as it is for a kind of rider and for what they play with, or null when there is none for them.
export const lessonFor = (i, kind = 'ski', by = 'keys') => {
  const l = LESSONS[i],
    own = by === 'touch' ? l.touch : undefined
  if (l[kind] === null || own === null) return null
  // A thumb has words of its own for most of them, whatever it steers.
  return { ...l, ...own, ...l[kind], ...(own && { done: own.done || l[kind]?.done || l.done }), ...(by === 'touch' && l.words.touch && { words: l.words }) }
}
// What a lesson says to someone who plays with the keys, with a thumb on the glass ('touch') or with a game pad ('pad').
export const words = ({ words: w }, by) => (by === 'keys' ? w.keys : w[by] || w.stick || w.keys)

// A lesson waits ('wait') until nothing else is going on, is shown ('show'), and is cheered ('cheer') once it has been done.
export const begin = () => ({ i: 0, phase: 'wait', time: 0, shown: 0, so: {} })
// `away` is whether something else needs the player now. The lesson goes away at once and comes back later.
export function follow(l, me, dt, away, by) {
  const to = (phase, time = 0) => Object.assign(l, { phase, time, so: {} }),
    next = (time) => {
      l.i++
      l.shown = 0
      to(l.i < LESSONS.length ? 'wait' : 'over', time)
    }
  l.time += dt
  if (l.phase === 'over') return l
  const lesson = lessonFor(l.i, me.kind, by)
  if (!lesson) {
    next()
    return l
  }
  if (away) l.phase === 'cheer' ? next() : to('wait')
  else if (l.phase === 'wait') l.time > CALM && to('show')
  else if (l.phase === 'cheer') l.time > CHEER && next(CALM)
  else {
    l.shown += dt
    if (l.time > LOOK && lesson.done(l.so, me, dt)) to('cheer')
    else if (l.shown > LONG) next(CALM / 2)
  }
  return l
}

// They are shown until they have been finished once, or put away. An address that ends in ?lessons shows them again.
// The pages before them, see primer.js, are remembered on their own, so that whoever finished the lessons long ago sees those once as well.
const KEY = 'lessons'
export const PRIMER = 'primer'
export function wanted(search = globalThis.location?.search, store, key = KEY) {
  if (new URLSearchParams(search).has('lessons')) return true
  try {
    return (store || localStorage).getItem(key) !== 'done'
  } catch {
    return true
  }
}
export function finished(store, key = KEY) {
  try {
    ;(store || localStorage).setItem(key, 'done')
  } catch {} // a private window may not remember anything
}
// Forgets that all of them are over.
export function again(store) {
  try {
    ;(store || localStorage).setItem(KEY, '')
    ;(store || localStorage).setItem(PRIMER, '')
  } catch {}
}
