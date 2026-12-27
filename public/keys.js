// Which key does what. The game only knows the keys that it was made with, such as KeyW, and the keyboard is translated on its way in,
// so nothing else has to know that a player has moved one. A key is named by its place on the keyboard, as `event.code` does.
import { settings } from './settings.js'

const actions = new Map()
// These work the menus, turn the camera or belong to the browser.
const FIXED = /^(Escape|Enter|NumpadEnter|Tab|F\d+|Arrow\w+|Control\w+|Alt\w+|Meta\w+|OS\w+|ContextMenu|CapsLock)$/
export const free = (physical) => /^\w+$/.test(physical) && !FIXED.test(physical)
const id = (action) => `controls.${action}`
let changes = 0
// Grows whenever a key has moved, for those who have written one down.
export const stamp = () => changes

// Adds something that a key does. `code` is the key that the game listens for, and the one that does it until the player moves it.
export function action(name, code, label, hint = '') {
  for (const [other, a] of actions) if (a.code === code) throw new Error(`${name} and ${other} are on the same key`)
  settings.add({ id: id(name), tab: 'Controls', label, hint, type: 'key', default: code, when: () => !touchOnly() })
  actions.set(name, { code, label })
  settings.on(id(name), () => changes++, false)
}
// The action that listens for a code, whichever key it is on now.
export const actionOf = (code) => [...actions].find(([, a]) => a.code === code)?.[0]
export const taken = (code) => !!actionOf(code)
// A key that has got one more thing to do.
export function rename(code, label) {
  const name = actionOf(code)
  actions.get(name).label = settings.list().find((s) => s.id === id(name)).label = label
}
const touchOnly = () => !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches
settings.add({
  id: 'controls.steering',
  tab: 'Controls',
  label: 'Steering',
  hint: 'Whose left and right the keys turn to. With the camera, you go where you look.',
  type: 'choice',
  options: [
    ['camera', 'Relative to the camera'],
    ['skier', 'Relative to the skier'],
  ],
  default: 'camera',
  when: () => !touchOnly(), // a thumb always steers like that
})
for (const [name, code, label] of [
  ['forward', 'KeyW', 'Push on'],
  ['back', 'KeyS', 'Slow down, and go backwards'],
  ['left', 'KeyA', 'Turn left'],
  ['right', 'KeyD', 'Turn right'],
  ['crouch', 'Space', 'Crouch, jump and turn over in the air'],
  ['grab', 'ShiftLeft', 'Skate off fast, and grab a ski in the air'],
  ['shape', 'KeyQ', 'Strike a shape in the air'],
  ['use', 'KeyE', 'Use what is here, or skip to the top of a lift'],
  ['map', 'KeyM', 'Map'],
  ['mute', 'KeyN', 'Sound on and off'],
])
  action(name, code, label)

// Whose key this is. A key that somebody chose counts before one that has only stayed where it was, because a newer version of the
// game may bring something that starts out on a key which is already in use.
function owner(physical) {
  let own = null
  for (const [name, a] of actions)
    if (settings.get(id(name)) === physical) {
      if (a.code !== physical) return name
      own = name
    }
  return own
}
// The key that does this now, or nothing when another action has taken it.
export const keyOf = (name) => {
  const key = settings.get(id(name))
  return owner(key) === name ? key : ''
}
// The game's own name for a key. It is empty for one whose action has moved elsewhere.
export function code(physical) {
  const name = owner(physical)
  if (name) return actions.get(name).code
  for (const a of actions.values()) if (a.code === physical) return ''
  return physical
}
// Whoever lets a key go lets go of what it did when it went down, even if it has been given to something else since then.
const down = new Map()
export function press(physical) {
  const c = code(physical)
  down.set(physical, c)
  return c
}
export function release(physical) {
  const c = down.get(physical) ?? code(physical)
  down.delete(physical)
  return c
}
// Gives a key to an action. Whatever had it gets the old one in return. The answer is what it changed places with, or false when
// that key cannot be given away.
export function give(name, physical) {
  if (!free(physical)) return false
  const was = keyOf(name),
    other = owner(physical)
  if (other === name) return ''
  if (other && was) settings.set(id(other), was)
  else if (other) {
    // There is no old one to give, so the other goes back to where it began, if nobody is there now.
    if (owner(actions.get(other).code)) return false
    settings.reset(null, id(other))
  }
  settings.set(id(name), physical)
  return other ? actions.get(other).label : ''
}

/* ---------- what is written on them ---------- */
const PRINTED = {
  Space: 'space',
  ShiftLeft: 'shift',
  ShiftRight: 'right shift',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  IntlBackslash: '<',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
}
// On a French keyboard the key in the place of W says Z. Only some browsers tell.
let layout = null
globalThis.navigator?.keyboard
  ?.getLayoutMap?.()
  .then((map) => {
    layout = map
    changes++
  })
  .catch(() => {})
// What is written on a key where nobody has said otherwise.
export const plain = (physical) => PRINTED[physical] || physical.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2')
export const printed = (physical) => {
  const own = !/^(Space|Shift)/.test(physical) && layout?.get(physical)
  return own ? own.toUpperCase() : plain(physical)
}
export const label = (name) => printed(keyOf(name)) || 'no key'
export const safe = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)
// The hints are written with the keys that the game was made with, in bold. This puts in the player's own.
export const words = (html) =>
  html.replace(/<b>([^<]+)<\/b>/g, (all, text) => {
    for (const [name, a] of actions) if (plain(a.code).toLowerCase() === text.toLowerCase()) return `<b>${safe(label(name))}</b>`
    return all
  })
