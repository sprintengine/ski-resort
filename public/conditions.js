// What the snow is like today. It follows from the shared clock alone, so friends who ski together have the same snow. Nothing here draws
// or makes a sound. `fresh` is how much new snow lies on everything, and `hard` how far it has frozen, both from 0 to 1.
import { DAY, hourAt, NIGHT } from './clock.js'
import { settings } from './settings.js'
export { freeze } from './frost.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

settings.add({
  id: 'game.snow',
  tab: 'Game',
  label: 'Snow conditions',
  hint: 'They change with the day and the hour. A timed run is always on good snow, so that all times are fair.',
  type: 'choice',
  options: [
    ['auto', 'As they come'],
    ['good', 'Good'],
    ['fresh', 'Fresh snow'],
    ['icy', 'Icy'],
  ],
  default: 'auto',
})
export const SNOW = { good: { fresh: 0, hard: 0 }, fresh: { fresh: 1, hard: 0 }, icy: { fresh: 0, hard: 1 } }

// The three kinds of day, one after another. Late on a fine day the snow that everybody has scraped freezes. A clear cold night after it
// leaves ice until the sun has been on it, and again when the sun has gone. Then it snows, and there is no ice at all on that day.
const DAYS = ['fine', 'cold', 'snowed']
// `day` is added to the day of the clock, so that whoever skis alone, whose clock always begins on the first one, does not always get the same.
export function snowAt(sec, day = 0) {
  const n = Math.floor(sec / (DAY + NIGHT)),
    late = hourAt(sec) < 8, // after midnight it is still the same night
    hour = hourAt(sec) + (late ? 24 : 0),
    kind = (d) => DAYS[(((d + day) % 3) + 3) % 3],
    today = kind(n),
    next = kind(n + 1),
    // The new day comes in while nothing runs, from midnight on.
    dawn = smooth(24, 31, hour),
    fresh = today === 'snowed' ? 1 - smooth(10.5, 13, hour) : 0,
    hard = Math.max(today === 'cold' ? 1 - smooth(10, 12, hour) : 0, today === 'snowed' ? 0 : smooth(15, 17, hour))
  return {
    fresh: fresh + (next === 'snowed' ? dawn : 0),
    hard: hard + ((next === 'cold' ? 1 : 0) - hard) * dawn,
  }
}
export const wordFor = ({ fresh, hard }) => (hard > 0.5 ? 'icy' : fresh > 0.5 ? 'fresh' : 'good')
export const WORDS = { good: 'Good snow', fresh: 'Fresh snow', icy: 'Icy', ice: 'On ice' }

// The snow goes from what it was to what it is so slowly that nobody sees it, unless `now` says that they come from somewhere else.
const SLOW = 1 / 90 // of the way in a second
export function settleTo(snow, to, dt, now = false) {
  for (const k of ['fresh', 'hard']) snow[k] = now ? to[k] : snow[k] + clamp(to[k] - snow[k], -SLOW * dt, SLOW * dt)
  return snow
}
