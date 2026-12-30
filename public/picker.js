// The words round the model while you choose where to ski: the numbers under the name of each mountain, a card for the place to start, and
// the bar that fills while the game loads. The model itself is in model.js, and the globe before it in globe.js.
import { AREAS } from './areas.js'
import { drawn } from './glyphs.js'
import * as mode from './mode.js'
import { fill, MOUNTAIN } from './text.js'

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
export const COLOURS = ['blue', 'red', 'black']
const count = (n, one, many) => fill(n === 1 ? one : many, { n })
// What stands under the name of a mountain. `starts` is how many places to start it has.
export function sums({ km, lifts, starts }) {
  const all = km.reduce((a, b) => a + b)
  return [
    fill(lifts ? MOUNTAIN.runs : MOUNTAIN.offPiste, { km: Math.round(all) }),
    lifts ? count(lifts, MOUNTAIN.lift, MOUNTAIN.lifts) : MOUNTAIN.helicopter,
    count(starts, MOUNTAIN.start, MOUNTAIN.starts),
  ]
}
// What stands under the name of a place. From the villages the way goes up first.
export function way({ m, by }) {
  return [m && `${m.toLocaleString('en')} m`, MOUNTAIN.by[by]].filter(Boolean)
}
const runs = (km) =>
  km
    .map((v, i) => [v, COLOURS[i]])
    .filter(([v]) => v >= 0.5)
    .map(([v, colour]) => make('i', { className: `run ${colour}`, textContent: `${v < 10 ? v : Math.round(v)} km` }))

const known = new Map(),
  read = (file) => {
    if (!known.has(file)) known.set(file, fetch(file).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${file} ${r.status}`)))))
    return known.get(file).catch((e) => (known.delete(file), console.warn(e.message), {}))
  }
// The mountains can be chosen without their numbers as well. `facts` has a line for each of them, and `more` all about the starts of one.
export const facts = () => read('facts.json')
export const more = (id) => read(`facts/${id}.json`)
// Everything that is said of a mountain under its name. `part` is how much of it has been explored, from 0 to 1, if somebody has been there.
export function titles(a, f, part) {
  const kinds = ['runs', a.wild ? 'heli' : 'lift', 'pin']
  const head = [make('b', { textContent: a.name }), ...(a.where ? [make('em', { textContent: a.where })] : []), ...(part === undefined ? [] : [make('em', { className: 'explored', textContent: mode.explored(part) })])]
  if (!f) return head
  const bar = make(
    'i',
    { className: 'share' },
    ...COLOURS.map((c, i) => Object.assign(make('i', { className: c }), { style: `flex-grow:${f.km[i]}` })),
  )
  return [...head, make('small', {}, ...sums(f).map((t, i) => make('span', {}, drawn(kinds[i]), t))), bar]
}

// `back` and `go` are what the buttons do, and `id` is the mountain.
export async function picker(el, { id: only, back, go }) {
  const [about, { starts = {} }] = await Promise.all([facts(), more(only)])
  let here = null // what the card shows: { id, start, last }
  const name = make('b'),
    under = make('span'),
    begin = make('button', { type: 'button', className: 'begin', onclick: go }, drawn('ski'), MOUNTAIN.go),
    card = make('div', { className: 'trip', hidden: true }, make('div', { className: 'about' }, name, under), begin),
    away = make('button', { type: 'button', className: 'back', onclick: back, hidden: true }, drawn('back'), MOUNTAIN.back)
  card.setAttribute('role', 'status')
  function show(it) {
    here = it?.start ? it : null
    card.hidden = away.hidden = !here
    if (!here) return
    const { id, start, last } = here,
      f = starts[start.id],
      down = f ? runs(f.km) : [],
      blank = !mode.free() && mode.about(id)
    begin.lastChild.data = blank ? blank.go : MOUNTAIN.go
    // Whoever explores begins at the summit, or goes on where they were, so there is nothing to choose.
    if (blank) {
      name.textContent = blank.title
      under.replaceChildren(make('em', { textContent: blank.note }))
      return
    }
    name.textContent = start.name
    under.replaceChildren(
      ...(last ? [make('em', { className: 'last', textContent: MOUNTAIN.last })] : []),
      ...(f ? way(f).map((t) => make('em', { textContent: t })) : []),
      ...down,
      ...(f && !down.length ? [make('em', { textContent: MOUNTAIN.goUp })] : []),
    )
  }
  return {
    // They come after the places, so the Tab key and a pad reach those first.
    stand: () => el.append(card, away),
    begin,
    away,
    title: (id) => titles(AREAS.find((a) => a.id === id), about[id], mode.total().each[id]),
    // The place to start that has been chosen on the mountain `id`, or nothing.
    show: (id, start, last) => show({ id, start, last }),
    // While the game loads. The answer moves the bar, to a part from 0 to 1.
    leave(id, start, title = (start || AREAS.find((a) => a.id === id).starts[0]).name) {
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
