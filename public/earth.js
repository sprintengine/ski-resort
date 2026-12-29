// The heights of the globe that you choose a mountain from, made ready for the painter, which is globe.js. They are the real ones, of every
// mountain on earth, but squared: one that is twice as high as another stands four times as high here. So the plains and the valleys lie flat,
// and the great mountains tower over them. This runs in a worker, as carve.js does. The maps are in the folder globe, see tools/globe.py.

export const TALL = 4000 // metres that stand one unit high. How long a unit is, globe.js says.
export const STEEP = 80 // a slope of so many units for each radius of the earth is half of the most that can be told
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  rad = (d) => (d * Math.PI) / 180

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
// How far something of that height stands out of the ball, in units.
export const squared = (metres) => (metres / TALL) ** 2

// The numbers of half length that a graphics card reads, for everything from 0 up to 64.
export function half(v) {
  if (v < 2 ** -24) return 0
  const e = Math.max(-14, Math.floor(Math.log2(v)))
  return e === -14 && v < 2 ** -14 ? Math.round(v * 2 ** 24) : ((e + 15) << 10) + Math.round((v / 2 ** e - 1) * 1024)
}
const FINE = 4096,
  HALVES = Uint16Array.from({ length: FINE * 8 + 1 }, (_, i) => half((i / FINE) ** 2))

// `pixels` is a picture of heights, in four bytes for each cell: three times the root of the height, and how much of the cell is land. What comes out
// are the squared heights, and for each cell its slopes to the east and to the north, how much of it is land, and how near a frontier runs.
// Both are there in smaller and smaller sizes as well, for whoever looks from far away.
export function relief({ cols, rows, west, east, south, north, most }, pixels, borders = []) {
  const round = east - west === 360,
    many = cols * rows,
    top = squared(most),
    raw = new Float32Array(many),
    up = new Float32Array(many),
    about = new Uint8Array(many * 4)
  for (let i = 0; i < many; i++) raw[i] = pixels[i * 4] / 255
  // A height has only 255 steps, which would look like terraces. So each cell leans a little on its neighbours.
  for (let r = 0, i = 0; r < rows; r++) {
    const over = r ? -cols : 0,
      under = r < rows - 1 ? cols : 0
    for (let c = 0; c < cols; c++, i++) {
      const left = c ? -1 : round ? cols - 1 : 0,
        right = c < cols - 1 ? 1 : round ? 1 - cols : 0,
        v = raw[i] * 0.5 + (raw[i + left] + raw[i + right] + raw[i + over] + raw[i + under]) * 0.125
      up[i] = v * v * v * v * top
    }
  }
  const down = (0.5 * rows) / rad(north - south)
  for (let r = 0, i = 0; r < rows; r++) {
    const over = r ? -cols : 0,
      under = r < rows - 1 ? cols : 0,
      across = (0.5 * cols) / rad(east - west) / Math.max(0.05, Math.cos(rad(north - ((r + 0.5) / rows) * (north - south))))
    for (let c = 0; c < cols; c++, i++) {
      const left = c ? -1 : round ? cols - 1 : 0,
        right = c < cols - 1 ? 1 : round ? 1 - cols : 0,
        u = (up[i + right] - up[i + left]) * across,
        v = (up[i + over] - up[i + under]) * down
      about[i * 4] = 127.5 + (127.5 * u) / (STEEP + Math.abs(u))
      about[i * 4 + 1] = 127.5 + (127.5 * v) / (STEEP + Math.abs(v))
      about[i * 4 + 2] = clamp((pixels[i * 4 + 3] - 128) * 2.01, 0, 255)
    }
  }
  const wide = 2.2
  for (const l of borders)
    for (let k = 2; k < l.length; k += 2) {
      const [a, b, c, d] = [l[k - 2], l[k - 1], l[k], l[k + 1]].map((v, j) => (j % 2 ? ((north - v / 100) / (north - south)) * rows : ((v / 100 - west) / (east - west)) * cols) - 0.5),
        long = (c - a) ** 2 + (d - b) ** 2 || 1
      for (let y = Math.max(0, Math.ceil(Math.min(b, d) - wide)); y <= Math.min(rows - 1, Math.max(b, d) + wide); y++)
        for (let x = Math.max(0, Math.ceil(Math.min(a, c) - wide)); x <= Math.min(cols - 1, Math.max(a, c) + wide); x++) {
          const t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / long, 0, 1),
            i = (y * cols + x) * 4 + 3
          about[i] = Math.max(about[i], 255 * clamp(1 - Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) / wide, 0, 1))
        }
    }
  const heights = [],
    abouts = []
  for (let [w, h, high, all] = [cols, rows, up, about]; ; ) {
    heights.push({ width: w, height: h, data: Uint16Array.from(high, (v) => HALVES[(Math.sqrt(v) * FINE + 0.5) | 0]) })
    abouts.push({ width: w, height: h, data: all })
    if (w === 1 && h === 1) break
    ;[w, h, high, all] = smaller(w, h, high, all)
  }
  return { heights, abouts }
}
function smaller(w, h, high, all) {
  const [W, H] = [Math.max(1, w >> 1), Math.max(1, h >> 1)],
    up = new Float32Array(W * H),
    about = new Uint8Array(W * H * 4)
  for (let r = 0, i = 0; r < H; r++)
    for (let c = 0; c < W; c++, i++) {
      const a = Math.min(h - 1, 2 * r) * w + Math.min(w - 1, 2 * c),
        right = 2 * c + 1 < w ? 1 : 0,
        under = 2 * r + 1 < h ? w : 0,
        b = a + right,
        d = a + under,
        e = d + right
      up[i] = (high[a] + high[b] + high[d] + high[e]) / 4
      for (let k = 0; k < 4; k++) about[i * 4 + k] = (all[a * 4 + k] + all[b * 4 + k] + all[d * 4 + k] + all[e * 4 + k] + 2) >> 2
    }
  return [W, H, up, about]
}

