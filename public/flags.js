// The tenth number that a skier tells their friends says what they are doing, one bit for each thing. All of the bits are named here,
// so that no two things ever take the same one. They are whole numbers and are never rounded or blended.
export const RIDING = 1, // on the chairlift
  FALLEN = 2,
  AIR = 4,
  TUCK = 8,
  QUEUE = 16,
  LEFT = 32,
  RIGHT = 64, // stepping round on the spot, when the number for the poles says how much
  ELSEWHERE = 128, // on one of the rides in rides.js, which knows what the numbers mean
  TRICK = 256, // turning over in the air, when the number for the strides says how far, and back flips are positive
  PHOTO = 2048, // standing still with the camera
  BOARD = 4096, // on a snowboard
  SLEDGE = 8192, // on a sledge
  HIT = 16384, // just knocked down by somebody
  BALL = 32768, // holding a snowball
  OPEN = 262144, // may be knocked over by others right now
  OPENBALL = 524288, // may be hit by a snowball right now
  PLOUGH = 1048576, // going down in a snowplough, and in the air spread out to fly further
  FOOT = 2097152, // walking, with what they ride in their hands
  ROCKETS = 8388608, // wearing the rocket skis
  BLAST = 16777216, // and firing them
  ROPE = 4194304 // going down a wall on a rope. The numbers for how they crouch, lean and roll say where it is tied and how far off the wall they are
// What they ride, by its number in KINDS of loadout.js.
export const kindBits = (kind) => (kind === 1 ? BOARD : kind === 2 ? SLEDGE : 0)
export const kindOf = (flags) => (flags & BOARD ? 1 : flags & SLEDGE ? 2 : 0)
// Above the bits of all of these there is room for 18 more, which do not trouble a game that only looks at the low ones. A look is told
// in three pages of 16 bits, one with each report, again and again. `n` is the number of the page, from 1 to 3, and nothing at all comes
// from a game that does not know them. After them come two bits for the skin, and the last one of all is for a
// woolly hat.
const HIGH = 2 ** 32
export const withPage = (flags, page, n, skin = 0, hat = false) => flags + HIGH * (page + 65536 * (n + 4 * skin + (hat ? 16 : 0)))
export function pageOf(flags) {
  if (!Number.isSafeInteger(flags) || flags < HIGH) return null
  const high = Math.floor(flags / HIGH),
    n = (high >> 16) & 3
  return n ? { n, page: high & 65535, skin: (high >> 18) & 3, hat: !!(high & 0x100000) } : null
}
// Which grab or shape someone holds in the air, from 1 to 15 as SHAPES in tricks.js counts them, and 0 for none. The two low bits
// and the two high ones are not beside each other, because others were given out between them.
export const shapeBits = (n) => ((n & 3) << 9) | ((n & 12) << 14)
export const shapeOf = (flags) => ((flags >> 9) & 3) | ((flags >> 14) & 12)
