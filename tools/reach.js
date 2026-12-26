// Where a day leads that begins at a certain place: which parts of the runs can be skied to from there without taking a lift. The model
// lights those up, and facts.js counts how long they are.
// `runs` are lists of points [x, z, height]. `near` is how close two runs must come for you to go from one to the other, `begin` how far
// the first of them may be from the place, and `slack` how far up you can glide. The answer has a list for each run,
// which says of each of its points whether you come by there.
export function reach(runs, { x, z }, { near, begin, slack = 0 }) {
  const been = runs.map((r) => new Uint8Array(r.length)),
    cells = new Map(),
    cell = (x, z) => `${Math.floor(x / near)} ${Math.floor(z / near)}`
  runs.forEach((r, i) =>
    r.forEach((p, k) => {
      const c = cell(p[0], p[1])
      cells.has(c) ? cells.get(c).push([i, k]) : cells.set(c, [[i, k]])
    }),
  )
  // The nearest point of each run round a spot, among those that are not above it.
  const round = ([x, z, y], not) => {
    const best = new Map()
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [i, k] of cells.get(cell(x + a * near, z + b * near)) || []) {
          const p = runs[i][k],
            d = Math.hypot(p[0] - x, p[1] - z)
          if (i !== not && d < near && p[2] <= y + slack && d < (best.get(i)?.d ?? 1e9)) best.set(i, { d, i, k })
        }
    return best.values()
  }
  const next = runs
    .map((r, i) => r.reduce((m, p, k) => ((p = Math.hypot(p[0] - x, p[1] - z)) < m.d ? { d: p, i, k } : m), { d: 1e9 }))
    .filter((m) => m.d < begin)
  while (next.length) {
    const { i, k } = next.pop()
    // It goes both ways from there, each as far as it does not climb.
    for (const step of [1, -1])
      for (let j = k, low = Infinity; j >= 0 && j < runs[i].length; j += step) {
        if (runs[i][j][2] > low + slack || (been[i][j] && j !== k)) break
        low = Math.min(low, runs[i][j][2])
        if (been[i][j]) continue
        been[i][j] = 1
        next.push(...round(runs[i][j], i))
      }
  }
  return been
}
