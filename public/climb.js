// The way that people climb Everest and K2 on foot: where their path goes, where ropes are fixed beside it, and who is on it at any time.
// Nothing here draws, climbers.js does. Where everybody is comes from the clock that all players share, so nothing of it is ever sent, and
// everybody meets the same people on the way.
const { abs, atan2, ceil, floor, hypot, max, min, sin } = Math
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// `ways` are ways down of the mountain, from the one at the bottom to the one at the top. The path goes up them. `top` is where it goes on to from
// there, and `crest`, where there is one, is the part near the top where it keeps to the left of the ridge, so many metres from it: to the right is the wall, and
// what hangs over it carries nobody. `ropes` go from one place to the next, and so do the `legs`: how many people are on each of them, how fast
// they go up and down, in metres a second, and for how long they stay at the top of it, in seconds.
export const CLIMBS = {
  everest: {
    ways: ['Khumbu Icefall', 'Western Cwm', 'South Col Route'],
    top: [[4183.6, -451], [4184, -458]], // prettier-ignore
    crest: { from: [4231, 8], left: 3.4 },
    ropes: [
      [[-2437, -2225], [-652, -295]], // through the Icefall
      [[2976, 1322], [4391, 1071]], // up the Lhotse Face and across to the Geneva Spur
      [[4666, 857], [4184, -458]], // from the South Col to the top
    ], // prettier-ignore
    // The famous places on the way, each at the point of the path next to it. Their words are in text.js.
    names: {
      ...{ 'hillary-step': [4138, -346], 'south-summit': [4146, -205], balcony: [4530, 158], 'south-col': [4694, 972], 'geneva-spur': [4438, 1096] },
      ...{ 'yellow-band': [4180, 1186], 'camp-3': [3601, 1460], 'lhotse-face': [3346, 1568], 'camp-2': [1834, 612], cwm: [815, 290], 'camp-1': [-590, -258] },
      ...{ icefall: [-845, -688], 'base-camp': [-2454, -2224] },
    },
    astray: [[4224, -487], [0.72, -0.69]], // a board on the way north from the top, where people went by mistake, and which way that goes
    legs: [
      { from: [-2437, -2225], to: [-652, -295], many: 15, up: 0.4, down: 0.6, stay: 60 },
      { from: [-600, -265], to: [1688, 563], many: 9, up: 0.6, down: 0.8, stay: 60 },
      { from: [1914, 653], to: [4690, 956], many: 27, up: 0.36, down: 0.55, stay: 60 },
      { from: [4690, 956], to: [4184, -458], many: 39, up: 0.27, down: 0.42, stay: 600, spots: [[4185.4, -461], [4191.6, -459], [4184, -454.6], [4192, -462], [4190.5, -455]] }, // prettier-ignore
    ],
  },
  // The Abruzzi Spur, which most people climb K2 by.
  k2: {
    ways: ['Godwin-Austen Glacier', 'Abruzzi Spur', 'The Bottleneck'],
    top: [[-1704, -3304], [-1712, -3296], [-1720, -3289]], // prettier-ignore
    ropes: [
      [[312, -540], [-733, -2658]], // up the spur to the Shoulder
      [[-1249, -2860], [-1720, -3289]], // through the Bottleneck to the top
    ], // prettier-ignore
    names: {
      ...{ 'k2-traverse': [-1408, -3122], 'k2-bottleneck': [-1319, -3054], 'k2-shoulder': [-741, -2660], 'k2-camp-3': [-283, -2641], 'k2-pyramid': [-155, -2349] },
      ...{ 'k2-camp-2': [-185, -2136], 'k2-chimney': [-225, -1988], 'k2-camp-1': [-162, -1439], 'k2-spur': [-72, -631], 'k2-advanced': [487, -441], 'k2-base': [-1312, 2024] },
    },
    wrong: 'k2-astray', // what is on that board, if not what is on the one of Everest
    astray: [[-1684, -3362], [0.23, -0.97]], // prettier-ignore
    legs: [
      { from: [-1353, 2096], to: [541, -505], many: 12, up: 0.6, down: 0.8, stay: 60 },
      { from: [541, -505], to: [-185, -2136], many: 18, up: 0.34, down: 0.52, stay: 60 },
      { from: [-185, -2136], to: [-733, -2658], many: 15, up: 0.32, down: 0.5, stay: 60 },
      { from: [-733, -2658], to: [-1720, -3289], many: 33, up: 0.27, down: 0.42, stay: 600, spots: [[-1727, -3291], [-1726, -3289], [-1723.5, -3291.5], [-1719, -3283], [-1717.5, -3293]] }, // prettier-ignore
    ],
  },
}
const STEP = 3, // metres between two points of the path
  PARTY = 3, // so many go together
  BEHIND = 9, // seconds between two of them
  PASS = { down: 0.4, up: 0.22, from: 9, to: 4 } // metres to the side for two who meet, each to their own, and how near they are when they begin and when they are there

