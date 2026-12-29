// Where the houses, the poles and the signposts of a real valley stand. All of it is worked out once by tools/village.js from the
// survey, and shipped in village.bin, so that a whole village is known from the start and nothing has to be fitted during play.
// Nothing here needs a page or three.js.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const KIND = { house: 0, station: 1, church: 2, hotel: 3, barn: 4, block: 5 } // a block has a flat roof

// Whether a spot is inside a turned box, or within `r` of it. The box is turned as three.js does it.
export function inside(b, x, z, r = 0) {
  const c = Math.cos(b.a),
    s = Math.sin(b.a),
    dx = x - b.x,
    dz = z - b.z
  return Math.abs(dx * c - dz * s) < b.w / 2 + r && Math.abs(dx * s + dz * c) < b.d / 2 + r
}
// How far a spot is outside a turned box. It is less than nothing inside.
export function apart(b, x, z) {
  const c = Math.cos(b.a),
    s = Math.sin(b.a),
    dx = x - b.x,
    dz = z - b.z,
    u = Math.abs(dx * c - dz * s) - b.w / 2,
    v = Math.abs(dx * s + dz * c) - b.d / 2
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v))
}
// Things kept by where they are, so that the ones near a spot are found at once. `reach` is how far a thing goes from its middle,
// and the squares begin at `west` and `north`.
export function atlas(list, cell = 32, reach = () => 0, west = 0, north = 0) {
  const all = new Map()
  const put = (o) => {
    const r = reach(o)
    for (let i = Math.floor((o.x - west - r) / cell); i <= Math.floor((o.x - west + r) / cell); i++)
      for (let j = Math.floor((o.z - north - r) / cell); j <= Math.floor((o.z - north + r) / cell); j++) {
        const key = i * 100003 + j
        if (!all.has(key)) all.set(key, [])
        all.get(key).push(o)
      }
  }
  list.forEach(put)
  return { put, at: (x, z) => all.get(Math.floor((x - west) / cell) * 100003 + Math.floor((z - north) / cell)) || [] }
}
// Every point of every run, at most `gap` metres apart.
export function dots(runs, gap = 3) {
  const out = []
  runs.forEach((run, r) =>
    run.points.forEach(([x, z, w], i) => {
      const [a, b, e] = run.points[i + 1] || [x, z, w],
        n = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / gap))
      for (let k = 0; k < n; k++) {
        const t = k / n
        out.push({ x: x + (a - x) * t, z: z + (b - z) * t, w: w + (e - w) * t, run: r, i })
      }
    }),
  )
  return out
}

// Turns a footprint so that its front looks down into the valley, and finds how far its base must go down to reach the ground
// everywhere. `h` is its height with half of the roof.
export function fit(b, height) {
  const e = 12,
    u = height(b.x - e, b.z) - height(b.x + e, b.z),
    v = height(b.x, b.z - e) - height(b.x, b.z + e)
  let best = -1e9,
    turn = 0
  const block = b.kind === KIND.block
  // The front is at -z. A church keeps its long side as it is, because its door is at one end.
  for (let k = 0; k < 4; k++) {
    if (b.kind === KIND.church && (k % 2 === 1) !== b.w > b.d) continue
    // The balconies of a block are on a long side.
    if (block && (k % 2 === 1) !== b.d > b.w) continue
    const a = b.a + (k * Math.PI) / 2,
      down = -Math.sin(a) * u - Math.cos(a) * v
    if (down > best + 1e-6) [best, turn] = [down, k]
  }
  const a = (b.a + (turn * Math.PI) / 2) % (2 * Math.PI),
    [w, d] = turn % 2 ? [b.d, b.w] : [b.w, b.d],
    y = height(b.x, b.z),
    c = Math.cos(a),
    s = Math.sin(a)
  let low = 0
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const p = (i / 8) * w,
        q = (j / 8) * d
      low = Math.min(low, height(b.x + p * c + q * s, b.z - p * s + q * c) - y)
    }
  return { x: b.x, z: b.z, y, w, d, a, wall: Math.max(2.4, block ? b.h : b.h * 0.75), low: 0.7 - low, kind: b.kind }
}

