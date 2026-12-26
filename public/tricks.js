// The tricks: how the body is held in each of them, what they are called and what they are worth. ski.js does the turning and judges
// the landing, riders.js bends the body, and score.js puts it all on the screen. Nothing here draws or turns anything.

// What can be held in the air, counted from 1 because friends are told the number. `how` is `grab` for a hand on a ski and `shape`
// for the ones without. `way` is where to steer for it. `base` is what it is worth before the time is counted.
// The rest is for the body, which has its right side first and then its left. x is to the left, y is up and z is forward, in
// metres from the middle between the feet. A ski is [x, y, z, how far its tip points out to the left, how far its tip points up].
// A hand that holds on says which ski, how far along it from the boot, and how far to the left of its middle. Any other hand is
// where it is from the chest.
export const SHAPES = [
  null,
  {
    name: 'Safety',
    how: 'grab',
    way: '',
    base: 20,
    what: 'The hand on one side holds the ski on that side, under the boot',
    crouch: 0.95,
    skis: [
      [-0.15, 0.24, 0, 0, 0.1],
      [0.15, 0.24, 0, 0, 0.1],
    ],
    hands: [{ ski: 0, along: 0.02, across: -0.07 }, [0.5, 0.22, -0.1]],
  },
  {
    name: 'Nose',
    how: 'grab',
    way: 'forward',
    base: 40,
    what: 'One hand holds the tip of the ski',
    crouch: 0.8,
    skis: [
      [-0.15, 0.2, 0.2, 0, 1.05],
      [0.15, 0.22, -0.04, 0.05, -0.2],
    ],
    hands: [{ ski: 0, along: 0.62, across: -0.03 }, [0.5, 0.22, -0.1]],
  },
  {
    name: 'Mute',
    how: 'grab',
    way: 'left',
    base: 30,
    what: 'The skis cross, and a hand reaches over for the other ski, in front of the boot',
    crouch: 0.95,
    skis: [
      [-0.1, 0.2, 0, 0.36, 0.1],
      [0.1, 0.27, 0.02, -0.36, 0.1],
    ],
    hands: [{ ski: 1, along: 0.36, across: 0.03 }, [0.5, 0.22, -0.1]],
  },
  {
    name: 'Tail',
    how: 'grab',
    way: 'back',
    base: 40,
    what: 'One hand reaches back for the tail of the ski',
    crouch: 0.5,
    skis: [
      [-0.16, 0.12, 0.05, 0, -1.05],
      [0.16, 0.16, 0.12, 0, -0.45],
    ],
    hands: [{ ski: 0, along: -0.6, across: -0.03 }, [0.5, 0.25, 0.05]],
  },
  {
    name: 'Japan',
    how: 'grab',
    way: 'right',
    base: 50,
    what: 'One leg is tucked up and the other stretched out, and a hand reaches behind the knee for the ski',
    crouch: 0.85,
    skis: [
      [-0.24, 0.1, 0.2, -0.1, 0.2],
      [0.04, 0.35, 0, -0.35, -0.3],
    ],
    hands: [{ ski: 1, along: -0.14, across: -0.07 }, [0.5, 0.3, 0]],
  },
  {
    name: 'Stalefish',
    how: 'grab',
    way: 'back and to the side',
    base: 60,
    what: 'The legs swing round to the side, and a hand reaches behind for the tail of the other ski',
    crouch: 0.8,
    skis: [
      [-0.02, 0.26, 0.1, 0.75, -0.3],
      [0.24, 0.32, 0.12, 0.75, -0.3],
    ],
    hands: [{ ski: 1, along: -0.42, across: 0 }, [0.45, 0.35, 0.1]],
  },
  {
    name: 'Truck driver',
    how: 'grab',
    way: 'forward and to the side',
    base: 60,
    what: 'Both hands hold both tips, as if they were a big steering wheel',
    crouch: 0.75,
    skis: [
      [-0.14, 0.2, 0.24, 0, 1.1],
      [0.14, 0.2, 0.24, 0, 1.1],
    ],
    hands: [
      { ski: 0, along: 0.62, across: 0 },
      { ski: 1, along: 0.62, across: 0 },
    ],
  },
  {
    name: 'Spread eagle',
    how: 'shape',
    way: '',
    base: 30,
    what: 'Legs and arms flung wide to both sides',
    crouch: 0.02,
    skis: [
      [-0.6, 0.32, 0.02, -0.22, 0.1],
      [0.6, 0.32, 0.02, 0.22, 0.1],
    ],
    hands: [
      [-0.68, 0.2, 0.05],
      [0.68, 0.2, 0.05],
    ],
  },
  {
    name: 'Daffy',
    how: 'shape',
    way: 'forward',
    base: 40,
    what: 'A big stride in the air, with one ski pointing up in front and the other pointing down behind',
    crouch: 0.02,
    skis: [
      [-0.14, 0.42, 0.6, 0, 1.15],
      [0.14, 0.38, -0.66, 0, -1.2],
    ],
    hands: [
      [-0.62, 0.12, 0.12],
      [0.62, 0.12, 0.12],
    ],
  },
  {
    name: 'Backscratcher',
    how: 'shape',
    way: 'back',
    base: 40,
    what: 'Knees bent and tips straight down, so that the tails come up behind your back',
    crouch: 0.02,
    skis: [
      [-0.13, 0.36, -0.36, 0, -1.45],
      [0.13, 0.36, -0.36, 0, -1.45],
    ],
    hands: [
      [-0.5, 0.36, 0.2],
      [0.5, 0.36, 0.2],
    ],
  },
]
// Which one is asked for. `side` is 1 for left and -1 for right.
export function shapeFor({ grab, shape, forward, back, side }) {
  if (grab) return forward ? (side ? 7 : 2) : back ? (side ? 6 : 4) : side > 0 ? 3 : side ? 5 : 1
  return shape ? (forward ? 9 : back ? 10 : 8) : 0
}
// A hand lets go of one before it takes hold of the next. `look` keeps which it is (`grip`) and how far it has got (`grab`).
export function hold(look, shape, dt) {
  const same = look.grip === shape
  look.grab += ((shape && same ? 1 : 0) - look.grab) * (1 - Math.exp(-(shape && !same ? 26 : 14) * dt))
  if (shape && !same && look.grab < 0.2) look.grip = shape
  if (!shape && look.grab < 0.01) look.grab = 0
}

