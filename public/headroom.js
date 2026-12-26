// How rich the picture is on a phone or a tablet. None of them says how strong it is, so everybody begins low, with a picture that
// moves well, and it gets better while they ski: one ladder, whose steps are a tier from quality.js and how many dots there are to a
// point. Nothing here draws or reads a clock, so that it can be tested by itself. main.js looks every LOOK seconds and does as it says.
export const LADDER = [
  { tier: 'phone', sharp: 1 }, // with fewer dots than this everything looks blurred, the skier too
  { tier: 'phone', sharp: 1.25 },
  { tier: 'phone', sharp: 1.5 },
  { tier: 'phone', sharp: 1.75 },
  { tier: 'hand', sharp: 1.75 },
  { tier: 'low', sharp: 1.75 },
  { tier: 'low', sharp: 2 },
  { tier: 'medium', sharp: 2 },
  { tier: 'medium', sharp: 2.25 },
]
const step = (tier, sharp) => LADDER.findIndex((s) => s.tier === tier && s.sharp === sharp),
  FIRST = step('phone', 1.5), // where a device begins that nobody knows yet
  STRONG = step('low', 1.75), // and one that drew its first pictures in no time
  WEAK = step('phone', 1.25),
  SAFE = step('low', 2) // the most for a browser that has once thrown the page out
export const PLAINEST = step('hand', 1.75) // the first step that is not on the plainest tier
export const DOTS = 2.4e6 // the most dots on any of them. A big tablet would need more memory than there is.
const CALM = 5, // good looks in a row before a step up
  EARLY = 20, // seconds in which one bad look is enough for a step down
  SETTLED = 60, // seconds after which a step counts as the right one
  AGAIN = 300, // seconds before a step that was too much twice gets another try, and twice as long after each one more
  WARM = 300, // seconds of play after which a device may have become hot
  SLOW = 0.03 // seconds. Anything that takes longer than this cannot wait for a good moment.

// `kept` is what was written down the last time: the step that held, and the highest that is allowed since the page was thrown out.
// It begins one step below what held, because a device that comes out of a pocket is not at its best.
export function begin(kept) {
  const top = Number.isInteger(kept?.top) ? clamp(kept.top) : LADDER.length - 1
  return {
    at: Math.min(top, Number.isInteger(kept?.held) ? clamp(kept.held - 1) : FIRST),
    top,
    cap: top, // what is written down of that. Heat only counts for today.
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
// The browser threw the page out in the middle of play, which is what an iPhone does when a page wants too much memory. If it does so
// again, less is allowed each time.
export const thrown = (kept) => ({
  ...kept,
  held: Math.min(kept?.held ?? FIRST + 1, FIRST + 1),
  top: Math.min(SAFE, Math.max(FIRST, (kept?.top ?? SAFE + 1) - 1)),
})
// The graphics card was taken away. One tier less may be enough to keep it. Nobody is kept on the plainest picture for that.
export function lost(s) {
  const { tier } = LADDER[s.at],
    first = LADDER.findIndex((l) => l.tier === tier),
    at = Math.max(0, first - 1),
    top = Math.min(s.top, Math.max(FIRST, first - 1))
  return { ...s, at, top, cap: Math.min(s.cap, top), since: 0, calm: 0, bad: 0, tried: false }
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
  if (time < 90 && !(known < gap)) now.best = { ...s.best, [s.at]: gap }
  if (since >= SETTLED) Object.assign(now, { held: s.at, tried: false })
  // Thirty a second, evenly: either the card is slow, or the screen does not show more. Where there is nothing left to take away it
  // makes no difference, and the picture may be as good as it can be at 30.
  if (!s.half && gap > due * 1.3 && Math.abs(gap - 1 / 30) < 0.002 && (s.bad ? s.at === 0 : cost?.() < 0.015))
    return { ...now, half: true, bad: 0, calm: 0 }
  // The same step has become slower and slower.
  if (time > WARM && since > SETTLED && gap > known * 1.25 && gap > due * 1.15 && s.at > 0) {
    if (may(s.at - 1) || gap > SLOW) return go(s.at - 1, { top: s.at - 1, hot: true })
  }
  if (gap > due * 1.3) {
    const bad = s.bad + 1
    now.bad = bad
    now.calm = 0
    if (s.at === 0 || bad < (time < EARLY || s.tried ? 1 : 2)) return now
    if (!may(s.at - 1) && gap < SLOW) return now
    return go(s.at - 1, s.tried ? { fails: { ...s.fails, [s.at]: (s.fails[s.at] || 0) + 1 } } : {})
  }
  now.bad = 0
  now.calm = gap < due * 1.1 ? s.calm + 1 : 0
  const up = s.at + 1,
    failed = s.fails[up] || 0,
    rested = failed < 2 || since > AGAIN * 2 ** (failed - 2)
  if (up <= s.top && rested && now.calm >= CALM * (1 + failed * 2) && time > 8 && may(up)) return go(up)
  return now
}

// What is remembered of a device. `running` is there for as long as the game can be seen, so whoever finds it at the start knows how
// the last time ended.
const KEY = 'device',
  VERSION = 2, // of the ladder, because what is kept counts its steps
  LONG = 14 * 864e5 // after this many milliseconds it may try everything again
export function load(store, now) {
  try {
    const { v, held, top, at, running } = JSON.parse(store.getItem(KEY))
    if (v !== VERSION) return null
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
      JSON.stringify({ v: VERSION, held: s.held ?? undefined, ...(s.cap < LADDER.length - 1 && at ? { top: s.cap, at } : {}), running }),
    )
  } catch {} // a private window may not remember anything
}
