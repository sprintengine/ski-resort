// What somebody says to you: a piece of cream paper with their name on a dab of paint, and what you can answer. It takes the controls
// while it is there, and errands.js knows what is said.
// `list` puts lines with a star between the two, such as the goals of a run, as [{ text, done }].
//   const answer = await talk({ name: 'Lotti', text: 'Soup is at twelve.', choices: [['yes', 'I will take it'], ['', 'Not today']] })
// The answer is the first part of what was chosen. Whoever closes the card has chosen the last one.
import { input } from './input.js'
import { pad } from './pads.js'
import { stroke } from './strokes.js'

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
const SETTLES = 300 // milliseconds in which the key that has opened it does not answer yet
let now = null // the card that is there
export const talk = Object.assign(
  ({ name, text, choices, icon = '', list = [] }) =>
    new Promise((done) => {
      now?.close()
      const from = document.activeElement,
        key = (i) => (i === 0 ? 'E' : i === choices.length - 1 ? 'S' : `${i + 1}`),
        all = choices.map(([id, words], i) =>
          make('button', { type: 'button', onclick: () => end(id) }, make('kbd', { textContent: key(i) }), make('span', { textContent: words })),
        ),
        paper = make('div', { className: 'paper' }),
        dab = make('div', { className: 'dab' }),
        said = make('p', { id: 'said', textContent: text }),
        who = make('h2', { id: 'who', textContent: name }),
        goals = list.map(({ text, done }) => make('li', { textContent: text, className: done ? 'done' : '' })),
        row = make('div', { className: 'answers' }, ...all),
        el = make('div', { id: 'talk' }, make('div', { className: 'card' }, paper, make('div', { className: 'who' }, dab, who), said, ...(goals.length ? [make('ul', { className: 'goals' }, ...goals)] : []), row))
      // Everybody has edges of their own.
      const seed = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 40
      paper.style.clipPath = stroke(seed, 0.014, 0.03)
      dab.style.clipPath = stroke(seed + 3, 0.05, 0.09)
      if (icon) el.firstChild.insertAdjacentHTML('beforeend', `<div class="gift">${icon}</div>`)
      el.setAttribute('role', 'dialog')
      el.setAttribute('aria-modal', 'true')
      el.setAttribute('aria-labelledby', 'who')
      el.setAttribute('aria-describedby', 'said')
      document.body.append(el)
      const focus = (o) => o.focus({ preventScroll: true, focusVisible: input.how !== 'touch' })
      const shut = pad.screen({ stops: () => (row.inert ? [] : all), walk: 'rows', back: () => row.inert || end(choices.at(-1)[0]) })
      row.inert = true // and not all of it, because that is how the menu makes it wait
      const wakes = setTimeout(() => {
        row.inert = false
        focus(all[0])
      }, SETTLES)
      function end(id) {
        if (now !== api) return
        now = null
        clearTimeout(wakes)
        shut()
        removeEventListener('keydown', onKey, true)
        el.inert = true
        el.classList.add('gone')
        setTimeout(() => el.remove(), 220)
        if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true })
        else document.activeElement?.blur()
        done(id)
      }
      function onKey(e) {
        if (el.inert) return // the menu lies over it
        if (e.metaKey || e.ctrlKey || e.altKey) return
        const { code } = e,
          at = Math.max(0, all.indexOf(document.activeElement)),
          to = { ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1, ArrowRight: 1, ArrowDown: 1, KeyD: 1 }[code]
        if (code === 'Tab') return
        e.preventDefault()
        e.stopPropagation()
        if (e.repeat || row.inert) return
        if (to) focus(all[(at + to + all.length) % all.length])
        else if (/^(KeyE|Enter|Space|NumpadEnter)$/.test(code)) end(choices[at][0])
        else if (code === 'Escape' || code === 'KeyS') end(choices.at(-1)[0])
        else if (/^(Digit|Numpad)[1-9]$/.test(code) && choices[code.at(-1) - 1]) end(choices[code.at(-1) - 1][0])
      }
      addEventListener('keydown', onKey, true)
      const api = { close: () => end(choices.at(-1)[0]) }
      now = api
    }),
  { close: () => now?.close() },
)
// Whether a card is there. `assign` would only take over what the answer is before anybody has said anything.
Object.defineProperty(talk, 'on', { get: () => !!now })
