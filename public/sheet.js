// The sheet of paper that a map of explorer mode is painted on, as two small pictures for the model in relief.js: which land has been
// seen, and which runs have been skied. They lie as the block of the model does, so a `turned` mountain is turned here.
import * as THREE from 'three'
import { AREAS } from './areas.js'

const FINE = 512, // dots from one side to the other in the picture of the runs
  EDGE = 0.3, // how much of the way the wet edge is wide while something is painted
  PART = 0.55, // how strong a run is that has been skied, but not all of it
  { ceil, floor, hypot, max, min, round } = Math
const smooth = (v) => ((v = max(0, min(1, v))), v * v * (3 - 2 * v))
const picture = (data, w, h) => {
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}
// `id` is the mountain, and `cols` is how many cells its sheet has from west to east, as in explore.js.
export function sheet(id, cols = 128) {
  const { x: x0, z: z0, size, wide = size, turned } = AREAS.find((a) => a.id === id).model,
    rows = round((size / wide) * cols),
    cell = wide / cols,
    fine = round((size / wide) * FINE),
    land = new Uint8Array(cols * rows),
    ink = new Uint8Array(FINE * fine),
    was = { land: new Uint8Array(cols * rows), ink: new Uint8Array(FINE * fine) }, // what the last map showed
    now = { land: new Uint8Array(cols * rows), ink: new Uint8Array(FINE * fine) }
  let wet = null // what is being painted: { x, z, far, lines }
  const textures = { land: picture(land, cols, rows), ink: picture(ink, FINE, fine) },
    flip = (k, all) => (turned ? all - 1 - k : k)
  // A line of a run, from one of its ends to `upto` metres of it.
  function draw(to, dots, value, upto = Infinity) {
    const s = FINE / wide,
      r = max(1.2, 46 * s)
    for (const d of dots) {
      if (d.s > upto) break
      const u = (d.x - x0) * s,
        v = (d.z - z0) * s
      for (let j = max(0, ceil(v - r)); j <= min(fine - 1, floor(v + r)); j++)
        for (let i = max(0, ceil(u - r)); i <= min(FINE - 1, floor(u + r)); i++) {
          const k = flip(j, fine) * FINE + flip(i, FINE)
          if (hypot(i - u, j - v) <= r && to[k] < value) to[k] = value
        }
    }
  }
  const show = () => {
    textures.land.needsUpdate = textures.ink.needsUpdate = true
  }
  const api = {
    land: textures.land,
    ink: textures.ink,
    // Takes what is known now: `bits` of the land, and `lines` as [dots, whether the run is whole], or
    // null when nobody knows them. Whatever is new since the last time is
    // only painted by `flow`, outwards from `from`, unless there is no `from`.
    take(bits, lines = [], from = null) {
      was.land.set(now.land)
      was.ink.set(now.ink)
      now.ink.fill(lines ? 0 : 255 * PART)
      const at = (i, j) => {
        const k = max(0, min(rows - 1, j)) * cols + max(0, min(cols - 1, i))
        return ((bits[k >> 3] || 0) >> (k & 7)) & 1
      }
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          let sum = 4 * at(i, j)
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sum += at(i + a, j + b)
          now.land[flip(j, rows) * cols + flip(i, cols)] = (sum * 255) / 8
        }
      const fresh = []
      for (const [dots, whole] of lines || []) {
        draw(now.ink, dots, whole ? 255 : 255 * PART)
        if (from && whole && dots.length > 1) {
          const d = dots[dots.length >> 1],
            k = flip(floor(((d.z - z0) * FINE) / wide), fine) * FINE + flip(floor(((d.x - x0) * FINE) / wide), FINE)
          if (was.ink[k] < 250) fresh.push(dots)
        }
      }
      let far = 0
      for (let k = 0; k < land.length; k++) if (now.land[k] > was.land[k] + 60) far = max(far, off(k, from))
      const news = !!from && (far > 0 || fresh.length > 0)
      wet = news ? { from, far: far || cell, fresh } : null
      land.set(news ? was.land : now.land)
      ink.set(news ? was.ink : now.ink)
      show()
      return news
    },
    // How far the painting has come, from 0 to 1.
    flow(t) {
      if (!wet) return
      const { from, far, fresh } = wet,
        front = smooth(t / 0.75) * (1 + EDGE)
      for (let k = 0; k < land.length; k++) land[k] = was.land[k] + (now.land[k] - was.land[k]) * smooth((front - off(k, from) / far) / EDGE)
      // The runs come after the land that they lie on, each along its length.
      for (let k = 0; k < ink.length; k++) ink[k] = min(now.ink[k], max(was.ink[k], 255 * PART))
      for (const dots of fresh) draw(ink, dots, 255, dots.at(-1).s * smooth((t - 0.35) / 0.65))
      if (t >= 1) {
        land.set(now.land)
        ink.set(now.ink)
        wet = null
      }
      show()
    },
    free() {
      for (const k in textures) textures[k].dispose()
    },
  }
  const off = (k, from) =>
    from ? hypot(x0 + (flip(k % cols, cols) + 0.5) * cell - from.x, z0 + (flip(floor(k / cols), rows) + 0.5) * cell - from.z) : 0
  return api
}
