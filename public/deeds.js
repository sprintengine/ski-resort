// Things worth remembering that somebody has done for the first time. In the desktop game Steam hears of them. On the web they are
// only remembered, so nothing here may matter to the game itself.
// Other parts of the game call `deed('photo')` when it happens. Calling it again does no harm.
import { DEEDS } from './text.js'

const KEY = 'deeds'
const drawer = () => globalThis.desktop?.store ?? globalThis.localStorage

function read() {
  try {
    const { done = [], runs = [] } = JSON.parse(drawer().getItem(KEY)) ?? {}
    return { done: new Set(done), runs: new Set(runs) }
  } catch {
    return { done: new Set(), runs: new Set() } // nothing has been kept yet, or this page may not keep anything
  }
}
let mine = null
const kept = () => (mine ??= read())
function keep() {
  try {
    drawer().setItem(KEY, JSON.stringify({ done: [...mine.done], runs: [...mine.runs] }))
  } catch {}
}
// True the first time.
export function deed(id) {
  if (!Object.hasOwn(DEEDS, id) || kept().done.has(id)) return false
  mine.done.add(id)
  keep()
  globalThis.desktop?.deed(id)
  return true
}
export const deeds = () => [...kept().done]
// Steam may have been away when something was done, so it hears of everything again at each start.
export const again = () => globalThis.desktop && deeds().forEach((id) => globalThis.desktop.deed(id))
// What friends see beside your name on Steam.
export const presence = (text) => globalThis.desktop?.presence(text)
// For the tests.
export const forget = () => (mine = null)

// The top of a mountain that has a deed: whoever stands within so many metres of its sign is there.
export const TOPS = {
  everest: { id: 'everest-summit', x: 4188.5, z: -464, reach: 6 },
  k2: { id: 'k2-summit', x: -1726, z: -3284, reach: 6 },
}
// Whether somebody is there, on their own feet or skis. True once, until they have been away.
export function topper(area) {
  const top = TOPS[area]
  let there = false
  return ({ x, z, carried }) => {
    if (!top) return null
    const far = Math.hypot(x - top.x, z - top.z)
    if (far > top.reach * 8) there = false
    if (there || carried || far > top.reach) return null
    there = true
    return top.id
  }
}

const RUN = 200, // metres down that make a run
  DARK = 100, // metres down in the dark
  EVERY = 0.25, // seconds between two looks
  FAR = 60, // nobody skis so far between two looks, so they were carried
  GATES = [0.1, 0.3, 0.5, 0.7, 0.9] // where a run is watched. Whoever passes all of them in this order has skied it
// Ways down that have a deed: from near one place to near the other, on your own skis. Metres, in the numbers of areas.js.
const WAYS = [
  { id: 'wengen-to-lauterbrunnen', area: 'wengen', from: [-3400, -3692, 350], to: [-4560, -2937, 300] },
  { id: 'schilthorn', area: 'wengen', from: [-10059, 1698, 250], to: [-5820, 1611, 350] },
]
// Watches a skier. `area` is the id of the place, and `runs` are the runs of the mountain that has a deed for all of them.
export function watcher(area, runs = []) {
  const ways = WAYS.filter((w) => w.area === area),
    lines = runs.map(({ name, pts, w = 15 }) => ({ name, w: w + 10, at: 0, gates: GATES.map((f) => pts[Math.floor(f * (pts.length - 1))]) }))
  let wait = 0,
    last = null,
    down = 0, // metres since they last stood on a lift, and how many of those were in the dark, and with somebody
    dark = 0,
    shared = 0,
    set = new Set() // the ways that they are on
  const start = () => {
    down = dark = shared = 0
    set = new Set()
    for (const l of lines) l.at = 0
  }
  // `p` is where they are, `speed` is in metres a second, `carried` says that they are in a queue or on a lift, `lift` that it has set
  // off with them, `off` that they have fallen or are in the air, and `friends` is how many others there are.
  return (dt, { p, speed, hour, carried, lift, off, friends }) => {
    if ((wait += dt) < EVERY) return
    wait = 0
    if (carried) {
      if (lift && hour >= 16.2 && hour < 17) deed('last-lift')
      last = null
      return start()
    }
    const now = [p.x, p.y, p.z]
    if (last && Math.hypot(now[0] - last[0], now[2] - last[2]) > FAR) start()
    // Climbing takes away what has been skied, or walking up and down would make a run.
    const fell = last ? last[1] - now[1] : 0
    last = now
    if (Math.abs(fell) < FAR) {
      down = Math.max(0, down + fell)
      if (hour >= 17 || hour < 8) dark = Math.max(0, dark + fell)
      if (friends) shared = Math.max(0, shared + fell)
    }
    if (off) return
    if (down > RUN) deed('first-run')
    if (dark > DARK) deed('night-run')
    if (shared > RUN) deed('together')
    if (speed * 3.6 >= 100) deed('speed-100')
    const near = ([x, z, r]) => Math.hypot(now[0] - x, now[2] - z) < r
    for (const w of ways) {
      if (near(w.from)) set.add(w.id)
      else if (set.has(w.id) && near(w.to)) deed(w.id)
    }
    for (const l of lines) {
      const g = l.gates[l.at]
      if (!g || !near([g[0], g[1], l.w])) continue
      if (++l.at < GATES.length || kept().runs.has(l.name)) continue
      mine.runs.add(l.name)
      keep()
      if (lines.every((l) => mine.runs.has(l.name))) deed('all-home-runs')
    }
  }
}
