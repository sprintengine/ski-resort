// What a player can do, and which key, which thumb button and which button of a game pad does it. This is the only place that says so.
//
// How to give the game something new to do, with one call when it is made:
//
//   import { input } from './input.js'
//   input.add('view', { does: () => view.next() })
//   input.add('ball', { does: () => ball.go(), when: () => ball.ready(), text: () => (ball.inHand ? 'Throw' : 'Snowball') })
//   input.add('use', { does: () => near.act(), when: () => !!near, text: () => near.verb })
//   input.add('sprint', {}) // it is held, and not pressed: `asked()` in main.js has `sprint` in it from then on
//
// `does()` is called when it is pressed, by whatever means. `when()` says whether it is on offer now, which is on top of the states of
// the skier in TABLE, and without it there it always is. `text` is what a thumb reads on the button, as words or as a function, and
// `icon` names a picture in glyphs.js for a button. BUTTONS in text.js has good words already, and TABLE a picture. `up()` is for something that is let go of. The key
// is added to the settings by itself, so do not call `action()` in keys.js as well. What nobody has added has no button, no key and no
// place on a pad. `use` has one owner, who knows everything that E can be about.
//
// In a hint write the key that the game was made with, `Press <b>E</b> to talk`, and it says what is right for the player: E, a picture of the button, or Talk.
//
// Something that takes over all of the controls while it lasts, such as the camera, says so with
//   input.during('photo', { when: () => photo.on, press: (code) => photo.press(code) })
// Then `press` gets the codes of that state in TABLE, the skier waits, and `pad.look`, `pad.x`, `pad.y` and `pad.zoom` have the sticks and
// the triggers. With `waits: false` the skier goes on. The countdown of a race takes nothing over, because whoever holds a key for the
// start, or wants the menu, has to be heard.
//
// Something that lies in front of the game and has buttons calls `pad.screen()`, see pads.js, and has the class `scrolls` where it scrolls.
import { glyph } from './glyphs.js'
import * as keys from './keys.js'
import { sign } from './buttons.js'
import { BUTTONS, KEYS } from './text.js'

