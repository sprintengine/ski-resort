// The snow that the piste machines comb besides the runs: round the ends of the lifts, at the stations, and
// along the ways from one lift to the next. It draws nothing. chunks.js asks for it as it makes the ground.
const { abs, ceil, floor, hypot, max, min } = Math
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
export const HALF = 5, // metres from the middle of a way between two lifts to its side
  TOP = 75, // metres round the top of a lift
  LOW = 50, // round its bottom, and round a station of the railway
  MORE = 60 // and so far beyond that where it is as good as flat
const SWATH = 5.4, // metres that a machine combs at once
  GENTLE = [0.36, 0.5], // metres up for each metre along, from where the yards begin to end until they are gone. Nobody combs a cliff.
  FLAT = [0.2, 0.3] // and the same further out

// The yards of a plan from rides.js, as { x, z, r, a }, where `a` is the way that the machines went.
export function yards({ lifts, trains, lodges }) {
  const out = []
  for (const l of lifts) l.ends.forEach((e, i) => out.push({ x: e.x, z: e.z, r: i || l.cable ? TOP : LOW, a: e.yaw }))
  for (const s of trains.stations) out.push({ x: s.x, z: s.z, r: LOW, a: s.yaw })
  for (const o of lodges) out.push({ x: o.x, z: o.z, r: LOW, a: 0 })
  return out
}

// How firm the snow is at each place of a square of `N` by `N`, from 0 to 1, and how far across the strip of a machine it is. `ways` are lists
// of numbers, two for each point. `steep(id)` is how steep it is at a place. The answer is empty where there is nothing to comb.
export function comb({ yards, ways }, N, cell, x0, z0, steep) {
  const all = new Map(),
    long = (N - 1) * cell,
    each = (x, z, X, Z, r, put) => {
      if (max(x, X) < x0 - r || max(z, Z) < z0 - r || min(x, X) > x0 + long + r || min(z, Z) > z0 + long + r) return
      for (let j = max(0, ceil((min(z, Z) - r - z0) / cell)); j <= min(N - 1, (max(z, Z) + r - z0) / cell); j++)
        for (let i = max(0, ceil((min(x, X) - r - x0) / cell)); i <= min(N - 1, (max(x, X) + r - x0) / cell); i++) put(j * N + i, x0 + i * cell, z0 + j * cell)
    }
  for (const { x, z, r, a } of yards) {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    each(x, z, x, z, r + MORE, (id, px, pz) => {
      const off = hypot(px - x, pz - z),
        slope = off < r + MORE ? steep(id) : 1,
        out = smooth(r - 12, r, off),
        firm = (1 - smooth(r + MORE - 8, r + MORE, off)) * (1 - smooth(GENTLE[0] + (FLAT[0] - GENTLE[0]) * out, GENTLE[1] + (FLAT[1] - GENTLE[1]) * out, slope))
      if (!(firm > (all.get(id)?.firm ?? 0))) return
      const across = (px - x) * c - (pz - z) * s
      all.set(id, { firm, across: across - SWATH * floor(across / SWATH + 0.5), off: 99 })
    })
  }
  // The ways lie over the yards, so that somebody can see where they go.
  for (const p of ways)
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]],
        [dx, dz] = [bx - ax, bz - az],
        l = hypot(dx, dz) || 1
      each(ax, az, bx, bz, HALF + 2, (id, px, pz) => {
        const t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / (l * l))),
          off = hypot(px - ax - dx * t, pz - az - dz * t),
          had = all.get(id)
        if (off >= HALF + 2 || off >= (had?.off ?? 99)) return
        const firm = 1 - smooth(HALF - 1, HALF + 2, off)
        if (firm < 0.5 && had) return
        all.set(id, { firm: max(firm, had?.firm ?? 0), across: ((px - ax) * dz - (pz - az) * dx) / l, off })
      })
    }
  return all
}
