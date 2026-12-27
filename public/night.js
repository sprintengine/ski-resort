// Where people ski after dark: which runs have floodlights, which lifts go on for them, and where the masts stand. Nothing here draws, and
// floodlights.js puts the masts up. Another lit run is one more line in LIT.
import { area } from './areas.js'
import { BY_DAY, liftOpen, TILL_LATE, untilLast } from './clock.js'
import { MOUTH } from './queue.js'
import { cleared, strip } from './ropeway.js'
import { hypot } from './sums.js'
import { LIFT } from './world.js'
const { atan2, ceil, exp, floor, max, min } = Math

// `lifts` are the names of the lifts, and `name` is what they are called when somebody is told where to go. A run is its name and the place
// where it begins, because a real run is often in several pieces with one name. With a second place it is only lit as far as that.
export const LIT = {
  home: { lifts: ['home'], runs: [['blue', 20, -815]] },
  // There is floodlit skiing on this slope in the real place too.
  wengen: { name: 'Bodmi above Grindelwald', lifts: ['Bodmi 1', 'Bodmi 2'], runs: [['Bodmi', 5548, -6330]] },
  // The real place has a floodlit toboggan run from the top of this lift to its foot. These easy runs go the same way.
  stanton: {
    name: 'The Nassereinbahn in St. Anton',
    lifts: ['Nassereinbahn'],
    runs: [
      ['Stallmähder-Fang', 3322, 167],
      ['Stallmähder-Fang', 4098, 386],
      ['Stallmähder - Fang', 4536, 596, 4670, 474],
      ['Nassereinlift', 4670, 474],
    ],
  },
  // The gentle slope above the Upper Village, which has a chair of its own.
  whistler: { name: 'The Magic Chair in the Upper Village', lifts: ['Magic Chair'], runs: [['Yellow Brick Road', -719, -3537]] },
  // The real place has a floodlit toboggan run between the same two villages. This easy run goes the same way.
  valleys: {
    name: 'The Tovets chair in Courchevel',
    lifts: ['Tovets'],
    runs: [
      ['Tovets', 3817.7, -8669.7],
      ['Tovets', 4367.1, -9137.4],
    ],
  },
  mayrhofen: { name: 'Hinteranger in Lanersbach', lifts: ['Hinterangerlift'], runs: [['Hinteranger', -5360, 2420]] },
  // There is floodlit skiing on this slope in the real place too. Neither the run nor its pieces have a name on the map.
  davos: { name: 'Selfranga above Klosters', lifts: ['Skilift Selfranga'], runs: [['', 3681, -3574]] },
}
const NEAR = 8 // metres
const entry = (run) => {
  const [x, z] = (run.pts || run.points)[0]
  return Object.values(LIT)
    .flatMap((l) => l.runs)
    .find(([name, a, b]) => name === run.name && hypot(x - a, z - b) < NEAR)
}
// Whether a run has floodlights. It may be one of the world or one of area.json.
export const lit = (run) => !!entry(run)
// The part of each run that is lit, as points of [x, z, half its width].
export const litParts = (runs) =>
  runs.filter(lit).map((run) => {
    const pts = (run.pts || run.points).map((p, i) => [p[0], p[1], run.wide?.[i] ?? p[2] ?? run.w]),
      [, , , x, z] = entry(run)
    if (x === undefined) return pts
    const far = pts.map((p) => hypot(p[0] - x, p[1] - z))
    return pts.slice(0, far.indexOf(min(...far)) + 1)
  })

/* ---------- the lifts ---------- */
const late = new Set(Object.values(LIT).flatMap((l) => l.lifts))
export const hoursOf = (lift) => (late.has(lift) ? TILL_LATE : BY_DAY)
const here = () => LIT[area().id]
// What to say at a lift that is shut, and where the skiing goes on.
export const shutWords = (sec, hours) =>
  `The lift is shut until 8:00${here()?.name && hours !== TILL_LATE && liftOpen(sec, TILL_LATE) ? `. ${here().name} is open until 21:00` : ''}`
// Where the skiing goes on after dark.
export const eveningWords = () => `${here()?.name || 'The lift'} is open until 21:00`
// What there is to know about the lifts for somebody who comes back from a break. By day that is nothing.
export const backWords = (sec) => (liftOpen(sec) ? '' : `${liftOpen(sec, TILL_LATE) ? eveningWords() : 'The lifts are shut until 8:00'}. The map can still take you up`)
// What everybody hears shortly before the last lift goes and just after it. Where a mountain has other lifts than the lit ones that
// happens twice, and the first time there is still somewhere to go.
export function lastCall(sec) {
  const call = (left, soon, gone) => (left < 66 && left > 58 ? soon : left < 0 && left > -7 ? gone : ''),
    name = here()?.name
  return (
    (name && call(untilLast(sec), `Most lifts shut in one minute. ${name} is open until 21:00`, `The other lifts are shut. ${name} is open until 21:00`)) ||
    call(untilLast(sec, here() ? TILL_LATE : BY_DAY), 'The last lift goes in one minute', 'The last lift has gone. Make this run count.')
  )
}

/* ---------- the light ---------- */
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// How bright the floodlights are, from 0 to 1. They come on as it gets dark, and at 21:20 they are out, when the snow is groomed.
export const power = (hour) => smooth(16.6, 17.9, hour) * (1 - smooth(21.05, 21.3, hour))

const ROOM = 3, // metres round a mast where no tree may stand
  APART = 40, // metres along the run between a mast and the next one, which stands on the other side
  BESIDE = 2.4 // metres from the edge of the run
