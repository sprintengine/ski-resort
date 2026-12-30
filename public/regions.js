// Which mountains share one name on the globe while you are far away, and what the list of all places puts them under. Everything here follows
// from where a mountain is, so a new one needs nothing but its `globe` in areas.js.
import { GLOBE } from './text.js'

// Each `box` is west, east, south and north, in degrees. The mountains in it belong together, but one that is alone in there keeps its own name.
// A region that has names to show from near by has its `lands`, each with where the name stands. They come in the order in which the Tab key
// goes round the earth, and Enter goes to the first of them. Another region is one more line. tools/globe.py has the maps.
const R = GLOBE.regions,
  C = GLOBE.countries
export const REGIONS = [
  { name: R.alps, box: [5, 16.5, 43.5, 48.3], lands: [[C.ch, 8.5, 46], [C.at, 13.6, 47.25], [C.fr, 5.1, 46.35], [C.it, 9.4, 45.2], [C.de, 10.6, 48.25]] },
  { name: R.andes, box: [-73.5, -68, -43, -31], lands: [[C.cl, -72.6, -34.4], [C.ar, -68.6, -36.6]] },
  { name: R.rockies, box: [-114, -104, 36, 45.6] },
  { name: R.sierra, box: [-122.5, -117, 35.5, 41] },
  { name: R.scandinavia, box: [4, 15, 58, 65] },
  { name: R.lapland, box: [15, 32, 65, 71] },
  { name: R.carpathians, box: [18, 27, 45, 50] },
  { name: R.balkans, box: [17, 26, 40, 44.5] },
  { name: R.caucasus, box: [39, 48, 41, 44.5] },
  { name: R.japan, box: [132, 146, 31, 46] },
  { name: R.korea, box: [125.5, 131.5, 34, 47] },
  { name: R.snowy, box: [144, 150.5, -39, -34.5] },
  { name: R.southern, box: [166, 173.5, -47, -42] },
]
const CONTINENTS = [
  ['atlantic', -30, -15, 36, 56],
  ['northAmerica', -170, -30, 12, 85],
  ['southAmerica', -95, -30, -60, 12],
  ['europe', -30, 45, 36, 82],
  ['africa', -30, 52, -36, 36],
  ['asia', 45, 180, 0, 82],
  ['oceania', 110, 180, -50, 0],
]
const rad = Math.PI / 180,
  within = ([lon, lat], [west, east, south, north]) => lon >= west && lon < east && lat >= south && lat < north
// The last part of what stands under its name.
export const land = (a) => a.where?.split(', ').at(-1)

// The regions with more than one of the `areas`, each with `all` of them, where its middle is, and how `wide` and how `high` they
// spread, as a part of the radius of the earth.
export function regions(areas) {
  return REGIONS.map((r) => ({ ...r, all: areas.filter((a) => within(a.globe, r.box)) }))
    .filter((r) => r.all.length > 1)
    .map((r) => {
      const [lons, lats] = [0, 1].map((k) => r.all.map((a) => a.globe[k])),
        [west, east, south, north] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)],
        lat = (south + north) / 2
      return { ...r, globe: [(west + east) / 2, lat], wide: (east - west) * rad * Math.cos(lat * rad), high: (north - south) * rad }
    })
}
// What stands under the name of a region.
export function many({ name, all }) {
  const lands = [...new Set(all.map(land))].filter((l) => l && l !== name).map((l) => GLOBE.the[l] || l),
    n = all.length
  if (!lands.length) return GLOBE.only.replace('{n}', n)
  const last = lands.pop()
  return (lands.length ? GLOBE.places : GLOBE.oneLand).replace('{n}', n).replace('{countries}', lands.join(', ')).replace('{last}', last)
}
// The mountains under the name of each continent, those of one country together.
export const continents = (areas) =>
  CONTINENTS.map(([name, ...box]) => ({
    name: GLOBE.continents[name],
    all: areas.filter((a) => CONTINENTS.find(([, ...b]) => within(a.globe, b))[0] === name).sort((a, b) => (land(a) || '').localeCompare(land(b) || '') || a.name.localeCompare(b.name)),
  })).filter((c) => c.all.length)
