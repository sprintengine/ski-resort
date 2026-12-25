// The places where you can ski. The servers read this list too, so it knows nothing about the page and loads nothing.
// `size` is how many heights lie along each side of the ground that is kept ready, and `cell` is how many metres lie between
// two of them. A place with `data` is bigger than that. Its ground is fetched from there in pieces, as you come near them, and
// it begins at `west` and `north`.
export const AREAS = [
  { id: 'home', name: 'Fresh Paint Mountain', size: 2048, cell: 1 },
  { id: 'wengen', name: 'Wengen', size: 2048, cell: 2, data: 'wengen/', west: -6400, north: -6912 },
]
export const find = (id) => AREAS.find((a) => a.id === id)
let chosen
// The place that this page shows. An address can name it, so that friends can share it.
export const area = () => (chosen ??= find(new URLSearchParams(globalThis.location?.search).get('area')) || AREAS[0])
// Call this before the game is loaded, because the game asks only once.
export const choose = (id) => (chosen = find(id) || AREAS[0])
// The place that an address asks to ski in with others. One that names no place is from a page that only knew the first one.
export function roomOf(url) {
  const id = new URL(url, 'http://x').searchParams.get('area')
  return id === null ? AREAS[0] : find(id)
}
