// The worker for a place that is too big to load at once. It fetches the ground in pieces of 512 m, unpacks them, and works
// out everything that the painter needs to know about each one, so that the page only has to pass it on.
import { area } from './areas.js'
import { brush, coarse, drifts, half, horizon, range } from './maps.js'
import { CELL, drawn } from './world.js'
import { atlas, inside as covers, readVillage, solids, town } from './houses.js'
import { glaze } from './glaze.js'
import { crevasses } from './crevasse.js'
import { BANK, lay, paved, readRoads, traced } from './roads.js'
import { byPiece, mark, readStreams } from './streams.js'
import { COVER, inflate, nearest, trace, unpack, unpackFar, unpackFine, unpackRock } from './unpack.js'
import { press } from './apron.js'
import { cleared, level, trodden } from './ropeway.js'
import { tread } from './tow.js'
import { comb } from './yards.js'
import { floored, near as close, shape } from './parks.js'
const N = 256, // heights along one side of a piece
  PAD = 4, // and how many more there are on every side, from its neighbours
  W = N + 2 * PAD,
  LONG = N * CELL,
  here = area(),
  { west, north, data } = here,
  from = new URL(data, import.meta.url)
const WOOD = 0.4 // the part of the trees that is drawn where they stand at random, which makes a wood as thick as it is on the first mountain. An area may say its own
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const get = async (name) => {
  const r = await fetch(new URL(name, from))
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`${name}: ${r.status}`)
  return r.arrayBuffer()
}
// Which points of which runs, and which points of the roads, lie in a piece or beside it. What is beside it shapes the heights that it
// shares with the next piece, so both of them have to know.
const beside = new Map(),
  streets = new Map()
