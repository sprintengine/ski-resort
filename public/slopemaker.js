// The worker that makes the ground of the test slope, as often as somebody changes it. slope.js knows how. The pictures that stay the same come
// only when they are asked for as well.
import { tracks } from './lines.js'
import { brush, drifts, range } from './maps.js'
import { make } from './slope.js'
import { drawn, HALF, S } from './world.js'
onmessage = ({ data: { set, id, all } }) => {
  const made = make(set),
    icy = made.I,
    trodden = tracks([], { icing: (x, z) => icy[(z + HALF) * S + x + HALF] / 255 }),
    pictures = all && { drifts: drifts(), range: range(), brush: brush() }
  const { H, M, I, NX, NZ, T, B, lane } = made
  postMessage(
    { ...made, id, trodden, pictures, drawn: drawn() },
    [H, M, I, NX, NZ, T, B, lane, trodden, ...Object.values(pictures || {})].map((a) => a.buffer),
  )
}
