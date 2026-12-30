// Skiing with your thumbs: a stick on the left to steer with, and up to three buttons on the right. Each fades while it is held.
import { drawn } from './glyphs.js'
import { input, TABLE } from './input.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// What a stick that is `x` across and `y` down from the middle asks for, where 1 is the edge of it, if to the side means their own left and right. It
// does in the air, and everywhere for whoever has chosen that in the settings.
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

// Turns them to where a push points on the screen, by the shorter way and whichever way the skis lie. `cam` is the way that the camera looks and `yaw`
// the way that the skis point. A push near the middle asks for nothing, and a small one turns them gently.
export function headTo(x, y, cam, yaw, dir = 0) {
  const far = Math.min(1, Math.hypot(x, y))
  if (far < 0.2) return { turn: 0, forward: false, back: false }
  const to = cam - Math.atan2(x, -y) - yaw
  let off = Math.atan2(Math.sin(to), Math.cos(to))
  // Straight behind them both ways round are as short, so they go on the way that they have begun, which is `dir`.
  if (off * dir < 0 && Math.abs(off) > 2.4) off += dir * Math.PI * 2
  // They turn round first and push on afterwards. `round` lets them come right round, also up a hill, and `aimed` says that
  // they stop turning by themselves once they go that way.
  const on = far > 0.45,
    near = Math.abs(off) < 0.9
  return {
    turn: Math.abs(off) < 0.05 ? 0 : clamp(off * 5, -1, 1) * Math.min(1, far * 1.1),
    forward: on && near,
    back: false,
    aimed: on,
    ...(on && !near && { round: true }),
  }
}
// Which way a push goes: 1 or -1 to the side, 'back' towards the camera, or 0. The view stays as it is meanwhile, see main.js, or what the push
// means would turn round with it.
export const sideOf = (x, y) => (y > 0.35 && y > 0.62 * Math.hypot(x, y) ? 'back' : Math.abs(x) > 0.3 && Math.abs(x) > 0.9 * Math.abs(y) ? Math.sign(x) : 0)
const SLOW = 1.2, // metres a second, below which pulling back no longer brakes
  WALKS = 4.5, // and below which a push to one side takes them there with their poles
  STANDS = 0.5 // seconds that they stand before pulling back brings them up the hill
// What everybody steers with on the snow: a thumb, the stick of a game pad and the keys. The way that you push is the way that they go on the screen.
// Pulling back brakes while they are moving. Once they stand they turn round and come towards the camera, also up a hill, and at once if
// they stood already. `brake` only ever brakes, `on` pushes on, and `climbs` is whether they may go back at all.
// `at` remembers the push that is going on, and `at.by` is how far the view has come round since it began, for whoever turns the view to add to.
export const newPush = () => ({ side: 0, by: 0, dir: 0, climbs: false, stood: 0, was: false })
export function pushTo(at, { x, y, brake = false, on = false }, cam, yaw, { speed, dt, climbs = true }) {
  const far = Math.min(1, Math.hypot(x, y)),
    pulls = sideOf(x, y) === 'back',
    down = far > 0.3 && y > 0.3 * far // back and to the side counts too, but does not brake
  if (brake || !down || !climbs) Object.assign(at, { climbs: false, stood: 0, was: down })
  else {
    if (speed < SLOW) at.stood += dt
    if (speed < SLOW && (!at.was || at.stood > STANDS)) at.climbs = true
    at.was = true
  }
  const side = at.climbs ? 'back' : sideOf(x, y)
  if (side !== at.side) Object.assign(at, { side, by: 0, dir: 0 })
  cam -= at.by
  if (brake || (pulls && !at.climbs)) {
    // Braking and turning goes across the hill and not back up it. A push that is only a little off straight does not count.
    const much = clamp((Math.abs(x) - (pulls ? 0.4 : 0.12)) / (pulls ? 0.3 : 0.8), 0, 1)
    return { turn: much && headTo(Math.sign(x), 0, cam, yaw).turn * much, forward: false, back: true }
  }
  // Whoever is still moving and pushes to one side and a little down goes to that side.
  const to = headTo(x, at.climbs ? y : Math.min(0, y), cam, yaw, at.dir)
  if (!at.dir || Math.abs(to.turn) < 0.9) at.dir = Math.sign(to.turn)
  // Once they run, going to one side is a turn and no wish to go faster.
  return { ...to, forward: on || (to.forward && (at.climbs || y < -0.35 || speed < WALKS)) }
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
// In the air a push turns and flips them, but one that has only stayed where it was on the snow means nothing yet. `was` is where that was.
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
