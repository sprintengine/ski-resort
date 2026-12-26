// Game pads. The left stick steers just as a thumb on the glass does, and the pad can press every button on the page as well, so
// that nobody has to put it down. The title, the model and the game all use the same one.
import { steer } from './touch.js'
const DRIFT = 0.16 // a stick that nobody touches does not always come back to its middle

// A stick without its drift. It still reaches all the way to 1.
export function stick(x = 0, y = 0) {
  const l = Math.hypot(x, y)
  if (!(l > DRIFT)) return { x: 0, y: 0 }
  const k = Math.min(1, (l - DRIFT) / (1 - DRIFT)) / l
  return { x: x * k, y: y * k }
}
const down = (b) => !!b && (b.pressed || b.value > 0.5)
// What a pad is asked to do now. The numbers of the buttons are only known for a pad that the browser knows, so any other pad just
// has its stick and its first button.
export function read({ axes, buttons, mapping }) {
  const known = mapping === 'standard',
    b = (i) => (known || !i) && down(buttons[i]),
    left = stick(axes[0], axes[1])
  return {
    ...left,
    look: known ? stick(axes[2], axes[3]) : { x: 0, y: 0 },
    held: {
      act: b(0),
      use: b(2),
      yes: b(0),
      no: b(1),
      flick: b(1),
      shape: b(4) || b(5),
      go: b(7),
      brake: b(6),
      view: b(3),
      photo: b(4),
      sprint: b(10),
      before: b(4),
      after: b(5),
      map: b(8),
      mute: b(11),
      away: b(9),
      up: b(12),
      down: b(13),
      left: b(14),
      right: b(15),
    },
  }
}
// What is written on the lowest button, the right one, the highest one, the left stick, the button over the left trigger and both triggers.
export const labels = (id = '') =>
  /playstation|dualshock|dualsense|054c/i.test(id)
    ? { act: 'Cross', flick: 'Circle', use: 'Square', view: 'Triangle', sprint: 'L3', photo: 'L1', zoom: 'R2 and L2' }
    : /nintendo|joy-con|057e/i.test(id)
      ? { act: 'B', flick: 'A', use: 'Y', view: 'X', sprint: 'L stick', photo: 'L', zoom: 'ZR and ZL' }
      : { act: 'A', flick: 'B', use: 'X', view: 'Y', sprint: 'LS', photo: 'LB', zoom: 'RT and LT' }
// Which way a menu is moved: back for up and left, and on for down and right.
export function way({ x, y, held }) {
  if (held.up || held.left) return -1
  if (held.down || held.right) return 1
  const far = Math.abs(x) > Math.abs(y) ? x : y
  return Math.abs(far) > 0.6 ? Math.sign(far) : 0
}

// The two ways apart, for a menu whose rows can also be changed from side to side.
export const updown = ({ x, y, held }) =>
  held.up ? -1 : held.down ? 1 : Math.abs(y) > 0.6 && Math.abs(y) >= Math.abs(x) ? Math.sign(y) : 0
export const sideways = ({ x, y, held }) =>
  held.left ? -1 : held.right ? 1 : Math.abs(x) > 0.6 && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0
// Answers how often something that is held counts now: once, and after a moment again and again.
export function repeater(first = 400, then = 90) {
  let held = 0,
    due = 0
  return (dir, now) => {
    if (dir !== held) {
      held = dir
      due = now + first
      return dir
    }
    if (!dir || now < due) return 0
    due = now + then
    return dir
  }
}

const KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }
const REST = { ...steer(0, 0), x: 0, y: 0, look: { x: 0, y: 0 }, grab: false, shape: false, sprint: false, zoom: 0 }
const coarse = globalThis.matchMedia?.('(pointer: coarse)').matches
// A tablet stops the page by itself when you leave it, and does not always say that it has the focus.
export const inUse = () => !document.hidden && (coarse || document.hasFocus())
// `on` is whether a pad was the last thing that you used.
export const pad = { ...REST, on: false, names: labels(), poll, drop, game: null, model: null, sheet: null, lens: null }
let was = {}, // the buttons that were down the last time
  moved = 0,
  pressed = {}, // the keys that stand for buttons which are down
  running = false
// Whoever wants to know that you have begun to use a pad.
const heard = []
pad.heard = (f) => heard.push(f)

const nudge = repeater(),
  hop = repeater(420, 200)
