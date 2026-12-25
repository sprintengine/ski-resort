// Turning the model round, pointing at its mountains, and flying into the one that is chosen. Nothing is drawn while nothing moves.
import * as THREE from 'three'
import { AREAS } from './areas.js'
import { hit } from './carve.js'
import { relief } from './relief.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const IDLE = 0.07, // how fast it turns by itself, in radians a second
  FLIGHT = 2.2, // seconds
  FOV = 26,
  DOTS = 2.4e6 // the most that it draws, so that it stays smooth and small on a big tablet

// Tells a press from a drag. A finger is less steady than a mouse, so it may move further.
export function hand() {
  let from = null,
    trail = []
  return {
    get down() {
      return !!from
    },
    get dragging() {
      return !!from?.far
    },
    start(e) {
      if (from) return false
      from = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false, slack: e.pointerType === 'mouse' ? 5 : 10 }
      trail = [{ x: e.clientX, t: e.timeStamp }]
      return true
    },
    // How far it has moved since the last time, once it is a drag.
    move(e) {
      if (e.pointerId !== from?.id) return null
      const dx = e.clientX - from.x,
        dy = e.clientY - from.y
      if (!from.far && Math.hypot(dx, dy) < from.slack) return null
      from.far = true
      from.x = e.clientX
      from.y = e.clientY
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { x: e.clientX, t: e.timeStamp }]
      return { dx, dy }
    },
    // What it was: nothing, a press, or a drag that ended at so many pixels a second.
    end(e) {
      if (e.pointerId !== from?.id) return null
      const { far } = from,
        [a] = trail,
        b = trail.at(-1),
        still = e.timeStamp - b.t > 60
      from = null
      return { press: !far && e.type === 'pointerup', speed: far && !still && b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0 }
    },
  }
}

