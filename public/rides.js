// Getting on, riding and getting off: chairlifts, drag lifts, gondolas, cable cars and trains, for any mountain that has them.
// main.js asks for a plan before the ground is painted, then makes the rides, and calls them on every frame.
import * as THREE from 'three'
import { liftRuns, liftSeconds, stoodFor } from './clock.js'
import { chalet } from './chalet.js'
import { apart } from './houses.js'
import * as M from './machines.js'
import { hoursOf, shutWords } from './night.js'
import { coatOnly, copies, fromRows, grooves, inShade, poster, tint } from './paint.js'
import { strays } from './dolls.js'
import { calm } from './ski.js'
import * as queue from './queue.js'
import { bracing, corral, gateway, HINGE, LIFTED, passes, raised, rope, seatAt } from './boarding.js'
import { called, COME, needed, railway } from './railway.js'
import { layRails } from './rails.js'
import { climbs, lookUp } from './camera.js'
import * as R from './ropeway.js'
import { track } from './tow.js'
import { HALF, yards } from './yards.js'
import { beam, box, brushed, model, pillow, place } from './shapes.js'
import { hypot } from './sums.js'
import { STRANGERS as LOOKS } from './loadout.js'
import * as C from './carriers.js'
import { facing, lifties, POST } from './liftie.js'
import { pylon } from './village.js'
import * as W from './ways.js'
const { clamp, mix, smooth } = R
const { PI, abs, atan2, ceil, cos, floor, max, min, round, sin, sqrt } = Math
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0),
  ACROSS = V(1, 0, 0)
// The names of the stations are painted half as wide for a small screen, where nobody can tell, because there are dozens of them.
const BROAD = globalThis.matchMedia?.('(pointer: coarse)').matches ? 512 : 1024
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const SOLID = 250, // metres. Nobody runs into a train that is further away.
  SEEN = 4200, // metres. Nothing is drawn beyond this, because the haze hides it.
  RICH = 130, // chairs and cabins nearer than this have strokes
  TALL = 260 // and so have pylons nearer than this
const SPOTS = [
  [0.95, -2],
  [-0.4, -2.2],
  [1, 0.9],
  [0.3, 2.1],
  [-0.9, 1.9],
  [1.05, -0.6],
  [0.1, -0.9],
  [0.2, 0.6],
] // where people stand in the big cabin. The first five are strangers, and the players have the others.
const STRANGERS = 5,
  strangers = () => ceil(STRANGERS * queue.share) // and how many of them there are now
const OUT = 22 // metres that strangers walk out of a cabin, before departures.js has them
const AFOOT = ['cable', 'gondola', 'rail'] // people take their skis off for these, and carry them in
const STEPS = 0.9, // seconds that it takes to step into a cabin that goes past
  BOARDS = 1.9 // and to walk into one that stands still
const LANE = [0, 6, 12.6, 24] // the way into a cable car: the place to wait, the hall, the door and the end of the ropes
const DOCK = { along: 5.5, lane: [0, 3.4, 7, 19], home: { w: 13, d: 8, h: 6.6, r: 5 } } // the same at a railway station
const YARD = 24 // metres from the end of the rope to the back of the snow that a station needs

// Everything that can be worked out before there is a picture. `ground` must be the same for every player, so on a mountain whose
// ground streams in it is the coarse map that is always there. `boxes` stop skiers and cast shadows. `pads` are the places where
// the snow has to be level, as { x, z, w, d, a, y }. `stands` is all that whoever makes the ground has to know, as plain numbers.
// `edge` is how far people can ski, and whatever would leave them without room before it is left out, in `without`. `ways` is what
// tools/ways.js has worked out on the fine ground: the queues and the ways off, by the name of the place. Whatever is not in it is
// worked out here from `ground` and the `runs`. When it is false there are none, which is for whoever works them out. `snow` is where a
// rope has to be higher than `ground` says, see `route`.
export function plan({ lifts = [], rail, lodges = [], stops, edge, runs = [], ways: known, snow = known?.snow } = {}, ground) {
  const boxes = [],
    pads = []
  const add = (put, a, foot, u, v, w, d, top, stops = true) => {
    const [x, z] = put(u, v)
    boxes.push({ x, z, w, d, a, top: foot + top, reach: hypot(w, d) / 2 + 1, stops })
  }
  const without = [],
    room = (x, z, r) => !edge || min(x - edge[0], edge[1] - x, z - edge[2], edge[3] - z) > r,
    there = [], // the houses of the cable cars so far
    ends = [], // the first and the last place of every lift so far
    same = (p, q) => hypot(p[0] - q[0], p[2] - q[2]) < 12
  const ways = []
  for (const l of lifts) {
    if (!R.KINDS[l.kind] || !(l.points?.length > 1)) continue
    const [a, b] = [l.points[0], l.points.at(-1)]
    // Some lifts stand twice in the survey.
    if (ends.some(([c, d]) => (same(a, c) && same(b, d)) || (same(a, d) && same(b, c)))) continue
    const far = l.kind === 'cable' ? 56 : 46
    if (![a, b].every((p) => room(p[0], p[2], far))) {
      without.push(l.name)
      continue
    }
    const points = R.settled(l, there, ground),
      way = R.route({ ...l, points, snow: snow?.[W.named(l.kind, { x: points[0][0], z: points[0][2] })] }, ground)
    if (way.whole <= 60) continue
    if (l.kind === 'cable') there.push(R.house(points), R.house([...points].reverse()))
    ends.push([a, b])
    ways.push(way)
  }
  const all = ways.map((way, id) => {
    const lift = { id, way, kind: way.kind, hours: hoursOf(way.name) }
    lift.ends = [way.posts[0], way.posts.at(-1)].map((p, e) => {
      // Each end looks out along the rope, towards the other one.
      const s = e ? -1 : 1,
        put = R.frame(p.x, p.z, p.fx * s, p.fz * s),
        yaw = R.turnTo(p.fx * s, p.fz * s)
      const [x, z] = put(0, way.kind === 'cable' ? -9 : 0)
      pads.push({ x, z, a: yaw, y: p.foot, ...(way.kind === 'cable' ? { w: 20, d: 36 } : { w: 18, d: 30 }) })
      return { ...p, s, put, yaw }
    })
    const [low, high] = lift.ends
    if (way.kind === 'cable') {
      lift.cable = R.shuttle(way)
      const { w, front, back, h, r, door } = M.HALL
      for (const e of lift.ends) {
        e.lane = R.straight(e.put, LANE)
        for (const s of [-1, 1]) {
          add(e.put, e.yaw, e.foot, s * (w / 2 - 0.2), -(front + back) / 2, 0.6, back - front, h)
          add(e.put, e.yaw, e.foot, s * (w / 4 + door / 2), -back + 0.2, w / 2 - door, 0.6, h)
        }
        // Nobody skis in through the door. The lane leads whoever takes the lift through it, and there is only a floor to stand on for them.
        add(e.put, e.yaw, e.foot, 0, -back + 0.2, 2 * door, 0.6, h)
        add(e.put, e.yaw, e.foot, 0, -front, w, 0.6, 1.4)
        add(e.put, e.yaw, e.foot, 0, -(front + back) / 2, w, back - front, h + r * 0.6, false)
      }
      for (const p of way.posts.slice(1, -1)) add(R.frame(p.x, p.z, p.fx, p.fz), p.yaw, p.foot, 0, 0, 7, 7, p.top - p.foot)
    } else {
      lift.loop = R.loop(way)
      for (const e of lift.ends) {
        add(e.put, e.yaw, e.foot, 0, way.kind === 'drag' ? 0 : -7.5, way.kind === 'drag' ? 1 : 3, way.kind === 'drag' ? 1 : 3, 5)
        if (way.kind !== 'drag') add(e.put, e.yaw, e.foot, 0, -2.7, 9, 13, 6.5, false)
      }
      for (const p of way.posts.slice(1, -1)) add(R.frame(p.x, p.z, 0, -1), 0, p.foot, 0, 0, 0.8, 0.8, p.top - p.foot)
    }
    lift.low = low
    return lift
  })
  const served = (rail?.stations || []).filter((s) => room(s.x, s.z, 62) || (without.push(s.name), false)),
    trains = railway({ ...rail, stations: served }, ground, stops)
  for (const s of trains.stations) {
    s.foot = trains.lines[s.line].spot(s.d)[2] // which is not a number where nobody knows it
    if (s.foot !== s.foot) s.foot = ground(s.x, s.z)
    s.put = R.frame(s.x, s.z, s.fx, s.fz)
    s.yaw = R.turnTo(s.fx, s.fz)
    const { from, to, half } = M.PLATFORM,
      { w, d, h, r } = DOCK.home,
      [ex, ez] = s.put(from + 0.9, DOCK.along)
    // The lane looks at the train.
    s.lane = R.straight(R.frame(ex, ez, s.fz, -s.fx), DOCK.lane)
    s.home = { u: to + 1.6 + d / 2, v: DOCK.along - 3 - w / 2 }
    add(s.put, s.yaw + PI / 2, s.foot, s.home.u, s.home.v, w, d, h + r * 0.6)
    for (const [a, b] of [
      [-half, DOCK.along - 1.7],
      [DOCK.along - 1.7, DOCK.along + 1.7], // the steps, which only the lane goes up
      [DOCK.along + 1.7, half],
    ])
      add(s.put, s.yaw, s.foot, (from + to) / 2, (a + b) / 2, to - from, b - a, M.PLATFORM.y)
    const [x, z] = s.put(9, 0)
    pads.push({ x, z, a: s.yaw, y: s.foot, w: 22, d: 32 })
  }
  pads.push(...all.flatMap(({ way }) => R.cuttings(way, pads)))
  for (const { kind, x, y, z } of lodges) {
    const { w, d, h } = M.LODGE[kind]
    add((u, v) => [x + u, z + v], 0, y, 0, 0, w, d, h)
  }
  // The queues, and then the ways off, which keep clear of them.
  const solid = boxes.filter((b) => b.stops),
    about = {
      height: ground,
      runs: known !== false && W.known(runs),
      free: (x, z, r) =>
        !solid.some((b) => hypot(x - b.x, z - b.z) < b.reach + r && apart(b, x, z) < r) &&
        !pads.some((p) => p.gx !== undefined && apart(p, x, z) < r),
    }
  for (const l of all) {
    if (!l.loop || known === false) continue
    const queue = known?.queues[W.named(l.kind, l.low)] ?? W.queueFor(l.low, about)
    l.lanes = R.lanes(l.way, queue)
    pads.push(...(queue?.pads || []))
  }
  const leads = (e, kind) => {
    if (known === false) return
    const { from, yaw, under, post } = W.stepping(e, kind),
      { to, ...way } = known?.offs[W.named(kind, e)] ??
        W.wayOut(from, yaw, { ...about, under }) ?? {
          to: [from[0] + 12 * sin(yaw), from[1] + 12 * cos(yaw)],
          yaw,
          gaze: yaw,
          clear: 8,
          look: 0,
        },
      pts = W.curve(from, yaw, to, way.yaw)
    // Out of a cabin or a train you go down the lane first.
    e.off = { ...way, to, under, post, ...W.trail(e.lane ? [e.lane.pts[0], ...pts] : pts) }
    if (kind === 'gondola') Object.assign(e.off, { foot: e.off.clear, aside: 1.5 })
    if (!e.lane) return
    // The view goes out with them, and only then turns to the runs.
    const { off } = e,
      door = hypot(from[0] - e.lane.pts[0][0], from[1] - e.lane.pts[0][1])
    off.clear = off.foot = off.clear + door
    off.look += door
    while (off.look < off.long && abs(W.wrap(off.spot(off.look).yaw - off.gaze)) > 1.2) off.look += 0.5
  }
  for (const { ends, kind, cable } of all) for (const e of cable ? ends : [ends[1]]) leads(e, kind)
  for (const s of trains.stations) leads(s, 'rail')
  // The huts of those who look after the lifts come last, so that no way that is known already has to move for them.
  for (const { low, loop } of all) if (loop) add(low.put, low.yaw, ground(...low.put(...C.HUT.at)), ...C.HUT.at, C.HUT.d, C.HUT.w, C.HUT.h)
  // No tree stands under a rope that is low, in a queue, in front of a station or on the track.
  const clear = [],
    path = (pts, w) => pts.forEach((p, i) => i && clear.push(R.strip(pts[i - 1], p, w)))
  for (const { way, lanes: queues, ends, kind } of all) {
    const n = ceil(way.whole / 30),
      wide = way.k.side + (kind === 'cable' ? 7 : 5)
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (way.whole * k) / n),
        [p, q] = [way.plan(a), way.plan(b)]
      if (min(way.height(a) - ground(...p), way.height(b) - ground(...q)) < 32) clear.push(R.strip(p, q, wide))
    }
    for (const e of ends) {
      path([e.put(0, -20), e.put(0, 34)], 15)
      if (e.lane) path([e.lane.pts[0], e.lane.pts[3]], 8)
      if (e.off) path(W.course(e.off), 6)
    }
    if (queues) path(queues[0].pts, 7)
  }
  for (const l of trains.lines)
    for (let d = 0; d < l.whole; d += 30) if (!l.spot(d)[3]) path([l.spot(d), l.spot(min(l.whole, d + 30))], 6)
  for (const s of trains.stations) {
    path([s.put(10, -22), s.put(10, 22)], 17)
    if (s.off) path(W.course(s.off), 6)
  }
  // Nor on the sides of a ramp.
  const tows = all
    .filter((l) => l.kind === 'drag')
    .map(({ way, ends: [low] }) => ({ pts: track(way), ramps: (known && known.tows?.[W.named('drag', low)]) || [] }))
  for (const { pts, ramps } of tows)
    for (const [from, ...ys] of ramps) path([0, ys.length - 1].map((k) => pts.slice((from + k) * 2, (from + k) * 2 + 2)), 11)
  // Nor on the ways between the lifts, which are combed.
  const links = Object.values((known && known.links) || {})
  for (const p of links) for (let i = 2; i < p.length; i += 2) clear.push(R.strip([p[i - 2], p[i - 1]], [p[i], p[i + 1]], HALF + 1))
  const flat = boxes.map(({ x, z, w, d, a, top }) => ({ x, z, w, d, a, top }))
  return { lifts: all, trains, lodges, boxes, pads, without, stands: { pads, boxes: flat, clear, tows, ways: links, yards: yards({ lifts: all, trains, lodges }) } }
}
// Puts the buildings and the pylons in the way of skiers and of the sun. It has to happen before the ground is painted. Where the
// ground comes in pieces, a worker makes the shadows, from `stands`.
export function stand({ boxes }, world) {
  if (!world.raise) return world.build(boxes.filter((b) => b.stops))
  for (const { x, z, w, d, a, top, reach, stops } of boxes) {
    if (stops) world.solids.push({ x, z, w, d, a, top, reach })
    for (let u = -w / 2; u <= w / 2; u += 0.5)
      for (let v = -d / 2; v <= d / 2; v += 0.5) world.raise(x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a), top)
  }
}

