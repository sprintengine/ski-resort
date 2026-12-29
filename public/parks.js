// The snow parks: jumps, rails and halfpipes, each where the real one is. It draws nothing. `tools/parks.js` lays them on the ground of an
// area and writes <area>/parks.json, `shape` builds them into the snow as chunks.js makes the ground, `open` answers what
// ski.js asks about them, and parkland.js draws what stands on the snow.
//
// A park has a `name`, a `sign` as [x, z, yaw], a `floor`, which is the strip that is combed and has no trees, as [x, z, x, z, half its width], and
// `lines`. A line is straight: it begins at `x`, `z`, goes `long` metres towards `yaw`, is level for `half` metres to each side, and `y` is how high the snow is
// there every STEP metres, before anything is built on it. `put` lists what is built on it. Each thing has a `kind`, `s`, which is how far down the line it is, and
// `lat`, which is how far to the left of it. A line with a `pipe` is a halfpipe from end to end instead.
const { abs, atan2, cos, floor, hypot, max, min, sin, sqrt, tan } = Math
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (v, a, b) => max(a, min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
export const STEP = 2
// The jumps, from small to extra large: how high the lip stands over the slope, how long the ramp up to it and the table behind it are, and half its width.
// `s` of a jump is where its lip is.
export const JUMPS = {
  S: { high: 0.9, ramp: 7, table: 4, half: 2.6 },
  M: { high: 1.6, ramp: 10, table: 8, half: 3.2 },
  L: { high: 2.4, ramp: 13, table: 12, half: 4 },
  XL: { high: 3.2, ramp: 16, table: 17, half: 4.8 },
}
const deckOf = (j) => max(j.high * 0.5, j.high - 0.45),
  landing = (j) => max(11, j.high * 9) // metres from the end of the table to where the slope is as it was
// What there is to slide on. `s` is where it begins. `top` is how high it stands over the slope, as [part of the way along, metres], `w` how wide it is.
// prettier-ignore
export const JIBS = {
  box: { w: 0.6, long: 7, top: [[0, 0.5], [1, 0.5]] },
  floor: { w: 1.8, long: 6, top: [[0, 0.4], [1, 0.4]] },
  kink: { w: 0.6, long: 9, top: [[0, 0.5], [0.4, 0.95], [1, 0.5]] },
  rail: { w: 0.12, long: 8, top: [[0, 0.55], [1, 0.55]] },
  down: { w: 0.12, long: 10, top: [[0, 0.6], [0.4, 1], [1, 0.55]] },
  rainbow: { w: 0.4, long: 8, top: [[0, 0.45], [0.2, 0.95], [0.4, 1.2], [0.6, 1.2], [0.8, 0.95], [1, 0.45]] },
}
const RAMP = { high: 0.45, long: 4.5, half: 1.4, gap: 0.5 } // the bit of snow that leads up to each of them
const ROLLER = { high: 0.75, long: 12, half: 5 }
// A halfpipe: half of its flat floor, how round and how high its walls are, how wide the top of a wall is and how much of it is dug into the ground.
const FLAT = 3.5,
  LEAN = 1.22, // radians. The walls end a little before they are upright
  TOP = 3,
  ENDS = 12 // metres in which it begins and ends
export const pipeOf = ({ high }) => {
  const r = high / (1 - cos(LEAN))
  return { r, edge: FLAT + r * sin(LEAN), dug: high * 0.35 }
}
const wall = ({ high }, { r, edge }, off) => (off < FLAT ? 0 : off < edge ? r - sqrt(max(0, r * r - (off - FLAT) ** 2)) : high)
const opens = (l, s) => smooth(0, ENDS, s) * (1 - smooth(l.long - ENDS, l.long, s))

// How long a thing is, from where it begins to rise to where the slope goes on, as [metres before `s`, metres after it].
export const extent = ({ kind, long }) => {
  const j = JUMPS[kind]
  if (j) return [j.ramp, j.table + landing(j)]
  if (kind === 'roller') return [0, ROLLER.long]
  return [RAMP.long + RAMP.gap, long ?? JIBS[kind].long]
}
// How high something stands over the slope at `s` metres past it and `off` metres to its side.
function rises({ kind }, s, off) {
  const j = JUMPS[kind]
  if (j) {
    const deck = deckOf(j),
      h = s <= 0 ? (s < -j.ramp ? 0 : j.high * ((s + j.ramp) / j.ramp) ** 2) : s < j.table ? mix(j.high, deck, min(1, s / 1.2)) : deck * (1 - smooth(j.table, j.table + landing(j), s))
    // The table and the landing are wider than the ramp, for those who do not come off it straight.
    const half = j.half + (s > 0 ? 1.2 : 0)
    return h * (1 - smooth(half, half + 1 + j.high * 1.3, off))
  }
  if (kind === 'roller') return s > 0 && s < ROLLER.long ? ((ROLLER.high * (1 - cos((s / ROLLER.long) * 2 * Math.PI))) / 2) * (1 - smooth(ROLLER.half, ROLLER.half + 3, off)) : 0
  const u = s + RAMP.gap
  return u > -RAMP.long && u <= 1 ? RAMP.high * (u < 0 ? (u + RAMP.long) / RAMP.long : 1 - u) * (1 - smooth(RAMP.half, RAMP.half + 1.4, off)) : 0
}
const slope = (l, s) => {
  const u = clamp(s / STEP, 0, l.y.length - 1.001),
    i = floor(u)
  return mix(l.y[i], l.y[i + 1], u - i)
}
const SIDE = 7 // metres in which a line gives way to the slope beside it
const reach = (l) => (l.pipe ? pipeOf(l.pipe).edge + TOP + SIDE : l.half + SIDE)
// Where a place is on a line: how far down it, and how far to its left.
const on = (l, x, z) => {
  const [u, v, a, b] = [x - l.x, z - l.z, sin(l.yaw), cos(l.yaw)]
  return [u * a + v * b, u * b - v * a]
}
// How high the snow is on a line. `was` is how high it would be without the park.
export function raised(l, x, z, was) {
  const [s, lat] = on(l, x, z),
    off = abs(lat),
    ends = smooth(-6, 4, s) * (1 - smooth(l.long - 4, l.long + 6, s))
  if (!ends || off >= reach(l)) return was
  if (l.pipe) {
    const p = pipeOf(l.pipe),
      open = opens(l, s),
      h = slope(l, s) + open * (wall(l.pipe, p, off) - p.dug)
    return mix(was, h, ends * (1 - smooth(p.edge + TOP, reach(l), off)))
  }
  let h = mix(was, slope(l, s), ends * (1 - smooth(l.half, reach(l), off)))
  for (const o of l.put) h += rises(o, s - o.s, abs(lat - o.lat))
  return h
}
// Builds the parks into a square of `W` by `W` heights, whose first one is at x0, z0.
export function shape(parks, H, W, cell, x0, z0) {
  const long = (W - 1) * cell
  for (const { lines } of parks)
    for (const l of lines) {
      const R = reach(l) + 7,
        [x, z] = [l.x + sin(l.yaw) * l.long, l.z + cos(l.yaw) * l.long],
        from = (a, b, o) => max(0, Math.ceil((min(a, b) - R - o) / cell)),
        to = (a, b, o) => min(W - 1, floor((max(a, b) + R - o) / cell))
      for (let j = from(l.z, z, z0); j <= to(l.z, z, z0); j++)
        for (let i = from(l.x, x, x0); i <= to(l.x, x, x0); i++) H[j * W + i] = raised(l, x0 + i * cell, z0 + j * cell, H[j * W + i])
    }
  return long
}
// How firm the snow is at a place, from 0 to 1, and how far to the side of the middle it is.
export function floored({ floor: [ax, az, bx, bz, half] }, x, z) {
  const [dx, dz] = [bx - ax, bz - az],
    l = hypot(dx, dz) || 1,
    s = ((x - ax) * dx + (z - az) * dz) / l,
    lat = ((x - ax) * dz - (z - az) * dx) / l,
    off = max(-s, s - l, abs(lat) - half)
  return off >= 3 ? null : { firm: 1 - smooth(0, 3, off), across: lat }
}
export const near = ({ floor: [ax, az, bx, bz, half] }, x, z, r) =>
  x > min(ax, bx) - half - r && x < max(ax, bx) + half + r && z > min(az, bz) - half - r && z < max(az, bz) + half + r

// What a skier can do with them. `rails` lists every rail and box as points [x, y, z] along its top.
const CATCH = 0.95, // metres to the side of a rail from which the skis still find it
  STRAIGHT = 0.7, // radians between the way they go and the rail
  LIP = 1 // metres before the lip at which they take off, because the snow is not drawn any finer than that
export function open(parks) {
  const lines = parks.flatMap((p) => p.lines),
    rails = lines.flatMap((l) =>
      l.put
        .filter((o) => JIBS[o.kind])
        .map((o) => {
          const { w, long: usual, top } = JIBS[o.kind],
            long = o.long ?? usual,
            [a, b] = [sin(l.yaw), cos(l.yaw)],
            pts = top.map(([t, h]) => {
              const s = o.s + t * long
              return [l.x + a * s + b * o.lat, slope(l, s) + h, l.z + b * s - a * o.lat]
            })
          return { kind: o.kind, w, long, yaw: l.yaw, x: pts[0][0], z: pts[0][2], a, b, pts, at: top.map(([t]) => t * long) }
        }),
    )
  // How high the top of a rail is so many metres along it, and how steep.
  const along = (r, s) => {
    let i = 1
    while (i < r.at.length - 1 && r.at[i] < s) i++
    const [s0, s1] = [r.at[i - 1], r.at[i]],
      [y0, y1] = [r.pts[i - 1][1], r.pts[i][1]]
    return { y: mix(y0, y1, (s - s0) / (s1 - s0)), rise: (y1 - y0) / (s1 - s0) }
  }
  // Whether somebody at `p` is on their way out over the wall of a halfpipe, and no further than `room` from the lip of it or beyond it.
  const overWall = (l, p, v, room) => {
    const { edge } = pipeOf(l.pipe),
      [s, lat] = on(l, p.x, p.z),
      side = lat < 0 ? -1 : 1,
      out = [cos(l.yaw) * side, -sin(l.yaw) * side]
    if (s < 0 || s > l.long || opens(l, s) < 0.7 || abs(lat) < edge - room || abs(lat) > edge + 1 || v.x * out[0] + v.z * out[1] < 0.7) return null
    const down = v.x * sin(l.yaw) + v.z * cos(l.yaw) < 0 ? Math.PI : 0
    return { pipe: out, in: (edge - 1.5 - abs(lat)) / 1.8, yaw: l.yaw + down - (down ? -1 : 1) * side * 0.35 }
  }
  const close = (p, r = 0) => lines.filter((l) => abs(p.x - l.x) < l.long + 30 + r && abs(p.z - l.z) < l.long + 30 + r)
  return {
    parks,
    rails,
    along,
    // The rail that skis at `p` find under them, as { rail, s, lat, way }, where `way` is -1 for whoever comes up it. `air` is for somebody who comes down onto it.
    rail(p, v, air) {
      const speed = hypot(v.x, v.z)
      if (speed < 2.5) return null
      for (const r of rails) {
        const [u, w] = [p.x - r.x, p.z - r.z]
        if (abs(u) > r.long + 2 || abs(w) > r.long + 2) continue
        const s = u * r.a + w * r.b,
          lat = u * r.b - w * r.a
        if (s < -0.2 || s > r.long - 0.6 || abs(lat) > max(CATCH, r.w / 2 + 0.3)) continue
        const cosine = (v.x * r.a + v.z * r.b) / speed
        if (abs(cosine) < cos(STRAIGHT)) continue
        const over = p.y - along(r, s).y
        // From the snow it can only be entered at its end, where the ramp is.
        if (air ? over > 0.06 || over < -0.5 || v.y > 1 : over < -0.7 || over > 0.3 || s > 1.4) continue
        return { rail: r, s, lat, way: Math.sign(cosine) }
      }
      return null
    },
    // Whether somebody skis into the side of one.
    bumps(p, v) {
      for (const r of rails) {
        const [u, w] = [p.x - r.x, p.z - r.z]
        if (abs(u) > r.long + 1 || abs(w) > r.long + 1) continue
        const s = u * r.a + w * r.b,
          lat = u * r.b - w * r.a
        if (s < 0 || s > r.long || abs(lat) > r.w / 2 + 0.12 || p.y > along(r, clamp(s, 0, r.long)).y - 0.25) continue
        const side = lat < 0 ? -1 : 1
        return { x: r.b * side, y: 0, z: -r.a * side, into: -(v.x * r.b - v.z * r.a) * side, out: r.w / 2 + 0.13 - abs(lat) }
      }
      return null
    },
    // The same for somebody who jumps while they are still on the upper part of such a wall.
    pipe(p, v) {
      for (const l of close(p)) {
        const over = l.pipe && overWall(l, p, v, pipeOf(l.pipe).edge * 0.42)
        if (over) return over
      }
      return null
    },
    // The lip that somebody goes over on the way from `a` to `b`, or nothing. `up` is how many metres it throws them up for each metre along, `y` how high it is. For the
    // wall of a halfpipe there is `pipe` instead: the way out over it as [x, z], `in`, which is how fast to go on that way to come down onto the same wall, and
    // which way the skis point then.
    lip(a, b, v) {
      for (const l of close(b)) {
        const [s, lat] = on(l, b.x, b.z)
        if (s < 0 || s > l.long || abs(lat) > reach(l)) continue
        if (l.pipe) {
          const over = overWall(l, b, v, 0.7)
          if (over && !overWall(l, a, v, 0.7)) return over
          continue
        }
        const [t] = on(l, a.x, a.z)
        for (const o of l.put) {
          const j = JUMPS[o.kind]
          if (!j || abs(lat - o.lat) > j.half + 0.7 || t >= o.s - LIP || s < o.s - LIP) continue
          const base = (slope(l, o.s + 2) - slope(l, o.s - 2)) / 4
          return { up: (2 * j.high) / j.ramp + base, y: slope(l, o.s) + j.high * (1 - LIP / j.ramp) ** 2 - base * LIP, size: o.kind }
        }
      }
      return null
    },
    // The park that a place is in.
    at: (x, z) => parks.find((p) => floored(p, x, z)) || null,
  }
}