const TIMES = ['', '', 'Double ', 'Triple ', 'Quad ']
const LONG = 0.25 // seconds that something has to be held for
const upper = (s) => s && s[0].toUpperCase() + s.slice(1)
// What has been made of a jump so far, as whole flips (a back flip is positive), half spins (positive to the left) and what was
// held for long enough. `off` is whether a flip and a spin went round together, which turns the body on a slant.
export const tally = ({ flip, spin, off, held }) => ({
  flips: Math.round(flip.at / (Math.PI * 2)) || 0,
  halves: Math.round(spin.at / Math.PI) || 0,
  way: Math.sign(flip.at), // of the flip that there was no time to finish, too
  off: !!off,
  held: held.filter((h) => h.time > LONG).map((h) => ({ ...h })),
})
// The parts that a jump is made of, in words. A slanted trick is named by all of its half turns together, as skiers do.
export function partsOf({ flips, halves, off, held }) {
  const f = Math.abs(flips),
    h = Math.abs(halves),
    words = []
  if (f && h && off)
    words.push(`${TIMES[f] ?? `${f} × `}${flips < 0 ? 'misty' : h === 1 ? 'rodeo' : 'cork'} ${f * 360 + h * 180}`)
  else {
    if (f) words.push(`${TIMES[f] ?? `${f} × `}${flips > 0 ? 'back' : 'front'} flip`)
    if (h) words.push(`${halves > 0 ? 'left' : 'right'} ${h * 180}`)
  }
  for (const { shape } of held) words.push(SHAPES[shape].name.toLowerCase())
  return words.map(upper)
}
export const nameOf = (made) => {
  const parts = partsOf(made),
    only = parts.length === 1 && !made.flips && !made.halves && SHAPES[made.held[0].shape]
  return only && only.how === 'grab' ? `${only.name} grab` : upper(parts.join(' + ').toLowerCase())
}
// How many tricks went into one jump, and so how many times over it counts: every flip, the spin, and each thing that was held.
export const MOST = 5
export const timesOf = ({ flips, halves, held }) => Math.max(1, Math.min(MOST, Math.abs(flips) + (halves ? 1 : 0) + held.length))
// What a trick is worth. A longer spin is worth more for each half turn, and a slant more than its two halves.
export function worth(made) {
  const f = Math.abs(made.flips),
    h = Math.abs(made.halves),
    turns = f * (made.flips < 0 ? 120 : 100) + h * (20 + 10 * h),
    held = made.held.reduce((sum, { shape, time }) => sum + SHAPES[shape].base + 30 * Math.min(2, time), 0)
  return Math.round(((turns * (f && h && made.off ? 1.3 : 1) + held) * timesOf(made)) / 5) * 5
}

