// Somebody lives in each village that has a painted board, and stands beside it. They bid you welcome and have heard rumours of what is hidden on
// the mountain and has not been found yet. Where they stand is in public/finds/<area>.json, see tools/hosts.js, and errands.js lets them talk.
import { ENDS } from './ends.js'
import { deed } from './deeds.js'
import { fill, HOSTS, TINY } from './text.js'
import { keeperOf, PLACES } from './tiny.js'

const { atan2, hypot, max, round, PI } = Math
const COATS = [19, 6, 11, 16, 24, 5, 31, 4, 29, 18, 12, 2],
  TROUSERS = [10, 18, 9, 21, 22, 6, 27, 25],
  HATS = [11, 4, 31, 16, 22, 1, 24, 14],
  STANDS = [
    ['folded', 'bench'],
    ['hips', 'crate'],
    ['leaning', 'shovel'],
    ['folded', 'crate'],
  ]
// The wind that blows from there, as one of eight. North is where z gets smaller.
export const towards = (dx, dz) => HOSTS.ways[(round((atan2(dx, -dz) / PI) * 4) + 8) % 8]
export const distance = (m) => (m < 950 ? fill(HOSTS.metres, { n: max(1, round(m / 100)) * 100 }) : fill(HOSTS.kilometres, { n: round(m / 500) / 2 }))
// What they say the `n`th time. `hidden` are the discoveries that nobody has made yet.
export function says({ x, z, town }, n, hidden, more, tiny) {
  const rumours = hidden
    .map((s) => ({ s, far: hypot(s.x - x, s.z - z) }))
    .sort((a, b) => a.far - b.far)
    .map(({ s, far }) => fill(HOSTS.rumours[s.sort] || HOSTS.rumour, { far: distance(far), way: towards(s.x - x, s.z - z) }))
  const all = [
    fill(HOSTS.hello, { town }),
    ...(rumours.length ? rumours : [HOSTS.none]),
    ...(tiny ? [fill(TINY.rumour, { far: distance(hypot(tiny[0] - x, tiny[1] - z)), way: towards(tiny[0] - x, tiny[1] - z) })] : []),
    ...(more ? [HOSTS.end] : []),
  ]
  return all[n % all.length]
}
// `finds` are the discoveries of a mountain, `has(id)` says whether one has been made, and `been()` whether the smallest ski area has been found.
export const hostsOf = (area, finds, has, been = () => false) => [
  ...finds
    .filter((f) => f.host?.name)
    .map((f, i) => {
      const seed = [...f.host.name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, i),
        [stance, prop] = STANDS[seed % STANDS.length],
        pick = (list, k) => list[(seed * k + (seed >> 3)) % list.length],
        who = { ...f.host, town: f.name }
      let n = 0
      return {
        ...{ ...f.host, id: `host-${f.id}`, stance, prop, splat: HOSTS.splat[seed % HOSTS.splat.length] },
        look: { kind: 0, goofy: false, bag: false, hat: true, colours: [pick(COATS, 1), pick(TROUSERS, 3), pick(HATS, 5), 20, 1, 2, 25, 13], skin: seed % 4 },
        says() {
          deed('villager')
          return says(
            who,
            n++,
            finds.filter((s) => !s.road && !has(s.id)),
            !!ENDS[area],
            !been() && PLACES[area],
          )
        },
      }
    }),
  ...keeperOf(area),
]
