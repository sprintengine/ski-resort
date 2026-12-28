// The first lessons: what they are, when each one can be seen and when it has been done. Nothing here draws, so it can be tested on
// its own. teacher.js draws them.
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
    words: { keys: '<b>Hold</b> to push on and go faster.', stick: 'Push <b>up</b> to go faster.' },
    touch: { words: { stick: 'Push the stick where you want to <b>go</b>.' } },
    done: (so, me, dt) => held(so, me.poling > 0.5 || me.drive > 0.5, dt) > 0.6,
  },
  {
    id: 'sprint',
    words: {
      keys: '<b>Hold</b> to skate off fast when you are slow.',
      stick: 'Push it up to the <b>edge</b>, and hold it there, to skate off fast.',
      pad: 'Push up and <b>press</b> the stick to skate off fast.',
    },
    board: {
      words: {
        keys: '<b>Hold</b> to push off hard when you are slow.',
        stick: 'Push it up to the <b>edge</b>, and hold it there, to push off hard.',
        pad: 'Push up and <b>press</b> the stick to push off hard.',
      },
    },
    sledge: {
      words: {
        keys: '<b>Hold</b> to run and jump on when you are slow.',
        stick: 'Push it up to the <b>edge</b>, and hold it there, to run and jump on.',
        pad: 'Push up and <b>press</b> the stick to run and jump on.',
      },
    },
    touch: null, // it comes by itself
    done: (so, me, dt) => held(so, me.sprint > 0.5, dt) > 0.8,
  },
  {
    id: 'carve',
    words: { keys: 'Tap <b>left</b> and <b>right</b> to carve.', stick: 'Push <b>a little</b> to each side to carve.' },
    touch: { words: { stick: 'Push a little to <b>each side</b> to turn.' } },
    // Slow skis are swung round, because nothing holds them up on their edges yet.
    done(so, me) {
      const side = Math.abs(me.edge) > 0.3 ? me.edge : speed(me) < 7.5 && Math.abs(me.spin) > 0.5 ? me.spin : 0
      if (side) so[side > 0 ? 'left' : 'right'] = true
      return !!(so.left && so.right)
    },
  },
  {
    id: 'skid',
    words: { keys: '<b>Hold</b> for longer to skid.', stick: 'Push <b>further</b> to skid.' },
    touch: { words: { stick: 'Push <b>straight across</b> to turn hard.' } },
    sledge: {
      words: { keys: '<b>Hold</b> for longer to turn harder.', stick: 'Push <b>further</b> to turn harder.' },
      done: (so, me, dt) => held(so, me.slide > 0.25 && speed(me) > 1.5, dt) > 0.4,
    },
    // A short tap also lets go of slow skis for a moment, so they have to slide for longer.
    done: (so, me, dt) => held(so, me.mode === 'slide' && speed(me) > 1.5, dt) > (speed(me) > 7.5 ? 0.3 : 0.6),
  },
  {
    id: 'flick',
    words: {
      keys: 'Tap <b>twice</b>, quickly, to flick your tails round.',
      stick: 'Push <b>twice</b>, quickly, to flick your tails round.',
      pad: '<b>Press</b> to flick your tails round.',
    },
    board: {
      words: {
        keys: 'Tap <b>twice</b>, quickly, to flick the board round.',
        stick: 'Push <b>twice</b>, quickly, to flick the board round.',
        pad: '<b>Press</b> to flick the board round.',
      },
    },
    sledge: null,
    touch: null,
    done: (so, me) => me.flick > 0 && !me.halt,
  },
  {
    id: 'jump',
    words: { keys: 'Hold to crouch, and <b>let go</b> to jump.' },
    // Letting go on the far side of a bump drives you on and does not lift you, and that counts too.
    done(so, me, dt) {
      const low = so.held > 0.2
      held(so, me.tuck, dt)
      return low && !me.tuck && (me.air || me.time - me.released < 0.3)
    },
  },
  {
    id: 'stop',
    words: { keys: 'Slow down, and <b>turn</b> as well to stop.' },
    touch: { words: { stick: 'Pull <b>down</b> to stop.' }, done: (so, me, dt) => held(so, me.plough > 0.5 || me.mode === 'stop', dt) > 0.6, score: 'wedge' },
    done: (so, me, dt) => held(so, me.mode === 'stop', dt) > 0.35,
    board: {
      words: { keys: '<b>Hold</b> to slide sideways and stop.' },
      done: (so, me, dt) => held(so, me.mode === 'stop', dt) > 0.6,
      score: 'slip',
    },
    sledge: {
      words: { keys: '<b>Hold</b> to dig your heels in.' },
      done: (so, me, dt) => held(so, me.plough > 0.5, dt) > 0.6,
      score: 'drag',
    },
  },
]
// The lesson with a number as it is for a kind of rider and for what they play with, or null when there is none for them.
export const lessonFor = (i, kind = 'ski', by = 'keys') => {
  const l = LESSONS[i],
    own = by === 'touch' ? l.touch : undefined
  if (l[kind] === null || own === null) return null
  return { ...l, ...own, ...l[kind], ...(own && { words: own.words, done: own.done || l[kind]?.done || l.done }) }
}
// What a lesson says to someone who plays with the keys, with a thumb on the glass ('touch') or with a game pad ('pad').
export const words = ({ words: w }, by) => (by === 'keys' ? w.keys : (by === 'pad' && w.pad) || w.stick || w.keys)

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
