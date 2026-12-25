// The places where you can ski. One is loaded for each time that the page is, so it is chosen before main.js is. The servers read
// this list too, so it knows nothing about the page and loads nothing.
// `size` is how many heights lie along each side of the ground that is kept ready, and `cell` is how many metres lie between
// two of them. A place with `data` is bigger than that. Its ground is fetched from there in pieces, as you come near them, and
// column 0 and row 0 of them begin at `west` and `north`. Trains go to its `stops` from every station.
export const AREAS = [
  { id: 'home', name: 'Fresh Paint Mountain', size: 2048, cell: 1 },
  {
    ...{ id: 'wengen', name: 'Wengen', size: 2048, cell: 2, data: 'wengen/', west: -6400, north: -6912 },
    stops: ['Lauterbrunnen', 'Wengen', 'Kleine Scheidegg', 'Eigergletscher', 'Grindelwald', 'Mürren', 'Allmendhubel'],
  },
]
const find = (id) => AREAS.find((a) => a.id === id)
// An address that ends in ?area=wengen has chosen already, so that friends can share it.
export const linked = find(new URLSearchParams(globalThis.location?.search).get('area'))
let chosen = linked
export const area = () => chosen || AREAS[0]
export function choose(id) {
  chosen = find(id) || chosen
}
// The place that an address asks to ski in with others. One that names no place is from a page that only knew the first one.
export function roomOf(url) {
  const id = new URL(url, 'http://x').searchParams.get('area')
  return id === null ? AREAS[0] : find(id)
}
