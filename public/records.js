// The records of whoever plays here, and the way to the book that everybody on the mountain shares. Alone, or on an older server, only
// the first of the two is there, and nothing is asked of anybody.
import { Book, dayOf, low } from './book.js'
import { VERSION } from './courses.js'
import { load, save } from './progress.js'
import { settings } from './settings.js'

const ME = 'me',
  SHARED = 2, // what a server has to be able to do before it is told of a record
  SEEN = 600 // milliseconds. The server believes what it has seen, so the report of where this ended has to get there first

settings
  .add({
    id: 'game.board',
    tab: 'Game',
    label: 'Show my best on the shared board',
    hint: 'When you ski together, your name and your best times and jumps can be seen by everybody.',
    type: 'switch',
    default: true,
  })
  .add({
    id: 'game.ghost',
    tab: 'Game',
    label: 'Race against your best run',
    hint: 'A pale skier shows the best timed run that you have had.',
    type: 'switch',
    default: true,
  })

// A number that is made up once on this computer. It only tells the book that two records are of the same person.
export function secret(store) {
  let s = ''
  try {
    store ??= globalThis.desktop?.store ?? globalThis.localStorage // which may throw as well
    s = store.getItem('who')
  } catch {}
  if (/^[0-9a-f]{32}$/.test(s)) return s
  s = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  try {
    store.setItem('who', s)
  } catch {}
  return s
}

// `line()` is the connection to the others, or nothing. `heard(c, places)` is told how a record did on the shared board.
export function open(area, { line = () => null, heard = () => {}, now = Date.now } = {}) {
  const kept = load('records'),
    book = new Book(kept[area], Infinity),
    sent = new Map() // the best that the server has been told of today
  let shared = null,
    asked = null
  const live = () => (line()?.can >= SHARED ? line() : null)
  return {
    best: (c) => book.best(c, ME),
    // The best of today, which is a number or nothing.
    today: (c) => book.board(now()).day[c]?.[0]?.[1],
    // Something has been done. `more` stays here, such as the times at the splits, and `made` is what a trick was, for the server.
    // The answer says whether it is the best yet, and what was the best before.
    done(c, v, { more, made } = {}) {
      const was = book.best(c, ME)?.v,
        { all, day } = book.offer(c, ME, 'You', v, now(), more)
      if (all || day) save('records', { ...load('records'), [area]: book.dump(now()) })
      const id = `${dayOf(now())} ${c}`,
        old = sent.get(id),
        better = old === undefined || (low(c) ? v < old : v > old)
      if (better && live() && settings.get('game.board')) {
        sent.set(id, v)
        setTimeout(() => live()?.tell({ rec: { c, v, ver: VERSION, more: made }, who: secret() }), SEEN)
      }
      return { best: !!all, today: !!day, was }
    },
    // The board of the shared mountain, or your own when there is none: { shared, day, all }, as book.js gives it.
    board: () => ({ shared: !!(live() && shared), ...((live() && shared) || book.board(now(), ME)) }),
    shared: () => !!live(),
    // Asks for the shared one. `f` hears when it has come.
    ask(f) {
      asked = f
      live()?.tell({ board: 1 })
    },
    // Takes away everything that is known here, and on the shared mountain when it can be reached. Answers whether it was.
    forget() {
      book.forget(ME)
      save('records', { ...load('records'), [area]: book.dump(now()) })
      const there = live()
      // The secret goes with it, because whoever does not want to be on the board has not told it yet.
      there?.tell({ forget: 1, who: secret() })
      // The board that is on the screen loses them at once.
      for (const lists of shared ? [shared.day, shared.all] : [])
        for (const c in lists) lists[c] = lists[c].filter((r) => !r[4])
      sent.clear()
      return !!there
    },
    // What the server says.
    on: {
      board(b) {
        shared = b
        asked?.()
      },
      rec(r) {
        if (r.no) sent.delete(`${dayOf(now())} ${r.c}`)
        heard(r)
      },
    },
    lost: () => (shared = null),
  }
}
