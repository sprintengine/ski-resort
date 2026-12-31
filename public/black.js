// The accomplishments of the black runs: each of them skied, and each of them skied without a fall. It goes by what explore.js has found
// out about the runs of a mountain, so a new one needs nothing here. Nothing here draws, see test/black.test.js.
//
// A run may be cut into pieces, or fork, so that nobody can ski all of it in one go. It is without a fall once every piece of it has been
// skied that way from its top to its end, and the pieces need not come on the same day.
import { BIT, DONE, nowCalled, nowKey } from './explore.js'
import { load, save } from './progress.js'

const PART = 'black',
  EVERY = 0.1, // seconds between two looks
  APART = 48, // metres, the size of the cells in explore.js
  END = 12, // metres before the end of a piece that count as the end
  FAR = 30, // nobody skis so far between two looks, so they were put somewhere else
  DARK = 0.2 // how bright the colour of a run may be, which is given as red, green and blue up to 1
const { floor, hypot, max, min } = Math
const isBlack = (p) => !!p.colour && max(...p.colour) < DARK

// The black runs of a mountain. The map may show a few metres of one in another colour, so most of it decides.
export const blackRuns = (facts) => facts.groups.filter((g) => g.pieces.reduce((n, p) => n + (isBlack(p) ? p.long : -p.long), 0) > 0)

// `done` are the names of runs that somebody had skied before this was counted.
export function newBlack(area, facts, done = new Set()) {
  const runs = blackRuns(facts),
    of = new Map(runs.flatMap((g) => g.pieces.map((p) => [p, g]))),
    kept = load(PART)[area],
    names = (k) => (Array.isArray(kept?.[k]) ? kept[k] : []),
    called = (old) => nowCalled(area, old),
    skied = new Set(names('skied').map(called)),
    clean = new Set(names('clean').map(called)),
    pieces = new Set(names('pieces').map((k) => nowKey(area, k))), // the keys of those that were skied without a fall
    tries = new Map(), // the parts of each piece that they have skied since they last fell or were carried
    owed = new Set() // runs that are done, while it is still open whether that was without a fall
  for (const g of runs) if (done.has(g.name) || clean.has(g.name)) skied.add(g.name)
  let fresh = false, // whether there is a piece that has not been kept yet
    since = 0,
    last = null
  const count = () => ({ of: runs.length, skied: runs.filter((g) => skied.has(g.name)).length, clean: runs.filter((g) => clean.has(g.name)).length })
  // Another window may have kept more since then.
  function write() {
    const all = load(PART),
      old = all[area] || {},
      join = (k, mine) => [...new Set([...(Array.isArray(old[k]) ? old[k] : []), ...mine])]
    save(PART, { ...all, [area]: { skied: join('skied', skied), clean: join('clean', clean), pieces: join('pieces', pieces), count: count() } })
  }
  if (runs.length) write()
  // The pieces that somebody is on, and how many metres down each of them they are.
  function under(x, z) {
    const on = new Map(),
      [i, j] = [floor(x / APART), floor(z / APART)]
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const d of facts.cells.get(`${i + a} ${j + b}`) || []) {
          const off = hypot(d.x - x, d.z - z)
          if (of.has(d.piece) && off <= d.w + 6 && !(on.get(d.piece)?.off <= off)) on.set(d.piece, { s: d.s, off })
        }
    return on
  }
  // Whatever they have come to the end of, or have left.
  function settle(on, events) {
    for (const [p, parts] of tries) {
      const at = on.get(p)
      if (at && at.s < p.long - END) continue
      if (parts.size / p.n >= DONE) {
        fresh ||= !pieces.has(p.key)
        pieces.add(p.key)
        tries.delete(p)
        const g = of.get(p)
        if (!clean.has(g.name) && g.pieces.every((o) => pieces.has(o.key))) {
          clean.add(g.name)
          skied.add(g.name)
          owed.delete(g)
          events.push({ kind: 'clean', run: g })
        }
      }
    }
    // It can only still be without a fall while they are on it and not at its end.
    for (const g of owed) if (!g.pieces.some((p) => on.get(p)?.s < p.long - END && tries.has(p))) tell(g, events)
  }
  function tell(g, events) {
    owed.delete(g)
    if (skied.has(g.name)) return
    skied.add(g.name)
    events.push({ kind: 'skied', run: g })
  }
  const NOWHERE = new Map()
  return {
    runs,
    skied,
    clean,
    count,
    is: (g) => runs.includes(g),
    // explore.js says that all of a run has been skied.
    whole: (g) => void (skied.has(g.name) || owed.add(g)),
    // `snow` says that they have their skis on the snow or only just off it, `fell` that they have fallen, and `riding` that something carries
    // them. It answers with what is new, as { kind: 'skied' or 'clean', run }.
    step(dt, { x, z, snow, fell, riding }) {
      const events = []
      if (fell) tries.clear()
      if ((since += dt) < EVERY && !fell) return events
      since = 0
      const gone = last && hypot(x - last[0], z - last[1]) > FAR
      last = [x, z]
      if (gone) tries.clear()
      const on = snow && !gone ? under(x, z) : NOWHERE
      for (const [p, { s }] of on) {
        if (clean.has(of.get(p).name)) continue
        if (!tries.has(p)) tries.set(p, new Set())
        tries.get(p).add(min(p.n - 1, floor(s / BIT)))
      }
      // While the map or the menu stands in front of the game nothing goes on, and a run is not over.
      if (snow || fell || riding || gone) settle(on, events)
      if (riding) tries.clear()
      if (events.length || fresh) write()
      fresh = false
      return events
    },
  }
}
// How far somebody has come on every mountain that they have been to, as [id, { of, skied, clean }].
export const totals = () =>
  Object.entries(load(PART))
    .filter(([, o]) => o?.count?.of > 0)
    .map(([id, o]) => [id, o.count])
