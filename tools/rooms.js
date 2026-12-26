// The room that the lifts and the railway need: their buildings and pylons, the ways in and out, the ropes and the track. Each one is a
// turned box with a place, a width, a depth and a turn. One that hangs over the ground also has `under`, the height of its lowest part.
import { AREAS } from '../public/areas.js'
import { apart } from '../public/houses.js'
import { coarse } from '../public/maps.js'
import { plan } from '../public/rides.js'
import { level } from '../public/ropeway.js'
import { course } from '../public/ways.js'

// `about` is area.json with `ways`, which is ways.json, and `maps` are the two maps in far.bin. The answer also has `level`, which gives
// the height of the snow at a place once the ground of the stations is made level, `pads`, which are those pieces of ground, and the
// lifts, the trains and the boxes that they were made from.
export function rooms(about, maps) {
  const { west, north, stops } = AREAS.find((a) => a.data),
    far = coarse([maps.near, maps.rim]),
    edge = [west + about.first * 512 + 40, west + about.columns * 512 - 40, north + 40, north + about.rows * 512 - 40],
    { lifts, trains, boxes, pads } = plan({ ...about, stops, edge }, far),
    list = boxes.map(({ x, z, w, d, a }) => ({ x, z, w, d, a }))
  const strip = ([ax, az], [bx, bz], wide, more) =>
    list.push({
      ...{ x: (ax + bx) / 2, z: (az + bz) / 2, w: wide * 2, d: Math.hypot(bx - ax, bz - az), a: Math.atan2(bx - ax, bz - az) },
      ...more,
    })
  const path = (pts, wide) => pts.forEach((p, i) => i && strip(pts[i - 1], p, wide))
  for (const { way, lanes, ends, kind } of lifts) {
    for (const e of ends) {
      strip(e.put(0, -16), e.put(0, 26), 9)
      if (e.lane) path(e.lane.pts, 5)
      // You ski away from there.
      if (e.off) path(course(e.off), 4)
    }
    for (const l of lanes || []) path(l.pts, 4)
    const n = Math.ceil(way.whole / 10)
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (way.whole * k) / n)
      strip(way.plan(a), way.plan(b), way.k.side + 2, {
        under: Math.min(way.height(a), way.height(b)) - way.k.hang - (kind === 'cable' ? 2 : 1),
      })
    }
  }
  // Where the track is in a tunnel, people may live on top of it.
  for (const l of trains.lines)
    for (let d = 0; d < l.whole; d += 6) {
      const [p, q] = [l.spot(d), l.spot(Math.min(l.whole, d + 6))]
      if (!p[3] && q !== p) strip(p, q, 3)
    }
  for (const s of trains.stations) {
    strip(s.put(8, -18), s.put(8, 18), 13)
    path(s.lane.pts, 4)
    if (s.off) path(course(s.off), 4)
  }
  // Where people ski off at the top of a lift, for the signposts.
  const tops = lifts.flatMap(({ kind, ends: [, { off }] }) => (off ? { kind, x: off.to[0], z: off.to[1], gaze: off.gaze } : []))
  return { list, tops, pads, level: (x, z, y) => level(pads, x, z, y), lifts, trains, boxes }
}
// Whether a house comes within `gap` metres of a room.
export function meets(house, room, gap = 1) {
  if (Math.hypot(house.x - room.x, house.z - room.z) > (Math.hypot(house.w, house.d) + Math.hypot(room.w, room.d)) / 2 + gap)
    return false
  const c = Math.cos(room.a),
    s = Math.sin(room.a),
    [m, n] = [Math.ceil(room.w), Math.ceil(room.d)]
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const u = (i / m - 0.5) * room.w,
        v = (j / n - 0.5) * room.d
      if (apart(house, room.x + u * c + v * s, room.z - u * s + v * c) < gap) return true
    }
  return false
}
