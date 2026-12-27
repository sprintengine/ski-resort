// The places where you can ski. One is loaded for each time that the page is, so it is chosen before main.js is. The servers read
// this list too, so it knows nothing about the page and loads nothing.
// `size` is how many heights lie along each side of the ground that is kept ready, and `cell` is how many metres lie between
// two of them. A place with `data` is bigger than that. Its ground is fetched from there in pieces, as you come near them, and
// column 0 and row 0 of them begin at `west` and `north`. Trains go to its `stops` from every station.
// `starts` are the only places where a day can begin, and the first of them is for whoever does not mind. In explorer mode it is the
// `summit`, the highest place that a run goes down from. `where` stands under its name. `model` is the square of
// land that the model shows, from its north-west corner, and it may be as `wide` as it says. A `turned` one has the south at its back. The `peaks` are for the camera that
// keeps a mountain in the picture. Where the mountains are only painted on the sky, they are the ways to look at them.
export const AREAS = [
  {
    ...{ id: 'home', name: 'Fresh Paint Mountain', size: 2048, cell: 1 },
    model: { x: -960, z: -960, size: 1920 },
    summit: 'top',
    peaks: [{ yaw: 0 }, { yaw: 1.9 }, { yaw: -1.9 }],
    starts: [
      { id: 'top', name: 'The top', x: 10, z: -792 },
      { id: 'lift', name: 'The lift', x: -28, z: 796 },
    ],
  },
  {
    ...{ id: 'wengen', name: 'Lauterbrunnen', where: 'Wengen and Mürren, Switzerland', size: 2048, cell: 2, data: 'wengen/', west: -6400, north: -6912 },
    stops: ['Lauterbrunnen', 'Wengen', 'Kleine Scheidegg', 'Eigergletscher', 'Grindelwald', 'Mürren', 'Allmendhubel'],
    model: { x: -11008, z: -6912, size: 13824, wide: 17408, turned: true },
    summit: 'schilthorn',
    peaks: [
      { name: 'Eiger', x: 2934, z: -619 },
      { name: 'Mönch', x: 2330, z: 1500 },
      { name: 'Jungfrau', x: -301, z: 3931 },
      { name: 'Schreckhorn', x: 12160, z: 3780 },
      { name: 'Wetterhorn', x: 12350, z: -1590 },
      { name: 'Schilthorn', x: -10100, z: 1720 },
    ],
    starts: [
      { id: 'lauberhorn', name: 'Lauberhorn', x: -1419, z: -2036, yaw: -0.21 },
      { id: 'kleine-scheidegg', name: 'Kleine Scheidegg', x: -440, z: -1409, yaw: -2.59 },
      { id: 'eigergletscher', name: 'Eigergletscher', x: 619, z: -376, yaw: -1.72 },
      { id: 'mannlichen', name: 'Männlichen', x: -1894, z: -4507, yaw: 0.36 },
      { id: 'wengen', name: 'Wengen', x: -3400, z: -3692, yaw: -2.62 },
      { id: 'grindelwald', name: 'Grindelwald', x: 3913, z: -5842, yaw: 2.21 },
      { id: 'lauterbrunnen', name: 'Lauterbrunnen', x: -4560, z: -2937, yaw: -1.38 },
      { id: 'murren', name: 'Mürren', x: -5820, z: 1611, yaw: -1.74 },
      { id: 'schilthorn', name: 'Schilthorn', x: -10059, z: 1698, yaw: 1.25 },
    ],
  },
  {
    ...{ id: 'stanton', name: 'St. Anton', where: 'St. Christoph, Stuben and Zürs, Austria', size: 2048, cell: 2, data: 'stanton/', west: -7424, north: -5376 },
    stops: ['Langen', 'St. Anton'],
    model: { x: -7424, z: -5376, size: 10752, wide: 14848 },
    summit: 'valluga',
    peaks: [
      { name: 'Valluga', x: 553, z: -1972 },
      { name: 'Trittkopf', x: -925, z: -1694 },
      { name: 'Schindlerspitze', x: 1229, z: -1080 },
      { name: 'Weißschrofenspitze', x: 3093, z: -1852 },
      { name: 'Vordere Rendlspitze', x: 6422, z: 4527 },
      { name: 'Omeshorn', x: -5939, z: -5016 },
      { name: 'Untere Wildgrubenspitze', x: -6027, z: -2696 },
    ],
    starts: [
      { id: 'galzig', name: 'Galzig', x: 1485, z: 606, yaw: 1.16 },
      { id: 'valluga', name: 'Valluga', x: 561, z: -1655, yaw: 2.37 },
      { id: 'kapall', name: 'Kapall', x: 3263, z: -980, yaw: 2.24 },
      { id: 'rendl', name: 'Rendl', x: 4780, z: 3824, yaw: 0.15 },
      { id: 'st-anton', name: 'St. Anton', x: 4480, z: 1250, yaw: -2.3 },
      { id: 'st-christoph', name: 'St. Christoph', x: 971, z: 1361, yaw: -2.03 },
      { id: 'stuben', name: 'Stuben', x: -3700, z: 90, yaw: 1.8 },
      { id: 'albona', name: 'Albona', x: -2372, z: 2293, yaw: -0.09 },
      { id: 'zurs', name: 'Zürs', x: -3104, z: -3562, yaw: -2.18 },
      { id: 'trittkopf', name: 'Trittkopf', x: -1588, z: -2407, yaw: 0.89 },
    ],
  },
  // These two have their ground, but no people, jobs or hidden spots yet, so only an address that ends in ?area=whistler or ?area=valleys
  // finds them.
  {
    ...{ id: 'whistler', name: 'Whistler', where: 'British Columbia, Canada', hidden: true, size: 2048, cell: 2, data: 'whistler/', west: -5120, north: -5120 },
    stops: [],
    model: { x: -5120, z: -5120, size: 10240, turned: true },
    summit: 'blackcomb',
    peaks: [
      { name: 'Blackcomb Peak', x: 4345, z: -197 },
      { name: 'The Spearhead', x: 4838, z: -747 },
      { name: 'Whistler Mountain', x: -1816, z: 2281 },
      { name: 'Oboe Summit', x: 2065, z: 4933 },
    ],
    starts: [
      { id: 'peak', name: 'Whistler Peak', x: -1860, z: 2284, yaw: 0.08 },
      { id: 'roundhouse', name: 'Roundhouse', x: -1123, z: 1106, yaw: -2.6 },
      { id: 'symphony', name: 'Symphony', x: -570, z: 3737, yaw: 0.47 },
      { id: 'blackcomb', name: '7th Heaven', x: 3388, z: -1349, yaw: -0.92 },
      { id: 'rendezvous', name: 'Rendezvous', x: 2129, z: -1812, yaw: -1.44 },
      { id: 'village', name: 'Whistler Village', x: -1588, z: -3678, yaw: -1.75 },
      { id: 'creekside', name: 'Creekside', x: -4108, z: -1574, yaw: -0.27 },
    ],
  },
  {
    ...{ id: 'valleys', name: 'Courchevel, Méribel and Val Thorens', where: 'Savoie, France', hidden: true, size: 2048, cell: 2, data: 'valleys/', west: -6656, north: -11008 },
    stops: [],
    model: { x: -6656, z: -11008, size: 22016, wide: 13312 },
    summit: 'caron',
    peaks: [
      { name: 'Aiguille de Péclet', x: 2599, z: 6346 },
      { name: 'Aiguille du Fruit', x: 3363, z: -1936 },
      { name: 'Pointe de la Masse', x: -6422, z: 4300 },
      { name: 'Saulire', x: 1781, z: -4921 },
    ],
    starts: [
      { id: 'saulire', name: 'Saulire', x: 1847, z: -5003, yaw: 1.31 },
      { id: 'caron', name: 'Cime Caron', x: -2494, z: 8212, yaw: -3.03 },
      { id: 'val-thorens', name: 'Val Thorens', x: -1139, z: 4642, yaw: -0.51 },
      { id: 'masse', name: 'Pointe de la Masse', x: -6336, z: 4349, yaw: -3.07 },
      { id: 'menuires', name: 'Les Menuires', x: -4290, z: 1919, yaw: 1.03 },
      { id: 'saint-martin', name: 'Saint-Martin', x: -6440, z: -4559, yaw: -0.47 },
      { id: 'mont-vallon', name: 'Mont Vallon', x: 1611, z: 1074, yaw: -2.42 },
      { id: 'meribel', name: 'Méribel', x: -1508, z: -5964, yaw: 2.95 },
      { id: 'courchevel', name: 'Courchevel', x: 3725, z: -8435, yaw: 2.92 },
      { id: 'chanrossa', name: 'Chanrossa', x: 4541, z: -3611, yaw: -0.76 },
    ],
  },
]
const find = (id) => AREAS.find((a) => a.id === id)
// An address that ends in ?area=wengen has chosen already, so that friends can share it. It can add &from=murren.
const asked = new URLSearchParams(globalThis.location?.search)
export const linked = find(asked.get('area'))
let chosen = linked,
  from = asked.get('from'),
  explore = asked.has('explore')
export const area = () => chosen || AREAS[0]
// Whether the map begins blank there, see explore.js.
export const exploring = () => explore
export const summit = (a = area()) => a.starts.find((s) => s.id === a.summit)
export const start = () => (explore ? summit() : area().starts.find((s) => s.id === from) || area().starts[0])
// Whether anybody has said where the day begins.
export const named = () => !explore && area().starts.some((s) => s.id === from)
export function choose(id, place, blank = false) {
  chosen = find(id) || chosen
  from = place
  explore = blank
}
// The place that an address asks to ski in with others. One that names no place is from a page that only knew the first one.
export function roomOf(url) {
  const id = new URL(url, 'http://x').searchParams.get('area')
  return id === null ? AREAS[0] : find(id)
}
