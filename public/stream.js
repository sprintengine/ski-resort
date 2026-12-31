// The ground of a place that is too big to load at once. A square of 4 km stays ready round you. It is kept in fields of a fixed
// size that wrap round, so that a piece of ground that comes into the square takes the place of the one that has left it, and
// nothing ever has to be moved or made bigger. Beyond the square lies the coarse map of the far mountains, and the one gives way
// to the other over a whole piece, so that there is never a step or a hole.
import { open as parksOf } from './parks.js'
import { take } from './ahead.js'
import { area } from './areas.js'
import { coarse } from './maps.js'
import { crevasses } from './crevasse.js'
import { frozenBy } from './frost.js'
import { drifted } from './ski.js'
import { hypot } from './sums.js'
import { nearest } from './unpack.js'
import { CELL, obstacles, S } from './world.js'
const { west, north, fluted, packed, powder } = area(),
  N = 256, // heights along one side of a piece
  LONG = N * CELL,
  SIDE = S / N, // pieces along one side of the square
  MASK = S - 1,
  READY = 6, // pieces that may wait their turn in memory
  FADE = 1.5 // seconds in which a piece comes in or goes out
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mod = (v, n) => ((v % n) + n) % n
const rest = () => new Promise((r) => setTimeout(r))

// The first answer of the worker says what the place is, and what to draw it with. `open` is then given the painter.
export const fetchPlace = () => take(area().id)
const COLOUR = { green: [0.1, 0.55, 0.3], blue: [0.16, 0.36, 0.8], red: [0.86, 0.16, 0.12], black: [0.09, 0.07, 0.12] }
// A run as the page knows it, from what area.json says and its smooth line.
export const runOf = (r, flat) => {
  const pts = [],
    wide = []
  for (let i = 0; i < flat.length; i += 3) {
    pts.push([flat[i], flat[i + 1], flat[i + 2]])
    wide.push(flat[i + 2])
  }
  const w = wide.reduce((a, b) => a + b, 0) / wide.length
  return {
    name: r.name || r.number || '',
    number: r.number,
    colour: r.colour,
    c: COLOUR[r.colour],
    pts,
    line: pts, // the crowd skis down the middle
    wide,
    w,
  }
}

