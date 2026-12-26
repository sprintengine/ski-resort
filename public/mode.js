// Free skiing or explorer mode: which of the two somebody chose on each mountain, what has been kept of their map there, and the two
// buttons to choose with, on the title and beside the model. Everything about the map itself is in explore.js.
import { load, save } from './progress.js'

const PART = 'explore'
const all = () => load(PART)
// The map of the mountain `id` as explore.js has kept it, or nothing.
export const kept = (id) => {
  const map = all().maps?.[id]
  return map && typeof map === 'object' ? map : null
}
export const keep = (id, map) => {
  const o = all()
  return save(PART, { ...o, maps: { ...o.maps, [id]: map } })
}
export const explores = (id) => all().modes?.[id] === 'explore'
export function choose(id, explore) {
  const o = all()
  save(PART, { ...o, modes: { ...o.modes, [id]: explore ? 'explore' : 'free' } })
}
// What to say of a map before the game: how far it has come, or that it is still blank.
export function about(id) {
  const map = kept(id),
    part = Number.isFinite(map?.all) ? map.all : 0
  return typeof map?.last?.name === 'string'
    ? { part, title: `${part} % explored`, note: `You go on from ${map.last.name.replace(/^The /, 'the ')}`, go: 'Go on exploring' }
    : { part: 0, title: 'A blank map', note: 'Start at the bottom, and paint it in as you go', go: 'Start exploring' }
}
// The two buttons. `id()` gives the mountain that they are about, and `change(explore)` hears of a choice.
export function choice(id, change) {
  const el = Object.assign(document.createElement('div'), { className: 'modes' }),
    buttons = [
      ['Ski freely', false],
      ['Explore', true],
    ].map(([text, explore]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text })
      b.onclick = () => {
        choose(id(), explore)
        show()
        change?.(explore)
      }
      el.append(b)
      return [b, explore]
    }),
    show = () => {
      const now = id() && explores(id())
      for (const [b, explore] of buttons) b.setAttribute('aria-pressed', now === explore)
    }
  el.setAttribute('role', 'group')
  el.setAttribute('aria-label', 'How to ski')
  show()
  return { el, show }
}
