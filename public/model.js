// The model of one mountain: turning it round, pointing at the places on it, and flying to the one that is chosen. Nothing is drawn while
// nothing moves. You come to it from the globe, see globe.js, and it is the map while you ski.
import * as THREE from 'three'
import { AREAS, summit } from './areas.js'
import { hit, offBlock, onBlock } from './carve.js'
import { drawn as glyph } from './glyphs.js'
import { pad } from './pads.js'
import { picker, lastTime, remember } from './picker.js'
import { towards } from './places.js'
import { relief, sample } from './relief.js'
import { free, kept } from './mode.js'
import { sheet } from './sheet.js'
import { landOf } from './explore.js'
import { MAP } from './text.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const FLIGHT = 1.7, // seconds
  FOV = 26,
  PAINTS = 2.2, // seconds for the paint that is new on a map
  COMING = 1.5, // seconds to come close to a mountain, or to turn it to a place
  NEAR = { mouse: 17, touch: 26 }, // how many pixels from a place to start still count as pointing at it
  ZOOM = [0.45, 1.35], // how near a mountain can be brought and how far away, where 1 is as it stands by itself
  CLOSE = [1300, 2600], // metres round you that a map shows at the least, and when it is opened
  NAMES = 60, // pixels that are kept free for a name above a map and below it
  DOTS = globalThis.matchMedia?.('(pointer: coarse)').matches ? 1.2e6 : 2.4e6 // the most that it draws, so that it stays smooth and small on a big tablet

// How many of its own dots a picture gets for each one of the page.
export const dots = (w, h) => Math.min(devicePixelRatio, 2, Math.sqrt(DOTS / w / h))

// How far the model turns for a pixel, in radians, and how fast it may go on turning by itself. A finger has a smaller screen to cross.
export const pull = (type) => (type === 'mouse' ? { turn: 0.0026, most: 0.5 } : { turn: 0.004, most: 1.2 })

// How far away a camera that looks down by `up` must stand from `mid`, and how much higher than it, to have all of `spots` on the screen
// whichever way the model is turned. So turning it never brings it nearer, takes it away or moves it aside. `above`, `below` and `side` are
// how far the screen reaches from its middle, for each metre away.
export function framing(spots, mid, up, { above, below, side }) {
  const [cu, su] = [Math.cos(up), Math.sin(up)]
  let [wide, low, top] = [-9, -9, -9]
  for (const [x, y, z] of spots) {
    // The spot goes round in a circle, and these are the places on it where it is nearest to each edge.
    const r = Math.hypot(x - mid.x, z - mid.z)
    wide = Math.max(wide, r * Math.hypot(cu, 1 / side) + y * su)
    low = Math.max(low, r * (cu * below + su) + y * (su * below - cu))
    top = Math.max(top, r * Math.abs(cu * above - su) + y * (su * above + cu))
  }
  const away = Math.max(wide, (low + top) / (above + below))
  return { away, y: (top - above * away + below * away - low) / 2 }
}

// Which way north is on the screen, clockwise from the top in radians, for a camera that has gone round the model by `yaw` and looks down by
// `up`. The ground is seen at a slant, so this is not simply `yaw`. A `turned` mountain has the south at its back, see areas.js.
export const northward = (yaw, up, turned) => {
  const way = turned ? -1 : 1
  return Math.atan2(way * Math.sin(yaw), way * Math.cos(yaw) * Math.sin(up))
}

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

// Where a name of `w` by `h` pixels goes beside its dot at `x`, `y`: over it if it can be, and otherwise on the side where it covers least of
// what is in `taken`, which are boxes [left, top, right, bottom]. It stays on the side `was` while there is room.
export function beside({ x, y, w, h }, taken, screen, was = 0) {
  const all = [
      [-w / 2, -h - 13],
      [13, -h / 2],
      [-w - 13, -h / 2],
      [-w / 2, 13],
      [8, -h - 8],
      [-w - 8, -h - 8],
      [8, 8],
      [-w - 8, 8],
    ].map(([a, b], side) => {
      const box = [x + a, y + b, x + a + w, y + b + h],
        over = (o) =>
          Math.max(0, Math.min(box[2], o[2]) - Math.max(box[0], o[0])) *
          Math.max(0, Math.min(box[3], o[3]) - Math.max(box[1], o[1])),
        out = w * h - over(screen)
      return { side, at: [a, b], box, covers: taken.reduce((sum, o) => sum + over(o), out * 3) }
    }),
    cost = (o) => o.covers + (o.side === was ? 0 : 6 + o.side * 4)
  return all.reduce((m, o) => (cost(o) < cost(m) ? o : m))
}

