// The places where you can ski. One is loaded for each time that the page is, so it is chosen before main.js is. The servers read
// this list too, so it knows nothing about the page and loads nothing but text.js and resorts.js.
// `size` is how many heights lie along each side of the ground that is kept ready, and `cell` is how many metres lie between
// two of them. A place with `data` is bigger than that. Its ground is fetched from there in pieces, as you come near them, and
// column 0 and row 0 of them begin at `west` and `north`. Trains go to its `stops` from every station.
// `starts` are the only places where a day can begin, and the first of them is for whoever does not mind. In explorer mode it is the
// `summit`, the highest place that a run goes down from. `where` stands under its name. `model` is the square of
// land that the model shows, from its north-west corner, and it may be as `wide` as it says. A `turned` one has the south at its back. The `peaks` are for the camera that
// keeps a mountain in the picture. Where the mountains are only painted on the sky, they are the ways to look at them.
// A `wild` one has no lifts, trains or pistes. A helicopter takes you up, and the ways down have names but nobody grooms them.
// Where satellites have `seen` which slopes are rock and which are snow, rock.bin says so, and it is not guessed from how steep they are.
// Where there is a wall over the mountains, `walls` says that its line is in walls.json. Where there is a `sea`, everything below 0 m is under it.
// The snow beside the runs is firm everywhere, except where an area with `data` has `powder`: a list of places as [x, z, radius] in metres.
// `globe` is where it is on the earth, as its longitude and latitude. The first mountain is on no map, so it has an island in the Atlantic.
// An `extra` one has a file of its own with what there is to find there, see local.js. The resorts after these come from resorts.js, which
// a tool writes. Everything in this list is loaded for every mountain, so whatever only one of them needs belongs into local.js.
import { RESORTS } from './resorts.js'
import { MAP } from './text.js'

