// Whether a place is ice or slush now. Workers and tests use this too, so it loads nothing.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))

// A place has ice on it where its number in the map of the ice is more than this. That is nowhere until it freezes, and then the patches
// begin small and grow. New snow covers all of them.
export const freeze = ({ fresh, hard }) => 1.35 + 0.35 * fresh - hard
// Slush lies in the same places, because ice is slush that has frozen again. There is more of it, as the sun gets at all of them.
export const thaw = ({ soft }) => 1.35 - 1.15 * (soft || 0)
export const frozenBy = (map, level) => map && smooth(level - 0.15, level + 0.15, map)
