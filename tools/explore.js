// Looks for a way to everything on a mountain, as somebody has to who is not carried there by the map: down the runs, up the lifts, and
// by train to the stations that explorer mode names. test/explore.test.js holds what cannot be got to against public/hidden.js.
import { stops } from '../public/explore.js'

const WALK = 220, // metres that somebody goes beside the runs to get to a lift, a station or another run
  FIND = 420, // and to a spot that is worth finding, where they look for a way round
  UP = 16, // metres that they climb on that way at the most, and how steeply
  CLIMB = 0.25,
  STEEP = 1.05 // the steepest that they go down there
const { ceil, hypot } = Math

// Whether somebody gets from `a` to `b` on their own, going straight there.
function goes(height, a, b, most) {
  const d = hypot(a.x - b.x, a.z - b.z)
  if (d > most) return false
  const n = ceil(d / 10) || 1
  let y = height(a.x, a.z),
    low = y
  for (let i = 1; i <= n; i++) {
    const h = height(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n),
      rise = (h - y) / (d / n || 1)
    if (rise < -STEEP || h > low + UP || (rise > CLIMB && h > low + 2)) return false
    low = Math.min(low, h)
    y = h
  }
  return true
}
// Whether somebody pushes themselves along a road, given as its points: one that hardly climbs, or by no more than 2 m in a hundred.
const easy = (height, way) => {
  let up = 0,
    long = 0
  way.slice(1).forEach((p, i) => {
    up += Math.max(0, height(...p) - height(...way[i]))
    long += hypot(p[0] - way[i][0], p[1] - way[i][1])
  })
  return up < Math.max(UP, 0.02 * long)
}
// The spots among `dots` from which somebody gets to `to`, by whatever way there is over the snow. It is looked for backwards, from square
// to square on the fine ground.
export function approaches(height, to, dots, step = 10) {
  const been = new Set(['0 0']),
    next = [[0, 0]]
  while (next.length) {
    const [i, j] = next.shift(),
      h = height(to.x + i * step, to.z + j * step)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [u, v] = [i + a, j + b],
        rise = (h - height(to.x + u * step, to.z + v * step)) / step / hypot(a, b)
      if (been.has(`${u} ${v}`) || hypot(u, v) * step > FIND || rise > CLIMB || rise < -STEEP) continue
      been.add(`${u} ${v}`)
      next.push([u, v])
    }
  }
  return dots.filter((d) => been.has(`${Math.round((d.x - to.x) / step)} ${Math.round((d.z - to.z) / step)}`))
}
// `facts` is a survey from explore.js, and the day begins at `start`. The answer has the runs, lifts, places and spots that were come to,
// and `how`, which tells the way in words. `from(spot)` lists the dots of the runs from which there is a way to a spot. `routes` are those of
// roads.bin, for a mountain where somebody has to follow the signs through a village to get to the next lift. `walks` are longer ways that are
// known to go, such as the streets of a village, each as a list of [x, z] in the direction that somebody takes it.
export function search(facts, trains, height, start, from, routes = [], walks = []) {
  const best = facts.pieces.map(() => Infinity), // how far up each run they have been
    got = { pieces: new Set(), lifts: new Set(), places: new Set(), spots: new Set() },
    how = [],
    next = [{ ...start, by: 'the start' }],
    known = (s) => facts.places.some((p) => got.places.has(p.id) && p.of.some((id) => id === railId(s))),
    tens = (v) => Math.round(v / 10) * 10,
    railId = (s) => `rail:${tens(s.x)}:${tens(s.z)}`,
    seen = new Set()
  const stand = (at, by) => {
    // Every spot is only looked at once.
    const key = `${Math.round(at.x / 8)} ${Math.round(at.z / 8)}`
    if (seen.has(key)) return
    seen.add(key)
    next.push({ x: at.x, z: at.z, by })
  }
  while (next.length) {
    const at = next.shift(),
      near = (b, most = WALK) => goes(height, at, b, most)
    for (const p of facts.places)
      if (!got.places.has(p.id) && near(p)) {
        got.places.add(p.id)
        how.push(`${p.name}, from ${at.by}`)
        stand(p, p.name)
      }
    trains.stations.forEach((s, i) => {
      const p = facts.places.find((p) => p.of.includes(railId(s)))
      if (!p || !got.places.has(p.id)) return
      for (const { i: k } of stops(trains, i, known)) {
        const t = trains.stations[k],
          q = facts.places.find((p) => p.of.includes(railId(t)))
        if (got.places.has(q.id)) continue
        got.places.add(q.id)
        how.push(`${q.name}, by train from ${s.name}`)
        stand(q, q.name)
        stand(at, at.by)
      }
    })
    for (const { to, points } of routes)
      for (const way of [points, points.toReversed()]) {
        const [a, b] = [way[0], way.at(-1)].map(([x, z]) => ({ x, z }))
        if (easy(height, way) && near(a, 30)) stand(b, `the way to ${to}`)
      }
    for (const l of facts.lifts)
      if (!got.lifts.has(l.key))
        l.feet.forEach((f, i) => {
          if (got.lifts.has(l.key) || !near(f)) return
          got.lifts.add(l.key)
          // It lets them out at a place of its own, whichever end that is.
          const { x, z } = l.line[1 - i],
            out = facts.places.find((p) => p.of.includes(`lift:${tens(x)}:${tens(z)}`)) || l.place
          how.push(`${l.name} lift, from ${at.by}`)
          got.places.add(out.id)
          stand(out, `the top of ${l.name}`)
        })
    for (const piece of facts.pieces) {
      const { i, dots, name } = piece
      if (best[i] === 0) continue
      const k = dots.findIndex((d) => near(d))
      if (k < 0 || k >= best[i]) continue
      const end = Math.min(best[i], dots.length)
      best[i] = k
      got.pieces.add(piece.key)
      for (let j = k; j < end; j += 4) stand(dots[j], name || 'a run')
      stand(dots.at(-1), name || 'a run')
    }
    for (const w of walks) {
      const [[x, z], end] = [w[0], w.at(-1)]
      if (near({ x, z })) stand({ x: end[0], z: end[1] }, `a walk from ${at.by}`)
    }
  }
  for (const s of facts.spots) {
    const d = from(s).find((d) => best[d.piece.i] <= d.piece.dots.indexOf(d))
    if (!d) continue
    got.spots.add(s.id)
    how.push(`${s.name}, from ${d.piece.name || 'a run'}`)
  }
  return { ...got, best, how }
}
// What of a whole mountain nobody comes to, as the names that `without` in hidden.js has. `bring` and `height` are the fine ground, and `far`
// is the coarse one, which is enough beside the runs. `routes` are those of roads.bin, which are followed as the signs point even where they climb.
export async function cutOff(facts, { trains, far, height, bring, start, routes = [] }) {
  const ways = new Map(),
    dots = facts.pieces.flatMap((p) => p.dots),
    close = (o) => dots.filter((d) => hypot(d.x - o.x, d.z - o.z) < FIND + 10),
    best = facts.pieces.map(() => Infinity),
    got = { lifts: new Set(), places: new Set(), spots: new Set() },
    nth = new Map(facts.pieces.flatMap((p) => p.dots.map((d, k) => [d, k]))),
    came = (d) => best[d.piece.i] <= nth.get(d),
    late = (p) => !(best[p.i] < 0.15 * p.dots.length || p.dots[best[p.i]]?.s < 60),
    round = async (o) => {
      for (const u of [-420, -140, 140, 420]) for (const v of [-420, -140, 140, 420]) await bring(o.x + u, o.z + v)
    }
  for (const s of facts.spots) {
    await round(s)
    ways.set(s.id, approaches(height, s, close(s)))
  }
  const from = (at) => {
    const more = search(facts, trains, far, at, (s) => ways.get(s.id), routes, routes.map((r) => r.points))
    more.best.forEach((k, i) => (best[i] = Math.min(best[i], k)))
    for (const k of Object.keys(got)) for (const o of more[k]) got[k].add(o)
  }
  from(start)
  // Nobody comes to the top of some chutes, or of the bowls beyond the last lift, without a look for the way over the snow, as to a spot. The
  // top of one of them may be the way to the next, and the place where the day begins may be cut off from all of them on the coarse ground.
  for (let on = true; on; ) {
    on = false
    for (const p of facts.pieces.filter(late)) {
      const [top] = p.dots
      await round(top)
      const known = close(top).filter((d) => d.piece !== p && came(d))
      if (hypot(start.x - top.x, start.z - top.z) < FIND) known.push(start)
      if (!approaches(height, top, known).length) continue
      from(top)
      best[p.i] = 0
      on = true
    }
  }
  return [
    ...new Set([
      ...facts.lifts.filter((l) => !got.lifts.has(l.key)).map((l) => l.key),
      ...facts.places.filter((p) => !got.places.has(p.id)).map((p) => p.id),
      ...facts.pieces.filter(late).map((p) => p.key),
      ...facts.spots.filter((s) => !ways.get(s.id).some(came)).map((s) => s.id),
    ]),
  ].sort()
}
