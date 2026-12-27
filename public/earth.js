// The shape of the globe that you choose a mountain from: where every stroke of paint goes on it. The mountains are many times as high as
// they really are, because on a true globe nobody could feel them with a finger. There are two of everything in the Alps: a few peaks
// that can be seen from far away, and the real land, which takes their place as you come near. This runs in a worker, as carve.js
// does, and globe.js does the painting. The land and its heights are in globe.json, see tools/globe.py.
import { AREAS } from './areas.js'

const RADIUS = 6371000,
  MOST = 6000, // metres that the biggest number in the maps stands for
  HIGHER = 24, // how many times as high as they are the real Alps stand
  ISLE = 0.036 // the radius of the island that is on no map
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
  rad = (d) => (d * Math.PI) / 180
let seed = 5
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  any = (l) => l[(rnd() * l.length) | 0]

// Places on a ball with a radius of 1. North is up, and the meridian of Greenwich faces you.
export const spot = (lon, lat) => {
  const l = rad(lon),
    p = rad(lat)
  return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]
}
export const lonLat = ([x, y, z]) => [(Math.atan2(x, z) * 180) / Math.PI, (Math.asin(clamp(y / Math.hypot(x, y, z), -1, 1)) * 180) / Math.PI]
// The ways to the east and to the north there.
export const compass = (lon, lat) => {
  const l = rad(lon),
    p = rad(lat)
  return { east: [Math.cos(l), 0, -Math.sin(l)], north: [-Math.sin(p) * Math.sin(l), Math.cos(p), -Math.sin(p) * Math.cos(l)] }
}
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1
    return a.map((v) => v / l)
  }

// Reads a map: how much of a spot is land, and how many metres high it is there.
export function chart({ cols, rows, heights, west = -180, east = 180, south = -90, north = 90 }) {
  const raw = Uint8Array.from(atob(heights), (c) => c.charCodeAt(0)),
    round = east - west === 360,
    high = Float32Array.from(raw, (v) => (v / 255) ** 2 * MOST),
    land = Float32Array.from(raw, (v) => (v ? 1 : 0)),
    look = (G) => (lon, lat) => {
      const u = ((lon - west) / (east - west)) * cols - 0.5,
        v = clamp(((north - lat) / (north - south)) * rows - 0.5, 0, rows - 1.001),
        i = Math.floor(u),
        j = v | 0,
        at = (c, r) => G[r * cols + (round ? (c + cols) % cols : clamp(c, 0, cols - 1))]
      return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j)
    }
  // The same without its detail. That is what tells a valley from a ridge, and which way the shore runs.
  const blur = (G, n) => {
    let from = G
    for (let pass = 0; pass < 2; pass++)
      for (const down of [false, true]) {
        const to = new Float32Array(from.length)
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            let sum = 0
            for (let d = -n; d <= n; d++)
              sum += down ? from[clamp(r + d, 0, rows - 1) * cols + c] : from[r * cols + (round ? (c + d + cols) % cols : clamp(c + d, 0, cols - 1))]
            to[r * cols + c] = sum / (2 * n + 1)
          }
        from = to
      }
    return from
  }
  // The great mountains stand out from the valleys more than they do in nature, and every little hump is left out.
  const smooth = blur(high, 1),
    wide = blur(high, 5)
  return {
    ...{ high: look(high), land: look(land), shore: look(blur(land, 2)) },
    bold: look(smooth.map((v, i) => Math.max(0, v * 0.72 + high[i] * 0.28 + (smooth[i] - wide[i]) * 0.9))),
    each: (f) => {
      const out = new Uint8Array(cols * rows * 4)
      for (let r = 0, i = 0; r < rows; r++)
        for (let c = 0; c < cols; c++, i++) {
          // The first row of a picture is the lowest one.
          const [lon, lat] = [west + ((c + 0.5) / cols) * (east - west), north - ((r + 0.5) / rows) * (north - south)]
          out.set([...f(lon, lat).map((v) => v * 255), 255], ((rows - 1 - r) * cols + c) * 4)
        }
      return { data: out, cols, rows }
    },
  }
}

