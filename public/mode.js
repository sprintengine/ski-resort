// Whether somebody explores or can go anywhere, what has been kept of their map of each mountain, and the two buttons to choose with, on the
// title and beside the model. Everything about the map itself is in explore.js.
import { load, save } from './progress.js'
import { settings } from './settings.js'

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
// Everybody can go anywhere, unless they have chosen to explore, see options.js. Their map keeps itself all the same.
export const free = () => settings.get('game.free')
// What to say of a map before the game: how far it has come, or that it is still blank.
export function about(id) {
  const map = kept(id),
    part = Number.isFinite(map?.all) ? map.all : 0
  return typeof map?.last?.name === 'string'
    ? { part, title: `${part} % explored`, note: `You go on from ${map.last.name.replace(/^The /, 'the ')}`, go: 'Go on exploring' }
    : { part: 0, title: 'A blank map', note: 'Start at the very top, and paint it in as you go', go: 'Start exploring' }
}
// The two buttons. `change` hears of a choice, also of one that is made in the settings.
export function choice(change) {
  const el = Object.assign(document.createElement('div'), { className: 'modes' }),
    buttons = [
      ['Ski freely', true],
      ['Explore', false],
    ].map(([textContent, on]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent })
      b.onclick = () => settings.set('game.free', on)
      el.append(b)
      return [b, on]
    })
  el.setAttribute('role', 'group')
  el.setAttribute('aria-label', 'How to ski')
  const show = () => buttons.forEach(([b, on]) => b.setAttribute('aria-pressed', on === free()))
  show()
  return { el, stop: settings.on('game.free', () => (show(), change?.()), false) }
}
