// Runs the tests, each file in a process of its own, and those that go through the areas once for each area. That is what npm test does.
//   node test/run.js                  all of them
//   AREAS=vail,aspen node test/run.js only those that go through the areas, for these
//   node test/run.js rides past       only the files with these names
//   node test/run.js --jobs           how many machines it takes to be done in time, as a list for .github/workflows/deploy.yml
//   node test/run.js --job 3/12       what the third of twelve machines has to do
// Every machine works out the same plan from public/areas.js, so whatever one of them leaves out another one does. A new test file is found
// by itself: one that loads tested.js goes through the areas, one that is called after an area is about that one, and EACH has those that
// can only load one place at a time. All the others are run once.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AREAS } from '../public/areas.js'
import { LIT } from '../public/night.js'
import { PEOPLE } from '../public/people.js'
import { PUBS } from '../public/pubs.js'
import { about as small } from '../tools/resorts.js'

const TOP = fileURLToPath(new URL('../', import.meta.url)),
  REAL = AREAS.filter((a) => a.data),
  lifts = (a) => !a.wild,
  // Those that load the ground of one place, and which places have something for them.
  EACH = {
    ...{ rides: lifts, arrivals: lifts, departures: lifts, groomers: lifts },
    hideout: () => true,
    ...{ night: (a) => LIT[a.id], people: (a) => PEOPLE[a.id], pubs: (a) => PUBS[a.id], resort: (a) => small(a.id) },
    parks: (a) => existsSync(join(TOP, 'public', a.id, 'parks.json')),
    marked: (a) => !!JSON.parse(readFileSync(join(TOP, 'public', a.id, 'area.json'), 'utf8')).marked, // most places have a run wherever a lift ends
  }

// A file that would take a big mountain ten minutes goes in parts: tests with one of these names, and the last part is all the others.
const PARTS = { rides: ['when they ride all the way', 'when they skip the ride'] }

// These run before the others and by themselves. The first has a browser without a graphics card, which keeps every processor busy, and the
// second measures how long something takes. Side by side with others the one ran out of time, and the other was too slow.
const ALONE = ['shaders', 'crowd']

/* ---------- how long it takes ---------- */
// Seconds that were measured with --times <file>: what a file takes by itself, and then for every lift, every station, every kilometre of
// runs and every piece of the ground. They only share the work out, so they need not be right.
const COST = {
    ...{ 'rides 1': [4, 2], 'rides 2': [4, 1.3], 'rides 3': [6, 1.4, 9.5] },
    ...{ departures: [3, 1.15], arrivals: [2, 0.16], groomers: [2, 0, 0, 0.09], pistes: [2, 0, 0, 0.075], past: [4, 0.03] },
    ...{ courses: [18], resort: [4, 0.15, 0.2], drops: [4], marked: [6], people: [5], parks: [8], pubs: [3], night: [5], land: [2], houses: [1.5] },
    ...{ whistler: [55], valleys: [42], ways: [50], shaders: [95], picker: [41], crowd: [22], explore: [12], photo: [10], davos: [10], cliffs: [9] },
    hideout: [2],
    ...{ ski: [9], mayrhofen: [9], rocks: [9], along: [9], stanton: [7], syntax: [7], model: [7] },
  },
  OTHER = 1,
  SLOWER = 1.6, // how much longer it takes on a machine of GitHub
  LONG = 8 * 60, // seconds that a machine should be busy, and
  AT_ONCE = 4, // files that it runs side by side
  MOST = 16 // machines, because GitHub has 20 for everything that goes on
const sizes = new Map()
function size(id) {
  if (!sizes.has(id)) {
    const { lifts, runs, rail, columns, first = 0, rows } = JSON.parse(readFileSync(join(TOP, 'public', id, 'area.json'), 'utf8')),
      km = runs.reduce((n, r) => n + r.points.length * 0.006, 0)
    sizes.set(id, [1, lifts.length, rail.stations.length, km, (columns - first) * rows])
  }
  return sizes.get(id)
}
const guess = ({ name, area, part }) => {
  const c = COST[part ? `${name} ${part}` : name] || [OTHER]
  return SLOWER * (area && area !== 'home' ? size(area).reduce((n, v, i) => n + v * (c[i] || 0), 0) : c[0])
}

