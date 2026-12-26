// The words round the model while you choose where to ski: the numbers under the name of each mountain, a card for the place to start, a
// line that says what to do, and the bar that fills while the game loads. The model itself is in model.js.
import { AREAS } from './areas.js'
import * as mode from './mode.js'

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
export const COLOURS = ['blue', 'red', 'black']
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
// What stands under the name of a mountain.
export function sums({ km, lifts, starts }) {
  const all = km.reduce((a, b) => a + b)
  return [
    `${Math.round(all)} km of runs`,
    count(lifts, 'lift'),
    count(Object.keys(starts).length, 'place to start', 'places to start'),
  ]
}
// What stands under the name of a place. From the villages the way goes up first.
export function way({ m, by }) {
  return [m && `${m.toLocaleString('en')} m`, by && by[0].toUpperCase() + by.slice(1)].filter(Boolean)
}
const runs = (km) =>
  km
    .map((v, i) => [v, COLOURS[i]])
    .filter(([v]) => v >= 0.5)
    .map(([v, colour]) => make('i', { className: `run ${colour}`, textContent: `${v < 10 ? v : Math.round(v)} km` }))

let known = null
const facts = () =>
  (known ||= fetch('facts.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`facts.json ${r.status}`)))))

// `back` and `go` are what the buttons do, and `changed` hears that somebody would rather explore, or not.
export async function picker(el, { back, go, changed }) {
  // The mountains can be chosen without their numbers as well.
  const about = await facts().catch((e) => ((known = null), console.warn(e.message), {}))
  let here = null // what the card shows: { id, start, last }
  const name = make('b'),
    more = make('span'),
    begin = make('button', { type: 'button', className: 'begin', textContent: 'Ski from here', onclick: go }),
    choice = mode.choice(
      () => here?.id,
      () => {
        show(here)
        changed?.()
      },
    ),
    card = make('div', { className: 'trip', hidden: true }, choice.el, make('div', { className: 'about' }, name, more), begin),
    away = make('button', { type: 'button', className: 'back', textContent: 'All mountains', onclick: back, hidden: true }),
    hint = make('p', { className: 'hint' })
  card.setAttribute('role', 'status')
  function show(it) {
    here = it?.start ? it : null
    card.hidden = away.hidden = !here
    if (!here) return
    const { id, start, last } = here,
      f = about[id]?.starts[start.id],
      down = f ? runs(f.km) : [],
      blank = mode.explores(id) && mode.about(id)
    choice.show()
    begin.textContent = blank ? blank.go : 'Ski from here'
    card.classList.toggle('explore', !!blank)
    // Whoever explores begins at the bottom, or goes on where they were, so there is nothing to choose.
    if (blank) {
      name.textContent = blank.title
      more.replaceChildren(make('em', { textContent: blank.note }))
      return
    }
    name.textContent = start.name
    more.replaceChildren(
      ...(last ? [make('em', { className: 'last', textContent: 'Last time' })] : []),
      ...(f ? way(f).map((t) => make('em', { textContent: t })) : []),
      ...down,
      ...(f && !down.length ? [make('em', { textContent: 'The way up begins here' })] : []),
    )
  }
  return {
    // They come after the mountains and the places, so the Tab key and a pad reach those first.
    stand: () => el.append(hint, card, away),
    begin,
    away,
    // Everything on the button of a mountain.
    title(id) {
      const a = AREAS.find((a) => a.id === id),
        f = about[id]
      if (!f) return [make('b', { textContent: a.name })]
      const bar = make(
        'i',
        { className: 'share' },
        ...COLOURS.map((c, i) => Object.assign(make('i', { className: c }), { style: `flex-grow:${f.km[i]}` })),
      )
      return [make('b', { textContent: a.name }), make('small', {}, ...sums(f).map((t) => make('span', { textContent: t }))), bar]
    },
    hint: (text) => {
      hint.textContent = text || ''
      hint.classList.toggle('on', !!text)
    },
    // The place to start that has been chosen on the mountain `id`, or nothing.
    show: (id, start, last) => show({ id, start, last }),
    // While the game loads. The answer moves the bar, to a part from 0 to 1.
    leave(id, start, title = (start || AREAS.find((a) => a.id === id).starts[0]).name) {
      hint.remove()
      card.remove()
      away.remove()
      const { name } = AREAS.find((a) => a.id === id),
        full = make('i'),
        o = make(
          'div',
          { className: 'going' },
          make('b', { textContent: title }),
          ...(title === name ? [] : [make('span', { textContent: name })]),
          make('div', { className: 'bar' }, full),
        )
      o.setAttribute('role', 'status')
      el.append(o)
      return (f) => (full.style.scale = `${f} 1`)
    },
  }
}

// Which place was the last one. A browser may keep nothing at all.
export const lastTime = () => {
  try {
    const [id, from] = (localStorage.getItem('place') || '').split('/')
    return AREAS.some((a) => a.id === id && a.starts.some((s) => s.id === from)) ? { id, from } : null
  } catch {
    return null
  }
}
export const remember = (id, from) => {
  try {
    localStorage.setItem('place', `${id}/${from}`)
  } catch {}
}
