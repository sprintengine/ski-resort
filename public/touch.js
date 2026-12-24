// Skiing with your thumbs: a stick on the left to steer with and buttons on the right. Each fades while it is held.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// What a thumb that is `x` across and `y` down from the middle of the stick asks for, where 1 is the edge of it.
export function steer(x, y) {
  const l = Math.max(1, Math.hypot(x, y))
  x /= l
  y /= l
  const forward = y < -0.35,
    back = y > 0.45,
    // Pulling back and to the side is a hard stop, so a thumb that is only a little off straight does not count.
    rest = back ? 0.4 : 0.15,
    turn = clamp((Math.abs(x) - rest) / (0.7 - rest), 0, 1)
  return { turn: turn && -Math.sign(x) * turn, forward, back }
}

// `press` and `release` are told the key that a button stands for.
export function thumbs({ press, release }) {
  const $ = (q) => document.querySelector(q),
    zone = $('#steer'),
    stick = $('#stick'),
    knob = $('#stick i'),
    act = $('#act'),
    stop = $('#stop')
  const me = { on: matchMedia('(pointer: coarse)').matches, turn: 0, forward: false, back: false }
  let finger = null,
    mid = null,
    does = ''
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
    Object.assign(me, steer(x, y))
    knob.style.transform = `translate(${(x / l) * r * 0.6}px,${(y / l) * r * 0.6}px)`
  }
  const letGo = () => {
    finger = null
    Object.assign(me, steer(0, 0))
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

  const button = (o, code) => {
    let held = ''
    const up = () => {
      if (held) release(held)
      held = ''
      o.classList.remove('held')
    }
    o.onpointerdown = (e) => {
      o.setPointerCapture(e.pointerId)
      o.classList.add('held')
      press((held = code()))
    }
    o.onpointerup = o.onpointercancel = up
    return up
  }
  const ups = [button(act, () => (does === 'Skip' ? 'KeyE' : 'Space')), button(stop, () => 'KeyS')]
  me.drop = () => {
    letGo()
    for (const up of ups) up()
  }
  // The big button does whatever makes sense now. An empty name hides it.
  me.offer = (name) => {
    if (name === does) return
    does = name
    act.textContent = name
    act.hidden = !name
    stop.hidden = name !== 'Crouch'
  }
  addEventListener('pointerdown', (e) => e.pointerType === 'touch' && use(true), true)
  addEventListener('keydown', (e) => e.target.tagName !== 'INPUT' && use(false))
  addEventListener('contextmenu', (e) => me.on && e.target.tagName !== 'INPUT' && e.preventDefault())
  show()
  return me
}
