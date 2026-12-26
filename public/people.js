// The people who are always there: where they stand, how they are dressed and what they say. They are in the same place all day and for
// everybody, so nothing about them is ever sent. The height of the ground comes from the world, and jobs.js has what they ask for.
// Another one is one more entry here, and a test looks whether they stand on snow, clear of the houses, the queues and the runs.

// Colours by their numbers in the palette of loadout.js: coat, trousers, hat, goggles, bag, gear, boots and gloves.
const dressed = (colours, skin, more = {}) => ({ kind: 0, goofy: false, bag: false, colours, skin, ...more })
// `yaw` is the way that they look when nobody is there. `stance` is how they stand, and `prop` what stands beside them, both in
// folk.js. Nothing knocks them over, and `splat` is what they say to whoever throws a snowball at them.
// Whoever has a `stove` lets you wait there for the light. Whoever has no woolly `hat` wears a
// helmet.
export const PEOPLE = {
  wengen: [
    {
      ...{ id: 'lotti', name: 'Lotti', at: 'Kleine Scheidegg', x: -434, z: -1446, yaw: 0.4, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 0, { hat: true }),
      hello: ['Mind the step, it is icy.', 'Soup is at twelve.'],
      splat: 'I have had worse from the roof.',
      hour: [15.9, 17.2, 'Look up. The Eiger does this every evening.'],
    },
    {
      ...{ id: 'ueli', name: 'Ueli', at: 'Wengernalp', x: -2121, z: -373, yaw: 0.9, stance: 'hips', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 1, { hat: true }),
      hello: ['You can hear the ice fall on the Jungfrau, if you stand still.', 'The train is on time. It always is.'],
      splat: 'Missed the train, then.',
    },
    {
      ...{ id: 'vreni', name: 'Vreni', at: 'Wengen', x: -3420, z: -3812, yaw: 0.15, stance: 'wide', prop: 'cones' },
      look: dressed([11, 9, 31, 16, 1, 2, 20, 31], 2),
      hello: ['Bend your knees. Everybody forgets.', 'The little ones have no poles. They do not know that it is hard.'],
      splat: 'And now with bent knees.',
    },
    {
      ...{ id: 'beat', name: 'Beat', at: 'the Lauberhorn', x: -1407, z: -2048, yaw: 0, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 1, { bag: true }),
      hello: ['Wind from the west. It will turn.', 'Down there is the start house. They go off it at a run.'],
      splat: 'That one had the wind behind it.',
    },
    {
      ...{ id: 'sepp', name: 'Sepp', at: 'Männlichen', x: -1968, z: -4502, yaw: 1.55, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
      hello: ['Hold on to the bar.', 'From here you see three valleys.'],
      splat: 'Now I have to shovel that as well.',
    },
    {
      ...{ id: 'nora', name: 'Nora', at: 'Birg', x: -8412, z: 1186, yaw: 1.5, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 3, { hat: true }),
      hello: ['White is never white. Look.', 'The shadows are blue until noon.'],
      splat: 'Good. A little more white, there.',
    },
  ],
  home: [
    {
      ...{ id: 'ida', name: 'Ida', at: 'the top', x: 33, z: -831, yaw: 0.2, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([1, 10, 11, 20, 1, 2, 25, 13], 2, { hat: true }),
      hello: ['The top is always colder than you packed for.', 'Watercolour is lovely before ten.'],
      splat: 'You will want that hand warm again for the soup.',
      hour: [15.9, 17.2, 'The last sun is on the mountains. It is worth standing still for.'],
    },
    {
      ...{ id: 'karl', name: 'Karl', at: 'the foot of the lift', x: -88, z: 848, yaw: 2.9, stance: 'leaning', prop: 'shovel' },
      look: dressed([0, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
      hello: ['One chair every few seconds, all day.', 'I have never been up. Somebody has to be down here.'],
      splat: 'One every few seconds, please. Not two.',
    },
  ],
}
export const peopleOf = (area) => PEOPLE[area] || []
// What they say to somebody who stops: whatever goes with the hour, or one line after the other.
export const greeting = (who, hour, n) => (who.hour && hour >= who.hour[0] && hour < who.hour[1] ? who.hour[2] : who.hello[n % who.hello.length])

/* ---------- the stove ---------- */
// The hours that are worth waiting for, a little after the first light and before the last.
const LIGHTS = [
  { hour: 8.08, text: 'Wait for first light' },
  { hour: 16.08, text: 'Wait for the evening light' },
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
