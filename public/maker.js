// The worker that makes the first mountain. It hands the page the ground, hears what the village has built on it, and then works
// out the tracks between the trees and the pictures that the painter needs.
import { offPiste, tracks } from './lines.js'
import { brush, carve, drifts, range } from './maps.js'
import { drawn, make, open } from './world.js'
const data = make(),
  { H, M, NX, NZ, T, B, ...rest } = data
// The page gets copies of the maps that are still needed here.
const own = { H: H.slice(), M: M.slice(), NX: NX.slice(), NZ: NZ.slice() }
postMessage(
  { ground: { ...rest, H, M, NX, NZ, T } },
  [H, M, NX, NZ, T].map((a) => a.buffer),
)
const world = open({ ...rest, ...own, T: null, B })
const pictures = { lane: carve(world), drifts: drifts(), range: range(), brush: brush() }
onmessage = ({ data: solids }) => {
  world.solids.push(...solids)
  const lines = offPiste(world),
    trodden = tracks(lines, world)
  postMessage(
    { lines, pictures, trodden, B, drawn: drawn() },
    [...Object.values(pictures), trodden, B].map((a) => a.buffer),
  )
}
