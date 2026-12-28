// What can be seen in a photo. It only gets plain numbers: where the camera was, a list of what is about, and the ground, so that the
// tests can ask it as well as the game. challenges.js says what is wanted, and `meets` tells whether a photo has it.
//
// A camera is { eye: [x, y, z], matrix, fov, hour, sun, disc }, where `matrix` has the 16 numbers that bring a place in the world into the
// picture, `sun` points to the sun or to the moon at night, and `disc` is how much there is of it to see. A thing is
//   { kind, id, name, p: [x, y, z], tall }   `p` is the middle of it, and for a mountain its summit
// with whatever else is true of it, such as `speed`, `air`, `moving` or `taken`.
import { fill, PHOTO } from './text.js'

const { cos, hypot, max, min, PI, sin, tan } = Math
const clamp = (v, a, b) => max(a, min(b, v))

// How much of the height of the picture something has to fill before it counts.
const LEAST = { peak: 0.085, animal: 0.04, helicopter: 0.05, friend: 0.05, skier: 0.045, person: 0.07, chair: 0.05, cabin: 0.05, cable: 0.05, drag: 0.05, train: 0.05, spot: 0.05, village: 0 }
const EDGE = 0.92 // of the picture. What is cut off by its edge is not in it
export const DAWN = [6.6, 9.3],
  EVENING = [15.9, 17.7],
  NIGHT = [18.2, 6]