export const AREAS = [
  {
    ...{ id: 'home', name: 'Fresh Paint Mountain', size: 2048, cell: 1 },
    globe: [-21, 45],
    model: { x: -960, z: -960, size: 1920 },
    summit: 'top',
    peaks: [{ yaw: 0 }, { yaw: 1.9 }, { yaw: -1.9 }],
    starts: [
      { id: 'top', name: MAP.top, x: 10, z: -792 },
      { id: 'lift', name: MAP.lift, x: -28, z: 796 },
    ],
  },
  {
    ...{ id: 'wengen', name: 'Lauterbrunnen', where: 'Wengen and Mürren, Switzerland', size: 2048, cell: 2, data: 'wengen/', west: -6400, north: -6912 },
    fine: [-2200, -2800, 7680, 6],
    globe: [7.97, 46.57],
    stops: ['Lauterbrunnen', 'Wengen', 'Kleine Scheidegg', 'Eigergletscher', 'Jungfraujoch', 'Grindelwald', 'Mürren', 'Allmendhubel'],
    // No lift goes back up from there, so the helicopter also comes for whoever has skied down from this station.
    fetched: ['Jungfraujoch'],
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
      { id: 'jungfraujoch', name: 'Jungfraujoch', x: 1797, z: 2650, yaw: -0.72 },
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
    globe: [10.21, 47.14],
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
  {
    ...{ id: 'whistler', name: 'Whistler', where: 'British Columbia, Canada', size: 2048, cell: 2, data: 'whistler/', west: -5120, north: -5120 },
    fine: [-9200, -1700, 14400, 10],
    globe: [-122.93, 50.08],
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
      { id: 'village', name: 'Whistler Village', x: -1576, z: -3556, yaw: -3.04 },
      { id: 'upper', name: 'Upper Village', x: -1048, z: -3862, yaw: -2.32 },
      { id: 'creekside', name: 'Creekside', x: -3988, z: -1545, yaw: -1.86 },
    ],
  },
  {
    ...{ id: 'valleys', name: 'Courchevel, Méribel and Val Thorens', where: 'Savoie, France', size: 2048, cell: 2, data: 'valleys/', west: -6656, north: -11008 },
    globe: [6.59, 45.34],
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
      { id: 'saulire', name: 'Saulire', x: 1873, z: -4952, yaw: -0.2 },
      { id: 'caron', name: 'Cime Caron', x: -2484, z: 8197, yaw: -2.55 },
      { id: 'val-thorens', name: 'Val Thorens', x: -1148, z: 4696, yaw: -1.77 },
      { id: 'masse', name: 'Pointe de la Masse', x: -6336, z: 4349, yaw: -3.07 },
      { id: 'menuires', name: 'Les Menuires', x: -4276, z: 1902, yaw: -2.75 },
      { id: 'saint-martin', name: 'Saint-Martin', x: -6336, z: -4620, yaw: -2.95 },
      { id: 'mont-vallon', name: 'Mont Vallon', x: 1604, z: 1076, yaw: -2.75 },
      { id: 'meribel', name: 'Méribel', x: -1388, z: -5944, yaw: -2.75 },
      { id: 'courchevel', name: 'Courchevel', x: 3748, z: -8534, yaw: 2.55 },
      { id: 'chanrossa', name: 'Chanrossa', x: 4541, z: -3604, yaw: -1.77 },
    ],
  },
  {
    ...{ id: 'mayrhofen', name: 'Mayrhofen', where: 'Penken, Ahorn and Lanersbach, Austria', size: 2048, cell: 2, data: 'mayrhofen/', west: -7168, north: -4608 },
    globe: [11.79, 47.17],
    stops: ['Mayrhofen', 'Ramsau'],
    model: { x: -7168, z: -4608, size: 9216, wide: 14336 },
    // Not the highest one, but nobody gets down to Mayrhofen from the Penken, and from the Ahorn there is a way to all the rest.
    summit: 'ahorn',
    peaks: [
      { name: 'Rastkogel', x: -3336, z: -3430 },
      { name: 'Spitzegg', x: -1341, z: 4566 },
      { name: 'Wanglspitze', x: -1445, z: -1262 },
      { name: 'Halslspitze', x: -4895, z: -3407 },
      { name: 'Filzenkogel', x: 6924, z: 4220 },
    ],
    starts: [
      { id: 'horbergjoch', name: 'Horbergjoch', x: -2299, z: -2287, yaw: 1.44 },
      { id: 'penken', name: 'Penken', x: 566, z: 416, yaw: 2.89 },
      { id: 'gschossberg', name: 'Gschößalm', x: 2648, z: -391, yaw: 0.17 },
      { id: 'wangl', name: 'Wanglspitze', x: -1803, z: -1385, yaw: -2.97 },
      { id: 'gerent', name: 'Gerent', x: -126, z: -2098, yaw: -1.5 },
      { id: 'rastkogel', name: 'Rastkogel', x: -3664, z: -1054, yaw: -0.23 },
      { id: 'ahorn', name: 'Ahorn', x: 6190, z: 3882, yaw: 0.73 },
      { id: 'eggalm', name: 'Eggalm', x: -6077, z: 1285, yaw: 2.36 },
      { id: 'mayrhofen', name: 'Mayrhofen', x: 5086, z: 1272, yaw: 2.83 },
      { id: 'lanersbach', name: 'Lanersbach', x: -4894, z: 1824, yaw: 1.05 },
    ],
  },
  {
    ...{ id: 'davos', name: 'Davos', where: 'Klosters, Parsenn and Jakobshorn, Switzerland', size: 2048, cell: 2, data: 'davos/', west: -5120, north: -11264 },
    globe: [9.84, 46.82],
    stops: ['Davos Platz', 'Davos Dorf', 'Klosters', 'Klosters Dorf', 'Glaris', 'Weissfluhjoch', 'Schatzalp'],
    model: { x: -5120, z: -11264, size: 22528, wide: 10240 },
    summit: 'weissfluh',
    peaks: [
      { name: 'Weissfluh', x: -3553, z: -1129 },
      { name: 'Schiahorn', x: -2827, z: 721 },
      { name: 'Jakobshorn', x: 684, z: 5743 },
      { name: 'Tällihorn', x: 2033, z: 9319 },
      { name: 'Casanna', x: -1037, z: -3911 },
      { name: 'Geisshorn', x: 503, z: -10195 },
    ],
    starts: [
      { id: 'weissfluh', name: 'Weissfluh', x: -3495, z: -1126, yaw: -3.09 },
      { id: 'weissfluhjoch', name: 'Weissfluhjoch', x: -2756, z: -828, yaw: 2.13 },
      { id: 'jakobshorn', name: 'Jakobshorn', x: 627, z: 5772, yaw: -1.93 },
      { id: 'rinerhorn', name: 'Rinerhorn', x: -1850, z: 10577, yaw: -1.21 },
      { id: 'gotschna', name: 'Gotschnagrat', x: 447, z: -3853, yaw: 1.17 },
      { id: 'strela', name: 'Strelapass', x: -3357, z: 1609, yaw: 2.16 },
      { id: 'madrisa', name: 'Madrisa', x: 2247, z: -10402, yaw: -1.17 },
      { id: 'platz', name: 'Davos Platz', x: -1321, z: 3757, yaw: -1.82 },
      { id: 'dorf', name: 'Davos Dorf', x: -170, z: 1615, yaw: 1.77 },
      { id: 'klosters', name: 'Klosters', x: 2920, z: -5070, yaw: 0 },
    ],
  },
  {
    ...{ id: 'donard', name: 'Slieve Donard', where: 'Mourne Mountains, Northern Ireland', size: 2048, cell: 2, data: 'donard/', west: -5120, north: -5120 },
    globe: [-5.95, 54.17],
    wild: true,
    walls: true,
    sea: 'the Irish Sea',
    stops: [],
    model: { x: -5120, z: -5120, size: 10240 },
    summit: 'donard',
    peaks: [
      { name: 'Slieve Donard', x: 1405, z: -706 },
      { name: 'Slieve Commedagh', x: 284, z: -1721 },
      { name: 'Slieve Binnian', x: -2630, z: 3318 },
      { name: 'Slieve Bearnagh', x: -3064, z: -1386 },
    ],
    starts: [
      { id: 'donard', name: 'Slieve Donard', x: 1405, z: -706, yaw: 2.36 },
      { id: 'commedagh', name: 'Slieve Commedagh', x: 284, z: -1721, yaw: 0.45 },
      { id: 'chimney', name: 'Chimney Rock Mountain', x: 1878, z: 1296, yaw: 1.3 },
      { id: 'lamagan', name: 'Slievelamagan', x: -1604, z: 745, yaw: -1.57 },
      { id: 'binnian', name: 'Slieve Binnian', x: -2630, z: 3318, yaw: 0.2 },
      { id: 'bearnagh', name: 'Slieve Bearnagh', x: -3064, z: -1386, yaw: 0.4 },
      { id: 'meelbeg', name: 'Slieve Meelbeg', x: -4285, z: -1333, yaw: 0.6 },
      { id: 'meelmore', name: 'Slieve Meelmore', x: -3750, z: -1972, yaw: -2.6 },
    ],
  },
  {
    ...{ id: 'everest', name: 'Mount Everest', where: 'Himalaya, Nepal and Tibet', size: 2048, cell: 2, data: 'everest/', west: -7168, north: -6656 },
    globe: [86.92, 27.99],
    wild: true,
    seen: true,
    packed: 0.36, // the wind leaves about a foot of loose snow, so nobody on foot wades in it
    fine: [-3072, -6144, 10240, 10], // the square with a finer map for whoever looks from afar, see tools/fine.js
    fluted: [4350, -390, 560, 680], // where snow sticks to the steepest wall, see stone.js
    stops: [],
    model: { x: -7168, z: -6656, size: 13312, wide: 14336 },
    summit: 'everest',
    peaks: [
      { name: 'Mount Everest', x: 4178, z: -472 },
      { name: 'Lhotse', x: 4870, z: 2544 },
      { name: 'Nuptse', x: 388, z: 1910 },
      { name: 'Changtse', x: 3152, z: -4394 },
      { name: 'Pumori', x: -5474, z: -3469 },
    ],
    starts: [
      { id: 'everest', name: 'Mount Everest', x: 4182.3, z: -454.5, yaw: -0.36 },
      { id: 'southcol', name: 'South Col', x: 4830, z: 1141, yaw: 2.55 },
      { id: 'lhotse', name: 'Lhotse', x: 4878, z: 2536, yaw: -0.59 },
      { id: 'camp2', name: 'Camp II', x: 1763, z: 566, yaw: -1.62 },
      { id: 'camp1', name: 'Camp I', x: -645, z: -290, yaw: -2.63 },
      { id: 'northcol', name: 'North Col', x: 3965, z: -3508, yaw: 2.95 },
      { id: 'westshoulder', name: 'West Shoulder', x: 1095, z: -1242, yaw: -0.79 },
      { id: 'pumori', name: 'Pumori', x: -5456, z: -3451, yaw: 1.57 },
      { id: 'kalapatthar', name: 'Kala Patthar', x: -5370, z: -1262, yaw: 2.16 },
      { id: 'chukhung', name: 'Chukhung Tse', x: -798, z: 5031, yaw: 2.16 },
    ],
  },
  {
    ...{ id: 'k2', name: 'K2', where: 'Karakoram, Pakistan and China', size: 2048, cell: 2, data: 'k2/', west: -6144, north: -7168 },
    fine: [-6144, -7168, 10240, 10],
    globe: [76.51, 35.88],
    wild: true,
    seen: true,
    packed: 0.36, // the wind leaves about a foot of loose snow, so nobody on foot wades in it
    stops: [],
    model: { x: -6144, z: -7168, size: 14336, wide: 12288 },
    summit: 'k2',
    peaks: [
      { name: 'K2', x: -1716, z: -3288 },
      { name: 'Broad Peak', x: 3142, z: 4170 },
      { name: 'Broad Peak North', x: 2226, z: 2030 },
      { name: 'Angelus', x: -3644, z: 266 },
      { name: 'Kharut Kangri', x: 5086, z: 493 },
    ],
    starts: [
      { id: 'k2', name: 'K2', x: -1716, z: -3288, yaw: 1.77 },
      { id: 'shoulder', name: 'The Shoulder', x: -725, z: -2670, yaw: 1.77 },
      { id: 'broad', name: 'Broad Peak', x: 3144, z: 4160, yaw: 0.59 },
      { id: 'broadnorth', name: 'Broad Peak North', x: 2226, z: 2030, yaw: 0.79 },
      { id: 'godwin', name: 'Godwin-Austen Glacier', x: 4100, z: -5497, yaw: -0.46 },
      { id: 'sella', name: 'Sella Pass', x: 3757, z: -2120, yaw: 0.2 },
      { id: 'savoia', name: 'Savoia Saddle', x: -4929, z: -4221, yaw: 0 },
      { id: 'negrotto', name: 'Negrotto Pass', x: -2544, z: -1183, yaw: -1.77 },
    ],
  },
  ...RESORTS,
]
// The test slope, see testbed.js. It is not a mountain, so it is not on the list: only an address with ?area=test leads there, and nobody
// can meet anybody on it. It is for whoever works on the game, on their own computer, so the public site neither has its files nor knows it.
const TEST = {
  ...{ id: 'test', name: 'Test slope', size: 2048, cell: 1, test: true },
  stops: [],
  model: { x: -960, z: -960, size: 1920 },
  summit: 'top',
  peaks: [{ yaw: 0 }, { yaw: 1.9 }, { yaw: -1.9 }],
  starts: [{ id: 'top', name: 'the top of the test slope', x: 0, z: -704, yaw: 0 }],
}
const find = (id) => AREAS.find((a) => a.id === id)
// Whether a page from there is from somebody's own computer or their network at home.
export const own = (host) => host === undefined || /^(localhost|127\.0\.0\.1|\[::1\]|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/.test(host)
// The same with the test slope, where there is one.
export const areaOf = (id, host = globalThis.location?.hostname) => (id === TEST.id && own(host) ? TEST : find(id))
// An address that ends in ?area=wengen has chosen already, so that friends can share it. It can add &from=murren.
const asked = new URLSearchParams(globalThis.location?.search)
export const linked = areaOf(asked.get('area'))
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
  chosen = areaOf(id) || chosen
  from = place
  explore = blank
}
// The place that an address asks to ski in with others. One that names no place is from a page that only knew the first one.
export function roomOf(url) {
  const id = new URL(url, 'http://x').searchParams.get('area')
  return id === null ? AREAS[0] : find(id)
}
