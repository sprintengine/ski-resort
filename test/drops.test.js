// Where the helicopter lands: on snow that is level enough, with nothing in the way, and with a way down from there.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
globalThis.location ??= new URL('http://x/')
const { AREAS } = await import('../public/areas.js'),
  { pad } = await import('../public/flight.js'),
  { places, runsFrom } = await import('../public/places.js'),
  { chunks, openArea } = await import('../tools/open.js'),
  { made } = await import('../tools/drops.js'),
  { REAL, small, TESTED } = await import('./tested.js')
const { hypot } = Math,
  // The helicopter comes to the places to start where nothing else goes up.
  landings = async (a) => (a.wild ? a.starts : (await import(`../public/drops/${a.id}.js`)).drops)

test('every mountain has the helicopter', async () => {
  for (const a of TESTED) {
    const all = await landings(a)
    // A small resort may have no summit without a lift, and then the tool has to say so too.
    if (small(a.id) && !a.wild) assert.equal(readFileSync(new URL(`../public/drops/${a.id}.js`, import.meta.url), 'utf8'), await made(a), `run node tools/drops.js ${a.id}`)
    else assert.ok(all?.length, a.id)
    assert.equal(new Set(all.map((d) => d.name)).size, all.length)
    for (const [i, d] of all.entries()) for (const o of all.slice(0, i)) assert.ok(hypot(d.x - o.x, d.z - o.z) > 500, `${d.name} and ${o.name}`)
  }
})
for (const a of REAL)
  test(`it can land everywhere that it goes to at ${a.name}`, async () => {
    const all = await landings(a),
      open = await openArea(a.id),
      { west, north, about } = { ...a, ...open },
      near = new Set(all.flatMap((d) => [-60, 60].flatMap((u) => [-60, 60].map((v) => `${Math.floor((d.x + u - west) / 512)}_${Math.floor((d.z + v - north) / 512)}`)))),
      ground = await chunks(open, (c) => c, near),
      height = (x, z) => ground(x, z).height(x, z)
    for (const d of all) {
      const p = pad({ height }, d)
      assert.ok(p.lean < 3.2, `${d.name} is steep: ${p.lean.toFixed(1)}`)
      for (const l of about.lifts) for (const q of l.points) assert.ok(hypot(q[0] - d.x, q[2] - d.z) > 60, `${d.name} is under a rope`)
    }
  })
test('Slieve Donard has the sea, no lifts, and a way down from every top', async () => {
  const a = AREAS.find((a) => a.id === 'donard'),
    { about } = await openArea('donard'),
    list = places(a, about, { lifts: [], trains: { stations: [] } })
  assert.equal(list.length, a.starts.length)
  assert.ok(about.sea === 0 && !about.lifts.length && !about.runs.length)
  for (const p of list) {
    assert.equal(p.kind, 'heli')
    const runs = about.downs.map((r) => ({ ...r, pts: r.points }))
    assert.ok(runsFrom(runs, p).length, `nothing goes down from ${p.name}`)
  }
})
