// Explorer mode: what a map remembers, and that all of it can be found without cheating.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { about, bring, far, height, inHouse, planned, world } from './ground.js'
import { AREAS } from '../public/areas.js'
import * as E from '../public/explore.js'
import { HIDDEN } from '../public/hidden.js'
import { places } from '../public/places.js'
import { MOUTH } from '../public/queue.js'
import { build, LIFT } from '../public/world.js'
import { approaches, search } from '../tools/explore.js'

const [home, wengen] = AREAS,
  spots = places(wengen, about, planned),
  valley = (more) => E.survey(wengen, { runs: about.runs, places: spots, planned, hidden: HIDDEN.wengen, ...more }),
  facts = valley(),
  hill = build(),
  small = E.survey(home, { runs: hill.runs, places: places(home), hidden: HIDDEN.home, lift: [MOUTH, { x: LIFT.x, z: LIFT.z1 }] }),
  village = spots.find((p) => p.from === 'wengen'),
  hypot = Math.hypot
// Skis along a run at 15 metres a second, and says what was new.
function ski(map, piece, from = 0, to = 1) {
  const all = [],
    { dots } = piece
  for (const d of dots.slice(Math.floor(from * dots.length), Math.ceil(to * dots.length))) all.push(...E.step(map, { x: d.x, z: d.z, riding: false, snow: true }, 0.8))
  return all
}
const off = (map) => {
  const out = []
  for (let i = 0; i < 3; i++) out.push(...E.step(map, { x: 1e5, z: 1e5, riding: false, snow: true }, 0.8))
  return out
}
const cell = ({ grid: g }, land, x, z) => {
  const k = Math.floor((z - g.z) / g.cell) * g.cols + Math.floor((x - g.x) / g.cell)
  return (land[k >> 3] >> (k & 7)) & 1
}

