// The ground of the test slope, see testbed.js: one straight hill that falls just as it is told to, with woods on both sides. A worker makes it, and
// the tests do, so nothing here may need three.js.
import { freeze, thaw } from './frost.js'
import { glaze } from './glaze.js'
import { carve } from './maps.js'
import { CELL, HALF, noise, S } from './world.js'
const { abs, atan, ceil, cos, floor, hypot, max, min, PI, round, sin, sqrt, tan } = Math
const clamp = (v, a, b) => max(a, min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

export const TOP = -720, // where it begins to fall, and where that ends. Down the hill is towards positive z.
  END = 620,
  WIDE = 100, // half the width of the hill, in metres
  START = { x: 0, z: -704, yaw: 0 } // on the hill already, so that you see it and roll by yourself
const LANE = 20, // half the width of what a groomer combs in one go
  MOST = 0.68, // the most that a groomed run has of the ice in frost.js
  // The ice lane is frozen and the slush lane is melted on every day. They have these numbers in the map of the ice, and what has more than `cold` is
  // ice there and what has more than `warm` is slush.
  FROZEN = 1,
  WET = 0.52,
  ALWAYS = { cold: 0.75, warm: 0.25 }
// What there is to choose. `slope` and `tilt` are degrees, and `size` is how high the bumps are, where 1 is as high as on the mountains. The first
// one of each list is what an address gets that names something else.
export const SHAPES = ['even', 'steeper', 'steps', 'waves'],
  BUMPS = ['none', 'moguls', 'rollers', 'jumps', 'pipe'],
  SURFACES = ['groomed', 'deep', 'slush', 'ice'],
  LIMITS = { slope: [0, 45], tilt: [-20, 20], size: [0.5, 1.5] },
  BEGIN = { slope: 20, tilt: 0, size: 1, shape: 'even', bumps: 'none', surface: 'groomed' }
const LISTS = { shape: SHAPES, bumps: BUMPS, surface: [...SURFACES, 'all'] }
// Makes sense of whatever an address says.
export function tidy(asked = {}) {
  const out = { ...BEGIN }
  for (const [k, [a, b]] of Object.entries(LIMITS)) {
    const v = parseFloat(asked[k])
    if (Number.isFinite(v)) out[k] = clamp(v, a, b)
  }
  for (const [k, list] of Object.entries(LISTS)) if (list.includes(asked[k])) out[k] = asked[k]
  return out
}

// How steep the hill is at a place down it, in degrees.
export function steepness({ slope, shape }, z) {
  if (z < TOP || z >= END) return z < TOP ? 2 : 1
  const t = (z - TOP) / (END - TOP)
  if (shape === 'steeper') return mix(min(8, slope), slope, t)
  if (shape === 'steps') return (t * 4) % 1 < 0.72 ? (slope * (floor(t * 4) + 1)) / 4 : min(4, slope)
  if (shape === 'waves') return mix(min(3, slope), slope, 0.5 - 0.5 * cos((z - TOP) / 120 * 2 * PI))
  return slope
}
// How high the middle of the hill is in each row of the map. One pitch goes over into the next within about 25 m.
export function profile(set) {
  let falls = Float64Array.from({ length: S }, (_, j) => tan((steepness(set, j - HALF) * PI) / 180))
  for (let pass = 0; pass < 2; pass++) {
    const sums = [0]
    for (const v of falls) sums.push(sums.at(-1) + v)
    falls = falls.map((_, i) => {
      const [a, b] = [max(0, i - 6), min(S, i + 7)]
      return (sums[b] - sums[a]) / (b - a)
    })
  }
  const y = new Float64Array(S)
  y[S - 1] = 20
  for (let j = S - 2; j >= 0; j--) y[j] = y[j + 1] + (falls[j] + falls[j + 1]) / 2
  return y
}
// What stands up from it. These are the bumps of the first mountain, see `feature` in world.js, and a half-pipe down the middle.
export function bump({ bumps, size }, x, z) {
  if (bumps === 'none' || abs(x) > WIDE) return 0
  const d = z - TOP - 60,
    on = ss(0, 20, d) * (1 - ss(END - 60, END - 30, z)) * (1 - ss(WIDE - 12, WIDE - 2, abs(x)))
  if (!on) return 0
  let f = 0
  if (bumps === 'moguls') f = 1.2 * sin((d / 12) * 2 * PI) * sin((x / 9) * 2 * PI)
  else if (bumps === 'rollers') f = 0.713 * (1 - cos((d / 18) * 2 * PI))
  else if (bumps === 'jumps') {
    const e = (d % 200) - 60
    if (e > 0 && e < 55) f = e < 15 ? 3.1 * (e / 15) ** 2 : e < 17 ? 3.1 : e < 27 ? 3.1 - 0.7 * ss(17, 20, e) : 2.4 * (1 - ss(27, 50, e))
  } else {
    const a = abs(x)
    f = a < 11 ? 5 * (a / 11) ** 2 : 5 * (1 - ss(17, 45, a))
  }
  return f * size * on
}
// Which snow lies at a place across the hill, or nothing beside it. With all of them side by side, the first is on the left as you ski down, which
// is where x is more than 0.
export const strips = (surface) => (surface === 'all' ? SURFACES : [surface])
export function surfaceAt({ surface }, x) {
  const all = strips(surface)
  return abs(x) >= WIDE ? undefined : all[min(all.length - 1, floor(((WIDE - x) / 2 / WIDE) * all.length))]
}

// Some lanes next to each other, so that the view knows the way down and the groomer has left his ridges. They are the same whatever the hill is like.
export const RUNS = [-2, -1, 0, 1, 2].map((k) => {
  const pts = []
  for (let z = -800; z <= 900; z += 1.5) pts.push([k * 2 * LANE, z])
  return {
    ...{ name: `test ${k + 3}`, w: LANE, c: [0.16, 0.36, 0.8], pts, len: pts.length * 1.5 },
    ...{ far: pts.map((p) => p[1] + 800), wide: pts.map(() => LANE), curve: pts.map(() => 0), line: pts.map(([x, z]) => [x, z, 1]) },
  }
})
// What does not change with the hill: the land beside it, and where the trees stand.
let land = null
function beside() {
  if (land) return land
  const side = new Float32Array(S * S),
    trees = []
  for (let j = 0, i = 0; j < S; j++)
    for (let k = 0; k < S; k++, i++) {
      const x = k - HALF,
        z = j - HALF,
        off = ss(WIDE + 5, WIDE + 60, abs(x))
      if (!off) continue
      side[i] = off * ((noise(x / 70, z / 70 + 40) - 0.5) * 14 + (noise(x / 17, z / 17) - 0.5) * 1.5) + ss(260, 900, abs(x)) * (120 + 90 * noise(x / 120 + 5, z / 120))
    }
  // They have numbers of their own, so that every machine has the same wood.
  let seed = 41
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let t = 0; t < 60000 && trees.length < 7000; t++) {
    const x = (WIDE + 8 + 500 * dice() ** 1.4) * (dice() < 0.5 ? -1 : 1),
      z = -790 + 1680 * dice()
    if (noise(x / 60 + 20, z / 60 + 11) > 0.42) trees.push([x, 0, z, 5 + 6.5 * dice(), dice()])
  }
  return (land = { side, trees })
}

