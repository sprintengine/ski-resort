// Makes the ridge at the top of a mountain as sharp as it is. The survey from space has a height every 30 m, so it turns a ridge that
// one can straddle into a round hill. This cuts one side of it into a wall with flutes of snow, makes the other side a steep slope, and leaves a
// narrow way along the top, where the ways down go. It changes the heights in the chunks and in far.bin, takes bare rock off the top in rock.bin,
// and writes into area.json where snow hangs over the wall, as `cornices`, which public/cornice.js draws. Run it with
//   node tools/ridge.js everest
// after the area has been made, and the same for k2. It works on what area.py has written, so it does not run a second time on the same files. `node tools/ridge.js everest
// <folder>` takes them from another folder.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { CELL, EDGE, SIDE, SIZE } from '../public/unpack.js'
import { openArea } from './open.js'

const { abs, ceil, exp, floor, hypot, max, min, PI, round, sin, sqrt } = Math
const RIDGES = {
  // From the Balcony over the South Summit to the top, and on along the North-East Ridge. The Kangshung Face is to the right of whoever
  // climbs up from the Balcony, and stays on that side all along.
  // `lips` are other edges that the wind builds snow over: here the one where the South Col breaks off to the Kangshung Face. The wall is to the right of each.
  everest: {
    lips: [[[5005, 1640], [5022, 1560], [5020, 1480], [5004, 1400], [5008, 1320], [5010, 1240], [4990, 1180], [4966, 1128]]],
    ...{ up: ['South Col Route', 82], from: 19, on: ['North Col Route', 60], top: [4186, -464], ski: ['South Col Route', 'Western Cwm', 'Khumbu Icefall'] },
  },
  // The survey makes a dome of the top, so there is only an edge on two sides of it, and what lies between them stays as it is: where the summit breaks off to
  // the West Face, and to the left of the way down to the Bottleneck, above the East Face. The walls are less high than the one of Everest.
  k2: {
    lips: [
      [[-1708, -3425], [-1712, -3385], [-1717, -3345], [-1723, -3314], [-1731, -3307], [-1738, -3300], [-1745, -3292], [-1764, -3284], [-1800, -3277], [-1850, -3276], [-1900, -3278]],
      [[-1290, -3108], [-1330, -3135], [-1395, -3172], [-1455, -3232], [-1510, -3288], [-1575, -3324], [-1635, -3352]],
    ],
    wall: [2.5, 24, 1.3],
    hang: 1.35, // times as far as on Everest
    // The wind also fills up the ground behind such an edge. Within `drift[1]` metres of `drift[0]` nothing changes, as people stand there, `drift[2]` metres from it the snow is
    // `drift[3]` lower than there, and from `drift[4]` to `drift[5]` the edge goes back to what the survey says.
    drift: [[-1720, -3290], 13, 19, 1.3, 32, 80],
  },
}
const LIP = 3.4, // metres from the middle of the way to the edge of the wall
  BACK = 2, // and to where the other side begins to fall away
  STEEP = [2.7, 28, 1.5], // how steep the wall is, for how many metres out from its edge, and how steep below that
  SLOPE = [0.85, 80, 0.5], // the same for the other side
  FADE = [120, 250], // metres out from which on the survey counts again, and where it counts alone
  ROOM = 5, // metres more on the back at the very top, for a few people to stand
  FILL = [25, 90], // the same for the snow that fills up a dip of the ridge
  CLEAR = [18, 36], // metres from the way down that have no bare rock, and from which on it is as the satellite saw it
  ALONG = 24, // metres along the ridge from which a place takes its height
  DIP = 5, // metres down to the lowest place before a summit on the way down, at most
  ENDS = 90, // metres at both ends over which the ridge becomes what it was
  FLUTE = { deep: 5, wide: 11 } // metres
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// Smooth noise from -1 to 1 along a line, and over a plane.
const wave = (s) => 0.5 * sin(s / 7.3) + 0.3 * sin(s / 3.1 + 2) + 0.2 * sin(s / 17.7 + 4)
const patchy = (x, z) => sin(x / 13 + 2 * sin(z / 31)) * sin(z / 17 + 1.7 * sin(x / 23)) + 0.5 * sin(x / 5.1 + z / 7.7)

const [id, folder] = process.argv.slice(2),
  set = RIDGES[id],
  WALL = set?.wall || STEEP
if (!set) throw new Error(`No ridge is known for ${id}`)
const { about, read } = await openArea(id, folder),
  to = fileURLToPath(new URL(`../public/${id}/`, import.meta.url)),
  { west, north } = about
if (about.cornices) throw new Error('This has been done already. Make the area again first, or name a folder with what area.py has written.')