// The list for the players, as data, so that a page can show it. `pad` is what is written on the buttons of the pad in use.
const WAYS = {
  '': [[], ''],
  forward: [['W'], 'up'],
  back: [['S'], 'down'],
  left: [['A'], 'left'],
  right: [['D'], 'right'],
  'forward and to the side': [['W', 'A or D'], 'up and to the side'],
  'back and to the side': [['S', 'A or D'], 'down and to the side'],
}
const row = (id, name, what, button, way, points, { act, flick } = { act: 'A', flick: 'B' }) => {
  const [keys, stick] = WAYS[way],
    on = {
      turn: ['Space', act, 'Trick'],
      grab: ['Shift', flick, 'Grab'],
      shape: ['Q', 'Right bumper', 'Grab, tapped twice'],
    }[button]
  return {
    id,
    name,
    what,
    keys: [on[0], ...keys],
    pad: [on[1], ...(stick && [`stick ${stick}`])],
    touch: [on[2], ...(stick && [`stick ${stick}`])],
    points,
  }
}
export function moves(pad) {
  const base = { flips: 0, halves: 0, off: false, held: [] },
    turn = (id, name, what, way, made) => row(id, name, what, 'turn', way, worth({ ...base, ...made }), pad),
    held = (how) =>
      SHAPES.flatMap((s, i) =>
        s?.how === how ? [row(s.name.toLowerCase().replaceAll(' ', '-'), s.name, s.what, how, s.way, s.base, pad)] : [],
      )
  return [
    {
      title: 'Flips and spins',
      note: 'Hold the button to go on turning, and let go of it to open out',
      moves: [
        turn('back-flip', 'Back flip', 'Heels over head', 'back', { flips: 1 }),
        turn('front-flip', 'Front flip', 'Head over heels', 'forward', { flips: -1 }),
        turn('spin-left', 'Left 180, 360, 540, 720', 'Flat round to the left, as far as there is air for', 'left', { halves: 2 }),
        turn('spin-right', 'Right 180, 360, 540, 720', 'Flat round to the right, as far as there is air for', 'right', {
          halves: 2,
        }),
        turn('cork', 'Cork 720, or rodeo 540', 'A back flip and a spin at once, on a slant', 'back and to the side', {
          flips: 1,
          halves: 2,
          off: true,
        }),
        turn('misty', 'Misty 540 or 720', 'A front flip and a spin at once, on a slant', 'forward and to the side', {
          flips: -1,
          halves: 2,
          off: true,
        }),
      ],
    },
    { title: 'Grabs', note: 'A flip or a spin goes on until it is round while you grab', moves: held('grab') },
    { title: 'Shapes', note: 'The old school, best on a big straight jump', moves: held('shape') },
    {
      title: 'Points',
      note: `Every flip, a spin, and each different grab or shape in one jump counts, and the points are taken that many times, up to ${MOST}. Fall and they are all gone`,
      moves: [],
    },
  ]
}
