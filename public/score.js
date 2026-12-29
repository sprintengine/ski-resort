// What the tricks of the day add up to, and how it looks when they are landed or lost. ski.js says what happened, tricks.js what it is
// called, and whoever wants to keep records can listen here:
//   onTrick(({ name, parts, points, times, landing, landed, made }) => ..)   `landing` is clean, sketchy or crash, and a crash has no
//                                                                    points. `made` is what tricks.js calls it
//   onJump(({ distance, height, air, points, landed }) => ..)          metres, metres over the snow and seconds, once for every jump
// Both answer with a function that stops the listening.
import { signed } from './buttons.js'
import { fill, TRICKS } from './text.js'
import { nameOf, partsOf, SHAPES, tally, timesOf, worth } from './tricks.js'
import { banked, lostAll } from './sound.js'

const KEY = 'tricks',
  // A browser that has been told to keep nothing does not even let it be touched, so that only happens where it is caught.
  store = { getItem: (k) => globalThis.localStorage.getItem(k), setItem: (k, v) => globalThis.localStorage.setItem(k, v) }
const kept = { best: null, landed: false, hints: 0, reached: false, reaches: 0 }
try {
  Object.assign(kept, JSON.parse(store.getItem(KEY)))
} catch {} // a private window may not remember anything
const keep = () => {
  try {
    store.setItem(KEY, JSON.stringify(kept))
  } catch {}
}
// `total` and `top` are for today, and `best` is the best jump there has ever been on this computer.
export const score = { total: 0, top: null, best: kept.best }
const listen = () => {
  const all = new Set()
  return Object.assign((f) => (all.add(f), () => all.delete(f)), { tell: (what) => all.forEach((f) => f(what)) })
}
export const onTrick = listen(),
  onJump = listen()

const $ = (q) => document.querySelector(q),
  say = (n) => n.toLocaleString('en'),
  calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let shown = '', // what stands there now: live, clean, sketchy, crash or nothing
  text = '',
  timers = []
const later = (f, ms) => timers.push(setTimeout(f, ms))
// Clears what was there, and makes the three lines anew, so that nothing is left of an animation that was cut short.
function show(state, name, points, times, note = '') {
  timers.forEach(clearTimeout)
  timers = []
  if (state !== shown) count(score.total) // in case the last points never got to fly
  const el = $('#trick'),
    [b, sum, small] = el.children
  b.textContent = name
  sum.textContent = points
  sum.style.opacity = '' // the last ones may have flown away
  if (times > 1) sum.append(Object.assign(document.createElement('em'), { textContent: `×${times}` }))
  small.textContent = note
  el.className = `on ${(shown = state)}`
  return { b, sum, small }
}
const hide = () => {
  shown = ''
  text = ''
  $('#trick').classList.remove('on')
}

// While the jump lasts, what has been made of it so far waits on the screen, and is not yours yet.
export function live(trick) {
  if (!trick) return shown === 'live' ? hide() : undefined
  const made = tally(trick),
    points = worth(made)
  if (!points) return shown === 'live' ? hide() : undefined
  const times = timesOf(made),
    name = nameOf(made),
    was = text
  text = `${name} ${points}`
  if (shown === 'live' && text === was) return
  const more = shown !== 'live' || !was.startsWith(`${name} `),
    { b, sum } = show('live', name, say(Math.round(points / times)), times)
  if (more && !calmly())
    for (const e of [b, sum])
      e.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' })
}

