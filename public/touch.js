// Skiing with your thumbs: a stick on the left to steer with and a button on the right. Each fades while it is held.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// What a thumb that is `x` across and `y` down from the middle of the stick asks for, where 1 is the edge of it.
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

const RIM = 0.25 // for how many seconds a thumb at the upper edge of the stick has to stay there to skate off fast
// Whether a thumb does that. `since` is when it got there, or 0. It stays until the thumb leaves the edge.
export const rim = (x, y, since, now) => (y < -0.35 && Math.hypot(x, y) >= 1 ? since || now : 0)
const TWICE = 350 // milliseconds between two taps that belong together
// `press` and `release` are told the key that a button stands for.
export function thumbs({ press, release }) {
  const $ = (q) => document.querySelector(q),
    zone = $('#steer'),
    stick = $('#stick'),
    knob = $('#stick i'),
    act = $('#act'),
    hand = $('#grab')
  const me = {
    on: matchMedia('(pointer: coarse)').matches,
    turn: 0,
    forward: false,
    back: false,
    x: 0,
    y: 0,
    grab: false,
    shape: false,
    get sprint() {
      return !!edge && performance.now() - edge > RIM * 1000
    },
  }
  let edge = 0,
    finger = null,
    mid = null,
    does = '',
    code = 'Space'
  const show = () => document.body.classList.toggle('touch', me.on)
  const use = (on) => {
    if (on === me.on) return
    me.on = on
    if (!on) me.drop()
    show()
  }
  const move = (e) => {
    const r = stick.offsetWidth / 2,
      x = (e.clientX - mid.x) / r,
      y = (e.clientY - mid.y) / r,
      l = Math.max(1, Math.hypot(x, y))
    Object.assign(me, steer(x, y), { x, y })
    edge = rim(x, y, edge, performance.now())
    knob.style.transform = `translate(${(x / l) * r * 0.6}px,${(y / l) * r * 0.6}px)`
  }
  const letGo = () => {
    finger = null
    edge = 0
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

  let held = ''
  const unpress = () => {
    if (held) release(held)
    held = ''
    act.classList.remove('held')
  }
  act.onpointerdown = (e) => {
    act.setPointerCapture(e.pointerId)
    act.classList.add('held')
    held = code
    press(held)
  }
  act.onpointerup = act.onpointercancel = unpress
  // The other button is only there in the air. Holding it is a grab, and tapping it before that makes it a shape instead.
  let tapped = -1e9
  const loose = () => {
    me.grab = me.shape = false
    hand.classList.remove('held')
  }
  hand.onpointerdown = (e) => {
    hand.setPointerCapture(e.pointerId)
    hand.classList.add('held')
    me[e.timeStamp - tapped < TWICE ? 'shape' : 'grab'] = true
    tapped = e.timeStamp
  }
  hand.onpointerup = hand.onpointercancel = loose
  me.hide = () => use(false)
  me.drop = () => {
    letGo()
    unpress()
    loose()
  }
  // The big button does whatever makes sense now, which is the key `stands`. An empty name hides it.
  me.offer = (name, inAir = false, stands = 'Space') => {
    code = stands
    if (hand.hidden === inAir) {
      hand.hidden = !inAir
      if (!inAir) loose()
    }
    if (name === does) return
    does = name
    act.textContent = name
    act.hidden = !name
  }
  addEventListener('pointerdown', (e) => e.pointerType === 'touch' && use(true), true)
  addEventListener('keydown', (e) => e.target.tagName !== 'INPUT' && use(false))
  addEventListener('contextmenu', (e) => me.on && e.target.tagName !== 'INPUT' && e.preventDefault())
  show()
  return me
}
