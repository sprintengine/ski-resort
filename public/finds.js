// The discoveries: on every mountain somebody comes across small things that stand for something that happened there, or that people tell of
// it. Each mountain has a file of its own for them, public/finds/<id>.json, which local.js brings. An entry has a place, a `kind` that
// keepsakes.js draws, and its words: `fact` is said at once, and `story` can be read in the menu. `sort` is one of SORTS, `when` is the
// year, and `source` is where the story comes from. Whoever looks into those files knows all of it before they have found it.
//
// A discovery is a hidden spot like the others, see hidden.js, so that explore.js finds and keeps it, and a landmark, so that it is drawn.
import { HIDDEN } from './hidden.js'
import { LANDMARKS } from './landmarks.js'

export const SORTS = ['History', 'Legend', 'Mystery', 'Wartime', 'Film and books', 'Sport', 'Nature', 'Village']
const MARK = 'find-' // how their ids begin
export const isFind = (id) => id.startsWith(MARK)

// Puts those of a mountain where the game looks for them. It may be called again.
export function enter(id, finds = []) {
  if (!finds.length) return
  const { spots, without } = HIDDEN[id] || { spots: [], without: [] },
    others = (list) => list.filter((o) => !isFind(o.id)),
    mine = finds.map((f) => ({ ...f, id: MARK + f.id }))
  HIDDEN[id] = {
    without,
    spots: [...others(spots), ...mine.map((f) => ({ ...f, find: true }))],
  }
  LANDMARKS[id] = [
    ...others(LANDMARKS[id] || []),
    ...mine.map(({ id, kind, x, z, yaw, tone, as }) => ({
      id,
      kind,
      x,
      z,
      yaw,
      tone,
      as,
    })),
  ]
}
// How many of them a map has that was kept, for whoever has not loaded the mountain.
export const foundOn = (map) => (Array.isArray(map?.spots) ? new Set(map.spots.filter((s) => typeof s === 'string' && isFind(s))).size : 0)
// How many there are on each mountain, for the page in the menu, which has not loaded the others. test/finds.test.js counts them again.
// prettier-ignore
export const COUNTS = {
  afriski: 4, alpedhuez: 6, alta: 4, are: 4, aspen: 4, bansko: 3, bigsky: 3, borovets: 3, breckenridge: 4, bukovel: 4, buller: 3, cardrona: 3, castor: 3, catedral: 2,
  caviahue: 3, chamonix: 5, chapelco: 2, chillan: 2, coronet: 3, corralco: 3, cortina: 4, davos: 6, dombay: 3, donard: 7, elbrus: 6, everest: 6, fallscreek: 3, furano: 3,
  gardena: 3, geilo: 3, grandvalira: 6, gudauri: 3, gulmarg: 4, hafjell: 3, hakuba: 4, hemsedal: 4, home: 3, hotham: 3, hutt: 3, ischgl: 5, jackson: 3, jahorina: 3,
  jasna: 3, k2: 6, killington: 3, kitz: 4, kopaonik: 3, kranjska: 5, lenas: 2, levi: 3, louise: 3, mammoth: 3, mayrhofen: 3, narvik: 4, nevado: 3, niseko: 3, nozawa: 3,
  okaimeden: 3, parkcity: 4, perisher: 3, poiana: 3, portillo: 3, pucon: 2, remarkables: 3, rosakhutor: 4, ruapehu: 4, ruka: 3, rusutsu: 2, sheregesh: 4, shiga: 2,
  shymbulak: 3, sierranevada: 3, spindl: 3, stanton: 4, stmoritz: 8, tahoe: 3, telluride: 4, thredbo: 4, trysil: 3, vail: 4, valdisere: 5, valleys: 4, verbier: 4,
  wengen: 13, whistler: 4, yabuli: 3, yongpyong: 3, zakopane: 4, zermatt: 4,
}
