// Skiing with your thumbs: a stick on the left to steer with, and up to three buttons on the right. Each fades while it is held.
import { drawn } from './glyphs.js'
import { input, TABLE } from './input.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// What a stick that is `x` across and `y` down from the middle asks for, where 1 is the edge of it. A game pad steers like that, and so does a
// thumb in the air.
export function steer(x, y) {
  const l = Math.max(1, Math.hypot(x, y))
  x /= l
  y /= l
  const forward = y < -0.35,
    back = y > 0.45,
    // Pulling back and to the side is a hard stop, so a thumb that is only a little off straight does not count.
    rest = back ? 0.4 : 0.12,
    turn = clamp((Math.abs(x) - rest) / (back ? 0.3 : 0.8), 0, 1)
  return { turn: turn && -Math.sign(x) * turn, forward, back }
}

// On the snow a thumb points where to go on the screen, whichever way the skis lie. `cam` is the way that the camera looks and `yaw` the way
// that the skis point. Pulling down stops them, and a thumb near the middle asks for nothing.
export function thumbTo(x, y, cam, yaw) {
  const far = Math.hypot(x, y)
  if (y > 0.5 && Math.abs(x) < 0.6 * far) return { turn: 0, forward: false, back: true }
  if (far < 0.2) return { turn: 0, forward: false, back: false }
  const to = cam - Math.atan2(x, -y) - yaw,
    off = Math.atan2(Math.sin(to), Math.cos(to))
  // They turn round first and push on afterwards. `round` lets them come right round, also up a hill, and `aimed` says that
  // they stop turning by themselves once they go that way.
  const on = far > 0.45,
    near = Math.abs(off) < 0.9
  return { turn: Math.abs(off) < 0.05 ? 0 : clamp(off * 1.5, -1, 1), forward: on && near, back: false, aimed: on, ...(on && !near && { round: true }) }
}
// The same for the stick of a pad, whose triggers go on and brake. Only pulling it nearly straight down brakes as well, and whoever pulls it to
// one side and a little down goes across the hill and not back up it.
export function stickTo({ x, y, forward, brake }, cam, yaw) {
  const s = thumbTo(x, y > 0.5 && Math.abs(x) < 0.6 * Math.hypot(x, y) ? y : Math.min(0, y), cam, yaw)
  return { turn: s.turn, forward: forward && !s.back, back: brake || s.back, aimed: !!s.aimed }
}
// A pad's stick turns them to their own left, and that is also the left of the screen until they come towards the camera. From there on it would bring them
// round to the right of it. So a push that begins there takes them to the left of the screen by the shorter way, and one that began before
// ends once they point nearly at the camera. `at` remembers the push that is going on.
export function sided(at, turn, cam, yaw) {
  const side = Math.sign(turn)
  if (side !== at.side) Object.assign(at, { side, cam, back: Math.cos(yaw - cam) < Math.cos(2.2), over: false })
  const to = at.cam + (at.back ? side * (Math.PI / 2) : 0) - yaw,
    off = Math.atan2(Math.sin(to), Math.cos(to)) // how far it still is to their left
  if (at.back) return { turn: Math.abs(off) < 0.05 ? 0 : clamp(off * 1.5, -1, 1) * Math.abs(turn), aimed: true }
  // `over` keeps them from slipping past the camera and going round once more.
  const round = -off * side
  at.over = round > 2.8 || (at.over && round < 0)
  return { turn: at.over ? 0 : turn * clamp((3 - round) / 0.4, 0, 1), aimed: false }
}
// The keys as a stick, for whoever steers them like a thumb. A key takes a moment to be all the way down, so a tap is a small turn. `at` is
// where the stick is, and `x` and `y` are where the keys push it.
export function lean(at, x, y, dt) {
  // The brake lets go at once. On its way back it would ask for a turn, and a board would stay across the hill.
  if (y <= 0 && at.y > 0) {
    at.y = 0
    if (!x) at.x = 0
  }
  const l = Math.hypot(x, y) || 1,
    k = 1 - Math.exp(-dt * (x || y ? 7 : 12))
  at.x += (x / l - at.x) * k
  at.y += (y / l - at.y) * k
  return at
}
// Where the keys want to go. S is the brake and says nothing about the way: with A or D it would point back up the hill, and the skis would come round
// past across it. Once they had, A on its own would turn them to the right again.
export function keyed({ x, y }, brakes, cam, yaw) {
  if (!brakes) return thumbTo(x, y, cam, yaw)
  return { ...thumbTo(Math.sign(x) * Math.hypot(x, y), 0, cam, yaw), forward: false, back: true, round: false }
}
// In the air a thumb turns and flips them, but one that has only stayed where it was on the snow means nothing yet. `was` is where that was.
export const stays = (was, x, y) => !!was && Math.hypot(x - was.x, y - was.y) < 0.4

