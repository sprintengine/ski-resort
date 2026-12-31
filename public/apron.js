// The snow round a discovery of finds.js: a round place that is nearly level and combed like a run, with a combed track that leads there from
// the nearest run. tools/finds.js works out how high it is, on the fine ground, and writes it into the file of the mountain. An apron is
// { x, z, r, yaw, y, gx, gz, combed }: the middle, how far it goes, which way the ridges run, and the plane that the snow is on.
const { ceil, cos, hypot, max, min, sin } = Math
const RIM = 9, // metres outside of it in which the snow goes back to what it was
  AHEAD = 3 // metres that its middle lies in front of what stands there
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// Its middle and its size for something that stands at `x`, `z` with its front to `yaw`, and is `reach` metres wide to every side.
export const roundIt = ({ x, z, yaw = 0 }, reach) => ({ x: x - sin(yaw) * AHEAD, z: z - cos(yaw) * AHEAD, r: reach + 6 })
// A strip of the ground where no tree may stand, as `strip` in ropeway.js has it. The first mountain needs this file, and that one needs the
// first mountain.
const strip = ([ax, az], [bx, bz], w) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, dx: bx - ax, dz: bz - az, w, r: hypot(bx - ax, bz - az) / 2 + w })
// Those of the discoveries of a mountain, their tracks, and where no tree may be. Nobody combs the snow on a `wild` mountain.
export function aprons(finds = [], wild = false) {
  const list = finds.filter((f) => f.flat).map(({ yaw = 0, flat: [x, z, r, y, gx, gz] }) => ({ x, z, r, yaw, y, gx, gz, combed: !wild })),
    tracks = finds.filter((f) => f.way).map((f) => ({ pts: f.way })),
    clear = list.map(({ x, z, r }) => strip([x - 1, z], [x + 1, z], r + 3))
  for (const { pts } of tracks) for (let i = 2; i < pts.length; i += 2) clear.push(strip([pts[i - 2], pts[i - 1]], [pts[i], pts[i + 1]], 5))
  return { list, tracks, clear }
}
// Puts what is known of a mountain's discoveries with the lifts, see `stands` in rides.js.
export function lay(stands, finds, wild) {
  const { list, tracks, clear } = aprons(finds, wild)
  stands.aprons = list
  stands.tows.push(...tracks)
  stands.clear.push(...clear)
  return stands
}
export const flattened = (list, x, z, y) => {
  for (const a of list) {
    const d = hypot(x - a.x, z - a.z)
    if (d < a.r + RIM) y += (a.y + a.gx * (x - a.x) + a.gz * (z - a.z) - y) * (1 - smooth(a.r - 1, a.r + RIM, d))
  }
  return y
}
// Flattens them in a grid of heights, `W` to a side and `cell` metres apart, whose corner lies at `x0`, `z0`. The answer has every height that
// is on firm snow, as { id, across, firm }, as `tread` in tow.js has it.
export function press(list = [], H, W, cell, x0, z0) {
  const firm = []
  for (const a of list) {
    const R = a.r + RIM
    for (let r = max(0, ceil((a.z - R - z0) / cell)); r <= min(W - 1, (a.z + R - z0) / cell); r++)
      for (let c = max(0, ceil((a.x - R - x0) / cell)); c <= min(W - 1, (a.x + R - x0) / cell); c++) {
        const [x, z] = [x0 + c * cell, z0 + r * cell],
          [u, v] = [x - a.x, z - a.z],
          id = r * W + c,
          d = hypot(u, v)
        H[id] = flattened([a], x, z, H[id])
        if (d < a.r + 1) firm.push({ id, across: a.combed ? u * cos(a.yaw) - v * sin(a.yaw) : 5, firm: 1 - smooth(a.r - 2, a.r + 1, d) })
      }
  }
  return firm
}
// The tracks on the first mountain, which has no worker that treads them: every metre that lies on one, as `press` has it.
export function trail(tracks, W, x0, z0) {
  const best = new Map()
  for (const p of tracks)
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = p.slice(i - 2, i + 2),
        l = hypot(bx - ax, bz - az) || 1
      for (let z = ceil(min(az, bz) - 4); z <= max(az, bz) + 4; z++)
        for (let x = ceil(min(ax, bx) - 4); x <= max(ax, bx) + 4; x++) {
          const t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))),
            off = hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t),
            id = (z - z0) * W + x - x0
          if (off < 4 && !(best.get(id)?.off <= off)) best.set(id, { id, off, across: ((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l, firm: 1 - smooth(1.6, 4, off) })
        }
    }
  return [...best.values()]
}
