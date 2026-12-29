// The buttons of a game pad as pictures, as they look on the pad that somebody holds: the cross and the circle of a PlayStation, the coloured
// letters of an Xbox, and the plain ones of a Nintendo. `labels` in pads.js says which kind it is, and what is written on each button.
//
//   sign('a', pad.names)                      the lowest button
//   signed('Press {a} to land', pad.names)    a text with pictures in it
//
// Besides the buttons, by the names that they have in pads.js, there are the two sticks: `ls` and `rs`, and `lsUp`, `lsDown`, `lsSide`,
// `lsUpSide` and so on for the way that one is pushed. Everything is drawn 24 high, and a style only says how large that is, so that they are
// sharp on any screen. Whoever cannot see them hears the name of the button.
import { fill, SIGNS } from './text.js'

const DARK = '#0b0928',
  CREAM = '#fff4dc',
  WARM = '#ff8a5c', // which way a stick or the cross is pushed
  DIM = '#6d69a6',
  RIM = '#a9a4d8'
const svg = (wide, name, inside, more = '') =>
  `<svg class="sign${more}" viewBox="0 0 ${wide} 24" style="--wide:${+(wide / 24).toFixed(3)}" role="img" aria-label="${name.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)}">${inside}</svg>`
// The capitals of Inter are 0.727 of its size high, so this puts them in the middle of `y`.
const write = (text, x, y, size, colour) =>
  `<text x="${x}" y="${+(y + size * 0.364).toFixed(2)}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${colour}" stroke="none">${text}</text>`
const line = (d, colour = CREAM, width = 1.9) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const disc = (rim = RIM) => `<circle cx="12" cy="12" r="11" fill="${DARK}" stroke="${rim}" stroke-width="1.3"/>`

// The four on the right, as [colour, picture]. A letter is written, and anything else is drawn.
const SHAPES = {
  a: ['#8fb4ff', 'M7.7 7.7l8.6 8.6M16.3 7.7l-8.6 8.6'],
  b: ['#ff7b7b', 'M17.1 12a5.1 5.1 0 1 1-10.2 0a5.1 5.1 0 1 1 10.2 0z'],
  x: ['#f7a3d8', 'M7.5 7.5h9v9h-9z'],
  y: ['#5fe0b7', 'M12 6l6 10.2H6z'],
}
const LETTERS = { a: '#7ddc6a', b: '#ff7b70', x: '#79b4ff', y: '#ffd257' }
function face(button, { kind, [button]: text }) {
  if (kind === 'playstation') return disc() + line(SHAPES[button][1], SHAPES[button][0], 2.1)
  return disc() + write(text, 12, 12, 13.5, kind === 'nintendo' ? CREAM : LETTERS[button])
}

// The bumpers lie flat, with the round corner on the outside, and the triggers stand up.
const SHOULDERS = {
  lb: 'M11 4.5H28.5a3 3 0 0 1 3 3V16.5a3 3 0 0 1-3 3H5.5a3 3 0 0 1-3-3V13a8.5 8.5 0 0 1 8.5-8.5z',
  lt: 'M13.5 1.2H26a3.5 3.5 0 0 1 3.5 3.5V19.3a3.5 3.5 0 0 1-3.5 3.5H8a3.5 3.5 0 0 1-3.5-3.5V10.2a9 9 0 0 1 9-9z',
}
const shoulder = (button, text) => {
  const right = button[0] === 'r',
    path = `<path d="${SHOULDERS[`l${button[1]}`]}" fill="${DARK}" stroke="${RIM}" stroke-width="1.3"/>`
  return (right ? `<g transform="matrix(-1 0 0 1 34 0)">${path}</g>` : path) + write(text, 17, button[1] === 't' ? 12.6 : 12, 11.5, CREAM)
}

// The cross. That of a PlayStation is in four pieces.
const TURN = { up: 0, right: 90, down: 180, left: 270 }
function cross(way, { kind }) {
  const arm = (to, d, more) => `<path transform="rotate(${TURN[to]} 12 12)" d="${d}" ${more}/>`
  if (kind === 'playstation')
    return Object.keys(TURN)
      .map((to) => arm(to, 'M9 1.2h6a1.4 1.4 0 0 1 1.4 1.4V6.2L12 10.3 7.6 6.2V2.6A1.4 1.4 0 0 1 9 1.2z', to === way ? `fill="${WARM}"` : `fill="${DARK}" stroke="${DIM}" stroke-width="1.2"`))
      .join('')
  return (
    `<path d="M9.5 1.2h5a1.5 1.5 0 0 1 1.5 1.5V8h5.3a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H16v5.3a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 21.3V16H2.7a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 2.7 8H8V2.7a1.5 1.5 0 0 1 1.5-1.5z" fill="${DARK}" stroke="${RIM}" stroke-width="1.3"/>` +
    arm(way, 'M9.7 2.7h4.6a.4.4 0 0 1 .4.4V9L12 11.7 9.3 9V3.1a.4.4 0 0 1 .4-.4z', `fill="${WARM}"`)
  )
}

