// What the signposts of each mountain look like, after the real ones there. A look says what the posts and the boards are made of, which colours they have and how
// they show how hard a run is. A mountain that has none in `WORN` keeps our own, which are wood with a board in the colour of the run. boards.js builds the
// posts and the boards, and writes on them.
//
// `ground` is the colour of the boards, or null where each has the colour of its run, and `ink` that of the words on it. `lift` is the same pair for the way to a
// lift or a station. `mark` is how the difficulty is shown: a `disc` with the number, a `shape` as on the maps of that country, or `none`. `grades` says what our
// three colours are called there. `nose` gives a board a point, `edge` a line round it, and `bar` a stripe in the colour of the run along its lower edge.
export const OURS = {
  posts: 2,
  post: 'b0663c',
  thick: 0.26,
  round: false,
  back: 'a05a35',
  trim: 'b86e40',
  framed: true,
  snow: true,
  nose: true,
  ground: null,
  ink: '#ffffff',
  lift: ['#2b2f6b', '#ffffff'],
  mark: 'disc',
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
export const WORN = {}
export const lookOf = (id) => ({ ...OURS, ...WORN[id] })
