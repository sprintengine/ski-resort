// Game pads. The left stick steers just as a thumb on the glass does, and the pad can press every button on the page as well, so
// that nobody has to put it down. The title, the model and the game all use the same one.
import { input, sent } from './input.js'
import { KEYS } from './text.js'
import { steer } from './touch.js'
const DRIFT = 0.16 // a stick that nobody touches does not always come back to its middle

// A stick without its drift. It still reaches all the way to 1.
export function stick(x = 0, y = 0) {
  const l = Math.hypot(x, y)
  if (!(l > DRIFT)) return { x: 0, y: 0 }
  const k = Math.min(1, (l - DRIFT) / (1 - DRIFT)) / l
  return { x: x * k, y: y * k }
}
// How a stick turns the globe, as degrees of longitude and latitude to go on by: the earth follows the stick, so what is in front of you goes to
// the left when the stick does, and down when it does. A small push is a slow one, to stop at a place.
export function rolled(x, y) {
  const l = Math.min(1, Math.hypot(x, y))
  return { lon: -x * l || 0, lat: y * l || 0 }
}
const down = (b) => !!b && (b.pressed || b.value > 0.5)
// The buttons by name, in the order that a browser gives them: `a` is the lowest one, `b` the right one, `x` the left one and `y` the
// highest one, whatever is written on them.
const BUTTONS = 'a b x y lb rb lt rt view menu l3 r3 up down left right'.split(' ')
// What a pad is asked to do now. The numbers of the buttons are only known for a pad that the browser knows, so any other pad just
// has its stick and its first button.
export function read({ axes, buttons, mapping }) {
  const known = mapping === 'standard',
    left = stick(axes[0], axes[1])
  return {
    ...left,
    look: known ? stick(axes[2], axes[3]) : { x: 0, y: 0 },
    zoom: known ? (buttons[7]?.value || 0) - (buttons[6]?.value || 0) : 0,
    held: Object.fromEntries(BUTTONS.map((name, i) => [name, (known || !i) && down(buttons[i])])),
  }
}
// Which way a stick turns somebody over in the air. It has to be pushed well out, and a little off straight still means straight.
export function whirls({ x, y }) {
  const across = Math.abs(x),
    along = Math.abs(y)
  return { far: Math.hypot(x, y) > 0.6, side: across > 0.3 && across > along / 2 ? -Math.sign(x) : 0, forward: y < -0.3 && along > across / 2, back: y > 0.3 && along > across / 2 }
}
// What is written on the buttons, and which `kind` of pad it is. buttons.js draws them.
export function labels(id = '') {
  const { up, down, left, right } = KEYS.cross,
    kind = /playstation|dualshock|dualsense|054c/i.test(id) ? 'playstation' : /nintendo|joy-con|pro controller|057e/i.test(id) ? 'nintendo' : 'xbox',
    [a, b, x, y, lb, rb, l3, r3, view, menu, lt, rt] =
      kind === 'playstation'
        ? ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L3', 'R3', 'Share', 'Options', 'L2', 'R2']
        : kind === 'nintendo'
          ? ['B', 'A', 'Y', 'X', 'L', 'R', KEYS.leftStick, KEYS.rightStick, '−', '+', 'ZL', 'ZR']
          : ['A', 'B', 'X', 'Y', 'LB', 'RB', KEYS.leftStick, KEYS.rightStick, 'View', 'Menu', 'LT', 'RT']
  return { kind, a, b, x, y, lb, rb, l3, r3, view, menu, lt, rt, up, down, left, right }
}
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
// One push of the stick is one step in a menu. A thumb is never quite still, so a stick that only just counts would count again and again.
// Once it has been pushed it has to come well back, or go clearly to another side, before it counts anew.
export function pushes(out = 0.6, back = 0.35) {
  let to = { x: 0, y: 0 }
  return (x, y) => {
    const along = x * to.x + y * to.y,
      across = Math.abs(x * to.y) + Math.abs(y * to.x)
    if (along > back && across < along * 1.3) return to
    const side = Math.abs(x) > Math.abs(y),
      far = side ? x : y
    return (to = Math.abs(far) > out ? { x: side ? Math.sign(far) : 0, y: side ? 0 : Math.sign(far) } : { x: 0, y: 0 })
  }
}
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

