// The page of the menu where you choose whom to ski with. Only the desktop game has it, because a page on the web can neither open its
// computer for others nor reach one that is near by. See desktop/README.md for `desktop.host` and `desktop.join`.
import { pad } from './pads.js'

const { desktop } = globalThis
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
// `hosting` are the addresses of this computer while it is open to the others, and `guest` is the address that you have joined. Choosing
// another mountain loads the page again, and the computer stays open meanwhile, so the window remembers it.
let hosting = null,
  guest = ''
const NEAR = /^ws:\/\/127\.0\.0\.1:/
if (desktop && NEAR.test(desktop.server()))
  ({ hosting = null, guest = '' } = JSON.parse(sessionStorage.getItem('company') || '{}'))
const now = (state) => {
  ;({ hosting = null, guest = '' } = state)
  sessionStorage.setItem('company', JSON.stringify({ hosting, guest }))
}

// What somebody has typed so far, after a key of the pad on the page.
export const typed = (text, key) => (key === '⌫' ? text.slice(0, -1) : text.length < 21 ? text + key : text)

// `meet()` connects to wherever desktop.server() says now and gives what to tell the player, or is missing before the game has begun.
// `together()` says whether you are with others now. The answer is what menu.page() shows.
export function company({ meet, together = () => false } = {}) {
  const note = make('p', { className: 'told' })
  note.setAttribute('role', 'status')
  let busy = false
  // One thing at a time: two that open and close the same computer would get in the way of each other.
  const doing = async (what, f) => {
    if (busy) return
    busy = true
    note.textContent = what
    try {
      note.textContent = (await f()) || ''
    } catch (e) {
      console.error(e)
      note.textContent = 'That did not work. Try again in a while.'
    } finally {
      busy = false
    }
  }
  const arrive = async () => (meet ? await meet() : 'Done. Now press Ski together.')
  return (redraw) => {
    const row = (name, what, ...more) =>
        make(
          'div',
          { className: 'row' },
          make('div', { className: 'what' }, make('span', { textContent: name }), make('small', { textContent: what })),
          ...more,
        ),
      press = (text, f) => make('button', { type: 'button', textContent: text, onclick: f }),
      input = make('input', {
        type: 'text',
        inputMode: 'decimal',
        placeholder: '192.168.1.5',
        maxLength: 28,
        spellcheck: false,
        autocomplete: 'off',
        value: guest,
      })
    input.setAttribute('aria-label', 'Address of the other computer')
    const go = () =>
      doing('Looking for it…', async () => {
        const why = await desktop.join(input.value.trim())
        if (why) return why
        now({ guest: input.value.trim() })
        const said = await arrive()
        redraw()
        return said
      })
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.repeat) go()
    }
    const world = row(
      'Everyone online',
      'Ski with players from all over the world.',
      press(hosting || guest || !(together() || !meet) ? 'Go there' : meet ? 'You are there' : 'Chosen', () =>
        doing('Going there…', async () => {
          if (hosting) await desktop.host.stop()
          else await desktop.join('')
          now({})
          const said = await arrive()
          redraw()
          return said
        }),
      ),
    )
    const mine = hosting
      ? row(
          'Your game is open',
          'Your friends type this address, and choose the same mountain as you.',
          make('b', { className: 'address', textContent: hosting.map((a) => a.replace(/^http:\/\//, '')).join('  or  ') }),
          press('Stop', () =>
            doing('Closing…', async () => {
              await desktop.host.stop()
              now({})
              const said = together() ? await arrive() : ''
              redraw()
              return said
            }),
          ),
        )
      : row(
          'Start a game for people near you',
          'For computers on the same Wi-Fi or network. It works without the internet. Windows may ask you to allow it.',
          press('Start', () =>
            doing('Opening…', async () => {
              const { addresses, why } = await desktop.host.start()
              if (why) return why
              if (!addresses.length) {
                await desktop.host.stop() // nobody could come
                return 'This computer is not on a network.'
              }
              now({ hosting: addresses })
              const said = await arrive()
              redraw()
              return said
            }),
          ),
        )
    const join = row(
      'Join a game near you',
      guest ? 'You are in this game now.' : 'Type the address you see on your friend’s computer.',
      input,
      press('Join', go),
    )
    // Nobody can type with a game pad.
    if (pad.on)
      join.append(
        make(
          'div',
          { className: 'digits' },
          ...[...'1234567890.:⌫'].map((k) => {
            const b = press(k, () => (input.value = typed(input.value, k)))
            if (k === '⌫') b.setAttribute('aria-label', 'Delete')
            return b
          }),
        ),
      )
    return [note, world, mine, join]
  }
}
