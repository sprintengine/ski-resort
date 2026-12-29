// Where the ground is painted as bare rock, for whoever skis over it. The painter decides that for each stroke, from how steep the ground
// is and from the blotches of the wind, and lets snow lie in some of the gullies. This is the same sum, so that whatever looks like rock is
// rock: `bare`, `wall`, `face` and `lying` in paint.js have to be the same as here.
import { TILE } from './maps.js'
const { abs, floor, hypot, max, min, sqrt } = Math
const N = 512 // dots along one side of the picture of the wind
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// `drifts` is the picture that maps.js makes, and `walls` says whether steep rock has gullies that hang down it, which only real mountains have.
// Where satellites have seen what is `bare`, that counts and not the steepness, but no snow stays on a cliff.
// `fluted` is [x, z, from, to]: round that place snow sticks to the steepest wall, as it does under the top of Everest, up to `from` metres away, and from
// `to` metres on it is as everywhere else.
export function stone({ height, normal, piste, road, bare, fluted }, drifts, walls) {
  // One of the four numbers of that picture, from 0 to 1. It repeats for ever.
  const read = (u, v, k) => {
    u = u * N - 0.5
    v = v * N - 0.5
    const i = floor(u),
      j = floor(v),
      [s, t] = [u - i, v - j],
      at = (a, b) => drifts[((((j + b) & (N - 1)) * N + ((i + a) & (N - 1))) << 2) + k]
    return ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t) / 255
  }
  return (x, z) => {
    const [a, up, b] = normal(x, z)
    const seen = bare ? bare(x, z) / 255 : 0
    if (bare ? seen < 0.2 && up > 0.6 : up > 0.82) return false // no blotch makes rock of that
    const off = 1 - piste(x, z)
    if (off < 0.5 || road?.(x, z) > 0.5) return false
    const [far, near] = [read(x / 431, z / 431, 3) - 0.5, read(x / TILE, z / TILE, 3) - 0.5],
      much = off * (bare ? max(smooth(0.4, 0.56, seen + far * 0.12 + near * 0.24), smooth(0.47, 0.53, 1 - up) * (fluted ? smooth(fluted[2], fluted[3], hypot(x - fluted[0], z - fluted[1])) : 1)) : smooth(0.26, 0.31, 1 - up + far * 0.12 + near * 0.09))
    if (much < 0.5) return false
    const y = height(x, z),
      steep = walls ? smooth(0.3, 0.55, 1 - up) : 0
    let k = read((x + z * 0.4) / 70, (y * 0.7) / 70, 2)
    if (steep) {
      const f = abs(a) / max(0.01, abs(a) + abs(b)),
        hangs = read((z + 31) / 90, (y * 0.13) / 90, 2) * f + read(x / 90, (y * 0.13) / 90, 2) * (1 - f)
      k += (hangs - k) * steep - 0.13 * steep
    }
    return much * (1 - 0.85 * smooth(0.55, 0.6, k)) > 0.5
  }
}
