// Finds the ways on which people ski from one lift to the next, or from a lift to the nearest run and from a run to a lift, wherever it is so
// gentle that somebody would comb it. ways.js calls it, and public/yards.js combs what it finds.
const CELL = 8, // metres
  FAR = 420, // metres between two lifts at most
  NEAR = 200, // and from a lift to a run
  UP = 0.13, // metres up for each metre along, at most, because nobody can glide up more
  DOWN = 0.34, // and down
  ASIDE = 0.4, // and to the side
  ROUND = 1.7 // how much longer than the straight line a way may be
const { abs, hypot, max, min, round } = Math

// `from` has the places where people leave a lift, and `to` those where they queue for one, both as { x, z, own }. `height` is the fine
// ground, `runs.near(x, z, r)` the points of the runs that are near a place, as in public/ways.js, and `free(x, z, r)` whether nothing stands there.
export function links({ from, to, height, runs, free }) {
  const onRun = (x, z) => runs.near(x, z, 40).some((p) => hypot(p.x - x, p.z - z) < p.w),
    known = new Map(),
    // What a square of the grid is like, which is only looked up once.
    at = (i, j) => {
      const key = i * 65536 + j
      let c = known.get(key)
      if (c) return c
      const [x, z] = [i * CELL, j * CELL],
        run = onRun(x, z)
      c = { x, z, run, y: height(x, z), gx: (height(x + 4, z) - height(x - 4, z)) / 8, gz: (height(x, z + 4) - height(x, z - 4)) / 8, free: run || free(x, z, 3) }
      known.set(key, c)
      return c
    },
    square = ({ x, z }) => [round(x / CELL), round(z / CELL)]
  // The cheapest way from a place until `done` says so, no longer than `far`. `back` is for whoever comes the other way.
  const search = (a, done, far, back = false) => {
    const [i0, j0] = square(a),
      open = [[0, i0, j0, 0]],
      best = new Map([[i0 * 65536 + j0, { cost: 0, long: 0 }]]),
      shut = new Set()
    while (open.length) {
      let k = 0
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i
      const [cost, i, j, long] = open[k],
        key = i * 65536 + j
      open[k] = open.at(-1)
      open.pop()
      if (shut.has(key)) continue
      shut.add(key)
      const c = at(i, j)
      if (done(c, long)) {
        const pts = []
        for (let q = key; q !== undefined; q = best.get(q).before) pts.push(known.get(q))
        return { pts: back ? pts : pts.reverse(), long }
      }
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          if ((!a && !b) || (a % 2 === 0 && b % 2 === 0)) continue // the eight next to it, and those a knight's move away
          const n = at(i + a, j + b),
            d = CELL * hypot(a, b),
            next = long + d,
            id = (i + a) * 65536 + j + b
          if (next > far || shut.has(id)) continue
          const up = ((n.y - c.y) / d) * (back ? -1 : 1),
            side = abs(n.gx * b - n.gz * a) / hypot(a, b)
          if (up > UP || up < -DOWN || (!n.run && side > ASIDE)) continue
          if (!n.free && next > 24) continue
          const much = cost + d * ((n.run ? 0.5 : 1) + 4 * max(0, up) + 1.5 * side)
          if (much >= (best.get(id)?.cost ?? Infinity)) continue
          best.set(id, { cost: much, long: next, before: key })
          open.push([much, i + a, j + b, next])
        }
    }
    return null
  }
  const found = [],
    said = []
  const add = (r, what) => {
    if (r && r.pts.length > 2) {
      found.push(r.pts)
      said.push(`link ${what}: ${r.long.toFixed(0)} m`)
    }
  }
  for (const a of from) {
    add(search(a, (c) => c.run, NEAR), `${a.name} to a run`)
    for (const b of to) {
      const d = hypot(a.x - b.x, a.z - b.z)
      if (a.own === b.own || d > FAR || d < CELL) continue
      const [i, j] = square(b)
      add(search(a, (c) => c === at(i, j), max(60, d * ROUND)), `${a.name} to ${b.name}`)
    }
  }
  for (const b of to) add(search(b, (c) => c.run, NEAR, true), `a run to ${b.name}`)
  // The runs are combed already. What several ways share is there once, and no corner is left in them.
  const out = [],
    taken = new Set()
  for (const pts of found) {
    let line = []
    const end = () => {
      if (line.length > 1) out.push(soft(line).flatMap(([x, z]) => [round(x), round(z)]))
      line = []
    }
    pts.forEach((p, i) => {
      if (!i) return void line.push([p.x, p.z])
      const q = pts[i - 1],
        key = [p, q].map((c) => `${c.x} ${c.z}`).sort().join()
      if (taken.has(key) || (p.run && q.run)) {
        end()
        line = [[p.x, p.z]]
      } else line.push([p.x, p.z])
      taken.add(key)
    })
    end()
  }
  return { ways: out, said }
}
const soft = (pts) => {
  for (let k = 0; k < 2; k++) pts = pts.map((p, i) => (i && i < pts.length - 1 ? [0, 1].map((j) => (pts[i - 1][j] + 2 * p[j] + pts[i + 1][j]) / 4) : p))
  return pts
}
