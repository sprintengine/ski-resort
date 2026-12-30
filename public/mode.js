// Whether somebody explores or can go anywhere, and what has been kept of their map of each mountain. The title asks it, see
// start.js, and everything about the map itself is in explore.js.
import { AREAS } from './areas.js'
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
// How much of a map has been explored, from 0 to 1. One that was kept before there was a `part` only knows its hundredths, and on some mountains
// it began with a few that nobody had earned, for lifts or hidden spots that are not there. The next visit counts it afresh.
const GIVEN = { donard: 0.12, everest: 0.12, k2: 0.12, okaimeden: 0.15, afriski: 0.33, zermatt: 0.85 }
const partOf = (id, map) => {
  const given = GIVEN[id] || 0,
    v = Number.isFinite(map?.part) ? map.part : Number.isFinite(map?.all) ? (map.all / 100 - given) / (1 - given) : 0
  return Math.max(0, Math.min(1, v))
}
// How far somebody has come with the whole game: `all` from 0 to 1, where every mountain counts the same, how many they have `been` to, how many are
// `done`, how many there are, and `each` of those that they have been to, by its id.
export function total() {
  const maps = all().maps || {},
    list = AREAS.filter((a) => !a.hidden),
    each = {}
  for (const { id } of list) if (maps[id] && typeof maps[id] === 'object') each[id] = partOf(id, maps[id])
  const parts = Object.values(each)
  return { all: parts.reduce((a, b) => a + b, 0) / list.length, been: parts.length, done: parts.filter((v) => v === 1).length, of: list.length, each }
}
// A part of the whole game in words. One mountain is only a hundredth of it, so there is something after the point, and nobody who has begun is at nothing.
export function percent(part) {
  if (part >= 1) return '100'
  const v = part * 100,
    fine = v < 1 ? 100 : 10
  return v > 0 ? `${Math.max(0.01, Math.floor(v * fine + 1e-6) / fine)}` : '0'
}
// The same of one mountain, which has no point.
export const explored = (part) => fill(EXPLORE.explored, { percent: part === 1 ? 100 : Math.floor(part * 100 + 1e-6) })
// Everybody can go anywhere, unless they have chosen to explore, see options.js. Their map keeps itself all the same.
export const free = () => settings.get('game.free')
// What to say of a map before the game: how far it has come, or that it is still blank.
export function about(id) {
  const map = kept(id),
    part = Math.floor(partOf(id, map) * 100 + 1e-6)
  return typeof map?.last?.name === 'string'
    ? { part, title: fill(EXPLORE.explored, { percent: part }), note: fill(EXPLORE.goOnFrom, { place: map.last.name.replace(/^The /, 'the ') }), go: EXPLORE.goOn }
    : { part: 0, title: EXPLORE.blank, note: EXPLORE.blankNote, go: EXPLORE.start }
}