/* ---------- the files ---------- */
const open = (name) => {
  const b = zlib.inflateSync(read(name))
  return { name, b, v: new DataView(b.buffer, b.byteOffset, b.length) }
}
const wide = (b, v) => (v >> 1) ^ -(v & 1)
// The heights in a file, `w` by `h` of them from byte `at` on, as they are kept there, and back. See `heights` in public/unpack.js.
function unroll({ b }, at, w, h) {
  const q = new Int32Array(w * h),
    n = w * h
  for (let i = 0; i < n; i++) {
    const c = i % w,
      r = i >= w
    q[i] = (c ? q[i - 1] : 0) + (r ? q[i - w] : 0) - (c && r ? q[i - w - 1] : 0) + wide(b, b[at + i] | (b[at + n + i] << 8))
  }
  return q
}
function roll({ b }, at, w, h, q) {
  const n = w * h
  for (let i = 0; i < n; i++) {
    const c = i % w,
      r = i >= w,
      d = q[i] - ((c ? q[i - 1] : 0) + (r ? q[i - w] : 0) - (c && r ? q[i - w - 1] : 0)),
      v = d >= 0 ? d * 2 : -d * 2 - 1
    if (v > 65535) throw new Error('A step is too high to be kept')
    b[at + i] = v & 255
    b[at + n + i] = v >> 8
  }
}
const save = ({ name, b }) => fs.writeFileSync(path.join(to, name), zlib.deflateSync(b, { level: 9 }))

/* ---------- the line of the ridge ---------- */
const down = (name, n) => about.downs.find((d) => d.name === name).points.slice(0, n),
  raw = set.top ? [...down(...set.up).reverse(), set.top, ...down(...set.on)].map(([x, z]) => [x, z]) : [],
  crest = []
let zero = 0
if (set.top) {
  // Without its small bends, and with a point every 4 m.
  const soft = raw.map((_, i) => [0, 1].map((k) => (raw[max(0, i - 1)][k] + 2 * raw[i][k] + raw[min(raw.length - 1, i + 1)][k]) / 4))
  // What waves along the ridge is counted from the point `from`, so that more of it below that changes nothing above.
  for (let i = 1; i <= set.from; i++) zero += hypot(soft[i][0] - soft[i - 1][0], soft[i][1] - soft[i - 1][1])
  zero += hypot(raw[set.from + 1][0] - raw[set.from][0], raw[set.from + 1][1] - raw[set.from][1]) / 4
  let left = zero % 4
  for (let i = 1; i < soft.length; i++) {
    const [a, b] = [soft[i - 1], soft[i]],
      long = hypot(b[0] - a[0], b[1] - a[1])
    for (; left < long; left += 4) crest.push({ x: a[0] + ((b[0] - a[0]) * left) / long, z: a[1] + ((b[1] - a[1]) * left) / long })
    left -= long
  }
}
const summit = crest.length // so many of them are the ridge over the top, and the others are lips
for (const lip of set.lips) {
  const from = crest.length
  let left = 0
  for (let i = 1; i < lip.length; i++) {
    const [a, b] = [lip[i - 1], lip[i]],
      long = hypot(b[0] - a[0], b[1] - a[1])
    for (; left < long; left += 4) crest.push({ x: a[0] + ((b[0] - a[0]) * left) / long, z: a[1] + ((b[1] - a[1]) * left) / long, from, flat: true })
    left -= long
  }
  for (let i = from; i < crest.length; i++) crest[i].to = crest.length - 1
}
const chunks = new Map()
for (const { x, z } of crest)
  for (let c = floor((x - FADE[1] - 20 - west) / SIZE); c <= floor((x + FADE[1] + 20 - west) / SIZE); c++)
    for (let r = floor((z - FADE[1] - 20 - north) / SIZE); r <= floor((z + FADE[1] + 20 - north) / SIZE); r++) {
      const key = `${c}_${r}`
      if (chunks.has(key)) continue
      const f = open(`${key}.bin`),
        W = f.v.getUint16(4, true)
      chunks.set(key, { ...f, W, x0: west + c * SIZE - EDGE * CELL, z0: north + r * SIZE - EDGE * CELL, low: f.v.getFloat32(8, true), step: f.v.getFloat32(12, true), q: unroll(f, 32, W, W) })
    }