// `code` is what the game listens for, and the key of a new player. `sends` is what a button says instead, where the key means more than
// that: E also chooses a station from a list. `touch` is the place of its button: `big`, `second` and `third` are
// the thumbs, `top` is the small one in the corner, and what is under `menu` is only in there, so that the mountain has the screen to itself. `pad` has its buttons in each state of the skier, by the names that `read` in pads.js
// gives them. `own` marks what the game can do by itself, without anybody adding it. The states are
//   snow, foot (with their skis off), rope (going down a wall on it), air, queue (for a lift), ride, fly (the helicopter), fallen, falling (from a cliff, which can be watched to the end), dead (when that is over), countdown (of a race) and photo.
const ALL = 'snow foot rope air queue ride fly fallen falling countdown'.split(' ')
const all = (button) => Object.fromEntries(ALL.map((s) => [s, button]))
export const TABLE = {
  crouch: { own: true, code: 'Space', touch: 'big', icon: 'crouch', pad: { snow: 'a', air: 'a x', fallen: 'a' } },
  flick: { own: true, pad: { snow: 'b' } }, // a key or a thumb does it by pushing twice
  grab: { own: true, code: 'ShiftLeft', touch: 'second', icon: 'grab', pad: { air: 'lb rb' } },
  shape: { own: true, code: 'KeyQ', touch: 'second', pad: { air: 'b' } },
  skip: { own: true, code: 'KeyE', touch: 'big', icon: 'skip', pad: { ride: 'a x', countdown: 'a x' } },
  rise: { own: true, code: 'Space', touch: 'big', icon: 'top', pad: { fly: 'rt' } },
  sink: { own: true, code: 'ShiftLeft', touch: 'second', icon: 'sink', pad: { fly: 'lt' } },
  bound: { own: true, code: 'Space', touch: 'big', icon: 'jump', pad: { rope: 'a' } },
  land: { own: true, code: 'KeyE', touch: 'third', icon: 'heli', pad: { fly: 'a x' } },
  leave: { code: 'KeyE', sends: 'Leave', touch: 'big', icon: 'leave', pad: { queue: 'b' } },
  use: { code: 'KeyE', touch: 'third', pad: { snow: 'x', foot: 'x' } },
  // The cross of a pad has what you do between runs, and it does not steer. Beside rock `use` takes the skis off as well.
  walk: { code: 'KeyX', touch: 'third', icon: 'walk', pad: { snow: 'right', foot: 'a right' } },
  // It shares its key with walking, which has the words in the settings, so it comes after that.
  skipFall: { code: 'KeyX', touch: 'big', icon: 'skip', pad: { falling: 'x' } },
  ball: { code: 'KeyF', touch: 'second', icon: 'ball', pad: { snow: 'rb' } },
  // It is held. Whoever has not found the rocket skis yet never hears of it, because nobody adds it before that. In the air the bumper grabs, but
  // whoever still holds it from the snow goes on firing.
  rocket: { code: 'KeyZ', touch: 'second', icon: 'rocket', pad: { snow: 'lb' } },
  sprint: { code: 'ShiftLeft', touch: 'rim', pad: { snow: 'l3', foot: 'l3' } },
  view: {
    code: 'KeyC',
    touch: 'menu',
    pad: all('y'),
    icon: 'view',
  },
  photo: {
    code: 'KeyP',
    touch: 'menu',
    pad: { snow: 'up', foot: 'up', rope: 'up', ride: 'up', photo: 'up' },
    icon: 'camera',
  },
  map: {
    own: true,
    code: 'KeyM',
    touch: 'menu',
    pad: all('view'),
    icon: 'map',
  },
  menu: {
    own: true,
    code: 'Escape',
    touch: 'top',
    pad: { ...all('menu'), dead: 'menu' },
    icon: 'menu',
  },
  mark: { code: 'KeyB', touch: 'menu', pad: { snow: 'down', foot: 'down' }, icon: 'game' },
  retry: { code: 'KeyG', touch: 'third', pad: { snow: 'left', foot: 'left', rope: 'left', air: 'left', fallen: 'x left', falling: 'left' } },
  slope: { code: 'KeyR', touch: 'menu', pad: {}, icon: 'runs' },
  records: { code: 'Tab', touch: 'menu', pad: {} }, // the browser owns Tab, so nobody can move it
  take: { own: true, code: 'Space', touch: 'big', pad: { photo: 'a' } },
  close: { own: true, code: 'Escape', touch: 'third', pad: { photo: 'b menu' } },
  mute: { own: true, code: 'KeyN', touch: 'menu', pad: {} },
  voice: { code: 'KeyV', touch: 'top', pad: all('r3'), icon: 'voice' },
}
// What a button of it says to the game.
export const sent = (name) => TABLE[name].sends || TABLE[name].code
const HOWS = ['keys', 'touch', 'pad'],
  added = new Map(),
  heard = [],
  taking = new Map()
// Which states of the skier something is on offer in. The pad has a place for each of them.
const fits = (name, mode) => mode in TABLE[name].pad || (TABLE[name].touch === 'menu' && ALL.includes(mode))
const there = (name) => !!TABLE[name].own || added.has(name)
const ready = (name) => there(name) && (added.get(name)?.when?.() ?? true)