// Has a worker make the shape of a mountain, see carve.js.
function shaping(what) {
  const carver = new Worker(new URL('./carve.js', import.meta.url), { type: 'module' })
  return new Promise((done, failed) => {
    carver.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done(data))
    carver.onerror = (e) => failed(new Error(e.message || 'The model did not load'))
    carver.postMessage(what)
  }).finally(() => carver.terminate())
}
const painter = (canvas) => new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
// What the map of the mountain `id` needs, made before anybody asks for it and kept for the next time: the shape of the land, and a canvas
// whose card has the shaders. Beside a famous mountain the card has big shaders of the game to make just after the start, and a map
// that came to it after those would stay empty until they were done.
export function keep(id) {
  const make = () => {
    const canvas = document.createElement('canvas'),
      gl = painter(canvas),
      { scene } = sample() // it is never let go of, or its shaders would go as well
    gl.setSize(1, 1, false)
    gl.compileAsync(scene, new THREE.PerspectiveCamera()).catch(() => {})
    return { canvas, gl }
  }
  let card = make(),
    last = null // the shape for a wide screen or for a tall one, whichever was asked for last
  const kept = {
    // A card can be taken away from a canvas that nobody looks at.
    get card() {
      if (card.gl.getContext().isContextLost()) card = make()
      return card
    },
    shape(tall) {
      if (last?.tall !== tall) {
        const mine = (last = { tall, made: shaping({ id, tall, lights: false }) })
        mine.made.catch(() => last === mine && (last = null)) // so that the next one tries again
      }
      return last.made
    },
  }
  kept.shape(innerWidth < innerHeight)
  return kept
}

