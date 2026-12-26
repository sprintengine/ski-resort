// How rich the picture is on a phone or a tablet. None of them says how strong it is, so everybody begins low, with a picture that
// moves well, and it gets better while they ski: one ladder, whose steps are a tier from quality.js and how many dots there are to a
// point. Nothing here draws or reads a clock, so that it can be tested by itself. main.js looks every LOOK seconds and does as it says.
export const LADDER = [
  { tier: 'phone', sharp: 0.75 },
  { tier: 'phone', sharp: 0.85 },
  { tier: 'phone', sharp: 1 },
  { tier: 'phone', sharp: 1.25 },
  { tier: 'low', sharp: 1.25 },
  { tier: 'low', sharp: 1.5 },
  { tier: 'medium', sharp: 1.5 },
  { tier: 'medium', sharp: 1.75 },
]
const step = (tier, sharp) => LADDER.findIndex((s) => s.tier === tier && s.sharp === sharp),
  FIRST = step('phone', 1), // where a device begins that nobody knows yet
  STRONG = step('low', 1.25), // and one that drew its first pictures in no time
  WEAK = step('phone', 0.85),
  SAFE = step('low', 1.5) // the most for a browser that has once thrown the page out
export const DOTS = 1.6e6 // the most dots on any of them. A big tablet would need more memory than there is.
const CALM = 5, // good looks in a row before a step up
  EARLY = 20, // seconds in which one bad look is enough for a step down
  SETTLED = 60, // seconds after which a step counts as the right one
  WARM = 300, // seconds of play after which a device may have become hot
  SLOW = 0.03 // seconds. Anything that takes longer than this cannot wait for a good moment.

// `kept` is what was written down the last time: the step that held, and the highest that is allowed since the page was thrown out.
// It begins one step below what held, because a device that comes out of a pocket is not at its best.
export function begin(kept) {
  const top = Number.isInteger(kept?.top) ? clamp(kept.top) : LADDER.length - 1
  return {
    at: Math.min(top, Number.isInteger(kept?.held) ? clamp(kept.held - 1) : FIRST),
    top,
    time: 0, // seconds of play
    since: 0, // how many of them on this step
    calm: 0,
    bad: 0,
    tried: false, // whether the last step was one up, and has not proved itself yet
    fails: {}, // how often each step was too much
    best: {}, // the shortest frames of each step while the device was cool
    half: false, // the screen only shows 30 pictures a second, as an iPhone does to save its battery
    held: Number.isInteger(kept?.held) ? clamp(kept.held) : null,
    hot: false,
  }
}
const clamp = (i) => Math.max(0, Math.min(LADDER.length - 1, i))
// The first pictures of a new device say a little already. `ms` is how long one took, all of it.
export const probed = (s, ms) => ({ ...s, at: Math.min(s.top, ms <= 6 ? STRONG : ms > 14 ? WEAK : s.at) })
// The browser threw the page out in the middle of play, which is what an iPhone does when a page wants too much memory.
export const thrown = (kept) => ({ ...kept, held: Math.min(kept?.held ?? FIRST + 1, FIRST + 1), top: SAFE })
// The graphics card was taken away. One tier less may be enough to keep it.
export function lost(s) {
  const { tier } = LADDER[s.at],
    first = LADDER.findIndex((l) => l.tier === tier),
    at = Math.max(0, first - 1)
  return { ...s, at, top: Math.max(at, first - 1), since: 0, calm: 0, bad: 0, tried: false }
}

// What comes after a look. `gap` is the seconds between two frames, on average, over the `dt` seconds since the last look, and `limit`
// the most frames in a second that the player allows. `quiet` says that the skier sits on a lift, lies in the snow or is in a menu, so
// nobody sees the mountain change. `cost()` gives the seconds that one picture really takes, which is a hitch, so it is hardly ever asked.
export function look(s, { gap, dt, limit = 60, quiet = false, cost }) {
  const time = s.time + dt,
    since = s.since + dt,
    due = 1 / Math.min(limit || 60, s.half ? 30 : 60),
    now = { ...s, time, since },
    known = s.best[s.at],
    may = (to) => quiet || LADDER[to].tier === LADDER[s.at].tier,
    go = (to, more) => ({ ...now, at: to, since: 0, calm: 0, bad: 0, tried: to > s.at, ...more })
  if (s.half && gap < 0.025) return { ...now, half: false, calm: 0 } // the battery is on its cable again
  if (time < 60 && !(known < gap)) now.best = { ...s.best, [s.at]: gap }
  if (since >= SETTLED) Object.assign(now, { held: s.at, tried: false })
  // The same step has become slower and slower.
  if (time > WARM && since > SETTLED && gap > known * 1.25 && gap > due * 1.15 && s.at > 0) {
    if (may(s.at - 1) || gap > SLOW) return go(s.at - 1, { top: s.at - 1, hot: true })
  }
  if (gap > due * 1.3) {
    const bad = s.bad + 1
    // Thirty a second, evenly: either the card is slow, or the screen does not show more.
    if (!s.half && bad === 1 && Math.abs(gap - 1 / 30) < 0.002 && cost && cost() < 0.015) return { ...now, half: true, bad: 0, calm: 0 }
    now.bad = bad
    now.calm = 0
    if (s.at === 0 || bad < (time < EARLY || s.tried ? 1 : 2)) return now
    if (!may(s.at - 1) && gap < SLOW) return now
    return go(s.at - 1, s.tried ? { fails: { ...s.fails, [s.at]: (s.fails[s.at] || 0) + 1 } } : {})
  }
  now.bad = 0
  now.calm = gap < due * 1.1 ? s.calm + 1 : 0
  const up = s.at + 1,
    failed = s.fails[up] || 0
  if (up <= s.top && failed < 2 && now.calm >= CALM * (1 + failed * 2) && time > 8 && may(up)) return go(up)
  return now
}

// What is remembered of a device. `running` is there for as long as the game can be seen, so whoever finds it at the start knows how
// the last time ended.
const KEY = 'device',
  LONG = 14 * 864e5 // after this many milliseconds it may try everything again
export function load(store, now) {
  try {
    const { v, held, top, at, running } = JSON.parse(store.getItem(KEY))
    if (v !== 1) return null
    const kept = { held: held ?? undefined, ...(top !== undefined && now - at < LONG ? { top, at } : {}) }
    return running ? { ...thrown(kept), at: now } : kept
  } catch {
    return null // nothing has been kept, or it cannot be read
  }
}
export function save(store, s, running, at) {
  try {
    store.setItem(
      KEY,
      JSON.stringify({ v: 1, held: s.held ?? undefined, ...(s.top < LADDER.length - 1 && at ? { top: s.top, at } : {}), running }),
    )
  } catch {} // a private window may not remember anything
}
