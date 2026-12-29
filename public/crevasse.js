// The crevasses of a glacier. tools/glacier.js says where they are, in area.json: how wide and how deep each one is, and then the line that
// it follows, as x and z of its first point and how far each other point is from the one before. They are real gaps in the snow: chunks.js takes them out of the heights, so everybody falls into them, and nothing here draws.
const { atan2, ceil, floor, hypot, max, min } = Math
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
const LIP = 1.1, // metres from its top edge to where the wall goes straight down
  RIM = 5, // metres beside it where its walls still count for how steep the ground is
  SQUARE = 64

// Where a place is beside a line, given as x, z, x, z: how far away, on which side, and how far along it from 0 to 1.
function beside(line, x, z) {
  const n = line.length / 2 - 1
  let best = { off: Infinity }
  for (let i = 0; i < n; i++) {
    const [ax, az] = [line[i * 2], line[i * 2 + 1]],
      [dx, dz] = [line[i * 2 + 2] - ax, line[i * 2 + 3] - az],
      t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))),
      [px, pz] = [ax + dx * t, az + dz * t],
      off = hypot(x - px, z - pz)
    if (off < best.off) best = { off, x: px, z: pz, dx, dz, t: (i + t) / n }
  }
  return best
}
export const distance = (line, x, z) => beside(line, x, z).off
// Half its width at a place along it. It is widest in the middle and closes at both ends.
const half = (wide, t) => (wide / 2) * smooth(0, 0.22, min(t, 1 - t))

// `list` is `crevasses` of area.json, and may be missing.
export function crevasses(list = []) {
  const squares = new Map(),
    all = list.map(([wide, deep, ...line]) => {
      for (let i = 2; i < line.length; i++) line[i] += line[i - 2]
      return { wide, deep, line }
    })
  for (const c of all) {
    const xs = c.line.filter((_, i) => i % 2 === 0),
      zs = c.line.filter((_, i) => i % 2),
      r = c.wide / 2 + LIP + RIM
    for (let i = floor((min(...xs) - r) / SQUARE); i <= floor((max(...xs) + r) / SQUARE); i++)
      for (let j = floor((min(...zs) - r) / SQUARE); j <= floor((max(...zs) + r) / SQUARE); j++) {
        const key = i * 65536 + j
        squares.has(key) ? squares.get(key).push(c) : squares.set(key, [c])
      }
  }
  const near = (x, z) => squares.get(floor(x / SQUARE) * 65536 + floor(z / SQUARE)) || []
  // How many metres of snow are missing at a place.
  const depth = (x, z) => {
    let most = 0
    for (const { wide, deep, line } of near(x, z)) {
      const { off, t } = beside(line, x, z),
        h = half(wide, t)
      if (h && off < h + LIP) most = max(most, deep * smooth(h + LIP, max(0, h - 0.9), off) * smooth(0, 0.35, min(t, 1 - t) + 0.12))
    }
    return most
  }
  // Whether a place is so near to one that its walls are what makes the ground steep there.
  const brink = (x, z) => near(x, z).some((c) => beside(c.line, x, z).off < c.wide / 2 + LIP + RIM)
  return {
    all,
    brink,
    any: all.length > 0,
    depth,
    // Takes them out of a square of heights, `W` along each side, that begins at `x0` and `z0`. The answer is how deep it is
    // at each place in one or right beside it, by its number in the square, or nothing.
    carve(H, W, cell, x0, z0) {
      let gaps = null
      const seen = new Set()
      for (let i = floor(x0 / SQUARE); i <= floor((x0 + W * cell) / SQUARE); i++)
        for (let j = floor(z0 / SQUARE); j <= floor((z0 + W * cell) / SQUARE); j++) for (const c of squares.get(i * 65536 + j) || []) seen.add(c)
      for (const c of seen) {
        const xs = c.line.filter((_, i) => i % 2 === 0),
          zs = c.line.filter((_, i) => i % 2),
          r = c.wide / 2 + LIP + 2 * cell
        for (let b = max(0, ceil((min(...zs) - r - z0) / cell)); b <= min(W - 1, (max(...zs) + r - z0) / cell); b++)
          for (let a = max(0, ceil((min(...xs) - r - x0) / cell)); a <= min(W - 1, (max(...xs) + r - x0) / cell); a++) {
            const down = depth(x0 + a * cell, z0 + b * cell),
              id = b * W + a
            if (!down && distance(c.line, x0 + a * cell, z0 + b * cell) > r) continue
            gaps ??= new Map()
            if (gaps.has(id)) continue // another one beside it has been here, and `depth` knows them all
            H[id] -= down
            gaps.set(id, down)
          }
      }
      return gaps
    },
    // The firm snow on the lower side of the one that somebody is in, for whoever helps them out, or null where they are in none. `height` may be
    // the coarse map, because only the way that the hill goes matters.
    lip(x, z, height) {
      if (!(depth(x, z) > 1.5)) return null
      const c = near(x, z).reduce((a, b) => (distance(a.line, x, z) <= distance(b.line, x, z) ? a : b)),
        at = beside(c.line, x, z),
        l = hypot(at.dx, at.dz) || 1,
        [nx, nz] = [-at.dz / l, at.dx / l],
        s = height(at.x + nx * 20, at.z + nz * 20) <= height(at.x - nx * 20, at.z - nz * 20) ? 1 : -1
      for (let r = c.wide / 2 + 5; r < 40; r += 2) {
        const [u, v] = [at.x + nx * s * r, at.z + nz * s * r]
        if (!depth(u, v)) return { x: u, z: v, yaw: atan2(nx * s, nz * s) }
      }
      return null
    },
  }
}