// Works all of it out, in the shape of `make` in world.js, with the two pictures that change with the ground.
export function make(asked) {
  const set = tidy(asked),
    { side, trees: wood } = beside(),
    y = profile(set),
    lean = tan((set.tilt * PI) / 180),
    [H, M, NX, NZ] = Array.from({ length: 4 }, () => new Float32Array(S * S)),
    I = new Uint8Array(S * S),
    all = strips(set.surface),
    wet = all.includes('slush')
  // How much of each kind there is across the hill. One goes over into the next within 2 m.
  const across = Array.from({ length: S }, (_, k) => {
    const x = k - HALF,
      share = (kind) =>
        all.reduce((sum, s, n) => {
          if (s !== kind) return sum
          const left = WIDE - (n * 2 * WIDE) / all.length,
            right = left - (2 * WIDE) / all.length
          return sum + ss(right - 1, right + 1, x) * (1 - ss(left - 1, left + 1, x))
        }, 0)
    const own = FROZEN * share('ice') + WET * share('slush')
    return { own, firm: min(1, share('ice') + share('slush') + share('groomed')) }
  })
  for (let j = 0, i = 0; j < S; j++) {
    const z = j - HALF,
      behind = z < -850 ? (-850 - z) * 0.9 * ss(-850, -960, z) : 0,
      here = ss(-1000, -960, z) * (1 - ss(840, 880, z)) // the edge of the map goes on for ever, and there it is plain snow
    for (let k = 0; k < S; k++, i++) {
      const x = k - HALF
      H[i] = y[j] - x * lean - behind + side[i] + bump(set, x, z)
      M[i] = across[k].firm * here
    }
  }
  const T = H.slice(),
    B = new Uint8Array(S * S * 4)
  let rock = 0,
    deep = 0
  for (let j = 1; j < S - 1; j++)
    for (let i = j * S + 1; i < j * S + S - 1; i++) {
      const a = (H[i - 1] - H[i + 1]) / 2,
        b = (H[i - S] - H[i + S]) / 2,
        up = 1 / sqrt(a * a + 1 + b * b),
        x = (i % S) - HALF,
        z = j - HALF
      NX[i] = a * up
      NZ[i] = b * up
      if (abs(x) > WIDE + 2) continue
      if (M[i] < 0.5 && z > TOP && z < END) {
        deep++
        if (up < 0.72) rock++ // where stone.js finds rock, more or less
      }
      if (M[i] < 0.05) continue
      const R = 12,
        slope = j < R || j >= S - R ? 0 : hypot(H[i - R] - H[i + R], H[i - R * S] - H[i + R * S]) / (2 * R)
      // A groomed run freezes and melts with the day as it does anywhere else, but not beside slush, where the day says nothing.
      I[i] = 255 * max(across[x + HALF].own * M[i], wet ? 0 : min(MOST, glaze(x, z, slope, M[i], 0)))
    }
  for (let i = 0; i < S * S; i++) {
    B[i * 4] = NX[i] * 127 + 128
    B[i * 4 + 1] = NZ[i] * 127 + 128
    B[i * 4 + 2] = 255
    B[i * 4 + 3] = M[i] * 255
  }
  const trees = wood.map(([x, , z, h, own]) => {
    const at = (round(z) + HALF) * S + round(x) + HALF,
      r = ceil(h * 0.22)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) T[at + b * S + a] = max(T[at + b * S + a], H[at] + h * max(0, 1 - hypot(a, b) / (h * 0.22)))
    return [x, H[at] - 0.3, z, h, own]
  })
  // Nobody grooms bumps.
  const lane = carve({ H, B, runs: set.bumps === 'moguls' || set.bumps === 'pipe' ? [] : RUNS })
  return { H, M, I, NX, NZ, T, B, trees, patches: [], lane, set, rock: deep ? rock / deep : 0 }
}
// From which number in the map on there is ice, and slush. The day says so, except where a lane is always the same.
export function levels({ surface }, snow) {
  const all = strips(surface)
  if (all.includes('slush')) return ALWAYS
  return { cold: all.includes('ice') ? min(freeze(snow), ALWAYS.cold) : freeze(snow), warm: thaw(snow) }
}
// The slope of the ground at a place in degrees, without the bump that somebody stands on.
export const degrees = (height, x, z, r = 6) => (atan(hypot(height(x - r, z) - height(x + r, z), height(x, z - r) - height(x, z + r)) / (2 * r)) * 180) / PI
if (CELL !== 1) console.warn('The test slope needs an area whose cells are one metre wide')
// The number of the ice lane is high enough for slush as well, but where there is ice there is none.
export function apart(world) {
  const { slush, ice } = world
  world.powder = () => 1 // whatever is not groomed here is there to try powder on
  world.slush = (x, z) => slush(x, z) * (1 - ice(x, z))
  return world
}
