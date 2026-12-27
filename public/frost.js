// Whether a place is ice now. Workers and tests use this too, so it loads nothing.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

// A place has ice on it where its number in the map of the ice is more than this. New snow covers most patches, and frost makes them grow.
// A timed run in a valley is on a slope that has been made ready, without any. `prepared` says so.
export const freeze = ({ fresh, hard }, prepared = false) => (prepared ? 2 : 0.5 + 0.35 * fresh - 0.3 * hard)
export const frozenBy = (map, level) => map && smooth(level - 0.15, level + 0.15, map)