const TWICE = 350 // milliseconds between two taps that belong together
// Keeps a button while a finger is on it: what it stood for when it went down is what is let go of later, whatever it says by then.
// And it only goes away once the finger has, or the next tap would land on what is under it.
function button(el, { press, release }, code = () => el.does?.code) {
  let held = ''
  const show = () => {
    const { does } = el
    if (does || !held) el.style.visibility = does ? '' : 'hidden'
    el.inert = !does && !held
  }
  const up = () => {
    if (held) release(held)
    held = ''
    el.classList.remove('held')
    show()
  }
  el.onpointerdown = (e) => {
    if (held || !el.does) return
    el.setPointerCapture(e.pointerId)
    el.classList.add('held')
    press((held = code(e)))
  }
  el.onpointerup = el.onpointercancel = up
  show()
  return {
    up,
    offer(o) {
      if (el.does?.code === o?.code && el.does?.text === o?.text) return
      el.does = o
      if (o) el.replaceChildren(...(o.icon ? [drawn(o.icon)] : []), o.text)
      show()
    },
  }
}
// `press` and `release` are told the code that a button stands for, see input.js.
export function thumbs({ press, release }) {
  const $ = (q) => document.querySelector(q),
    zone = $('#steer'),
    stick = $('#stick'),
    knob = $('#stick i')
  const me = {
    get on() {
      return input.how === 'touch'
    },
    turn: 0,
    forward: false,
    back: false,
    x: 0,
    y: 0,
  }
  let finger = null,
    mid = null
  const move = (e) => {
    const r = stick.offsetWidth / 2,
      x = (e.clientX - mid.x) / r,
      y = (e.clientY - mid.y) / r,
      far = Math.hypot(x, y),
      l = Math.max(1, far)
    Object.assign(me, steer(x, y), { x, y })
    knob.style.transform = `translate(${(x / l) * r * 0.6}px,${(y / l) * r * 0.6}px)`
  }
  const letGo = () => {
    finger = null
    Object.assign(me, steer(0, 0), { x: 0, y: 0 })
    knob.style.transform = ''
    stick.classList.remove('held')
  }
  zone.onpointerdown = (e) => {
    if (finger !== null) return
    finger = e.pointerId
    zone.setPointerCapture(finger)
    // A thumb that lands beside the stick steers from where it landed, so nobody has to look for the stick.
    const b = stick.getBoundingClientRect()
    mid = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    if (Math.hypot(e.clientX - mid.x, e.clientY - mid.y) > b.width / 2) mid = { x: e.clientX, y: e.clientY }
    stick.classList.add('held')
    move(e)
  }
  zone.onpointermove = (e) => e.pointerId === finger && move(e)
  zone.onpointerup = zone.onpointercancel = (e) => e.pointerId === finger && letGo()

  let tapped = -1e9
  const to = { press, release },
    places = {
      big: button($('#act'), to),
      // Holding it in the air is a grab, and tapping it before that makes it a shape instead.
      second: button($('#grab'), to, (e) => {
        const { does } = $('#grab'),
          twice = e.timeStamp - tapped < TWICE
        tapped = e.timeStamp
        return does.name === 'grab' && twice ? TABLE.shape.code : does.code
      }),
      third: button($('#use'), to),
    }
  me.drop = () => {
    letGo()
    for (const k in places) places[k].up()
  }
  // What the buttons do now, from `offers` in input.js. One that has nothing to do is not there.
  me.offer = (all) => {
    for (const k in places) places[k].offer(all[k])
  }
  input.heard((how, was) => was === 'touch' && me.drop())
  addEventListener('contextmenu', (e) => me.on && e.target.tagName !== 'INPUT' && e.preventDefault())
  return me
}

// The words beside a round button, with the key that does the same. The key may change, so it is asked for whenever somebody points at it.
// `sign` is the picture of a button of a pad instead, from buttons.js.
export function tip(text, key, sign) {
  const o = document.createElement('span'),
    cap = document.createElement('kbd')
  o.className = 'tip'
  o.ariaHidden = 'true'
  o.append(text, ...(key ? [cap] : []))
  if (sign) o.insertAdjacentHTML('beforeend', sign)
  if (key) queueMicrotask(() => ['pointerenter', 'focus'].forEach((on) => o.parentElement?.addEventListener(on, () => (cap.textContent = key()))))
  return o
}
// The round buttons in the corner of a phone, for whatever has a place there in input.js, which is hardly anything but the menu. A click does what the key would. What they do and which key does
// it stands under the one that is pointed at.
export function row({ press, release }) {
  const el = document.querySelector('#icons'),
    all = new Map()
  let drawn = ''
  const build = () => {
    drawn = ''
    el.replaceChildren(
      ...input.top('snow').map(({ name }) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'disc'
        b.innerHTML = input.icon(name)
        b.ariaLabel = input.text(name)
        b.append(tip(input.text(name), () => input.name(name, 'keys')))
        b.dataset.is = name
        b.onclick = () => {
          b.blur()
          press(TABLE[name].code)
          release(TABLE[name].code)
        }
        all.set(name, b)
        return b
      }),
    )
  }
  input.topped(build)
  build()
  // Shows which of them do something now. The others keep their places.
  return (mode) => {
    const now = input.top(mode),
      text = now.map((o) => o.name + o.on).join()
    if (text === drawn) return
    drawn = text
    for (const { name, on } of now) all.get(name).style.visibility = on ? '' : 'hidden'
  }
}
