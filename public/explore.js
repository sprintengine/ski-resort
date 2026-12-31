// Explorer mode: what somebody has seen of a mountain, and what is still a blank sheet. A map begins empty, and fills with the land that
// you ski through, the runs that you ski, the lifts that you ride, the stations and a few spots that no map shows. This only keeps
// count, and knows nothing of the page. See test/explore.test.js.
//
// `survey` works out what there is to find on a mountain, once. `newMap` is a blank map of it, and `step` and `arrive` say what is new.
import { runName } from './places.js'

const { ceil, floor, hypot, max, min, round } = Math
export const BIT = 50, // metres of a run for each bit that is kept
  SEES = { ski: 260, ride: 200, new: 420, spot: 600 }, // how many metres round you are painted
  DONE = 0.85, // how much of a run makes it a whole one
  FOUND = { place: 45, foot: 45, spot: 25 }, // metres from the middle of something at which you are there
  HINT = 300 // and from a spot at which the map has a cross for it
const COLS = 128, // of the sheet, and as many rows as that makes
  LAST = 40, // metres before the end of a run that count as the end
  NEXT = 4, // metres between two dots of a run
  APART = 48, // metres, the size of the cells in which the runs are looked up
  EVERY = { run: 0.1, land: 0.5 } // seconds between two looks

// Runs that have been given another name, with the one that they had, for each mountain. Maps that were kept before that still know them by
// it. Where only one piece of a run had the other name, it is here by its key.
const WERE = {
  wengen: {
    '42 Long Downhill': '42 Lauberhorn',
    '45 Long Downhill': '45 Lauberhorn',
    '47 Village Slalom': '47 Lauberhorn Slalom',
    '5 Village Run': '5 Palace-Run',
    '12 Birg Run': '12 Bond',
  },
  stanton: {
    '78 Old Hut Run': '78 Ulmer Hütte',
  },
  alta: {
    'Upper Big Emma@-1784,376': '1005 Upper Big Emma',
    'Lautrenoe@-1380,1016': '1005 Lautrenoe',
    'Cirque Trail': '1019 Cirque Trail',
    'Regulator Johnson@-690,1092': '1025 Regulator Johnson',
    "Miner's Road@-1962,-605": "1025 Miner's Road",
  },
  bansko: {
    '1 Bansko Ski Road': '1 Bansko Ski Road 1',
    '1a Ski Road@814,-493': '1а Ski Road 1a',
    '1a Ski Road@1435,-1827': '1а Ski Road 1A',
    '2 Ski Road': '2 Ski Road 2',
    '9a Dalgata Pista': '9а Dalgata Pista',
  },
  bukovel: {
    '2C': '2С 2C',
    '1E/2A': '1E/2A 1E',
    '14': '14* Lift 14',
    '12A/12B': '12A/12B 12A',
    '14/22A': '14*/22A 14A',
    '15A/15E': '15A/15E 15A',
  },
  gardena: {
    '3 Ciampinoi': '3 Ciampinoi 3',
    '4 Ciampinoi': '4 Ciampinoi 4',
    '5 Ciampinoi': '5 Ciampinoi 5',
    '6 Ciampinoi': '6 Ciampinoi 6',
    'Città dei Sassi@1125,3227': '526C Città dei Sassi',
  },
  jahorina: {
    '1/1b': '1, 1b',
    '1a/1c': '1a, 1c',
    '2a': '2а 2a',
    '8/8b': '8, 8b',
  },
  kitz: {
    '32a Skiroute Hieslegg': '32a Skiroute 32a Hieslegg',
    '56 Skiroute Schwarzkogel': '56 Skiroute 56 Schwarzkogel',
    '16a/28a Streiteck': '16a;28a Streiteck',
    '62/65 Bärenbadkogel I': '62;65 Bärenbadkogel I',
    '66/67 Talsenhöhe': '66;67 Talsenhöhe',
    '66/67 Jägerwurz': '66;67 Jägerwurz',
    '16a/28a/38 Streiteck': '16a;28a;38 Streiteck',
  },
  kopaonik: {
    '6a Duboka 1': '6а Duboka 1',
    '8a Mali Karaman': '8а Mali Karaman',
  },
  levi: {
    '1-5/4.1 Siirtymäreitti': '1-5;4.1 Siirtymäreitti',
    '5.4/6.1': '5.4;6.1',
    '8.1/8.3': '8.1;8.3',
  },
  mayrhofen: {
    '67/66': '67;66',
  },
  parkcity: {
    'Dutch Hollow': 'Dutch Hallow',
    'Headwall Forest': 'Headwall Forrest',
    'Western Trail@-2533,5689': '1166 Western Trail',
  },
  shiga: {
    'National Route 292': '292 National Route 292',
  },
  stmoritz: {
    '5/6 Rennpiste': '5,6 Rennpiste',
    '27/28 Talabfahrt St. Moritz': '27;28 Talabfahrt St. Moritz',
  },
  telluride: {
    "Woozley's Way@821,342": "Wozzley's Way",
  },
  thredbo: {
    'Upper Village Trail@-1203,63': 'Upper Village Trail, Supertrail',
  },
  whistler: {
    'Jersey Cream Wall@2380,-1649': 'Jersey Cream wall',
    'Buzz Cut Connector': 'Buzz Cut Connecter',
    'Rendezvous Drive': 'Rendevous Drive',
    'Secret Bowl Traverse (High Side)': 'Secrect Bowl Traverse (High Side)',
  },
}
const were = (area, name, key) => WERE[area]?.[key] || WERE[area]?.[name] || name
// What a run is called now that was kept under the name `old`, and the key of a piece of it.
export const nowCalled = (area, old) => {
  const now = Object.keys(WERE[area] || {}).find((k) => WERE[area][k] === old)
  return now ? now.replace(/@-?\d+,-?\d+$/, '') : old
}
export const nowKey = (area, old) => {
  const cut = old.lastIndexOf('@')
  return nowCalled(area, old.slice(0, cut)) + old.slice(cut)
}