export function open({ about, lines, downs = [], roads = [], far, rock, worker }) {
  const H = new Float32Array(S * S),
    M = new Uint8Array(S * S),
    R = new Uint8Array(S * S), // where the roads are
    I = new Uint8Array(S * S), // and where it freezes
    corners = new Uint8Array(SIDE * SIDE), // how much of the near ground shows at the corners of the pieces, up to 255
    level = new Float32Array(SIDE * SIDE),
    slots = Array(SIDE * SIDE).fill(null),
    here = new Map(), // pieces that have come and wait for their place, by name
    absent = new Set(),
    origin = [-99, -99], // the piece at the north-west corner of the square
    next = [-99, -99], // and where that corner is about to be
    things = obstacles(),
    you = { x: 0, z: 0 }
  let painter,
    asked = '',
    finest = null, // what to do with the finer map of a famous mountain once it has come
    changed = true,
    away = false // on the way to another place, so the square stays there whatever the picture still shows
  const keyAt = (c, r) => `${c}_${r}`,
    slotOf = (c, r) => mod(r, SIDE) * SIDE + mod(c, SIDE),
    // The map has one more row of pieces all round it, which the worker makes up, so that the last real ones have neighbours too.
    exists = (c, r) => (([a, b]) => Math.max(Math.abs(a - c), Math.abs(b - r)) <= 1)(nearest(about, c, r)),
    within = (c, r) => c >= origin[0] && r >= origin[1] && c < origin[0] + SIDE && r < origin[1] + SIDE

  const farAt = coarse(far)
  // How much of the near ground there is at a place, from 0 to 1. The fields wrap round, so beyond the square they would show the
  // same ground again. The corners along its edge are always at 0, so that nothing jumps there. The painter does the same.
  const near = (x, z) => {
    const u = (x - west) / LONG,
      v = (z - north) / LONG,
      c = Math.floor(u),
      r = Math.floor(v),
      at = (a, b) => level[slotOf(c + a, r + b)],
      f = u - c,
      g = v - r
    if (!within(c, r)) return 0
    return (at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g
  }
  // Calls `f` with the four spots of the fields round a place, and blends what it answers.
  const blend = (x, z, f) => {
    const u = (x - west) / CELL,
      v = (z - north) / CELL,
      c = Math.floor(u),
      r = Math.floor(v),
      a = u - c,
      b = v - r,
      at = (i, j) => f((((r + j) & MASK) * S + ((c + i) & MASK)) | 0, c + i, r + j)
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b
  }
  // The same for what is simply kept in a field. It is asked so often that it must not make anything new.
  const read = (A, x, z) => {
    const u = (x - west) / CELL,
      v = (z - north) / CELL,
      c = Math.floor(u),
      r = Math.floor(v),
      a = u - c,
      b = v - r,
      i = (r & MASK) * S,
      j = ((r + 1) & MASK) * S,
      l = c & MASK,
      m = (c + 1) & MASK
    return (A[i + l] * (1 - a) + A[i + m] * a) * (1 - b) + (A[j + l] * (1 - a) + A[j + m] * a) * b
  }
  const height = (x, z) => {
    const k = near(x, z)
    if (k <= 0) return farAt(x, z)
    const h = read(H, x, z)
    return k < 1 ? farAt(x, z) + (h - farAt(x, z)) * k : h
  }
  const cracks = crevasses(about.crevasses)
  const world = {
    ...things,
    parks: about.parks?.length ? parksOf(about.parks) : null,
    about,
    far,
    rock,
    bare: rock && coarse(rock), // how much of a place is rock, up to 255, where that is known
    fluted, // where snow sticks to the steepest wall
    packed, // how deep somebody on foot sinks in where the wind has packed the snow, see wadeAt in ski.js
    powder: drifted(powder), // where there is powder, see deepAt there
    corners,
    origin,
    runs: about.runs.map((r, i) => runOf(r, lines[i])).filter((r) => r.pts.length > 8),
    // The ways down a wild mountain. They have a name and a line on the map, but the snow does not know them.
    downs: downs.map((l, i) => runOf(about.downs[i], l)),
    // The roads, each one as points of [x, z, half its width]. They are no runs, and nobody else is sent down them.
    ways: roads.map((p) => Array.from({ length: Math.ceil(p.length / 12) }, (_, i) => [p[i * 12], p[i * 12 + 2], p[i * 12 + 3]])),
    height,
    drawn: height,
    coarse: farAt, // the same for everybody, whatever ground has come
    piste: (x, z) => (read(M, x, z) / 255) * near(x, z),
    road: (x, z) => (read(R, x, z) / 255) * near(x, z),
    freeze: 0.5, // how much of `icing` it takes to be ice now, see conditions.js
    icing: (x, z) => (read(I, x, z) / 255) * near(x, z),
    ice: (x, z) => frozenBy(world.icing(x, z), world.freeze),
    // Whether a place is down in a crevasse, and the firm snow beside it for whoever has to get out of there.
    gap: (x, z) => cracks.depth(x, z) > 1.5,
    brink: cracks.any && cracks.brink,
    lip: (x, z) => cracks.lip(x, z, farAt),
    thaw: 1.35, // and to be slush
    slush: (x, z) => frozenBy(world.icing(x, z), world.thaw),
    normal(x, z) {
      let u, v
      if (near(x, z) >= 1) {
        const up = (_, c, r) => H[(((r - 1) & MASK) * S + (c & MASK)) | 0] - H[(((r + 1) & MASK) * S + (c & MASK)) | 0],
          left = (_, c, r) => H[((r & MASK) * S + ((c - 1) & MASK)) | 0] - H[((r & MASK) * S + ((c + 1) & MASK)) | 0]
        u = blend(x, z, left) / (2 * CELL)
        v = blend(x, z, up) / (2 * CELL)
      } else {
        u = (height(x - 8, z) - height(x + 8, z)) / 16
        v = (height(x, z - 8) - height(x, z + 8)) / 16
      }
      const l = 1 / hypot(u, 1, v)
      return [u * l, l, v * l]
    },
    // Whether the ground itself is there, and not only the coarse map of it. Past the edge of play there is nothing to wait for.
    sure: (x, z) => near(...play(x, z)) >= 1,
    // Slows somebody down who is about to come to ground that has not arrived, and stops them where it begins. They can still turn
    // and go back. `from` is where they were a moment ago. It says whether it had to do anything.
    hold({ p, v }, from, dt) {
      const [x, z] = play(p.x, p.z)
      if (x !== p.x) p.x = x
      if (z !== p.z) p.z = z
      if (!world.sure(from.x, from.z) || world.sure(p.x + v.x, p.z + v.z)) return false
      const slow = Math.exp(-3 * dt)
      v.x *= slow
      v.z *= slow
      if (!world.sure(p.x, p.z)) {
        p.x = from.x
        p.z = from.z
        p.y = Math.max(p.y, height(p.x, p.z))
        v.x = v.z = 0
      }
      return true
    },
    // Everything that is still on its way, for the tests.
    waiting: () => slots.filter((s) => !s || s.todo.length || s.level < 1).length,
    follow,
    settle,
    // The graphics card has lost everything, so all of the ground has to come again.
    forget() {
      painter.begin()
      slots.forEach((s, i) => s && clear(i))
    },
    attach: (p) => (painter = p),
    play,
  }
  // Whatever has a name on the map.
  world.named = world.runs.length ? world.runs : world.downs
  const m = 40
  world.edge = [west + about.first * LONG + m, west + about.columns * LONG - m, north + m, north + about.rows * LONG - m]
  // The place on the map that is nearest to another one. The map is a rectangle with a corner missing in the south-west.
  const [, , , last] = world.edge,
    [side, deep] = [west + m, north + about.deep * LONG - m]
  function play(x, z) {
    x = clamp(x, world.edge[0], world.edge[1])
    z = clamp(z, world.edge[2], last)
    if (x >= side || z <= deep) return [x, z]
    return side - x < z - deep ? [side, z] : [x, deep]
  }

  worker.onmessage = ({ data }) => {
    if (data.fine) return finest?.(data.fine)
    if (data.missing) absent.add(data.missing)
    else if (data.piece) {
      // A list that was sent while this piece was on its way asks for it once more, so it can come twice.
      const { key } = data.piece
      if (!slots.some((s) => s?.key === key)) here.set(key, data.piece)
    }
    asked = ''
  }
  // Asks for what is missing, the nearest to where you will soon be first, and for the pieces just outside the square.
  function ask(x, z) {
    const u = (x - west) / LONG - 0.5,
      v = (z - north) / LONG - 0.5,
      all = []
    for (let r = origin[1] - 1; r <= origin[1] + SIDE; r++)
      for (let c = origin[0] - 1; c <= origin[0] + SIDE; c++) {
        const key = keyAt(c, r)
        if (absent.has(key) || here.has(key) || slots[slotOf(c, r)]?.key === key) continue
        if (!exists(c, r)) continue
        all.push({ key, inside: within(c, r), far: hypot(c - u, r - v) })
      }
    all.sort((a, b) => a.far - b.far)
    const inside = all.filter((p) => p.inside).map((p) => p.key),
      need = inside.slice(0, Math.max(0, READY - here.size)),
      soon = [...inside.slice(need.length), ...all.filter((p) => !p.inside).map((p) => p.key)],
      list = need.join() + '|' + soon.join()
    if (list === asked) return
    asked = list
    worker.postMessage({ need, soon })
  }
  // A piece goes to the graphics card in small steps, each of them a list of what to call.
  function steps(slot) {
    const { piece, c, r } = slot,
      { H: h, M: m, R: q, I: w, trees, pictures } = piece,
      X = mod(c, SIDE) * N,
      Y = mod(r, SIDE) * N,
      out = [
        () => {
          for (let j = 0; j < N; j++) {
            H.set(h.subarray(j * N, j * N + N), (Y + j) * S + X)
            M.set(m.subarray(j * N, j * N + N), (Y + j) * S + X)
            R.set(q.subarray(j * N, j * N + N), (Y + j) * S + X)
            I.set(w.subarray(j * N, j * N + N), (Y + j) * S + X)
          }
        },
      ],
      send = (name, data, size, each) => {
        for (let j = 0; j < N; j += each) out.push(() => painter.upload(name, 0, X, Y + j, N, each, data, j * N * size))
      }
    send('height', h, 1, 64)
    send('tall', pictures.tall, 1, 64)
    send('lane', pictures.lane, 1, 128)
    for (const name of ['ground', 'track']) {
      send(name, pictures[name][0], 4, 64)
      out.push(() => pictures[name].forEach((d, k) => k && painter.upload(name, k, X >> k, Y >> k, N >> k, N >> k, d, 0)))
    }
    const list = Array.from({ length: trees.length / 6 }, (_, i) => Array.from(trees.subarray(i * 6, i * 6 + 6)))
    slot.trees = list
    out.push(() => things.plant(list))
    out.push(() => painter.plant(list))
    out.push(() => {
      slot.piece = null
      slot.after = painter.shaded().begun + 1 // the shadows on it are right once a whole picture of them has been made since
    })
    return out
  }
  function place(c, r) {
    const key = keyAt(c, r),
      piece = here.get(key)
    here.delete(key)
    const slot = { key, c, r, piece, level: 0, trees: [], after: 1e9 }
    slot.todo = steps(slot)
    slots[slotOf(c, r)] = slot
    asked = ''
  }
  function clear(i) {
    things.fell(slots[i].trees)
    painter.fell(slots[i].trees)
    slots[i] = null
    asked = ''
  }
  // Moves the square when you are well past its middle, so that turning round at a border costs nothing.
  function centre(x, z, slack) {
    const u = [(x - west) / LONG, (z - north) / LONG]
    for (const k of [0, 1]) if (Math.abs(u[k] - next[k] - SIDE / 2) > slack) next[k] = Math.round(u[k]) - SIDE / 2
  }
  const moving = () => next[0] !== origin[0] || next[1] !== origin[1],
    stays = (c, r) => c >= next[0] && r >= next[1] && c < next[0] + SIDE && r < next[1] + SIDE
  // The square only moves once what it leaves behind has given way to the far map, because it cannot be shown any more after that.
  function shift() {
    for (let i = 0; i < SIDE * SIDE; i++) {
      const c = origin[0] + (i % SIDE),
        r = origin[1] + ((i / SIDE) | 0)
      if (level[slotOf(c, r)] > 0 && !(stays(c, r) && stays(c - 1, r - 1))) return
    }
    origin.splice(0, 2, ...next)
    asked = ''
  }
  function fill() {
    for (const [key, p] of here) {
      const [c, r] = key.split('_').map(Number)
      if (!within(c, r)) here.delete(key)
      else if (!slots[slotOf(c, r)]) place(c, r)
    }
  }
  const lit = (c, r) => {
    const s = slots[slotOf(c, r)]
    return s && s.key === keyAt(c, r) && within(c, r) && stays(c, r) && !s.todo.length && painter.shaded().done >= s.after
  }
  // The near ground shows at a corner once all four pieces round it are finished.
  function show(step) {
    let moved = false
    for (let j = 0; j < SIDE; j++)
      for (let i = 0; i < SIDE; i++) {
        const c = origin[0] + i,
          r = origin[1] + j,
          k = slotOf(c, r),
          want = lit(c, r) && lit(c - 1, r) && lit(c, r - 1) && lit(c - 1, r - 1) ? 1 : 0
        if (level[k] === want) continue
        level[k] = clamp(level[k] + Math.sign(want - level[k]) * step, 0, 1)
        corners[k] = Math.round(level[k] * 255)
        moved = true
      }
    if (moved || changed) painter.corners()
    changed = false
    slots.forEach((s, i) => {
      if (!s) return
      const corner = (a, b) => level[slotOf(s.c + a, s.r + b)]
      s.level = Math.max(corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1))
      if (!within(s.c, s.r) && s.level === 0) clear(i)
    })
    painter.expect(slots.some((s) => s && !s.todo.length && painter.shaded().done < s.after))
  }
  // Called for every frame. `budget` is how many milliseconds it may take to pass ground to the graphics card.
  function follow(x, z, vx, vz, dt, budget = 1.2) {
    if (away) return
    Object.assign(you, { x, z })
    centre(x, z, 0.7)
    show(dt / FADE)
    if (moving()) shift()
    fill()
    ask(x + vx * 5, z + vz * 5)
    const until = performance.now() + budget
    for (let n = 0; n < 3; n++) {
      const slot = slots.filter((s) => s?.todo.length).sort((a, b) => far2(a) - far2(b))[0]
      if (!slot) return
      slot.todo.shift()()
      if (performance.now() > until) return
    }
  }
  const far2 = (s) => (west + (s.c + 0.5) * LONG - you.x) ** 2 + (north + (s.r + 0.5) * LONG - you.z) ** 2
  // Whether the server can be reached now. `settle` gives up the ground that is there, so this is asked before it.
  world.reachable = (limit) =>
    fetch(import.meta.url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(limit * 1000) }).then(
      () => true,
      () => false,
    )
  // Brings the ground round a place before anybody sees it, and is done when everything within `reach` metres is there. It answers
  // false if that takes more than `limit` seconds.
  async function settle(x, z, reach = 700, limit = Infinity) {
    const late = performance.now() + limit * 1000
    away = true
    Object.assign(you, { x, z })
    centre(x, z, 0.01)
    level.fill(0)
    corners.fill(0)
    shift()
    slots.forEach((s, i) => s && !within(s.c, s.r) && clear(i))
    const wanted = []
    for (let r = Math.floor((z - reach - north) / LONG); r <= Math.floor((z + reach - north) / LONG); r++)
      for (let c = Math.floor((x - reach - west) / LONG); c <= Math.floor((x + reach - west) / LONG); c++)
        if (within(c, r) && exists(c, r)) wanted.push([c, r])
    const done = ([c, r]) => {
      const s = slots[slotOf(c, r)]
      return absent.has(keyAt(c, r)) || (s?.key === keyAt(c, r) && !s.todo.length)
    }
    while (!wanted.every(done)) {
      if (performance.now() > late) {
        away = false
        return false
      }
      fill()
      ask(x, z)
      const until = performance.now() + 8
      for (const s of slots) while (s?.todo.length && performance.now() < until) s.todo.shift()()
      await rest()
    }
    painter.expect(true)
    return true
    // The caller now makes the shadows, and then calls `show(1)` through `arrive`.
  }
  // The finer map of a famous mountain, for whoever can draw it. It is only for the look of it, so nothing waits for it.
  world.refine = (put) => {
    if (!finest) worker.postMessage({ fine: true })
    finest = put
  }
  world.arrive = () => {
    away = false
    show(1)
    changed = true
  }
  return world
}