// The path as points of { x, z, s, dx, dz }: `s` is how many metres it is from the bottom, and `dx`, `dz` the way up. `downs` are the ways down
// of the mountain, each with `name` and `pts`.
export function climb(id, downs) {
  const set = CLIMBS[id]
  if (!set) return null
  const all = []
  for (const name of set.ways) {
    const way = downs.find((d) => d.name === name).pts.map(([x, z]) => [x, z])
    way.reverse()
    // One way begins somewhere on the one below it.
    const [x, z] = way[0]
    let k = all.length
    all.forEach((p, i) => hypot(p[0] - x, p[1] - z) < hypot(...(all[k] ? [all[k][0] - x, all[k][1] - z] : [60, 0])) && (k = i))
    all.splice(k)
    all.push(...way)
  }
  all.push(...set.top)
  // Without the small corners of the map, and with points that are all as far apart.
  let soft = all
  for (let n = 0; n < 2; n++) soft = soft.map((p, i) => (i && i < soft.length - 1 ? [0, 1].map((k) => (soft[i - 1][k] + 2 * p[k] + soft[i + 1][k]) / 4) : p))
  const pts = []
  let left = 0
  for (let i = 1; i < soft.length; i++) {
    const [a, b] = [soft[i - 1], soft[i]],
      long = hypot(b[0] - a[0], b[1] - a[1])
    for (; left < long; left += STEP) pts.push({ x: a[0] + ((b[0] - a[0]) * left) / long, z: a[1] + ((b[1] - a[1]) * left) / long, s: pts.length * STEP })
    left -= long
  }
  pts.push({ x: soft.at(-1)[0], z: soft.at(-1)[1], s: pts.length * STEP })
  const heads = () =>
    pts.forEach((p, i) => {
      const [a, b] = [pts[max(0, i - 1)], pts[min(pts.length - 1, i + 1)]],
        l = hypot(b.x - a.x, b.z - a.z) || 1
      Object.assign(p, { dx: (b.x - a.x) / l, dz: (b.z - a.z) / l })
    })
  heads()
  const line = { pts, long: pts.at(-1).s },
    near = ([x, z]) => pts.reduce((a, b) => (hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a)).s,
    from = set.crest && near(set.crest.from)
  for (const p of set.crest ? pts : []) {
    const much = set.crest.left * smooth(from, from + 90, p.s) * smooth(line.long - 4, line.long - 20, p.s)
    p.x += p.dz * much
    p.z -= p.dx * much
  }
  heads()
  const span = (list) => list.map(([a, b]) => [near(a), near(b)])
  const [[x, z], [dx, dz]] = set.astray,
    wrong = { id: set.wrong || 'astray', kind: 'name', x, z, yaw: atan2(dx, dz) }
  return { ...line, ropes: span(set.ropes), legs: set.legs.map((l) => ({ ...l, from: near(l.from), to: near(l.to) })), places: named(line, set.names), wrong }
}
export const roped = (line, s) => line.ropes.some(([a, b]) => s >= a && s <= b)
// The place on the path so many metres from the bottom, and which way is up from there.
export function spot({ pts, long }, s, out = {}) {
  const k = max(0, min(long, s)) / STEP,
    i = min(pts.length - 2, floor(k)),
    t = k - i,
    [a, b] = [pts[i], pts[i + 1]]
  out.x = a.x + (b.x - a.x) * t
  out.z = a.z + (b.z - a.z) * t
  out.dx = a.dx + (b.dx - a.dx) * t
  out.dz = a.dz + (b.dz - a.dz) * t
  return out
}

