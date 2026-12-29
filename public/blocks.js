// Where loose blocks of rock lie. They only lie where the skis do not hold either, so that whatever looks like a rock is one, and
// nothing new has to be bumped into. A place decides about its own block, so everybody in a group sees the same ones.
import { rocky } from './ski.js'
export const PLOT = 24 // metres along the side of a square of ground whose blocks are worked out together
// There are three shapes of them, each with many corners and with few. A place where all is rock, 72 m to every side, has up to
// 360 of one of these six at home. Were there no room for them, some would vanish and come back as you pass.
export const SHAPES = 3,
  MOST = 600
export const shape = ([, , , size, turn]) => (Math.floor(turn * 7) % SHAPES) * 2 + (size < 0.6 ? 1 : 0)
const APART = 3,
  ROW = PLOT / APART
// The blocks of one plot, as [x, y, z, size, turn, how tall for its width, how deep for its width].
export function blocks(world, column, row) {
  const all = []
  for (let j = 0; j < ROW; j++)
    for (let i = 0; i < ROW; i++) {
      const e = Math.sin((column * ROW + i) * 12.9898 + (row * ROW + j) * 78.233) * 43758.5453,
        k = e - Math.floor(e),
        k2 = (k * 971) % 1,
        x = column * PLOT + (i + k) * APART,
        z = row * PLOT + (j + k2) * APART
      if (k2 < 0.2 || world.piste(x, z) > 0.02 || !rocky(world, x, z) || (world.fluted && !world.stone?.(x, z))) continue // no block lies on a wall of snow
      const size = 0.3 + 1.7 * ((k * 313) % 1) ** 2, // most of them are small
        [a, b, c] = world.normal(x, z),
        deep = size * 0.35 // a third of it is under the snow
      all.push([x - a * deep, world.height(x, z) - b * deep, z - c * deep, size, k * 40, 0.6 + 0.4 * k2, 0.75 + 0.4 * k])
    }
  return all
}
// Whether the ground of a whole plot has come, in a place where it is fetched bit by bit.
export const firm = ({ sure }, column, row) =>
  !sure || [0, 1].every((a) => [0, 1].every((b) => sure((column + a) * PLOT, (row + b) * PLOT)))