// `el` gets a button for each place where you can start, with its name beside it, and pressing one that is chosen flies there. `pick` says
// which mountain it is, as `id`, and has the `gl` that draws the globe as well, and `text`, which may be a promise of its relief file. `pick.back()` goes back to that, and
// `pick.picked(where)` hears what has been chosen. With `map` in its place it is a map of the
// mountain `map.only` that shows where `map.you()` is. It has `map.places` on it, except those that `map.knows(place)` says no to. Once
// `map.sheet` is the paper of explorer mode, see sheet.js, and `map.marks()` lists what is drawn on it with a pencil, as { x, z, kind, name }.
// Once one of them is chosen `map.chosen(place)` hears of it, and `map.go(place)` when it is chosen a second time. `map.others()` are the
// friends to show. With `map.drop(x, z)` there is a helicopter on it that can be put down anywhere: that says what the place is called there, in
// the same form as those in `map.places`, or nothing where nobody can go. `map.begin` is where it stands first. `map.gl` and `map.shape` are what
// `keep` has made for it, with the canvas in `el` already, and `map.over()` is whether the map was closed, so that it leaves that canvas to the next one.
export async function model(el, map, pick) {
  const upright = () => (el.clientWidth || innerWidth) < (el.clientHeight || innerHeight)
  const text = await pick?.text // the shape of the land, if the globe has fetched it already
  const shape = map?.shape || ((tall) => shaping({ id: map?.only || pick.id, tall, lights: !map, text }))
  // `pick.rest()` is waited for before each piece of work, so that nothing is done while the globe is on its way here.
  const shaped = await shape(upright())
  await pick?.rest()
  let made = relief(shaped),
    { blocks } = made
  // The sheet of paper over a mountain that somebody would rather explore. A map has one of its own.
  const sheets = new Map(map?.sheet ? [[map.only, map.sheet]] : []),
    blank = (id) => (map ? !!map.sheet : !free())
  function cover() {
    for (const b of blocks) {
      if (!map && blank(b.id) && !sheets.has(b.id)) {
        const s = sheet(b.id)
        s.take(landOf(kept(b.id)), null) // which runs were skied is only known in the game
        sheets.set(b.id, s)
      }
      const s = sheets.get(b.id)
      if (!s) continue
      b.light.land.value = s.land
      b.light.ink.value = s.ink
    }
  }
  cover()
  for (const b of blocks) b.light.blank.value = blank(b.id) ? 1 : 0
  el.classList.toggle('close', !map)
  const gl = pick?.gl || map.gl || painter(el.querySelector('canvas')),
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    view = { yaw: 0, up: 0, spin: 0, tip: 0 },
    fit = { away: 6, y: 0, px: 0, pz: 0 }, // how the camera stands so that the mountains fill the screen, and the middle that they turn round
    zoomed = { by: 1, x: 0, z: 0 }, // how far a mountain was zoomed, and where to
    keys = new Set(),
    push = { x: 0, y: 0, in: 0 }, // the same from the stick and the triggers of a game pad, from -1 to 1
    finger = hand()
  const words = map ? null : await picker(el, { id: pick.id, back: pick.back, go: () => go(close, chosen) }),
    lately = map ? null : lastTime()
  let paints = map?.news ? { t: -0.35 } : null, // the paint that is new on a map, and how far it has come
    close = map ? null : blocks[0], // the mountain that you have come close to
    coming = null, // the way there, while the camera is on it
    owed = 0, // how far it has yet to turn to where it was dragged
    lit = null,
    node = null, // the place to start that is pointed at
    aimed = null, // the place that it went down on
    again = false, // and whether its name could be seen already
    mouse = null, // where the mouse is, while it is over the model
    flight = null,
    going = 0,
    last = 0,
    open = false

  const nodes = []
  function dot(id, start, mine) {
    const o = document.createElement('button'),
      n = { o, id, start, p: null, x: 0, y: 0, seen: false }
    o.className = 'node'
    o.append(Object.assign(document.createElement('span'), { textContent: start.name }))
    if (map) o.classList.add(start.kind)
    o.onfocus = () => {
      if (!o.matches(':focus-visible') && !document.body.classList.contains('pad')) return
      come(n)
    }
    o.onblur = () => node === n && !flight && light(close)
    // This is from the keyboard, a game pad or a screen reader. The others are heard below.
    o.onclick = (e) => e.detail === 0 && (!map || chosen === n || flag?.at === n ? go(mine(), n) : choose(n))
    el.append(o)
    return n
  }
  // What the helicopter goes to. It is one of the places like the others, but it moves.
  let flag = null,
    towed = null // how far beside its foot it was taken hold of, while it is dragged
  const roams = { x: 0, y: 0 } // the same from the stick of a pad
  const you = map && el.appendChild(Object.assign(document.createElement('i'), { className: 'you' }))
  // The needle of the compass points north however the map is turned, and pressing it brings north to the top.
  const { turned: about } = AREAS.find((a) => a.id === blocks[0].id).model,
    compass = map && document.createElement('button')
  if (compass) {
    compass.type = 'button'
    compass.className = 'disc compass'
    compass.ariaLabel = MAP.north
    compass.innerHTML =
      '<svg viewBox="-28 -28 56 56" aria-hidden="true"><g><path d="M0-13 5.5 2h-11z" fill="#ff5a2e"/><path d="M0 17 5.5 2h-11z" fill="#fff4dc"/><text y="4.5">N</text></g></svg>'
    compass.append(Object.assign(document.createElement('span'), { className: 'tip', textContent: MAP.north }))
    compass.onclick = () => {
      if (!open) return
      const by = (about ? Math.PI : 0) - view.yaw
      travel({ yaw: view.yaw + Math.atan2(Math.sin(by), Math.cos(by)), up: view.up })
    }
    el.append(compass)
  }
  function needle() {
    const a = (northward(view.yaw, view.up, about) * 180) / Math.PI,
      [g, n] = compass.querySelectorAll('g, text')
    g.setAttribute('transform', `rotate(${a})`)
    n.setAttribute('transform', `translate(0 -19.500) rotate(${-a})`) // the letter stays upright
  }
  // The Tab key comes to the places on a map in the order of how far they are from you.
  {
    const [{ id }] = blocks,
      from = map?.you(),
      off = (p) => Math.hypot(p.x - from.x, p.z - from.z),
      starts = map ? [...map.places].sort((a, b) => off(a) - off(b)) : AREAS.find((a) => a.id === id).starts
    for (const start of starts) nodes.push(dot(id, start, () => blocks[0]))
  }
  if (map?.drop) {
    flag = dot(blocks[0].id, { ...map.begin, kind: 'flag' }, () => blocks[0])
    flag.o.append(glyph('heli'))
    flag.o.tabIndex = -1 // the arrows and the button of the card do for the keyboard what it does for a hand
    nodes.push(flag)
  }
  // Puts the helicopter on a spot of the model, or at one of the places. The answer says whether it can be there.
  function stand(p, n = null) {
    const start = n ? map.drop(n.start.x, n.start.z, n.start) : p && map.drop(...Object.values(offBlock(blocks[0], p[0], p[2])))
    if (!start) return false
    flag.start = start
    flag.p = onBlock(blocks[0], start)
    flag.at = n
    flag.o.firstChild.textContent = start.name
    chosen = flag
    flag.o.classList.add('chosen')
    map.chosen?.(start)
    wake()
    return true
  }
  // The map moves along when it would leave the picture.
  function along() {
    if (reach >= whole) return
    const far = Math.hypot(flag.p[0] - centre.x, flag.p[2] - centre.z),
      over = far - reach * 0.55
    if (over <= 0) return
    centre.x += ((flag.p[0] - centre.x) * over) / far
    centre.z += ((flag.p[2] - centre.z) * over) / far
    round()
  }
  // The name of the mountain, with its numbers.
  const title = words && Object.assign(document.createElement('div'), { className: 'mountain' })
  if (title) {
    title.append(...words.title(blocks[0].id))
    el.append(title)
  }
  words?.stand()
  function size() {
    const w = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight
    if (map) {
      gl.setPixelRatio(dots(w, h))
      gl.setSize(w, h, false)
    }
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
    if (!open || flight || coming) return
    if (!map) {
      const was = zoomed.by,
        mid = middle()
      zoomed.by = clamp(was * by, ...ZOOM)
      // Coming nearer it moves towards what is pointed at, and going back it is in the middle again by the time that it stands as it did.
      const now = zoomed.by,
        at = now < was && to ? { x: to[0] - mid.x, z: to[2] - mid.z } : { x: 0, z: 0 },
        k = now >= 1 ? 0 : now > was ? (1 - now) / (1 - was) : to ? now / was : 1
      for (const c of ['x', 'z']) zoomed[c] = now >= 1 ? 0 : mix(at[c], zoomed[c], k)
      return wake()
    }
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
    if (close && !n.seen && !coming) return visit(close, n)
    if (map && reach < whole && Math.hypot(n.p[0] - centre.x, n.p[2] - centre.z) > reach * 0.55) {
      ;[centre.x, , centre.z] = n.p
      round()
    }
    wake()
  }
  let chosen = null // the place on a map that the next press goes to
  function choose(n) {
    if (flag) return void (n && n !== flag && stand(null, n))
    chosen = n
    for (const k of nodes) k.o.classList.toggle('chosen', k === n)
    map?.chosen?.(n ? n.start : null)
    if (n) pick?.near?.(n.id, n.start)
    words?.show(n?.id, n?.start, !!n && lately?.id === n.id && lately.from === n.start.id)
    wake()
  }
  // From a mountain to one of its places, or to the place that you were at last.
  const favourite = (b) => {
    const all = nodes.filter((n) => n.id === b.id)
    if (!map && blank(b.id)) return all.find((n) => n.start === summit(AREAS.find((a) => a.id === b.id)))
    return all.find((n) => lately?.id === b.id && n.start.id === lately.from) || all[0]
  }
  // The way to look at a mountain from which most of its places can be seen and stand well apart, without going further round it than needed.
  function facing(b, want) {
    const all = nodes.filter((n) => n.id === b.id),
      turn = (a) => Math.atan2(Math.sin(a), Math.cos(a))
    let best = null
    for (let k = 0; k < 108; k++) {
      const yaw = 0.17 + (((k % 36) - 18) / 18) * Math.PI,
        tip = ((k / 36) | 0) * 0.14,
        up = closeUp() + tip,
        [cu, su] = [Math.cos(up), Math.sin(up)],
        [c, s] = [Math.cos(yaw), Math.sin(yaw)],
        way = [s * cu, su, c * cu],
        seen = all.filter((n) => {
          const from = n.p.map((v, i) => v + way[i] * 6),
            to = way.map((v) => -v)
          return !blocks.some((o) => hit(o, from, to) <= 5.97)
        }),
        flat = seen.map(({ p: [x, y, z] }) => [x * c - z * s, y * cu - (x * s + z * c) * su])
      let apart = 0.2
      flat.forEach((p, i) => flat.slice(i + 1).forEach((q) => (apart = Math.min(apart, Math.hypot(p[0] - q[0], p[1] - q[1])))))
      const worth =
        seen.length +
        (want && seen.includes(want) ? 5 : 0) +
        apart * 8 -
        Math.abs(turn(yaw - 0.17)) * 0.9 -
        Math.abs(turn(yaw - view.yaw)) * 0.3 -
        tip * 1.5
      if (!best || worth > best.worth) best = { yaw: view.yaw + turn(yaw - view.yaw), up, worth }
    }
    return best
  }
  const closeUp = () => (made.tall ? 0.8 : 0.52)
  function travel({ yaw, up }) {
    view.spin = view.tip = owed = 0
    Object.assign(zoomed, { by: 1, x: 0, z: 0 })
    coming = { t: calm.matches ? 1 : 0, yaw: view.yaw, up: view.up, fit: { ...fit }, to: { yaw, up } }
    wake()
  }
  // Turns it so that a place on it can be seen.
  function visit(b, n) {
    if (map || flight || !open) return
    light(b)
    choose(n)
    travel(facing(b, n))
    n.o.focus({ preventScroll: true, focusVisible: true })
  }
  const FRONT = () => (made.tall ? 0.12 : 0.17)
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
  // What the model turns round: the mountain, or what a map shows of it.
  const middle = () => (map && reach < whole ? centre : blocks[0])
  // Where the camera has to stand for every spot to be on the screen, with room for the names.
  function best() {
    const high = Math.tan((FOV * Math.PI) / 360),
      { over, under } = room(),
      h = el.clientHeight || innerHeight,
      mid = middle(),
      // From near by only the peaks of a mountain and its places have to be on the screen.
      seen = close
        ? [
            ...spots[blocks.indexOf(close)].filter((p) => p[1] > close.peak * 0.6),
            ...nodes.filter((n) => n.id === close.id).map((n) => n.p),
          ]
        : spots.flat(),
      { away, y } = framing(seen, mid, view.up, {
        above: high * (1 - (2 * over) / h),
        below: high * (1 - (2 * under) / h),
        side: high * cam.aspect * (close ? 0.93 : 0.97),
      })
    return { away: away * zoomed.by, y, px: mid.x + zoomed.x, pz: mid.z + zoomed.z }
  }
  // The pixels that are kept free above and below the mountains, for the names and the card.
  function room() {
    const short = (el.clientHeight || innerHeight) <= 500
    if (map) return !flag || short ? { over: NAMES, under: NAMES } : { over: NAMES + 50, under: NAMES + 40 }
    return short ? { over: 72, under: 94 } : { over: 112, under: 122 }
  }
  const target = new THREE.Vector3()
  function place() {
    const { shared, shine } = made,
      f = flight?.f ?? 0,
      up = mix(view.up, 0.42, f),
      away = fit.away * (0.7 / fit.away) ** f,
      [c, s, cu, su] = [Math.cos(view.yaw), Math.sin(view.yaw), Math.cos(up), Math.sin(up)]
    target.set(fit.px - fit.y * su * s, fit.y * cu, fit.pz - fit.y * su * c)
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
  // The name stands just over its mountain.
  function name() {
    if (!title) return
    const half = title.offsetWidth / 2,
      seen = spots[0].map(put),
      mid = clamp(seen.reduce((sum, p) => sum + p[0], 0) / seen.length, half + 8, Math.max(half + 8, el.clientWidth - half - 8)),
      top = Math.min(...seen.filter((p) => Math.abs(p[0] - mid) < half + 22).map((p) => p[1])),
      y = Math.max(8, top - title.offsetHeight - 14)
    title.style.transform = `translate(${mid}px,${y}px) translate(-50%,0)`
  }
  const put = (p) => {
    spot.fromArray(p).project(cam)
    return [(spot.x * 0.5 + 0.5) * el.clientWidth, (0.5 - spot.y * 0.5) * el.clientHeight]
  }
  // What the names of the places have to keep clear of: the name of the mountain, the card and the button that goes back.
  function fixed() {
    const box = el.getBoundingClientRect()
    return [title, words.begin.parentNode, words.away].map((o) => {
      const r = o.getBoundingClientRect()
      return [r.x - box.x - 4, r.y - box.y - 4, r.right - box.x + 4, r.bottom - box.y + 4]
    })
  }
  // The places to start, which hide behind the mountains as they turn.
  function mark() {
    const from = cam.position.toArray(),
      taken = [],
      screen = [6, 6, el.clientWidth - 6, el.clientHeight - 6]
    if (words && close) taken.push(...fixed())
    // On a map the names of those that matter most come first, and the rest go by how near they are to you.
    const order = map || close ? [chosen, node, ...nodes].filter((n, i, all) => n && all.indexOf(n) === i) : nodes
    for (const n of order) {
      n.o.hidden = map ? !!map.knows && !map.knows(n.start) : blank(n.id)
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
      if (close) continue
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
    if (close) {
      const mine = order.filter((n) => n.id === close.id && (n.seen || n === chosen))
      for (const n of mine) taken.push([n.x - 10, n.y - 10, n.x + 10, n.y + 10])
      for (const n of order) {
        const there = mine.includes(n),
          name = n.o.firstChild
        if (there) {
          const at = beside({ x: n.x, y: n.y, w: name.offsetWidth, h: name.offsetHeight }, taken, screen, n.side)
          n.side = at.side
          taken.push(at.box)
          name.style.transform = `translate(${at.at[0]}px,${at.at[1]}px)`
          name.style.marginLeft = ''
        }
        n.o.classList.toggle('named', there)
      }
    }
    if (!you) return
    needle()
    pencil(from)
    friends()
    const { x, z, yaw } = map.you(),
      p = onBlock(blocks[0], { x, z }),
      q = onBlock(blocks[0], { x: x + Math.sin(yaw) * 200, z: z + Math.cos(yaw) * 200 }),
      [a, b] = put(p),
      [c, d] = put([q[0], p[1], q[2]])
    you.style.transform = `translate(${a}px,${b}px) rotate(${Math.atan2(c - a, b - d)}rad)`
  }
  // What somebody would draw on a map with a pencil. Nobody can press it.
  const drawn = new Map()
  function pencil(from) {
    const all = map.marks?.() || []
    for (const { id, x, z, kind, name } of all) {
      if (!drawn.has(id)) {
        const o = document.createElement('i')
        o.className = `mark ${kind}`
        o.append(Object.assign(document.createElement('span'), { textContent: name }))
        el.append(o)
        drawn.set(id, o)
      }
      const o = drawn.get(id),
        p = onBlock(blocks[0], { x, z }),
        way = p.map((v, k) => v - from[k]),
        far = Math.hypot(...way),
        [a, b] = put(p)
      o.style.transform = `translate(${a}px,${b}px)`
      o.hidden =
        hit(
          blocks[0],
          from,
          way.map((v) => v / far),
        ) <
          far - 0.03 ||
        (reach < whole && Math.hypot(p[0] - centre.x, p[2] - centre.z) > reach * 1.35)
    }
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
    return nodes.filter((n) => n.seen && (!close || n.id === close.id) && off(n) < far).sort((a, b) => off(a) - off(b))[0] || null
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
  // Where a ray from the screen comes to the ground.
  function ground(x, y) {
    const b = under(x, y)
    if (!b) return null
    const from = ray.ray.origin.toArray(),
      way = ray.ray.direction.toArray(),
      t = hit(b, from, way)
    return from.map((v, i) => v + way[i] * t)
  }
  function light(b, n = null) {
    if (map) b = null
    if (close) b = close // it stays lit while you are there
    if (lit === b && node === n) return
    lit = b
    node = n
    for (const k of nodes) k.o.classList.toggle('lit', k === n)
    el.classList.toggle('over', !!n)
    wake()
  }
  const point = () => {
    if (!mouse || finger.dragging || flight) return
    const n = near(mouse.x, mouse.y, NEAR.mouse)
    light(blocks[0], n)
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
    } else if (coming) {
      coming.t = Math.min(1, coming.t + dt / COMING)
      const t = coming.t * coming.t * coming.t * (coming.t * (coming.t * 6 - 15) + 10)
      view.yaw = mix(coming.yaw, coming.to.yaw, t)
      view.up = mix(coming.up, coming.to.up, t)
      const to = best()
      for (const k in fit) fit[k] = mix(coming.fit[k], to[k], t)
      if (coming.t === 1) coming = null
      busy = true
    } else {
      const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0) + push.x,
        tip = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0) + push.y
      if (!finger.down) {
        view.spin += (turn * 0.8 - view.spin) * ease(turn ? 9 : 3.2, dt)
        view.tip += (tip * 0.5 - view.tip) * ease(9, dt)
        if (!turn && Math.abs(view.spin) < 0.004) view.spin = 0
        if (!tip && Math.abs(view.tip) < 0.004) view.tip = 0
        view.yaw += view.spin * dt
        view.up = clamp(view.up + view.tip * dt, 0.25, 1.15)
      }
      // The hand moves in jumps, and the model follows it smoothly.
      const step = Math.abs(owed) < 0.0004 || calm.matches ? owed : owed * ease(18, dt)
      view.yaw += step
      owed -= step
      busy = !!(view.spin || view.tip || owed)
      if (flag) {
        const x = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + roams.x,
          y = (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0) + roams.y
        if (x || y) {
          const by = Math.min(reach, 1.2) * 0.45 * dt,
            [c, s] = [Math.cos(view.yaw), Math.sin(view.yaw)]
          stand([flag.p[0] + (x * c + y * s) * by, 0, flag.p[2] + (y * c - x * s) * by])
          along()
          busy = true
        }
      }
      const nearer = (keys.has('+') ? 1 : 0) - (keys.has('-') ? 1 : 0) + push.in
      if (nearer) {
        zoom(Math.exp(-1.6 * nearer * dt))
        busy = true
      }
    }
    // What is new on a map of explorer mode is painted in front of your eyes.
    if (paints) {
      paints.t = calm.matches ? 1 : Math.min(1, paints.t + dt / PAINTS)
      map.sheet.flow(paints.t)
      if (paints.t === 1) paints = null
      busy = true
    }
    // The runs that begin at the place that is pointed at, or at the one that is chosen, stand out from the others.
    const shown = map ? null : node || chosen,
      veil = close && blank(close.id)
    for (const b of blocks) {
      if (shown?.id === b.id) b.light.from.value = AREAS.find((a) => a.id === b.id).starts.indexOf(shown.start)
      for (const [what, to] of [
        ['lit', lit === b ? 1 : 0],
        ['dim', 0],
        ['sel', shown?.id === b.id && !veil ? 1 : 0],
        ['blank', blank(b.id) ? 1 : 0],
      ]) {
        const u = b.light[what],
          left = to - u.value
        u.value = Math.abs(left) < 0.004 ? to : what === 'blank' ? u.value + Math.sign(left) * Math.min(Math.abs(left), calm.matches ? 1 : dt / 1.1) : u.value + left * ease(to ? 4.5 : 3.5, dt)
        busy ||= u.value !== to
      }
    }
    if (!flight && !coming) {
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
      if ((view.spin || owed) && !flight) point()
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
    if (map) return void (n && open && map.go?.((flag || n).start))
    if (flight || !open || !b) return
    n ||= favourite(b)
    coming = null
    choose(n)
    light(b, n)
    keys.clear()
    el.inert = true
    const arrived = new Promise((done) => {
      // Whoever has asked for less motion stays where they are, and sees the mountain light up.
      flight = { t: calm.matches ? 1 : 0, f: 0, to: new THREE.Vector3(...n.p), done }
    })
    const explore = blank(b.id)
    if (!explore) remember(b.id, n.start.id)
    pick.picked({ id: b.id, from: n.start.id, explore, arrived, loaded: words.leave(b.id, n.start, explore ? kept(b.id)?.last?.name : undefined) })
    wake()
  }

  const stop = new AbortController(),
    on = (to, what, f, more) => to.addEventListener(what, f, { signal: stop.signal, ...more })
  // Two fingers bring it nearer.
  const tips = new Map()
  let pinch = null
  const spread = () => {
    const [a, b] = tips.values()
    return { wide: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  const button = (e) => !!e.target.closest?.('.trip, .back, .compass')
  on(el, 'pointerdown', (e) => {
    if (button(e)) return
    if (!flight && e.pointerType !== 'mouse') {
      tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (tips.size === 2) {
        pinch = spread()
        pinch.to = ground(pinch.x, pinch.y)
        aimed = null
        view.spin = owed = 0
        el.setPointerCapture(e.pointerId)
        return
      }
    }
    if (flight || e.button || !finger.start(e)) return
    el.setPointerCapture(e.pointerId)
    view.spin = view.tip = owed = 0
    const touch = e.pointerType !== 'mouse'
    aimed =
      (!map && nodes.find((n) => n.o === e.target || n.o === e.target.parentNode)) || // on a map they overlap, so the nearest counts
      near(e.clientX, e.clientY, touch ? (close ? 40 : NEAR.touch) : NEAR.mouse)
    towed = null
    if (flag && (aimed === flag || e.target.closest?.('.flag'))) {
      const box = el.getBoundingClientRect()
      aimed = flag
      towed = { x: flag.x + box.x - e.clientX, y: flag.y + box.y - e.clientY }
    }
    const friend = e.target.closest?.('.friend')
    if (friend) aimed = friend.close()
    again = !!aimed && !friend && chosen === aimed
    if (touch && !close) light(null, aimed)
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
    if (by && towed) {
      const to = ground(e.clientX + towed.x, e.clientY + towed.y)
      if (to && stand(to)) along()
    } else if (by) {
      if (flag) view.up = clamp(view.up + by.dy * pull(e.pointerType).turn, 0.25, 1.15)
      if (e.pointerType !== 'mouse') light(null)
      coming = null
      owed -= by.dx * pull(e.pointerType).turn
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
      if (towed && !was.press) return void (towed = null)
      if (flag && was.press) {
        if (aimed === flag) go(null, flag)
        else if (aimed) choose(aimed)
        else stand(ground(e.clientX, e.clientY))
        return
      }
      if (map && was.press) {
        if (aimed && again) go(null, aimed)
        else choose(aimed)
        return
      }
      if (was.press && aimed) {
        // A finger cannot point, so its first press only shows the name of the place.
        if (e.pointerType === 'mouse' || chosen === aimed) go(blocks[0], aimed)
        else choose(aimed)
        return
      }
      if (e.pointerType !== 'mouse') light(null)
      else point()
      const { turn, most } = pull(e.pointerType)
      view.spin = calm.matches ? 0 : clamp(-was.speed * turn, -most, most)
      wake()
    })
  on(el, 'pointerleave', (e) => {
    mouse = null
    if (e.pointerType === 'mouse' && !flight && !finger.down) light(null)
  })
  on(
    el,
    'wheel',
    (e) => {
      e.preventDefault()
      const px = e.deltaY * (e.deltaMode ? 30 : 1)
      if (px) zoom(Math.exp(clamp(px, -120, 120) * (e.ctrlKey ? 0.01 : 0.0022)), ground(e.clientX, e.clientY))
    },
    { passive: false },
  )
  // Plus and minus are found by what is written on them, and the first of them may be on the key with the =.
  const NEARER = { '+': '+', '=': '+', '-': '-', _: '-' }
  on(window, 'keydown', (e) => {
    const by = NEARER[e.key]
    if (by && open && !flight && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      keys.add(by)
      return wake()
    }
    if (open && !map && !flight && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
      if (e.key === 'Escape') return void (e.preventDefault(), pick.back())
      // Enter goes on from wherever you are, without looking for a button first.
      if (e.key === 'Enter' && document.activeElement === el) {
        e.preventDefault()
        return go(close, chosen)
      }
    }
    if (flag && open && /^(Enter|Space)$/.test(e.code) && !e.repeat && !document.activeElement?.closest('button')) {
      e.preventDefault()
      return go(null, flag)
    }
    const steer = flag && open && { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' }[e.code]
    if (steer && !e.metaKey && !e.ctrlKey && !e.altKey) {
      keys.add(steer)
      return wake()
    }
    if (!open || flight || !/^Arrow/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    coming = null
    keys.add(e.key)
    wake()
  })
  on(window, 'keyup', (e) => {
    keys.delete(NEARER[e.key] || e.key)
    keys.delete({ KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' }[e.code])
  })
  on(window, 'blur', () => keys.clear())
  const lookAt = () => {
    look()
    // A tall screen looks down more steeply, so that the mountain at the back is not hidden.
    view.up = map ? (made.tall ? 0.88 : 0.5) : closeUp()
    view.yaw = FRONT()
    if (!map) return
    const [b] = blocks,
      { size } = AREAS.find((a) => a.id === b.id).model,
      unit = (2 * b.deep) / size // of the model for each metre
    whole = Math.hypot(b.half, b.deep) * 1.02
    least = Math.min(whole, CLOSE[0] * unit)
    if (!reach) {
      reach = flag ? whole : Math.min(whole, CLOSE[1] * unit)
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
        cover()
        coming = null
        close = map ? null : blocks[0]
        light(null)
        lookAt()
        if (close) ({ yaw: view.yaw, up: view.up } = facing(close, chosen))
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
  if (pick) await made.feed(gl, cam, pick.rest)
  const draw = () => gl.render(made.scene, cam)
  if (map && !map.over?.()) draw()
  return {
    wake,
    draw,
    show() {
      open = true
      size()
      if (pick) {
        // It comes to meet you as you come down from the globe, and turns to its best side.
        const b = blocks[0],
          to = facing(b)
        light(b)
        choose(favourite(b))
        Object.assign(view, calm.matches ? to : { yaw: to.yaw - 0.55, up: to.up + 0.3 })
        settle()
        if (!calm.matches) fit.away *= 1.45
        travel(to)
        place()
        draw()
      }
      if (flag && !flag.start.free) stand(null, nodes.find((n) => n.start === map.begin))
      name()
      mark()
      wake()
    },
    // Moves the helicopter about, from -1 to 1 to the right and towards you.
    roam(x, y) {
      if (!x && !y && !roams.x && !roams.y) return
      Object.assign(roams, { x, y })
      wake()
    },
    // It keeps everything, for when somebody comes back to it.
    hide() {
      open = false
      cancelAnimationFrame(going)
      going = 0
      keys.clear()
      Object.assign(push, { x: 0, y: 0, in: 0 })
    },
    spin(x, y, nearer = 0) {
      if (!x && !y && !nearer && !push.x && !push.y && !push.in) return
      Object.assign(push, { x, y, in: nearer })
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
      for (const s of sheets.values()) if (s !== map?.sheet) s.free()
      if (!map) return // the globe has it
      if (map.gl) return void (el.contains(gl.domElement) && gl.setSize(1, 1, false)) // a small one takes no room on the card
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    ...{ view, gl, nodes },
    at: (id) => {
      const b = blocks.find((o) => o.id === id),
        p = new THREE.Vector3(b.x, b.height(b.x, b.z), b.z).project(cam)
      return [(p.x * 0.5 + 0.5) * el.clientWidth, (0.5 - p.y * 0.5) * el.clientHeight]
    },
  }
}