test('a map begins blank, and the land that somebody skis through is painted', () => {
  const map = E.newMap(facts)
  assert.equal(E.percent(E.share(map).all), 0)
  E.step(map, { x: -1419, z: -2036, snow: true }, 1)
  assert.equal(cell(facts, map.land, -1419, -2036), 1)
  assert.equal(cell(facts, map.land, -1419 + 200, -2036), 1)
  assert.equal(cell(facts, map.land, -1419 + 700, -2036), 0)
  assert.equal(E.newMap(facts).land.some(Boolean), false, 'two maps have nothing in common')
})
test('the sheet covers the block of the model from corner to corner', () => {
  for (const [area, f] of [[wengen, facts], [home, small]]) {
    const { x, z, size, wide = size } = area.model,
      map = E.newMap(f)
    for (const [u, v] of [[x + 1, z + 1], [x + wide - 1, z + size - 1]]) {
      E.step(map, { x: u, z: v, snow: false }, 1)
      assert.equal(cell(f, map.land, u, v), 1)
    }
    assert.ok(Math.abs(f.grid.rows * f.grid.cell - size) < f.grid.cell)
    assert.equal(map.land.length, Math.ceil((f.grid.cols * f.grid.rows) / 8))
  }
})
test('a run is whole once, after most of it has been skied and its end has come', () => {
  const map = E.newMap(facts),
    run = facts.groups.find((g) => g.name === '36 Kleine Scheidegg - Wengen Dorf'),
    runs = (l) => l.filter((e) => e.kind === 'run' && e.run === run).length
  assert.equal(runs(ski(map, run.pieces[0], 0, 0.6)), 0)
  assert.equal(runs(off(map)), 0)
  assert.ok(E.covered(map, run) > 0.55 && E.covered(map, run) < 0.7)
  assert.equal(runs(ski(map, run.pieces[0], 0.55, 0.95)), 0, 'not before the end')
  assert.equal(runs([...ski(map, run.pieces[0], 0.95), ...off(map)]), 1)
  assert.equal(runs([...ski(map, run.pieces[0]), ...off(map)]), 0)
  assert.ok(map.done.has(run.name))
})
test('whoever is carried over a run has not skied it', () => {
  const map = E.newMap(facts),
    { dots } = facts.pieces[0]
  for (const d of dots) E.step(map, { x: d.x, z: d.z, riding: true, snow: false }, 1)
  assert.ok(map.runs.every((v) => !v))
  assert.ok(map.land.some(Boolean))
})
test('a lift is found at its foot, and its top is a place to begin from once somebody has been there', () => {
  const map = E.newMap(facts),
    lift = facts.lifts.find((l) => l.name === 'Gummi'),
    at = (p) => E.step(map, { x: p.x, z: p.z, snow: true }, 1)
  assert.deepEqual(at(lift.feet[0]).map((e) => e.kind), ['foot'])
  assert.deepEqual(at(lift.feet[0]), [])
  assert.equal(E.knows(map, lift.place), false)
  const got = E.arrive(map, { ...lift.line[1], n: lift.n })
  assert.equal(got[0].kind, 'place')
  assert.equal(got[0].lift, lift)
  assert.ok(E.knows(map, lift.place))
  assert.deepEqual(E.arrive(map, { ...lift.line[1], n: lift.n }), [])
})
test('every place, lift and run of both mountains is told apart and can be told', () => {
  for (const f of [facts, small]) {
    assert.equal(new Set(f.lifts.map((l) => l.key)).size, f.lifts.length)
    assert.ok(f.lifts.every((l) => l.name && l.place && l.feet.every((p) => Number.isFinite(p.x + p.z))))
    assert.ok(f.groups.every((g) => g.name && g.long > 0))
    for (const id of (f === facts ? HIDDEN.wengen : HIDDEN.home).without)
      assert.ok([...f.lifts, ...f.pieces].some((o) => o.key === id) || f.places.some((p) => p.id === id), `${id} is not there any more`)
  }
})
test('everything together is a hundred, and no more', () => {
  for (const f of [facts, small]) {
    const map = E.newMap(f)
    for (const p of f.pieces) if (p.counts) ski(map, p)
    off(map)
    for (const l of f.lifts) if (l.counts) for (const e of l.line) E.arrive(map, { ...e, n: l.n })
    for (const p of f.places) if (p.counts) E.step(map, { x: p.x, z: p.z, snow: true }, 1)
    for (const s of f.spots) E.step(map, { x: s.x, z: s.z, snow: true }, 1)
    for (const l of f.lifts)
      if (l.counts) {
        const [a, b] = l.line
        for (let i = 0; i <= 100; i++) E.step(map, { x: a.x + ((b.x - a.x) * i) / 100, z: a.z + ((b.z - a.z) * i) / 100, riding: true }, 1)
      }
    const s = E.share(map)
    for (const k of ['places', 'lifts', 'spots', 'runs']) assert.equal(s[k].have, s[k].of, k)
    assert.equal(s.land.have, s.land.of, 'enough of the land is seen from the runs and the lifts')
    assert.equal(E.percent(s.all), 100)
    assert.equal(E.save(map).part, 1)
  }
})
test('a mountain that has nothing of something is not half explored before anybody has been there', () => {
  const none = E.survey(wengen, { runs: about.runs, places: [], planned: undefined, hidden: {} }),
    map = E.newMap(none)
  assert.equal(E.share(map).all, 0)
  for (const p of none.pieces) ski(map, p)
  off(map)
  for (let i = 0; i < map.land.length; i++) map.land[i] = 255
  assert.equal(E.share(map).all, 1)
  const empty = E.survey(wengen, { runs: [], places: [], hidden: {} })
  assert.equal(E.share(E.newMap(empty)).all, 0)
})
test('a map is kept and comes back the same, in a few kilobytes', () => {
  const map = E.newMap(facts)
  E.beginAt(map, village)
  ski(map, facts.pieces.find((p) => p.name.startsWith('45')))
  E.arrive(map, { ...facts.lifts[5].line[1], n: facts.lifts[5].n })
  E.step(map, { x: facts.spots[0].x, z: facts.spots[0].z, snow: true }, 1)
  const text = JSON.stringify(E.save(map)),
    back = E.load(JSON.parse(text), facts)
  assert.ok(text.length < 6000, `${text.length}`)
  assert.deepEqual(E.save(back), E.save(map))
  assert.equal(back.begun, true)
  assert.equal(E.load(null, facts).begun, false)
})
test('a map survives another survey, and a broken one', () => {
  const map = E.newMap(facts),
    run = facts.groups.find((g) => g.name === '1 Grathula')
  E.beginAt(map, village)
  ski(map, run.pieces[0])
  off(map)
  const kept = E.save(map),
    other = valley({ runs: about.runs.slice(3) }),
    moved = E.load(kept, other)
  assert.ok(E.knows(moved, other.places.find((p) => p.name === 'Wengen')))
  assert.deepEqual([...moved.done], [...map.done].filter((n) => other.groups.some((g) => g.name === n)))
  assert.deepEqual(moved.land, map.land)
  assert.ok(moved.runs.every((v) => !v))
  for (const bad of ['x', 7, [], { land: '%%%', runs: 'AAAA', done: 'no', places: [3], last: { x: 'a' }, told: {} }])
    assert.doesNotThrow(() => E.share(E.load(bad, facts)))
})
test('a run that was given another name is still skied on a map from before that', () => {
  const old = about.runs.map((r) => (r.name === 'Birg Run' ? { ...r, name: 'Bond' } : r)),
    before = E.newMap(valley({ runs: old }))
  before.done.add('12 Bond')
  before.runs[0] = 5
  const after = E.load({ ...E.save(before), hash: facts.hash }, facts)
  assert.deepEqual([...after.done], ['12 Birg Run'])
  assert.equal(after.runs[0], 5)
  // What the survey of Wengen came to before any run got another name.
  assert.equal(facts.hash, 'hg2pag')
})
test('two windows with the same map keep what both have found', () => {
  const [a, b] = [E.newMap(facts), E.newMap(facts)],
    [one, two] = facts.pieces.filter((p) => p.group && p.group.pieces.length === 1)
  for (const [map, piece, lift] of [[a, one, facts.lifts[3]], [b, two, facts.lifts[9]]]) {
    map.born = 5
    E.beginAt(map, village)
    ski(map, piece)
    off(map)
    E.arrive(map, { ...lift.line[1], n: lift.n })
  }
  const mine = { ...E.save(a) }
  E.join(a, E.load(JSON.parse(JSON.stringify(E.save(b))), facts))
  assert.deepEqual([...a.done].sort(), [one.name, two.name].sort())
  assert.ok(a.rode.has(facts.lifts[3].key) && a.rode.has(facts.lifts[9].key))
  assert.ok(E.share(a).land.have > E.share(b).land.have && E.share(a).metres.have > E.share(b).metres.have)
  assert.deepEqual(a.last, mine.last)
  assert.equal(E.load(E.save(a), facts).born, 5)
})
test('a train goes to the stations that are known, and to the next one that is not', () => {
  const { trains } = planned,
    i = trains.stations.findIndex((s) => s.name === 'Wengen'),
    names = (known) =>
      E.stops(trains, i, (s) => known.includes(s.name))
        .map((s) => (s.blind ? '?' : '') + trains.stations[s.i].name)
        .sort()
  assert.deepEqual(names([]), ['?Allmend', '?Wengwald'])
  assert.deepEqual(names(['Allmend', 'Grindelwald']), ['?Wengernalp', '?Wengwald', 'Allmend', 'Grindelwald'])
})
test('all of the valley can be found from Wengen by lift, by train and on skis, except for what is known to be cut off', async () => {
  const ways = new Map(),
    dots = facts.pieces.flatMap((p) => p.dots)
  for (const s of facts.spots) {
    for (const u of [-280, 0, 280]) for (const v of [-280, 0, 280]) await bring(s.x + u, s.z + v)
    const y = height(s.x, s.z)
    for (let k = 0; k < 8; k++)
      assert.ok(Math.abs(height(s.x + 3 * Math.cos((k * Math.PI) / 4), s.z + 3 * Math.sin((k * Math.PI) / 4)) - y) < 1.4, `${s.name} is steep`)
    assert.ok(!inHouse(s.x, s.z, 3) && !world.wall({ x: s.x, y: y + 0.5, z: s.z }, 2), `${s.name} is in the way of something`)
    ways.set(
      s.id,
      approaches(height, s, dots.filter((d) => hypot(d.x - s.x, d.z - s.z) < 430)),
    )
  }
  const got = search(facts, planned.trains, far, village, (s) => ways.get(s.id)),
    { without } = HIDDEN.wengen,
    left = [
      ...facts.lifts.filter((l) => !got.lifts.has(l.key)).map((l) => l.key),
      ...facts.places.filter((p) => !got.places.has(p.id)).map((p) => p.id),
      ...facts.pieces.filter((p) => !got.pieces.has(p.key)).map((p) => p.key),
      ...facts.spots.filter((s) => !got.spots.has(s.id)).map((s) => s.id),
    ]
  assert.deepEqual([...new Set(left)].sort(), [...without].sort())
  for (const p of facts.pieces) if (p.counts) assert.ok(got.best[p.i] < 0.15 * p.dots.length || p.dots[got.best[p.i]].s < 60, `${p.key} is only joined far down`)
})
test('all of the first mountain can be found from its lift', () => {
  const lift = small.places.find((p) => p.from === 'lift'),
    dots = small.pieces.flatMap((p) => p.dots),
    none = { stations: [], sections: [] },
    got = search(small, none, hill.height, lift, (s) => approaches(hill.height, s, dots.filter((d) => hypot(d.x - s.x, d.z - s.z) < 430)))
  assert.equal(got.lifts.size, 1)
  assert.equal(got.places.size, 2)
  assert.equal(got.pieces.size, small.pieces.length)
  assert.deepEqual([...got.spots].sort(), small.spots.map((s) => s.id).sort())
})
