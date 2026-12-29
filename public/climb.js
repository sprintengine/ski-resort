// The way that people climb the highest mountain on foot: where their path goes, where ropes are fixed beside it, and who is on it at any time.
// Nothing here draws, climbers.js does. Where everybody is comes from the clock that all players share, so nothing of it is ever sent, and
// everybody meets the same people on the way.
const { abs, atan2, ceil, floor, hypot, max, min, sin } = Math
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// `ways` are ways down of the mountain, from the one at the bottom to the one at the top. The path goes up them. `top` is where it goes on to from
// there, and `crest` is the part near the top where it keeps to the left of the ridge, so many metres from it: to the right is the wall, and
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
    legs: [
      { from: [-2437, -2225], to: [-652, -295], many: 15, up: 0.4, down: 0.6, stay: 60 },
      { from: [-600, -265], to: [1688, 563], many: 9, up: 0.6, down: 0.8, stay: 60 },
      { from: [1914, 653], to: [4690, 956], many: 27, up: 0.36, down: 0.55, stay: 60 },
      { from: [4690, 956], to: [4184, -458], many: 39, up: 0.27, down: 0.42, stay: 600, spots: [[4185.4, -461], [4191.6, -459], [4184, -454.6], [4192, -462], [4190.5, -455]] }, // prettier-ignore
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
    from = near(set.crest.from)
  for (const p of pts) {
    const much = set.crest.left * smooth(from, from + 90, p.s) * smooth(line.long - 4, line.long - 20, p.s)
    p.x += p.dz * much
    p.z -= p.dx * much
  }
  heads()
  const span = (list) => list.map(([a, b]) => [near(a), near(b)])
  return { ...line, ropes: span(set.ropes), legs: set.legs.map((l) => ({ ...l, from: near(l.from), to: near(l.to) })) }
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
