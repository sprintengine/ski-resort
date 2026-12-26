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
  PLOUGH = 1048576 // going down in a snowplough
// Which grab or shape someone holds in the air, from 1 to 15 as SHAPES in tricks.js counts them, and 0 for none. The two low bits
// and the two high ones are not beside each other, because others were given out between them.
export const shapeBits = (n) => ((n & 3) << 9) | ((n & 12) << 14)
export const shapeOf = (flags) => ((flags >> 9) & 3) | ((flags >> 14) & 12)
