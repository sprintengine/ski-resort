// The board of records: a list of what there is on the left, and who was the best at it on the right, today or ever. Tab opens it over
// the game, which goes on. From the menu the skier waits. Alone it only has your own.
import { categories, low } from './book.js'
import { clockOf } from './course.js'
import { drawn } from './glyphs.js'
import { pad } from './pads.js'
import { edge } from './strokes.js'

const HOLD = 400 // milliseconds. Whoever holds the key for longer than this wants it to go when they let go
export function value(c, v) {
  if (low(c)) return clockOf(v)
  if (c === 'jump') return `${v.toFixed(1)} m`
  if (c === 'trick') return `${Math.round(v).toLocaleString('en')} points`
  return `${(v * 3.6).toFixed(1)} km/h`
}
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
const HEADS = { run: 'Timed runs', trap: 'Speed traps', '': 'On the whole mountain' }

// `records` is records.js, `where()` is [x, z] of the skier, and `closed` is called when it goes.
export function ledger(area, { records, where = () => [0, 0], closed = () => {} }) {
  const all = categories(area)
  let el = null,
    shut = null, // takes it away from the pad
    chosen = all[0].c,
    ever = false,
    halts = false,
    opened = 0,
    sure = 0
  // What is near comes first, but the three for the whole mountain stay at the top.
  const sorted = () => {
    const [x, z] = where(),
      far = (o) => Math.hypot(o.at[0] - x, o.at[1] - z),
      kind = (o) => (o.c.includes(':') ? o.c.split(':')[0] : '')
    return ['', 'run', 'trap'].map((k) => ({ k, list: all.filter((o) => kind(o) === k).sort((a, b) => (k ? far(a) - far(b) : 0)) }))
  }
  let order = []
  const line = (o) => {
    const mine = records.best(o.c),
      b = make('button', { type: 'button', className: o.colour || '' }, make('span', { textContent: o.title }))
    b.append(make('small', { textContent: mine ? value(o.c, mine.v) : '' }))
    b.onclick = () => pick(o.c)
    b.dataset.c = o.c
    return b
  }
  const pick = (c) => {
    chosen = c
    fill()
    el.querySelector('nav [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  }
  const scope = (to) => {
    ever = to
    fill()
  }
  function fill() {
    const board = records.board(),
      rows = (ever ? board.all : board.day)[chosen] || [],
      o = all.find((o) => o.c === chosen),
      together = records.shared()
    for (const b of el.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.c === chosen)
    el.querySelectorAll('.scope button').forEach((b, i) => b.setAttribute('aria-pressed', !!i === ever))
    el.querySelector('h3').textContent = o.title
    const body = el.querySelector('tbody')
    body.replaceChildren(
      ...rows.map(([name, v, at, more, mine], i) =>
        make(
          'tr',
          { className: mine ? 'mine' : '' },
          make('td', { textContent: i + 1 }),
          make('td', { textContent: name }),
          make('td', { textContent: value(chosen, v) }),
          make('td', {
            textContent:
              typeof more === 'string' && more
                ? more
                : new Date(at).toLocaleString('en', ever ? { day: 'numeric', month: 'short', year: 'numeric' } : { hour: '2-digit', minute: '2-digit', hour12: false }),
          }),
        ),
      ),
    )
    el.querySelector('table').hidden = !rows.length
    const none = el.querySelector('.none')
    none.hidden = !!rows.length
    none.textContent = ever ? 'Nobody has done this yet.' : 'Nobody has done this today.'
    el.querySelector('.from').textContent = together
      ? board.shared
        ? 'Everybody on the shared mountain. A day ends at midnight in Switzerland.'
        : 'Asking the shared mountain ..'
      : 'These are your own. Ski together to see how the others did.'
  }
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.code]
    if (e.code === 'Escape' || (e.code === 'Tab' && !halts)) {
      if (!e.repeat) api.close()
    } else if (step) {
      const i = order.findIndex((o) => o.c === chosen)
      pick(order[(i + step + order.length) % order.length].c)
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') scope(e.code === 'ArrowRight')
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const onUp = (e) => e.code === 'Tab' && !halts && performance.now() - opened > HOLD && api.close()
  const api = {
    get on() {
      return !!el
    },
    // Whether the skier has to wait until it is gone.
    get holds() {
      return !!el && halts
    },
    open(wait = false) {
      if (el) return
      halts = wait
      opened = performance.now()
      const groups = sorted()
      order = groups.flatMap((g) => g.list)
      const close = make('button', { type: 'button', className: 'disc', title: 'Close', ariaLabel: halts ? 'Back to skiing' : 'Close', onclick: () => api.close() }, drawn('close')),
        forget = make('button', { type: 'button', className: 'forget', textContent: 'Remove my records' })
      forget.onclick = () => {
        if (performance.now() > sure) {
          sure = performance.now() + 4000
          forget.textContent = 'Press again to remove them'
          return void setTimeout(() => (forget.textContent = 'Remove my records'), 4000)
        }
        sure = 0
        const there = records.forget()
        forget.textContent = there ? 'Removed everywhere' : 'Removed on this computer'
        for (const o of el.querySelectorAll('nav small')) o.textContent = ''
        fill()
      }
      // The same ink as under the menu, see menu.js.
      const wash = make('div', { className: 'wash' })
      wash.style.setProperty('--stroke', edge(5, 0.06))
      el = make(
        'div',
        { id: 'ledger', role: 'dialog', ariaLabel: 'Records', className: halts ? 'halts' : '' },
        wash,
        make(
          'div',
          { className: 'panel' },
          make('header', {}, close, make('h2', { textContent: 'Records' })),
          make(
            'div',
            { className: 'both' },
            make('nav', { className: 'scrolls' }, ...groups.filter((g) => g.list.length).flatMap((g) => [make('h4', { textContent: HEADS[g.k] }), ...g.list.map(line)])),
            make(
              'section',
              { className: 'scrolls' },
              make('h3'),
              make(
                'div',
                { className: 'scope' },
                ...['Today', 'All time'].map((t, i) => make('button', { type: 'button', textContent: t, onclick: () => scope(!!i) })),
              ),
              make(
                'table',
                {},
                make('thead', {}, make('tr', {}, ...['Place', 'Name', 'Record', 'When or how'].map((t) => make('th', { scope: 'col', textContent: t })))),
                make('tbody'),
              ),
              make('p', { className: 'none' }),
              make('footer', {}, make('p', { className: 'from' }), forget),
            ),
          ),
        ),
      )
      document.body.append(el)
      addEventListener('keydown', onKey, true)
      addEventListener('keyup', onUp, true)
      fill()
      records.ask(() => el && fill())
      // Tab does not stop the skier, but whoever takes up a pad while the board is there has to get rid of it as well.
      shut = pad.screen({ stops: api.stops, back: api.back, turn: api.turn })
      if (halts) el.querySelector('nav button').focus({ preventScroll: true })
      el.offsetWidth // so that it fades in
      el.style.opacity = 1
    },
    close() {
      if (!el) return
      const old = el
      el = null
      removeEventListener('keydown', onKey, true)
      removeEventListener('keyup', onUp, true)
      shut?.()
      shut = null
      old.inert = true
      old.style.opacity = 0
      setTimeout(() => old.remove(), 200)
      document.activeElement?.blur()
      if (halts) closed()
    },
    // For a game pad: what can be chosen, one step back, and the buttons over the triggers.
    stops: () => [...el.querySelectorAll('button')],
    back: () => api.close(),
    turn: (by) => scope(by > 0),
  }
  return api
}