let lines = []
function each(x, z, R, put) {
  for (const c of new Set([x - R, x + R].map((x) => Math.floor((x - west) / LONG))))
    for (const r of new Set([z - R, z + R].map((z) => Math.floor((z - north) / LONG)))) put(`${c}_${r}`)
}
const keep = (map, key, ...what) => (map.get(key) || map.set(key, []).get(key)).push(...what)
function index(roads) {
  const edge = PAD * CELL + BANK
  lines.forEach((p, r) => {
    for (let i = 3; i < p.length - 3; i += 3) each(p[i], p[i + 1], p[i + 2] + edge, (key) => keep(beside, key, r, i))
  })
  for (const p of roads)
    for (let i = 0; i < p.length; i += 4) each(p[i], p[i + 2], p[i + 3] + edge, (key) => keep(streets, key, p.subarray(i, i + 4)))
}
// The same picture at half the size, for as many sizes as are asked for.
function smaller(d, n, sizes) {
  const out = []
  for (let k = 0; k < sizes; k++) {
    const m = n / 2,
      e = new Uint8Array(m * m * 4)
    for (let y = 0; y < m; y++)
      for (let x = 0; x < m; x++)
        for (let j = 0; j < 4; j++) {
          const i = (y * 2 * n + x * 2) * 4 + j
          e[(y * m + x) * 4 + j] = (d[i] + d[i + 4] + d[i + n * 4] + d[i + n * 4 + 4] + 2) >> 2
        }
    out.push(e)
    d = e
    n = m
  }
  return out
}
// A number that makes a tree differ from the others, from where it stands.
const chance = (x, z) => {
  const v = Math.sin(x * 12.99 + z * 78.23) * 43758.5
  return v - Math.floor(v)
}
let wet = new Map() // the streams, by the piece that they touch
let lived = null // where the villages are
let cracks = crevasses() // of the glaciers
let built = null // the houses of the whole valley, by the piece that they touch
// Where the lifts and the stations stand: the snow that is level for them, what throws a shadow, and where no tree may be.
let stands = { pads: [], boxes: [], clear: [], tows: [], ways: [], yards: [] }
function piece(key, { H: heights, trees }) {
  const [c, r] = key.split('_').map(Number),
    x0 = west + c * LONG,
    z0 = north + r * LONG,
    H = new Float32Array(N * N),
    ground = new Uint8Array(N * N * 4),
    M = new Uint8Array(N * N),
    lane = new Uint16Array(N * N),
    best = new Float32Array(N * N).fill(99),
    by = (o, r) => o.x > x0 - r && o.z > z0 - r && o.x < x0 + LONG + r && o.z < z0 + LONG + r,
    pads = stands.pads.filter((p) => by(p, 60))
  const near = beside.get(key) || [],
    roads = streets.get(key) || [],
    lifted = new Float32Array(N * N), // how much higher the snow is on a road than it was
    street = new Uint8Array(N * N),
    beyond = new Float32Array(N * N).fill(99) // how far a place is from the edge of a road
  // A run goes over a road, and the level ground of a station does as well. The edge that is shared with the next piece is the same in
  // both of them.
  if (roads.length) {
    const kept = new Float32Array(W * W),
      was = heights.slice()
    for (let k = 0; k < near.length; k += 2) {
      const p = lines[near[k]],
        i = near[k + 1],
        x = (p[i] - x0) / CELL + PAD,
        z = (p[i + 1] - z0) / CELL + PAD,
        R = p[i + 2] / CELL
      for (let b = Math.max(0, Math.ceil(z - R)); b <= Math.min(W - 1, z + R); b++)
        for (let a = Math.max(0, Math.ceil(x - R)); a <= Math.min(W - 1, x + R); a++)
          kept[b * W + a] = Math.max(kept[b * W + a], 1 - ss(p[i + 2] - 4, p[i + 2], Math.hypot(a - x, b - z) * CELL))
    }
    lay(heights, W, CELL, x0 - PAD * CELL, z0 - PAD * CELL, roads, kept)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) lifted[j * N + i] = heights[(j + PAD) * W + i + PAD] - was[(j + PAD) * W + i + PAD]
  }
  if (pads.length)
    for (let i = 0; i < heights.length; i++)
      heights[i] = level(pads, x0 + ((i % W) - PAD) * CELL, z0 + (Math.floor(i / W) - PAD) * CELL, heights[i])
  const gaps = cracks.any && cracks.carve(heights, W, CELL, x0 - PAD * CELL, z0 - PAD * CELL)
  // The track of a drag lift is combed like a run, and goes up to its stations on ramps.
  const parks = (map.parks || []).filter((p) => close(p, x0 + LONG / 2, z0 + LONG / 2, LONG / 2 + 20))
  // So is the snow round a discovery.
  const pressed = press(stands.aprons, heights, W, CELL, x0 - PAD * CELL, z0 - PAD * CELL)
  const towed = tread(stands.tows, heights, W, CELL, x0 - PAD * CELL, z0 - PAD * CELL)
  shape(parks, heights, W, CELL, x0 - PAD * CELL, z0 - PAD * CELL)
  for (let k = 0; k < near.length; k += 2) {
    const p = lines[near[k]],
      i = near[k + 1],
      x = (p[i] - x0) / CELL,
      z = (p[i + 1] - z0) / CELL,
      wide = p[i + 2],
      R = (wide + 4) / CELL,
      tx = p[i + 3] - p[i - 3],
      tz = p[i + 4] - p[i - 2],
      l = Math.hypot(tx, tz)
    for (let b = Math.max(0, Math.ceil(z - R)); b <= Math.min(N - 1, z + R); b++)
      for (let a = Math.max(0, Math.ceil(x - R)); a <= Math.min(N - 1, x + R); a++) {
        const u = (a - x) * CELL,
          v = (b - z) * CELL
        if (Math.abs(u * tx + v * tz) > l * (l * 0.6 + CELL * 0.5)) continue
        const across = (u * tz - v * tx) / l,
          id = b * N + a
        if (Math.abs(across) >= best[id]) continue
        best[id] = Math.abs(across)
        lane[id] = half(across)
        M[id] = 255 * (1 - ss(wide - 1, wide + 2, best[id]))
      }
  }
  // Where it goes over a run, the ridges of the run stay.
  for (const { id: k, across, firm } of [...pressed, ...towed]) {
    const i = (k % W) - PAD,
      j = Math.floor(k / W) - PAD,
      id = j * N + i
    if (i < 0 || j < 0 || i >= N || j >= N || M[id] >= 255 * firm) continue
    M[id] = 255 * firm
    lane[id] = half(across)
  }
  // A snow park is combed from side to side, whatever runs through it.
  const parked = (x, z) => {
    for (const p of parks) {
      const f = floored(p, x, z)
      if (f) return f
    }
    return null
  }
  for (let id = 0; parks.length && id < M.length; id++) {
    const f = parked(x0 + (id % N) * CELL, z0 + Math.floor(id / N) * CELL)
    if (!f || 255 * f.firm < M[id]) continue
    M[id] = 255 * f.firm
    lane[id] = half(f.across)
  }
  // The snow of a road is as firm as that of a run. How far a place is from the middle of the road, and on which side, is written down in
  // the same picture, but only where no run is.
  roads.forEach(([x, , z, w], n) => {
    const u = (x - x0) / CELL,
      v = (z - z0) / CELL,
      R = (w + 3) / CELL,
      // The next point of the same road, or the last one, says which way it goes.
      by = [roads[n + 1], roads[n - 1]].find((q) => q && Math.hypot(q[0] - x, q[2] - z) < 2) || [x, 0, z + 1],
      l = (by === roads[n - 1] ? -1 : 1) * (Math.hypot(by[0] - x, by[2] - z) || 1)
    for (let b = Math.max(0, Math.ceil(v - R)); b <= Math.min(N - 1, v + R); b++)
      for (let a = Math.max(0, Math.ceil(u - R)); a <= Math.min(N - 1, u + R); a++) {
        const id = b * N + a,
          d = Math.hypot(a - u, b - v) * CELL
        if (d - w >= beyond[id]) continue
        beyond[id] = d - w
        if (M[id] > 100) continue
        street[id] = 255 * paved(w, d)
        // It stops at the edge, or the trodden snow beside a road would have the ridges of a run.
        lane[id] = half(clamp((((a - u) * (by[2] - z) - (b - v) * (by[0] - x)) * CELL) / l, -w, w))
      }
  })
  // So is the snow in and round a station, and where people wait. There are no ruts in it, so it is written down as far from the middle.
  for (let id = 0; pads.length && id < M.length; id++) {
    const firm = M[id] > 100 ? 0 : 255 * trodden(pads, x0 + (id % N) * CELL, z0 + Math.floor(id / N) * CELL)
    if (firm <= street[id]) continue
    street[id] = firm
    lane[id] = half(5)
  }
  for (let id = 0; id < M.length; id++) M[id] = Math.max(M[id], street[id])
  const e = 4 / CELL // the hollows of the ground are measured over 4 m
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = (j + PAD) * W + i + PAD,
        id = j * N + i,
        h = heights[k],
        u = (heights[k - 1] - heights[k + 1]) / (2 * CELL),
        v = (heights[k - W] - heights[k + W]) / (2 * CELL),
        l = 1 / Math.hypot(u, 1, v)
      H[id] = h
      ground[id * 4] = u * l * 127 + 128
      ground[id * 4 + 1] = v * l * 127 + 128
      ground[id * 4 + 2] = clamp(
        127.5 + 90 * (h - (heights[k - e] + heights[k + e] + heights[k - e * W] + heights[k + e * W]) / 4),
        0,
        255,
      )
      ground[id * 4 + 3] = M[id]
    }
  // Between the houses of a village it is trodden down as well. What is steep there stays as it is, or a cliff would turn into a run, and so
  // do the streams, which is why this comes into the picture and not into M until they are drawn.
  const yards = lived.at(x0 + LONG / 2, z0 + LONG / 2),
    trod = yards.length ? new Uint8Array(N * N) : null
  for (const y of yards)
    for (let b = Math.max(0, Math.ceil((y.z - y.r - z0) / CELL)); b <= Math.min(N - 1, (y.z + y.r - z0) / CELL); b++)
      for (let a = Math.max(0, Math.ceil((y.x - y.r - x0) / CELL)); a <= Math.min(N - 1, (y.x + y.r - x0) / CELL); a++) {
        const id = b * N + a,
          [u, v] = [ground[id * 4] - 128, ground[id * 4 + 1] - 128]
        trod[id] = Math.max(trod[id], 255 * lived.firm(x0 + a * CELL, z0 + b * CELL, [y]) * (1 - ss(0.5, 0.65, Math.hypot(u, v) / 127)))
      }
  // What the machines comb beside the runs keeps clear of the streams in the same way.
  const combed = comb(stands, N, CELL, x0, z0, (id) => {
      const [u, v] = [ground[id * 4] - 128, ground[id * 4 + 1] - 128].map((v) => v / 127)
      return Math.hypot(u, v) / Math.sqrt(Math.max(0.01, 1 - u * u - v * v))
    }),
    dryLane = (trod || combed.size) && wet.has(key) && lane.slice()
  // Snow lies over the streams wherever something crosses them, and where people wait.
  if (wet.has(key)) {
    const dry = stands.clear.filter((c) => by(c, c.r))
    mark(lane, half, H, N, CELL, x0, z0, wet.get(key), (id, x, z) => !M[id] && !cleared(dry, x, z))
  }
  if (trod)
    for (let id = 0; id < M.length; id++)
      if (trod[id] > M[id] && !(dryLane && dryLane[id] !== lane[id])) ground[id * 4 + 3] = M[id] = trod[id]
  for (const [id, { firm, across }] of combed) {
    if (255 * firm <= M[id] || street[id] > 100 || (dryLane && dryLane[id] !== lane[id])) continue
    ground[id * 4 + 3] = M[id] = 255 * firm
    if (firm > 0.5) lane[id] = half(across)
  }
  // What casts the shadows: the ground, with the trees and the buildings on it.
  const tall = H.slice(),
    many = Math.round((trees.length / 5) * (map.wood ?? WOOD)),
    stand = [], // six numbers for each tree: where it stands, how tall it is, a number of its own, and whether it is bare
    clear = stands.clear.filter((c) => by(c, c.r))
  const raise = (a, b, y) => {
    if (a >= 0 && b >= 0 && a < N && b < N) tall[b * N + a] = Math.max(tall[b * N + a], y)
  }
  for (let i = 0; i < many; i++) {
    const [x, y, z, h, bare] = trees.subarray(i * 5, i * 5 + 5)
    const id = clamp(Math.round((z - z0) / CELL), 0, N - 1) * N + clamp(Math.round((x - x0) / CELL), 0, N - 1)
    if (beyond[id] < 1.2 || cleared(clear, x, z) || parked(x, z)) continue
    stand.push(x, level(pads, x, z, y + lifted[id]) - 0.3, z, h, chance(x, z), bare)
    raise(Math.round((x - x0) / CELL), Math.round((z - z0) / CELL), y + h * 0.8)
  }
  // A house at the edge of a piece stands on the next one too.
  for (const b of built.at(x0, z0)) {
    const u = (b.x - x0) / CELL,
      v = (b.z - z0) / CELL,
      R = b.reach / CELL
    for (let j = Math.ceil(v - R); j <= v + R; j++)
      for (let i = Math.ceil(u - R); i <= u + R; i++) if (covers(b, x0 + i * CELL, z0 + j * CELL)) raise(i, j, b.top)
  }
  for (const { x, z, w, d, a, top } of stands.boxes.filter((b) => by(b, 20)))
    for (let u = -w / 2; u <= w / 2; u++)
      for (let v = -d / 2; v <= d / 2; v++)
        raise(
          Math.round((x + u * Math.cos(a) + v * Math.sin(a) - x0) / CELL),
          Math.round((z - u * Math.sin(a) + v * Math.cos(a) - z0) / CELL),
          top,
        )
  const track = new Uint8Array(N * N * 4)
  for (let i = 0; i < track.length; i += 4) {
    track[i] = 128
    track[i + 3] = street[i / 4]
  }
  // Where it freezes: on the steep parts of the runs, on the roads, round the stations and between the houses. It is in the same picture.
  const I = new Uint8Array(N * N)
  for (let id = 0; id < I.length; id++) {
    if (!M[id] || (parks.length && parked(x0 + (id % N) * CELL, z0 + Math.floor(id / N) * CELL))) continue // nobody lets a jump freeze
    const [i, j] = [id % N, Math.floor(id / N)],
      k = (j + PAD) * W + i + PAD,
      slope = Math.hypot(heights[k - e] - heights[k + e], heights[k - e * W] - heights[k + e * W]) / 8,
      walked = Math.max(street[id], trod ? trod[id] : 0) >= M[id]
    track[id * 4 + 2] = I[id] = 255 * glaze(x0 + i * CELL, z0 + j * CELL, slope, walked ? 0 : M[id] / 255, walked ? M[id] / 255 : 0)
  }
  // The wall of a crevasse is blue ice in the picture, and the bluer the deeper it is. Beside it only what is steep is blue. Nobody has to know that who skis there, so it is not in `I`.
  if (gaps)
    for (const [k, down] of gaps) {
      const [i, j] = [(k % W) - PAD, Math.floor(k / W) - PAD]
      if (i >= 0 && j >= 0 && i < N && j < N && !M[j * N + i]) track[(j * N + i) * 4 + 2] = 128 + 127 * Math.min(1, down / 12)
    }
  return {
    key,
    H,
    M,
    I,
    R: street,
    trees: new Float32Array(stand),
    pictures: { tall, lane, ground: [ground, ...smaller(ground, N, 6)], track: [track, ...smaller(track, N, 3)] },
  }
}
// The map has one more row of pieces all round it. They have no trees and no houses, and their ground goes on from the last of the
// survey in the shape of the coarse map.
let farAt = null,
  map = null // area.json, which has come before any piece is asked for