// What is known of each stroke, and how many numbers that takes. `at` is a place on the ball and how far it stands above it, `dir` is half of the
// stroke and how much the spot belongs to the real Alps, `size` is its length, its breadth, a number of its own and how much it covers, and
// `n` is the way that the ground faces. The corners of a surface have the same.
export const PARTS = { at: 4, dir: 4, size: 4, n: 3, paint: 3 }
function pot() {
  const all = Object.fromEntries(Object.keys(PARTS).map((k) => [k, []]))
  let count = 0
  return {
    add(at, up, { dir = [0, 0, 0], alps = 0, size = [0, 0, 0.5, 1], n = at, paint }) {
      all.at.push(at[0], at[1], at[2], up)
      all.dir.push(dir[0], dir[1], dir[2], alps)
      all.size.push(...size)
      all.n.push(...n)
      all.paint.push(...paint)
      return count++
    },
    done: (index) => ({ count, index: index && Uint32Array.from(index), ...Object.fromEntries(Object.entries(all).map(([k, l]) => [k, Float32Array.from(l)])) }),
  }
}

const SEA = ['#2b2f86', '#25266f', '#343f9c', '#20205f', '#2f3790', '#3b4dac'].map(hex),
  SHALLOW = ['#5672c4', '#6a8bd0', '#4a5fb8'].map(hex),
  SNOW = ['#fff0dd', '#f6e4e2', '#ffe9cf', '#ece0f0'].map(hex),
  FIELDS = ['#8fa698', '#7d988f', '#a3b09a', '#6f8c8c', '#b3b498'].map(hex),
  SAND = ['#d9b08c', '#c99a80', '#e2bd98', '#bd8c7c'].map(hex),
  WOODS = ['#5b8a7c', '#4c7a78', '#6d9a80', '#437072'].map(hex),
  ROCK = ['#8d6b8e', '#6a5490', '#a9788c', '#57488c', '#b98a94'].map(hex),
  FOREST = ['#4f7480', '#3c5a78', '#5f7f86', '#446a72'].map(hex),
  CLOUD = ['#efe6f6', '#d9cdee', '#fff0e2', '#c9bce6'].map(hex),
  FRONTIER = hex('#7a3f78')

// The colour of low land in winter. Nobody skis in the deserts, so it only has to look like the earth from far away.
function country(lon, lat, high) {
  const north = Math.abs(lat) + (rnd() - 0.5) * 9,
    dry =
      ss(13, 19, lat) * ss(37, 30, lat) * ss(-19, -14, lon) * ss(78, 66, lon) + // the Sahara and Arabia
      ss(34, 38, lat) * ss(50, 45, lat) * ss(52, 58, lon) * ss(116, 106, lon) +
      ss(-17, -21, lat) * ss(-33, -29, lat) * ss(113, 118, lon) * ss(150, 143, lon) +
      0.8 * ss(24, 29, lat) * ss(41, 36, lat) * ss(-119, -115, lon) * ss(-98, -106, lon)
  if (lat < -62 || north > (lon > -25 && lon < 40 ? 62 : 54) || high > 3300) return any(SNOW)
  if (rnd() < dry) return any(SAND)
  return any(north < 27 ? WOODS : rnd() < 0.24 ? WOODS : FIELDS)
}

