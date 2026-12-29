// What stands on the page when you go somewhere else on the mountain: the card for the place that you have chosen on the map, and the
// choice that you have after a cliff. main.js says what each of them does.
import { drawn } from './glyphs.js'
import { pad } from './pads.js'
import { HELICOPTER, MOUNTAIN } from './text.js'
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside.filter(Boolean))
  return o
}
const css = (c) => (c ? `rgb(${c.map((v) => Math.round(v * 255)).join()})` : '#8a7fa8')

// A place on the map. `facts(place)` gives its height in metres and the runs from there, and `go(place)` sets off. With `fly(place)` there is
// a second button for whoever wants to be the pilot.
export function tripCard({ facts, go, fly }) {
  const name = make('b'),
    more = make('span'),
    button = make('button', { type: 'button' }),
    other = fly && make('button', { type: 'button', className: 'other', textContent: HELICOPTER.fly }),
    el = make('div', { className: 'trip', hidden: true }, make('div', {}, name, more), make('div', { className: 'goes' }, button, other))
  el.setAttribute('role', 'status')
  let place = null
  button.onclick = () => place && go(place)
  if (other) other.onclick = () => place && fly(place)
  return {
    ...{ el, button, other },
    show(p) {
      place = p
      el.hidden = !p
      if (!p) return
      const { height, runs = [], note } = facts(p)
      name.textContent = p.name
      button.replaceChildren(...(p.kind === 'heli' ? [drawn('heli'), p.free ? HELICOPTER.drop : MOUNTAIN.fly] : [drawn('ski'), MOUNTAIN.go]))
      more.replaceChildren(
        ...(height ? [make('em', { textContent: `${Math.round(height).toLocaleString('en')} m` })] : []),
        ...runs.map((r) => {
          const o = make('i', { textContent: r.name })
          o.style.setProperty('--run', css(r.colour))
          return o
        }),
        ...(note ? [make('em', { textContent: note })] : []),
      )
    },
  }
}

// Nobody walks away from a cliff, but they may say where they come round. `choices` are [text, what it does, its picture in glyphs.js], and the first of them is
// for whoever only wants to ski on: it has the focus, so the space bar, Enter and the first button of a pad all take it. `more` is what
// the other buttons of a pad do here, see `screen` in pads.js.
export function after(title, choices, more = {}) {
  const all = choices.map(([text, f, icon]) => make('button', { type: 'button', onclick: f }, icon && drawn(icon), text)),
    row = make('div', {}, ...all),
    el = make('div', { id: 'after' }, make('h2', { textContent: title }), row)
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', title)
  document.body.append(el)
  const shut = pad.screen({ stops: () => (row.inert ? [] : all), walk: 'rows', ...more })
  // A key or a thumb that was still busy with the fall must not choose. Only the row of them waits, because the menu makes all of this wait
  // while it lies over it, and that is not over when these are ready.
  row.inert = true
  setTimeout(() => {
    row.inert = false
    api.focus()
  }, 450)
  const api = {
    el,
    focus: () => all[0].focus({ preventScroll: true }),
    // The arrows and the keys that steer go from one button to the next. The answer says whether this was one of them. A click beside the
    // buttons takes the focus away from both, and then the space bar and Enter bring it back.
    key(code) {
      if (/^(Space|Enter)$/.test(code) && !all.includes(document.activeElement)) {
        api.focus()
        return true
      }
      const to = { ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1, ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1 }[code]
      if (to) all[(Math.max(0, all.indexOf(document.activeElement)) + to + all.length) % all.length].focus()
      return !!to
    },
    remove() {
      shut()
      el.inert = true
      el.remove()
    },
  }
  return api
}