// Which of the places `all`, each as [x, y], somebody comes to who goes from `from` to one side. `dx` and `dy` point there. The answer is
// the number of it, or -1 when there is nothing that way.
export function toward(from, all, dx, dy) {
  let best = -1,
    near = Infinity
  all.forEach(([x, y], i) => {
    const on = (x - from[0]) * dx + (y - from[1]) * dy,
      off = Math.abs((x - from[0]) * dy - (y - from[1]) * dx)
    if (on < 4 || off > on * 2) return
    // What stands in the same row or column comes before what is a little nearer but not in line.
    const far = off < 12 ? on * 0.6 : on + off * 2
    if (far < near) [best, near] = [i, far]
  })
  return best
}

// The same for buttons of any width that stand in rows, each as [left, top, width, height]. Up and down goes to the next row and never
// past one, and to the side stays in the row. Their middles say little: a long name has its middle far from that of a short one below it.
export function nextRow(from, all, dx, dy) {
  let best = -1,
    near = Infinity
  const [x, y, w, h] = from
  all.forEach(([x2, y2, w2, h2], i) => {
    const gapX = Math.max(x2 - x - w, x - x2 - w2),
      gapY = Math.max(y2 - y - h, y - y2 - h2),
      on = (x2 + w2 / 2 - x - w / 2) * dx + (y2 + h2 / 2 - y - h / 2) * dy
    // It has to lie beyond where you are, and to the side also beside it.
    if (on < 4 || (dx ? gapX < -4 || gapY > -4 : gapY < -4)) return
    // Between two in the same row it is the one that is over or under where you are, and then the one that begins where this does.
    const far = dx ? gapX + Math.abs(y2 - y) * 0.1 : gapY + Math.max(0, gapX) * 0.15 + Math.abs(x2 - x) * 0.01
    if (far < near) [best, near] = [i, far]
  })
  return best
}

// The cross is the same as the stick only where there is a list to choose from, or the helicopter to fly. Elsewhere it has the jobs in TABLE.
const CROSS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' },
  CROSSES = ['queue', 'fly']
const REST = { ...steer(0, 0), x: 0, y: 0, look: { x: 0, y: 0 }, zoom: 0, sprint: false, brake: false, go: false, leaves: false }
const coarse = globalThis.matchMedia?.('(pointer: coarse)').matches
// A tablet stops the page by itself when you leave it, and does not always say that it has the focus.
export const inUse = () => !document.hidden && (coarse || document.hasFocus())
export const pad = {
  ...REST,
  id: '',
  names: labels(),
  game: null, // what main.js does with it
  // Whether a pad was the last thing that you used.
  get on() {
    return input.how === 'pad'
  },
  drop,
  poll,
  screen,
}
input.names = pad.names

/* ---------- whatever has buttons ---------- */
// Everything that lies in front of the game says here how a pad works it, or somebody who has nothing else is stuck. The one that came
// last is the one that counts. The answer of `screen` takes it away again. Only `stops` has to be there.
//   stops()   the buttons that can be chosen, in their order. One with `adjust(by)` is changed by going to the side.
//   on()      whether it is there now, for a screen that is always known, such as a list that comes and goes
//   first     it lies over all of the others, whenever it came
//   pull      B is the same as pulling the stick back in play, which leaves a station
//   back()    what B does, and close() what Menu does, which is the same as `back` when it is left out
//   turn(by)  what LB and RB do, which is to go to the page before and the one after
//   walk      the buttons stand all over the screen, so the stick goes to the nearest one that way, and not to the next one.
//             With 'rows' they stand in rows and are of any width, and up and down goes from row to row.
//   jump(x, y)   there are places on it besides the buttons, as on a map. The stick goes from one to the next, and back up to the
//             buttons when there is none that way. The answer says whether there was one.
//   look(x, y, nearer)   the right stick, and the triggers, on every frame, from -1 to 1
//   roam(x, y)   the left stick, on every frame, for something that is moved about. Only the cross goes from button to button then.
//             With `walk` as well, the stick is only for that while the answer is not false, and the cross goes to the nearest button.
//   step(dx, dy)   with `walk`, which button comes next on that side, or nothing to let the pad find it
//   begin()   which button is chosen when none is, or nothing if none should be now. Without it that is the first one.
//   also      what any other button does, such as { view() {}, y() {} }
const screens = []
function screen(o) {
  screens.push(o)
  return () => {
    const i = screens.indexOf(o)
    if (i >= 0) screens.splice(i, 1)
  }
}
const front = () => {
  const there = screens.filter((s) => s.on?.() ?? true)
  return there.findLast((s) => s.first) || there.at(-1)
}

