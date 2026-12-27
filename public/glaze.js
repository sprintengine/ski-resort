// Where the snow turns to ice: a map of numbers from 0 to 1, and how cold it has to be for each. conditions.js says how cold it is. From
// 0.5 on there is ice on any day, and what is lower only freezes when the snow is hard. Workers use this, so it may not need three.js.
import { noise } from './world.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

// `slope` is how many metres it falls for each metre along, `run` how much of a run there is, and `trod` how much of a road or of the
// trodden snow between houses, both from 0 to 1. Deep snow never freezes.
export function glaze(x, z, slope, run, trod) {
  if (run < 0.05 && trod < 0.05) return 0
  const steep = run * (0.4 * ss(0.12, 0.3, slope) + 0.6 * ss(0.38, 0.52, slope)),
    much = Math.max(steep, 0.9 * trod)
  if (much < 0.05) return 0
  const n = noise(x / 11 + 31, z / 11 + 7) * 0.7 + noise(x / 4.3 + 3, z / 4.3 + 57) * 0.3
  return clamp(0.5 + (n - 0.64) * 2.2, 0, 1) * much
}
