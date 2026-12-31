// The page at the start of the race from the top to the bottom, see stampede.js, where you choose how good the others are. It is a stroke of
// ink down the left side, as the menu is, with the mountain beside it, and the skier waits for it.
//   const how = await enter({ name, about, levels: [{ id, words: 'Easy', note, best }], wait: true })
// The answer is { id, waits }, or null for whoever does not want to race.
import { drawn } from './glyphs.js'
import { input } from './input.js'
import { pad } from './pads.js'
import { edge, stroke } from './strokes.js'
import { STAMPEDE } from './text.js'

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
const SETTLES = 300 // milliseconds in which the key that has opened it does not answer yet
const button = (onclick, ...inside) => make('button', { type: 'button', onclick }, ...inside)
function page(...inside) {
  const wash = make('div', { className: 'wash' }),
    el = make('div', { id: 'heat' }, wash, make('div', { className: 'panel scrolls' }, ...inside))
  wash.style.setProperty('--stroke', edge(5, 0.1))
  el.style.setProperty('--dab', stroke(3, 0.022, 0.09))
  document.body.append(el)
  return el
}
function leaves(el) {
  el.inert = true
  el.classList.add('gone')
  setTimeout(() => el.remove(), 260)
}

let asks = null // the page at the start, while it is there
export const asking = () => !!asks
// `chosen` is the level that they had the last time, and `wait` whether there could be others to wait for. With `join` somebody has opened a race,
// and there is nothing left to choose.
export const enter = ({ name, about, levels, chosen, wait = false, join = '' }) =>
  new Promise((done) => {
    asks?.close()
    const from = document.activeElement
    let waits = false
    const all = levels.map(({ id, words, note, best }) =>
        Object.assign(
          button(
            () => end({ id, waits }),
            make('span', { className: `level ${id}` }, join || words),
            ...(best ? [make('em', { textContent: best })] : []),
            make('small', { textContent: note }),
          ),
          { onpointerenter: (e) => e.pointerType === 'mouse' && focus(e.currentTarget) },
        ),
      ),
      many = make('button', { type: 'button', className: 'switch', role: 'switch' }, make('i')),
      other = make('label', { className: 'others' }, make('span', {}, STAMPEDE.wait), many),
      no = button(() => end(null), drawn('back'), STAMPEDE.notNow)
    no.className = 'no'
    many.setAttribute('aria-checked', false)
    many.onclick = () => many.setAttribute('aria-checked', (waits = !waits))
    const list = make('div', { className: 'big' }, ...all),
      stops = [...all, ...(wait ? [many] : []), no],
      el = page(
        make('h2', { id: 'heat-name', textContent: name }),
        make('p', { textContent: about }),
        make('h3', { textContent: join ? STAMPEDE.level : STAMPEDE.choose }),
        list,
        ...(wait ? [other] : []),
        no,
      )
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-modal', 'true')
    el.setAttribute('aria-labelledby', 'heat-name')
    const focus = (o) => {
        o.focus({ preventScroll: true, focusVisible: o === many || o === no })
        o.scrollIntoView({ block: 'nearest' })
      },
      first = all[Math.max(0, levels.findIndex((l) => l.id === chosen))],
      began = performance.now(),
      settled = () => performance.now() - began > SETTLES,
      shut = pad.screen({ stops: () => (settled() ? stops : []), back: () => settled() && end(null) })
    focus(first)
    function end(answer) {
      if (asks !== api) return
      asks = null
      shut()
      removeEventListener('keydown', onKey, true)
      leaves(el)
      if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true })
      else document.activeElement?.blur()
      done(answer)
    }
    function onKey(e) {
      if (el.inert || e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return // or the menu lies over it
      e.preventDefault()
      e.stopPropagation()
      const { code } = e,
        to = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code],
        at = stops.indexOf(document.activeElement),
        digit = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1]
      if (to) focus(at < 0 ? first : stops[(at + to + stops.length) % stops.length])
      else if (e.repeat || !settled()) return
      else if (/^(KeyE|Enter|Space|NumpadEnter)$/.test(code)) (stops[at] || first).click()
      else if (code === 'Escape') end(null)
      else if (digit) all[digit - 1]?.click()
    }
    addEventListener('keydown', onKey, true)
    const api = { close: () => end(null) }
    asks = api
  })