// `el` holds the canvas, and gets a button for each mountain.
export async function model(el) {
  const carver = new Worker(new URL('./carve.js', import.meta.url), { type: 'module' }),
    shape = await new Promise((done, failed) => {
      carver.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done(data))
      carver.onerror = (e) => failed(new Error(e.message || 'The model did not load'))
      carver.postMessage('')
    }).finally(() => carver.terminate())
  const canvas = el.querySelector('canvas'),
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }),
    { scene, blocks, shared, shine, free } = relief(shape),
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    view = { yaw: 0, up: 0.5, spin: 0, tip: 0 },
    keys = new Set(),
    finger = hand()
  let far = 6,
    idle = true, // until somebody touches it
    lit = null,
    pressed = null, // the mountain whose name the finger went down on
    dragged = false,
    mouse = null, // where the mouse is, while it is over the model
    flight = null,
    going = 0,
    last = 0,
    open = false,
    picked
  const pick = new Promise((done) => (picked = done))

  const buttons = blocks.map((b) => {
    const o = document.createElement('button')
    o.textContent = AREAS.find((a) => a.id === b.id).name
    o.onfocus = () => o.matches(':focus-visible') && light(b)
    o.onblur = () => lit === b && !flight && light(null)
    o.onclick = (e) => (e.detail === 0 || !dragged) && go(b) // from the keyboard or a screen reader
    el.append(o)
    return o
  })
  function size() {
    const w = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(DOTS / w / h)))
    gl.setSize(w, h, false)
    gl.getDrawingBufferSize(shared.res.value)
    cam.aspect = w / h
    // The whole table fits across the screen, except that a narrow one cuts a little off its edges.
    const half = Math.tan((FOV * Math.PI) / 360)
    far = Math.max(1.0 / half, 1.29 / (half * cam.aspect) / (cam.aspect < 1 ? 1.3 : 1))
  }
  const target = new THREE.Vector3()
  function place() {
    const f = flight?.f ?? 0,
      up = mix(view.up, 0.42, f),
      away = far * (0.62 / far) ** f,
      side = Math.cos(up) * away
    target.set(0, 0.08, 0)
    // It turns towards the mountain sooner than it comes near, so that the mountain is in front all the way.
    if (flight) target.lerp(flight.to, 1 - (1 - f) ** 2.2)
    cam.position.set(target.x + Math.sin(view.yaw) * side, target.y + Math.sin(up) * away, target.z + Math.cos(view.yaw) * side)
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    shared.foc.value = shared.res.value.y / 2 / Math.tan((cam.fov * Math.PI) / 360)
    shine(view.yaw)
  }
  const spot = new THREE.Vector3()
  function name() {
    blocks.forEach((b, i) => {
      spot.fromArray(b.label).project(cam)
      const wide = buttons[i].offsetWidth / 2 + 12,
        x = clamp((spot.x * 0.5 + 0.5) * el.clientWidth, wide, el.clientWidth - wide),
        y = Math.max(60, (0.5 - spot.y * 0.5) * el.clientHeight - 14)
      buttons[i].style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
    })
  }
  const ray = new THREE.Raycaster()
  function under(x, y) {
    const box = el.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((x - box.x) / box.width) * 2 - 1, 1 - ((y - box.y) / box.height) * 2), cam)
    const from = ray.ray.origin.toArray(),
      way = ray.ray.direction.toArray()
    let best = null,
      near = Infinity
    for (const b of blocks) {
      const t = hit(b, from, way)
      if (t < near) [best, near] = [b, t]
    }
    return best
  }
  function light(b) {
    if (lit === b) return
    lit = b
    if (b) idle = false
    blocks.forEach((o, i) => buttons[i].classList.toggle('lit', o === b))
    el.classList.toggle('over', !!b)
    wake()
  }
  const point = () => mouse && !finger.dragging && !flight && light(under(mouse.x, mouse.y))

  function frame(now) {
    going = 0
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false
    shared.drift.value += dt
    if (flight) {
      flight.t += dt / FLIGHT
      const t = Math.min(1, flight.t)
      if (!calm.matches) flight.f = t * t * t * (t * (t * 6 - 15) + 10)
      busy = t < 1
      if (!busy) flight.done()
    } else {
      const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0),
        tip = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
        slow = idle && !calm.matches ? IDLE : 0
      if (!finger.down) {
        view.spin += ((turn ? turn * 1.5 : slow) - view.spin) * ease(turn ? 9 : 3.2, dt)
        view.tip += (tip * 0.8 - view.tip) * ease(9, dt)
        if (!turn && !slow && Math.abs(view.spin) < 0.004) view.spin = 0
        if (!tip && Math.abs(view.tip) < 0.004) view.tip = 0
        view.yaw += view.spin * dt
        view.up = clamp(view.up + view.tip * dt, 0.2, 1.15)
      }
      busy = !!(view.spin || view.tip)
    }
    for (const b of blocks) {
      for (const [what, to] of [
        ['lit', lit === b ? 1 : 0],
        ['dim', lit && lit !== b ? 0.55 : 0],
      ]) {
        const u = b.light[what],
          left = to - u.value
        u.value = Math.abs(left) < 0.004 ? to : u.value + left * ease(to ? 4.5 : 3.5, dt)
        busy ||= u.value !== to
      }
    }
    place()
    if (!flight) name()
    gl.render(scene, cam)
    if (busy) {
      if (view.spin && !flight) point()
      wake()
    }
  }
  function wake() {
    if (going || !open) return
    // After a rest the first step is a short one, or everything would jump.
    if (performance.now() - last > 100) last = performance.now() - 16
    going = requestAnimationFrame(frame)
  }

  function go(b) {
    if (flight || !open) return
    light(b)
    keys.clear()
    el.inert = true
    const arrived = new Promise((done) => {
      // Whoever has asked for less motion stays where they are, and sees the mountain light up.
      flight = { t: calm.matches ? 1 : 0, f: 0, to: new THREE.Vector3(...b.top), done }
    })
    picked({ id: b.id, arrived })
    wake()
  }

  const stop = new AbortController(),
    on = (to, what, f) => to.addEventListener(what, f, { signal: stop.signal })
  on(el, 'pointerdown', (e) => {
    if (flight || e.button || !finger.start(e)) return
    el.setPointerCapture(e.pointerId)
    idle = dragged = false
    view.spin = view.tip = 0
    pressed = blocks[buttons.indexOf(e.target)]
    if (e.pointerType !== 'mouse') light(pressed || under(e.clientX, e.clientY))
  })
  on(el, 'pointermove', (e) => {
    if (flight) return
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }
    const by = finger.move(e)
    if (by) {
      if (e.pointerType !== 'mouse') light(null)
      view.yaw -= by.dx * 0.0062
      view.up = clamp(view.up + by.dy * 0.004, 0.2, 1.15)
      wake()
    } else if (!finger.down) point()
  })
  for (const what of ['pointerup', 'pointercancel'])
    on(el, what, (e) => {
      const was = finger.end(e)
      if (!was || flight) return
      dragged = !was.press
      const b = was.press && (pressed || under(e.clientX, e.clientY))
      if (b) return go(b)
      if (e.pointerType !== 'mouse') light(null)
      else point()
      view.spin = calm.matches ? 0 : clamp(-was.speed * 0.0062, -5, 5)
      wake()
    })
  on(el, 'pointerleave', (e) => {
    mouse = null
    if (e.pointerType === 'mouse' && !flight && !finger.down) light(null)
  })
  on(window, 'keydown', (e) => {
    if (!open || flight || !/^Arrow/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    idle = false
    keys.add(e.key)
    wake()
  })
  on(window, 'keyup', (e) => keys.delete(e.key))
  on(window, 'blur', () => keys.clear())
  on(window, 'resize', () => {
    if (flight?.t >= 1) return // the picture is stretched for the moment that is left
    size()
    if (open) wake()
  })
  // Some browsers throw a still picture away while the page is out of sight.
  on(document, 'visibilitychange', () => !document.hidden && wake())

  size()
  // On a tall screen the mountains stand one behind the other, so that both of them are large.
  view.yaw = cam.aspect < 0.8 ? 0.95 : 0.3
  place()
  await gl.compileAsync(scene, cam)
  gl.render(scene, cam)
  return {
    picked: pick,
    show() {
      open = true
      name()
      wake()
    },
    // Lets go of everything. The canvas must be out of sight by then.
    free() {
      open = false
      stop.abort()
      cancelAnimationFrame(going)
      free()
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    view,
    gl,
    at: (id) => {
      const b = blocks.find((o) => o.id === id),
        p = new THREE.Vector3(b.x, b.height(b.x, 0), 0).project(cam)
      return [(p.x * 0.5 + 0.5) * el.clientWidth, (0.5 - p.y * 0.5) * el.clientHeight]
    },
  }
}