// Everybody on the mountain. Each one has a number `n`, and a leg of the path.
export const climbers = ({ legs }) => {
  let n = 0
  return legs.flatMap((leg) => Array.from({ length: leg.many }, (_, i) => ({ n: n++, i, leg })))
}
const HOLD = 4 // seconds in which somebody steps from the path to where they stay
// Where one of them is at a second of the shared clock. `yaw` is the way that they look, `going` is 1 while they walk and 0 while they stand, and `gone`
// is how many metres they have walked, for their legs. `side` is where the rope is: 1 to their left, -1 to their right, and 0 for none.
export function whereabouts(line, who, sec, out = {}) {
  const { leg, i } = who,
    long = leg.to - leg.from,
    [up, down] = [long / leg.up, long / leg.down],
    round = up + leg.stay + down,
    party = floor(i / PARTY),
    // No two parties are quite as far apart as the next two.
    late = ((party + 0.35 * sin(party * 2.4 + leg.from)) / ceil(leg.many / PARTY)) * round + (i % PARTY) * BEHIND * (1 + 0.3 * sin(i * 5.1)),
    t = (((sec - late) % round) + round) % round
  let s, way
  if (t < up) [s, way] = [leg.from + t * leg.up, 1]
  else if (t < up + leg.stay) [s, way] = [leg.to, 0]
  else [s, way] = [leg.to - (t - up - leg.stay) * leg.down, -1]
  spot(line, s, out)
  const { dx, dz } = out
  out.s = s
  out.side = roped(line, s) ? (way < 0 ? 1 : -1) : 0 // the rope is to the right of whoever goes up, between them and the edge
  out.gone = s * (way || 1)
  out.going = way ? 1 : 0
  out.yaw = atan2(dx * (way || 1), dz * (way || 1))
  out.way = way
  if (!way) {
    const stays = t - up,
      k = smooth(0, HOLD, min(stays, leg.stay - stays)),
      [x, z] = leg.spots ? leg.spots[i % leg.spots.length] : [out.x + dz * 1.5, out.z - dx * 1.5]
    out.x += (x - out.x) * k
    out.z += (z - out.z) * k
    out.yaw += 0.7 * sin(who.n * 2.3) + 0.5 * sin(sec * 0.05 + who.n)
    out.going = k < 1 && stays > 0 ? 0.5 : 0
    out.gone = k * 3
  }
  // Nobody is seen to turn up out of nothing: at the bottom they come out of their tent and go back into it.
  out.there = smooth(0, 6, abs(s - leg.from))
  return out
}
// Everybody keeps to the middle of the path. Only where two meet do they make room, and both of them still have their boots on it: whoever comes down goes
// to the side away from the rope, and whoever goes up goes nearer to it. `all` are the answers of `whereabouts` for one second.
export function pass(all) {
  const ways = [1, -1].map((way) => all.filter((a) => a.way === way)),
    much = ways.map((mine, k) => mine.map((a) => smooth(PASS.from, PASS.to, ways[1 - k].reduce((d, b) => min(d, abs(a.s - b.s)), PASS.from))))
  ways.forEach((mine, k) =>
    mine.forEach((a, i) => {
      const aside = much[k][i] * (k ? PASS.down : -PASS.up)
      a.x += a.dz * aside
      a.z -= a.dx * aside
    }),
  )
}

/* ---------- what shows the way ---------- */
const FLAG = { far: 34, near: 16, bend: 0.5, ridge: 2.6, wide: 5.5 } // metres between two flags, straight on and round a bend, radians that make up for the distance, and metres from the path
const RIDGE = 700 // metres from the top in which there is little room
// Flags on thin poles, as expeditions put them up for the way back in a storm. They stand on the side away from the rope, and on both sides where there is no
// rope, but never in front of a board. Each is { x, z, s, n }, and `n` counts them from the top.
export function flags(line) {
  const all = []
  let gone = Infinity,
    bent = 0,
    n = 0
  for (let i = line.pts.length - 10; i > 3; i--) {
    const p = line.pts[i],
      q = line.pts[i + 1]
    gone += STEP
    bent += abs(p.dx * q.dz - p.dz * q.dx)
    if (gone < FLAG.near || (gone < FLAG.far && bent < FLAG.bend) || line.places.some((q) => p.s - q.s > -6 && p.s - q.s < 20)) continue
    gone = bent = 0
    const off = line.long - p.s < RIDGE ? FLAG.ridge : FLAG.wide
    for (const side of roped(line, p.s) ? [1] : [1, -1]) all.push({ x: p.x + p.dz * off * side, z: p.z - p.dx * off * side, s: p.s, n })
    n++
  }
  return all
}
// The boards with the names, on the side of the flags and a little further out. Whoever comes down reads them.
const named = (line, names) =>
  Object.entries(names).map(([id, [x, z]]) => {
    const p = line.pts.reduce((a, b) => (hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a)),
      off = line.long - p.s < RIDGE ? 4.4 : 8
    return { id, kind: 'name', x: p.x + p.dz * off, z: p.z - p.dx * off, yaw: atan2(p.dx, p.dz), path: [p.x, p.z], s: p.s }
  })
// Tells once when somebody comes to one of the famous places, and when they leave the top on a way that is not the one with the flags.
const AT = 22, // metres
  LOST = [45, 260], // metres from the top in which somebody can still be told
  OFF = 40 // and so far from the flags
export function guide(line) {
  const { places } = line,
    top = line.pts.at(-1),
    told = new Set()
  let warned = false
  return ({ x, z }) => {
    const up = hypot(x - top.x, z - top.z)
    if (up < 20) {
      warned = false
      told.clear()
    }
    if (!warned && up > LOST[0] && up < LOST[1] && line.pts.slice(-120).every((p) => hypot(p.x - x, p.z - z) > OFF)) {
      warned = true
      return 'astray'
    }
    const here = places.find((p) => !told.has(p.id) && hypot(p.path[0] - x, p.path[1] - z) < AT)
    if (!here) return null
    told.add(here.id)
    return here.id
  }
}
