// What a rider wears and rides: the colours that there are to choose from, how a choice is kept, and how it is sent. Only numbers
// and names, so that the title screen, the game and the tests can all use it.

import { SKIS, WIDE, wide } from './skis.js'
import { CHARACTER } from './text.js'

// The colours of the shop. A saved look and a friend's look only hold the numbers of these, so nothing here may ever be moved or
// changed. Only the last four may still become something else.
export const PALETTE = [
  ['ff5520', 'ember'],
  ['1fa89f', 'teal'],
  ['f7bd22', 'sun'],
  ['e2458f', 'pink'],
  ['3f74ea', 'blue'],
  ['8a50d8', 'violet'],
  ['efe6d8', 'cream'],
  ['74b832', 'green'],
  ['35297c', 'indigo'],
  ['2c4687', 'navy'],
  ['4a2c5c', 'plum'],
  ['b0354a', 'crimson'],
  ['233c6b', 'midnight'],
  ['fff0d8', 'ivory'],
  ['ffd257', 'butter'],
  ['8fe0da', 'mint'],
  ['ff8a3c', 'orange'],
  ['2b9db0', 'lagoon'],
  ['39539f', 'denim'],
  ['d98a2b', 'ochre'],
  ['2a2348', 'ink'],
  ['24222e', 'black'],
  ['6b6f86', 'slate'],
  ['a9b0c4', 'silver'],
  ['2f6b4f', 'forest'],
  ['7a4a32', 'brown'],
  ['c7e34a', 'lime'],
  ['f4a9c4', 'rose'],
  ['9ec7f2', 'ice'],
  ['5f2038', 'wine'],
  ['e0c896', 'sand'],
  ['fbfbff', 'white'],
]
const hexes = PALETTE.map(([hex]) => hex)
// What has a colour of its own, in the order in which a look keeps them.
export const SLOTS = ['coat', 'trousers', 'helmet', 'goggles', 'bag', 'gear', 'boots', 'gloves']
export const KINDS = ['ski', 'board', 'sledge']
// The names of them for the player.
export const KIND_NAMES = CHARACTER.kinds
export const TONES = ['f2c6a4', 'dca37c', 'a86e4a', '6e452f']
// Whoever has not said what their skin is like gets it from their clothes, so that it is the same for everybody who sees them.
const toneOf = (colours) => [0, 1, 0, 2, 1, 3, 0][colours.reduce((n, c, i) => n + c * (i + 3), 0) % 7]
// The kind as a number, whether the right foot is in front, whether there is a bag on the back, a colour for each slot, one of TONES,
// whether they wear a woolly hat instead of a helmet, and which skis they have, by their number in SKIS.
const look = (colours, kind = 0, goofy = false, bag = true, skin = toneOf(colours), hat = false, skis = 0) => ({ kind, goofy, bag, colours, skin, hat, skis })
// Eight looks to begin with. Older versions of the game know nothing but these, by their number.
export const PRESETS = [
  look([0, 8, 13, 16, 1, 2, 20, 18]),
  look([1, 10, 14, 3, 16, 6, 21, 21]),
  look([2, 9, 0, 2, 5, 15, 20, 9]),
  look([3, 8, 13, 28, 17, 16, 31, 13]),
  look([4, 10, 16, 16, 2, 13, 20, 21]),
  look([5, 12, 15, 3, 0, 14, 21, 22]),
  look([6, 11, 1, 16, 18, 3, 25, 25]),
  look([7, 8, 13, 5, 19, 0, 20, 19]),
]

/* ---------- three numbers of 16 bits ---------- */
// Eight colours of 5 bits, 2 bits for the kind, 1 for the foot, 1 for the bag, and 4 that tell whether the rest arrived whole.
const check = (nibbles) => nibbles.reduce((sum, v, i) => sum + v * (i % 2 ? 3 : 1), 5) & 15
const nibblesOf = (bits) => Array.from({ length: 11 }, (_, i) => Number((bits >> BigInt(i * 4)) & 15n))
// The foot only matters on a board. For somebody on skis that bit tells whether they are wide ones.
export function pack({ kind, goofy, bag, colours, skis }) {
  let bits = 0n
  colours.forEach((c, i) => (bits |= BigInt(c) << BigInt(i * 5)))
  bits |= BigInt(kind | ((kind ? goofy : wide(skis)) ? 4 : 0) | (bag ? 8 : 0)) << 40n
  bits |= BigInt(check(nibblesOf(bits))) << 44n
  return [0n, 16n, 32n].map((s) => Number((bits >> s) & 65535n))
}
// The look that three numbers stand for, or null when they are not from one look. There was no room in them for the skin
// and the hat.
export function unpack(pages, skin, hat) {
  if (pages?.length !== 3 || !pages.every((p) => Number.isInteger(p) && p >= 0 && p < 65536)) return null
  const bits = pages.reduce((all, p, i) => all | (BigInt(p) << BigInt(i * 16)), 0n),
    last = Number((bits >> 40n) & 15n)
  if (check(nibblesOf(bits)) !== Number(bits >> 44n) || (last & 3) > 2) return null
  return look(
    SLOTS.map((_, i) => Number((bits >> BigInt(i * 5)) & 31n)),
    last & 3,
    !!(last & 3 && last & 4),
    !!(last & 8),
    skin,
    hat,
    !(last & 3) && last & 4 ? WIDE : 0,
  )
}

