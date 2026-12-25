// The places where you can ski. One is loaded for each time that the page is, so it is chosen before main.js is.
export const AREAS = [
  { id: 'home', name: 'Fresh Paint Mountain' },
  { id: 'wengen', name: 'Wengen' },
]
const find = (id) => AREAS.find((a) => a.id === id)
// An address that ends in ?area=wengen has chosen already, so that friends can share it.
export const linked = find(new URLSearchParams(globalThis.location?.search).get('area'))
let chosen = linked
export const area = () => chosen || AREAS[0]
export function choose(id) {
  chosen = find(id) || chosen
}
