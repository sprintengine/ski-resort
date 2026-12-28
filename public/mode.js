// Whether somebody explores or can go anywhere, and what has been kept of their map of each mountain. The title asks it, see
// start.js, and everything about the map itself is in explore.js.
import { load, save } from './progress.js'
import { settings } from './settings.js'
import { EXPLORE, fill } from './text.js'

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
    ? { part, title: fill(EXPLORE.explored, { percent: part }), note: fill(EXPLORE.goOnFrom, { place: map.last.name.replace(/^The /, 'the ') }), go: EXPLORE.goOn }
    : { part: 0, title: EXPLORE.blank, note: EXPLORE.blankNote, go: EXPLORE.start }
}