// The buttons that can be chosen now, if there is a choice to make. The menu knows its own.
function menu() {
  if (pad.sheet) return pad.sheet.stops()
  const at = ['#map', '#after', '#where', '#model', '#start']
    .map((q) => document.querySelector(q))
    .find((o) => o && !o.hidden && !o.inert)
  return at ? [...at.querySelectorAll(at.id === 'map' ? 'p button' : 'button:not(:disabled)')] : null
}
function use(on) {
  if (pad.on === on) return
  pad.on = on
  document.body.classList.toggle('pad', on)
  if (on) for (const f of heard) f()
  else drop()
}
function drop() {
  for (const k in pressed) pad.game?.release(pressed[k])
  pressed = {}
  Object.assign(pad, REST)
  pad.model?.spin(0, 0, 0)
}
function poll() {
  if (!inUse()) return drop()
  const all = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected),
    each = all.map((p) => ({ id: p.id, ...read(p) })),
    busy = (p) => Object.values(p.held).some(Boolean) || Math.hypot(p.x, p.y) > 0.4 || Math.hypot(p.look.x, p.look.y) > 0.4,
    // Whichever pad is being used counts, and otherwise the one that was used last.
    now = each.find(busy) || each.find((p) => p.id === pad.id) || each[0]
  if (!now) {
    if (pad.on) use(false)
    was = {}
    return
  }
  const fresh = busy(now) && !pad.on
  if (fresh) use(true)
  if (!pad.on) return void (was = now.held)
  if (pad.id !== now.id) Object.assign(pad, { id: now.id, names: labels(now.id) })
  const { held } = now,
    hit = (k) => held[k] && !was[k],
    { sheet } = pad,
    to = sheet ? updown(now) : way(now),
    list = menu()
  if (list) {
    drop()
    const i = list.indexOf(document.activeElement),
      side = nudge(sheet ? sideways(now) : 0, performance.now())
    // On the map the stick goes from place to place, and up to the buttons at the top when there is none that way.
    const onMap = !sheet && list[0]?.closest('#map') && pad.model?.jump ? pad.model : null,
      far = Math.hypot(now.x, now.y) > 0.6 ? now : null,
      x = far?.x || (held.right ? 1 : 0) - (held.left ? 1 : 0),
      y = far?.y || (held.down ? 1 : 0) - (held.up ? 1 : 0),
      goes = onMap && hop(x || y ? 10 + Math.round((Math.atan2(y, x) / Math.PI) * 4) : 0, performance.now())
    if (onMap && goes && !fresh && (i < 0 || y > 0.5))
      onMap.jump(x, y) || (y < -0.5 && list[0].focus({ preventScroll: true, focusVisible: true }))
    else if (onMap && i < 0 && document.activeElement?.closest('#map .node'))
      (hit('yes') || hit('away')) && !fresh && document.activeElement.click()
    // The first press only shows which button is chosen.
    else if (i < 0) list[0]?.focus({ preventScroll: true, focusVisible: true })
    else if (to && to !== moved) list[(i + to + list.length) % list.length].focus({ preventScroll: true, focusVisible: true })
    else if (side) list[i].adjust?.(side)
    else if ((hit('yes') || (hit('away') && !sheet)) && !fresh) list[i].click()
    if (sheet) {
      if (hit('no')) sheet.back()
      else if (hit('away') && !fresh) sheet.close()
      else if (hit('before')) sheet.turn(-1)
      else if (hit('after')) sheet.turn(1)
      moved = to
      return void (was = held)
    }
    pad.back = held.no // it leaves the station
    pad.model?.spin(-now.look.x, now.look.y, onMap ? (held.go ? 1 : 0) - (held.brake ? 1 : 0) : 0)
    if (onMap && hit('together')) return void ((was = held), pad.game?.home())
    if (pad.game && (hit('map') || (hit('no') && list[0]?.closest('#map')))) pad.game.map()
  } else if (pad.lens) {
    // Looking through the camera, either stick turns it.
    Object.assign(pad, REST, {
      look: { x: now.look.x || now.x, y: now.look.y || now.y },
      zoom: (held.go ? 1 : 0) - (held.brake ? 1 : 0),
    })
    if (hit('no') || hit('photo') || hit('away')) pad.lens.close()
    else if (hit('act')) pad.lens.take()
  } else if (pad.game) {
    Object.assign(pad, steer(now.x, now.y), { x: now.x, y: now.y, look: now.look, grab: held.flick, shape: held.shape })
    if (held.go) pad.forward = true
    if (held.brake) pad.back = true
    // Nobody can hold the stick down for long, so one press lasts until they stop pushing on.
    pad.sprint = pad.forward && (pad.sprint || hit('sprint'))
    // The buttons with a cross on them are keys, and so is the big one, which does whatever makes sense now.
    for (const k of ['act', 'use', ...Object.keys(KEYS)])
      if (hit(k)) {
        const code = KEYS[k] || pad.game[k]()
        if (code) pad.game.press((pressed[k] = code))
      } else if (!held[k] && pressed[k]) {
        pad.game.release(pressed[k])
        delete pressed[k]
      }
    if (hit('flick')) pad.game.flick(Math.abs(now.x) > 0.2 ? -Math.sign(now.x) : 0)
    if (hit('view')) pad.game.view()
    if (hit('photo')) pad.game.photo()
    if (hit('mute')) pad.game.press('KeyN')
    if (hit('map')) pad.game.map()
    if (hit('away')) pad.game.away()
  }
  moved = to
  was = held
}
// A browser only tells of a pad once one of its buttons has been pressed.
function run() {
  if (![...navigator.getGamepads()].some(Boolean)) {
    running = false
    return poll()
  }
  poll()
  requestAnimationFrame(run)
}
if (globalThis.document) {
  const begin = () => {
    if (running) return
    running = true
    run()
  }
  addEventListener('gamepadconnected', begin)
  for (const e of ['keydown', 'pointerdown']) addEventListener(e, () => use(false), true)
  addEventListener('blur', drop)
}
