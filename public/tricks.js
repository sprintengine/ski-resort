// The tricks: how the body is held in each of them, what they are called and what they are worth. ski.js does the turning and judges
// the landing, riders.js bends the body, and score.js puts it all on the screen. Nothing here draws or turns anything.
import { BUTTONS, fill, TRICKS } from './text.js'

// What can be held in the air, counted from 1 because friends are told the number. `how` is `grab` for a hand on a ski and `shape`
// for the ones without. `way` is where to steer for it. `base` is what it is worth before the time is counted.
// The rest is for the body, which has its right side first and then its left. x is to the left, y is up and z is forward, in
// metres from the middle between the feet. A ski is [x, y, z, how far its tip points out to the left, how far its tip points up].
// A hand that holds on says which ski, how far along it from the boot, and how far to the left of its middle. Any other hand is
// where it is from the chest.
const SKI = [
  null,
  {
    how: 'grab',
    way: '',
    base: 20,
    crouch: 0.95,
    skis: [
      [-0.15, 0.24, 0, 0, 0.1],
      [0.15, 0.24, 0, 0, 0.1],
    ],
    hands: [{ ski: 0, along: 0.02, across: -0.07 }, [0.5, 0.22, -0.1]],
  },
  {
    how: 'grab',
    way: 'forward',
    base: 40,
    crouch: 0.8,
    skis: [
      [-0.15, 0.2, 0.2, 0, 1.05],
      [0.15, 0.22, -0.04, 0.05, -0.2],
    ],
    hands: [{ ski: 0, along: 0.62, across: -0.03 }, [0.5, 0.22, -0.1]],
  },
  {
    how: 'grab',
    way: 'left',
    base: 30,
    crouch: 0.95,
    skis: [
      [-0.1, 0.2, 0, 0.36, 0.1],
      [0.1, 0.27, 0.02, -0.36, 0.1],
    ],
    hands: [{ ski: 1, along: 0.36, across: 0.03 }, [0.5, 0.22, -0.1]],
  },
  {
    how: 'grab',
    way: 'back',
    base: 40,
    crouch: 0.5,
    skis: [
      [-0.16, 0.12, 0.05, 0, -1.05],
      [0.16, 0.16, 0.12, 0, -0.45],
    ],
    hands: [{ ski: 0, along: -0.6, across: -0.03 }, [0.5, 0.25, 0.05]],
  },
  {
    how: 'grab',
    way: 'right',
    base: 50,
    crouch: 0.85,
    skis: [
      [-0.24, 0.1, 0.2, -0.1, 0.2],
      [0.04, 0.35, 0, -0.35, -0.3],
    ],
    hands: [{ ski: 1, along: -0.14, across: -0.07 }, [0.5, 0.3, 0]],
  },
  {
    how: 'grab',
    way: 'back and to the side',
    base: 60,
    crouch: 0.8,
    skis: [
      [-0.02, 0.26, 0.1, 0.75, -0.3],
      [0.24, 0.32, 0.12, 0.75, -0.3],
    ],
    hands: [{ ski: 1, along: -0.42, across: 0 }, [0.45, 0.35, 0.1]],
  },
  {
    how: 'grab',
    way: 'forward and to the side',
    base: 60,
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
    how: 'shape',
    way: '',
    base: 30,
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
    how: 'shape',
    way: 'forward',
    base: 40,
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
    how: 'shape',
    way: 'back',
    base: 40,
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
// The same ones on a board, where `ride` is the board: [x, y, z, how far its nose points to the left, how far up, how far it is tipped over to
// the right]. The chest is to the right of it, and `turn` is how far it is turned from the nose. The hand behind comes first and then the
// one in front. One that holds `on` says how far to the left of the middle, how far over the board and how far towards the nose.
const BOARD = [
  null,
  {
    how: 'grab',
    way: '',
    base: 20,
    crouch: 0.95,
    ride: [0, 0.2, 0, 0, 0.12, -0.12],
    hands: [{ on: [-0.13, 0.01, -0.04] }, [0.12, 0.3, 0.5]],
  },
  {
    how: 'grab',
    way: 'forward',
    base: 40,
    crouch: 0.85,
    ride: [0, 0.16, 0.04, 0, 0.5, 0],
    hip: [0.14, 0.52, -0.02],
    back: [-0.45, 0.55, 0.72],
    turn: -0.75,
    hands: [[-0.1, 0.32, -0.52], { on: [-0.03, 0.05, 0.68], round: true }],
  },
  {
    how: 'grab',
    way: 'left',
    base: 30,
    crouch: 0.95,
    ride: [-0.04, 0.22, 0, 0, 0.05, 0.25],
    hip: [0.16, 0.6, -0.02],
    back: [-0.35, 0.72, 0.42],
    turn: -0.9,
    hands: [[-0.25, 0.34, -0.48], { on: [0.13, 0.01, 0.06] }],
  },
  {
    how: 'grab',
    way: 'back',
    base: 40,
    crouch: 0.85,
    ride: [0, 0.16, -0.04, 0, -0.5, 0],
    hip: [0.14, 0.52, 0.02],
    back: [-0.45, 0.55, -0.72],
    turn: -2.1,
    hands: [{ on: [-0.03, 0.05, -0.68], round: true }, [-0.1, 0.32, 0.52]],
    look: [-0.5, -0.1, 0.8],
  },
  {
    how: 'grab',
    way: 'right',
    base: 50,
    crouch: 0.6,
    ride: [0.34, 0.42, -0.06, 0.25, 0.1, 1.15],
    hip: [-0.02, 0.72, 0],
    back: [-0.3, 0.92, 0.1],
    turn: -1.0,
    hands: [[-0.25, 0.42, -0.42], { on: [0.13, 0.01, 0.16] }],
  },
  {
    how: 'grab',
    way: 'back and to the side',
    base: 60,
    crouch: 0.95,
    ride: [-0.02, 0.24, 0, -0.35, 0.1, 0.3],
    hip: [0.2, 0.6, -0.02],
    back: [-0.42, 0.66, -0.4],
    turn: -1.7,
    hands: [{ on: [0.13, 0.01, -0.06] }, [-0.1, 0.36, 0.5]],
    look: [-0.4, -0.05, 0.9],
  },
  {
    how: 'grab',
    way: 'forward and to the side',
    base: 60,
    crouch: 0.8,
    ride: [0, 0.2, 0.06, 0, 0.95, 0],
    hip: [0.16, 0.66, -0.26],
    back: [-0.3, 0.72, 0.62],
    turn: -0.5,
    hands: [{ on: [-0.09, 0.02, 0.66], round: true }, { on: [0.09, 0.02, 0.66], round: true }],
  },
  {
    how: 'shape',
    way: '',
    base: 30,
    crouch: 0.35,
    ride: [0, 0.24, 0, 1.15, 0, -0.1],
    turn: -0.75,
    hands: [
      [-0.5, 0.12, -0.3],
      [0.35, 0.12, 0.48],
    ],
  },
  {
    how: 'shape',
    way: 'forward',
    base: 40,
    crouch: 0.3,
    ride: [0, 0.32, 0.06, 0, 0.75, 0],
    hip: [0.08, 0.86, -0.1],
    turn: -1.2,
    hands: [
      [-0.2, 0.32, -0.55],
      [-0.1, 0.32, 0.55],
    ],
  },
  {
    how: 'shape',
    way: 'back',
    base: 40,
    crouch: 0.3,
    ride: [0, 0.32, -0.06, 0, -0.75, 0],
    hip: [0.08, 0.86, 0.1],
    turn: -1.2,
    hands: [
      [-0.2, 0.32, -0.55],
      [-0.1, 0.32, 0.55],
    ],
  },
]
// And on a sledge, where nothing ties you to it except your hands. The right side comes first again. A foot is a place, or `on` the
// sledge, and `toe` is where it points.
const [RIGHT_RAIL, LEFT_RAIL] = [-0.18, 0.18].map((x) => ({ on: [x, 0.31, -0.02] })),
  BRACED = [-0.16, 0.16].map((x) => ({ on: [x, 0.3, 0.46] }))
const SLEDGE = [
  null,
  {
    how: 'grab',
    way: '',
    base: 20,
    crouch: 0.2,
    ride: [0, 0.05, 0, 0, 0.12, 0.1],
    hip: [0.02, 0.56, -0.2],
    back: [0.18, 1, -0.2],
    feet: BRACED,
    hands: [RIGHT_RAIL, [0.42, 0.5, 0]],
  },
  {
    how: 'grab',
    way: 'forward',
    base: 40,
    crouch: 0.2,
    ride: [0, 0.08, 0.05, 0, 0.55, 0],
    hip: [0, 0.42, -0.28],
    back: [0, 0.82, 0.55],
    feet: BRACED,
    hands: [{ on: [-0.17, 0.32, 0.56], round: true }, [0.5, 0.3, 0.05]],
  },
  {
    how: 'grab',
    way: 'left',
    base: 30,
    crouch: 0.2,
    ride: [0, 0.05, 0, 0.3, 0.1, -0.2],
    hip: [0, 0.5, -0.22],
    back: [0.28, 0.86, 0.36],
    turn: 0.45,
    feet: BRACED,
    hands: [{ on: [0.17, 0.32, 0.2] }, [0.5, 0.35, -0.2]],
  },
  {
    how: 'grab',
    way: 'back',
    base: 40,
    crouch: 0.2,
    ride: [0, 0.12, 0, 0, -0.35, 0],
    hip: [0, 0.62, -0.08],
    back: [-0.1, 0.8, -0.55],
    feet: [
      [-0.16, 0.86, 0.6],
      [0.16, 0.86, 0.6],
    ],
    hands: [{ on: [-0.17, 0.31, -0.46] }, [0.5, 0.35, 0.05]],
  },
  {
    how: 'grab',
    way: 'right',
    base: 50,
    crouch: 0.2,
    ride: [0.05, 0.08, 0, 0.4, 0.05, 0.3],
    hip: [0.02, 0.52, -0.12],
    back: [0.2, 0.96, -0.05],
    turn: -1.2,
    feet: [
      [-0.72, 0.42, -0.1],
      [-0.7, 0.5, 0.2],
    ],
    hands: [{ on: [-0.05, 0.31, -0.42] }, { on: [0.02, 0.31, 0.32] }],
    look: [-0.5, 0, 0.85],
  },
  {
    how: 'grab',
    way: 'back and to the side',
    base: 60,
    crouch: 0.2,
    ride: [0, 0.08, 0, -0.45, 0.1, 0.25],
    hip: [0.02, 0.52, -0.18],
    back: [-0.1, 1, -0.2],
    turn: -0.9,
    feet: BRACED,
    hands: [{ on: [-0.14, 0.31, -0.44] }, [0.35, 0.5, 0.25]],
    look: [-0.95, 0.05, -0.3],
  },
  {
    how: 'grab',
    way: 'forward and to the side',
    base: 60,
    crouch: 0.2,
    ride: [0, 0.15, 0.08, 0, 0.85, 0],
    hip: [0, 0.44, -0.4],
    back: [0, 0.98, 0.1],
    feet: BRACED,
    hands: [
      { on: [-0.15, 0.32, 0.58], round: true },
      { on: [0.15, 0.32, 0.58], round: true },
    ],
  },
  {
    how: 'shape',
    way: '',
    base: 30,
    crouch: 0.1,
    ride: [0, 0, 0, 0, 0, 0],
    hip: [0, 0.68, -0.18],
    back: [0, 1, -0.12],
    feet: [
      [-0.62, 0.62, 0.42],
      [0.62, 0.62, 0.42],
    ],
    hands: [
      [-0.5, 0.42, 0.05],
      [0.5, 0.42, 0.05],
    ],
  },
  {
    how: 'shape',
    way: 'forward',
    base: 40,
    crouch: 0.1,
    ride: [0, 0.12, 0.2, 0, 0.1, 0],
    hip: [0, 0.68, -0.62],
    back: [0, 0.14, 1],
    feet: [
      { at: [-0.14, 0.84, -1.42], toe: [0, -0.2, -1] },
      { at: [0.14, 0.8, -1.42], toe: [0, -0.2, -1] },
    ],
    hands: [
      { on: [-0.17, 0.31, 0.12] },
      { on: [0.17, 0.31, 0.12] },
    ],
    look: [0, 0.25, 1],
  },
  {
    how: 'shape',
    way: 'back',
    base: 40,
    crouch: 0.9,
    ride: [0, 0.05, 0, 0, 0.1, 0],
    hip: [0, 0.5, 0],
    back: [0, 0.2, -1],
    feet: [
      [-0.12, 1.36, 0.16],
      [0.12, 1.36, 0.08],
    ],
    hands: [RIGHT_RAIL, LEFT_RAIL].map(({ on: [x, y] }) => ({ on: [x, y, -0.3] })),
    look: [0, 0.6, 0.8],
  },
]
// Their names, and how they are done, are in text.js in the same order.
const named = (list, words) => list.map((o, i) => o && { ...o, name: words[i - 1][0], what: words[i - 1][1] })
// The numbers mean the same moves of the hand on everything that people ride, and friends are told no more than those.
export const SHAPES_OF = { ski: named(SKI, TRICKS.ski), board: named(BOARD, TRICKS.board), sledge: named(SLEDGE, TRICKS.sledge) }
export const SHAPES = SHAPES_OF.ski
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

// What the body does while it turns over, from how far the flip has gone, how far it still goes before it ends, both in radians, which way, and
// how fast the spin is. `set` is the reach upwards that it begins with, `tuck` the ball that they fold up into, `open` how far they have opened out
// for the landing, and `whirl` the spin from -1 to 1. Whoever turns over twice stays folded up in between.
const { PI } = Math
const eases = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
export function gathers({ gone, left, way, rate = 0 }) {
  const begun = eases(0, 0.14 * PI, gone),
    folds = eases(0.24 * PI, 0.8 * PI, gone),
    ends = eases(0.16 * PI, 0.7 * PI, left),
    fades = eases(0, 0.12 * PI, left)
  return { way, set: begun * (1 - folds), tuck: folds * ends, open: folds * (1 - ends) * fades, whirl: Math.max(-1, Math.min(1, rate / 6)) }
}

const TURN = PI * 2
// The same for somebody who is on their way, kept in `look` so that nothing jumps when a trick begins or ends. `trick` has `flip` and `spin` as
// ski.js turns them. A friend only tells how far their flip is, so theirs has no `goal`.
export function gather(look, trick, dt) {
  const now = (look.turning ??= { way: 0, set: 0, tuck: 0, open: 0, whirl: 0 }),
    { at = 0, rate = 0, way = 0, goal } = trick?.flip || {},
    gone = Math.abs(at),
    rest = Math.abs(gone - Math.round(gone / TURN) * TURN),
    end = way && goal !== undefined ? Math.abs(goal) : way || rest > 1.1 ? Math.ceil(gone / TURN - 0.02) * TURN : Math.round(gone / TURN) * TURN,
    to = gathers({ gone, left: Math.max(0, end - gone), way: Math.sign(at) || Math.sign(rate), rate: trick?.spin.rate || 0 })
  if (to.way && gone > 0.05) now.way = to.way
  for (const k of ['set', 'tuck', 'open']) now[k] += ((trick ? to[k] : 0) - now[k]) * (1 - Math.exp(-22 * dt))
  now.whirl += ((trick ? to.whirl : 0) - now.whirl) * (1 - Math.exp(-11 * dt))
  return now
}
// How far round a flip is seen to be. Somebody who is stretched out turns slowly and somebody in a ball fast, so it starts gently, whips round
// and slows down again for the landing. It is where ski.js says at every half turn. In the middle of a double one they stay in the ball.
export function whipped({ at, goal }) {
  const u = Math.abs(at) / TURN,
    first = u % 1 < 0.5,
    even = first ? u >= 1 : goal !== undefined && Math.abs(goal) / TURN > Math.floor(u) + 1.5
  return even ? at : at - Math.sign(at) * 0.05 * TURN * Math.sin(u * TURN)
}

const { words: WORDS } = TRICKS
const times = (f, trick) => fill(TRICKS.times[f] ?? TRICKS.more, { n: f, trick })
const LONG = 0.25 // seconds that something has to be held for
const upper = (s) => s && s[0].toUpperCase() + s.slice(1)
// What has been made of a jump so far, as whole flips (a back flip is positive), half spins (positive to the left) and what was
// held for long enough. `off` is whether a flip and a spin went round together, which turns the body on a slant.
export const tally = ({ flip, spin, off, held, kind }) => ({
  ...(kind && kind !== 'ski' && { kind }),
  flips: Math.round(flip.at / (Math.PI * 2)) || 0,
  halves: Math.round(spin.at / Math.PI) || 0,
  way: Math.sign(flip.at), // of the flip that there was no time to finish, too
  off: !!off,
  held: held.filter((h) => h.time > LONG).map((h) => ({ ...h })),
})
// The parts that a jump is made of, in words. A slanted trick is named by all of its half turns together, as skiers do.
export function partsOf({ flips, halves, off, held, rail, kind = 'ski' }) {
  const f = Math.abs(flips),
    h = Math.abs(halves),
    words = []
  if (f && h && off)
    words.push(times(f, fill(flips < 0 ? WORDS.misty : h === 1 ? WORDS.rodeo : WORDS.cork, { n: f * 360 + h * 180 })))
  else {
    if (f) words.push(times(f, flips > 0 ? WORDS.back : WORDS.front))
    if (h) words.push(fill(halves > 0 ? WORDS.left : WORDS.right, { n: h * 180 }))
  }
  if (rail) words.push(fill(rail.across ? TRICKS.rails.across : TRICKS.rails.along, { thing: TRICKS.rails.things[rail.kind] }))
  for (const { shape } of held) words.push(SHAPES_OF[kind][shape].name.toLowerCase())
  return words.map(upper)
}
export const nameOf = (made) => {
  const parts = partsOf(made),
    only = parts.length === 1 && !made.flips && !made.halves && !made.rail && SHAPES_OF[made.kind || 'ski'][made.held[0].shape]
  return only && only.how === 'grab' && !only.name.endsWith('grab') ? fill(TRICKS.grab, { name: only.name }) : upper(parts.join(' + ').toLowerCase())
}
// How many tricks went into one jump, and so how many times over it counts: every flip, the spin, and each thing that was held.
export const MOST = 5
export const timesOf = ({ flips, halves, held }) => Math.max(1, Math.min(MOST, Math.abs(flips) + (halves ? 1 : 0) + held.length))
// What a trick is worth. A longer spin is worth more for each half turn, and a slant more than its two halves.
export function worth(made) {
  const f = Math.abs(made.flips),
    h = Math.abs(made.halves),
    turns = f * (made.flips < 0 ? 120 : 100) + h * (20 + 10 * h),
    held = made.held.reduce((sum, { shape, time }) => sum + SHAPES_OF[made.kind || 'ski'][shape].base + 30 * Math.min(2, time), 0)
  // Skis that lie across a rail are worth more than skis that run along it.
  const rail = made.rail ? made.rail.long * (made.rail.across ? 8 : 5) : 0
  return Math.round(((turns * (f && h && made.off ? 1.3 : 1) + held + rail) * timesOf(made)) / 5) * 5
}
// What is left of it after the landing, because a rough one takes half.
export const pointsOf = (made) => Math.round((worth(made) * (made.landing === 'clean' ? 1 : 0.5)) / 5) * 5

// The list for the players, as data, so that a page can show it. `pad` has the names of the pictures in buttons.js.
const WAYS = {
  '': [],
  forward: ['W'],
  back: ['S'],
  left: ['A'],
  right: ['D'],
  'forward and to the side': ['W', 'A or D'],
  'back and to the side': ['S', 'A or D'],
}
// The same ways for the stick of a pad.
const PUSHED = {
  forward: 'lsUp',
  back: 'lsDown',
  left: 'lsLeft',
  right: 'lsRight',
  'forward and to the side': 'lsUpSide',
  'back and to the side': 'lsDownSide',
}
const row = (id, [name, what], button, way, points) => {
  const stick = TRICKS.stick[way],
    on = {
      turn: ['Space', 'a', BUTTONS.trick],
      grab: ['Shift', 'lb', BUTTONS.grab],
      shape: ['Q', 'b', BUTTONS.shape],
    }[button]
  return {
    ...{ id, name, what, points },
    keys: [on[0], ...WAYS[way]],
    pad: [...(button === 'turn' ? [] : [on[1]]), ...(stick ? [PUSHED[way]] : [])], // the stick of a pad turns them over by itself
    touch: [on[2], ...(stick ? [stick] : [])],
  }
}
export function moves(kind = 'ski') {
  const base = { flips: 0, halves: 0, off: false, held: [] },
    { pages, turns, stick } = TRICKS,
    turn = (id, way, made) => row(id, turns[id], 'turn', way, worth({ ...base, ...made })),
    held = (how) => SHAPES_OF[kind].flatMap((s, i) => (s?.how === how ? [row(`${how}-${i}`, [s.name, s.what], how, s.way, s.base)] : [])),
    [name, what] = turns.switch,
    // No button goes with these two, only the way.
    reach = (id, way) => ({ id, name: TRICKS.reach[id][0], what: TRICKS.reach[id][1], points: '', keys: WAYS[way], pad: [way === 'back' ? 'lt' : 'rt'], touch: [stick[way]] })
  return [
    { ...pages.reach, moves: [reach('far', 'forward'), reach('near', 'back')] },
    {
      ...pages.turns,
      moves: [
        turn('back-flip', 'back', { flips: 1 }),
        turn('front-flip', 'forward', { flips: -1 }),
        turn('spin-left', 'left', { halves: 2 }),
        turn('spin-right', 'right', { halves: 2 }),
        {
          ...{ id: 'switch', name, what, points: worth({ ...base, halves: 1 }) },
          ...{ keys: ['W', 'W'], pad: ['rt', 'rt'], touch: [stick.forward, stick.forward] },
        },
        turn('cork', 'back and to the side', { flips: 1, halves: 2, off: true }),
        turn('misty', 'forward and to the side', { flips: -1, halves: 2, off: true }),
      ],
    },
    { ...pages.grabs, moves: held('grab') },
    { ...pages.shapes, moves: held('shape') },
    { title: pages.points.title, note: fill(pages.points.note, { most: MOST }), moves: [] },
  ]
}