// The poles down both edges of the runs. Where runs lie side by side, only the outer edges get any. `busy(x, z, r)` says whether a
// road comes within `r` metres of a place, and nothing may stand there.
export const POLES = 33 // metres from one to the next
export function poles(runs, houses = [], busy = () => false) {
  const wide = atlas(dots(runs), 32, (p) => p.w + 1),
    built = atlas(houses, 32, (h) => Math.hypot(h.w, h.d) / 2 + 2),
    stood = atlas([], 32, () => 16),
    out = []
  const free = (x, z, r) =>
    !wide.at(x, z).some((p) => Math.hypot(p.x - x, p.z - z) < p.w + (p.run === r ? 0.3 : 0.9)) &&
    !built.at(x, z).some((h) => inside(h, x, z, 1)) &&
    !busy(x, z, 0.4) &&
    !stood.at(x, z).some((p) => Math.hypot(p.x - x, p.z - z) < 15)
  runs.forEach(({ points: q, colour }, r) => {
    let gone = POLES / 2
    for (let i = 1; i < q.length - 1; i++) {
      const [x, z, w] = q[i]
      gone += Math.hypot(x - q[i - 1][0], z - q[i - 1][1])
      if (gone < POLES) continue
      gone %= POLES
      const tx = q[i + 1][0] - q[i - 1][0],
        tz = q[i + 1][1] - q[i - 1][1],
        l = Math.hypot(tx, tz) || 1
      for (const s of [-1, 1]) {
        const p = { x: x - (s * tz * (w + 0.6)) / l, z: z + (s * tx * (w + 0.6)) / l, colour }
        if (!free(p.x, p.z, r)) continue
        stood.put(p)
        out.push(p)
      }
    }
  })
  return out
}

// The signposts: one at each top of a lift from which runs go, and one wherever a run leaves another. A run that has neither a
// number nor a name on the map gets no line on a sign.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const LEFT = -1,
  AHEAD = 0,
  RIGHT = 1