// Where the masts stand: { x, z, yaw, lamp }, looking at the run, with the middle of the light that each one throws on it. `lines` come from
// litParts, no mast stands on any of the `runs`, and `free(x, z)` says whether there is room.
export function masts(lines, runs, free) {
  const box = lines.flat().reduce(([a, b, c, d], [x, z]) => [min(a, x), max(b, x), min(c, z), max(d, z)], [1e9, -1e9, 1e9, -1e9]),
    all = runs.flatMap((r) => (r.pts || r.points).map((p, i) => [p[0], p[1], r.wide?.[i] ?? p[2] ?? r.w])),
    snow = all.filter(([x, z]) => x > box[0] - 60 && x < box[1] + 60 && z > box[2] - 60 && z < box[3] + 60),
    out = []
  let side = 1
  for (const line of lines) {
    let far = APART * 0.6
    const at = (i, side) => {
      const [x, z, w] = line[i],
        [a, b] = [line[max(0, i - 3)], line[min(line.length - 1, i + 3)]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        [u, v] = [(-(b[1] - a[1]) / l) * side, ((b[0] - a[0]) / l) * side]
      for (const off of [w + BESIDE, w + BESIDE + 2]) {
        const m = { x: x + u * off, z: z + v * off }
        if (snow.some((p) => hypot(p[0] - m.x, p[1] - m.z) < p[2] + BESIDE - 0.6)) continue
        if (out.some((o) => hypot(o.x - m.x, o.z - m.z) < APART / 2) || !free(m.x, m.z)) continue
        const into = min(off, 9)
        return { ...m, yaw: atan2(-u, -v), lamp: [m.x - u * into, m.z - v * into] }
      }
    }
    for (let i = 1; i < line.length; i++) {
      far += hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
      if (far < APART) continue
      const mast = at(i, side) || at(i, -side)
      if (!mast) continue // a little further on there may be room
      out.push(mast)
      side = -side
      far = 0
    }
  }
  return out
}

// Whether there is room on the first mountain: clear of trees and buildings, of the chairs and of both ends of the lift.
export const roomAtHome = (world) => (x, z) =>
  world.clear(x, z, 2) && Math.abs(x - LIFT.x) > 10 && [MOUTH, { x: LIFT.x, z: LIFT.z1 }].every((p) => hypot(p.x - x, p.z - z) > 40)
// Says for a real place whether there is room at a spot, from what is known before any of its ground has come: the roads, the houses, the
// pubs and the lifts, whose ropes, queues and ways off are the strips of `stands`.
export function room({ roads, village, pubs = [] }, stands, lines) {
  const pts = lines.flat(),
    [x0, x1, z0, z1] = [0, 1].flatMap((k) => [min(...pts.map((p) => p[k])) - 80, max(...pts.map((p) => p[k])) + 80]),
    near = ({ x, z }) => x > x0 && x < x1 && z > z0 && z < z1,
    streets = roads.flatMap((p) => Array.from({ length: floor(p.length / 4) }, (_, i) => ({ x: p[i * 4], z: p[i * 4 + 2], r: p[i * 4 + 3] + 1.2 }))),
    around = [
      ...[...village.houses, ...stands.boxes].map((b) => ({ x: b.x, z: b.z, r: hypot(b.w, b.d) / 2 + 2 })),
      ...pubs.map((p) => ({ x: p.x, z: p.z, r: 12 })),
      ...village.signs.map((p) => ({ x: p.x, z: p.z, r: 5 })),
      ...village.poles.map((p) => ({ x: p.x, z: p.z, r: 1.5 })),
      ...streets,
    ].filter(near)
  return (x, z) => !around.some((o) => hypot(o.x - x, o.z - z) < o.r) && !cleared(stands.clear, x, z)
}

// The spots where no tree may stand, as rides.js has them, or a mast would be in the branches of one.
export const felled = (masts) => masts.map(({ x, z }) => strip([x, z], [x, z], ROOM))

// How bright the snow is, as a small picture from above for the painter: the runs, with a pool of light in front of each mast.
const DOT = 3, // metres
  FADES = 10, // metres beyond the edge of the run
  POOL = 13
export function glow(lines, masts) {
  const pts = lines.flat(),
    edge = 40,
    x0 = min(...pts.map((p) => p[0])) - edge,
    z0 = min(...pts.map((p) => p[1])) - edge,
    w = ceil((max(...pts.map((p) => p[0])) + edge - x0) / DOT),
    h = ceil((max(...pts.map((p) => p[1])) + edge - z0) / DOT),
    base = new Float32Array(w * h),
    pool = new Float32Array(w * h)
  const about = (x, z, r, each) => {
    for (let j = max(1, ceil((z - r - z0) / DOT)); j <= min(h - 2, (z + r - z0) / DOT); j++)
      for (let i = max(1, ceil((x - r - x0) / DOT)); i <= min(w - 2, (x + r - x0) / DOT); i++)
        each(j * w + i, hypot(x0 + i * DOT - x, z0 + j * DOT - z))
  }
  for (const [x, z, half] of pts) about(x, z, half + FADES, (i, d) => (base[i] = max(base[i], 1 - smooth(half - 1, half + FADES, d))))
  for (const { lamp } of masts) about(...lamp, POOL * 2.2, (i, d) => (pool[i] = max(pool[i], exp(-((d / POOL) ** 2)))))
  return { w, h, x: x0, z: z0, wide: w * DOT, deep: h * DOT, data: Uint8Array.from(base, (v, i) => 255 * min(1, v * 0.66 + pool[i] * (0.12 + 0.3 * v))) }
}
