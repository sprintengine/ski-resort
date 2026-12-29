// The places of an area that have to stay clear although no map shows them, for tools/woods.py: where people, pubs and animals stand, where
// something is hidden, where you begin or are set down, and the walks through a wood. It prints a list of [x, z, metres].
//   node tools/spots.js <area>
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { CHALLENGES } from '../public/challenges.js'
import { HIDDEN } from '../public/hidden.js'
import { JOBS } from '../public/jobs.js'
import { PEOPLE } from '../public/people.js'
import { PUBS } from '../public/pubs.js'
import { HERDS } from '../public/wildlife.js'

// Ways that people have to go on foot, which are on no list of the game.
export const WALKS = {
  // The Schatzalp has a railway of its own, which begins in a street between two stations, and no run comes down to it. It is reached from the
  // run to Davos Dorf, through the wood and the gardens. The other way is over the meadow to the foot of a drag lift.
  davos: [
    [[-914, 1618], [-902, 1978], [-902, 2140], [-1202, 2464], [-1256, 2512], [-1232, 2542], [-1310, 2614], [-1340, 2626], [-1364, 2686], [-1394, 2716], [-1394, 2752], [-1466, 2806], [-1484, 2902], [-1496, 2926], [-1480, 2940], [-1456, 2940], [-1446, 2958], [-1451, 2967], [-1472, 2986]], // prettier-ignore
    [[542, -2798], [290, -2593]], // prettier-ignore
  ],
}
// Everything in a list that has an x and a z, however deep it is.
const within = (o) => (o && typeof o === 'object' ? [...(Number.isFinite(o.x) && Number.isFinite(o.z) ? [o] : []), ...Object.values(o).flatMap(within)] : [])

export async function spots(id) {
  const drops = await import(`../public/drops/${id}.js`),
    lists = [
      [AREAS.find((a) => a.id === id).starts, 25],
      [Object.values(drops), 25],
      [PUBS[id], 14],
      [PEOPLE[id], 12],
      [HIDDEN[id], 10],
      [JOBS[id], 12],
      [CHALLENGES[id], 12],
      [HERDS[id], 30],
    ],
    walks = (WALKS[id] || []).flatMap((walk) =>
      walk.slice(1).flatMap(([u, v], i) => {
        const [x, z] = walk[i],
          n = Math.ceil(Math.hypot(u - x, v - z) / 3)
        return Array.from({ length: n + 1 }, (_, k) => [x + ((u - x) * k) / n, z + ((v - z) * k) / n, 5])
      }),
    )
  return [...lists.flatMap(([list, r]) => within(list).map(({ x, z }) => [x, z, r])), ...walks]
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await spots(process.argv[2])))