// `tops` are the tops of the lifts as { x, z, gaze, kind }: where people begin to ski, and the way that they look there.
export function boards(runs, lifts, houses, height, tops, busy = () => false) {
  const all = dots(runs),
    wide = atlas(all, 64, (p) => p.w + 60),
    built = atlas(houses, 32, (h) => Math.hypot(h.w, h.d) / 2 + 5),
    left = runs.map(({ points: q }) => {
      const far = Array(q.length).fill(0)
      for (let i = q.length - 2; i >= 0; i--) far[i] = far[i + 1] + Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1])
      return far
    })
  // Where a run goes from the point of it that is nearest to a spot.
  const ways = (x, z, reach) => {
    const near = new Map()
    for (const p of wide.at(x, z)) {
      const off = Math.hypot(p.x - x, p.z - z)
      if (off < p.w + reach && off < (near.get(p.run)?.off ?? 1e9)) near.set(p.run, { off, i: p.i, w: p.w })
    }
    const out = []
    for (const [r, { off, i, w }] of near) {
      const { points: q, number, name, colour } = runs[r]
      if ((!number && !name) || left[r][i] < 70) continue
      const to = q.findIndex((_, k) => k >= i && left[r][i] - left[r][k] > 55),
        end = q[to < 0 ? q.length - 1 : to]
      out.push({ number, name, colour, r, i, off, w, long: left[r][i], way: Math.atan2(end[0] - x, end[1] - z) })
    }
    return out
  }
  // The same run can be in several parts on the map, which are one line on a sign.
  const distinct = (list) => {
    const seen = new Set()
    return list
      .sort((a, b) => b.long - a.long)
      .filter((o) => !seen.has(`${o.number} ${o.name}`) && seen.add(`${o.number} ${o.name}`))
  }
  const spots = [],
    stood = []
  if (tops) for (const { kind, x, z, gaze } of tops) spots.push({ x, z, gaze, top: true, reach: kind === 'drag' ? 30 : 55 })
  else
    for (const { kind, points: p } of lifts) {
      const [x, , z] = p.at(-1),
        [a, , b] = p.at(-2)
      spots.push({ x, z, from: Math.atan2(x - a, z - b), top: true, reach: kind === 'drag' ? 30 : 55 })
    }
  runs.forEach(({ points: q }, r) => {
    const [x, z] = q[0],
      // You come down the run that you are already on, and not one that begins here as well.
      on = all.filter(
        (p) =>
          p.run !== r &&
          Math.hypot(p.x - x, p.z - z) < p.w + 8 &&
          left[p.run][p.i] > 70 &&
          left[p.run][0] - left[p.run][p.i] > 30,
      )
    if (!on.length) return
    const o = on.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)),
      l = runs[o.run].points,
      [u, v] = [l[Math.max(0, o.i - 3)], l[Math.min(l.length - 1, o.i + 1)]]
    spots.push({ x, z, from: Math.atan2(v[0] - u[0], v[1] - u[1]), top: false, reach: 8 })
  })
  for (const s of spots) {
    const list = distinct(ways(s.x, s.z, s.reach)).slice(0, 4)
    if (list.length < (s.top ? 1 : 2)) continue
    if (stood.some((o) => Math.hypot(o.at[0] - s.x, o.at[1] - s.z) < 60)) continue
    // At the top of a lift you turn towards the runs before you read the sign.
    const go =
        s.gaze ??
        (s.top
          ? Math.atan2(
              list.reduce((n, o) => n + Math.sin(o.way), 0),
              list.reduce((n, o) => n + Math.cos(o.way), 0),
            )
          : s.from),
      // Where it can be read while you glide out, if there is room for it.
      place = (s.gaze !== undefined && stand(s, go, [10, 28, 4, 15])) || stand(s, go)
    if (!place) continue
    const rows = list
      .map((o) => ({ ...o, turn: wrap(o.way - go) }))
      .sort((a, b) => b.turn - a.turn)
      .map(({ number, name, colour, turn }) => ({
        number,
        name,
        colour,
        way: turn > 0.45 ? LEFT : turn < -0.45 ? RIGHT : AHEAD,
      }))
    stood.push({ ...place, a: go, rows, at: [s.x, s.z] })
  }
  // A place beside the way, clear of every run, house and lift, where the snow is not too steep to stand a sign on.
  function stand({ x, z, top }, a, [near, far, close, aside] = [top ? 8 : -22, 46, 3, 48]) {
    const s = Math.sin(a),
      c = Math.cos(a)
    let best = null,
      least = 1e9
    for (let f = near; f <= far; f += 3)
      for (let o = close; o <= aside; o += 1.5)
        for (const side of [-1, 1]) {
          const X = x + s * f + c * o * side,
            Z = z + c * f - s * o * side,
            cost = o + Math.abs(f - 12) * 0.4
          if (cost >= least) continue
          const ends = [-2.6, 0, 2.6].map((u) => [X + c * u, Z - s * u])
          if (ends.some(([p, q]) => wide.at(p, q).some((d) => Math.hypot(d.x - p, d.z - q) < d.w + 1.6))) continue
          if (ends.some(([p, q]) => built.at(p, q).some((h) => inside(h, p, q, 2)))) continue
          if (ends.some(([p, q]) => busy(p, q, 0.8))) continue
          if (lifts.some((l) => l.points.some((p) => Math.hypot(p[0] - X, p[2] - Z) < 14))) continue
          const y = ends.map(([p, q]) => height(p, q))
          if (Math.max(...y) - Math.min(...y) > 2.4) continue
          least = cost
          best = { x: X, z: Z, y: y[1] }
        }
    return best
  }
  return stood.map(({ at, ...s }) => s)
}

/* ---------- the file ---------- */
// Houses are ten whole numbers each: x, z, y, how much higher the coarse map of the valley is there, how far down the base goes,
// width, depth, height of the walls, turn and kind.
const STEP = [8, 8, 16, 16, 16, 32, 32, 32, 65536 / (2 * Math.PI), 1],
  FIELDS = ['x', 'z', 'y', 'far', 'low', 'w', 'd', 'wall', 'a', 'kind'],
  COLOURS = ['blue', 'red', 'black', 'road'] // the last one stands beside a road