/* ---------- colours ---------- */
const parts = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
  hexOf = (rgb) => rgb.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join(''),
  blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  apart = (a, b) => Math.hypot(...a.map((v, i) => (v - b[i]) * [1.6, 2, 1.2][i]))
// The preset that somebody with an old version sees instead. The coat counts most, because it is what you know a person by.
export const nearest = ({ colours }) => {
  const far = PRESETS.map((p) =>
    p.colours.reduce((sum, c, i) => sum + [6, 2, 1, 0.2, 0.6, 0.4, 0.1, 0.1][i] * apart(parts(hexes[c]), parts(hexes[colours[i]])), 0),
  )
  return far.indexOf(Math.min(...far))
}
// Under a dark panel the same cloth is deeper and a little cooler, but never black.
const deeper = (hex, by) => {
    const c = parts(hex),
      grey = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15
    return hexOf(c.map((v, i) => (grey + (v - grey) * 1.12) * by + [0.012, 0, 0.05][i]))
  }
// The colours that a body is painted with. The places in this list are what the corners of body.js hold.
export const DYES = [
  ...['JACKET', 'LEGS', 'HAT', 'SKI', 'PACK', 'TRIM', 'BLACK', 'METAL'],
  ...['LENS', 'YOKE', 'POLE', 'BOOTS', 'GLOVES', 'STRAP', 'SKIN', 'WOOL'],
]
export function dyes({ colours, skin = toneOf(colours) }) {
  const [coat, trousers, helmet, goggles, bag, gear, boots, gloves] = colours.map((c) => hexes[c] ?? c) // or a colour that is not in the shop
  return [
    ...[coat, trousers, helmet, gear, bag],
    ...['332a78', '2a2838', 'd5cfe0'],
    goggles,
    deeper(coat, 0.62),
    ...['cfc6d6', boots, gloves],
    hexOf(blend(parts(goggles).map((v) => v * 0.3), parts('1c1830'), 0.55)),
    TONES[skin],
    helmet, // the same, but knitted
  ]
}
// The presets as colours, for whatever only knows a person by the number of one.
export const OUTFITS = PRESETS.map(dyes)

/* ---------- strangers ---------- */
export const STRANGERS = 64 // how many ways of being dressed there are among them
// How somebody on the mountain is dressed, by a number, and what they have with them when they wait for a lift or ride on one. The
// first eight are the presets. The others take each thing from one of them, so that everybody goes with everybody else, and every
// player sees the same people.
export function stranger(n) {
  if (n < PRESETS.length) return PRESETS[n]
  const from = (slot) => {
    let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(slot + 5, 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    return PRESETS[((h ^ (h >>> 13)) >>> 0) % PRESETS.length]
  }
  const colours = SLOTS.map((_, i) => from(i).colours[i])
  // Nobody wears a coat and trousers that can hardly be told apart.
  if (apart(parts(hexes[colours[0]]), parts(hexes[colours[1]])) < 0.5) colours[1] = 20
  const luck = (n * 37) % 100
  return look(colours, luck < 30 ? 1 : luck < 36 ? 2 : 0, luck % 3 === 0, from(9).colours[0] !== 4)
}

/* ---------- a lucky dip ---------- */
// Colours that go together, by their numbers in the palette, for somebody who does not want to choose each of them. The coat is always
// another one than before.
const BRIGHT = [0, 1, 2, 3, 4, 5, 7, 11, 14, 15, 16, 17, 19, 26, 27, 28],
  DARK = [8, 9, 10, 12, 18, 20, 21, 22, 24, 25, 29],
  LIGHT = [6, 13, 23, 30, 31]
export function surprise(before, random = Math.random) {
  const one = (all) => all[Math.floor(random() * all.length)],
    far = (a, b) => apart(parts(hexes[a]), parts(hexes[b])),
    unlike = (all, ...others) => {
      const fit = all.filter((c) => others.every((o) => far(c, o) > 0.5))
      return one(fit.length ? fit : all)
    },
    coat = unlike(random() < 0.75 ? BRIGHT : [...LIGHT, ...DARK], before[0]),
    second = unlike(BRIGHT, coat), // comes back in more than one place, which is what makes it look chosen
    trousers = unlike(random() < 0.7 ? DARK : [...LIGHT, second], coat),
    quiet = one([...LIGHT, 20, 21])
  return [coat, trousers, one([second, quiet, coat]), unlike(BRIGHT, coat), one([second, trousers]), second, one([20, 21, 22, 31]), one([trousers, quiet, second])]
}

/* ---------- what you chose last time ---------- */
const KEEP = 'look'
const sound = (o) =>
  o &&
  o.v === 1 &&
  [0, 1, 2].includes(o.kind) &&
  Array.isArray(o.colours) &&
  o.colours.length === SLOTS.length &&
  o.colours.every((c) => Number.isInteger(c) && c >= 0 && c < PALETTE.length)
export function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEEP))
    if (sound(o)) return look([...o.colours], o.kind, !!o.goofy, o.bag !== false, TONES[o.skin] ? o.skin : undefined, !!o.hat, SKIS[o.skis] ? o.skis : 0)
  } catch {
    // There is no storage, or something else was in it.
  }
  const p = PRESETS[Math.floor(Math.random() * PRESETS.length)]
  return { ...p, colours: [...p.colours] }
}
export function save({ kind, goofy, bag, colours, skin, hat, skis }) {
  try {
    localStorage.setItem(KEEP, JSON.stringify({ v: 1, kind, goofy, bag, colours, skin, hat: !!hat, skis }))
  } catch {
    // It only lasts until the page is closed.
  }
}
