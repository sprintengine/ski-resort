// Turning the model round, pointing at its mountains, and flying into the one that is chosen. Nothing is drawn while nothing moves.
import * as THREE from 'three'
import { AREAS } from './areas.js'
import { hit } from './carve.js'
import { towards } from './places.js'
import { relief } from './relief.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const IDLE = 0.07, // how fast it turns by itself, in radians a second
  FLIGHT = 2.2, // seconds
  FOV = 26,
  NEAR = { mouse: 17, touch: 26 }, // how many pixels from a place to start still count as pointing at it
  CLOSE = [1300, 2600], // metres round you that a map shows at the least, and when it is opened
  NAMES = 60, // pixels that are kept free for a name above the mountains and below them
  DOTS = globalThis.matchMedia?.('(pointer: coarse)').matches ? 1.2e6 : 2.4e6 // the most that it draws, so that it stays smooth and small on a big tablet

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

// Where a place of the real land is on its block.
export function onBlock(b, { x, z }) {
  const { model: m } = AREAS.find((a) => a.id === b.id),
    u = ((x - m.x) / m.size) * 2 * b.deep,
    v = ((z - m.z) / m.size) * 2 * b.deep,
    X = b.x + (m.turned ? b.half - u : u - b.half),
    Z = b.z + (m.turned ? b.deep - v : v - b.deep)
  return [X, b.height(X, Z), Z]
}