export const pack = ({ houses, poles, signs }) => ({
  // One field of every house after another, which packs smaller than one house after another.
  houses: FIELDS.map((k, i) => houses.map((h) => Math.round((k === 'a' ? (h.a + 4 * Math.PI) % (2 * Math.PI) : h[k]) * STEP[i]))),
  poles: ['x', 'z'].map((k) => poles.map((p) => Math.round(p[k] * 8))).concat([poles.map((p) => COLOURS.indexOf(p.colour))]),
  signs: signs.map((s) => ({ ...s, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), a: +s.a.toFixed(3) })),
})
export const unpackVillage = ({ houses, poles, signs }) => ({
  houses: houses[0].map((_, n) => Object.fromEntries(FIELDS.map((k, i) => [k, houses[i][n] / STEP[i]]))),
  poles: poles[0].map((x, n) => ({ x: x / 8, z: poles[1][n] / 8, colour: COLOURS[poles[2][n]] })),
  signs,
})
export const readVillage = async (bytes) =>
  unpackVillage(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).json())

// How high the roof that is drawn rises over its walls. A wide one is flatter.
export const roof = (w) => Math.max(1.2, Math.min(w * 0.36, 1.3 + w * 0.24, 7))
// The church is drawn in this size and then stretched to its footprint. Its tower stands in front of the footprint: `wide` is one side
// of it, `z` is its middle, and `up` is how far its walls rise over those of the church.
export const NAVE = { w: 9, d: 16, h: 6 }
export const TOWER = { wide: NAVE.w * 0.42, z: -NAVE.d / 2 - NAVE.w * 0.42 * 0.3, up: NAVE.w * 0.55 + 4.5 }

// Where the snow is trodden down because people live there: round every house that has at least `MANY` others near by, and
// only close to the walls of a hut on its own. The answer says how firm it is at a place, from 0 to 1, and `at` gives the houses that count there.
const MANY = 5,
  HUT = 14, // metres from its walls
  NEAR = 90, // metres
  YARD = 48 // metres from the walls of a house, and it gets deeper over the last of them
export function town(houses, cell = 64, west = 0, north = 0) {
  const all = atlas(houses, NEAR, () => NEAR),
    lived = (h) => all.at(h.x, h.z).filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < NEAR).length > MANY,
    yards = houses.map((h) => ({ x: h.x, z: h.z, r: Math.hypot(h.w, h.d) / 2 + (lived(h) ? YARD : HUT) })),
    { at } = atlas(yards, cell, (y) => y.r, west, north)
  const firm = (x, z, near = at(x, z)) => {
    let most = 0
    for (const y of near) most = Math.max(most, clamp((y.r - Math.hypot(x - y.x, z - y.z)) / 6, 0, 1))
    return most
  }
  return { at, firm }
}

// What skiers run into. The roof is as good as solid up to half its height, so that nobody stands inside it.
export const rise = (h) => h.kind === KIND.block ? 0.9 : clamp(Math.min(h.w, h.d) * 0.36, 1.2, 6)
const body = (h) => ({
  x: h.x,
  z: h.z,
  w: h.w,
  d: h.d,
  a: h.a,
  top: h.y + h.wall + rise(h) * (h.kind === KIND.block ? 1 : 0.6),
  reach: Math.hypot(h.w, h.d) / 2 + 1,
})
function tower(h) {
  const w = (TOWER.wide * h.w) / NAVE.w,
    d = (TOWER.wide * h.d) / NAVE.d,
    off = (TOWER.z * h.d) / NAVE.d
  return {
    ...{ x: h.x + Math.sin(h.a) * off, z: h.z + Math.cos(h.a) * off, w, d, a: h.a },
    top: h.y + h.wall + (TOWER.up * roof(h.w)) / roof(NAVE.w),
    reach: Math.hypot(w, d) / 2 + 1,
  }
}
export const solids = (h) => (h.kind === KIND.church ? [body(h), tower(h)] : [body(h)])