// Where a place is in the picture, from -1 to 1 across and up, and how deep in it, or null when it is behind the camera.
export function spot(m, [x, y, z]) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15]
  if (w <= 0.01) return null
  return { x: (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, y: (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, deep: w }
}
// Whether a house stands right in front of the camera, on the way to something that is far behind it. Those further on are small, and a
// village is made of them.
const CLOSE = 60
function walled([x, y, z], [a, b, c], house) {
  const D = hypot(a - x, b - y, c - z)
  for (let d = 0.5; d < min(CLOSE, D); d++) if (house?.(x + ((a - x) * d) / D, y + ((b - y) * d) / D, z + ((c - z) * d) / D)) return true
  return false
}
// Whether a summit can be seen. The ground is only known in steps, and the last of the mountain itself must not hide its top.
export function summit([x, y, z], [a, b, c], height) {
  const D = hypot(a - x, c - z)
  // The edge of the hill that you stand on may be only a few metres away.
  for (let d = 3; d < D - 150; d += max(min(20, 2 + d * 0.1), d * 0.02)) {
    const k = d / D
    if (height(x + (a - x) * k, z + (c - z) * k) > y + (b + 15 - y) * k) return false
  }
  return true
}
// Whether the way to something near is free. `solid(x, y, z)` says whether a house or a tree is at a point, and the last `own` metres of
// the way belong to the thing itself.
function free([x, y, z], [a, b, c], height, solid, own = 2) {
  const D = hypot(a - x, b - y, c - z),
    step = max(1.5, D / 90)
  for (let d = 1; d < D - own; d += step) {
    const k = d / D,
      [u, v, w] = [x + (a - x) * k, y + (b - y) * k, z + (c - z) * k]
    if (height(u, w) > v || solid?.(u, v, w)) return false
  }
  return true
}
// Whether the ground hides a direction, which is the way to the sun.
function open([x, y, z], [a, b, c], height) {
  for (let d = 3; d < 8000; d += max(min(20, 2 + d * 0.1), d * 0.03)) if (height(x + a * d, z + c * d) > y + b * d) return false
  return true
}
// What is in the picture, the biggest first. `world` has `height(x, z)` and `within(x, y, z, r, trees)`.
export function seen(camera, things, world) {
  const { eye, matrix, fov, sun, disc = 1, hour } = camera,
    half = tan((fov * PI) / 360),
    solid = world.within && ((x, y, z) => world.within(x, y, z, -0.25, true)),
    house = world.within && ((x, y, z) => world.within(x, y, z, -0.25, false)),
    all = []
  // Whether one place is in the picture with nothing in the way. The answer is where it is.
  const shows = (o, p) => {
    const at = spot(matrix, p)
    if (!at || Math.abs(at.x) > EDGE || Math.abs(at.y) > (o.kind === 'peak' ? 0.99 : EDGE)) return null
    const size = o.tall / (2 * at.deep * half),
      far = hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
    if (size < (LEAST[o.kind] ?? 0.05) || (o.most && far > o.most)) return null
    const there =
      o.kind === 'peak'
        ? summit(eye, p, world.height)
        : free(eye, p, world.height, ['chair', 'cabin', 'cable', 'train', 'drag', 'village'].includes(o.kind) ? null : solid, o.kind === 'spot' ? clamp(o.tall * 0.9, 2, 9) : 2) // the middle of a house is inside it
    return there && !((o.kind === 'peak' || o.kind === 'village') && walled(eye, p, house)) ? { size, x: at.x, y: at.y, far } : null
  }
  for (const o of things) {
    let at = shows(o, o.p)
    // Of a village it is enough to see one side.
    if (!at && o.wide) {
      const [dx, dz] = [o.p[0] - eye[0], o.p[2] - eye[2]],
        k = o.wide / (hypot(dx, dz) || 1)
      for (const s of [-0.5, 0.5, -1, 1]) at ??= shows(o, [o.p[0] - dz * k * s, o.p[1], o.p[2] + dx * k * s])
    }
    if (at) all.push({ ...o, ...at })
  }
  if (sun && disc > 0.3 && sun[1] > 0) {
    const up = sun.map((v, i) => eye[i] + v * 1000),
      at = spot(matrix, up),
      kind = hour > 18 || hour < 6.4 ? 'moon' : 'sun'
    if (at && Math.abs(at.x) < 1 && Math.abs(at.y) < 1 && open(eye, sun, world.height) && !walled(eye, up, house))
      all.push({ kind, id: kind, name: PHOTO.things[kind], size: 0.03, x: at.x, y: at.y, far: 1e9 })
  }
  return all.sort((a, b) => b.size - a.size)
}
// The painted mountains round the first place have no summit to look for. They stand all along one side, given as the way to it.
export function range(camera, yaw, height) {
  const { eye, matrix } = camera,
    way = [sin(yaw) * cos(0.1), sin(0.1), cos(yaw) * cos(0.1)],
    at = spot(matrix, way.map((v, i) => eye[i] + v * 1000))
  if (!at || Math.abs(at.x) > 0.7 || Math.abs(at.y) > EDGE) return false
  for (let d = 10; d < 400; d += 10) if (height(eye[0] + way[0] * d, eye[2] + way[2] * d) > eye[1] + 0.05 * d) return false
  return true
}

// Whether an hour lies between two others, which may have midnight between them.
export const during = (hour, [a, b]) => (a <= b ? hour >= a && hour <= b : hour >= a || hour <= b)
// Whether a photo has what is wanted. `photo` is { subjects, hour, eye }, and everything that `need` names has to be true of it:
//   peak    a mountain, or a list of them which must all be there
//   see     { kind, id, n, near, air, moving, speed, taken }: `n` things of a kind, and each of them has to be like that
//   sun, moon   either of them is in the picture
//   hour    [from, to]
//   from    { x, z, r }: where it has to be taken
export function meets(need, { subjects, hour, eye }) {
  const has = (kind, id) => subjects.some((o) => o.kind === kind && (id === undefined || o.id === id))
  if (need.hour && !during(hour, need.hour)) return false
  if (need.from && hypot(eye[0] - need.from.x, eye[2] - need.from.z) > need.from.r) return false
  if (need.peak && ![need.peak].flat().every((id) => has('peak', id))) return false
  if (need.range && !has('range')) return false
  if (need.sun && !has('sun')) return false
  if (need.moon && !has('moon')) return false
  if (need.see) {
    const { kind, id, n = 1, near = Infinity, air, moving, speed = 0, taken = 0 } = need.see,
      fit = subjects.filter(
        (o) =>
          [kind].flat().includes(o.kind) &&
          (id === undefined || [id].flat().includes(o.id)) &&
          o.far <= near &&
          (!air || o.air) &&
          (!moving || o.moving) &&
          (o.speed || 0) >= speed &&
          (o.taken || 0) >= taken,
      )
    if (fit.length < n) return false
  }
  return true
}

// The words for what is in a picture: every mountain once, and `3 ibex` for three of them. At most `most` of them.
export function names(subjects, most = 3) {
  const list = new Map()
  for (const o of subjects) {
    const key = o.kind === 'skier' ? 'skier' : o.name,
      had = list.get(key)
    if (had) had.n++
    else list.set(key, { n: 1, o })
  }
  return [...list.values()].slice(0, most).map(({ n, o }) => (n > 1 && (o.many || PHOTO.plural[o.kind]) ? fill(PHOTO.many, { n, things: o.many || PHOTO.plural[o.kind] }) : o.name)).map((text, i) => (i ? text.replace(/^(The|An?) /, (the) => the.toLowerCase()) : text))
}
