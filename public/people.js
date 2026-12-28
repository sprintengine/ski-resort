// The people who are always there: where they stand and how they are dressed. They are in the same place all day and for
// everybody, so nothing about them is ever sent. The height of the ground comes from the world, and jobs.js has what they ask for.
// Another one is one more entry here, and a test looks whether they stand on snow, clear of the houses, the queues and the runs.

import { PEOPLE as TEXT, TALK } from './text.js'

// Colours by their numbers in the palette of loadout.js: coat, trousers, hat, goggles, bag, gear, boots and gloves.
const dressed = (colours, skin, more = {}) => ({ kind: 0, goofy: false, bag: false, colours, skin, ...more })
// `yaw` is the way that they look when nobody is there. `stance` is how they stand, and `prop` what stands beside them, both in
// folk.js. Nothing knocks them over, and `splat` is what they say to whoever throws a snowball at them.
// Whoever has a `stove` lets you wait there for the light. Whoever has no woolly `hat` wears a
// helmet.
const LIST = {
  wengen: [
    {
      ...{ id: 'lotti', x: -434, z: -1446, yaw: 0.4, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 0, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'ueli', x: -2121, z: -373, yaw: 0.9, stance: 'hips', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 1, { hat: true }),
    },
    {
      ...{ id: 'vreni', x: -3420, z: -3812, yaw: 0.15, stance: 'wide', prop: 'cones' },
      look: dressed([11, 9, 31, 16, 1, 2, 20, 31], 2),
    },
    {
      ...{ id: 'beat', x: -1413, z: -2050, yaw: 0, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 1, { bag: true }),
    },
    {
      ...{ id: 'sepp', x: -1968, z: -4502, yaw: 1.55, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
    },
    {
      ...{ id: 'nora', x: -8412, z: 1186, yaw: 1.5, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 3, { hat: true }),
    },
    {
      ...{ id: 'kathi', x: -10072, z: 1691, yaw: 1.08, stance: 'folded', prop: 'crate' },
      look: dressed([31, 10, 24, 20, 1, 2, 25, 11], 2, { hat: true }),
    },
  ],
  stanton: [
    {
      ...{ id: 'resi', x: 1560, z: 572, yaw: 1.2, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 1, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'toni', x: 594, z: -1653, yaw: 2.4, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
    },
    {
      ...{ id: 'burgi', x: 4990, z: 480, yaw: 0.6, stance: 'wide', prop: 'cones' },
      look: dressed([16, 9, 31, 16, 1, 2, 20, 31], 2),
    },
    {
      ...{ id: 'alois', x: 4780, z: 3824, yaw: -0.8, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
    },
    {
      ...{ id: 'magda', x: 749, z: 1318, yaw: 0.3, stance: 'folded', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 3, { hat: true }),
    },
    {
      ...{ id: 'jakob', x: -3225, z: -3423, yaw: 2.2, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 2, { hat: true }),
    },
  ],
  whistler: [
    {
      ...{ id: 'joyce', x: -1111, z: 1118, yaw: -2.3, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([4, 10, 11, 20, 1, 2, 25, 13], 1, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'gord', x: -1843, z: 2280, yaw: -1.3, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
    },
    {
      ...{ id: 'priya', x: -1173, z: -3902, yaw: 0.6, stance: 'wide', prop: 'cones' },
      look: dressed([31, 9, 16, 16, 1, 2, 20, 31], 4),
    },
    {
      ...{ id: 'luc', x: 3410, z: -1345, yaw: -1.6, stance: 'leaning', prop: 'shovel' },
      look: dressed([6, 22, 24, 20, 1, 2, 21, 25], 2, { hat: true }),
    },
    {
      ...{ id: 'doug', x: -4058, z: -1556, yaw: 1.3, stance: 'folded', prop: 'crate' },
      look: dressed([24, 18, 4, 20, 1, 2, 25, 22], 0, { hat: true }),
    },
    {
      ...{ id: 'louise', x: -587, z: 3731, yaw: 0.6, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 3, { hat: true }),
    },
  ],
  valleys: [
    {
      ...{ id: 'odile', x: 1902, z: -4995, yaw: -0.6, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 2, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'etienne', x: -2501, z: 8210, yaw: 2.2, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
    },
    {
      ...{ id: 'fernand', x: -1120, z: 4676, yaw: -0.95, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 1, { hat: true }),
    },
    {
      ...{ id: 'margaux', x: 3740, z: -8614, yaw: 0.8, stance: 'wide', prop: 'cones' },
      look: dressed([16, 9, 31, 16, 1, 2, 20, 31], 3),
    },
    {
      ...{ id: 'colette', x: -6414, z: -4822, yaw: 2.7, stance: 'folded', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 0, { hat: true }),
    },
    {
      ...{ id: 'basile', x: 1636, z: 1064, yaw: 0.2, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 1, { hat: true }),
    },
  ],
  davos: [
    {
      ...{ id: 'ursina', x: -1321, z: -2834, yaw: 0.84, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([24, 10, 14, 20, 1, 2, 25, 13], 2, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'reto', x: -3490, z: -1112, yaw: -2.81, stance: 'hips', prop: 'crate' },
      look: dressed([17, 12, 28, 2, 21, 2, 21, 21], 0, { bag: true }),
    },
    {
      ...{ id: 'menga', x: -1316, z: 3791, yaw: -2.22, stance: 'leaning', prop: 'shovel' },
      look: dressed([28, 9, 11, 20, 1, 2, 20, 31], 1, { hat: true }),
    },
    {
      ...{ id: 'balz', x: -1953, z: 2554, yaw: -1.99, stance: 'folded', prop: 'crate' },
      look: dressed([7, 25, 24, 20, 1, 2, 25, 19], 0, { hat: true }),
    },
    {
      ...{ id: 'flurina', x: 1669, z: -8689, yaw: 2.59, stance: 'wide', prop: 'cones' },
      look: dressed([16, 21, 8, 2, 1, 2, 21, 0], 3, { hat: true }),
    },
    {
      ...{ id: 'lieni', x: -1843, z: 10564, yaw: -0.48, stance: 'hips', prop: 'bench' },
      look: dressed([29, 22, 30, 20, 1, 2, 25, 25], 1, { hat: true }),
    },
  ],
  home: [
    {
      ...{ id: 'ida', x: 33, z: -831, yaw: 0.2, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([1, 10, 11, 20, 1, 2, 25, 13], 2, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'karl', x: -88, z: 848, yaw: 2.9, stance: 'leaning', prop: 'shovel' },
      look: dressed([0, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
    },
  ],
  mayrhofen: [
    {
      ...{ id: 'zenzi', x: 555, z: 321, yaw: 0, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([12, 31, 14, 20, 1, 2, 25, 6], 1, { hat: true }),
      hour: [15.9, 17.2],
    },
    {
      ...{ id: 'wastl', x: 1238, z: -1346, yaw: -0.75, stance: 'hips', prop: 'cones' },
      look: dressed([16, 27, 28, 2, 1, 2, 21, 27], 2, { hat: true }),
    },
    {
      ...{ id: 'rosina', x: -2286, z: -2267, yaw: 1.4, stance: 'leaning', prop: 'shovel' },
      look: dressed([29, 24, 11, 16, 1, 2, 25, 30], 3, { hat: true }),
    },
    {
      ...{ id: 'nandl', x: -4872, z: 1929, yaw: 2.36, stance: 'wide', prop: 'crate' },
      look: dressed([2, 9, 9, 20, 1, 2, 21, 2], 0, { hat: true }),
    },
    {
      ...{ id: 'hias', x: 5228, z: 103, yaw: -0.75, stance: 'folded', prop: 'crate' },
      look: dressed([18, 20, 0, 20, 1, 2, 21, 27], 1, { hat: true }),
    },
    {
      ...{ id: 'luis', x: 6208, z: 3865, yaw: -2.1, stance: 'wide', prop: 'bench' },
      look: dressed([24, 25, 19, 20, 1, 2, 25, 19], 2, { hat: true }),
    },
  ],
}
// With their names and what they say, which are in text.js.
export const PEOPLE = Object.fromEntries(
  Object.entries(LIST).map(([area, list]) => [
    area,
    list.map(({ hour, ...who }) => {
      const { evening, ...words } = TEXT[who.id]
      return { ...who, ...words, ...(hour && { hour: [...hour, evening] }) }
    }),
  ]),
)
export const peopleOf = (area) => PEOPLE[area] || []
// What they say to somebody who stops: whatever goes with the hour, or one line after the other.
export const greeting = (who, hour, n) => (who.hour && hour >= who.hour[0] && hour < who.hour[1] ? who.hour[2] : who.hello[n % who.hello.length])

/* ---------- the stove ---------- */
// The hours that are worth waiting for, a little after the first light and before the last.
const LIGHTS = [
  { hour: 8.08, text: TALK.morning },
  { hour: 16.08, text: TALK.evening },
]
// The next of them, with how many seconds of the game's clock it is away. `hourAt` is the one in clock.js.
export function nextLight(sec, hourAt) {
  const long = (light) => {
    // The day is one straight stretch and so is the night, so a coarse look finds the hour, and a finer one the second.
    const to = (from, step) => {
      for (let s = from, was = hourAt(from); ; s += step) {
        const h = hourAt(s + step)
        if (was < light.hour && h >= light.hour && h - was < 1) return s
        was = h
      }
    }
    return to(to(sec, 10), 0.25) + 0.25 - sec
  }
  // What is almost there already is not worth sitting down for.
  return LIGHTS.map((l) => ({ ...l, wait: long(l) })).sort((a, b) => a.wait - b.wait).find((l) => l.wait > 60)
}
