// Makes public/facts.json, the few numbers about each mountain that are shown while you choose one. Run it again with
//   node tools/facts.js
// whenever the runs, the lifts or the places to start have changed. A test says so when it was forgotten.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { coarse } from '../public/maps.js'
import { reach } from './reach.js'
import { unpackFar } from '../public/unpack.js'
import { build, LIFT } from '../public/world.js'

const COLOURS = ['blue', 'red', 'black']
const file = (name) => readFileSync(new URL(`../public/wengen/${name}`, import.meta.url))
const relief = JSON.parse(readFileSync(new URL('../public/relief.json', import.meta.url)))
const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// The kilometres of each colour, of the parts that `take(run, point)` says yes to.
function lengths(runs, take = () => true) {
  const km = [0, 0, 0]
  runs.forEach(({ colour, pts }, i) => {
    for (let k = 1; k < pts.length; k++) if (take(i, k) && take(i, k - 1)) km[colour] += off(pts[k], pts[k - 1]) / 1000
  })
  return km.map((v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)))
}
// `ends` and `stations` are where the lifts and the trains stop, and `how` is how reach() goes from run to run.
function about({ id, starts, model }, { runs, lifts, ends, stations = [], height, base, how }) {
  const all = runs.map((r) => r.pts.map(([x, z]) => [x, z, height(x, z)])),
    ways = starts.map((s) => reach(all, s, how))
  return {
    km: lengths(runs),
    lifts,
    starts: Object.fromEntries(
      starts.map((s, n) => {
        const been = ways[n],
          by = (list, far) => list.some((p) => off(p, [s.x, s.z]) < far)
        return [
          s.id,
          {
            ...(base ? { m: Math.round((base + height(s.x, s.z)) / 10) * 10 } : {}),
            by: [by(stations, 200) && 'train', by(ends, 300) && 'lift'].filter(Boolean).join(' and '),
            km: lengths(runs, (i, k) => been[i][k]),
          },
        ]
      }),
    ),
    leads: leads(
      relief.find((m) => m.id === id),
      model,
      all,
      ways,
    ),
  }
}
// For each run of the model: a number with a bit for each place that it can be skied to from, and for how many points it holds, and so
// on to the end of the run. The runs of the model are drawn more simply than the real ones, so each point goes by the real one that is nearest.
function leads({ runs, per, wide }, { x, z, size, turned }, all, ways) {
  const real = all.flatMap((r, i) => r.map((p, k) => [...p, ways.reduce((bits, been, n) => bits | (been[i][k] << n), 0)]))
  return runs.map(([, ...l]) => {
    const out = []
    for (let k = 0; k < l.length; k += 2) {
      const [u, v] = [l[k] / per, l[k + 1] / per],
        at = [x + size * (turned ? wide - u : u), z + size * (turned ? 1 - v : v)],
        near = real.filter((p) => off(p, at) < 130),
        bits = near.length ? near.reduce((a, p) => (off(p, at) < off(a, at) ? p : a))[3] : 0
      if (out.at(-2) === bits) out[out.length - 1]++
      else out.push(bits, 1)
    }
    return out
  })
}
function home() {
  const world = build()
  return about(AREAS[0], {
    // The shelf is the easy way round a steep part of the red run.
    runs: world.runs.map((r) => ({ colour: r.name === 'shelf' ? 1 : COLOURS.indexOf(r.name), pts: r.pts })),
    lifts: 1,
    ends: [
      [LIFT.x, LIFT.z0],
      [LIFT.x, LIFT.z1],
    ],
    height: world.height,
    how: { near: 30, begin: 90, slack: 4 },
  })
}
async function wengen() {
  const { runs, lifts, rail, base } = JSON.parse(file('area.json')),
    { near, rim } = await unpackFar(file('far.bin'))
  return about(AREAS[1], {
    runs: runs.map((r) => ({ colour: COLOURS.indexOf(r.colour), pts: r.points })),
    // Some lifts are on the map in several pieces.
    lifts: new Set(lifts.map((l) => `${l.kind} ${l.name}`)).size,
    ends: lifts.flatMap((l) => [l.points[0], l.points.at(-1)]).map((p) => [p[0], p[2]]),
    stations: rail.stations.map((s) => [s.x, s.z]),
    height: coarse([near, rim]),
    base,
    how: { near: 60, begin: 420, slack: 12 },
  })
}
export const facts = async () => ({ home: home(), wengen: await wengen() })
if (process.argv[1] === fileURLToPath(import.meta.url))
  writeFileSync(new URL('../public/facts.json', import.meta.url), JSON.stringify(await facts()))
