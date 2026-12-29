// The controls, before anybody skis for the first time: a few pages with one move on each card, while the skier waits. Whoever knows them
// already skips it. The lessons in lessons.js come afterwards, one at a time, and show the same moves again while they are made. main.js
// keeps the world still while this is `on`.
import { glyph } from './glyphs.js'
import { input } from './input.js'
import { label, safe, stamp } from './keys.js'
import { lessonFor, LESSONS } from './lessons.js'
import { pad } from './pads.js'
import { settings } from './settings.js'
import { sign } from './buttons.js'
import { stroke } from './strokes.js'
import { card } from './teacher.js'
import { ACTIONS, BUTTONS, fill, PRIMER, SNOWBALLS } from './text.js'

// The moves on each page are lessons, by name. The last page has what the keys do beside skiing.
export const PAGES = [
  { title: PRIMER.pages[0], moves: ['push', 'carve', 'stop'] },
  { title: PRIMER.pages[1], moves: ['sprint', 'skid', 'jump'] },
  { title: PRIMER.pages[2], moves: ['flick', 'sharp', 'tight'] },
  { title: PRIMER.pages[3] },
]
// The lessons on a page for a kind of rider and for what they play with. Not everybody has every move.
export const movesOn = ({ moves = [] }, kind, by) =>
  moves.map((id) => lessonFor(LESSONS.findIndex((l) => l.id === id), kind, by)).filter(Boolean)

// The pages that have something on them for that rider.
export const pagesFor = (kind, by) => PAGES.filter((p) => !p.moves || movesOn(p, kind, by).length)

// What is on the last page, as [picture, what to press as a piece of a page, what it does]. A thumb has no keys to be told, only where to find a thing.
export function around(by, mouse = settings.get('camera.mouse')) {
  const name = (what) => (by === 'pad' ? input.sign(what, by, 'snow') : safe(input.name(what, by, 'snow')))
  if (by === 'touch')
    return [
      ['view', PRIMER.drag, PRIMER.look],
      ['lift', ACTIONS.liftButton, PRIMER.lift],
      ['ball', SNOWBALLS.button, PRIMER.ballTouch],
      ['menu', BUTTONS.menu, PRIMER.menuTouch],
    ]
  return [
    ['view', by === 'pad' ? sign('rs', input.names) : mouse ? PRIMER.mouse : PRIMER.arrows, PRIMER.look],
    ['lift', name('use'), PRIMER.lift],
    ['map', name('map'), PRIMER.map],
    ['ball', name('ball'), PRIMER.ball],
    ['camera', name('photo'), PRIMER.photo],
    ['menu', name('menu'), PRIMER.menu],
  ]
}

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
// Puts it on the screen. `kind` is what they ride, and `end(skipped)` is called once, when they have had enough of it.
export function primer({ kind = 'ski', end }) {
  const { document } = globalThis,
    still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    behind = [...document.body.children].filter((o) => !o.inert && !/^(SCRIPT|CANVAS)$/.test(o.tagName)),
    wash = make('div', { className: 'wash' }),
    title = make('h2', { id: 'primer-title' }),
    dots = make('p', { className: 'dots' }),
    page = make('div', { className: 'page scrolls' }),
    button = (textContent, className, onclick) => make('button', { type: 'button', textContent, className, onclick }),
    skip = button(PRIMER.skip, 'skip', () => close(true)),
    back = button(PRIMER.back, 'back', () => turn(-1)),
    next = button('', 'next', () => turn(1)),
    inner = make('div', { className: 'inner' }, wash, make('header', {}, title, dots), page, make('footer', {}, skip, back, next)),
    el = make('div', { id: 'primer' }, inner)
  let at = 0,
    loops = [], // what moves on the page
    drawn = '',
    on = true
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-labelledby', title.id)
  wash.style.clipPath = stroke(6, 0.012, 0.012)
  const rest = () => {
    for (const a of loops) a.cancel()
    loops = []
  }
  // Again whenever they pick up something else, or a key has moved.
  function draw() {
    const by = input.how,
      pages = pagesFor(kind, by)
    at = Math.min(at, pages.length - 1) // a thumb has fewer moves than the keys
    const now = `${at} ${by} ${by === 'pad' ? JSON.stringify(input.names) : stamp()}`
    if (now === drawn) return
    drawn = now
    rest()
    const { title: text, moves } = pages[at],
      last = at === pages.length - 1
    title.textContent = text
    dots.replaceChildren(...pages.map((_, i) => make('i', { className: i === at ? 'here' : '' })))
    dots.setAttribute('aria-label', fill(PRIMER.page, { n: at + 1, of: pages.length }))
    page.className = `page scrolls ${moves ? 'moves' : 'around'}`
    if (moves)
      page.replaceChildren(
        ...movesOn(pages[at], kind, by).map((l) => {
          const c = card(l, by, input.names, still, kind)
          loops.push(...c.loops)
          return c.o
        }),
      )
    else
      page.replaceChildren(
        ...around(by).map(([icon, press, what]) => {
          const o = make('div', { className: 'thing' })
          o.innerHTML = `${glyph(icon)}<b>${press}</b><span>${safe(what)}</span>`
          return o
        }),
      )
    page.scrollTop = 0
    back.hidden = !at
    skip.disabled = last // there is nothing left to skip
    next.textContent = last ? PRIMER.start : PRIMER.next
  }
  function turn(by) {
    if (!on) return
    if (at + by === pagesFor(kind, input.how).length) return close(false)
    at = Math.max(0, at + by)
    draw()
    next.focus({ preventScroll: true })
  }
  function close(skipped) {
    if (!on) return
    on = false
    removeEventListener('keydown', onKey, true)
    clearInterval(watch)
    shut()
    for (const o of behind) o.inert = false
    el.inert = true
    el.style.opacity = 0
    document.activeElement?.blur()
    setTimeout(() => {
      rest()
      el.remove()
    }, 300)
    end(skipped)
  }
  function onKey(e) {
    if (el.inert || e.metaKey || e.ctrlKey || e.altKey) return
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.code]
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) close(true)
    } else if (side) {
      e.preventDefault()
      // The last page is only left on purpose, and not by somebody who leafs through them.
      if (!e.repeat && pagesFor(kind, input.how)[at + side]) turn(side)
    }
  }
  for (const o of behind) o.inert = true
  addEventListener('keydown', onKey, true)
  const shut = pad.screen({
      stops: () => [skip, back, next].filter((b) => !b.hidden && !b.disabled),
      walk: 'rows',
      back: () => (at ? turn(-1) : close(true)),
      close: () => close(true),
      turn: (by) => pagesFor(kind, input.how)[at + by] && turn(by),
    }),
    watch = setInterval(draw, 200)
  draw()
  document.body.append(el)
  // The second tap of a double tap on the mountain lands where the buttons are now.
  el.inert = true
  setTimeout(() => {
    if (!on) return
    el.inert = false
    next.focus({ preventScroll: true })
  }, 400)
  el.offsetWidth // so that it fades in
  el.style.opacity = 1
  return {
    get on() {
      return on
    },
  }
}
