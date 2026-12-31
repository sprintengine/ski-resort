// What the signposts of each mountain look like, after the real ones there. A look says what the posts and the boards are made of, which colours they have and how
// they show how hard a run is. A mountain that has none in `WORN` keeps our own, which are wood with a board in the colour of the run. boards.js builds the
// posts and the boards, and writes on them.
//
// `ground` is the colour of the boards, or null where each has the colour of its run, and `ink` that of the words on it. `lift` is the same pair for the way to a
// lift or a station. `mark` is how the difficulty is shown: a `disc` with the number, a `shape` as on the maps of that country, or that in a white `box`. `grades`
// says what our three colours are called there. `arrow` is `plain`, or in a white `box` or a `disc` of its own. `pad` is the colour of a soft mat round the foot of
// the posts and `cap` that of their top. `nose` gives a board a point, `edge` a line round it, and `bar` a stripe in the colour of the run along its lower edge.
export const OURS = {
  posts: 2,
  post: 'b0663c',
  thick: 0.26,
  round: false,
  back: 'a05a35',
  trim: 'b86e40',
  framed: true,
  snow: true,
  pad: null,
  cap: null,
  nose: true,
  ground: null,
  ink: '#ffffff',
  lift: ['#2b2f6b', '#ffffff'],
  mark: 'disc',
  arrow: 'plain',
  grades: 'alps',
  edge: null,
  bar: false,
  caps: false,
  weight: 800,
}
// How hard a run is, in each part of the world: the colour, and the shape that goes with it. The files of the game know three grades, which are named after the colours of the Alps.
export const GRADES = {
  alps: { blue: ['#1f4fc4', 'circle'], red: ['#cf2318', 'circle'], black: ['#17121f', 'circle'] },
  america: { blue: ['#13803f', 'circle'], red: ['#1b57c0', 'square'], black: ['#17121f', 'diamond'] },
  north: { blue: ['#1f4fc4', 'square'], red: ['#cf2318', 'square'], black: ['#17121f', 'diamond'] },
  japan: { blue: ['#13803f', 'circle'], red: ['#cf2318', 'square'], black: ['#17121f', 'diamond'] },
}
const MARKED = '#c2410c' // the ways with orange flags
export const gradeOf = (look, colour) => GRADES[look.grades][colour]
// The colours of one board: what is under the words, and the words.
export function paints(look, { colour }) {
  if (colour === 'marked') return [MARKED, '#ffffff']
  const grade = gradeOf(look, colour)
  if (!grade) return look.lift
  return look.ground ? [look.ground, look.ink] : [grade[0], '#ffffff']
}
// What several mountains have in common.
const BARE = { framed: false, snow: false, nose: false }
const STEEL = { ...BARE, posts: 1, post: '8b919f', thick: 0.2, round: true }
const NIGHT = '#1d1a26'
// Switzerland has the same signs everywhere: dark red, with the number of the run in a spot of its colour.
const SWISS = { ...STEEL, ground: '#7c1c33', lift: ['#7c1c33', '#ffffff'] }
// Boards with a point, in the colour of the run, and white ones to lifts and villages.
const ARROWS = { ...STEEL, nose: true, lift: ['#f6f4f2', NIGHT] }
const FRENCH = { ...ARROWS, pad: 'f0531c' }
// North America: the sign of the difficulty is always there, because the colours alone say something else in the Alps.
const PANEL = { ...BARE, post: '6b4630', arrow: 'box', mark: 'box', grades: 'america', lift: ['#1d4e9e', '#ffffff'] }
const BLUE = { ...PANEL, ground: '#1d4e9e' }
const NORTH = { ...BARE, ground: '#1b4a9c', edge: '#ffffff', arrow: 'box', mark: 'shape', grades: 'north', post: '8b919f', thick: 0.18, round: true, lift: ['#1b4a9c', '#ffffff'] }
// Raw timber with dark letters.
const TIMBER = { ...BARE, snow: true, post: '8a5f3c', ground: '#c99b66', ink: '#2c1a12', lift: ['#c99b66', '#2c1a12'], mark: 'shape' }
const YELLOW = { ...STEEL, posts: 2, thick: 0.14, ground: '#f6c81e', ink: NIGHT, lift: ['#f6c81e', NIGHT], mark: 'shape' }
// By the id of the mountain. A comment says where no photo of a signpost turned up: those look like the signs of their neighbours or of the company that runs them.
export const WORN = {
  // The Alps and the Pyrenees
  zermatt: SWISS,
  wengen: { ...SWISS, posts: 2 },
  davos: { ...SWISS, pad: 'f39a1e' },
  stmoritz: SWISS, // no photo
  verbier: { ...STEEL, pad: 'f0641e', cap: 'd0281e', lift: ['#f6f4f2', NIGHT] },
  chamonix: { ...ARROWS, post: '3a3d4a', edge: '#ffffff' },
  valleys: FRENCH,
  valdisere: { ...FRENCH, pad: '2a62c8' },
  alpedhuez: ARROWS,
  gardena: { ...STEEL, posts: 2, ground: '#1f5bb5', lift: ['#1f5bb5', '#ffffff'] },
  cortina: { ...STEEL, posts: 2, ground: '#1f5bb5', lift: ['#1f5bb5', '#ffffff'] }, // only one blue board seen, like those of Val Gardena
  kitz: { ...STEEL, posts: 2, ground: '#2f3138', lift: ['#2f3138', '#ffffff'] },
  mayrhofen: { ...STEEL, ground: '#f6f4f2', ink: NIGHT, lift: ['#f6f4f2', NIGHT], arrow: 'disc' },
  ischgl: { ...STEEL, ground: '#701c2c', lift: ['#701c2c', '#ffffff'] },
  stanton: { ...STEEL, posts: 2, ground: '#f7cf1f', ink: NIGHT, lift: ['#f7cf1f', NIGHT] },
  grandvalira: { ...STEEL, pad: 'ea4a20', ground: '#1f5bb5', lift: ['#1f5bb5', '#ffffff'] },
  sierranevada: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  // The north
  are: NORTH,
  trysil: NORTH, // no photo; the company of Åre runs it, and Hemsedal too
  hemsedal: NORTH,
  hafjell: NORTH, // no photo of these three
  geilo: NORTH,
  narvik: NORTH,
  levi: { ...NORTH, post: 'c8281e' },
  ruka: { ...NORTH, post: 'c8281e' }, // no photo, as in Levi
  // Eastern Europe and the Caucasus
  zakopane: { ...ARROWS, ground: '#f6f4f2', ink: NIGHT, bar: true },
  bansko: { ...STEEL, posts: 2, ground: '#11693f', edge: '#f3cf3a', lift: ['#11693f', '#ffffff'] },
  borovets: { ...ARROWS, lift: ['#1f62c4', '#ffffff'] },
  bukovel: { ...YELLOW, mark: 'disc' },
  gudauri: { ...ARROWS, lift: ['#5b3a94', '#ffffff'] },
  rosakhutor: { ...ARROWS, pad: 'd42a20', lift: ['#d42a20', '#ffffff'] },
  elbrus: { ...STEEL, posts: 2, ground: '#1f5bb5', lift: ['#1f5bb5', '#ffffff'] },
  shymbulak: { ...TIMBER, posts: 1, nose: true, mark: 'disc' },
  jasna: ARROWS, // no photo of any of these, so they have the plain arrows of the Alps
  spindl: ARROWS,
  kranjska: ARROWS,
  jahorina: ARROWS,
  kopaonik: ARROWS,
  poiana: ARROWS,
  dombay: ARROWS,
  sheregesh: ARROWS,
  // North America
  vail: { ...BLUE, post: '7a2a22' },
  breckenridge: { ...BLUE, post: 'c79a4a', thick: 0.34, round: true, snow: true },
  parkcity: { ...PANEL, post: '3a2a22', lift: ['#b3261c', '#ffffff'] },
  killington: { ...PANEL, caps: true },
  aspen: { ...BLUE, post: '9a3a26', mark: 'shape', arrow: 'plain' },
  bigsky: { ...BLUE, post: 'e5b52a', mark: 'shape', lift: ['#6a2c20', '#ffffff'] },
  telluride: { ...BLUE, post: '8a5f3c' }, // no photo, like the other mountains of Colorado
  alta: { ...PANEL, posts: 1, post: '1c1a22', ground: '#1f2740', lift: ['#1f2740', '#ffffff'], mark: 'shape', arrow: 'plain' },
  jackson: { ...PANEL, ground: '#1c4f4c', lift: ['#1c4f4c', '#ffffff'], mark: 'shape', arrow: 'plain' },
  mammoth: { ...TIMBER, grades: 'america' },
  tahoe: { ...BARE, snow: true, posts: 1, nose: true, post: '7a3020', ground: '#33302f', lift: ['#1d4e9e', '#ffffff'], mark: 'shape', grades: 'america', caps: true },
  whistler: { ...PANEL, post: 'e8b923', lift: ['#e8b923', NIGHT] },
  louise: { ...TIMBER, posts: 1, nose: true, ground: '#6b4024', ink: '#fbe9c4', lift: ['#6b4024', '#fbe9c4'], grades: 'america', caps: true },
  // South America
  portillo: { ...TIMBER, post: '3d2a20', ground: '#a85a26', ink: '#ffe27a', lift: ['#a85a26', '#ffe27a'], mark: 'disc' },
  nevado: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  chapelco: { ...STEEL, posts: 2, post: '8a5f3c', thick: 0.24, ground: '#1f5bb5', lift: ['#1f5bb5', '#ffffff'] },
  castor: { ...ARROWS, ground: '#cc2a20', lift: ['#cc2a20', '#ffffff'] },
  lenas: { ...ARROWS, ground: '#cc2a20', lift: ['#cc2a20', '#ffffff'] },
  catedral: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] }, // no photo of these five; blue is what most of their neighbours have
  caviahue: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  chillan: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  corralco: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  pucon: { ...ARROWS, ground: '#1f62c4', lift: ['#1f62c4', '#ffffff'] },
  // Japan
  nozawa: { ...STEEL, posts: 2, ground: '#1747a6', edge: '#ffffff', lift: ['#1747a6', '#ffffff'], mark: 'shape', grades: 'japan' },
  shiga: { ...YELLOW, grades: 'japan' },
  hakuba: { ...YELLOW, grades: 'japan' }, // only yellow warnings seen
  niseko: { ...TIMBER, grades: 'japan', lift: ['#2f7dc0', '#ffffff'] },
  rusutsu: { ...TIMBER, grades: 'japan', ground: '#a48f7c', lift: ['#a48f7c', '#2c1a12'] },
  furano: { ...TIMBER, grades: 'japan' }, // no photo, like the others on Hokkaido
  // New Zealand and Australia, where a run is green, blue or black too
  hutt: { ...TIMBER, pad: 'cc2a20', grades: 'america' },
  cardrona: { ...ARROWS, posts: 1, post: '2a62c8', pad: '2a62c8', grades: 'america', lift: ['#f6c81e', NIGHT], mark: 'shape' },
  coronet: { ...PANEL, post: 'c22a20', thick: 0.4 },
  remarkables: { ...PANEL, post: 'c22a20', thick: 0.4 }, // the company of Coronet Peak runs it
  ruapehu: { ...TIMBER, grades: 'america' }, // no photo
  thredbo: { ...PANEL, post: 'c22a20', lift: ['#cc2a20', '#ffffff'] },
  fallscreek: { ...PANEL, post: 'c22a20', lift: ['#f6f4f2', NIGHT] },
  perisher: PANEL, // no photo of these three
  buller: PANEL,
  hotham: PANEL,
}
export const lookOf = (id) => ({ ...OURS, ...WORN[id] })
