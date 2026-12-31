// Finds what nobody can get to on a mountain with lifts, trains and skis, such as a lift in the next valley, and writes it down in
// public/<id>/extra.json, so that explorer mode does not ask for it:
//   node tools/without.js <id>
// It looks at the fine ground, so it takes about a minute. Run node tools/resorts.js afterwards, in case the file is new.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const run = process.argv[1] === fileURLToPath(import.meta.url),
  [, , asked] = process.argv
if (run && asked) process.env.AREAS = asked
// The ground is the same that the tests use, and it is made for one place.
const { about, bring, far, height, planned } = await import('../test/ground.js'),
  { area } = await import('../public/areas.js'),
  { survey } = await import('../public/explore.js'),
  { places } = await import('../public/places.js'),
  { enter, isFind } = await import('../public/finds.js'),
  { HIDDEN } = await import('../public/hidden.js'),
  { readRoads } = await import('../public/roads.js'),
  { cutOff } = await import('./explore.js')
const here = area(),
  file = (name) => new URL(`../public/${here.id}/${name}`, import.meta.url),
  extra = existsSync(file('extra.json')) ? JSON.parse(readFileSync(file('extra.json'), 'utf8')) : {}

// The discoveries have to be found as well, but for those that stand beside a road in a valley, for whoever goes on along it.
const finds = new URL(`../public/finds/${here.id}.json`, import.meta.url)
if (existsSync(finds)) enter(here.id, JSON.parse(readFileSync(finds, 'utf8')))
const found = () => (HIDDEN[here.id]?.spots || []).filter((s) => isFind(s.id) && !s.road)

// The answer is in the order of the alphabet.
export async function missing() {
  const spots = places(here, about, planned),
    { routes } = await readRoads(readFileSync(file('roads.bin')))
  return cutOff(survey(here, { runs: about.runs, places: spots, planned, hidden: { spots: [...(extra.hidden?.spots || []), ...found()] } }), {
    ...{ trains: planned.trains, far, height, bring },
    start: spots.find((p) => p.from === here.summit),
    routes,
  })
}
if (run) {
  if (here.id !== asked) throw new Error(`public/areas.js has no area called ${asked}`)
  const without = await missing()
  writeFileSync(file('extra.json'), `${JSON.stringify({ ...extra, hidden: { spots: extra.hidden?.spots || [], without } }, null, 1)}\n`)
  console.log(`${without.length} that nobody can get to${without.length ? `: ${without.join('; ')}` : ''}`)
}
