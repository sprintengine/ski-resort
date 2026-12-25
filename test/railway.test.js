import assert from 'node:assert/strict'
import { test } from 'node:test'
import { called, COME, join, needed, railway } from '../public/railway.js'

const flat = () => 0
// One line in three pieces, one of them drawn backwards, with three stations, and another line that nobody can change to.
const RAIL = {
  stations: [
    { name: 'Low', x: 5, z: 20 },
    { name: 'Middle', x: -10, z: -900 },
    { name: 'High', x: 0, z: -2400 },
    { name: 'Elsewhere', x: 3000, z: 0 },
    { name: 'Beyond', x: 3000, z: 700 },
    { x: 0, z: -400 },
  ],
  lines: [
    { points: Array.from({ length: 21 }, (_, i) => [0, 5, -i * 50]) },
    [
      [0, -2400],
      [0, -1700],
    ],
    [
      [0, -1003],
      [40, -1300],
      [0, -1698],
    ],
    [
      [3000, 0],
      [3000, 700],
    ],
  ],
}
const r = railway(RAIL, flat)

test('pieces of line are joined end to end, whichever way they were drawn', () => {
  assert.equal(r.lines.length, 2)
  assert.ok(r.lines[0].whole > 2400 && r.lines[0].whole < 2450)
  assert.equal(join([]).length, 0)
})
test('a train goes to and fro between each two stations, and a station without a name is not one', () => {
  assert.deepEqual(
    r.stations.map((s) => s.name),
    ['Low', 'Middle', 'High', 'Elsewhere', 'Beyond'],
  )
  assert.equal(r.sections.length, 3)
  assert.deepEqual(r.stations[0].reach, [1, 2])
  assert.deepEqual(r.stations[3].reach, [4])
})
test('no two trains are ever close to each other, and none of them jumps', () => {
  let was = null
  for (let sec = 0; sec < r.beat * 4; sec += 0.5) {
    const now = r.sections.map((s) => r.train(s, sec))
    assert.ok(Math.abs(now[0].d - now[1].d) > 60, `${now[0].d} and ${now[1].d} at ${sec}`)
    if (was) now.forEach((t, i) => assert.ok(Math.abs(t.d - was[i].d) < 13, `${t.d - was[i].d}`))
    was = now
  }
})
test('a station knows how long a train stays and when the next one comes', () => {
  for (let i = 0; i < 3; i++)
    for (let sec = r.beat; sec < r.beat * 3; sec += 1.7) {
      const here = (t) =>
          r.sections.some(
            (s) => (s.from === i || s.to === i) && Math.abs(r.train(s, t).d - r.stations[i].d) < 0.5 && !r.train(s, t).moving,
          ),
        { stays, comes } = r.due(i, sec)
      assert.equal(stays > 0, here(sec), `${r.stations[i].name} at ${sec}`)
      if (stays > 0.2) assert.ok(here(sec + stays - 0.1) && !here(sec + stays + 0.1))
      if (!stays && comes < 1e6) assert.ok(here(sec + comes + 0.1) && !here(sec + comes - 0.1))
    }
})
test('a called train rolls in, waits, and pulls out again the way that it came', () => {
  const call = { t0: 100, t1: 0, from: -1 }
  assert.equal(called(call, 99), null)
  assert.ok(called(call, 100) < -80)
  assert.equal(called(call, 100 + COME + 3), 0)
  const gone = { ...call, t1: 120 }
  assert.ok(called(gone, 123) < -5 && called(gone, 123) > -10)
  assert.equal(called(gone, 150), null)
  assert.ok(!needed({ stays: 20, comes: 90 }) && !needed({ stays: 0, comes: 10 }) && needed({ stays: 3, comes: 90 }))
})
test('where a railway has important stops, each station offers those and the next one each way', () => {
  const at = ['A', 'B', 'C', 'D', 'E'].map((name, i) => ({ name, x: 0, z: i * 500 })),
    lines = [{ points: Array.from({ length: 41 }, (_, i) => [0, 5, i * 50]) }],
    offers = (stops) => {
      const { stations } = railway({ stations: at, lines }, flat, stops)
      return stations.map((s) => s.reach.map((i) => stations[i].name).join(''))
    }
  assert.deepEqual(offers(['A']), ['B', 'AC', 'ABD', 'ACE', 'AD'])
  assert.deepEqual(offers(['Elsewhere']), ['BCDE', 'ACDE', 'ABDE', 'ABCE', 'ABCD'])
})
test('an important stop on another railway can be reached from every station', () => {
  const at = [
      ['A', 0, 0],
      ['B', 0, 1000],
      ['C', 900, 0],
      ['D', 900, 1000],
    ].map(([name, x, z]) => ({ name, x, z })),
    lines = [0, 900].map((x) => ({ points: Array.from({ length: 21 }, (_, i) => [x, 5, i * 50]) })),
    { stations } = railway({ stations: at, lines }, flat, ['C'])
  assert.deepEqual(
    stations.map((s) => s.reach.map((i) => stations[i].name).join('')),
    ['BC', 'AC', 'D', 'C'],
  )
})
