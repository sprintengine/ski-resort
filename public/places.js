// The places on a mountain where you can be put down: where its lifts end, its stations and the places where a day may begin. The map
// lets you choose one of them. Nothing here knows the page.
const NEAR = 130, // metres. Whatever is nearer together than this is one place
  PARK = 61, // the same for a snow park, which people look for by its name
  ALONG = 250 // and so far from a place its runs may begin
const { atan2, cos, hypot, round, sin } = Math
const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
const id = (kind, x, z) => `${kind}:${round(x / 10) * 10}:${round(z / 10) * 10}`
// The spot just past the ropes at the mouth of a lane, for somebody who comes out of it.
const mouth = ({ pts }, on = 5) => {
  const [a, b] = [pts.at(-2), pts.at(-1)],
    yaw = atan2(b[0] - a[0], b[1] - a[1])
  return { x: b[0] + on * sin(yaw), z: b[1] + on * cos(yaw), yaw }
}
// The end of the way off, for whoever gets off there.
const out = ({ off }) => off && { x: off.to[0], z: off.to[1], yaw: off.gaze }

// `area` is one of areas.js. The others are only there where a mountain has been surveyed: `about` is its area.json and `planned` what
// rides.js has made of that. Every place has the spot where you stand and the way that you look, and `of`, which lists the ids of all that
// is there. Such an id is made from where something is on the map, so it stays the same when the survey lists things in another order.
export function places(area, about = {}, planned = { lifts: [], trains: { stations: [] } }) {
  const all = area.starts.map((s) => ({
    ...s,
    id: id('start', s.x, s.z),
    from: s.id,
    kind: area.wild ? 'heli' : 'start', // without a lift only the helicopter gets there
    rank: 0,
    y: 0,
    yaw: s.yaw ?? 0,
  }))
  for (const s of planned.trains.stations)
    all.push({ id: id('rail', s.x, s.z), kind: 'rail', rank: 1, y: s.foot, name: s.name, ...(out(s) || mouth(s.lane)) })
  for (const { way, kind, ends } of planned.lifts) {
    const title = way.name?.replace(/^(Luftseilbahn|Sesselbahn|Skilift) /, ''),
      halves = title?.split(/ [–-] |-(?=\p{Lu})/u)
    // People leave a lift at its top, and a cable car at both ends.
    for (const e of kind === 'cable' ? ends : ends.slice(1)) {
      const name = halves?.length === 2 && kind === 'cable' ? halves[ends.indexOf(e)] : title
      all.push({
        id: id('lift', e.x, e.z),
        kind: 'lift',
        rank: kind === 'cable' ? 2 : 3,
        y: e.foot,
        low: kind === 'cable' && e === ends[0],
        name,
        ...(out(e) || mouth(e.lane)),
      })
    }
  }
  // A snow park begins at its sign.
  for (const { name, lines: [l] } of about.parks || []) {
    const [x, z] = [l.x - 7 * sin(l.yaw), l.z - 7 * cos(l.yaw)]
    all.push({ id: id('park', x, z), kind: 'park', rank: 4, y: 0, name, x, z, yaw: l.yaw })
  }
  // Where a day may begin is a spot that somebody has chosen, so it counts before a station, and that before a lift.
  all.sort((a, b) => a.rank - b.rank || a.x - b.x || a.z - b.z)
  const list = []
  for (const p of all) {
    const same = list.find((q) => far(p, q) < (p.kind === 'park' ? PARK : NEAR))
    if (!same) list.push({ ...p, of: [p.id], names: p.name ? [p.name] : [] })
    else {
      same.of.push(p.id)
      if (p.name && !same.names.includes(p.name)) same.names.push(p.name)
      if (same.kind === 'start' || p.kind === 'rail') same.kind = p.kind
    }
  }
  for (const p of list) {
    const landmark = (about.places || []).filter((q) => far(p, q) < 220).sort((a, b) => far(p, a) - far(p, b))[0]
    p.name = p.names[0] || landmark?.name || ''
  }
  // A lift that nobody has named is called after what is near it, and no two of them after the same. "Top of" some lift is no help there.
  const known = list.filter((q) => q.name && !q.name.startsWith('Top ')),
    seen = new Set(),
    beside = (p) => {
      const near = known.filter((q) => q !== p && q.name !== p.name).sort((a, b) => far(p, a) - far(p, b))
      return [...near.map((q) => q.name), area.name].map((name) => `Near ${name}`)
    }
  // Two places never have the same name. The village keeps it, and the station there and the lower end of a lift say what they are.
  for (const p of [...list].sort((a, b) => a.rank - b.rank || b.y - a.y)) {
    const name = p.name || beside(p).find((n) => !seen.has(n)) || area.name,
      twin = p.rank > 1 && list.some((q) => q !== p && q.rank === p.rank && q.name === name),
      others = [
        p.rank === 1 ? `${name} station` : p.names.find((n) => !seen.has(n)),
        p.low && twin ? `${name}, bottom station` : twin ? `Lower ${name}` : /lift|bahn|express|gondola/i.test(name) ? '' : `${name} lift`,
        ...beside(p),
      ]
    p.name = seen.has(name) ? others.find((n) => n && !seen.has(n)) || p.id : name
    seen.add(p.name)
  }
  return list.map(({ rank, y, low, ...p }) => p)
}
export const nearest = (list, x, z, within = Infinity) => {
  let best = null
  for (const p of list) {
    const d = hypot(p.x - x, p.z - z)
    if (d < within) [best, within] = [p, d]
  }
  return best
}
// What a run is called: its number and its name, or nothing. In the game a run without a name of its own has its number for one.
export const runName = (r) => r.title || [r.number, r.name === r.number ? '' : r.name].filter(Boolean).join(' ')
// The runs that begin at a place or go past it, nearest first and each of them once. `runs` are those of the world.
export function runsFrom(runs, { x, z }, most = 4) {
  const found = new Map()
  for (const r of runs) {
    const name = runName(r)
    if (!name) continue
    const pts = r.pts,
      begins = hypot(pts[0][0] - x, pts[0][1] - z)
    let d = begins < ALONG ? begins : 1e9
    // Its last bit does not count, because there is hardly anything left to ski.
    for (let i = pts.length - 1, left = 0; i > 0; i--) {
      left += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
      if (left > 300) d = Math.min(d, hypot(pts[i][0] - x, pts[i][1] - z) + 60)
    }
    if (d < ALONG && d < (found.get(name)?.d ?? 1e9)) found.set(name, { name, d, colour: r.c || r.colour })
  }
  return [...found.values()].sort((a, b) => a.d - b.d).slice(0, most)
}
// Which of the spots on a screen a stick or an arrow that points along `x` and `y` goes to, from where it is now. Whatever is off to
// the side of that way counts as further than it is.
export function towards(spots, from, x, y) {
  const l = hypot(x, y) || 1
  let best = null,
    least = Infinity
  for (const s of spots) {
    const u = s.x - from.x,
      v = s.y - from.y,
      along = (u * x + v * y) / l,
      side = Math.abs(u * y - v * x) / l
    if (along < 6 || side > along * 2) continue
    const cost = along + 2 * side
    if (cost < least) [best, least] = [s, cost]
  }
  return best
}
