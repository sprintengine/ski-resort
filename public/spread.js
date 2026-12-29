// Finds room for the names on the globe. Mountains can stand so close together that their names would lie on each other. So a name goes beside
// its dot if there is room, and otherwise further away, with a line to the dot. It stays on its side for as long as it can.
const GAP = 13, // pixels from a dot to its name
  RING = 13, // and round each dot that no name covers
  WAYS = 16,
  FAR = [30, 52, 80, 112, 150, 195, 245]
// Where a name of `w` by `h` can be, as its corner from the dot. The best ones come first.
const spots = (w, h) => [
  [-w / 2, -h - GAP, 0],
  [GAP, -h / 2, 4],
  [-w - GAP, -h / 2, 8],
  [-w / 2, GAP, 12],
  [8, -h - 8, 16],
  [-w - 8, -h - 8, 20],
  [8, 8, 24],
  [-w - 8, 8, 28],
  ...FAR.flatMap((r) =>
    Array.from({ length: WAYS }, (_, k) => {
      const c = Math.cos((k / WAYS) * 2 * Math.PI),
        s = Math.sin((k / WAYS) * 2 * Math.PI)
      return [c * (r + w / 2) - w / 2, s * (r + h / 2) - h / 2, 20 + r]
    }),
  ),
]
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])),
  grown = (b, by) => [b[0] - by, b[1] - by, b[2] + by, b[3] + by]
// The end of the line from a dot to its name, which is the nearest spot on the edge of the name.
export const touch = (x, y, b) => [Math.max(b[0], Math.min(b[2], x)), Math.max(b[1], Math.min(b[3], y))]
// Whether a line from `p` to `q` goes through a box.
function through([px, py], [qx, qy], b) {
  let from = 0,
    to = 1
  for (const [p, d, low, high] of [[px, qx - px, b[0], b[2]], [py, qy - py, b[1], b[3]]]) {
    if (Math.abs(d) < 1e-6) {
      if (p < low || p > high) return false
      continue
    }
    const [s, e] = [(low - p) / d, (high - p) / d]
    from = Math.max(from, Math.min(s, e))
    to = Math.min(to, Math.max(s, e))
  }
  return from < to
}
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
  cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0

// `all` are the names, as { x, y, w, h, spot }, with their dots at `x`, `y`. Each of them gets its `box`, which is [left, top, right, bottom], and the
// number of its `spot`, which it has to bring along the next time. `taken` are boxes that are better left alone, such as buttons.
export function spread(all, taken, screen) {
  const dots = all.map((s) => [s.x - RING, s.y - RING, s.x + RING, s.y + RING]),
    crowd = all.map((s) => all.filter((o) => Math.hypot(o.x - s.x, o.y - s.y) < 150)),
    // Away from the others, so that the names of a crowd lie round it.
    out = all.map((s, i) => {
      const n = crowd[i].length,
        [x, y] = [s.x - crowd[i].reduce((a, o) => a + o.x, 0) / n, s.y - crowd[i].reduce((a, o) => a + o.y, 0) / n],
        l = Math.hypot(x, y)
      return l > 1 ? [x / l, y / l] : [0, 0]
    }),
    order = all.map((_, i) => i).sort((a, b) => crowd[a].length - crowd[b].length || a - b)
  function place(i, others) {
    const s = all[i],
      list = spots(s.w, s.h),
      boxes = others.map((o) => grown(o.box, 2))
    let best = Infinity,
      found = null
    // The old spot is tried first, so that most of the others can be left out quickly.
    for (const k of s.spot === undefined ? list.keys() : [s.spot, ...list.keys()]) {
      const [a, b, far] = list[k],
        box = [s.x + a, s.y + b, s.x + a + s.w, s.y + b + s.h]
      let cost = (k === s.spot ? (far > 28 ? 12 : 0) : 26) + far
      if (far > 28) cost -= 22 * (((a + s.w / 2) * out[i][0] + (b + s.h / 2) * out[i][1]) / Math.hypot(a + s.w / 2, b + s.h / 2))
      const bad = (area) => (area > 1 ? 60 + area * 0.6 : 0)
      cost += bad(s.w * s.h - over(box, screen)) * 3
      for (const o of taken) cost += bad(over(box, o))
      for (let j = 0; j < dots.length && cost < best; j++) if (j !== i) cost += bad(over(box, dots[j]))
      for (let j = 0; j < boxes.length && cost < best; j++) cost += bad(over(box, boxes[j])) * 2
      if (cost >= best) continue
      const line = [[s.x, s.y], touch(s.x, s.y, box)]
      if (far > 28) for (const b of boxes) if (through(...line, b)) cost += 160
      for (const o of others) {
        if (o.line && through(...o.line, box)) cost += 160
        if (o.line && far > 28 && cross(line, o.line)) cost += 110
      }
      if (cost < best) [best, found] = [cost, { box, line: far > 28 && line, spot: k, cost }]
    }
    return found
  }
  const at = []
  for (const i of order) at[i] = place(i, at.filter(Boolean))
  // Whoever came early did not know about the others, and whoever has a line may do without by now.
  for (let pass = 0; pass < 3; pass++) for (const i of order) if (at[i].cost > 30) at[i] = place(i, at.filter((_, j) => j !== i))
  return at.map(({ box, line, spot }) => ({ box, line, spot }))
}
// The one that is pointed at has more to say. It grows where it is, away from its dot, and stays on the screen.
export function grow({ x, y }, b, w, h, screen) {
  const at = (p, low, high, long, from, to) => Math.max(from, Math.min(to - long, low > p ? low : high < p ? high - long : (low + high - long) / 2))
  return [at(x, b[0], b[2], w, screen[0], screen[2]), at(y, b[1], b[3], h, screen[1], screen[3])]
}