// A stick from above, with an arrow for each way that it is pushed. One that is pressed has its arrow pointing down at it.
const PUSHED = { '': [0, 90, 180, 270], Up: [0], Down: [180], Left: [270], Right: [90], Side: [90, 270], UpSide: [45, 315], DownSide: [135, 225] }
const stick = (text, ways, colour) =>
  ways.map((a) => `<path transform="rotate(${a} 12 12)" d="M12 .4 15.6 4.6H8.4z" fill="${colour}" stroke="${colour}" stroke-width=".8" stroke-linejoin="round"/>`).join('') +
  `<circle cx="12" cy="12" r="6.4" fill="${CREAM}"/>` +
  write(text, 12, 12, 10, DARK)
const pressed = (text) =>
  `<path d="M12 6.2 8.2 1.4h7.6z" fill="${WARM}" stroke="${WARM}" stroke-width=".8" stroke-linejoin="round"/><circle cx="12" cy="15.4" r="7.7" fill="${CREAM}"/>` + write(text, 12, 15.4, text.length > 1 ? 8.5 : 9.5, DARK)

// The two small ones in the middle.
const MIDDLE = {
  playstation: {
    view: `<rect x="8" y="8.5" width="8" height="13.5" rx="4" fill="${DARK}" stroke="${RIM}" stroke-width="1.3"/>${line('M12 5.5V2M7.3 6.2 5.3 3.5M16.7 6.2l2-2.7', CREAM, 1.7)}`,
    menu: `<rect x="8" y="8.5" width="8" height="13.5" rx="4" fill="${DARK}" stroke="${RIM}" stroke-width="1.3"/>${line('M8 1.8h8M8 5h8', CREAM, 1.6)}`,
  },
  nintendo: { view: disc() + line('M7 12h10', CREAM, 2.4), menu: disc() + line('M7 12h10M12 7v10', CREAM, 2.4) },
  xbox: {
    view: disc() + line('M6.8 7h6.7v5.5H6.8zM16 10.8h1.3V17h-7v-1.8', CREAM, 1.5),
    menu: disc() + line('M7.3 8.3h9.4M7.3 12h9.4M7.3 15.7h9.4', CREAM, 1.7),
  },
}
const STICK = /^([lr])s(Up|Down|Left|Right|Side|UpSide|DownSide|)$/
export const known = (button) => STICK.test(button) || /^([abxy]|[lr][bt3]|view|menu|up|down|left|right)$/.test(button)
// One of them as a piece of a page. `names` is what `labels` in pads.js gives for the pad.
export function sign(button, names) {
  const [, side, way] = button.match(STICK) || []
  if (side) return svg(24, SIGNS[button] || SIGNS[`${side}s`], stick(side.toUpperCase(), PUSHED[way], WARM), ' pushed')
  const name = names[button]
  if (/^[abxy]$/.test(button)) return svg(24, name, face(button, names))
  if (/^[lr][bt]$/.test(button)) return button[1] === 't' ? svg(28, name, `<g transform="translate(-3 0)">${shoulder(button, name)}</g>`) : svg(34, name, shoulder(button, name))
  if (/^[lr]3$/.test(button)) return svg(24, name, pressed({ playstation: name, xbox: `${button[0].toUpperCase()}S` }[names.kind] || button[0].toUpperCase()), ' pushed')
  if (button in TURN) return svg(24, name, cross(button, names))
  return svg(24, name, MIDDLE[names.kind][button])
}
// What is on a button and nothing round it, for a button that has been drawn already. It has the colour of the text there.
export const mark = (button, names) =>
  names.kind === 'playstation' && SHAPES[button] ? svg(24, names[button], line(SHAPES[button][1], 'currentColor', 2.4)) : names[button]
// Puts them into a text, where it has the name of one in curly brackets. `more` is for whatever else is in there.
export const signed = (text, names, more = {}) => fill(text, more).replace(/\{(\w+)\}/g, (all, button) => (known(button) ? sign(button, names) : all))