export function trick(points, made) {
  const landed = made.landing !== 'crash',
    name = nameOf(made)
  if (landed) {
    const first = !score.best,
      best = points > (score.best?.points || 0)
    if (points > (score.top?.points || 0)) score.top = { points, name }
    if (best) kept.best = score.best = { points, name }
    // Knees that are pulled up before a landing are a grab as well, but whoever does only that has not found the rest yet.
    const turned = !!(made.flips || made.halves)
    if (best || (turned && !kept.landed)) {
      kept.landed ||= turned
      keep()
    }
    land(points, made, name, best && !first)
  } else lose(made, name)
  onTrick.tell({ name, parts: partsOf(made), points, times: made.times, landing: made.landing, landed, made })
}
function land(points, made, name, best) {
  const clean = made.landing === 'clean',
    { b, sum } = show(
      made.landing,
      name,
      `+${say(points)}`,
      0,
      [clean ? TRICKS.clean : TRICKS.sketchy, made.backward && TRICKS.backwards, made.times > 1 && `${made.times}×`, best && TRICKS.best]
        .filter(Boolean)
        .join(' · '),
    )
  score.total += points
  $('#told').textContent = fill(TRICKS.told, { name, points })
  if (clean) {
    banked(made.times)
    if (!calmly()) {
      b.animate([{ scale: 0.7 }, { scale: 1.12, offset: 0.45 }, { scale: 1 }], { duration: 420, easing: 'ease-out' })
      sum.animate([{ scale: 0.4 }, { scale: 1.35, offset: 0.4 }, { scale: 1 }], { duration: 480, easing: 'ease-out' })
      splash(sum, 6 + 3 * made.times)
    }
    // A stroke of paint goes under the points.
    sum.insertAdjacentHTML(
      'beforeend',
      '<svg viewBox="0 0 100 10" preserveAspectRatio="none"><path pathLength="1" d="M2 6C22 1 40 9 60 4S90 3 98 6"/></svg>',
    )
    const line = $('#trick svg')
    if (calmly()) line.style.transition = 'none'
    // The class is what draws it, so it has to come after the line does.
    $('#trick').classList.remove('clean')
    line.getBoundingClientRect()
    $('#trick').classList.add('clean')
  }
  later(() => bank(points, sum), 1150)
}
// The sum is only there for a moment after a trick. The menu has it at any time.
let rest = 0
function count(n) {
  $('#score').hidden = !n && !score.total
  clearTimeout(rest)
  rest = setTimeout(() => ($('#score').hidden = true), 3500)
  $('#score').firstChild.textContent = say(n)
}
// The points fly over to the rest of the day's.
function bank(points, sum) {
  const to = $('#score')
  count(calmly() ? score.total : score.total - points)
  const a = sum.getBoundingClientRect(),
    b = to.getBoundingClientRect()
  if (!calmly()) {
    const fly = sum.cloneNode()
    fly.textContent = `+${say(points)}`
    Object.assign(fly.style, {
      position: 'fixed',
      left: `${a.x}px`,
      top: `${a.y}px`,
      font: getComputedStyle(sum).font,
      color: '#ffd257',
      pointerEvents: 'none',
    })
    document.body.append(fly)
    const x = b.x + b.width / 2 - a.x - a.width / 2,
      y = b.y + b.height / 2 - a.y - a.height / 2
    sum.style.opacity = 0
    const f = fly.animate(
      [
        { translate: '0 0' },
        { translate: `${x * 0.35}px ${y * 0.12 - 30}px`, offset: 0.4 },
        { translate: `${x}px ${y}px`, scale: 0.4, opacity: 0.6 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
    )
    f.onfinish = () => {
      fly.remove()
      to.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 260 })
      count(score.total)
    }
  }
  later(hide, 750)
}
function splash(at, n) {
  for (let i = 0; i < n; i++) {
    const dab = at.appendChild(document.createElement('i')),
      way = (i / n) * Math.PI * 2 + Math.random() * 0.5,
      far = 70 + 60 * Math.random()
    dab.animate(
      [
        { translate: '0 0', opacity: 1 },
        { translate: `${Math.cos(way) * far * 1.5}px ${Math.sin(way) * far * 0.6}px`, opacity: 1, offset: 0.6 },
        { translate: `${Math.cos(way) * far * 1.7}px ${Math.sin(way) * far * 0.6 + 26}px`, opacity: 0 },
      ],
      { duration: 620 + 200 * Math.random(), delay: 60, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)', fill: 'both' },
    ).onfinish = () => dab.remove()
  }
}
// Everything that was not landed turns red, shakes, and falls off the screen one letter at a time.
function lose(made, name) {
  const { b, sum } = show(
    'crash',
    name || (made.way < 0 ? TRICKS.nearlyFront : TRICKS.nearlyBack),
    made.lost ? `${say(made.lost)}` : '',
    0,
    made.lost ? TRICKS.lost : TRICKS.crash,
  )
  $('#told').textContent = made.lost ? fill(TRICKS.toldLost, { points: made.lost }) : TRICKS.toldFell
  lostAll()
  if (!calmly()) {
    for (const line of [sum, b]) {
      const letters = [...line.textContent].map((c) =>
        Object.assign(document.createElement('div'), { className: 'fall', textContent: c }),
      )
      line.replaceChildren(...letters)
      // One of them always goes first and the last ones hang on for a moment.
      letters.forEach((o) => {
        const side = (Math.random() - 0.5) * 160,
          turn = (Math.random() - 0.5) * 500
        o.animate([{ translate: '0 0' }, { translate: '-4px 1px' }, { translate: '4px -1px' }, { translate: '0 0' }], {
          duration: 130,
          iterations: 3,
        })
        o.animate(
          [
            { translate: '0 0', rotate: '0deg', opacity: 1 },
            {
              translate: `${side * 0.3}px ${-8 - 14 * Math.random()}px`,
              rotate: `${turn * 0.15}deg`,
              opacity: 1,
              offset: 0.18,
              easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
            },
            { translate: `${side}px 75vh`, rotate: `${turn}deg`, opacity: 0.9 },
          ],
          { duration: 1000 + 250 * Math.random(), delay: (line === sum ? 420 : 620) + 420 * Math.random(), fill: 'forwards' },
        )
      })
    }
  }
  later(hide, calmly() ? 1800 : 2300)
}

export function jump(distance, { height, air, points, landed }) {
  // Whoever has just landed a trick also sees how far they flew.
  if (points && shown && shown !== 'live' && distance >= 8) $('#trick small').textContent += ` · ${Math.round(distance)} m`
  onJump.tell({ distance, height, air, points, landed })
}

// Someone who jumps high enough and has never landed a trick is told how, three times at the most. Answers with nothing, or with what
// gives the words for the keys, the pad or the glass.
export function hint(air) {
  if (kept.landed || kept.hints >= 3 || air < 0.9) return null
  kept.hints++
  keep()
  return (by, names) => (by === 'keys' ? TRICKS.tryKeys : by === 'pad' ? signed(TRICKS.tryPad, names) : TRICKS.tryTouch)
}
// The same for how far a jump goes. It waits until the one about tricks has had its turn, and never comes again once they have done it.
export function reached() {
  if (kept.reached) return
  kept.reached = true
  keep()
}
export function reachHint(air) {
  if (kept.reached || kept.reaches >= 3 || air < 0.9) return null
  kept.reaches++
  keep()
  return (by, names) => (by === 'keys' ? TRICKS.reachKeys : by === 'pad' ? signed(TRICKS.reachPad, names) : TRICKS.reachStick)
}