// `el` holds the canvas, and gets a button for each mountain and for each place on it where you can start. With `map` it is a map of the
// mountain `map.only` that shows where `map.you()` is. It has `map.places` on it, except those that `map.knows(place)` says no to. Once
// one of them is chosen `map.chosen(place)` hears of it, and `map.go(place)` when it is chosen a second time. `map.others()` are the
// friends to show.
export async function model(el, map) {
  const upright = () => (el.clientWidth || innerWidth) < (el.clientHeight || innerHeight)
  // The mountains stand side by side on a wide screen, and one behind the other on a tall one.
  const shape = (tall) => {
    const carver = new Worker(new URL('./carve.js', import.meta.url), { type: 'module' })
    return new Promise((done, failed) => {
      carver.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done(data))
      carver.onerror = (e) => failed(new Error(e.message || 'The model did not load'))
      carver.postMessage({ tall, only: map?.only })
    }).finally(() => carver.terminate())
  }
  let made = relief(await shape(upright())),
    { blocks } = made
  const canvas = el.querySelector('canvas'),
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }),
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    view = { yaw: 0, up: 0, spin: 0, tip: 0 },
    fit = { away: 6, x: 0, y: 0 }, // how the camera stands so that the mountains fill the screen
    keys = new Set(),
    push = { x: 0, y: 0, in: 0 }, // the same from the stick and the triggers of a game pad, from -1 to 1
    finger = hand()
  let idle = !map, // until somebody touches it
    lit = null,
    node = null, // the place to start that is pointed at
    pressed = null, // the mountain whose name the finger went down on
    aimed = null, // the place that it went down on
    again = false, // and whether its name could be seen already
    dragged = false,
    mouse = null, // where the mouse is, while it is over the model
    flight = null,
    going = 0,
    last = 0,
    open = false,
    picked
  const pick = new Promise((done) => (picked = done))

  const nodes = []
  function dot(id, start, mine) {
    const o = document.createElement('button'),
      n = { o, id, start, p: null, x: 0, y: 0, seen: false }
    o.className = 'node'
    o.append(Object.assign(document.createElement('span'), { textContent: start.name }))
    if (map) o.classList.add(start.kind)
    o.onfocus = () => {
      if (!o.matches(':focus-visible') && !document.body.classList.contains('pad')) return
      if (map) come(n)
      else light(mine(), n)
    }
    o.onblur = () => node === n && !flight && light(null)
    // This is from the keyboard, a game pad or a screen reader. The others are heard below.
    o.onclick = (e) => e.detail === 0 && (!map || chosen === n ? go(mine(), n) : choose(n))
    el.append(o)
    return n
  }
  const you = map && el.appendChild(Object.assign(document.createElement('i'), { className: 'you' }))
  const buttons = blocks.map(({ id }) => {
    const mine = () => blocks.find((b) => b.id === id)
    const o = document.createElement('button')
    o.textContent = AREAS.find((a) => a.id === id).name
    o.onfocus = () => (o.matches(':focus-visible') || document.body.classList.contains('pad')) && light(mine())
    o.onblur = () => lit === mine() && !flight && light(null)
    o.onclick = (e) => (e.detail === 0 || !dragged) && go(mine()) // from the keyboard or a screen reader
    el.append(o)
    o.hidden = !!map
    const from = map?.you(),
      off = (p) => Math.hypot(p.x - from.x, p.z - from.z)
    // The Tab key comes to the places on a map in the order of how far they are from you.
    const starts = map ? [...map.places].sort((a, b) => off(a) - off(b)) : AREAS.find((a) => a.id === id).starts
    for (const start of starts) nodes.push(dot(id, start, mine))
    return { o, below: false, moving: 0 }
  })
  function size() {
    const w = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(DOTS / w / h)))
    gl.setSize(w, h, false)
    cam.aspect = w / h
  }
  // Enough spots on the blocks to know how much of the screen they take up.
  let spots = []
  // A map only has to show the land round one place, so the camera comes near by itself. `reach` is how far that goes, on the model.
  let reach = 0,
    whole = 0, // the reach that shows everything
    least = 0
  const centre = { x: 0, z: 0 }
  function round() {
    const [b] = blocks
    if (reach >= whole) return look()
    const inside = (x, z) => [clamp(x, b.x - b.half, b.x + b.half), clamp(z, b.z - b.deep, b.z + b.deep)],
      all = []
    for (const r of [0, 0.5, 1])
      for (let i = 0; i < (r ? 24 : 1); i++) {
        const a = (i / 12) * Math.PI,
          [x, z] = inside(centre.x + Math.cos(a) * r * reach, centre.z + Math.sin(a) * r * reach)
        all.push([x, b.height(x, z), z])
      }
    spots = [all]
  }
  function zoom(by, to) {
    if (!map || !open) return
    const was = reach
    reach = clamp(reach * by, least, whole)
    // Coming nearer, it moves towards what is pointed at.
    if (to && reach < was) {
      centre.x = mix(to[0], centre.x, reach / was)
      centre.z = mix(to[2], centre.z, reach / was)
    }
    round()
    wake()
  }
  // Shows a place that was come to with the keyboard or a pad, wherever it is.
  function come(n) {
    choose(n)
    if (reach < whole && Math.hypot(n.p[0] - centre.x, n.p[2] - centre.z) > reach * 0.55) {
      ;[centre.x, , centre.z] = n.p
      round()
    }
    wake()
  }
  let chosen = null // the place on a map that the next press goes to
  function choose(n) {
    chosen = n
    for (const k of nodes) k.o.classList.toggle('chosen', k === n)
    map.chosen?.(n ? n.start : null)
    wake()
  }
  const look = () => {
    for (const n of nodes) {
      const b = blocks.find((b) => b.id === n.id)
      n.p = onBlock(b, n.start)
    }
    spots = blocks.map((b) => {
      const all = [],
        N = 28 // close enough together that no peak falls between two of them
      for (let i = 0; i <= N; i++)
        for (let j = 0; j <= N; j++) {
          const x = b.x + ((i / N) * 2 - 1) * b.half,
            z = b.z + ((j / N) * 2 - 1) * b.deep
          all.push([x, b.height(x, z), z])
          if (i % N === 0 || j % N === 0) all.push([x, 0, z])
        }
      return all
    })
  }
  // Works out how near the camera can stand, and which way it must move, for every spot to be on the screen with room for the names.
  function best() {
    const high = Math.tan((FOV * Math.PI) / 360),
      ty = high * (1 - (2 * NAMES) / (el.clientHeight || innerHeight)),
      tx = high * cam.aspect * 0.97,
      [c, s, cu, su] = [Math.cos(view.yaw), Math.sin(view.yaw), Math.cos(view.up), Math.sin(view.up)]
    let [left, right, low, top] = [-9, -9, -9, -9]
    for (const [x, y, z] of spots.flat()) {
      const across = x * c - z * s,
        out = x * s + z * c,
        up = y * cu - out * su,
        near = out * cu + y * su
      left = Math.max(left, near - across / tx)
      right = Math.max(right, near + across / tx)
      low = Math.max(low, near - up / ty)
      top = Math.max(top, near + up / ty)
    }
    return { away: Math.max(left + right, low + top) / 2, x: ((right - left) * tx) / 2, y: ((top - low) * ty) / 2 }
  }
  const target = new THREE.Vector3()
  function place() {
    const { shared, shine } = made,
      f = flight?.f ?? 0,
      up = mix(view.up, 0.42, f),
      away = fit.away * (0.7 / fit.away) ** f,
      [c, s, cu, su] = [Math.cos(view.yaw), Math.sin(view.yaw), Math.cos(up), Math.sin(up)]
    target.set(fit.x * c - fit.y * su * s, fit.y * cu, -fit.x * s - fit.y * su * c)
    // It turns towards the mountain sooner than it comes near, so that the mountain is in front all the way.
    if (flight) target.lerp(flight.to, 1 - (1 - f) ** 2.2)
    cam.position.set(target.x + s * cu * away, target.y + su * away, target.z + c * cu * away)
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    gl.getDrawingBufferSize(shared.res.value)
    shared.foc.value = shared.res.value.y / 2 / Math.tan((cam.fov * Math.PI) / 360)
    shine(view.yaw)
  }
  // Stands the camera where it belongs at once, and lets the sky begin behind the far edge of the table.
  function settle() {
    Object.assign(fit, best())
    place()
    const y = spot.set(-Math.sin(view.yaw) * made.far, 0, -Math.cos(view.yaw) * made.far).project(cam).y
    made.shared.horizon.value = clamp(y * 0.5 + 0.5, 0.45, 0.8)
  }
  const spot = new THREE.Vector3()
  // Each name stands just over its mountain, or just under it when it would cover something there.
  function name() {
    const w = el.clientWidth,
      h = el.clientHeight,
      seen = spots.map((all) =>
        all.map((p) => {
          spot.fromArray(p).project(cam)
          return [(spot.x * 0.5 + 0.5) * w, (0.5 - spot.y * 0.5) * h]
        }),
      )
    blocks.forEach((b, i) => {
      const label = buttons[i],
        { o } = label,
        half = o.offsetWidth / 2,
        tall = o.offsetHeight,
        mid = clamp(seen[i].reduce((s, p) => s + p[0], 0) / seen[i].length, half + 8, w - half - 8),
        over = seen[i].filter((p) => Math.abs(p[0] - mid) < half + 22),
        // It keeps clear of whatever part of its own mountain is above or below it.
        at = (below) =>
          below
            ? Math.min(h - tall - 4, Math.max(...over.map((p) => p[1])) + 10)
            : Math.max(4, Math.min(...over.map((p) => p[1])) - tall - 14),
        covers = (y) =>
          seen.some((all, k) => k !== i && all.some((p) => Math.abs(p[0] - mid) < half && p[1] > y && p[1] < y + tall)),
        want = covers(at(label.below)) && !covers(at(!label.below)) ? !label.below : label.below
      // It fades out before it goes to the other side.
      if (want !== label.below && !label.moving) {
        o.classList.add('away')
        label.moving = setTimeout(
          () => {
            label.below = !label.below
            label.moving = 0
            o.classList.remove('away')
            name()
          },
          open ? 250 : 0,
        )
      }
      o.style.transform = `translate(${mid}px,${at(label.below)}px) translate(-50%,0)`
    })
  }
  const put = (p) => {
    spot.fromArray(p).project(cam)
    return [(spot.x * 0.5 + 0.5) * el.clientWidth, (0.5 - spot.y * 0.5) * el.clientHeight]
  }
  // The places to start, which hide behind the mountains as they turn.
  function mark() {
    const from = cam.position.toArray(),
      taken = []
    // On a map the names of those that matter most come first, and the rest go by how near they are to you.
    const order = map ? [chosen, node, ...nodes].filter((n, i, all) => n && all.indexOf(n) === i) : nodes
    for (const n of order) {
      n.o.hidden = !!map?.knows && !map.knows(n.start)
      if (n.o.hidden) {
        n.seen = false
        continue
      }
      const way = n.p.map((v, k) => v - from[k]),
        far = Math.hypot(...way),
        to = way.map((v) => v / far)
      n.seen = !blocks.some((b) => hit(b, from, to) < far - 0.03)
      // Those far outside of what the map shows would only pile up at the edge of the screen.
      if (map && reach < whole && Math.hypot(n.p[0] - centre.x, n.p[2] - centre.z) > reach * 1.35) n.seen = false
      ;[n.x, n.y] = put(n.p)
      n.o.classList.toggle('behind', !n.seen)
      n.o.style.transform = `translate(${n.x}px,${n.y}px)`
      const name = n.o.firstChild,
        side = name.offsetWidth / 2 + 6
      name.style.marginLeft = `${clamp(n.x, side, Math.max(side, el.clientWidth - side)) - n.x}px` // it stays on the screen
      if (!map) continue
      // A map shows every name that there is room for.
      const half = n.o.firstChild.offsetWidth / 2 + 4,
        free = (n.seen || n === chosen) && !taken.some((t) => Math.abs(t.y - n.y) < 26 && Math.abs(t.x - n.x) < half + t.half)
      n.o.classList.toggle('named', free)
      if (free) taken.push({ x: n.x, y: n.y, half })
    }
    if (!you) return
    friends()
    const { x, z, yaw } = map.you(),
      p = onBlock(blocks[0], { x, z }),
      q = onBlock(blocks[0], { x: x + Math.sin(yaw) * 200, z: z + Math.cos(yaw) * 200 }),
      [a, b] = put(p),
      [c, d] = put([q[0], p[1], q[2]])
    you.style.transform = `translate(${a}px,${b}px) rotate(${Math.atan2(c - a, b - d)}rad)`
  }
  // Friends are dots in the colour of their coats. Choosing one of them chooses the place that is nearest to them.
  const pals = new Map()
  function friends() {
    const all = map.others?.() || []
    for (const [id, o] of pals)
      if (!all.some((f) => f.id === id)) {
        o.remove()
        pals.delete(id)
      }
    for (const f of all) {
      if (!pals.has(f.id)) {
        const o = document.createElement('button')
        o.className = 'friend'
        o.append(Object.assign(document.createElement('span'), { textContent: f.name }))
        o.onclick = (e) => e.detail === 0 && choose(o.close()) // from the keyboard
        el.append(o)
        pals.set(f.id, o)
      }
      const o = pals.get(f.id),
        off = (n) => Math.hypot(n.start.x - f.x, n.start.z - f.z),
        [a, b] = put(onBlock(blocks[0], f))
      o.close = () => nodes.filter((n) => !n.o.hidden).reduce((m, n) => (off(n) < off(m) ? n : m))
      o.style.setProperty('--coat', f.colour)
      o.style.transform = `translate(${a}px,${b}px)`
    }
  }
  const near = (x, y, far) => {
    const box = el.getBoundingClientRect(),
      off = (n) => Math.hypot(n.x + box.x - x, n.y + box.y - y)
    return nodes.filter((n) => n.seen && off(n) < far).sort((a, b) => off(a) - off(b))[0] || null
  }
  const blockOf = (n) => blocks.find((b) => b.id === n.id)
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
  // Where a ray from the screen comes to the ground.
  function ground(x, y) {
    if (!under(x, y)) return null
    const from = ray.ray.origin.toArray(),
      way = ray.ray.direction.toArray(),
      t = hit(blocks[0], from, way)
    return from.map((v, i) => v + way[i] * t)
  }
  function light(b, n = null) {
    if (map) b = null
    if (lit === b && node === n) return
    lit = b
    node = n
    for (const k of nodes) k.o.classList.toggle('lit', k === n)
    if (b) idle = false
    blocks.forEach((k, i) => buttons[i].o.classList.toggle('lit', k === b && !n))
    el.classList.toggle('over', !!b)
    wake()
  }
  const point = () => {
    if (!mouse || finger.dragging || flight) return
    const n = near(mouse.x, mouse.y, NEAR.mouse)
    light(n ? blockOf(n) : under(mouse.x, mouse.y), n)
  }

  function frame(now) {
    going = 0
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false
    made.shared.drift.value += dt
    if (flight) {
      flight.t += dt / FLIGHT
      const t = Math.min(1, flight.t)
      if (!calm.matches) flight.f = t * t * t * (t * (t * 6 - 15) + 10)
      busy = t < 1
      if (!busy) flight.done()
    } else {
      const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0) + push.x,
        tip = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0) + push.y,
        slow = idle && !calm.matches ? IDLE : 0
      if (!finger.down) {
        view.spin += ((turn ? turn * 1.5 : slow) - view.spin) * ease(turn ? 9 : 3.2, dt)
        view.tip += (tip * 0.8 - view.tip) * ease(9, dt)
        if (!turn && !slow && Math.abs(view.spin) < 0.004) view.spin = 0
        if (!tip && Math.abs(view.tip) < 0.004) view.tip = 0
        view.yaw += view.spin * dt
        view.up = clamp(view.up + view.tip * dt, 0.25, 1.15)
      }
      busy = !!(view.spin || view.tip)
      const nearer = (keys.has('+') ? 1 : 0) - (keys.has('-') ? 1 : 0) + push.in
      if (map && nearer) {
        reach = clamp(reach * Math.exp(-1.6 * nearer * dt), least, whole)
        round()
        busy = true
      }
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
    if (!flight) {
      const to = best()
      for (const k in fit) {
        const left = to[k] - fit[k]
        fit[k] = Math.abs(left) < 0.0005 ? to[k] : fit[k] + left * ease(7, dt)
        busy ||= fit[k] !== to[k]
      }
    }
    place()
    if (!flight) {
      name()
      mark()
    }
    gl.render(made.scene, cam)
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

  function go(b, n = null) {
    if (map) return void (n && open && map.go?.(n.start))
    if (flight || !open) return
    light(b, n)
    keys.clear()
    el.inert = true
    const arrived = new Promise((done) => {
      // Whoever has asked for less motion stays where they are, and sees the mountain light up.
      flight = { t: calm.matches ? 1 : 0, f: 0, to: new THREE.Vector3(...(n ? n.p : b.top)), done }
    })
    picked({ id: b.id, from: n?.start.id, arrived })
    wake()
  }

  const stop = new AbortController(),
    on = (to, what, f, more) => to.addEventListener(what, f, { signal: stop.signal, ...more })
  // Two fingers bring a map nearer.
  const tips = new Map()
  let pinch = null
  const spread = () => {
    const [a, b] = tips.values()
    return { wide: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  on(el, 'pointerdown', (e) => {
    if (map && e.pointerType !== 'mouse') {
      tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (tips.size === 2) {
        pinch = spread()
        pinch.to = ground(pinch.x, pinch.y)
        aimed = pressed = null
        view.spin = 0
        el.setPointerCapture(e.pointerId)
        return
      }
    }
    if (flight || e.button || !finger.start(e)) return
    el.setPointerCapture(e.pointerId)
    idle = dragged = false
    view.spin = view.tip = 0
    pressed = blocks[buttons.findIndex((b) => b.o === e.target)]
    const touch = e.pointerType !== 'mouse'
    aimed = pressed
      ? null
      : (!map && nodes.find((n) => n.o === e.target || n.o === e.target.parentNode)) || // on a map they overlap, so the nearest counts
        near(e.clientX, e.clientY, touch ? NEAR.touch : NEAR.mouse)
    const friend = e.target.closest?.('.friend')
    if (friend) aimed = friend.close()
    again = !!aimed && !friend && (map ? chosen : node) === aimed
    if (touch) light(aimed ? blockOf(aimed) : pressed || under(e.clientX, e.clientY), aimed)
  })
  on(el, 'pointermove', (e) => {
    if (flight) return
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }
    if (tips.has(e.pointerId)) tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch) {
      const now = spread()
      zoom(pinch.wide / now.wide, pinch.to)
      pinch.wide = now.wide
      return
    }
    const by = finger.move(e)
    if (by) {
      if (e.pointerType !== 'mouse') light(null)
      view.yaw -= by.dx * 0.0062
      view.up = clamp(view.up + by.dy * 0.004, 0.25, 1.15)
      wake()
    } else if (!finger.down) point()
  })
  for (const what of ['pointerup', 'pointercancel'])
    on(el, what, (e) => {
      const was = finger.end(e)
      if (tips.delete(e.pointerId) && pinch) {
        // The finger that is left must not press anything, or turn the map with a jerk.
        if (was) was.press = false
        if (tips.size < 2) pinch = null
        for (const id of tips.keys()) finger.end({ pointerId: id })
        return
      }
      if (!was || flight) return
      dragged = !was.press
      if (map && was.press) {
        if (aimed && again) go(null, aimed)
        else choose(aimed)
        return
      }
      if (was.press && aimed) {
        // A finger cannot point, so its first press only shows the name of the place.
        if (e.pointerType === 'mouse' || again) go(blockOf(aimed), aimed)
        return
      }
      const b = was.press && (pressed || under(e.clientX, e.clientY))
      if (b && !map) return go(b)
      if (e.pointerType !== 'mouse') light(null)
      else point()
      view.spin = calm.matches ? 0 : clamp(-was.speed * 0.0062, -5, 5)
      wake()
    })
  on(el, 'pointerleave', (e) => {
    mouse = null
    if (e.pointerType === 'mouse' && !flight && !finger.down) light(null)
  })
  if (map)
    on(
      el,
      'wheel',
      (e) => {
        e.preventDefault()
        const px = e.deltaY * (e.deltaMode ? 30 : 1)
        zoom(Math.exp(clamp(px, -120, 120) * (e.ctrlKey ? 0.01 : 0.0022)), ground(e.clientX, e.clientY))
      },
      { passive: false },
    )
  // Plus and minus are found by what is written on them, and the first of them may be on the key with the =.
  const NEARER = { '+': '+', '=': '+', '-': '-', _: '-' }
  on(window, 'keydown', (e) => {
    const by = map && NEARER[e.key]
    if (by && open && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      keys.add(by)
      return wake()
    }
    if (!open || flight || !/^Arrow/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    idle = false
    keys.add(e.key)
    wake()
  })
  on(window, 'keyup', (e) => keys.delete(NEARER[e.key] || e.key))
  on(window, 'blur', () => keys.clear())
  const lookAt = () => {
    look()
    // A tall screen looks down more steeply, so that the mountain at the back is not hidden.
    view.up = made.tall ? 0.88 : 0.5
    view.yaw = made.tall ? 0.12 : 0.17
    if (!map) return
    const [b] = blocks,
      { size } = AREAS.find((a) => a.id === b.id).model,
      unit = (2 * b.deep) / size // of the model for each metre
    whole = Math.hypot(b.half, b.deep) * 1.02
    least = Math.min(whole, CLOSE[0] * unit)
    if (!reach) {
      reach = Math.min(whole, CLOSE[1] * unit)
      if (reach > whole * 0.75) reach = whole
      ;[centre.x, , centre.z] = onBlock(b, map.you())
    }
    if (reach < whole) round()
    // A map begins on the first side from which nothing stands in front of you.
    const p = onBlock(blocks[0], map.you()),
      open = [0, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2, -1.8, 1.8, 3].find((turn) => {
        const [a, u] = [view.yaw + turn, view.up],
          to = [Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u)]
        return (
          hit(
            blocks[0],
            [0, 1, 2].map((k) => p[k] + to[k] * 6),
            to.map((v) => -v),
          ) > 5.97
        )
      })
    view.yaw += open ?? 0
  }
  let turning = false
  // A tablet that is turned round has the mountains set out again.
  async function turned() {
    if (upright() === made.tall || turning) return
    turning = true
    try {
      const s = await shape(upright())
      if (flight || stop.signal.aborted) return
      // It may have been turned back in the meantime.
      if (s.tall === upright()) {
        const old = made
        made = relief(s)
        blocks = made.blocks
        light(null)
        lookAt()
        settle()
        old.free()
        wake()
      }
    } catch (e) {
      console.error(e) // the mountains stay as they were
    } finally {
      turning = false
    }
  }
  on(window, 'resize', () => {
    if (flight) return // the picture is stretched for the moment that is left
    size()
    settle()
    if (open) wake()
    turned()
  })
  // Some browsers throw a still picture away while the page is out of sight.
  on(document, 'visibilitychange', () => !document.hidden && wake())

  size()
  lookAt()
  settle()
  await gl.compileAsync(made.scene, cam)
  gl.render(made.scene, cam)
  return {
    picked: pick,
    wake,
    show() {
      open = true
      name()
      mark()
      wake()
    },
    spin(x, y, nearer = 0) {
      if (!x && !y && !nearer && !push.x && !push.y && !push.in) return
      Object.assign(push, { x, y, in: nearer })
      idle = false
      wake()
    },
    // Goes from the place that is chosen on a map, or from you, to the next one in the way that a stick points. The answer says whether
    // there was one.
    jump(x, y) {
      const [a, b] = chosen ? [chosen.x, chosen.y] : put(onBlock(blocks[0], map.you())),
        n = towards(
          nodes.filter((n) => n !== chosen && n.seen),
          { x: a, y: b },
          x,
          y,
        )
      n?.o.focus({ preventScroll: true, focusVisible: true })
      return !!n
    },
    get chosen() {
      return chosen
    },
    zoom,
    // Lets go of everything. The canvas must be out of sight by then.
    free() {
      open = false
      stop.abort()
      cancelAnimationFrame(going)
      made.free()
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    view,
    gl,
    nodes,
    at: (id) => {
      const b = blocks.find((o) => o.id === id),
        p = new THREE.Vector3(b.x, b.height(b.x, b.z), b.z).project(cam)
      return [(p.x * 0.5 + 0.5) * el.clientWidth, (0.5 - p.y * 0.5) * el.clientHeight]
    },
  }
}