const inside = (key) => nearest(map, ...key.split('_').map(Number)).join('_')
function beyond(key, { H: last }) {
  const [c, r, a, b] = `${key}_${inside(key)}`.split('_').map(Number),
    H = new Float32Array(W * W)
  for (let j = 0; j < W; j++)
    for (let i = 0; i < W; i++) {
      const x = c * N + i - PAD,
        z = r * N + j - PAD,
        u = clamp(x, a * N, a * N + N - 1),
        v = clamp(z, b * N, b * N + N - 1)
      H[j * W + i] =
        farAt(west + x * CELL, north + z * CELL) -
        farAt(west + u * CELL, north + v * CELL) +
        last[(v - b * N + PAD) * W + u - a * N + PAD]
    }
  return { H, trees: new Float32Array(0), houses: [] }
}
const buffers = (o) => (ArrayBuffer.isView(o) ? [o.buffer] : o && typeof o === 'object' ? Object.values(o).flatMap(buffers) : [])

// The far mountains, on two coarse maps: the valley, and the land round it. Each has its heights, and a picture that says which
// way they slope and where forest grows.
function distant({ w, h, x, z, cell, H, cover }) {
  const slopes = new Uint8Array(w * h * 4)
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++) {
      const u = (H[j * w + Math.max(0, k - 1)] - H[j * w + Math.min(w - 1, k + 1)]) / (2 * cell),
        v = (H[Math.max(0, j - 1) * w + k] - H[Math.min(h - 1, j + 1) * w + k]) / (2 * cell),
        l = 1 / Math.hypot(u, 1, v)
      slopes.set([u * l * 127 + 128, v * l * 127 + 128, cover[i] === COVER.forest ? 255 : 0, 255], i * 4)
    }
  return { w, h, x, z, cell, H, slopes }
}
async function begin() {
  const files = ['area.json', 'far.bin', 'village.bin', 'ways.json', 'roads.bin', 'water.bin', 'parks.json', ...(here.seen ? ['rock.bin', 'horizon.bin'] : [])],
    [json, bytes, homes, ways, paths, water, parks, seen, round] = await Promise.all(files.map(get)),
    read = (data) => JSON.parse(new TextDecoder().decode(data)),
    roads = paths ? (await readRoads(paths)).roads.map((r) => traced(r)) : [],
    about = (map = read(json))
  load() // what is asked for already can come while the rest is worked out
  about.ways = ways ? read(ways) : undefined // the page can do without it, but less well
  about.parks = parks ? read(parks) : []
  lines = about.runs.map((r) => trace(r.points))
  index(roads)
  cracks = crevasses(about.crevasses)
  if (water) wet = byPiece(await readStreams(water), LONG, west, north)
  const village = await readVillage(homes)
  lived = town(village.houses, LONG, west, north)
  built = atlas(village.houses.flatMap(solids), LONG, (b) => b.reach, west, north)
  const maps = await unpackFar(bytes),
    far = [maps.near, maps.rim].map(distant),
    pictures = { drifts: drifts(), range: round ? horizon(await inflate(round)) : range(), brush: brush() },
    first = {
      about,
      village,
      lines: lines.map((l) => l.slice()),
      downs: (about.downs || []).map((r) => trace(r.points)),
      roads: roads.map((r) => r.slice()),
      far,
      rock: seen && (await unpackRock(seen)),
      pictures,
      drawn: drawn(),
    }
  farAt = coarse(far.map((m) => ({ ...m, H: m.H.slice() }))) // the page is given the other copy
  postMessage({ first }, buffers([first.lines, first.downs, first.roads, far, pictures]))
  load() // what was asked for in the meantime
  work()
}