let was = {}, // the buttons that were down the last time
  crossed = false, // whether the cross was last used in the game itself
  moved = '', // the way that the stick was pushed
  far = false, // whether it is pushed out on a map
  sprint = false,
  rim = 0, // when the stick reached its edge
  pressed = {}, // the codes of the buttons that are down
  running = false
const nudge = repeater(),
  hop = repeater(420, 200),
  push = pushes(),
  gone = []
// Whoever wants to know that the pad which you are using has gone.
pad.gone = (f) => void gone.push(f)
input.heard((how, was) => was === 'pad' && drop())
function drop() {
  for (const k in pressed) pad.game?.release(pressed[k])
  pressed = {}
  sprint = false
  rim = 0
  Object.assign(pad, REST)
  front()?.look?.(0, 0)
  front()?.roam?.(0, 0)
}
const wayOf = way // `work` has a way of its own
function work(s, pushed, hit, fresh) {
  const now = { ...pushed, ...push(pushed.x, pushed.y) } // for what goes step by step
  const list = s.stops(),
    i = list.indexOf(document.activeElement),
    go = (o) => o?.focus({ preventScroll: true, focusVisible: true }),
    { held } = now
  let way = '',
    there = i >= 0 // whether something is chosen
  // A pad that the browser does not know has no cross, so there the stick has to go on choosing.
  const roams = s.roam && (now.known || !s.walk) && s.roam(pushed.x, pushed.y) !== false
  if (roams && !s.walk) {
    const to = (held.right || held.down ? 1 : 0) - (held.left || held.up ? 1 : 0)
    way = to ? String(to) : ''
    if (i >= 0 && to && way !== moved) go(list[(i + to + list.length) % list.length])
  } else if (s.jump) {
    far = Math.hypot(pushed.x, pushed.y) > (far ? 0.35 : 0.6)
    const x = (far && pushed.x) || (held.right ? 1 : 0) - (held.left ? 1 : 0),
      y = (far && pushed.y) || (held.down ? 1 : 0) - (held.up ? 1 : 0),
      goes = hop(x || y ? 10 + Math.round((Math.atan2(y, x) / Math.PI) * 4) : 0, performance.now()),
      to = wayOf(now)
    there ||= !!document.activeElement?.matches('.node')
    way = to ? String(to) : ''
    // One push goes to one of them, and never to a button and to a place as well.
    if (goes && !fresh && (i < 0 || y > 0.5)) {
      if (s.jump(x, y)) there = true
      else if (y < -0.5) {
        go(list[0])
        there = true
      }
    } else if (i >= 0 && to && way !== moved) go(list[(i + to + list.length) % list.length])
  } else if (s.walk) {
    const x = (held.right ? 1 : 0) - (held.left ? 1 : 0) || (roams ? 0 : now.x),
      y = (held.down ? 1 : 0) - (held.up ? 1 : 0) || (roams ? 0 : now.y)
    way = x || y ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up') : ''
    if (i >= 0 && way && way !== moved) {
      const box = (o) => {
          const { x, y, width, height } = o.getBoundingClientRect()
          return [x, y, width, height]
        },
        mid = (o) => {
          const [x, y, w, h] = box(o)
          return [x + w / 2, y + h / 2]
        },
        rows = s.walk === 'rows',
        place = rows ? box : mid,
        [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[way]
      go(s.step?.(dx, dy) || list[(rows ? nextRow : toward)(place(list[i]), list.map(place), dx, dy)])
    }
  } else {
    const sides = list[i]?.adjust,
      to = sides ? updown(now) : wayOf(now),
      side = nudge(sides ? sideways(now) : 0, performance.now())
    way = to ? String(to) : ''
    if (i >= 0 && to && way !== moved) go(list[(i + to + list.length) % list.length])
    else if (side) list[i].adjust(side)
  }
  moved = way
  // The first press only shows which button is chosen.
  if (!there) go(s.begin ? s.begin() : list[0])
  else if (hit('a') && !fresh) document.activeElement.click()
  if (hit('b')) s.back?.()
  else if (hit('menu') && !fresh) (s.close || s.back || (() => i >= 0 && list[i].click()))()
  else if (hit('lb')) s.turn?.(-1)
  else if (hit('rb')) s.turn?.(1)
  for (const k in s.also) if (hit(k)) s.also[k]()
  s.look?.(now.look.x, now.look.y, now.zoom)
  if (s.pull) pad.back = held.b
}
function play(now, hit) {
  const { game } = pad,
    { held } = now,
    mode = game.mode(),
    s = steer(now.x, now.y),
    time = performance.now()
  // One press makes you sprint until you no longer go on. A pad without that button does it with the edge of the stick.
  if (!(s.forward || held.rt)) sprint = false
  else if (held.l3) sprint = true // also when it went down just before the stick was pushed
  if (!now.known && s.forward && Math.hypot(now.x, now.y) > 0.97) rim ||= time
  else rim = 0
  Object.assign(pad, s, { x: now.x, y: now.y, look: now.look, zoom: now.zoom, brake: !!held.lt, go: !!held.rt, leaves: !!held.b && mode === 'queue' && !input.has('leave'), sprint: sprint || (!!rim && time - rim > 250) })
  if (pad.go) pad.forward = true
  if (pad.brake || pad.leaves) pad.back = true
  // A button stands for a code from the moment that it goes down until it comes up, whatever happens in between. So a bumper that was
  // held at the take-off grabs nothing if it has already done something on the snow. The other one has not, so whoever is early gets a grab.
  for (const k in held) {
    const name = input.button(k, mode)
    if (hit(k) || (held[k] && !pressed[k] && name === 'grab')) {
      if (name === 'map') game.map()
      else if (name === 'menu') game.away()
      else if (name === 'flick') game.flick(Math.abs(now.x) > 0.2 ? -Math.sign(now.x) : 0)
      else {
        const code = name ? sent(name) : CROSSES.includes(mode) && CROSS[k]
        if (code && name !== 'sprint') game.press((pressed[k] = code))
      }
    } else if (!held[k] && pressed[k]) {
      game.release(pressed[k])
      delete pressed[k]
    }
  }
}
function poll() {
  if (!inUse()) return drop()
  const all = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected),
    each = all.map((p) => ({ id: p.id, known: p.mapping === 'standard', ...read(p) })),
    busy = (p) => Object.values(p.held).some(Boolean) || Math.hypot(p.x, p.y) > 0.4 || Math.hypot(p.look.x, p.look.y) > 0.4,
    // Whichever pad is being used counts, and otherwise the one that was used last.
    now = each.find(busy) || each.find((p) => p.id === pad.id) || each[0]
  if (!now) {
    was = {}
    if (!pad.on) return
    input.set(coarse ? 'touch' : 'keys')
    for (const f of gone) f()
    return
  }
  const fresh = busy(now) && !pad.on
  if (fresh || pad.id !== now.id) Object.assign(pad, { id: now.id, names: (input.names = labels(now.id)) })
  if (fresh) input.set('pad')
  if (!pad.on) return void (was = now.held)
  const before = was,
    hit = (k) => now.held[k] && !before[k],
    s = front()
  was = now.held
  // What opened a list with the cross is still down in the next picture, and must not go through the list as well.
  let seen = now
  if (!s) crossed = true
  else if (crossed) {
    if (['up', 'down', 'left', 'right'].some((k) => now.held[k])) seen = { ...now, held: { ...now.held, up: false, down: false, left: false, right: false } }
    else crossed = false
  }
  if (s) {
    if (Object.keys(pressed).length || pad.x || pad.y || pad.forward || pad.back) drop()
    work(s, seen, hit, fresh)
  } else if (pad.game) play(now, hit)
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
    },
    show = () => ['keys', 'touch', 'pad'].forEach((how) => document.body.classList.toggle(how, how === input.how))
  input.set(coarse ? 'touch' : 'keys')
  input.heard(show)
  show()
  addEventListener('gamepadconnected', begin)
  // Whatever was used last counts, on any machine.
  addEventListener('keydown', (e) => e.target.tagName !== 'INPUT' && input.set('keys'), true)
  addEventListener('pointerdown', (e) => input.set(e.pointerType === 'mouse' ? 'keys' : 'touch'), true)
  addEventListener('blur', drop)
}