// The whole earth, as it is seen from far away.
function world(map, peaks, home, alpine) {
  const over = pot(),
    peak = pot(),
    corners = pot(),
    isle = spot(...home),
    land = (lon, lat, p) => Math.max(map.land(lon, lat), ss(ISLE, ISLE * 0.8, Math.acos(clamp(dot(p, isle), -1, 1))))
  const swirl = (lon, lat) => Math.sin(lon * 0.075 + 1.7 * Math.sin(lat * 0.09)) * 0.7 + Math.sin(lat * 0.16 + lon * 0.05) * 0.5
  for (const [many, long, broad, alpha] of [
    [11000, 0.085, 0.024, 0.96],
    [34000, 0.04, 0.0115, 0.94],
    [26000, 0.022, 0.0058, 0.92],
  ])
    for (let k = 0; k < many; k++) {
      // Spread evenly over the ball, but in no order, so that no stroke always lies over its neighbour.
      const c = (k * 7919) % many,
        y = 1 - (2 * (c + 0.5)) / many,
        a = c * 2.399963 + rnd() * 0.5,
        p = unit([Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)]),
        [lon, lat] = lonLat(p)
      if (lat < -78 && long < 0.05) continue
      const on = land(lon, lat, p) > 0.5,
        fine = long < 0.03,
        shore = map.shore(lon, lat),
        coast = shore > 0.06 && shore < 0.94
      // The finest strokes are for the shores and for the land. The open sea has the broad ones.
      if (fine && !coast && !on && rnd() > 0.12) continue
      const { east, north } = compass(lon, lat),
        e = 0.7,
        su = map.shore(lon + e, lat) - map.shore(lon - e, lat),
        sv = map.shore(lon, lat + e) - map.shore(lon, lat - e),
        flow = swirl(lon, lat) + (rnd() - 0.5) * 0.5
      // Beside a shore the strokes run along it, or they would cross it.
      const way = coast ? unit(plus(east.map((v) => v * -sv), north, su)) : plus(east.map((v) => v * Math.cos(flow)), north, Math.sin(flow)),
        size = long * (0.65 + 0.7 * rnd()) * (coast ? 0.5 : 1),
        high = map.high(lon, lat)
      if (coast && long > 0.05) continue
      const paint = on
        ? high > 1300 && rnd() < 0.6
          ? any(rnd() < 0.5 ? SNOW : ROCK)
          : country(lon, lat, high)
        : shore > 0.1 && rnd() < 0.75
          ? any(SHALLOW)
          : any(SEA)
      over.add(p, on ? 0.0016 : 0, {
        dir: way.map((v) => (v * size) / 2),
        size: [size, broad * (0.7 + 0.6 * rnd()) * (coast ? 0.7 : 1), rnd(), alpha],
        alps: alpine(lon, lat),
        paint,
      })
    }

  // A mountain is a stone with a few sides, and paint that runs down them.
  const index = []
  function mountain(lon, lat, high, wide, much, green) {
    const up = spot(lon, lat),
      { east, north } = compass(lon, lat),
      alps = alpine(lon, lat),
      sides = 7,
      turn = rnd() * 6,
      foot = Array.from({ length: sides }, (_, i) => {
        const a = turn + ((i + (rnd() - 0.5) * 0.5) / sides) * 2 * Math.PI,
          r = wide * (0.8 + 0.45 * rnd())
        return plus(plus(up, east, Math.cos(a) * r), north, Math.sin(a) * r)
      }),
      lean = plus(plus(up.map((v) => v * (1 + high)), east, (rnd() - 0.5) * wide * 0.5), north, (rnd() - 0.5) * wide * 0.5),
      put = (p) => {
        const l = Math.hypot(...p)
        return [p.map((v) => v / l), l - 1]
      }
    foot.forEach((a, i) => {
      const b = foot[(i + 1) % sides],
        n = unit(cross(plus(b, a, -1), plus(lean, a, -1))),
        face = dot(n, up) < 0 ? n.map((v) => -v) : n,
        shade = any(ROCK)
      const [k] = [a, b, lean].map((p) => peak.add(...put(p), { n: face, paint: p === lean ? SNOW[0] : shade, alps }))
      index.push(k, k + 1, k + 2)
      for (let j = 0; j < much; j++) {
        const t = 1 - Math.sqrt(1 - rnd() * 0.94), // more of them at the foot, where there is more to cover
          u = rnd(),
          at = plus(a.map((v, i) => mix(v, b[i], u)), lean, 0),
          p = at.map((v, i) => mix(v, lean[i], t)),
          down = unit(plus(lean, at, -1)),
          size = mix(high, wide, 0.3) * (0.35 + 0.3 * rnd()) * mix(1, 0.6, t),
          low = t < 0.26 + 0.14 * rnd()
        corners.add(...put(plus(p, face, 0.0004)), {
          dir: down.map((v) => (v * size) / 2),
          size: [size, wide * (0.2 + 0.16 * rnd()) * mix(1, 0.55, t), rnd(), 0.94],
          n: unit(plus(face, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.3)),
          paint: low ? any(green && rnd() < 0.7 ? FOREST : ROCK) : any(rnd() < 0.2 ? ROCK : SNOW),
          alps,
        })
      }
    })
  }
  for (let i = 0; i < peaks.length; i += 3) {
    const [lon, lat, high] = [peaks[i] / 10, peaks[i + 1] / 10, peaks[i + 2] * 10],
      ours = AREAS.some((a) => a.data && Math.acos(clamp(dot(spot(...a.globe), spot(lon, lat)), -1, 1)) < 0.11),
      tall = ours ? 0.06 + 0.075 * ss(1200, 4500, high) : 0.025 + 0.075 * ss(1000, 6500, high)
    mountain(lon, lat, tall * (0.85 + 0.3 * rnd()), (ours ? 0.0145 : 0.021) * (0.85 + 0.4 * rnd()), ours ? 6 : 3, Math.abs(lat) > 25)
  }
  // The island has one mountain that everybody can see, and two small ones beside it.
  mountain(home[0], home[1], 0.13, 0.027, 18, true)
  mountain(home[0] - 1.6, home[1] - 0.6, 0.055, 0.016, 9, true)
  mountain(home[0] + 1.5, home[1] - 0.7, 0.045, 0.015, 9, true)
  // What can be seen between the strokes.
  const base = map.each((lon, lat) => (land(lon, lat, spot(lon, lat)) > 0.5 ? country(lon, lat, map.high(lon, lat)) : any(SEA)).map((v) => v * 0.82))
  return { base, strokes: over.done(), stones: peak.done(index), peaks: corners.done() }
}