// The page sends the pieces that it needs, the nearest first, and then the ones that it may need soon. A new list takes the
// place of the last one.
const packed = new Map(), // pieces as they came, by name, or the promise of one
  AT_ONCE = 8,
  KEEP = 60
let need = [],
  soon = [],
  working = false,
  busy = '',
  loading = 0
function load() {
  if (!map) return // nothing is known of the place yet
  for (const key of [...need, ...soon]) {
    if (loading >= AT_ONCE) return
    if (packed.has(key)) continue
    loading++
    packed.set(
      key,
      get(`${inside(key)}.bin`)
        .catch(() => (setTimeout(() => (packed.delete(key), load(), work()), 1000), undefined)) // the network may come back
        .then((b) => {
          loading--
          if (b !== undefined) packed.set(key, b)
          load()
          work()
          return b
        }),
    )
  }
}
async function work() {
  if (working || !farAt) return
  working = true
  for (;;) {
    const key = need.find((k) => packed.has(k) && !packed.get(k)?.then)
    if (!key) break
    need = need.filter((k) => k !== key)
    busy = key
    const bytes = packed.get(key)
    if (bytes) {
      const real = inside(key),
        came = await unpack(bytes, ...real.split('_').map(Number), here),
        p = piece(key, real === key ? came : beyond(key, came))
      postMessage({ piece: p }, buffers(p))
    } else postMessage({ missing: key })
    // Whatever has not been asked for lately is let go.
    for (const k of packed.keys()) {
      if (packed.size <= KEEP) break
      if (!need.includes(k) && !soon.includes(k) && !packed.get(k)?.then) packed.delete(k)
    }
  }
  busy = ''
  working = false
}
onmessage = ({ data: m }) => {
  // The finer map of a famous mountain is only for the look of it, so it can come late or not at all.
  if (m.fine)
    return get('fine.bin')
      .then((b) => b && unpackFine(b))
      .then((fine) => fine && (delete fine.H, postMessage({ fine }, [fine.T.buffer])))
      .catch(() => {})
  if (m.stands) return (stands = m.stands) // it comes before the first list
  // Before there is a game, pieces are only fetched. They are worked out later, once the stands are known.
  if (m.ahead) return (soon = m.ahead), load()
  soon = m.soon
  need = m.need.filter((k) => k !== busy)
  load()
  work()
}
begin().catch((e) => postMessage({ failed: String(e) }))