const survey = (x, z) => {
  const k = chunks.get(`${floor((x - west) / SIZE)}_${floor((z - north) / SIZE)}`),
    [u, v] = [(x - k.x0) / CELL, (z - k.z0) / CELL],
    i = floor(v) * k.W + floor(u),
    [s, t] = [u % 1, v % 1]
  return k.low + k.step * ((k.q[i] * (1 - s) + k.q[i + 1] * s) * (1 - t) + (k.q[i + k.W] * (1 - s) + k.q[i + k.W + 1] * s) * t)
}
crest.forEach((p, i) => {
  const { from = 0, to = summit - 1 } = p,
    [a, b] = [crest[max(from, i - 2)], crest[min(to, i + 2)]],
    l = hypot(b.x - a.x, b.z - a.z)
  // To the right of whoever goes along it.
  Object.assign(p, { back: BACK + ROOM * (1 - smooth(6, 26, (set.top ? hypot(p.x - set.top[0], p.z - set.top[1]) : Infinity))), y: survey(p.x, p.z), rx: -(b.z - a.z) / l, rz: (b.x - a.x) / l, s: (i - floor(zero / 4)) * 4 + from * 100, end: smooth(0, ENDS, (i - from) * 4) * smooth(0, ENDS, (to - i) * 4) })
})

// How much snow lies more than the survey says round the top of a dome, to make its edge of it.
const filled = (x, z, y) => {
  if (!set.drift) return 0
  const [[tx, tz], from, full, less, on, gone] = set.drift,
    d = hypot(x - tx, z - tz)
  return max(0, survey(tx, tz) - less - 0.06 * max(0, d - full) - y) * smooth(from, full, d) * (1 - smooth(on, gone, d))
}
for (const p of crest) p.y += p.lift = p.flat ? filled(p.x, p.z, p.y) * p.end : 0

// The way down goes over the South Summit, and the dip before it is about ten metres deep. The survey makes it far deeper, because it takes the sharp ridge there for a
// low one, and nobody who comes down on skis would get out of it again. So it is filled up to a little below what comes after it.
{
  const lift = crest.map((p) => p.y),
    end = set.top ? crest.reduce((a, p, i) => (p.y > crest[a].y ? i : a), 0) : 0 // the top, which no lip is higher than
  // `up` goes from the Balcony to the top, so whoever skis down comes from there.
  for (let i = 1, most = lift[0]; i < end; i++) {
    most = max(most, crest[i].y)
    lift[i] = max(crest[i].y, most - DIP)
  }
  // Without corners where it begins and ends.
  crest.forEach((p, i) => {
    let sum = 0
    for (let k = -4; k <= 4; k++) sum += lift[min(crest.length - 1, max(0, i + k))] - crest[min(crest.length - 1, max(0, i + k))].y
    p.more = sum / 9
  })
  for (const p of crest) {
    p.y += p.more
    p.lift += p.more
  }
}

/* ---------- the shape ---------- */
const fall = (out, [steep, long, below]) => (out <= 0 ? 0 : min(out, long) * steep + max(0, out - long) * below)
// How the ground lies at a place: how far out from the line, negative on the back, how far along it, and how much of a ridge it is.
function beside(x, z) {
  let off = Infinity,
    p = null
  for (const c of crest) {
    const d = hypot(x - c.x, z - c.z)
    if (d < off) [off, p] = [d, c]
  }
  const side = (x - p.x) * p.rx + (z - p.z) * p.rz,
    lengthwise = (x - p.x) * p.rz - (z - p.z) * p.rx
  return { off, side, s: p.s + max(-2, min(2, lengthwise)), end: p.end, lift: p.lift, flat: p.flat }
}
// Further down, where the way bends and people come faster, the edge is further from it.
const edgeAt = (s) => LIP + 4 * (1 - smooth(60, 150, s)) + 1.3 * wave(s)
function shaped(x, z, y) {
  const at = beside(x, z)
  if (at.off > FADE[1] || !at.end) return y
  const face = at.side > 0
  if (at.flat && !face) return y + filled(x, z, y) * at.end * (1 - smooth(8, 26, at.off))
  let most = -Infinity
  // Whatever is highest of all that falls away from the points of the ridge near by, so that nothing jumps where the nearest point changes.
  for (const c of crest) {
    if (abs(c.s - at.s) > ALONG) continue
    const d = hypot(x - c.x, z - c.z)
    most = max(most, c.y - fall(d - (face ? edgeAt(at.s) : c.back), face ? WALL : SLOPE))
  }
  // Gullies between ribs of snow, straight down the wall.
  const out = at.off - edgeAt(at.s)
  if (face && out > 0) {
    const t = at.s / FLUTE.wide + 0.35 * wave(at.s * 0.6)
    most -= FLUTE.deep * (1 - sqrt(abs(sin(PI * t)))) * smooth(0, 9, out) * (1 - smooth(70, 150, out)) * (0.7 + 0.5 * wave(at.s * 1.9))
  }
  const more = max(0, most - y) * smooth(0, 1.5, at.lift) * (1 - smooth(...FILL, at.off)) // where the ridge has been filled up
  return y + (min(0, most - y) + more) * at.end * (1 - smooth(...FADE, at.off))
}