// How far a place is from a finer map, in degrees. On the map that is nothing.
export function away([lon, lat], { west, east, south, north }) {
  const out = (v, low, high) => Math.max(low - v, v - high, 0),
    turn = (west + east) / 2 - lon,
    near = lon + 360 * Math.round(turn / 360) // the short way round
  return Math.hypot(out(near, west, east) * Math.cos(rad(lat)), out(lat, south, north))
}

let known = null // globe.json
async function get(name, priority = 'high') {
  const r = await fetch(`globe/${name}`, { priority })
  if (!r.ok) throw new Error(`${name} ${r.status}`)
  return r
}
async function read(name, priority) {
  const map = known.maps[name],
    picture = await createImageBitmap(await (await get(`${name}.webp`, priority)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
    c = new OffscreenCanvas(map.cols, map.rows).getContext('2d', { willReadFrequently: true })
  c.drawImage(picture, 0, 0)
  picture.close()
  return { ...map, ...relief(map, c.getImageData(0, 0, map.cols, map.rows).data, known.borders[name]) }
}
const data = (made) => made.flatMap(({ heights, abouts }) => [...heights, ...abouts].map((m) => m.data.buffer))
// The first question is where somebody looks, as `at`, and the answer has the map of the world and the finer one there. After that each `name`
// asks for one more of the finer maps.
async function answer({ at, name }) {
  if (name) {
    const map = await read(name, 'low')
    return postMessage({ name, map }, data([map]))
  }
  known = await (await get('globe.json')).json()
  const { maps, places } = known,
    now = Object.keys(maps).filter((k) => k === 'world' || away(at, maps[k]) === 0),
    made = await Promise.all(now.map((k) => read(k)))
  postMessage({ boxes: maps, places, maps: Object.fromEntries(now.map((k, i) => [k, made[i]])) }, data(made))
}
// The page hears nothing of a promise that fails in here, so it has to be told.
if (globalThis.WorkerGlobalScope) onmessage = ({ data }) => answer(data).catch((e) => postMessage({ failed: e.message, name: data.name }))
