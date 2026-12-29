// Makes the few numbers about each mountain that are shown while you choose one: public/facts.json, which has a line for each of them and is
// loaded with the globe, and public/facts/<id>.json, which is only loaded with that mountain. Run it again with
//   node tools/facts.js [area ..]
// whenever the runs, the lifts or the places to start have changed. With the names of areas it only works those out. A test says so when it
// was forgotten.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { coarse } from '../public/maps.js'
import { reach } from './reach.js'
import { openArea } from './open.js'
import { build, LIFT } from '../public/world.js'

const COLOURS = ['blue', 'red', 'black']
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
            ...(base !== undefined ? { m: Math.round((base + height(s.x, s.z)) / 10) * 10 } : {}),
            by: [by(stations, 200) && 'train', by(ends, 300) && 'lift'].filter(Boolean).join(' and '),
            km: lengths(runs, (i, k) => been[i][k]),
          },
        ]
      }),
    ),
    leads: leads(
      JSON.parse(readFileSync(new URL(`../public/relief/${id}.json`, import.meta.url))),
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
async function real(place) {
  const {
    about: { runs: groomed, downs = [], lifts, rail, base },
    maps: { near, rim },
  } = await openArea(place.id),
    runs = groomed.length ? groomed : downs
  return about(place, {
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
// The answer has `short`, what the globe says of the mountain, and `long`, what is said once you are there.
export async function facts(area) {
  const { km, lifts, starts, leads } = area.data ? await real(area) : home()
  return { short: { km, lifts, starts: Object.keys(starts).length }, long: { starts, leads } }
}
async function write(ids) {
  const index = new URL('../public/facts.json', import.meta.url),
    folder = new URL('../public/facts/', import.meta.url),
    all = existsSync(index) ? JSON.parse(readFileSync(index)) : {}
  for (const id of ids) if (!AREAS.some((a) => a.id === id)) throw new Error(`there is no area ${id} in public/areas.js`)
  mkdirSync(folder, { recursive: true })
  for (const a of AREAS) {
    if (ids.length && !ids.includes(a.id)) continue
    const { short, long } = await facts(a)
    all[a.id] = short
    writeFileSync(new URL(`${a.id}.json`, folder), JSON.stringify(long))
  }
  // One line for each, in the order of areas.js, so that two people can add a mountain each. What is no longer there goes.
  const lines = AREAS.filter((a) => all[a.id]).map((a) => `${JSON.stringify(a.id)}:${JSON.stringify(all[a.id])}`)
  writeFileSync(index, `{\n${lines.join(',\n')}\n}\n`)
  for (const f of readdirSync(folder)) if (!AREAS.some((a) => `${a.id}.json` === f)) rmSync(new URL(f, folder))
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await write(process.argv.slice(2))
