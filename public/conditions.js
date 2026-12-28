// What the snow is like today. It follows from the shared clock alone, so friends who ski together have the same snow. Nothing here draws
// or makes a sound. `fresh` is how much new snow lies on everything, `hard` how far it has frozen, and `soft` how far the sun has melted it, all from 0 to 1.
import { DAY, hourAt, NIGHT } from './clock.js'
import { settings } from './settings.js'
export { freeze } from './frost.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

settings.add({
  id: 'game.snow',
  tab: 'Game',
  label: 'Snow conditions',
  hint: 'Timed runs always have good snow, so that every time is fair.',
  type: 'choice',
  options: [
    ['auto', 'Changes by itself'],
    ['good', 'Good snow'],
    ['fresh', 'Fresh snow'],
    ['soft', 'Soft snow'],
    ['icy', 'Icy snow'],
  ],
  default: 'auto',
})
export const SNOW = { good: { fresh: 0, hard: 0, soft: 0 }, fresh: { fresh: 1, hard: 0, soft: 0 }, soft: { fresh: 0, hard: 0, soft: 1 }, icy: { fresh: 0, hard: 1, soft: 0 } }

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
  }
}
export const wordFor = ({ fresh, hard, soft }) => (hard > 0.5 ? 'icy' : fresh > 0.5 ? 'fresh' : soft > 0.5 ? 'soft' : 'good')
export const WORDS = { good: 'Good snow', fresh: 'Fresh snow', soft: 'Soft snow', icy: 'Icy', ice: 'On ice' }

// The snow goes from what it was to what it is so slowly that nobody sees it, unless `now` says that they come from somewhere else.
const SLOW = 1 / 90 // of the way in a second
export function settleTo(snow, to, dt, now = false) {
  for (const k of ['fresh', 'hard', 'soft']) snow[k] = now ? to[k] : snow[k] + clamp(to[k] - snow[k], -SLOW * dt, SLOW * dt)
  return snow
}