// `ready(x, z, limit)` gives a promise that the ground around a place is there. It fails if that takes more than `limit` seconds.
// `sound` has the sounds of a step. `stations(i)` lists where somebody may go from the station `i`, as { i, name }, if that is not everywhere.
export function rides(
  scene,
  world,
  { lifts, trains, lodges = [] },
  { ready = async () => {}, sound = () => {}, menu = document.body, stations = null } = {},
) {
  const once = (make) => {
    let made
    return () => (made ??= make())
  }
  const shapes = {
    chair: once(C.chair),
    bare: once(() => C.chair(false)),
    bar: once(C.bar),
    gondola: once(() => C.cabin(C.SMALL)),
    open: once(() => C.cabin(C.SMALL, true)),
    leaf: once(() => C.door(C.SMALL)),
    drag: once(C.pull),
    station: once(() => C.station({ y: 0, low: -1.6, s: 1 })),
    halls: [1, 2].map((seed) => once(() => M.hall(R.KINDS.cable.side, R.FLOOR, -1.2, seed))),
    platform: once(() => M.platform(M.PLATFORM.half, -1.2)),
    homes: [3, 4, 5].map((seed) => once(() => chalet({ ...DOCK.home, ground: () => 0.3 }, seed))),
    post: once(C.post),
    wheel: once(C.bigWheel),
    hut: once(C.hut),
    big: once(() => C.cabin(C.BIG)),
    door: once(() => C.door(C.BIG)),
    carriage: once(M.carriage),
    car: once(M.carriageOfTrain),
  }
  const worn = lifts.filter((l) => l.kind === 'drag').map((l) => grooves(scene, track(l.way), queue.TWO.seat))
  const pylons = new Map()
  // They stand a little deeper in the snow than they need to, so that many of them can have the same shape. A shape takes a while to make.
  const tall = (h) => pylons.get(h) || pylons.set(h, model(pylon(0, h, 0, 0), 0.7, 0.1, 1.6)).get(h)
  const put = (shape, x, y, z, yaw, near = 45, order = 26) => {
    const o = C.glazed(shape, near, order)
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.rotation.order = 'YXZ'
    scene.add(o)
    return o
  }
  // Whatever never moves is placed once. There are hundreds of such things.
  const fixed = (o) => {
    o.updateMatrix()
    o.matrixAutoUpdate = false
    return o
  }
  const pool = (make) => {
    const all = []
    let n = 0
    return {
      all,
      begin: () => (n = 0),
      next: () => (all[n] ??= make()) && all[n++],
      used: () => n,
      end: () => all.forEach((o, i) => (o.visible = i < n)),
    }
  }

  /* ---------- what is always there, drawn cheaply ---------- */
  const moving = lifts.reduce((s, l) => s + (l.loop?.n || 0), 0),
    many = (kind) => lifts.reduce((s, l) => s + (l.kind === kind ? l.loop.n : 0), 0)
  const far = {
    chair: many('chair') && copies(scene, M.farChair(), many('chair')),
    gondola: many('gondola') && copies(scene, M.farCabin(C.SMALL), many('gondola')),
    drag: many('drag') && copies(scene, M.farPull(), many('drag')),
    pylon:
      moving &&
      copies(
        scene,
        M.farPylon(),
        lifts.reduce((s, l) => s + l.way.posts.length, 0),
      ),
  }
  // The places that a rope goes through, every `step` metres. The two big ropes of a cable car go on into the houses.
  const ropes = ({ way, loop, kind }, step) => {
    if (kind === 'cable')
      return [-1, 1].flatMap((side) => {
        const n = ceil(way.whole / step),
          at = (d, off, down) => {
            const p = way.at(d, side)
            return [p.x - p.fz * off, p.y - down, p.z + p.fx * off]
          },
          line = (off, down, thick) => {
            const pts = Array.from({ length: n + 1 }, (_, i) => at((way.whole * i) / n, off, down)),
              [a, b] = [way.at(0, side), way.at(way.whole, side)]
            pts.unshift([pts[0][0] - a.fx * 9, pts[0][1], pts[0][2] - a.fz * 9])
            pts.push([pts[n + 1][0] + b.fx * 9, pts[n + 1][1], pts[n + 1][2] + b.fz * 9])
            return M.rope(pts, thick)
          }
        return step > 5 ? line(0, 0, 0.12) : [...line(-M.ROPES, 0, 0.085), ...line(M.ROPES, 0, 0.085), ...line(0, 0.3, 0.05)]
      })
    const { posts, whole: run } = way,
      n = ceil(run / step),
      up = Array.from({ length: n + 1 }, (_, i) => way.at((run * i) / n, 1)),
      down = Array.from({ length: n + 1 }, (_, i) => way.at(run - (run * i) / n, -1)),
      turn = (e, side) =>
        Array.from({ length: 9 }, (_, i) => {
          const a = ((i + 0.5) / 9) * PI,
            s = e ? 1 : -1,
            [x, z] = R.frame(
              posts.at(-e).x,
              posts.at(-e).z,
              posts.at(-e).fx,
              posts.at(-e).fz,
            )(side * way.k.side * cos(a), s * way.k.side * sin(a))
          return { x, y: posts.at(-e).foot + way.k.hang, z }
        })
    const all = [...up, ...(step > 5 ? [] : turn(1, 1)), ...down, ...(step > 5 ? [] : turn(0, -1)), up[0]]
    return M.rope(
      all.map((p) => [p.x, p.y, p.z]),
      0.07,
    )
  }
  const coarse = lifts.flatMap((l) => ropes(l, 16))
  if (coarse.length) scene.add(coatOnly(fromRows(coarse)))
  const railY = (line, d) => {
    const [x, z, y] = trains.lines[line].spot(d)
    return (y === y ? y : world.height(x, z)) + 0.15 // the survey has the height of the rails, if anybody has
  }
  // Whoever takes a lift or a train is led over the track, so that is a crossing as well.
  if (trains.lines.length && !world.rails) {
    const led = [...lifts.flatMap((l) => [...l.ends, ...(l.lanes || []).map((lane) => ({ lane }))]), ...trains.stations]
        .flatMap((e) => [e.off, e.lane])
        .flatMap((way) => (way?.pts ? [way.pts.map(([x, z]) => [x, z, 2])] : []))
    layRails(world, trains.lines, railY, [...world.runs.map((r) => r.pts), ...(world.ways || []), ...led])
  }
  // The track from far away is one thin dark line.
  const lines = trains.lines.flatMap((l, i) => {
    const n = ceil(l.whole / 14),
      parts = [[]]
    for (let k = 0; k <= n; k++) {
      const d = (l.whole * k) / n,
        [x, z, , under] = l.spot(d)
      if (!under) parts.at(-1).push([x, railY(i, d) + 0.25, z])
      else if (parts.at(-1).length) parts.push([])
    }
    return parts.flatMap((p) => M.rope(p, 1.1, [0.42, 0.38, 0.56]))
  })
  if (lines.length) scene.add(coatOnly(fromRows(lines)))

  /* ---------- what is made when somebody comes near ---------- */
  const snowLine = (l, i, wide) =>
    [-wide, ...(wide > 1.45 ? [0] : []), wide].map((w) => {
      const [a, b] = [l.pts[i], l.pts[i + 1]],
        long = l.far[i + 1] - l.far[i],
        [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      return Array.from({ length: 6 }, (_, k) => {
        const t = 1 + ((long - 1) * k) / 5,
          x = a[0] + dx * t - dz * w,
          z = a[1] + dz * t + dx * w
        return [x, world.height(x, z), z]
      })
    })
  // The ropes of a queue and the hut beside it follow the snow, so they are put up once the snow is there, one at a time.
  const fences = [],
    corrals = [], // the lifts that have two lanes
    fence = (lane, wide) => fences.push({ lane, wide, i: 2 })
  function putUp(eye) {
    const k = corrals.findIndex(({ low, lanes: [{ pts, mouth }] }) => {
      const all = [low.put(...C.HUT.at), ...pts.slice(0, mouth + 1)]
      return hypot(pts[2][0] - eye.x, pts[2][1] - eye.z) < 700 && (!world.sure || all.every((p) => world.sure(...p)))
    })
    if (k >= 0) {
      const [l] = corrals.splice(k, 1),
        { rows, ahead } = corral(l.lanes)
      scene.add(place(model([...rows, ...ahead].flatMap((r) => rope(r, world.height)), 0.3, 0.05, 1.6), 25))
      const [x, z] = l.low.put(...C.HUT.at)
      put(shapes.hut(), x, world.height(x, z), z, l.low.yaw + PI / 2)
      l.gate = gateway(scene, world.height, l.lanes, l.kind === 'chair').step
      return
    }
    const i = fences.findIndex(
      ({ lane, i }) =>
        hypot(lane.pts[i][0] - eye.x, lane.pts[i][1] - eye.z) < 700 &&
        (!world.sure || (world.sure(...lane.pts[i]) && world.sure(...lane.pts[i + 1]))),
    )
    if (i < 0) return
    const [{ lane, wide, i: from }] = fences.splice(i, 1)
    scene.add(place(M.gates(snowLine(lane, from, wide)), 25))
  }
  function build(lift) {
    const { way, kind, ends } = lift
    if (kind === 'cable') {
      ends.forEach((e, i) => {
        shapes.halls[i]().forEach((m, k) => put(m, e.x, e.foot, e.z, e.yaw, k ? 1e9 : 45, 26 + k))
        fence(e.lane, 1.4)
      })
      for (const p of way.posts.slice(1, -1)) put(M.mast(way.k.side, p.top - p.foot), p.x, p.top, p.z, p.yaw, 90, 26)
      return
    }
    lift.wheels = ends.map((e) => {
      put(kind === 'drag' ? shapes.post() : shapes.station(), e.x, e.foot, e.z, e.yaw)
      if (kind !== 'drag' && way.name)
        for (const o of C.named(way.name)) {
          const b = new THREE.Group()
          b.position.set(e.x, e.foot, e.z)
          b.rotation.y = e.yaw
          scene.add(b.add(o))
        }
      return put(shapes.wheel(), e.x, e.foot + way.k.hang, e.z, e.yaw)
    })
    corrals.push(lift)
  }
  function raise(s) {
    const foot = railY(s.line, s.d)
    s.level = foot
    put(shapes.platform(), s.x, foot, s.z, s.yaw)
    const [x, z] = s.put(s.home.u, s.home.v)
    shapes.homes[s.i % 3]().forEach((m, k) => put(m, x, s.foot - 0.3, z, R.turnTo(s.fz, -s.fx), k ? 1e9 : 45, 26 + k))
    fence(s.lane, 1.4)
    // The name, on a board that can be read from both sides.
    const [bx, bz] = s.put(M.PLATFORM.to - 0.35, DOCK.along + 5.2),
      by = foot + M.PLATFORM.y,
      wide = clamp(s.name.length * 0.33 + 0.7, 2.4, 5.6)
    const board = [
      ...[-1, 1].map((e) => beam([e * (wide / 2 - 0.2), 0, 0], [e * (wide / 2 - 0.2), 3.1, 0], 0.16, 0.16, 'b0663c')),
      brushed(tint(box(wide, 0.86, 0.1, 0, 2.55, 0), '2b2f6b', 0, [1, 0, 0]), 1, 1, 0),
      pillow(wide + 0.15, 0.16, 0.3, 'fdf4e8', 0.45).translate(0, 3.07, 0),
    ]
    put(model(board, 0.6, 0.1, 1.8), bx, by, bz, s.yaw + PI / 2, 1e9, 26)
    const canvas = document.createElement('canvas'),
      g = canvas.getContext('2d')
    canvas.width = BROAD
    canvas.height = round((BROAD * 0.86) / wide)
    g.fillStyle = '#2b2f6b'
    g.fillRect(0, 0, BROAD, canvas.height)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 ${round(canvas.height * 0.68)}px Inter, system-ui, sans-serif`
    g.fillText(s.name, BROAD / 2, canvas.height * 0.53, BROAD * 0.92)
    for (const e of [0, 1]) {
      const o = poster(canvas, wide, 0.86, true)
      o.position.set(bx, by + 2.55, bz)
      o.rotation.y = s.yaw + PI / 2 + e * PI
      o.translateZ(0.09)
      scene.add(o)
    }
  }
  // Everything that stands still is made before play begins, so that nothing has to be made while you ski.
  const before = scene.children.length
  lifts.forEach(build)
  trains.stations.forEach(raise)
  for (const { kind, x, y, z } of lodges)
    (kind === 'chalet' ? chalet({ ...M.LODGE.chalet, ground: () => -1.6 }, 6) : M.lookout()).forEach((m, k) =>
      put(m, x, y, z, 0, k ? 1e9 : 60, 26 + k),
    )
  const turns = new Set(lifts.flatMap((l) => l.wheels || []))
  for (const o of scene.children.slice(before)) if (!turns.has(o)) fixed(o)
  // Pieces of track, which are laid as you come near to them and taken up again far behind you.
  const PIECE = 96,
    laid = new Map()
  function lay(cam) {
    let made = 0
    const seen = new Set()
    trains.lines.forEach((l, i) => {
      for (let k = 0; k * PIECE < l.whole; k++) {
        const key = i * 1000 + k,
          [x, z, , under] = l.spot(min((k + 0.5) * PIECE, l.whole)),
          away = hypot(x - cam.x, z - cam.z)
        if (away > 330 || under) continue
        seen.add(key)
        if (laid.has(key) || made || away > 270 || (world.sure && !world.sure(x, z))) continue
        made++
        const from = k * PIECE,
          long = min(PIECE, l.whole - from),
          n = max(1, round(long / 3))
        const o = place(
          M.track(n, (j) => {
            const d = from + (long * j) / n,
              [a, b] = l.spot(d),
              [fx, fz] = l.ahead(d)
            return { p: [a, railY(i, d), b], r: [-fz, fx], low: world.height(a, b), road: world.road?.(a, b), open: world.rails.opens(i, d) }
          }),
          22,
          25,
        )
        scene.add(inShade(o))
        laid.set(key, o)
      }
    })
    for (const [key, o] of laid)
      if (!seen.has(key)) {
        scene.remove(o)
        for (const c of o.children) c.geometry.dispose()
        laid.delete(key)
      }
  }

  /* ---------- the things that move ---------- */
  const near = {
    chair: pool(() => put(shapes.chair(), 0, 0, 0, 0, 9, 30)),
    bare: pool(() => put(shapes.bare(), 0, 0, 0, 0, 9, 30)), // a chair whose bar moves, and the bar
    bar: pool(() => put(shapes.bar(), 0, 0, 0, 0, 9, 30)),
    gondola: pool(() => put(shapes.gondola(), 0, 0, 0, 0, 14, 30)),
    open: pool(() => put(shapes.open(), 0, 0, 0, 0, 14, 30)),
    leaf: pool(() => put(shapes.leaf(), 0, 0, 0, 0, 14, 29)),
    drag: pool(() => put(shapes.drag(), 0, 0, 0, 0, 9, 30)),
    car: pool(() => put(shapes.car(), 0, 0, 0, 0, 34, 28)),
    big: pool(() => put(shapes.big(), 0, 0, 0, 0, 28, 28)),
    door: pool(() => put(shapes.door(), 0, 0, 0, 0, 28, 29)),
    carriage: pool(() => put(shapes.carriage(), 0, 0, 0, 0, 20, 29)),
  }
  // Puts a body at a place inside something that moves, and has it swing with it.
  const turn = new THREE.Quaternion()
  const inside = (body, o, x, y, z, yaw) => {
    o.updateMatrixWorld()
    body.position.set(x, y, z).applyMatrix4(o.matrixWorld)
    body.quaternion.copy(o.quaternion).multiply(turn.setFromAxisAngle(UP, yaw))
  }
  // Everybody on the rides, whom main.js draws with all the others. Each has a place, a way to face, which way up is for them, how
  // they are dressed, and `how` they are: they 'sit', 'stand', 'walk', which is with `push` and `stride`, or 'carry' what they have with
  // them in a cabin.
  const folk = []
  let folks = 0
  const person = () => Object.assign((folk[folks] ??= { n: [0, 1, 0], stride: 0 }), { sit: 1 }) && folk[folks++]
  const body = { position: V(), quaternion: new THREE.Quaternion() },
    [up, face] = [V(), V()]
  const aboard = (how, outfit, o, x, y, z, yaw, c) => {
    inside(body, o, x, y, z, yaw)
    const k = c ? stepping(c, body) : 1
    up.set(0, 1, 0).applyQuaternion(body.quaternion)
    face.set(0, 0, 1).applyQuaternion(body.quaternion)
    const p = body.position
    Object.assign(person(), { how: how === 'stand' ? (k < 1 ? 'haul' : 'carry') : how, push: 1, stride: k * 1.6, carry: 1, outfit, x: p.x, y: p.y, z: p.z, yaw: atan2(face.x, face.z), n: [up.x, up.y, up.z] })
  }
  // Has a body come in from beside the rope while its gondola goes past. `lane` is where it waited. The answer is how far in it is, up to 1.
  const [from_, way_] = [V(), new THREE.Quaternion()]
  function stepping({ since, lane, foot }, body) {
    const k = clamp(since / STEPS, 0, 1)
    if (k === 1) return 1
    const [x, z] = lane.pts[0],
      p = body.position
    from_.set(x, foot, z)
    way_.setFromAxisAngle(UP, atan2(p.x - x, p.z - z))
    p.lerpVectors(from_, p, k)
    body.quaternion.slerpQuaternions(way_, body.quaternion, smooth(0.7, 1, k))
    return k
  }
  // How far the door of a gondola is open, which it is while it goes through a station.
  const ajar = (l, { d }) => {
    const round = 2 * (l.way.whole + PI * l.way.k.side),
      off = min(abs(d - queue.LOAD), abs(d - round - queue.LOAD), abs(d - l.way.whole))
    return 1 - smooth(3.5, 6, off)
  }
  const held = lifts.map(() => new Set()) // the places that players have had, see `pass` in queue.js
  for (const l of lifts) l.who = new Map() // who has skied down to it instead of a stranger, see queue.js
  // The lane that a seat belongs to, or the last one for a `side` that this lift does not have.
  const laneOf = (l, side) => l.lanes.find((lane) => lane.side === side) || l.lanes.at(-1)
  const taken = new Set() // the seats that players have now
  let sec = 0,
    on = null, // what you are doing: in a lane, on a lift, on a train or on your way out
    calls = [], // the trains that somebody has called
    cam = V(),
    dark = 0,
    out = null
  const ran = (l) => liftSeconds(sec, l.hours),
    halted = (l) => !liftRuns(sec, l.hours)
  // Whether nobody can leave with a lift any more today.
  const shut = (l) => !!l && (l.cable ? R.gone(l.cable, sec) : !R.arrives(l.loop.secs, sec, l.hours))
  // Everyone who has a ticket for a lift, in the left lane and the right one.
  function crowd(l) {
    const now = l.loop.count(ran(l)),
      key = `${floor(now * 2)} ${held[l.id].size} ${held[l.id].turn} ${l.who.size} ${queue.share}`
    // Whoever comes has to be there at once, or they would be gone for a moment where they join the queue.
    if (l.key !== key || now >= l.next) {
      l.key = key
      l.next = min(...l.lanes.flatMap((lane) => queue.coming(now, lane, 9 + lane.lag, l.hours).flatMap(({ p }) => (p.came > now ? [p.came] : []))))
      l.crowd = l.lanes.map(({ side }) => queue.people(now, side, held[l.id], l.hours, l.who))
      l.seats = l.crowd.map((all) => new Map(all.map((c) => [c.ticket, c.p.outfit])))
    }
    return l.crowd
  }
  // How high the snow is where people get on a chair, measured from its rope.
  const floorAt = (l, i, c) => (c.since < 2 ? world.height(...l.lanes[i].pts[0]) - c.y : -3.2)
  // How a carrier hangs. Chairs swing a little, and never at the stations.
  const swinging = (l, c, i) => (min(c.d, abs(l.way.whole - c.d)) > 30 ? 0.03 * sin(sec * 1.1 + i) : 0)
  // How long the line of a bar is, and where the skier that it pulls is.
  const pulled = (l, c) => {
    const up = c.d > queue.LOAD - 1 && c.d < l.way.whole - 2,
      tilt = up ? 0.3 : 0,
      high = max(1.2, c.y - world.height(c.x, c.z) - 0.72),
      back = Math.tan(tilt) * high,
      x = c.x - c.fx * (back - 0.12), // the bar is just behind the legs
      z = c.z - c.fz * (back - 0.12)
    return { tilt, long: up ? max(1.2, c.y - world.height(x, z) - 0.72) / cos(tilt) : 1.5, x, z }
  }
  function drawLoop(l, away) {
    const { loop, way, kind } = l,
      now = ran(l),
      yaw0 = (c) => R.turnTo(c.fx, c.fz) + c.a,
      rich = away < RICH
    if (away < 900) crowd(l)
    for (let i = 0; i < loop.n; i++) {
      const c = loop.carrier(i, now),
        d = hypot(c.x - cam.x, c.y - cam.y, c.z - cam.z)
      if (d > SEEN) continue
      // The empty one that comes round behind you as you ski off is left out while it would fill the picture.
      if (on?.mode === 'off' && c.gone < 12 && hypot(c.x - cam.x, c.z - cam.z) < W.NEAR) continue
      const yaw = yaw0(c),
        tilt = swinging(l, c, i),
        bar = kind === 'drag' && pulled(l, c)
      let o = null
      if (rich && d < RICH) {
        const open = kind === 'gondola' ? ajar(l, c) : 0,
          up = kind === 'chair' ? raised(c.d, way.whole, PI * way.k.side) : 0
        o = near[open ? 'open' : up ? 'bare' : kind].next()
        o.position.set(c.x, c.y, c.z)
        o.rotation.set(kind === 'drag' ? -bar.tilt : tilt * 0.6, yaw, kind === 'drag' ? 0 : tilt)
        o.scale.y = bar ? bar.long : 1
        if (open) {
          const leaf = near.leaf.next()
          o.updateMatrixWorld()
          leaf.position.set(0, 0, 0.85 * open).applyMatrix4(o.matrixWorld)
          leaf.quaternion.copy(o.quaternion)
        }
        if (up) {
          const over = near.bar.next()
          o.updateMatrixWorld()
          over.position.set(0, ...HINGE).applyMatrix4(o.matrixWorld)
          over.quaternion.copy(o.quaternion).multiply(turn.setFromAxisAngle(ACROSS, LIFTED * up))
        }
      } else far[kind].put(c.x, c.y, c.z, yaw, bar ? -bar.tilt : 0, bar ? bar.long : 1)
      if (!c.up || halted(l) || d > 800) continue
      for (const [side, { seat }] of l.lanes.entries()) {
        const outfit = l.seats?.[side].get(c.ticket)
        if (outfit === undefined || taken.has(`${l.id} ${i} ${side}`)) continue
        const to = atan2(c.fx, c.fz)
        if (kind === 'drag') {
          const [x, z] = [bar.x - c.fz * seat, bar.z + c.fx * seat]
          Object.assign(person(), { how: 'stand', outfit, x, z, y: world.height(x, z), yaw: to, n: world.normal(x, z) })
        } else if (kind === 'chair' && o) {
          const { sit, at } = seatAt(seat, c.since, floorAt(l, side, c))
          aboard('sit', outfit, o, ...at, PI)
          folk[folks - 1].sit = sit
        }
        else if (o) aboard('stand', outfit, o, seat * 0.8, -C.SMALL.drop + 0.08, side ? -0.25 : 0.3, side ? PI : PI * 0.6, { since: c.since, lane: l.lanes[side], foot: l.low.foot })
        else {
          const [x, z, down] = kind === 'chair' ? [seat, 0.25, 3.15] : [seat * 0.8, 0, C.SMALL.drop - 0.08]
          Object.assign(person(), {
            ...{ how: kind === 'chair' ? 'sit' : 'carry', outfit, yaw: to, y: c.y - down, n: [0, 1, 0] },
            ...{ x: c.x - c.fz * x + c.fx * z, z: c.z + c.fx * x + c.fz * z },
          })
        }
      }
    }
    if (l.wheels && away < 400) for (const w of l.wheels) w.rotation.y = ((now * 2) / way.k.side) % (2 * PI)
  }
  // Stands a body on the snow behind the bar that pulls it.
  function lean(o, bar, c, seat) {
    const x = bar.x - c.fz * seat,
      z = bar.z + c.fx * seat,
      n = V(...world.normal(x, z)),
      f = V(c.fx, 0, c.fz)
    f.addScaledVector(n, -f.dot(n)).normalize()
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, f), n, f))
    o.position.set(x, world.height(x, z), z)
  }
  // Those who have come out of a cabin at one end of its line in the last `secs` seconds, for departures.js.
  function outOf(l, end, secs) {
    const { cable } = l,
      w = cable.when(sec),
      out = []
    for (let trip = w.trip, since = w.since; trip >= 0 && since < secs + 20; trip--, since += cable.ride + cable.wait)
      for (let j = 0; j < strangers(); j++) {
        const ago = since - 3.2 - j * 0.6 - 1.3 - (OUT - 0.8) / W.WALKS
        // They walk to the left of the middle, and besideWay goes 0.8 times as far.
        if (ago >= 0 && ago <= secs) out.push({ key: `${trip} ${j}`, pair: trip * STRANGERS + j, outfit: dressed(l, j, trip, 1 - end), side: (-0.75 / 0.8) * (j % 2 ? 0.6 : 1), ago })
      }
    return out
  }
  // The outfit of a stranger on one trip.
  const dressed = (l, j, trip, from) => (j * 3 + trip * 5 + from * 2 + l.id + 40) % LOOKS
  // The two cabins, and the people who come and go with them.
  function drawCable(l, away) {
    const { way, cable, ends } = l,
      open = cable.doors(sec)
    l.cabins = [0, 1].map((c) => {
      const p = cable.cabin(c, sec),
        o = near.big.next(),
        // The door of each cabin is on the side of the other rope, so the second one is turned round.
        yaw = R.turnTo(p.fx, p.fz) + (c ? PI : 0),
        heads = (p.up ? 1 : -1) * (c ? -1 : 1)
      o.position.set(p.x, p.y, p.z)
      o.rotation.set(-p.swing * heads, yaw, 0.012 * sin(sec * 0.9 + c * 2) * (p.moving ? 1 : 0))
      o.updateMatrixWorld()
      if (away < 700) {
        const wheels = near.carriage.next(),
          d = near.door.next()
        wheels.position.copy(o.position)
        wheels.rotation.set(Math.atan(p.slope) * (c ? -1 : 1), yaw, 0)
        d.position.set(0, 0, 1.75 * open).applyMatrix4(o.matrixWorld)
        d.quaternion.copy(o.quaternion)
      }
      return { o, p }
    })
    if (away > 260 && !(on?.lift === l)) return
    const w = cable.when(sec),
      who = (...trip) => dressed(l, ...trip)
    ends.forEach((e, i) => {
      const c = [0, 1].find((c) => cable.rises(c, w.trip + 2) === (i === (w.moving ? 0 : 1))) ?? 0
      // `c` is the cabin that is at this end now, or that left it last.
      const { o } = l.cabins[c]
      for (let j = 0; j < strangers(); j++) {
        const outfit = who(j, w.trip, w.moving ? i : 1 - i),
          later = who(j, w.trip + 1, i),
          [x, z] = SPOTS[j],
          rides = (who) => aboard('stand', who, o, x, -C.BIG.drop + 0.08, z, x < 0 ? PI * 1.5 : PI * (0.3 + 0.17 * j))
        if (w.moving) {
          rides(outfit)
          continue
        }
        const left = w.trip < 0 ? 99 : w.since - 3.2 - j * 0.6,
          boards = w.leaves > cable.wait + 1 ? -99 : w.since - 6.4 - j * 0.6
        if (left < 0) rides(outfit)
        else if (left < 12) walks(e, o, j, left, 1, outfit)
        if (boards > 1.3) rides(later)
        else if (boards > -30) walks(e, o, j, boards, -1, later)
      }
    })
    // While the cabins are away, the next ones to go come in and wait.
    if (w.moving && w.trip < R.TRIPS - 1)
      ends.forEach((e, i) => {
        for (let j = 0; j < strangers(); j++)
          walks(e, null, j, -(cable.ride * (1 - w.u) + 6.4 + j * 0.6), -1, who(j, w.trip + 1, i))
      })
  }
  // Somebody who walks out of a cabin, or waits for it and walks in. `t` is how long ago the doors let them.
  const walkers = new Map() // how far each of them is in their stride
  function walks(e, o, j, t, dir, outfit) {
    const s = dir > 0 ? 0.8 + max(0, t - 1.3) * W.WALKS : 1.2 + j * 1.15 + max(0, -t - 22 + j * 2.5) * 3
    if (s > (dir > 0 ? OUT : LANE[3] + 1)) return
    const at = queue.spot(e.lane, s),
      side = (dir > 0 ? -0.75 : 0.75) * (j % 2 ? 0.6 : 1)
    let x = at.x + cos(at.yaw) * side,
      z = at.z - sin(at.yaw) * side,
      yaw = at.yaw + (dir > 0 ? PI : 0),
      push = s > 1.2 + j * 1.15 + 0.1 ? 0.8 : 0
    const f = dir > 0 ? 1 - clamp(t / 1.3, 0, 1) : clamp(t / 1.3, 0, 1)
    if (o && f > 0) {
      const at = through(o, [x, z], SPOTS[j], f)
      yaw = at.yaw + (dir > 0 ? PI : 0)
      ;({ x, z } = at)
      push = 0.8
    }
    add(x, deck(e, s, x, z), z, yaw, outfit, push, (e.x | 0) + j * 3 + dir)
  }
  // The way from a place on the floor to a spot in the big cabin, `f` of the whole, through the middle of its door.
  function through(o, [x, z], [u, v], f) {
    const door = V(-C.BIG.w / 2 - 0.2, 0, clamp(v * 0.3, -0.3, 0.3)).applyMatrix4(o.matrixWorld),
      spot = V(u, 0, v).applyMatrix4(o.matrixWorld),
      one = hypot(door.x - x, door.z - z),
      two = hypot(spot.x - door.x, spot.z - door.z),
      d = f * (one + two),
      [a, b, k] = d < one ? [{ x, z }, door, d / one] : [door, spot, (d - one) / two]
    return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), yaw: atan2(b.x - a.x, b.z - a.z), in: d < one ? 0 : k }
  }
  function add(x, y, z, yaw, outfit, wants, id) {
    const was = walkers.get(id) || { stride: 0, push: wants, x, z },
      gone = hypot(x - was.x, z - was.z),
      push = was.push + (wants - was.push) * 0.15,
      stride = was.stride + (gone < 1 ? gone / 1.6 : 0)
    walkers.set(id, { stride, push, x, z })
    const n = y > world.height(x, z) + 0.1 ? [0, 1, 0] : world.normal(x, z)
    Object.assign(person(), { how: 'haul', carry: 1, x, y, z, yaw, n, push, stride, outfit })
  }
  // How high someone stands who is `s` metres back in a lane: on the floor of the house, and then down on the snow.
  function deck(e, s, x, z) {
    const g = world.height(x, z),
      [floor_, until] = e.lane.far[3] === LANE[3] ? [e.foot + R.FLOOR, LANE[2]] : [(e.level ?? e.foot) + M.PLATFORM.y + 0.05, 2.6]
    return mix(floor_, g, smooth(until, until + 2.4, s))
  }
  // The queue of a lift that is near. The people in it move as they do at home. `seen` gets who is there.
  const line = new Map(),
    keyOf = (l, c, i) => `${l.id} ${c.p.came} ${c.p.chair} ${i}`
  function drawQueue(l, dt, seen) {
    const now = l.loop.count(ran(l)),
      open = l.lanes.map(() => false),
      foot = AFOOT.includes(l.kind)
    crowd(l).forEach((all, i) => {
      const lane = l.lanes[i],
        here = on?.lane === lane && /glide|lane|quit/.test(on.mode),
        file = queue.file(lane, here && on.mode !== 'quit' ? { s: on.s, first: on.behind.first } : null)
      for (const c of all) {
        if (c.ticket <= now) continue
        const want = queue.whereIs(lane, c, now)
        if (want > lane.far.at(-1)) continue // they are still on the slope, see arrivals.js
        const key = keyOf(l, c, i),
          o = line.get(key) || { outfit: c.p.outfit, s: want, stride: 0, how: 'walk', carry: want < queue.mouthAt(lane) ? 1 : 0 }
        line.set(key, o)
        seen.add(key)
        // At the mouth they stop to take their skis off, and then they walk after the others.
        if (foot && o.s < queue.mouthAt(lane)) o.carry = min(1, o.carry + dt / W.GEAR)
        if (foot) o.how = o.carry ? 'haul' : 'walk'
        // Whoever lies in the snow keeps their place, and lets the chairs go that would come too soon for them.
        if (queue.misses(o, c.ticket - now)) queue.lets(held[l.id], c.ticket, lane.side)
        const busy = o.fall || (foot && o.carry > 0 && o.carry < 1),
          s = file.least(c, busy ? o.s : max(o.s + (want - o.s) * ease(5, dt), o.s - (foot && o.carry ? 1.4 * queue.WALK : queue.HURRY) * dt)),
          gone = abs(s - o.s)
        o.s = s
        o.push = clamp((gone / max(dt, 0.001)) * 1.5, 0, 1)
        if (o.push > 0.2 && s < lane.far[2]) l.goes = sec
        o.stride += gone / 1.6
        file.stands(s)
        const at = queue.spot(lane, s),
          aside = queue.strolls(lane, c.p, s) + (here && on.mode === 'quit' ? queue.yields(lane, s - on.s) : 0)
        at.x -= cos(at.yaw) * aside
        at.z += sin(at.yaw) * aside
        if (strays(o, at)) Object.assign(o, { push: 0.8, stride: o.stride + dt })
        Object.assign(o, { lane, x: at.x, z: at.z, y: world.height(at.x, at.z), n: world.normal(at.x, at.z), yaw: at.yaw })
        // Whoever is next for a chair gets ready for it.
        const left = c.ticket - now
        o.sit = l.kind === 'chair' && s < 0.3 ? bracing(left / queue.PACE) : 0
        if (passes(lane, s, o.push > 0.1)) open[i] = true
      }
    })
    if (on?.lift === l && /lane|quit/.test(on.mode) && passes(on.lane, on.s, abs(on.v) > 0.3)) open[on.lane.i] = true
    if (on?.lift === l && on.mode === 'lane' && on.s < on.lane.far[2] + 1 && abs(on.v) > 0.3) l.goes = sec
    l.gate?.(open, cam, dt)
  }
  // Somebody in red at every place where people get on.
  const staff = lifties(
    scene,
    world,
    lifts.flatMap((l) => {
      if (l.cable)
        return l.ends.map((e) => {
          const at = e.put(0, 1.9)
          return { x: at[0], z: at[1], y: () => e.foot + R.FLOOR, yaw: facing(at, e.put(0, -8)), calls: () => l.cable.doors(sec) > 0.5 && !R.gone(l.cable, sec) }
        })
      if (!l.lanes) return []
      const at = l.low.put(...POST[l.kind])
      return { x: at[0], z: at[1], yaw: facing(at, l.lanes[0].pts[1]), calls: () => abs(sec - l.goes) < 0.6 }
    }),
  )
  // A train is two carriages, back to back, with their middle `d` metres along a line.
  // How far along its line each train is and was in the last picture, which says how fast it goes.
  let went = new Map(),
    stood = new Map()
  function drawTrain(i, d, id, dt) {
    const l = trains.lines[i],
      half = (M.CAR.l + M.CAR.gap) / 2,
      was = stood.get(id),
      speed = was !== undefined && dt > 0 && abs(d - was) < 30 * max(dt, 0.1) ? (d - was) / dt : 0
    went.set(id, d)
    for (const s of [-1, 1]) {
      const mid = clamp(d + s * half, 5, l.whole - 5),
        [a, b] = [mid - 4.4, mid + 4.4].map((e) => {
          const [x, z] = l.spot(e)
          return V(x, railY(i, e), z)
        }),
        x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2,
        away = hypot(x - cam.x, z - cam.z)
      if (away > SEEN || l.spot(mid)[3]) continue
      const o = near.car.next(),
        dir = b.sub(a).normalize().multiplyScalar(s)
      o.position.set(x, a.y + (dir.y * s * 8.8) / 2 + 0.28, z)
      o.rotation.set(Math.asin(dir.y), R.turnTo(dir.x, dir.z), 0)
      if (away < SOLID) world.rails.car(x, o.position.y - 0.28, z, atan2(dir.x * s, dir.z * s), speed)
      o.visible = true
      if (away < hum.train) hum.train = away
    }
  }
  const hum = { train: 1e9, lift: 1e9 }
  function drawTrains(dt) {
    hum.train = 1e9
    ;[went, stood] = [stood, went]
    went.clear()
    world.rails.cars.length = 0
    trains.sections.forEach((s, i) => {
      const t = trains.train(s, sec)
      let { d } = t
      // On the way out of the station your own train leaves at once, although the others see it wait a little longer.
      if (on?.mode === 'pull' && on.section === i) d += on.away * 0.75 * (sec - on.t1) ** 2
      drawTrain(s.line, d, i, dt)
    })
    // A called train leaves by itself when whoever called it has gone or takes too long.
    for (const c of calls) if (!c.t1 && (sec - c.t0 > 60 || (c.who !== 'me' && sec - c.seen > 2))) c.t1 = max(sec, c.t0 + COME)
    calls = calls.filter((c) => c.t0 < sec + 5) // the clock is put back when you join your friends
    for (const c of calls) {
      const st = trains.stations[c.station],
        d = st && called({ ...c, from: trains.from(c.station) }, sec)
      if (st && d !== null) drawTrain(st.line, st.d + d, c, dt)
      else if (c.t1) c.over = true
    }
    calls = calls.filter((c) => !c.over)
  }

  /* ---------- the names of the stations ---------- */
  const veil = document.querySelector('#dark')
  let shown = 0
  const names = document.createElement('div')
  names.id = 'where'
  names.hidden = true
  menu.append(names)
  function show(s) {
    names.replaceChildren(
      ...(stations?.(s.i) || s.reach.map((i) => ({ i, name: trains.stations[i].name })))
        .sort((a, b) => trains.stations[b.i].foot - trains.stations[a.i].foot) // the highest one is at the top
        .map(({ i, name }) => {
          const b = document.createElement('button')
          b.textContent = name
          b.onclick = () => choose(i)
          return b
        }),
    )
    names.hidden = false
    names.firstChild?.focus({ preventScroll: true })
  }
  function hide() {
    if (names.hidden) return
    names.hidden = true
    document.activeElement?.blur()
  }
  function choose(i) {
    if (on?.mode !== 'lane' || !on.station) return
    hide()
    Object.assign(on, { mode: 'board', to: i, t: 0 })
    sound(0.4)
  }

  /* ---------- you ---------- */
  const still = (me) => {
    me.air = me.tuck = false
    calm(me)
    me.edge =
      me.slip =
      me.slide =
      me.spin =
      me.over =
      me.charge =
      me.drive =
      me.plough =
      me.flick =
      me.light =
      me.halt =
      me.pace =
        0
  }
  const steady = (me, x, y, z, yaw, dt, rate = 6) => {
    me.p.set(x, y, z)
    me.yaw += atan2(sin(yaw - me.yaw), cos(yaw - me.yaw)) * ease(rate, dt)
  }
  const snow = { floor: (s, x, z) => world.height(x, z), normal: (s, x, z) => world.normal(x, z) },
    // Under the roof of a station the floor is higher than the snow, and even.
    floorOf = (end) => ({
      floor: (s, x, z) => deck(end, s, x, z),
      normal: (s, x, z) => (s > LANE[2] ? world.normal(x, z) : [0, 1, 0]),
    })
  // Every way in between ropes, with what is behind it.
  const doors = [
    ...lifts.flatMap((l) =>
      l.cable ? l.ends.map((end) => ({ lift: l, end, door: W.doorOf([end.lane]) })) : [{ lift: l, door: W.doorOf(l.lanes) }],
    ),
    ...trains.stations.filter((s) => s.reach.length).map((s) => ({ station: s, end: s, door: W.doorOf([s.lane], true) })),
  ]
  const afoot = (l) => !l || AFOOT.includes(l.kind), // without a lift it is a train
    crowdOf = (l, lane) => crowd(l)[lane.i],
    // How far back one of them is drawn, or should be if they are not.
    drawnAt = (l, lane) => (c) => line.get(keyOf(l, c, lane.i))?.s ?? queue.whereIs(lane, c, l.loop.count(ran(l))),
    // How many seconds more they need because they take off what they ride, and walk with it for `s` metres.
    busyFor = (l, s) => (afoot(l) && l ? W.GEAR * (1 - (on?.gear ?? 0)) + s * (1 / W.HAULS - 1 / queue.WALK) : 0),
    ticket = (l, lane, s, mine = null) =>
      queue.ticketFor(lane, s, l.loop.count(ran(l)), crowdOf(l, lane), held[l.id], { mine, late: busyFor(l, s), at: drawnAt(l, lane) }),
    // Takes it, and whoever is behind you by now stays there.
    hold = (l, lane, s, n, was) => {
      on.behind = queue.take(held[l.id], lane, s, l.loop.count(ran(l)), crowdOf(l, lane), n, was, drawnAt(l, lane))
      return n
    }
  const NAMES = { chair: 'chairlift', drag: 'drag lift', gondola: 'gondola', cable: 'cable car', rail: 'train' },
    within = ({ door }) => (door.town ? W.JOIN.town : W.JOIN.near),
    opens = ({ lift: l }) => !l || (l.cable ? !R.gone(l.cable, sec) : R.open(l.loop.secs, sec, l.hours))
  // Takes you in at one of them, or at the nearest that you can reach. The answer is whether it has.
  function enter(me, at, only) {
    sec = at
    if (on || me.air) return false
    const far = ({ door }) => hypot(door.x - me.p.x, door.z - me.p.z),
      near = only ? [only.d] : doors.filter((d) => far(d) < within(d)).sort((a, b) => far(a) - far(b))
    for (const d of near) {
      const { lift: l, station: s, end, door } = d
      if (!opens(d)) continue
      // The lane where the next free chair comes first, and of two the nearer one.
      const shorter = (all) =>
        l?.loop
          ? all
              .map((lane) => ({
                lane,
                n: ticket(l, lane, queue.mouthAt(lane) + 8),
                d: hypot(lane.pts[lane.mouth][0] - me.p.x, lane.pts[lane.mouth][1] - me.p.z),
              }))
              .sort((a, b) => a.n - b.n || a.d - b.d)[0].lane
          : all[0]
      const got = W.wayIn(me, door, world, shorter)
      if (!got) continue
      const goes = W.joins(me, got, afoot(l))
      still(me)
      on = { ...goes, lift: l, station: s, end, door }
      waits()
      return true
    }
    return false
  }
  // Whoever begins their day where a chairlift ends comes up on it, and is off after a few seconds. The answer is whether there is one
  // that runs, within `near` metres of them.
  function arrive(me, at, near = 40) {
    sec = at
    const l = lifts
      .filter((l) => l.kind === 'chair' && !halted(l) && ran(l) > l.loop.rides)
      .map((l) => ({ l, d: hypot(l.ends[1].x - me.p.x, l.ends[1].z - me.p.z) }))
      .sort((a, b) => a.d - b.d)
      .find(({ d }) => d < near)?.l
    if (on || !l) return false
    const left = (c) => l.loop.rides - c.since,
      { i, c } = Array.from({ length: l.loop.n }, (_, i) => ({ i, c: l.loop.carrier(i, ran(l)) }))
        .filter(({ c }) => c.up && left(c) > ARRIVES)
        .sort((a, b) => left(a.c) - left(b.c))[0]
    crowd(l)
    // Beside a stranger if there is one, but not on their lap.
    const { side, seat, off } = l.lanes.findLast((lane) => !l.seats[lane.i].has(c.ticket) && !taken.has(`${l.id} ${i} ${lane.i}`)) || l.lanes.at(-1)
    // Where every seat is full, whoever had this one does not get off at the top either.
    l.given = { pair: c.ticket, side: off }
    still(me)
    me.p.set(c.x, c.y, c.z)
    me.v.set(0, 0, 0)
    on = { mode: 'ride', lift: l, i, side, seat, begins: true }
    return true
  }
  // A place on one of the next chairs, or a train if none is coming.
  function waits() {
    const { lift: l, station: s } = on
    if (l?.loop) on.ticket = hold(l, on.lane, on.s, ticket(l, on.lane, on.s))
    if (!s) return
    // The train that they called before is still here or on its way, so it waits for them after all.
    const mine = calls.find((c) => c.who === 'me' && c.station === s.i && !c.over && (!c.t1 || sec < c.t1))
    if (mine) Object.assign(mine, { t1: 0 })
    if (mine || needed(trains.due(s.i, sec))) on.call = mine || calls[calls.push({ station: s.i, t0: sec, t1: 0, who: 'me' }) - 1]
  }
  // Whoever is on their way out turns round.
  function again() {
    if (!opens(on)) return
    W.backIn(on)
    waits()
  }
  function away() {
    if (on.call && !on.call.t1) on.call.t1 = max(sec, on.call.t0 + COME)
    if (on.ticket) held[on.lift.id].delete(queue.pass(on.ticket, on.lane.side))
    on.ticket = 0
    hide()
  }
  // Now it is up to you, and the queue that you were in lets you go.
  function free() {
    away()
    on = null
  }
  const tells = (l, end, boards) => {
    const { x, z } = end,
      { to, gaze: yaw } = end.off || {}
    W.tellLift({
      id: l.id,
      name: l.way.name,
      end: l.ends.indexOf(end),
      on: boards,
      x: to?.[0] ?? x,
      z: to?.[1] ?? z,
      yaw: yaw ?? 0,
    })
  }
  // Moves you by one frame. `ask` is what the keys and the thumbs ask for, and `rig` is the camera.
  function step(me, at, dt, ask, rig) {
    sec = at
    if (on.mode === 'leap' || on.mode === 'pull') return fade(me, dt, rig)
    if (on.mode === 'glide' || on.mode === 'lane' || on.mode === 'quit') return walk(me, dt, ask)
    if (on.mode === 'board') return board(me, dt, ask)
    if (on.mode === 'off') {
      if (on.leaves?.t < 1) return leave(me, dt)
      if (W.moveOff(on, me, dt, ask, on.end.lane ? floorOf(on.end) : snow)) {
        view = { gaze: on.way.gaze, way: on.way, until: sec + CALM }
        choice.until = max(choice.until, sec + CALM)
        on = null
      }
      return
    }
    // On a chair, on a bar or in a cabin.
    const { lift: l } = on
    if (on.done) return leap(me, l.cable ? l.ends[on.trip.to] : l.ends[1])
    if (!l.cable) {
      const c = l.loop.carrier(on.i, ran(l))
      if (c.off) getOff(me, l.ends[1], { side: laneOf(l, on.side).off, sits: l.kind === 'chair', at: me.p.clone() })
    } else {
      const w = l.cable.when(sec)
      if (!w.moving && w.trip === on.trip.n && l.cable.doors(sec) > 0.9) {
        const { i, spot } = on
        getOff(me, l.ends[on.trip.to])
        on.leaves = { i, spot, t: 0 }
        rig.on = false
      } else if (w.trip > on.trip.n) leap(me, l.ends[on.trip.to])
    }
  }
  // You step off, and ski to where you can choose.
  const ARRIVES = 8, // seconds at least that somebody still sits there whose day begins on a chair, so that the bar is seen going up
    CALM = 3, // seconds after that in which the view does not make up its mind for one run
    TELLS = 9 // and for how long the runs are named, from the moment that you step off
  let view = null, // where to look once you are free
    choice = null
  function getOff(me, end, how) {
    const { lift: l, station: s } = on
    still(me)
    // They look the way that they stood in there.
    if (on.facing !== undefined && !how?.t) me.yaw = on.facing
    on = { ...W.setsOff(end.off, how), end, lift: l, station: s }
    if (l) tells(l, end, false)
    choice = { text: '', from: end.off, until: sec + TELLS }
  }
  // The runs that go from here, as somebody sees them who looks the way that the camera does.
  function chosen() {
    if (!choice || (on?.mode !== 'off' && (sec > choice.until || sec < choice.until - TELLS))) return (choice = null) || ''
    if (!choice.text) {
      const { to, gaze } = choice.from,
        go = W.begins(W.around(world.runs, ...to), ...to, world.height(...to), world.height)
      choice.text = W.say(W.choices(go, gaze))
    }
    return choice.text
  }
  function land(me, { x, z, yaw }) {
    on = null
    still(me)
    me.p.set(x, world.height(x, z), z)
    me.n.set(...world.normal(x, z))
    me.yaw = yaw
    me.v.set(sin(yaw), 0, cos(yaw)).multiplyScalar(4)
    out = true
  }
  // Whoever is in the crowd goes to the gate where they get on first. The answer is a place right beside them that has an earlier chair.
  function better(l) {
    if (sec < (on.looks || 0)) return null
    on.looks = sec + 0.7
    const now = l.loop.count(ran(l)),
      { i } = on.lane
    return [l.lanes[i - 1], l.lanes[i + 1]].find(
      (o) => o && queue.room(o, on.s, now, crowdOf(l, o), drawnAt(l, o)) && ticket(l, o, on.s) < on.ticket,
    )
  }
  function walk(me, dt, ask) {
    const { lift: l, lane } = on,
      loop = l?.loop,
      now = loop ? loop.count(ran(l)) : 0
    // When nobody is in the way there may be an earlier chair than they thought.
    if (loop && on.ticket && on.mode !== 'quit' && queue.sooner(on.s, now, on.ticket, busyFor(l, on.s))) {
      const n = ticket(l, lane, on.s, on.behind)
      if (n < on.ticket) on.ticket = hold(l, lane, on.s, n, on.behind)
    }
    if (loop && on.ticket && on.mode === 'lane') {
      const to = better(l)
      if (to) {
        queue.leaves(held[l.id], on.behind)
        W.crosses(on, me, to)
        on.ticket = hold(l, to, on.s, ticket(l, to, on.s))
        return walk(me, dt, ask)
      }
    }
    const left = loop && on.ticket ? on.ticket - now : 0,
      most = loop && on.mode !== 'quit' ? queue.most(lane, on, now, crowdOf(l, lane), drawnAt(l, lane)) : 0,
      said = W.moveIn(on, me, dt, ask, most, loop ? snow : floorOf(on.end)),
      { s } = on
    if (said === 'free') return free()
    if (said === 'quit') return away()
    if (on.mode === 'quit') return
    on.next = loop && on.mode === 'lane' ? (s < 0.5 ? 'Here it comes' : s < lane.far[1] + 0.5 ? 'Your chair is next' : '') : ''
    if (loop) {
      if (left <= 0 && s < 1 && R.arrives(loop.secs, sec, l.hours)) {
        tells(l, l.low, true)
        on = { mode: 'ride', lift: l, i: loop.chairFor(on.ticket), side: lane.side, seat: lane.seat, late: l.kind === 'chair' && behind(l, me.p, lane) }
        me.v.set(0, 0, 0)
      } else if (left <= 0) on.ticket = hold(l, lane, s, ticket(l, lane, s, on.behind), on.behind) // too slow, so that chair goes without you
    } else if (l) {
      if (s < 0.4 && R.canBoard(l.cable, sec, BOARDS))
        Object.assign(on, { mode: 'board', t: 0, spot: STRANGERS + floor(Math.random() * (SPOTS.length - STRANGERS)) })
    } else if (s < 5 && names.hidden) show(on.station)
  }
  // Where somebody stands who is about to sit down, seen from their chair as [across, along].
  function behind(l, { x, z }, { pts, seat }) {
    const [a, b] = pts[0],
      { fx, fz } = l.way.posts[0]
    return [seat - (x - a) * fz + (z - b) * fx, -queue.STANDS - (x - a) * fx - (z - b) * fz]
  }
  // Moves their legs for as far as they are about to go, with their skis in their hands.
  function steps(me, x, z, dt) {
    const far = hypot(x - me.p.x, z - me.p.z)
    if (far < 1) me.stride += far / 1.6
    me.poling += ((far > 0.5 * dt ? 1 : 0) - me.poling) * ease(8, dt)
    on.gear = 1
  }
  // Out of a big cabin through its door, to where the lane begins.
  function leave(me, dt) {
    const { i, spot, t } = on.leaves,
      { o } = on.lift.cabins[i],
      { lane } = on.end,
      to = lane.pts[0],
      k = (on.leaves.t = min(1, t + dt / BOARDS)),
      at = through(o, to, SPOTS[spot], 1 - k),
      high = V(0, -C.BIG.drop + 0.08, 0).applyMatrix4(o.matrixWorld).y
    steps(me, at.x, at.z, dt)
    steady(me, at.x, mix(high, deck(on.end, 0, ...to), k), at.z, at.yaw + PI, dt, 9)
    me.n.set(0, 1, 0)
  }
  // From the platform into the cabin or the train.
  function board(me, dt, ask) {
    const at = queue.spot(on.lane, max(0, on.s)),
      from = [at.x, deck(on.end, on.s, at.x, at.z), at.z]
    if (on.lift) {
      const w = on.lift.cable.when(sec),
        e = on.lift.ends.indexOf(on.end),
        c = [0, 1].find((c) => on.lift.cable.rises(c, w.trip + 2) === (e === 1)),
        [x, z] = SPOTS[on.spot],
        to = V(x, -C.BIG.drop + 0.08, z).applyMatrix4(on.lift.cabins[c].o.matrixWorld)
      on.t = min(1, on.t + dt / BOARDS)
      const at = through(on.lift.cabins[c].o, [from[0], from[2]], [x, z], on.t)
      steps(me, at.x, at.z, dt)
      steady(me, at.x, mix(from[1], to.y, on.t), at.z, at.yaw, dt, 9)
      if (on.t < 1) return
      tells(on.lift, on.end, true)
      on = { mode: 'ride', lift: on.lift, i: c, spot: on.spot, trip: { n: w.trip + 1, to: 1 - e } }
      sound(0.3)
      return
    }
    // The train has to be standing here first. You move up to the edge while it rolls in.
    const s = on.station,
      due = trains.due(s.i, sec),
      waits = on.call && !on.call.t1,
      here = due.stays > 1 || (waits && sec > on.call.t0 + COME)
    if (!here && !on.t) {
      if (ask.back) {
        // You have changed your mind.
        away()
        Object.assign(on, { mode: 'lane', v: 0, t: 0, fresh: false })
        return
      }
      // One is called, unless the next one is nearly here.
      if (!waits && due.comes > COME + 3) calls.push((on.call = { station: s.i, t0: sec, t1: 0, who: 'me' }))
    }
    on.s = max(0, on.s - 2.5 * dt)
    if (here && on.s < 0.1) on.t = min(1, on.t + dt / 0.9)
    const [x, z] = s.put(M.CAR.w / 2 - 0.4, DOCK.along)
    steps(me, mix(from[0], x, on.t), mix(from[2], z, on.t), dt)
    steady(me, mix(from[0], x, on.t), from[1], mix(from[2], z, on.t), at.yaw, dt)
    me.v.set(0, 0, 0)
    if (on.t < 1) return
    on.mode = 'pull'
    on.inside = true
    on.t1 = sec
    on.away = trains.from(s.i)
    if (on.call && due.stays <= 1) on.call.t1 = sec
    else {
      on.section = trains.sections.findIndex((q) => {
        const t = trains.train(q, sec)
        return q.line === s.line && !t.moving && abs(t.d - s.d) < 1
      })
      const q = trains.sections[on.section]
      if (q) on.away = abs(q.a - s.d) < 1 ? 1 : -1
      if (on.call) on.call.over = true
    }
    sound(0.5)
  }
  // A leap takes you somewhere else while the picture is dark, for as long as the ground there needs.
  function leap(me, end) {
    const { cable, ends, lanes: queues } = on.lift
    on = {
      mode: 'leap',
      left: cable ? ends[1 - ends.indexOf(end)].lane : queues[0],
      end,
      lift: on.lift,
      lane: end.lane,
      from: on,
      dim: 0,
    }
    me.v.set(0, 0, 0)
  }
  function fade(me, dt, rig) {
    if (on.mode === 'pull') {
      const t = sec - on.t1,
        s = on.station,
        d = s.d + on.away * 0.75 * t * t,
        l = trains.lines[s.line],
        [x, z] = l.spot(d)
      me.p.set(x, railY(s.line, d) + M.CAR.floor, z)
      dark = smooth(2.6, 4.4, t)
      if (dark < 1) return
      const to = trains.stations[on.to]
      on = { mode: 'leap', left: s.lane, end: to, lane: to.lane, station: to, dim: 1, inside: true }
    }
    if (!on.arrived) {
      on.dim = dark = min(1, on.dim + dt * 3.2)
      if (dark < 1) return
      if (!on.asked) {
        const { end } = on,
          spot = end.off.to,
          mine = on
        on.asked = true
        me.p.set(spot[0], world.height(...spot), spot[1])
        // The ground is fetched for the place where you now are. If it does not come, you are back where you left.
        const go = async (x, z, limit) => ready(x, z, limit)
        go(...spot)
          .catch(() => {
            const m = mine.left.mouth ?? 3,
              [p, q] = [mine.left.pts[m - 1], mine.left.pts[m]],
              yaw = atan2(q[0] - p[0], q[1] - p[1])
            const back = (mine.back = { x: q[0] + 2 * sin(yaw), z: q[1] + 2 * cos(yaw), yaw })
            me.p.set(back.x, me.p.y, back.z)
            return go(back.x, back.z, 3) // most of it is still in memory
          })
          .catch(() => {})
          .then(() => (mine.there = true))
        on.since = 0
      }
      on.since += dt
      if (!on.there || on.since < 0.25) return
      on.arrived = true
      rig.on = false
      out = 'dark'
      const { end, station: s, back } = on
      if (back) return land(me, back)
      if (s && needed(trains.due(s.i, sec))) calls.push({ station: s.i, t0: sec - COME - 1, t1: sec + 5, who: '' })
      getOff(me, end, { side: end.lane ? 0 : (on.from?.seat ?? 0) / queue.TWO.seat, t: W.PAST })
      me.yaw = on.way.spot(on.way.foot ? W.walked(on.t, on.way.foot) : W.slid(on.t)).yaw
    }
  }

  /* ---------- what main.js asks for ---------- */
  // For departures.js, how far somebody is who has been out of a cabin for `t` seconds, and `before` those.
  const walksOut = (off, before = 0) => (t) => [W.walked(t + before, off.foot), W.inHand(t + before, off.foot)]
  const api = {
    lifts,
    trains,
    folk: [], // the people that main.js draws, because it has the bodies that move
    waiting: [], // and those of them who stand in a queue
    get on() {
      return on
    },
    get riding() {
      return on?.mode === 'ride' || on?.mode === 'pull' || (on?.mode === 'leap' && !on.arrived)
    },
    // The way to look, for somebody who is on their way to the seat or away from it.
    get yaw() {
      if (on.mode === 'off') return W.looks(on)
      if (on.mode === 'glide') return on.path.spot(on.d + 8).yaw
      return on.lane
        ? queue.spot(on.lane, clamp(on.s ?? 0.5, 0.5, queue.mouthAt(on.lane))).yaw + (on.mode === 'quit' ? PI : 0)
        : 0
    },
    // How far behind you the view may be in the house of a cable car. It comes in through the door with you, and does not stay over it.
    get room() {
      if (!on?.end?.lane || !on.lift || !/lane|quit/.test(on.mode)) return Infinity
      const far = on.s - LANE[2]
      return far > 4 ? Infinity : far > 0 ? 2.4 + far * 1.2 : max(2.4, -far - 0.4)
    },
    // Where the runs go from the top, while you ski off a lift and for a moment after that. The view should stay on it until then,
    // and not turn to one of them.
    get gaze() {
      return on?.mode === 'off'
        ? W.looks(on)
        : !on && view && sec < view.until && sec > view.until - CALM - 1
          ? view.gaze
          : undefined
    },
    // The way off that you are on, or have just come down.
    get way() {
      return on ? on.way : api.gaze === undefined ? null : view.way
    },
    // Whether there is a queue that you can leave.
    get leaves() {
      return !!on && (W.leaves(on) || W.returns(on))
    },
    // The queues that people ski down to, for arrivals.js.
    queues: lifts.filter((l) => l.loop).map((l) => ({ lanes: l.lanes, hours: l.hours, who: l.who, now: () => l.loop.count(ran(l)) })),
    // The places where strangers get off, for departures.js.
    tops: lifts.flatMap((l) =>
      l.loop
        ? {
            ...{ off: l.ends[1].off, v: 2, from: 0, afoot: l.kind === 'gondola' && walksOut(l.ends[1].off) },
            got: (secs) => crowd(l).flatMap((all, i) => queue
                .arrived(all, l.loop.count(ran(l)), l.lanes[i], l.loop.rides, secs, stoodFor(sec, l.hours))
                .filter((o) => o.pair !== l.given?.pair || o.side !== l.given.side),
              ),
          }
        : l.ends.map((e, i) => ({ off: e.off, v: W.WALKS, from: OUT, got: (secs) => outOf(l, i, secs), afoot: walksOut(e.off, OUT / W.WALKS) })),
    ),
    // Whether the names of the stations are there to choose from.
    get asks() {
      return !names.hidden
    },
    get quits() {
      return on?.mode === 'quit'
    },
    // Every way in, for whoever offers it: where it is, from how near, what it is called and whether anything goes from there now.
    doors: doors.map((d) => ({ x: d.door.x, z: d.door.z, r: within(d), what: NAMES[d.lift?.kind ?? 'rail'], open: () => !on && opens(d), d })),
    get skips() {
      return on?.mode === 'ride' && !on.done
    },
    // Lets go of whatever you were on.
    drop() {
      if (on) away()
      on = view = choice = null
      dark = 0
    },
    enter,
    arrive,
    step,
    // Draws everything as it is at `at` seconds, seen from `eye`.
    update(at, eye, dt) {
      sec = at
      cam = eye
      folks = 0
      for (const p of Object.values(near)) p.begin()
      for (const f of Object.values(far)) f && f.begin()
      hum.lift = 1e9
      const waiting = new Set()
      for (const l of lifts) {
        const { way } = l,
          mid = hypot(way.mid[0] - eye.x, way.mid[1] - eye.y, way.mid[2] - eye.z) - way.reach
        if (mid > SEEN) continue
        // How far away the nearest pylon or station is.
        let away = 1e9
        for (const p of way.posts) {
          const d = hypot(p.x - eye.x, p.z - eye.z)
          away = min(away, d)
          if (l.kind === 'cable' || p === way.posts[0] || p === way.posts.at(-1)) continue
          if (d < TALL) (p.o ??= fixed(put(tall(ceil(p.top - p.foot)), p.x, p.top - ceil(p.top - p.foot), p.z, p.yaw, 60))).visible = true
          else {
            if (p.o) p.o.visible = false
            if (d < SEEN) far.pylon.put(p.x, p.top, p.z, p.yaw, 0, p.top - p.foot + 1)
          }
        }
        const ends = min(...l.ends.map((e) => hypot(e.x - eye.x, e.z - eye.z)))
        const span = max(...way.spans.map((s) => s.long)) / 2
        if (away < 340 + span && !l.rope) {
          l.rope = coatOnly(fromRows(ropes(l, l.kind === 'cable' ? 3 : 2)))
          scene.add(l.rope)
        }
        if (l.rope) l.rope.visible = away < 380 + span
        if (l.kind === 'cable') drawCable(l, ends)
        else {
          drawLoop(l, away - span)
          if (hypot(l.low.x - eye.x, l.low.z - eye.z) < 420) drawQueue(l, dt, waiting)
        }
        if (!halted(l)) hum.lift = min(hum.lift, ends)
      }
      for (const g of worn) g(eye)
      for (const k of line.keys()) if (!waiting.has(k)) line.delete(k)
      putUp(eye)
      staff.step(eye, eye, dt)
      if (trains.lines.length) {
        lay(eye)
        drawTrains(dt)
      }
      for (const p of Object.values(near)) p.end()
      for (const f of Object.values(far)) f && f.end()
      api.waiting = [...line.values()]
      api.folk = [...api.waiting, ...folk.slice(0, folks)]
      taken.clear()
      if (on?.mode === 'ride' && on.lift.loop) taken.add(`${on.lift.id} ${on.i} ${laneOf(on.lift, on.side).i}`)
      if (out) {
        // The picture comes back.
        dark = out === 'dark' ? max(0, dark - dt * 1.6) : 0
        if (!dark) out = null
      }
      if (dark !== shown) veil.style.opacity = shown = dark
    },
    // Puts your body where you ride. In a lane you stand on the snow, and main.js draws that.
    pose(me, hero) {
      hero.visible = !on?.inside
      if (on?.mode === 'off' && on.sits && on.t < W.RISE) {
        // Up from the seat.
        const k = smooth(0, 1, on.t / W.RISE)
        hero.position.copy(me.p)
        hero.quaternion.setFromAxisAngle(UP, me.yaw)
        hero.pose({ sit: 1 - k, crouch: 0.4 * k })
        return true
      }
      if (on?.mode !== 'ride') return false
      sit(on, hero)
      if (afoot(on.lift)) {
        // They turn round once they are in, and look that way when they get off.
        if (on.lift.cable && sec - (on.in ??= sec) < 0.6) hero.quaternion.slerpQuaternions(way_.setFromAxisAngle(UP, me.yaw), hero.quaternion, smooth(0, 0.6, sec - on.in))
        face.set(0, 0, 1).applyQuaternion(hero.quaternion)
        on.facing = atan2(face.x, face.z)
      }
      me.p.copy(hero.position)
      return true
    },
    // Moves the camera while you ride. `rig` keeps where it is.
    view(rig, me, dt) {
      if (!api.riding) return false
      const { eye, at, look } = rig,
        kind = on.lift?.kind || 'rail',
        body = me.p
      let f = [0, -1],
        side = 1,
        about = 0.7,
        housed = 0,
        dock
      if (on.mode === 'leap' || on.mode === 'pull') {
        rig.on = false
        if (on.mode === 'leap') return true
        // The train pulls out past you, and you stay on the platform and watch it go.
        const s = on.station,
          [x, z] = s.put(M.PLATFORM.to + 7, DOCK.along - on.away * 7)
        eye.lerp(V(x, max(world.height(x, z), s.foot) + 3.4, z), ease(1.2, dt))
        at.lerp(body, ease(2.5, dt))
        return true
      }
      if (kind === 'cable') {
        const { p } = on.lift.cabins[on.i],
          up = on.trip.to === 1,
          s = up ? 1 : -1,
          [a, b] = [1 - on.trip.to, on.trip.to].map((e) => {
            const [x, z] = on.lift.ends[e].put(0, 0)
            return hypot(body.x - x, body.z - z)
          }),
          t = a / (a + b)
        f = [p.fx * s, p.fz * s]
        side = p.side * s
        // It waits out in front of the house while people climb in, and backs away as the cabin comes out. On the way up it stays in
        // front, where the valley is behind you, until shortly before the top. On the way down it soon goes round behind you.
        about += 1.75 * (up ? 1 - smooth(0.78, 0.93, t) : 1 - smooth(0.05, 0.25, t))
        housed = 1 - smooth(8, 40, a)
        dock = on.lift.ends[1 - on.trip.to].put(0, 0)
      } else {
        const c = on.lift.loop.carrier(on.i, ran(on.lift))
        f = [c.fx, c.fz]
      }
      const local = (u, v, y) => V(-f[1] * u + f[0] * v, y, f[0] * u + f[1] * v)
      // From the side of a chair, as at home, and from further back for a cabin, so that the cliffs are in the picture too.
      const [e, a, rate] = {
        chair: [local(6.4, -1.6, 2.3), local(-1, 2.6, 0.5), 0.9],
        drag: [local(3.4, -5, 2.4), local(-0.6, 5, 0.6), 0.9],
        gondola: [local(6.6, -7, 3), local(-1.5, 5, 0.4), 0.7],
        cable: [
          local(side * 17 * sin(about), -17 * cos(about), 5),
          local(-side * 3 * sin(about), 7 * cos(about), -1.4),
          0.7 - 0.25 * housed,
        ],
      }[kind]
      e.lerp(local(0, 13, 1.4), housed)
      a.lerp(local(0, -5, 0.4), housed)
      // At the beginning of the day there is nowhere for it to come from.
      if (!on.eye) Object.assign(on, on.begins ? { eye: e.clone(), at: a.clone() } : { eye: eye.clone().sub(body), at: at.clone().sub(body) })
      on.eye.lerp(e, ease(rate, dt))
      on.at.lerp(a, ease(rate, dt))
      rig.on = false
      const { yaw } = look,
        up = climbs(rig),
        turned = clamp(abs(yaw) + abs(up), 0, 1)
      eye.copy(on.eye)
      // On its way from behind you to the front it goes round over the platform, and not through the cabin.
      const near = 6 ** 2 - eye.x ** 2 - eye.z ** 2
      if (dock && near > 0) eye.add(V(dock[0] - body.x, 0, dock[1] - body.z).setLength(sqrt(near)))
      eye.applyAxisAngle(UP, yaw).add(body)
      eye.y += up * (kind === 'cable' ? 16 : 8)
      // The snow lifts it at once, and lets it down gently, or it would drop with a jolt behind the edge of a cliff.
      on.over = max(world.height(eye.x, eye.z) + 1.1 - eye.y, (on.over || 0) * (1 - ease(1.2, dt)))
      eye.y += on.over
      at.copy(on.at)
        .multiplyScalar(1 - turned)
        .add(body)
      if (kind === 'cable') at.y += 1.2 * turned
      lookUp(rig)
      return true
    },
    // What to say.
    hint(me) {
      if (on?.mode === 'ride')
        return on.lift.cable && !on.trip.to ? 'Press <b>E</b> to skip to the bottom' : 'Press <b>E</b> to skip to the top'
      const leave = 'Press <b>E</b> to leave the queue'
      if (on?.mode === 'glide') return 'Gliding to the lift. Press <b>E</b> to ski on'
      if (on?.mode === 'lane') return !names.hidden ? '' : shut(on.lift) ? `${shutWords(sec, on.lift.hours)}. ${leave}` : on.next || leave
      if (on?.mode === 'quit') return 'Press <b>E</b> to go back in'
      if (on && on.mode !== 'off') return ''
      const what = chosen()
      if (on || what) return what
      for (const { lift: l, door } of doors)
        if (l && hypot(me.p.x - door.x, me.p.z - door.z) < 45 && (shut(l) || !opens({ lift: l }))) return shutWords(sec, l.hours)
      return ''
    },
    // Keys that mean something here. The answer says whether this was one.
    press(code) {
      const leaves = () => (on.mode === 'quit' ? again() : on.mode === 'glide' ? free() : (W.quits(on), away()), true)
      if (code === 'Leave' && api.leaves) return leaves()
      if (!names.hidden) {
        const all = [...names.children],
          i = all.indexOf(document.activeElement),
          to = { ArrowUp: -1, KeyW: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[code]
        if (to) {
          all[(max(0, i) + (i < 0 ? 0 : to) + all.length) % all.length].focus()
          return code !== 'KeyW'
        }
        if (/Enter|Space|KeyE/.test(code)) {
          all[max(0, i)].click()
          return true
        }
      }
      if (code !== 'KeyE' || !on) return false
      // Whoever has only just been taken in, or has just skipped a ride, may have meant something else with it.
      if (on.mode === 'ride') on.done = true
      else if (api.leaves) return leaves()
      return true
    },
    // The chairs, cabins and trains within `far` metres of a place, for whoever takes a photo of them: { kind, p, moving, taken, tall }.
    shown([x, y, z], far = 220) {
      const all = [],
        put = (kind, id, a, b, c, more) => hypot(a - x, b - y, c - z) < far && all.push({ kind, id, p: [a, b, c], ...more })
      for (const l of lifts) {
        const moving = !halted(l)
        if (l.kind === 'cable') {
          for (const [i, { p }] of (l.cabins || []).entries()) put('cable', `${l.id} ${i}`, p.x, p.y - C.BIG.drop / 2, p.z, { moving: p.moving, taken: 0, tall: 4 })
          continue
        }
        const { mid, reach } = l.way
        if (hypot(mid[0] - x, mid[2] - z) - reach > far) continue
        for (let i = 0; i < l.loop.n; i++) {
          const c = l.loop.carrier(i, ran(l)),
            who = l.lanes.map(({ i }) => i).filter((s) => (c.up && l.seats?.[s].has(c.ticket)) || taken.has(`${l.id} ${i} ${s}`)).length
          put(l.kind === 'gondola' ? 'cabin' : l.kind, `${l.id} ${i}`, c.x, c.y - 2.4, c.z, { moving, taken: who, tall: 3 })
        }
      }
      trains.sections?.forEach((s, i) => {
        const line = trains.lines[s.line],
          { d } = trains.train(s, sec),
          spot = line.spot(d)
        if (!spot[3]) put('train', `train ${i}`, spot[0], railY(s.line, d) + 2, spot[1], { moving: true, taken: 0, tall: 3.4 })
      })
      return all
    },
    // How loud the machines are, from 0 to 1.
    get hum() {
      const lift = on?.mode === 'ride' ? (on.lift.cable ? 0.28 : 0.5) : 1 - hum.lift / 90,
        train = on?.mode === 'pull' ? 0.5 : 0.4 * (1 - hum.train / 70)
      return clamp(max(lift, train), 0, 1)
    },
    // What the others need to know: five numbers, which go where the lean of the body goes for somebody who skis.
    report() {
      if (on?.mode === 'ride') return [2, on.lift.id, on.i, on.lift.cable ? on.spot : on.side, 0]
      if (on?.call && !on.inside) return [3, on.station.i, on.call.t0, on.call.t1, 0]
      if (on?.call) return [3, on.station.i, on.call.t0, on.call.t1, 1]
      if (on?.inside) return [4, 0, 0, 0, 0]
      return [1, on?.lift ? on.lift.id : -1, on?.ticket || 0, on?.ticket ? on.lane.side : 0, on?.gear || 0]
    },
    // How much of what they ride a friend has in their hands. Whoever has called a train is on the platform.
    gearOf: ([what, , , , gear]) => (what === 1 ? gear : what === 3 ? 1 : 0),
    // A friend who rides is drawn in the seat that they have, by the clock, so that they never trail behind it. The answer is false
    // when they stand on the snow, and null when they cannot be seen.
    friend(id, [what, i, a, b, inside_], body) {
      if (what === 1) {
        if (lifts[i]?.loop && a) held[i].add(queue.pass(a, b))
        return false
      }
      if (what === 3) {
        const c =
          calls.find((c) => c.who === id && c.t0 === a) || (calls.push({ who: id, station: i, t0: a, t1: 0 }), calls.at(-1))
        c.t1 ||= b
        c.seen = sec
        return inside_ ? null : false
      }
      if (what !== 2 || !lifts[i]) return null
      const l = lifts[i]
      const lane = l.loop && laneOf(l, b)
      if (lane) taken.add(`${i} ${a} ${lane.i}`)
      else if (!l.cabins) return null
      sit({ lift: l, i: a, side: b, seat: lane?.seat, spot: b }, body)
      return true
    },
    gone: (id) => calls.forEach((c) => c.who === id && !c.t1 && (c.t1 = sec)),
  }
  // Puts a body on its chair, behind its bar or in its cabin.
  const frameOf = new THREE.Object3D()
  frameOf.rotation.order = 'YXZ'
  function sit({ lift: l, i, seat, side, spot, late }, body) {
    if (l.cable) {
      const [x, z] = SPOTS[spot] || SPOTS.at(-1),
        { o } = l.cabins[i ? 1 : 0]
      inside(body, o, x, -C.BIG.drop + 0.08, z, x > 0.5 ? PI * 0.62 : PI)
      return body.pose({ crouch: 0.05, carry: 1 })
    }
    const c = l.loop.carrier(i, ran(l)),
      tilt = swinging(l, c, i)
    if (l.kind === 'drag') {
      lean(body, pulled(l, c), c, seat)
      return body.pose({ crouch: 0.16, over: -0.3 })
    }
    frameOf.position.set(c.x, c.y, c.z)
    frameOf.rotation.set(tilt * 0.6, R.turnTo(c.fx, c.fz) + c.a, tilt)
    if (l.kind === 'chair') {
      const { sit, at } = seatAt(seat, c.up ? c.since : 1e9, floorAt(l, laneOf(l, side).i, c), late)
      inside(body, frameOf, ...at, PI)
      body.pose({ sit, crouch: 0.2 * (1 - sit) })
    } else {
      inside(body, frameOf, seat * 0.8, -C.SMALL.drop + 0.08, side > 0 ? -0.25 : 0.3, side > 0 ? PI : PI * 0.6)
      const k = stepping({ since: c.up ? c.since : 1e9, lane: laneOf(l, side), foot: l.low.foot }, body)
      body.pose({ carry: 1, pole: 1 - smooth(0.8, 1, k), stride: k * 1.6 })
    }
  }
  return api
}