const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
const id = (kind, x, z) => `${kind}:${round(x / 10) * 10}:${round(z / 10) * 10}`
const where = (id) => ((id = id.split(':')), { kind: id[0], x: +id[1], z: +id[2] })
const bits = (n) => new Uint8Array(ceil(n / 8)),
  has = (b, i) => (b[i >> 3] >> (i & 7)) & 1,
  set = (b, i) => (b[i >> 3] |= 1 << (i & 7))

// `area` is one of areas.js, `runs` are those of the world or of area.json, `places` are what places.js made of the area and `planned` what
// rides.js did. `hidden` is from hidden.js: the spots to find, and what nobody can get to with lifts, trains and skis, which counts for
// nothing. The first mountain has only one `lift`, which is given as its two ends.
export function survey(area, { runs, places, planned = { lifts: [], trains: { stations: [] } }, hidden = {}, lift }) {
  const { x, z, size, wide = size, turned } = area.model,
    cell = wide / COLS,
    rows = round(size / cell),
    without = new Set(hidden.without || []),
    pieces = [],
    groups = new Map(),
    cells = new Map()
  let bit = 0
  for (const r of runs) {
    const pts = r.pts || r.points,
      name = runName(r)
    let long = 0
    const dots = []
    pts.forEach((p, i) => {
      const q = pts[i - 1] || p,
        d = hypot(p[0] - q[0], p[1] - q[1]),
        n = max(1, ceil(d / 12))
      long += d
      // The points of a real run lie closer together than anybody needs to know, and there are hundreds of thousands of them.
      if (i && i < pts.length - 1 && long - dots.at(-1).s < NEXT) return
      for (let k = 1; k <= n; k++)
        dots.push({ x: q[0] + ((p[0] - q[0]) * k) / n, z: q[1] + ((p[1] - q[1]) * k) / n, s: long - d + (d * k) / n, w: p[2] ?? r.w ?? 15 })
    })
    const n = max(1, ceil(long / BIT)),
      piece = { i: pieces.length, name, long, n, from: bit, dots, colour: r.c, counts: true }
    piece.key = `${name || '-'}@${round(pts[0][0])},${round(pts[0][1])}`
    piece.counts = !without.has(piece.key)
    bit += n
    pieces.push(piece)
    for (const d of dots) {
      const key = `${floor(d.x / APART)} ${floor(d.z / APART)}`
      d.piece = piece
      cells.has(key) ? cells.get(key).push(d) : cells.set(key, [d])
    }
    if (!name || !piece.counts) continue
    // The survey cuts a run where another one crosses it, and all the pieces of one name are one run.
    if (!groups.has(name)) groups.set(name, { name, colour: r.c, pieces: [], long: 0, n: 0 })
    const g = groups.get(name)
    piece.group = g
    g.pieces.push(piece)
    g.long += long
    g.n += n
  }
  // The place where each lift lets you out, and its lower end, where you find it. A cable car has two ends to get out at.
  const lifts = planned.lifts.map((l) => {
    const [low, top] = [l.ends[0], l.ends[1]],
      key = id('lift', low.x, low.z),
      name = l.way.name?.replace(/^(Luftseilbahn|Sesselbahn|Skilift) /, '') || ''
    return {
      key,
      n: l.id,
      name,
      kind: l.kind,
      feet: (l.kind === 'cable' ? [low, top] : [low]).map((e) => ({ x: e.lane?.pts?.at(-1)[0] ?? e.x, z: e.lane?.pts?.at(-1)[1] ?? e.z })),
      line: [low, top].map((e) => ({ x: e.x, z: e.z })),
      place: places.find((p) => p.of.includes(id('lift', top.x, top.z))),
      counts: !without.has(key),
    }
  })
  if (lift)
    lifts.push({
      key: 'home',
      n: 'home',
      name: 'The lift',
      kind: 'chair',
      feet: [lift[0]],
      line: lift,
      place: places.find((p) => p.from === 'top'),
      counts: true,
    })
  for (const l of lifts) l.name ||= l.place?.name || 'The lift'
  // The only land that counts is where somebody comes by who takes the runs and the lifts.
  const reached = bits(COLS * rows),
    grid = { x, z, wide, deep: size, cell, cols: COLS, rows, turned: !!turned }
  for (const p of pieces) if (p.counts) for (const d of p.dots) stamp(grid, reached, d.x, d.z, 300)
  for (const l of lifts) if (l.counts) along(l.line, 60, (x, z) => stamp(grid, reached, x, z, 300))
  const count = (b) => b.reduce((s, v) => s + (v.toString(2).match(/1/g)?.length || 0), 0)
  return {
    area: area.id,
    grid,
    bits: bit,
    hash: hash(pieces.map((p) => `${were(area.id, p.name, p.key)}${p.key.slice(p.name.length)} ${p.n}`).join()),
    pieces,
    groups: [...groups.values()],
    cells,
    lifts,
    // Nobody has to find the place where the first day begins.
    places: places.map((p) => ({ ...p, counts: !without.has(p.id) && !(p.from && p.from === area.summit) })),
    spots: hidden.spots || [],
    reached,
    land: count(reached),
  }
}
function along([a, b], every, f) {
  const n = ceil(far(a, b) / every)
  for (let i = 0; i <= n; i++) f(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)
}
const hash = (text) => {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
// Paints the land round a spot. The answer says whether any of it was blank.
function stamp({ x: x0, z: z0, cell, cols, rows }, land, x, z, r) {
  let fresh = false
  for (let j = max(0, floor((z - r - z0) / cell)); j <= min(rows - 1, floor((z + r - z0) / cell)); j++)
    for (let i = max(0, floor((x - r - x0) / cell)); i <= min(cols - 1, floor((x + r - x0) / cell)); i++) {
      const k = j * cols + i
      if (has(land, k) || hypot(x0 + (i + 0.5) * cell - x, z0 + (j + 0.5) * cell - z) > max(r, cell * 0.75)) continue
      set(land, k)
      fresh = true
    }
  return fresh
}

/* ---------- a map ---------- */
// `facts` is the survey. `last` is where you got off last, and `begun` says whether anybody has skied with this map yet.
export const newMap = (facts) => ({
  facts,
  born: 0, // when it was begun, in milliseconds, so that a map that has been thrown away does not come back
  land: bits(facts.grid.cols * facts.grid.rows),
  runs: bits(facts.bits),
  done: new Set(), // the names of whole runs
  places: new Set(), // their ids
  spots: new Set(),
  towns: new Set(), // the villages that somebody has skied into, see towns.js
  met: new Set(), // the keys of lifts whose lower end you have come to, and of those that you have ridden
  rode: new Set(),
  last: null,
  begun: false,
  told: 0, // the last quarter that was cheered
  ...{ sec: EVERY.run, sight: EVERY.land, near: new Set(), on: new Set() },
})
export const knows = (map, place) => place.of.some((id) => map.places.has(id))
export const placeAt = (map, x, z, within) => {
  let best = null
  for (const p of map.facts.places) {
    const d = hypot(p.x - x, p.z - z)
    if (d < within) [best, within] = [p, d]
  }
  return best
}
// Whether somebody has skied a run at `s` metres from its top.
export const been = (map, piece, s) => has(map.runs, piece.from + min(piece.n - 1, floor(s / BIT)))
// How much of something named has been skied, from 0 to 1.
export function covered(map, { pieces }) {
  let n = 0,
    all = 0
  for (const p of pieces) {
    all += p.n
    for (let i = 0; i < p.n; i++) n += has(map.runs, p.from + i)
  }
  return n / all
}
function open(map, place) {
  map.places.add(place.id)
  stamp(map.facts.grid, map.land, place.x, place.z, SEES.new)
}
// The day begins there, which nobody has to discover.
export function beginAt(map, place) {
  if (!knows(map, place)) open(map, place)
  map.last ||= placed(place)
}
export const placed = ({ id, name, x, z, yaw = 0 }) => ({ id, name, x, z, yaw })
// Something has let you out at `x` and `z`. `n` is the number of the lift, if it was one. The answer lists what is new, as `step` does.
export function arrive(map, { x, z, n }) {
  const all = [],
    lift = map.facts.lifts.find((l) => l.n === n),
    place = placeAt(map, x, z, 160),
    fresh = lift && !map.rode.has(lift.key)
  if (fresh) {
    map.rode.add(lift.key)
    map.met.add(lift.key)
  }
  if (place && !knows(map, place)) {
    open(map, place)
    all.push({ kind: 'place', place, lift })
  } else if (fresh) all.push({ kind: 'lift', lift })
  return [...all, ...quarter(map)]
}
// Looks round a skier, who is at `x` and `z`. `riding` is for whoever is carried, and `snow` for whoever has their skis on the snow or is
// only just off it. What is new comes back as a list of { kind }: a `place`, the `foot` of a lift, a `spot`, a whole `run` or a
// `share` of everything.
const NONE = []
export function step(map, { x, z, riding, snow }, dt) {
  const { facts } = map,
    events = []
  if ((map.sight += dt) >= EVERY.land) {
    map.sight = 0
    if (stamp(facts.grid, map.land, x, z, riding ? SEES.ride : SEES.ski)) map.fresh = true
    if (!riding) look(map, x, z, events)
  }
  if ((map.sec += dt) >= EVERY.run) {
    map.sec = 0
    if (snow) ski(map, x, z)
    else map.on.clear()
    whole(map, x, z, events)
  }
  return events.length ? [...events, ...quarter(map)] : NONE
}
function look(map, x, z, events) {
  const me = { x, z },
    { facts } = map
  for (const p of facts.places)
    if (far(p, me) < FOUND.place && !knows(map, p)) {
      open(map, p)
      events.push({ kind: 'place', place: p })
    }
  // A cable car lets people in at its top as well, but nobody is told there to ride it up.
  for (const l of facts.lifts)
    if (!map.met.has(l.key) && far(l.feet[0], me) < FOUND.foot) {
      map.met.add(l.key)
      // Whoever has been at its top already knows it.
      if (!l.place || !knows(map, l.place)) events.push({ kind: 'foot', lift: l })
    }
  for (const s of facts.spots)
    if (!map.spots.has(s.id) && far(s, me) < FOUND.spot) {
      map.spots.add(s.id)
      stamp(facts.grid, map.land, s.x, s.z, SEES.spot)
      events.push({ kind: 'spot', spot: s })
    }
}
function ski(map, x, z) {
  const { cells } = map.facts,
    [i, j] = [floor(x / APART), floor(z / APART)]
  map.on.clear()
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (const d of cells.get(`${i + a} ${j + b}`) || NONE) {
        if (hypot(d.x - x, d.z - z) > d.w + 6) continue
        const { piece } = d
        set(map.runs, piece.from + min(piece.n - 1, floor(d.s / BIT)))
        if (!piece.group || map.done.has(piece.name)) continue
        map.near.add(piece.group)
        // Until you come to its end you are still on it.
        if (d.s < piece.long - LAST) map.on.add(piece.group)
      }
}
// A run is whole once most of it has been skied, however many visits that took, and you have come out of it.
function whole(map, x, z, events) {
  for (const g of map.near) {
    if (map.on.has(g)) continue
    map.near.delete(g)
    if (covered(map, g) < DONE) continue
    map.done.add(g.name)
    events.push({ kind: 'run', run: g })
  }
}

/* ---------- how much there is ---------- */
// Every part as { have, of }, and `all` of them together from 0 to 1. Whatever nobody can get to is left out, and so is a part that a mountain
// has nothing of, such as the lifts of Everest. The corners between the runs are not asked for, or somebody who had skied everything would still have
// to look for the last few metres of forest.
const WORTH = { metres: 0.4, places: 0.18, lifts: 0.12, spots: 0.15, land: 0.15 }
export function share(map) {
  const { facts } = map,
    part = (list, f) => ({ have: list.filter(f).length, of: list.length }),
    places = part(facts.places.filter((p) => p.counts), (p) => knows(map, p)),
    lifts = part(facts.lifts.filter((l) => l.counts), (l) => map.rode.has(l.key)),
    // Nobody has to go to those that are far from the runs, beside a road in a valley.
    spots = part(facts.spots.filter((s) => !s.road), (s) => map.spots.has(s.id)),
    runs = part(facts.groups, (g) => map.done.has(g.name)),
    metres = { have: 0, of: 0 },
    land = { have: 0, of: ceil(facts.land * DONE) }
  for (const p of facts.pieces) {
    if (!p.counts) continue
    metres.of += p.long
    // One without a name is never whole by itself, so most of it is enough here.
    if (map.done.has(p.name) || (!p.group && covered(map, { pieces: [p] }) >= DONE)) metres.have += p.long
    else for (let i = 0; i < p.n; i++) metres.have += (has(map.runs, p.from + i) * p.long) / p.n
  }
  for (let i = 0; i < map.land.length; i++) for (let v = map.land[i] & facts.reached[i]; v; v &= v - 1) land.have++
  land.have = min(land.have, land.of)
  const parts = { metres, places, lifts, spots, land }
  let all = 0,
    worth = 0
  for (const k in WORTH)
    if (parts[k].of) {
      all += (WORTH[k] * parts[k].have) / parts[k].of
      worth += WORTH[k]
    }
  return { ...parts, runs, all: worth ? min(1, all / worth) : 0 }
}
// Nobody is told that it is all of it while something is left.
export const percent = (all) => (all > 0.9999 ? 100 : floor(all * 100))
function quarter(map) {
  const now = floor(percent(share(map).all) / 25)
  if (now <= map.told) return []
  map.told = now
  return [{ kind: 'share', percent: now * 25 }]
}

/* ---------- trains ---------- */
// The stations that a train goes to from the station `i`: those that you know, and along each line the next one that you do not, whose
// name nobody tells you. `known(station)` says which.
export function stops({ stations, sections }, i, known) {
  const found = new Set(stations[i].reach.filter((k) => known(stations[k]))),
    been = new Set([i]),
    next = [i],
    blind = []
  while (next.length) {
    const at = next.pop()
    for (const { from, to } of sections) {
      const k = from === at ? to : to === at ? from : -1
      if (k < 0 || been.has(k)) continue
      been.add(k)
      if (known(stations[k])) next.push(k)
      else blind.push({ i: k, blind: true })
    }
  }
  return [...[...found].map((k) => ({ i: k })), ...blind]
}

/* ---------- keeping it ---------- */
const pack = (b) => btoa(String.fromCharCode(...b)),
  unpack = (text, n) => {
    const b = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
    if (b.length !== n) throw new Error('it has another size')
    return b
  }
// The land on a map that has been kept, for whoever has not loaded the mountain.
export function landOf(kept) {
  try {
    return Uint8Array.from(atob(kept.land), (c) => c.charCodeAt(0))
  } catch {
    return new Uint8Array()
  }
}
// A map as something that JSON can hold, about 4 kB, and back.
export const save = (map, { all } = share(map)) => ({
  hash: map.facts.hash,
  born: map.born,
  land: pack(map.land),
  runs: pack(map.runs),
  ...Object.fromEntries(['done', 'places', 'spots', 'towns', 'met', 'rode'].map((k) => [k, [...map[k]]])),
  last: map.last,
  told: map.told,
  all: percent(all), // for whoever has not loaded the mountain
  part: all > 0.9999 ? 1 : floor(all * 1e4) / 1e4, // the same from 0 to 1, for the whole game, where one run is far less than a hundredth
})
// The mountain may have been surveyed again since then. Names of runs stay, a place is the nearest one to where it was, and only the bits
// of the runs go, because nobody knows any more what they stood for. Whatever is broken begins blank.
export function load(kept, facts) {
  const map = newMap(facts)
  if (!kept || typeof kept !== 'object') return map
  const list = (k) => (Array.isArray(kept[k]) ? kept[k].filter((v) => typeof v === 'string') : []),
    part = (f) => {
      try {
        f()
      } catch {}
    }
  part(() => (map.land = unpack(kept.land, map.land.length)))
  part(() => kept.hash === facts.hash && (map.runs = unpack(kept.runs, map.runs.length)))
  const done = list('done')
  for (const { name } of facts.groups) if (done.includes(name) || done.includes(were(facts.area, name))) map.done.add(name)
  for (const id of list('places')) {
    const at = where(id),
      p = facts.places.find((p) => p.of.includes(id)) || placeAt(map, at.x, at.z, 60)
    if (p) map.places.add(p.id)
  }
  for (const id of list('spots')) if (facts.spots.some((s) => s.id === id)) map.spots.add(id)
  for (const id of list('towns')) map.towns.add(id)
  for (const k of ['met', 'rode'])
    for (const key of list(k)) {
      const at = where(key),
        l = facts.lifts.find((l) => l.key === key) || facts.lifts.find((l) => key !== 'home' && far(where(l.key), at) < 60)
      if (l) map[k].add(l.key)
    }
  const { last } = kept
  if (last && [last.x, last.z, last.yaw].every(Number.isFinite) && typeof last.name === 'string' && placeAt(map, last.x, last.z, 400)) map.last = last
  map.told = Number.isInteger(kept.told) ? kept.told : 0
  map.born = Number.isFinite(kept.born) ? kept.born : 0
  map.begun = map.places.size > 0
  return map
}
// The same map may be open in two windows. Puts what the other one has found, which is a map as well, on this one.
export function join(map, other) {
  for (const k of ['land', 'runs']) for (let i = 0; i < map[k].length; i++) map[k][i] |= other[k][i]
  for (const k of ['done', 'places', 'spots', 'towns', 'met', 'rode']) for (const v of other[k]) map[k].add(v)
  map.told = max(map.told, other.told)
}