// The real Alps, for when you have come near.
function real(map, box, borders, alpine) {
  const { west, east, south, north } = box,
    [COLS, ROWS] = [300, 200],
    under = pot(),
    over = pot(),
    index = [],
    up = (lon, lat) => (map.bold(lon, lat) / RADIUS) * HIGHER,
    ground = (lon, lat) => {
      const e = 0.016,
        k = Math.cos(rad(lat)),
        d = rad(e) * 2,
        u = (up(lon - e / k, lat) - up(lon + e / k, lat)) / d,
        v = (up(lon, lat - e) - up(lon, lat + e)) / d,
        p = spot(lon, lat),
        way = compass(lon, lat)
      return { p, way, u, v, steep: Math.hypot(u, v), n: unit(plus(plus(p, way.east, u), way.north, v)), alps: alpine(lon, lat) }
    }
  const colour = (lon, lat, high, g) => {
    if (map.land(lon, lat) < 0.5) return any(rnd() < 0.5 ? SHALLOW : SEA)
    const line = 1150 + (rnd() - 0.5) * 500
    if (high > line) return g.steep > 1.1 && rnd() < 0.4 ? any(ROCK) : any(SNOW)
    if (high > 520 + rnd() * 250) return any(rnd() < 0.75 ? FOREST : SNOW)
    return any(rnd() < 0.16 ? SNOW : rnd() < 0.2 ? FOREST : FIELDS)
  }
  for (let j = 0; j <= ROWS; j++)
    for (let i = 0; i <= COLS; i++) {
      const lon = mix(west, east, i / COLS),
        lat = mix(north, south, j / ROWS),
        g = ground(lon, lat),
        high = map.high(lon, lat),
        k = under.add(g.p, up(lon, lat) + 0.0002, { ...g, paint: map.land(lon, lat) < 0.5 ? SEA[2] : high > 1200 ? SNOW[1] : FIELDS[1] })
      if (i < COLS && j < ROWS) index.push(k, k + COLS + 1, k + 1, k + 1, k + COLS + 1, k + COLS + 2)
    }
  for (const l of borders)
    for (let i = 2; i < l.length; i += 2) {
      const [a, b, c, d] = l.slice(i - 2, i + 2).map((v) => v / 100),
        [p, q] = [spot(a, b), spot(c, d)].map((p, i) => p.map((v) => v * (1 + (i ? up(c, d) : up(a, b)) + 0.0006))),
        [lon, lat] = [(a + c) / 2, (b + d) / 2],
        way = plus(q, p, -1),
        size = Math.hypot(...way) * 1.1
      over.add(spot(lon, lat), (up(a, b) + up(c, d)) / 2 + 0.0006, {
        dir: unit(way).map((v) => (v * size) / 2),
        size: [size, 0.00034, 0.5, 0.5],
        n: spot(lon, lat),
        paint: FRONTIER,
        alps: alpine(lon, lat),
      })
    }
  // The finest strokes come last, because a phone leaves some of them out.
  for (const [n, long, broad, alpha] of [
    [100, 0.0052, 0.0015, 0.95],
    [195, 0.0026, 0.0007, 0.92],
    [185, 0.0016, 0.00042, 0.92],
  ]) {
    const cols = Math.round(n * 1.55)
    for (let k = 0, all = n * cols; k < all; k++) {
      const c = (k * 7919) % all,
        lon = mix(west, east, ((c % cols) + rnd()) / cols),
        lat = mix(north, south, (Math.floor(c / cols) + rnd()) / n),
        g = ground(lon, lat)
      if (g.alps < 0.02) continue
      const wet = map.land(lon, lat) < 0.5,
        high = map.high(lon, lat),
        flat = g.steep < 0.2,
        a = (rnd() - 0.5) * (flat ? 0.35 : 0.7),
        // Paint runs down the slopes, and along the valleys and over the water it lies level.
        [x, y] = flat ? [1, 0.25 * Math.sin(lon * 3)] : [g.u, g.v],
        l = Math.hypot(x, y),
        [s, t] = [(x * Math.cos(a) - y * Math.sin(a)) / l, (x * Math.sin(a) + y * Math.cos(a)) / l],
        fall = flat ? 0 : -(s * g.u + t * g.v),
        size = long * (0.6 + 0.7 * rnd()) * mix(1, 0.75, ss(0.6, 1.6, g.steep))
      over.add(g.p, up(lon, lat) + 0.0002, {
        ...g,
        dir: unit(plus(plus(g.p.map((v) => v * fall), g.way.east, s), g.way.north, t)).map((v) => (v * size) / 2),
        size: [size, broad * (0.7 + 0.6 * rnd()), rnd(), alpha],
        paint: wet ? any(rnd() < 0.6 ? SHALLOW : SEA) : colour(lon, lat, high, g),
      })
    }
  }
  // Clouds lie round it, where the land has not been painted finely.
  const clouds = pot()
  for (let k = 0; k < 12000; k++) {
    const u = rnd() * 2 - 1,
      v = rnd() * 2 - 1,
      far = Math.max(Math.abs(u), Math.abs(v)) * 1.7,
      lon = (west + east) / 2 + (u * 1.7 * (east - west)) / 2,
      lat = (south + north) / 2 + (v * 1.7 * (north - south)) / 2,
      heap = 0.5 + 0.5 * Math.sin(lon * 2.1 + 2 * Math.sin(lat * 1.7)) * Math.sin(lat * 2.6 + lon)
    if (far < 0.84 + 0.16 * heap) continue
    const p = spot(lon, lat),
      { east: e, north: n } = compass(lon, lat),
      a = (rnd() - 0.5) * 0.9,
      size = 0.005 + 0.005 * rnd(),
      puff = rnd()
    clouds.add(p, 0.002 + 0.009 * heap * puff, {
      dir: plus(e.map((v) => v * Math.cos(a)), n, Math.sin(a)).map((v) => (v * size) / 2),
      size: [size, 0.0026 + 0.0018 * rnd(), rnd(), 0.5 + 0.4 * ss(0.9, 1.2, far)],
      n: unit(plus(plus(p, e, (rnd() - 0.5) * 1.1), n, (rnd() - 0.5) * 1.1)),
      paint: any(CLOUD),
      alps: 1,
    })
  }
  return { land: under.done(index), brush: over.done(), clouds: clouds.done(), high: up }
}

