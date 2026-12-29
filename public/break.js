// The page of the menu where you choose until when to take a break. The clock then goes on in the dark to that hour, and you are where you
// were. main.js lets the time pass, and nothing here knows about the skier.
import * as clock from './clock.js'
import { drawn } from './glyphs.js'
import { eveningWords, goesOn } from './night.js'
import { BREAK, fill } from './text.js'

const ROUND = clock.DAY + clock.NIGHT,
  HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 0, 3, 6],
  SOON = 20 // seconds. What is almost there already is not worth sitting down for.
const partOf = (hour) => (hour < 8 || hour >= clock.LATE ? BREAK.tonight : hour >= 17 ? BREAK.evening : BREAK.today)
// The hours to choose from at `sec`, in the order in which they come, as [{ title, hours }].
export function choices(sec) {
  const parts = new Map(),
    all = HOURS.map((hour) => ({ hour, wait: clock.until(sec, hour) })).sort((a, b) => a.wait - b.wait)
  for (const { hour, wait } of all) {
    if (wait < SOON) continue
    const title = Math.floor((sec + wait) / ROUND) > Math.floor(sec / ROUND) ? BREAK.tomorrow : partOf(hour)
    if (!parts.has(title)) parts.set(title, [])
    parts.get(title).push(hour)
  }
  return [...parts].map(([title, hours]) => ({ title, hours }))
}

const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
// What menu.page() shows. `seconds()` is the clock, `not()` says why there can be no break now, or nothing, and `take(hour)` begins it.
export const breaks =
  ({ seconds, not, take }) =>
  () => {
    const no = not()
    if (no) return [make('p', { textContent: no })]
    const notes = {
        [BREAK.evening]: goesOn() ? fill(BREAK.eveningNote, { open: eveningWords() }) : `${eveningWords()}.`,
        [BREAK.tonight]: BREAK.tonightNote,
      },
      all = [],
      page = choices(seconds()).flatMap(({ title, hours }) => [
        make('h3', { textContent: title }),
        ...(notes[title] ? [make('p', { textContent: notes[title] })] : []),
        make(
          'div',
          { className: 'hours' },
          ...hours.map((hour) => {
            const b = make('button', { type: 'button', onclick: () => take(hour) }, drawn(hour > 7 && hour < 17.5 ? 'sun' : 'moon'), clock.face(hour))
            b.adjust = (by) => all[all.indexOf(b) + by]?.focus()
            all.push(b)
            return b
          }),
        ),
      ])
    return [make('p', { textContent: fill(BREAK.now, { time: clock.face(clock.hourAt(seconds())) }) }), ...page]
  }
