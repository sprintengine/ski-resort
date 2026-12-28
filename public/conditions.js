// What the snow is like today. It follows from the shared clock alone, so friends who ski together have the same snow. Nothing here draws
// or makes a sound. `fresh` is how much new snow lies on everything, `hard` how far it has frozen, and `soft` how far the sun has melted it to slush. `skied`
// is how much the runs have been skied since they were groomed. All of them go from 0 to 1.
import { DAY, hourAt, NIGHT } from './clock.js'
import { settings } from './settings.js'
import { SNOW as WORDS } from './text.js'
export { freeze, thaw } from './frost.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

settings.add({
  id: 'game.snow',
  tab: 'Game',
  type: 'choice',
  options: ['auto', 'good', 'groomed', 'skied', 'fresh', 'soft', 'icy'],
  default: 'auto',
})
// Those that do not say how much the runs have been skied leave that to the hour.
export const SNOW = {
  good: { fresh: 0, hard: 0, soft: 0 },
  groomed: { fresh: 0, hard: 0, soft: 0, skied: 0 },
  skied: { fresh: 0, hard: 0, soft: 0, skied: 1 },
  fresh: { fresh: 1, hard: 0, soft: 0, skied: 0.06 },
  soft: { fresh: 0, hard: 0, soft: 1 },
  icy: { fresh: 0, hard: 1, soft: 0 },
}
// The tracks of a day come between these hours, see worn.js, and the groomers and the new snow take them away at night. The hour of a state
// is the one at which the runs look like that.
export const FIRST = 8.2,
  LAST = 16.6
export const skiedAt = (hour) => clamp((hour - FIRST) / (LAST - FIRST), 0, 1) ** 1.25 * (1 - smooth(25, 29.5, hour)),
  hourOf = (skied) => FIRST + (LAST - FIRST) * skied ** 0.8
// How deep a groomed run gives way under a ski, in metres. It is hard when the groomer has just been there, and loose once many have skied it.
export const gives = ({ hard = 0, soft = 0, skied = 0 }) => (0.007 + 0.007 * skied) * (1 - 0.5 * hard) + 0.012 * soft

// Ice comes from snow that has melted and frozen again. On a mild day the sun softens the snow around noon, and what has melted freezes from
// late in the afternoon on. It is hardest by the next morning, until the sun has been on it. A day that stays cold melts next to nothing, so
// little of it turns to ice, and new snow covers all of it. The days come one after another.
const DAYS = ['mild', 'mild', 'cold', 'snowed'],
  FREEZES = { mild: 1, cold: 0.45, snowed: 0 } // how hard the snow of a day is once the night has come
// `day` is added to the day of the clock, so that whoever skis alone, whose clock always begins on the first one, does not always get the same.
export function snowAt(sec, day = 0) {
  const n = Math.floor(sec / (DAY + NIGHT)),
    late = hourAt(sec) < 8, // after midnight it is still the same night
    hour = hourAt(sec) + (late ? 24 : 0),
    kind = (d) => DAYS[(((d + day) % DAYS.length) + DAYS.length) % DAYS.length],
    [last, today, next] = [n - 1, n, n + 1].map(kind),
    dawn = next === 'snowed' ? smooth(24, 31, hour) : 0, // it snows while nothing runs, from midnight on
    evening = smooth(15.5, 18, hour)
  return {
    fresh: (today === 'snowed' ? 1 - smooth(10.5, 13, hour) : 0) + dawn,
    hard: Math.max(today === 'snowed' ? 0 : FREEZES[last] * (1 - smooth(9, 11, hour)), FREEZES[today] * evening) * (1 - dawn),
    soft: today === 'mild' ? smooth(11, 13, hour) * (1 - smooth(14.5, 16, hour)) : 0,
    skied: skiedAt(hour),
  }
}
export const wordFor = ({ fresh, hard, soft, skied = 0.5 }) =>
  hard > 0.5 ? 'icy' : fresh > 0.5 ? 'fresh' : soft > 0.5 ? 'soft' : skied > 0.7 ? 'skied' : skied < 0.12 ? 'groomed' : 'good'
export { WORDS }

// The snow goes from what it was to what it is so slowly that nobody sees it, unless `now` says that they come from somewhere else.
const SLOW = 1 / 90 // of the way in a second
export function settleTo(snow, to, dt, now = false) {
  for (const k of ['fresh', 'hard', 'soft', 'skied']) snow[k] = now ? to[k] : snow[k] + clamp(to[k] - snow[k], -SLOW * dt, SLOW * dt)
  return snow
}