export const input = {
  how: 'keys', // what the player used last: 'keys', 'touch' or 'pad'
  names: {}, // what is written on the buttons of the pad in use and which kind it is, from `labels` in pads.js
  now: () => ({ mode: 'snow' }), // main.js says what the skier is doing
  set(how) {
    if (how === input.how || !HOWS.includes(how)) return
    const was = input.how
    input.how = how
    for (const f of heard) f(how, was)
  },
  // `f(how, was)` is called whenever the player picks up something else.
  heard: (f) => void heard.push(f),
  add(name, { does, up, when, text, icon } = {}) {
    if (!Object.hasOwn(TABLE, name)) throw new Error(`There is no place for ${name} in the table of input.js`)
    const { code, touch } = TABLE[name]
    added.set(name, { does, up, when, text, icon })
    if (keys.free(code) && !keys.taken(code)) keys.action(name, code)
    if (touch === 'top') for (const f of topped) f()
  },
  has: there,
  // For something that takes all of the controls. `waits` is whether the skier stands still for it.
  during: (mode, { when, press, waits = true }) => void taking.set(mode, { when, press, waits }),
  // The state that somebody has taken over, or nothing.
  get taken() {
    for (const [mode, t] of taking) if (t.when()) return { mode, ...t }
    return null
  },
  get waits() {
    return !!input.taken?.waits
  },
  // Does whatever a code stands for now, if somebody has added it. Answers whether anybody did.
  run(code, mode) {
    const taken = input.taken
    if (taken) {
      taken.press?.(code)
      return true
    }
    for (const [name, a] of added)
      if (a.does && (TABLE[name].code === code || TABLE[name].sends === code) && fits(name, mode) && ready(name)) {
        a.does()
        return true
      }
    return false
  },
  // Something has been let go of. It hears that in every state, or it would go on for ever.
  over(code) {
    for (const [name, a] of added) if (TABLE[name].code === code || TABLE[name].sends === code) a.up?.()
  },
  // What is written on the thumb button of something.
  text(name) {
    const { text = BUTTONS[name] } = added.get(name) || {}
    return typeof text === 'function' ? text() : text
  },
  icon: (name) => glyph(added.get(name)?.icon || TABLE[name].icon),
  // The buttons at the top, from the left, and whether each of them can be pressed now.
  top: (mode) => ['voice', 'menu'].filter(there).map((name) => ({ name, on: fits(name, mode) && ready(name) })),
  // What a button of a pad does now: the name of it, or nothing.
  button: (button, mode) =>
    Object.keys(TABLE).find((name) => TABLE[name].pad[mode]?.split(' ').includes(button) && ready(name)) || '',
  // What the player has to press for something, by name.
  name(name, how = input.how, mode = input.now().mode) {
    if (how === 'touch') return input.text(name)
    if (how === 'keys') return name in FIXED ? FIXED[name] : keys.label(keyFor(name))
    return input.names[padFor(name, mode)] || input.text(name)
  },
  // The same as a piece of a page, where a button of a pad is a picture of it.
  sign(name, how = input.how, mode = input.now().mode) {
    const button = how === 'pad' && padFor(name, mode)
    return button ? sign(button, input.names) : `<b>${keys.safe(input.name(name, how, mode))}</b>`
  },
  // Puts the right names, or the pictures of a pad, into a hint that was written for the keys, see above.
  words(html, how = input.how, mode = input.now().mode) {
    if (how === 'keys') return keys.words(html)
    return html.replace(/<b>([^<]+)<\/b>/g, (all, text) => {
      const mine = Object.keys(TABLE).filter((n) => TABLE[n].code && there(n) && keys.plain(TABLE[n].code).toLowerCase() === text.toLowerCase()),
        name = mine.find((n) => fits(n, mode)) || mine[0]
      return name ? input.sign(name, how, mode) : all
    })
  },
}
const FIXED = { menu: KEYS.escape, close: KEYS.escape, records: KEYS.tab }
const padFor = (name, mode) => (TABLE[name].pad[mode] || Object.values(TABLE[name].pad)[0] || '').split(' ')[0]
const keyFor = (name) => keys.actionOf(TABLE[name].code) || name
const topped = []
input.topped = (f) => void topped.push(f)

// What the three thumb buttons are now, each as { name, code, text } or nothing. `rise` is whether somebody who lies in the snow can get
// up, and `kept` whether they went into the air still crouching, which is not a trick yet. `rock` is whether they stand where walking is the way on.
export function offers({ mode, rise = false, kept = false, rock = false }) {
  const o = { big: null, second: null, third: null },
    put = (name, text = input.text(name), icon = TABLE[name].icon) => (o[TABLE[name].touch] = { name, code: sent(name), text, ...(icon && { icon }) }),
    maybe = (name) => added.has(name) && ready(name) && put(name)
  if (mode === 'photo') {
    put('take')
    put('close')
  } else if (mode === 'fly') ['rise', 'sink', 'land'].forEach((name) => put(name))
  else if (mode === 'rope') put('bound')
  else if (mode === 'countdown' || mode === 'ride') put('skip')
  else if (mode === 'fallen') {
    if (rise) put('crouch', BUTTONS.up, 'jump')
    maybe('retry')
  } else if (mode === 'falling') {
    maybe('skipFall')
    maybe('retry')
  } else if (mode === 'queue') maybe('leave')
  else if (mode === 'air') {
    put('crouch', ...(kept ? [] : [BUTTONS.trick, 'tricks']))
    put('grab')
  } else if (mode === 'snow') {
    put('crouch')
    maybe('rocket') || maybe('ball')
    ;(rock && maybe('walk')) || maybe('use') || maybe('retry')
  } else if (mode === 'foot') {
    if (maybe('walk')) o.big = o.third
    o.third = null
    maybe('use')
  }
  return o
}
// For the tests.
export const forget = () => {
  added.clear()
  taking.clear()
}