/* ---------- the plan ---------- */
const files = ['test', 'desktop/test'].flatMap((dir) =>
  readdirSync(join(TOP, dir))
    .filter((f) => f.endsWith('.test.js'))
    .sort()
    .map((f) => ({ name: f.slice(0, -8), file: `${dir}/${f}` })),
)
export function plan(ids) {
  const areas = AREAS.filter((a) => !ids || ids.includes(a.id)),
    all = files.flatMap((t) => {
      const of = (list) => list.map(({ id }) => ({ ...t, area: id, env: { AREAS: id } }))
      if (EACH[t.name]) return of(areas.filter((a) => a.data && EACH[t.name](a)))
      if (/from '\.\/tested\.js'|import\('\.\/tested\.js'\)/.test(readFileSync(join(TOP, t.file), 'utf8'))) return of(areas)
      if (REAL.some((a) => a.id === t.name)) return areas.some((a) => a.id === t.name) ? [{ ...t, area: t.name, env: {} }] : []
      return ids ? [] : [{ ...t, env: {} }]
    })
  const parts = all.flatMap((t) => {
    const names = PARTS[t.name]
    return names ? [...names.map((n, i) => ({ ...t, part: i + 1, only: [`--test-name-pattern=${n}`] })), { ...t, part: names.length + 1, only: names.map((n) => `--test-skip-pattern=${n}`) }] : [t]
  })
  return parts.map((t) => ({ ...t, cost: guess(t) * (ALONE.includes(t.name) ? AT_ONCE : 1) })).sort((a, b) => b.cost - a.cost || (key(a) < key(b) ? -1 : 1))
}
export const key = (t) => `${t.name}${t.area ? ` ${t.area}` : ''}${t.part ? ` ${t.part}` : ''}`
export const jobs = (tasks) => Math.max(1, Math.min(MOST, Math.ceil(tasks.reduce((n, t) => n + t.cost, 0) / AT_ONCE / LONG)))
// Gives everything to one of `n` machines, the longest first and always to the one that has the least to do.
export function share(tasks, n) {
  const all = Array.from({ length: n }, () => ({ cost: 0, tasks: [] }))
  for (const t of tasks) {
    const least = all.reduce((a, b) => (b.cost < a.cost ? b : a))
    least.cost += t.cost
    least.tasks.push(t)
  }
  return all
}

/* ---------- the work ---------- */
// A file without a single test has gone wrong, except on the first mountain, which has no map that somebody else has made.
const run = (t) =>
  new Promise((done) => {
    const from = performance.now(),
      { AREAS: _, ...env } = process.env,
      p = spawn(process.execPath, ['--test-reporter=spec', ...(t.only || []), t.file], { cwd: TOP, env: { ...env, ...t.env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => (out += d))
    p.on('close', (code) => done({ t, out, ok: code === 0 && (t.area === 'home' || /^. tests [1-9]/m.test(out)), secs: (performance.now() - from) / 1000 }))
  })
async function work(tasks, times) {
  const failed = [],
    took = {},
    sum = { tests: 0, pass: 0, skipped: 0 },
    from = performance.now()
  const go = (left, many) =>
    Promise.all(
      Array.from({ length: many }, async () => {
        while (left.length) {
          const { t, out, ok, secs } = await run(left.shift())
          took[key(t)] = +secs.toFixed(1)
          for (const k in sum) sum[k] += Number(out.match(new RegExp(`^. ${k} (\\d+)`, 'm'))?.[1] || 0)
          console.log(`${ok ? 'ok    ' : 'FAILED'} ${secs.toFixed(1).padStart(6)} s  ${key(t)}`)
          if (!ok) {
            failed.push(key(t))
            console.log(out)
          }
        }
      }),
    )
  await go(tasks.filter((t) => ALONE.includes(t.name)), 1)
  await go(tasks.filter((t) => !ALONE.includes(t.name)), Number(process.env.AT_ONCE) || availableParallelism())
  console.log(`\n${tasks.length} files, ${sum.tests} tests, ${sum.pass} passed, ${sum.skipped} with nothing to do, ${Math.round((performance.now() - from) / 1000)} s`)
  if (times) writeFileSync(times, JSON.stringify(took, null, 1))
  if (failed.length) console.log(`\nFailed:\n${failed.map((f) => `  ${f}`).join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    value = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : undefined),
    job = value('--job'),
    times = value('--times'),
    ids = process.env.AREAS?.split(',').filter(Boolean)
  for (const id of ids || []) if (!AREAS.some((a) => a.id === id)) throw new Error(`There is no area ${id}`)
  let tasks = plan(ids?.length ? ids : undefined)
  if (args.includes('--jobs')) {
    const n = jobs(tasks)
    console.log(JSON.stringify(Array.from({ length: n }, (_, i) => `${i + 1}/${n}`)))
  } else if (args.includes('--plan')) {
    const n = jobs(tasks)
    share(tasks, n).forEach((j, i) => console.log(`${i + 1}/${n}: ${j.tasks.length} files, about ${Math.max(j.cost / AT_ONCE, j.tasks[0]?.cost ?? 0).toFixed(0)} s, ${j.tasks.slice(0, 3).map((t) => `${key(t)} ${Math.round(t.cost)}`).join(', ')}`))
  } else {
    if (job) {
      const [i, n] = job.split('/').map(Number)
      tasks = share(tasks, n)[i - 1].tasks
    }
    if (args.length) tasks = tasks.filter((t) => args.includes(t.name))
    if (!tasks.length && !job) throw new Error('There is no such test')
    await work(tasks, times)
  }
}