/* ---------- into the files ---------- */
let most = 0
for (const k of chunks.values()) {
  let any = false
  const next = k.q.slice()
  for (let i = 0; i < k.q.length; i++) {
    const y = k.low + k.q[i] * k.step,
      to = shaped(k.x0 + (i % k.W) * CELL, k.z0 + floor(i / k.W) * CELL, y),
      q = round((to - k.low) / k.step)
    most = max(most, y - to)
    if (q === k.q[i]) continue
    next[i] = q
    any = true
  }
  if (!any) continue
  roll(k, 32, k.W, k.W, next)
  save(k)
}
const far = open('far.bin'),
  [w, h] = [far.v.getUint16(8, true), far.v.getUint16(10, true)],
  [x0, z0, cell, low, step] = [0, 1, 2, 3, 4].map((k) => far.v.getFloat32(12 + k * 4, true)),
  Q = unroll(far, 64, w, h)
for (let i = 0; i < Q.length; i++) {
  const [x, z] = [x0 + (i % w) * cell, z0 + floor(i / w) * cell]
  if (crest.some((c) => abs(c.x - x) < FADE[1] && abs(c.z - z) < FADE[1])) Q[i] = round((shaped(x, z, low + Q[i] * step) - low) / step)
}
roll(far, 64, w, h, Q)
save(far)
// The wall is snow with patches of rock, and there is none on the way along the top. The satellite took the shade of the wall for more rock.
const rock = open('rock.bin'),
  [rw, rh] = [rock.v.getUint16(8, true), rock.v.getUint16(10, true)],
  [rx, rz, rc] = [0, 1, 2].map((k) => rock.v.getFloat32(12 + k * 4, true))
for (let i = 0; i < rw * rh; i++) {
  const [x, z] = [rx + (i % rw) * rc, rz + floor(i / rw) * rc]
  if (!crest.some((c) => abs(c.x - x) < 170 && abs(c.z - z) < 170)) continue
  const { off, side, end, flat } = beside(x, z),
    keep = flat && side <= 0 ? 1 : side > 0 ? max(smooth(100, 165, off), smooth(26, 40, off) * smooth(0.25, 0.8, patchy(x, z))) : smooth(18, 34, off)
  rock.b[64 + i] = round(rock.b[64 + i] * (1 - end * (1 - keep)))
}
// The real way down is snow from the top to the foot of the icefall in the season that people ski it, and so it is here, `CLEAR` metres to each side of it.
const ways = (set.ski || []).flatMap((n) => about.downs.find((d) => d.name === n).points)
const clear = new Map(), // how far each dot of the map is from the way, where that is near
  wideOf = ceil(CLEAR[1] / rc)
for (const [px, pz] of ways) {
  const [c, r] = [round((px - rx) / rc), round((pz - rz) / rc)]
  for (let j = max(0, r - wideOf); j <= min(rh - 1, r + wideOf); j++)
    for (let i = max(0, c - wideOf); i <= min(rw - 1, c + wideOf); i++) {
      const k = j * rw + i
      clear.set(k, min(clear.get(k) ?? Infinity, hypot(rx + i * rc - px, rz + j * rc - pz)))
    }
}
for (const [k, off] of clear) rock.b[64 + k] = round(rock.b[64 + k] * smooth(...CLEAR, off))
save(rock)

/* ---------- the snow that hangs over ---------- */
// The wind builds it out from the edge in pieces, and some of them have broken off. Each is how far it hangs out in metres, and then x and z of
// each point of the edge.
const cornices = []
let piece = null
for (const c of crest) {
  const out = c.end < 0.6 ? 0 : max(0, 2.6 + 2.6 * wave(c.s * 0.55 + 11) + 0.8 * wave(c.s * 1.7)) * (set.hang || 1)
  if (out < 1.1 || (piece && c.s - piece.s > 4)) {
    piece = null
    continue
  }
  const e = edgeAt(c.s)
  if (!piece) cornices.push((piece = []))
  piece.s = c.s
  piece.push([+(c.x + c.rx * e).toFixed(1), +(c.z + c.rz * e).toFixed(1), +out.toFixed(1)])
}
const text = JSON.parse(read('area.json'))
text.cornices = cornices.filter((p) => p.length > 2)
fs.writeFileSync(path.join(to, 'area.json'), JSON.stringify(text))
console.log(`${crest.length * 4} m of ridge, cut down by up to ${most.toFixed(0)} m, with ${text.cornices.length} cornices`)