export function earth({ world: all, alps, peaks, borders }) {
  const { west, east, south, north } = alps,
    // The real Alps have no edge: they go over into the rest of the globe.
    alpine = (lon, lat) => ss(west, west + 1.6, lon) * ss(east, east - 1.6, lon) * ss(south, south + 0.9, lat) * ss(north, north - 0.9, lat),
    home = AREAS.find((a) => !a.data).globe,
    near = chart(alps),
    { high, ...rest } = real(near, alps, borders, alpine)
  return {
    parts: { ...world(chart(all), peaks, home, alpine), ...rest },
    // How far each mountain that you can choose stands above the ball.
    places: AREAS.filter((a) => !a.hidden).map(({ id, globe }) => ({ id, up: alpine(...globe) ? high(...globe) : 0 })),
  }
}
async function answer() {
  const r = await fetch('globe.json')
  if (!r.ok) throw new Error(`globe.json ${r.status}`)
  const made = earth(await r.json())
  postMessage(
    made,
    Object.values(made.parts).flatMap((p) => Object.values(p).flatMap((v) => v?.buffer || [])),
  )
}
// The page hears nothing of a promise that fails in here, so it has to be told.
if (globalThis.WorkerGlobalScope) onmessage = () => answer().catch((e) => postMessage({ failed: e.message }))
